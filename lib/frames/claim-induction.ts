/**
 * Induction over a fold (spec a31/09): a claim holds of a list with no length
 * when it holds of the empty one, and passes to one more element.
 *
 * What the list decides is held in **parts**: each part of the state of an
 * object the list is folded into, and whether two lists made from it are the
 * same. A part has a value for the empty list, and a value after one more
 * element given what every part was before.
 *
 * A claim alone is often too weak to pass. So facts that hold of the empty list
 * are supposed together, each one that a step can break is dropped, and that is
 * repeated until none is. What is left passes by itself.
 *
 * @module
 */
import { isAnswer, subterms, tagOf, type Term } from "./claim-term.ts";
import type { Knowledge } from "./claim-graph.ts";
import type { ClaimSolver } from "./claim-solver.ts";
import { type Part, Runs } from "./claim-runs.ts";

/** A list folded into an object, as the parts of the object's state. */
export interface OpenFold {
  /** Where the elements of the list come from. */
  readonly source: Term;
  readonly parts: readonly Part[];
}

/** The names of the lists a source draws on. */
function listsOf(source: Term): Set<Term> {
  return new Set([...subterms(source)].filter((term) => term.op === "name"));
}

/** Whether `term` speaks of one of `these`, other than of an element of it. */
function speaksOf(term: Term, these: ReadonlySet<Term>): boolean {
  return [...subterms(term, (part) => !part.op.startsWith("elem:"))].some(
    (part) => these.has(part),
  );
}

/** Whether `term` is about single values, and no element but `elements`. */
function isOfValues(term: Term, elements: ReadonlySet<Term>): boolean {
  return [...subterms(term, (part) => !part.op.startsWith("elem:"))].every(
    (part) => tagOf(part) === undefined || elements.has(part),
  );
}

export class Induction {
  constructor(
    private readonly known: Knowledge,
    private readonly solver: ClaimSolver,
    private readonly folds: readonly OpenFold[],
    /** The types a part of a state may have. */
    private readonly types: readonly Term[],
  ) {}

  /** Whether `claim` is always so or never so, or undefined when not settled. */
  public settle(claim: Term): boolean | undefined {
    const spoken = subterms(claim);
    const folds = this.folds.filter(({ parts }) =>
      parts.some(({ now }) => spoken.has(now))
    );
    if (folds.length === 0) return undefined;
    const [{ source }] = folds;
    if (folds.some((fold) => fold.source !== source)) return undefined;
    const lists = listsOf(source);
    if (![...lists].every((list) => this.speaksOfElements(list))) {
      return undefined;
    }
    const parts = folds.flatMap((fold) => fold.parts);
    const { terms } = this.known;
    const elements = new Set(terms.drawn(source, "0"));
    if (!folds.every((fold) => this.standsAlone(fold, lists, elements))) {
      return undefined;
    }
    const sames = this.sameLists(claim, source, elements);
    const asked = terms.bound(
      claim,
      new Map([...sames].map(([same, part]) => [same, part.now])),
    );
    if (speaksOf(asked, lists) || !isOfValues(asked, new Set())) {
      return undefined;
    }
    return this.induct(asked, parts, [...sames.values()], elements);
  }

  /**
   * What is known of the parts of `fold`, whatever list was folded: the types
   * they have, and those that stay as they start (spec a35/02d).
   */
  public static facts(
    known: Knowledge,
    solver: ClaimSolver,
    fold: OpenFold,
    types: readonly Term[],
  ): readonly Term[] {
    const induction = new Induction(known, solver, [fold], types);
    const lists = listsOf(fold.source);
    const elements = new Set(known.terms.drawn(fold.source, "0"));
    if (
      ![...lists].every((list) => induction.speaksOfElements(list)) ||
      !induction.standsAlone(fold, lists, elements)
    ) return [];
    const runs = new Runs(known, fold.parts, elements);
    return new ListSoFar(known, solver, fold.parts, [], elements)
      .knowing(induction.simpleFacts(fold.parts, runs)).all;
  }

  /** That a part has a type, or stays as it starts, unless `runs` break it. */
  private simpleFacts(parts: readonly Part[], runs: Runs): Term[] {
    const { terms } = this.known;
    return [
      ...parts.flatMap(({ now }) =>
        this.types.map((type) => terms.of("~", now, type))
      ),
      ...parts.map(({ now, empty }) => terms.of("=", now, empty)),
    ].filter((fact) => !runs.seen(fact).has(false));
  }

  /** A list's type may speak of its elements and of nothing else. */
  private speaksOfElements(list: Term): boolean {
    const type = list.type;
    if (!type) return true;
    if (!this.known.listsNothing(type)) return false;
    return this.known.lawsOf(type).every(({ names, body, always }) =>
      always && names.length === 1 && body.op === "=" &&
      body.parts.every((part) =>
        part.op === "each:0" && part.parts[0] === names[0] &&
        !speaksOf(part.parts[1], new Set(names))
      )
    ) && this.known.allRead(type);
  }

  /** The parts of every object a list was folded into. */
  private everyPart(): Set<Term> {
    return new Set(
      this.folds.flatMap(({ parts }) => parts.map(({ now }) => now)),
    );
  }

  /**
   * A fold starts from what no list decides, and a step reads its own state and
   * its own element.
   */
  private standsAlone(
    fold: OpenFold,
    lists: ReadonlySet<Term>,
    elements: ReadonlySet<Term>,
  ): boolean {
    const every = this.everyPart();
    const others = this.everyPart();
    for (const { now } of fold.parts) others.delete(now);
    return fold.parts.every(({ empty, next }) =>
      !speaksOf(empty, every) && !speaksOf(empty, lists) &&
      isOfValues(empty, new Set()) &&
      !speaksOf(next, others) && !speaksOf(next, lists) &&
      isOfValues(next, elements)
    );
  }

  /**
   * Each question in `claim` of whether two lists from `source` are the same. A
   * list made with what the whole of `source` was folded into is not one of
   * them, since it is another list for a shorter `source`.
   */
  private sameLists(
    claim: Term,
    source: Term,
    elements: ReadonlySet<Term>,
  ): Map<Term, Part> {
    const { terms, yes, no } = this.known;
    const every = this.everyPart();
    const sames = new Map<Term, Part>();
    const outside = (term: Term): boolean => tagOf(term) === undefined;
    for (const term of subterms(claim, outside)) {
      const isOfSource = (part: Term): boolean =>
        part.op === "each:0" && part.parts[0] === source;
      if (term.op !== "=" || !term.parts.every(isOfSource)) continue;
      const [left, right] = term.parts.map((part) => part.parts[1]);
      const last = terms.of("=", left, right);
      if (speaksOf(last, every) || !isOfValues(last, elements)) continue;
      const now = terms.of("answer", terms.name());
      const next = terms.of("choice", now, last, no);
      sames.set(term, { now, empty: yes, next });
    }
    return sames;
  }

  private induct(
    asked: Term,
    states: readonly Part[],
    sames: readonly Part[],
    elements: ReadonlySet<Term>,
  ): boolean | undefined {
    const { terms } = this.known;
    const runs = new Runs(this.known, [...states, ...sames], elements);
    const ways = [true, false].filter((way) => !runs.seen(asked).has(!way));
    if (ways.length === 0) return undefined;
    const likely = (facts: readonly Term[]): Term[] =>
      facts.filter((fact) => !runs.seen(fact).has(false));

    // Each kind of fact makes the next kind smaller to state and to prove.
    let list = new ListSoFar(this.known, this.solver, states, sames, elements);
    list = list.knowing([
      ...this.simpleFacts(states, runs),
      ...likely(list.linked()),
    ]);
    list = list.knowing(likely(list.pairs()));
    const now = new Set(states.map((part) => part.now));
    const ofLists = [...subterms(asked)].filter((term) =>
      isAnswer(term) && !term.value && !speaksOf(term, now)
    );
    list = list.knowing(likely(list.together(ofLists)));
    return ways.find((way) => list.keeps(way ? asked : terms.of("!", asked)));
  }
}

/** What is known of a list so far, and so of a list of any length. */
class ListSoFar {
  constructor(
    private readonly known: Knowledge,
    private readonly solver: ClaimSolver,
    private readonly states: readonly Part[],
    private readonly sames: readonly Part[],
    private readonly elements: ReadonlySet<Term>,
    private readonly facts: readonly Term[] = [],
    /** What each part is that was found to be the same as something else. */
    private readonly reading: ReadonlyMap<Term, Term> = new Map(),
  ) {}

  /** This, with the most of `facts` that hold of `[]` and pass together. */
  public knowing(facts: readonly Term[]): ListSoFar {
    let left = facts.map((fact) => this.read(fact)).filter((fact) =>
      this.holdsOfEmpty(fact)
    );
    for (;;) {
      const still = left.filter((fact) => this.passes(fact, left));
      if (still.length === left.length) break;
      left = still;
    }
    return this.with(left);
  }

  /** Whether `claim` holds of `[]`, and of one more element when it holds. */
  public keeps(claim: Term): boolean {
    const read = this.read(claim);
    return this.holdsOfEmpty(read) && this.passes(read, [read]);
  }

  /** All that was found to hold, with what was found to be the same said too. */
  public get all(): Term[] {
    const { terms } = this.known;
    return [
      ...this.facts,
      ...[...this.reading].map(([part, as]) => terms.of("=", part, as)),
    ];
  }

  /** That where two pairs of lists are the same, a third pair is too. */
  public linked(): Term[] {
    const { terms, yes, no } = this.known;
    const sames = this.sames.map(({ now }) => now);
    return sames.flatMap((one, at) =>
      sames.slice(at + 1).flatMap((other) =>
        sames.filter((third) => third !== one && third !== other).map((third) =>
          terms.of("choice", terms.of("choice", one, other, no), third, yes)
        )
      )
    );
  }

  /** That two parts which start the same are always the same. */
  public pairs(): Term[] {
    return this.states.flatMap((left, at) =>
      this.states.slice(at + 1).map((right) =>
        this.known.terms.of("=", left.now, right.now)
      )
    );
  }

  /**
   * That a part is its first value, or two parts are the same, just when one of
   * `answers` is so.
   */
  public together(answers: readonly Term[]): Term[] {
    const { terms } = this.known;
    const alike = [
      ...this.states.map(({ now, empty }) => terms.of("=", now, empty)),
      ...this.pairs(),
    ];
    return alike.flatMap((same) =>
      answers.map((answer) => terms.of("=", same, answer))
    );
  }

  /** What was proved the same is spoken of as one thing from here on. */
  private with(facts: readonly Term[]): ListSoFar {
    const { terms } = this.known;
    const parts = new Set(this.states.map(({ now }) => now));
    const reading = new Map(this.reading);
    const kept: Term[] = [];
    for (const fact of facts) {
      const [left, right] = fact.parts.map((part) =>
        terms.bound(part, reading)
      );
      const [from, to] = parts.has(right) ? [right, left] : [left, right];
      if (fact.op !== "=" || !parts.has(from)) {
        kept.push(fact);
        continue;
      }
      if (from === to) continue;
      for (const [part, as] of reading) {
        if (as === from) reading.set(part, to);
      }
      reading.set(from, to);
    }
    const read = (part: Part): Part => ({
      ...part,
      next: terms.bound(part.next, reading),
    });
    return new ListSoFar(
      this.known,
      this.solver,
      this.states.filter(({ now }) => !reading.has(now)).map(read),
      this.sames.map(read),
      this.elements,
      [...this.facts, ...kept].map((fact) => terms.bound(fact, reading))
        .filter((fact) => fact.op !== "~" || !fact.parts[0].value),
      reading,
    );
  }

  private read(term: Term, as?: "empty" | "next"): Term {
    const { terms } = this.known;
    const read = terms.bound(term, this.reading);
    if (!as) return read;
    const parts = [...this.states, ...this.sames];
    return terms.bound(
      read,
      new Map(parts.map((part) => [part.now, part[as]])),
    );
  }

  private holdsOfEmpty(fact: Term): boolean {
    return this.solver.follows(this.read(fact, "empty"), [], new Set());
  }

  private passes(fact: Term, supposed: readonly Term[]): boolean {
    return this.solver.follows(
      this.read(fact, "next"),
      [...this.facts, ...supposed],
      this.elements,
    );
  }
}
