/**
 * What is known to be equal while a claim is settled (spec a31/08).
 *
 * Terms known to be `=` are kept in one class, and what follows from that is
 * worked out until nothing new does: equal parts make equal terms, an operator
 * on values is run, and an Invariant is applied to everything of its type.
 *
 * Two things are never concluded from `=`. An element is an element of one
 * list as it is written, because `0x0 = 0b0000` and `&` hands out one element
 * of the first and four of the second. And a type's Invariant about elements
 * is applied only to a name declared with that type.
 *
 * Work is bounded. A graph that stops early knows less, and is still right.
 *
 * @module
 */
import { APART } from "./claim-count.ts";
import type { Frame } from "./frame.ts";
import {
  isAnswer,
  subterms,
  tagOf,
  type Term,
  type Terms,
} from "./claim-term.ts";

/** One law of a type: what is always so, or never, of the names in it. */
export interface Law {
  readonly names: readonly Term[];
  readonly body: Term;
  readonly always: boolean;
}

/** What the graph asks of whoever knows HC. */
export interface Knowledge {
  readonly terms: Terms;
  readonly yes: Term;
  /** Nil, the no a test answers. */
  readonly no: Term;
  /** `[]`, the no that is the opposite of `<>` (spec a35/04). */
  readonly empty: Term;
  /** The laws of a type. */
  lawsOf(type: Term): readonly Law[];
  /** Whether every law of a type could be read. */
  allRead(type: Term): boolean;
  /** The values a type lists, when it admits no others. */
  listedBy(type: Term): readonly Term[];
  /** Whether a type lists nothing, so that its laws are all it says. */
  listsNothing(type: Term): boolean;
  /** Some values, each of which a list like `list` may hold. */
  someElements(list: Term): readonly Term[];
  /** The value `op` answers for `values`, or undefined when it answers none. */
  compute(op: string, values: readonly Frame[]): Term | undefined;
  /** Whether two values are `=`. */
  same(left: Frame, right: Frame): boolean;
  /** The question whether two terms are `=`, asked part by part of lists. */
  equal(left: Term, right: Term): Term;
}

/** Limits on the work one graph does. */
const MAX_ROUNDS = 12;
const MAX_NODES = 2500;

type Node = { op: string; parts: number[]; at: number };

/**
 * The operators whose answer is a list: one written with elements, what `&`,
 * `|&|` or `&|&` answers, what `|&` keeps, and lists joined. A row of Bits is
 * no list, and nor is a count, but like one it is never nil, which is all that
 * is asked here.
 */
const LIST =
  /^(list|joined|kept:.*|each:.*|row:.*|count:.*|filter|shuffled:.*)$/;

/** What each name of a law is taken to be. */
type Reading = ReadonlyMap<Term, Term>;

export class ClaimGraph {
  /** Whether what was assumed cannot all be so. */
  public impossible = false;

  private readonly leader: number[] = [];
  private readonly values = new Map<number, Frame>();
  private readonly types = new Map<number, Set<Term>>();
  private readonly answers = new Set<number>();
  /** What a law speaks of, which is then a value and not an error. */
  private readonly spoken = new Set<number>();
  private readonly nodes: Node[] = [];
  private table = new Map<string, number>();
  private readonly placed = new Map<Term, number>();
  /** The oldest term of each class, which stands for the class in a law. */
  private readonly oldest = new Map<number, Term>();
  private changed = false;

  /** The source each class of a source is, for what is drawn from it. */
  private readonly sources = new Map<number, Term>();

  /**
   * @param known What HC says of values and types.
   * @param elements The elements taken as given. Only of these is it known
   *   that the lists they come from hold something.
   */
  constructor(
    private readonly known: Knowledge,
    private readonly elements: ReadonlySet<Term>,
  ) {
    this.place(known.yes);
    this.place(known.no);
  }

  /** The class of `term`, added when it is new. */
  public place(term: Term): number {
    const placed = this.placed.get(term);
    if (placed !== undefined) return this.find(placed);
    // What an element comes from is spoken of too, and its type has laws.
    if (this.isLeaf(term)) term.parts.forEach((part) => this.place(part));
    const at = this.isLeaf(term)
      ? this.node(`leaf ${term.id}`, [])
      : this.node(term.op, this.partsOf(term).map((part) => this.place(part)));
    this.placed.set(term, at);
    this.age(at, term);
    if (term.op === "source") this.sources.set(at, term.parts[0]);
    if (term.value) this.setValue(at, term.value);
    if (term.type) this.addType(at, term.type);
    if (isAnswer(term)) this.answers.add(this.find(at));
    return this.find(at);
  }

  /** The answers spoken of whose value is not known, oldest first. */
  public undecided(): Term[] {
    return [...this.placed.keys()].filter((term) =>
      isAnswer(term) && !["choice", "!", "value?"].includes(term.op) &&
      this.valueOf(term) === undefined
    );
  }

  /**
   * What is not known to be one value, but has a type that lists its values: it
   * is `=` to one of those.
   */
  public listed(): Map<Term, readonly Term[]> {
    const listed = new Map<Term, readonly Term[]>();
    for (const [at, types] of this.types) {
      if (this.find(at) !== at || this.values.has(at)) continue;
      const lists = [...types].map((type) => this.known.listedBy(type));
      const values = lists.find((each) => each.length > 0);
      if (values) listed.set(this.oldest.get(at)!, values);
    }
    return listed;
  }

  /** Records that two terms are `=`. */
  public equate(left: Term, right: Term): void {
    this.join(this.place(left), this.place(right));
  }

  /** Whether two terms are known to be `=`. */
  public equal(left: Term, right: Term): boolean {
    return this.place(left) === this.place(right);
  }

  /** The value `term` is known to be, or undefined. */
  public valueOf(term: Term): Frame | undefined {
    return this.values.get(this.place(term));
  }

  /** Works out what follows, until nothing new does or a limit is reached. */
  public settle(): void {
    for (let round = 0; round < MAX_ROUNDS && !this.impossible; round++) {
      this.changed = false;
      this.regroup();
      for (const node of [...this.nodes]) this.derive(node);
      this.regroup();
      this.applyLaws();
      if (!this.changed || this.nodes.length > MAX_NODES) break;
    }
    this.regroup();
  }

  /** A name, a value, an element or a source is told apart by its term. */
  private isLeaf(term: Term): boolean {
    return (term.parts.length === 0 && term.op !== "list") ||
      term.op === "fault" ||
      term.op === "source" ||
      // Whether a row has a piece at one place is no question about the piece.
      term.op === "answer" ||
      // Lists that are `=` need not have the same elements.
      term.op === "occurs" ||
      term.op === APART ||
      term.op.startsWith("elem:");
  }

  /** Where elements come from is told apart by its term too. */
  private partsOf(term: Term): readonly Term[] {
    return term.op.startsWith("each:")
      ? [this.known.terms.of("source", term.parts[0]), term.parts[1]]
      : term.parts;
  }

  private find(at: number): number {
    while (this.leader[at] !== at) {
      this.leader[at] = this.leader[this.leader[at]];
      at = this.leader[at];
    }
    return at;
  }

  private keyOf(op: string, parts: readonly number[]): string {
    const classes = parts.map((part) => this.find(part));
    if (op === "=") classes.sort((a, b) => a - b);
    return `${op}(${classes.join()})`;
  }

  private node(op: string, parts: number[]): number {
    const key = this.keyOf(op, parts);
    const known = this.table.get(key);
    if (known !== undefined) return this.find(known);
    const at = this.leader.length;
    this.leader.push(at);
    this.nodes.push({ op, parts, at });
    this.table.set(key, at);
    this.changed = true;
    return at;
  }

  private join(left: number, right: number): void {
    const [to, from] = [this.find(left), this.find(right)];
    if (to === from) return;
    this.leader[from] = to;
    this.changed = true;
    const value = this.values.get(from);
    if (value) this.setValue(to, value);
    for (const type of this.types.get(from) ?? []) this.addType(to, type);
    if (this.answers.has(from)) this.answers.add(to);
    if (this.spoken.has(from)) this.spoken.add(to);
    this.age(to, this.oldest.get(from)!);
  }

  private age(at: number, term: Term): void {
    const to = this.find(at);
    const known = this.oldest.get(to);
    if (!known || term.id < known.id) this.oldest.set(to, term);
  }

  private setValue(at: number, value: Frame): void {
    const to = this.find(at);
    const known = this.values.get(to);
    if (known === undefined) this.values.set(to, value);
    else if (!this.known.same(known, value)) this.impossible = true;
  }

  private addType(at: number, type: Term): void {
    const to = this.find(at);
    const types = this.types.get(to) ?? new Set<Term>();
    if (types.has(type)) return;
    this.types.set(to, types.add(type));
    this.changed = true;
  }

  /** Joins the terms whose operator and parts have become equal. */
  private regroup(): void {
    for (let again = true; again;) {
      again = false;
      this.table = new Map();
      for (const node of this.nodes) {
        const key = this.keyOf(node.op, node.parts);
        const known = this.table.get(key);
        if (known === undefined) this.table.set(key, node.at);
        else if (this.find(known) !== this.find(node.at)) {
          this.join(known, node.at);
          again = true;
        }
      }
    }
  }

  /** What one term's own operator says. */
  private derive({ op, parts, at }: Node): void {
    const [first, second, third] = parts.map((part) => this.find(part));
    const answer = this.values.get(this.find(at));
    if (op === "=") {
      if (first === second) this.join(at, this.place(this.known.yes));
      else if (answer && !answer.is.void) this.join(first, second);
      else if (
        this.isNil(first)
          ? this.isList(second)
          : this.isNil(second) && this.isList(first)
      ) {
        // No list is nil, so one is never `=` to `()` (spec a32/01, 9.5).
        this.join(at, this.place(this.known.no));
      } else this.deriveLists(at, first, second);
    }
    // A list that is taken to be nil is taken to be what it cannot be.
    if (LIST.test(op) && answer?.is.void) this.impossible = true;
    if (op === "value?") {
      if (this.isValue(first)) this.join(at, this.place(this.known.yes));
      return;
    }
    if (op === "~" && answer && !answer.is.void) {
      this.addType(first, this.typeAt(second));
    }
    if (op === "!" && answer && this.answers.has(first)) {
      // An answer is one of two, so its opposite says which. The opposite of
      // `<>` is `[]`, and the answer it came from was `<>` (spec a35/04).
      // A value that is known already is left as it is: it may be either no,
      // and its own opposite is worked out below.
      const other = answer.denies()
        ? this.known.yes
        : this.values.has(first)
        ? undefined
        : this.noAt(first);
      if (other) this.join(first, this.place(other));
    }
    if (op === "choice") {
      const chosen = this.values.get(first);
      if (chosen) this.join(at, chosen.denies() ? third : second);
      else if (second === third) this.join(at, second);
      return;
    }
    if (op.startsWith("each:")) return this.deriveBodies(op, parts, at);
    // Nothing runs these: they say what a list is.
    if (op === "fault" || op.startsWith("kept:")) return;
    // A list with nothing in it is a value, `[]`. A name has no parts either.
    if (parts.length === 0 && op !== "list") return;
    const values = parts.map((part) => this.values.get(this.find(part)));
    if (values.some((value) => value === undefined)) return;
    const computed = this.known.compute(op, values as Frame[]);
    if (computed) this.join(at, this.place(computed));
  }

  /** Two lists are `=` when they are as long and equal at each place. */
  private deriveLists(at: number, left: number, right: number): void {
    const [ones, others] = [this.listAt(left), this.listAt(right)];
    if (!ones || !others) return;
    if (
      ones.length !== others.length || ones.some((one, index) => {
        const same = this.table.get(this.keyOf("=", [one, others[index]]));
        return same !== undefined &&
          this.values.get(this.find(same))?.is.void === true;
      })
    ) this.join(at, this.place(this.known.no));
  }

  /**
   * Whether the class `at` is known to be a value and not an error: it is one
   * value, it has a type, or a law speaks of it. An operator on values that are
   * known is run, and what errors is then none of these.
   */
  private isValue(at: number): boolean {
    return this.values.has(at) || this.types.has(at) || this.spoken.has(at);
  }

  /**
   * The no of the class `at`, which is not `<>`: `[]` where it is itself an
   * opposite, and `()` where it is the answer of a test. A choice may answer
   * either, so its no is not known until the way it goes is.
   */
  private noAt(at: number): Term | undefined {
    const ops = new Set(
      this.nodes.filter((node) => this.find(node.at) === at)
        .map((node) => node.op),
    );
    if (ops.has("!")) return this.known.empty;
    return ops.has("choice") && !ops.has("=") && !ops.has("~")
      ? undefined
      : this.known.no;
  }

  private isNil(at: number): boolean {
    return this.values.get(at)?.is.void === true;
  }

  /** Whether something in the class `at` is known to be a list. */
  private isList(at: number): boolean {
    return this.nodes.some((node) =>
      LIST.test(node.op) && this.find(node.at) === at
    );
  }

  private listAt(at: number): number[] | undefined {
    return this.nodes.find((node) =>
      node.op === "list" && this.find(node.at) === at
    )?.parts;
  }

  /**
   * Two answers of `&` over one source are `=` only when each element's are.
   * That says something of an element which is given, and nothing when there
   * may be none: any two answers over an empty list are `=`.
   */
  private deriveBodies(op: string, parts: number[], at: number): void {
    const drawn = this.known.terms.drawn(
      this.sources.get(parts[0])!,
      op.slice("each:".length),
    );
    if (!drawn.every((element) => this.elements.has(element))) return;
    for (const other of this.nodes) {
      if (
        other.op === op && this.find(other.at) === this.find(at) &&
        this.find(other.parts[0]) === this.find(parts[0])
      ) this.join(parts[1], other.parts[1]);
    }
  }

  /** The type a class of the right side of `~` holds. */
  private typeAt(at: number): Term {
    for (const [term, placed] of this.placed) {
      if (term.op === "value" && this.find(placed) === at) return term;
    }
    throw new Error("a type is a value");
  }

  /**
   * Finds what a type refuses. Only nil is `=` to `()`, so what has a type that
   * refuses nil is not, and `[]` is asked of the same way. What is one value is
   * among those its type lists.
   */
  private refuse(): void {
    const nos = [this.known.no, this.known.empty];
    for (const [at, types] of this.types) {
      const value = this.values.get(this.find(at));
      for (const type of types) {
        const listed = this.known.listedBy(type);
        if (
          value && listed.length > 0 &&
          !listed.some((each) => this.known.same(each.value!, value))
        ) this.impossible = true;
      }
      for (const no of nos) {
        if (![...types].some((type) => this.refuses(type, no))) continue;
        const denied = this.place(no);
        const same = this.table.get(this.keyOf("=", [at, denied]));
        if (same !== undefined) this.join(same, this.place(this.known.no));
        if (this.find(at) === this.find(denied)) this.impossible = true;
      }
    }
  }

  private refuses(type: Term, value: Term): boolean {
    return this.known.compute("~", [value.value!, type.value!])?.value?.is
      .void ?? false;
  }

  private applyLaws(): void {
    this.refuse();
    const typed = new Set([...this.types.values()].flatMap((set) => [...set]));
    for (const type of typed) {
      for (const law of this.known.lawsOf(type)) this.applyLaw(law);
    }
  }

  private applyLaw(law: Law): void {
    if (this.impossible || this.nodes.length > MAX_NODES) return;
    if ([...subterms(law.body)].some((term) => tagOf(term) !== undefined)) {
      return this.applyToElements(law);
    }
    const members = law.names.map((name) =>
      [...this.types].filter(([at, types]) =>
        this.find(at) === at && (!name.type || types.has(name.type))
      ).map(([at]) => at)
    );
    const total = members.reduce((product, some) => product * some.length, 1);
    if (total > MAX_NODES) return;
    let readings: Reading[] = [new Map()];
    law.names.forEach((name, index) => {
      readings = readings.flatMap((reading) =>
        members[index].map((at) =>
          new Map(reading).set(name, this.oldest.get(at)!)
        )
      );
    });
    for (const reading of readings) this.applyAs(law, reading);
  }

  /**
   * An Invariant about elements is about the elements of the names declared
   * with the type, whichever element of them the claim speaks of.
   */
  private applyToElements(law: Law): void {
    const [name] = law.names;
    const { terms } = this.known;
    if (law.names.length !== 1) return;
    for (const element of [...this.placed.keys()]) {
      const [source] = element.parts;
      if (!element.op.startsWith("elem:") || source.type !== name.type) {
        continue;
      }
      const tag = /^(\d+)([LR]*)$/.exec(tagOf(element)!)!;
      const body = terms.bound(law.body, new Map([[name, source]]));
      this.record(
        terms.moved(body, 0, Number(tag[1]), tag[2]),
        law.always,
      );
    }
  }

  /**
   * One law about several things is applied where one of its sides is already
   * spoken of, and a law about one thing to everything of its type.
   */
  private applyAs(law: Law, reading: Reading): void {
    const { op, parts } = law.body;
    if (op === "=" && law.names.length > 1) {
      if (parts.every((part) => this.seen(part, reading) === undefined)) return;
    } else if (law.names.length > 1) {
      if (this.seen(parts[0] ?? law.body, reading) === undefined) return;
    }
    this.record(this.known.terms.bound(law.body, reading), law.always);
  }

  private record(body: Term, always: boolean): void {
    this.speakOf(body);
    if (body.op === "=" && always) this.equate(body.parts[0], body.parts[1]);
    else if (always) this.equate(body, this.known.yes);
    else if (body.op === "!" || body.op === "choice") {
      // Its no may be `[]` and not `()`, and the opposite of both is `<>`.
      this.equate(this.known.terms.of("!", body), this.known.yes);
    } else this.equate(body, this.known.no);
  }

  /**
   * A law answers `<>` or a no, and so nothing errors that it would answer the
   * error of. A list keeps an error, and one way of a choice may not be taken.
   */
  private speakOf(term: Term): void {
    const at = this.place(term);
    if (!this.spoken.has(at)) {
      this.spoken.add(at);
      this.changed = true;
    }
    if (LIST.test(term.op) || this.isLeaf(term)) return;
    const parts = term.op === "choice" ? term.parts.slice(0, 1) : term.parts;
    for (const part of parts) this.speakOf(part);
  }

  /** The class of `term` as `reading` takes its names, if it is spoken of. */
  private seen(term: Term, reading: Reading): number | undefined {
    const taken = reading.get(term);
    if (taken !== undefined) return this.place(taken);
    if (this.isLeaf(term)) return this.place(term);
    const parts: number[] = [];
    for (const part of term.parts) {
      const at = this.seen(part, reading);
      if (at === undefined) return undefined;
      parts.push(at);
    }
    const known = this.table.get(this.keyOf(term.op, parts));
    return known === undefined ? undefined : this.find(known);
  }
}
