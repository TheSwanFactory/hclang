/**
 * Asking a claim: `{a = -(-a)} ?:` (spec a31/08).
 *
 * A claim is a closure. Asking it runs its body as a call does, except that a
 * name with a type and no value stands for anything of its type, and so does
 * each name of its signature. An operator given such a stand-in builds a term.
 * The body therefore unfolds every definition it uses, because it calls them.
 * What it answers is settled from the Invariants of the types in it.
 *
 * What a stand-in is asked that has no rule here is not settled. Nothing falls
 * through to the rule for ordinary values, which would answer for the stand-in
 * and not for what it stands for.
 *
 * A claim is about the values for which it answers. One that errors on some
 * value has not been shown false by it. A stand-in stands for a value that
 * declares no members of its own.
 *
 * @module
 */
import { Frame } from "./frame.ts";
import type { MetaFrame } from "./meta-frame.ts";
import { FrameArray } from "./frame-array.ts";
import { FrameBits } from "./frame-bits.ts";
import { FrameHandle } from "./frame-handle.ts";
import { FrameLazy } from "./frame-lazy.ts";
import { FrameSchema } from "./frame-schema.ts";
import { FrameOperator } from "./frame-symbol.ts";
import { BoundMethod, type ReceiverState } from "./bound-method.ts";
import { isFrameMatcher } from "./frame-match.ts";
import { declaresInvariants, invariantsOf } from "./invariants.ts";
import {
  callSchemaPredicate,
  EnumerationSchemaMatcher,
  openNamesOf,
  schemaPredicateOf,
} from "./schema-matcher.ts";
import {
  freeElements,
  isAnswer,
  subterms,
  tagOf,
  type Term,
  Terms,
} from "./claim-term.ts";
import type { Knowledge, Law } from "./claim-graph.ts";
import { ClaimSolver } from "./claim-solver.ts";
import { Induction, type OpenFold } from "./claim-induction.ts";
import { isPlainList, isPlainValue, ObjectState } from "./claim-state.ts";
import {
  type Inquiry,
  inquiry,
  onlyWritingWhatItMakes,
  Unsettled,
  withInquiry,
} from "./inquiry.ts";

/** The binary operators that answer equal values for equal operands. */
const PURE: ReadonlySet<string> = new Set(["-", "+^", "+&", "+|"]);

/** The operators that read the elements of both sides. */
const PAIRING: ReadonlySet<string> = new Set(["|&|", "&|&"]);

/** The global operation `key` on two values, as an expression runs it. */
const operation = (
  key: string,
  left: Frame,
  right: Frame,
  receiverState?: ReceiverState,
): Frame => {
  const operator = new FrameOperator(key).called_by(left);
  return operator.call(right, Frame.nil, receiverState);
};

/**
 * What stands for a value while a claim is asked. It answers only what has a
 * rule here, and refuses every other question by leaving the claim unsettled.
 */
class StandIn extends Frame {
  constructor(public readonly term: Term, protected readonly asked: Asked) {
    super();
    // An error may print this, and what stands for a value is a frame there.
    this.id = this.id.replace(this.constructor.name, this.className());
  }

  /** It stands for a value, and an error is not one of those. */
  public override isFailedResult(): boolean {
    return false;
  }

  /** An error names the frame a name was looked for in, as for any value. */
  public override className(): string {
    return "Frame";
  }

  /**
   * What this answers when `on` is done to each value it may be, when it is one
   * of several. Undefined when it is not, and then `on` is not done.
   */
  public each(_on: (value: Frame) => Frame): Frame | undefined {
    return undefined;
  }

  /**
   * This as a list, when it is known to be one. What stands for a name is not:
   * what a name holds may be Bits, or code.
   */
  public asList(): Listed | undefined {
    return undefined;
  }

  /** The elements this hands out: where they come from, and any one of them. */
  public opened(depth: number, side = ""): Opened {
    const { terms } = this.asked;
    return {
      source: this.term,
      element: this.asked.standIn(terms.of(`elem:${depth}${side}`, this.term)),
    };
  }

  /** This, with its elements moved from one depth to another. */
  public moved(from: number, to: number, side: string): Frame {
    const term = this.asked.terms.moved(this.term, from, to, side);
    return term === this.term ? this : this.asked.standIn(term);
  }

  public override asContrast(): Frame {
    return isAnswer(this.term)
      ? this
      : this.asked.standIn(this.asked.terms.of("?:", this.term));
  }

  /** Nil applied to a value answers the value; a member has no rule. */
  public override call(argument: Frame): Frame {
    return argument === Frame.nil ? this : this.refuse("a member");
  }

  public override called_by(context: Frame, parameter: Frame): Frame {
    if (context instanceof FrameOperator) {
      if (context.operator === "?:") return this.asContrast();
      if (context.operator === "-") {
        return this.asked.standIn(this.asked.terms.of("neg", this.term));
      }
    }
    // A name being bound takes any value, and nil is one. An object that says
    // what applying it does is given any value but nil, which it never sees.
    // A name's handle declares nothing, so the object it holds is asked.
    if (
      (context.isSymbol() && context.awaitsValue()) ||
      (context.referent().applicationMethod() && !this.asked.mayBeNil(this))
    ) return context.apply(this, parameter);
    return this.refuse("a call");
  }

  public override apply(): Frame {
    return this.refuse("a call");
  }

  public override runHere(): Frame {
    return this;
  }

  public override equals(): Frame {
    return this.refuse("a comparison");
  }

  public override typeEquals(): Frame {
    return this.refuse("a comparison");
  }

  public override identical(): Frame {
    return this.refuse("a comparison");
  }

  public override valueType(): unknown {
    return this.refuse("its type");
  }

  public override declaredSchema(): Frame {
    return this.refuse("its type");
  }

  public override elements(): Frame[] {
    return this.refuse("its elements");
  }

  public override asArray(): Frame[] {
    return this.refuse("its elements");
  }

  public override operands(): Frame[] {
    return this.refuse("its elements");
  }

  public override sizeFor(): Frame {
    return this.refuse("its size");
  }

  public override nativeSize(): bigint {
    return this.refuse("its size");
  }

  public override toString(): string {
    return this.refuse("its text");
  }

  public override dataString(): string {
    return this.refuse("its text");
  }

  private refuse(step: string): never {
    throw new Unsettled(step);
  }
}

/** A list with no length, and then some known elements: `xs + [x]`. */
class StandInLonger extends StandIn {
  constructor(
    asked: Asked,
    private readonly list: StandInList,
    private readonly last: readonly Frame[],
  ) {
    super(
      asked.terms.of(
        "longer",
        list.term,
        asked.termOf(new FrameArray([...last])),
      ),
      asked,
    );
  }

  public override asList(): Listed {
    return { list: this.list, last: this.last };
  }

  public override opened(): Opened {
    throw new Unsettled("a longer list");
  }

  public override moved(from: number, to: number, side: string): Frame {
    return new StandInLonger(
      this.asked,
      this.list.moved(from, to, side),
      this.last.map((each) => this.asked.moved(each, from, to, side)),
    );
  }
}

/** Where the elements of a list come from, and what any one of them is. */
type Opened = { readonly source: Term; readonly element: Frame };

/**
 * A list as a claim has it: a list with no length, and then the elements known
 * at its end when it was made longer.
 */
type Listed = { readonly list: StandInList; readonly last?: readonly Frame[] };

/** What `&`, `|&|` or `&|&` answers: any one of its elements, and their source. */
class StandInList extends StandIn {
  constructor(
    asked: Asked,
    private readonly depth: number,
    public readonly source: Term,
    private readonly element: Frame,
  ) {
    super(
      asked.terms.of(`each:${depth}`, source, asked.termOf(element)),
      asked,
    );
  }

  public override asList(): Listed {
    return { list: this };
  }

  public override opened(depth: number, side = ""): Opened {
    return {
      source: this.source,
      element: this.asked.moved(this.element, this.depth, depth, side),
    };
  }

  public override moved(from: number, to: number, side: string): StandInList {
    const source = this.asked.terms.moved(this.source, from, to, side);
    return new StandInList(
      this.asked,
      this.depth + to - from,
      source,
      this.asked.moved(this.element, from, to, side),
    );
  }
}

/** What `c ? {x} : {y}` answers while `c` is not known: one of two values. */
class StandInChoice extends StandIn {
  constructor(
    asked: Asked,
    private readonly question: Term,
    private readonly whenYes: Frame,
    private readonly whenNo: Frame,
  ) {
    super(
      asked.terms.of(
        "choice",
        question,
        asked.termOf(whenYes),
        asked.termOf(whenNo),
      ),
      asked,
    );
  }

  /** Each way is taken, though only one of them happens, so neither writes. */
  public override each(on: (value: Frame) => Frame): Frame {
    const [yes, no] = [this.whenYes, this.whenNo].map((value) =>
      onlyWritingWhatItMakes(() => on(value))
    );
    return this.asked.choice(this.question, yes, no);
  }

  public override call(argument: Frame): Frame {
    return this.each((value) => value.call(argument));
  }

  public override moved(from: number, to: number, side: string): Frame {
    return this.asked.choice(
      this.asked.terms.moved(this.question, from, to, side),
      this.asked.moved(this.whenYes, from, to, side),
      this.asked.moved(this.whenNo, from, to, side),
    );
  }
}

/** `value` as a list, when it stands for one. */
const listOf = (value: Frame | undefined): Listed | undefined =>
  value instanceof StandIn ? value.asList() : undefined;

/** Some known elements, as a list. */
const known = (elements: readonly Frame[]): FrameArray =>
  new FrameArray([...elements]);

/** One claim under way. */
class Asked implements Inquiry, Knowledge {
  public readonly terms = new Terms();
  public readonly yes = this.terms.value("<>", Frame.all);
  public readonly no = this.terms.value("()", Frame.nil);
  private readonly solver = new ClaimSolver(this);
  private readonly names = new WeakMap<MetaFrame, Map<string, Frame>>();
  private readonly types: { type: Frame; term: Term }[] = [];
  private readonly laws = new Map<Term, Law[]>();
  /** The types with a law that could not be read. */
  private readonly unread = new Set<Term>();
  /** The lists with no length that were folded into an object. */
  private readonly folds: OpenFold[] = [];
  /** The element a step is run on, which is then not nil. */
  private notNil?: Term;
  /** Whether a law is being read, whose names stand for many things at once. */
  private inLaw = false;
  /** How many element-by-element calls this is inside. */
  private depth = 0;

  /** Runs `claim` on stand-ins and settles what it answers. */
  public answer(claim: Frame): Frame {
    const answer = withInquiry(this, () => {
      const said = callSchemaPredicate(claim, this.argumentFor(claim));
      // An error as a contrast is `<>`, and an error claims nothing.
      return said.isError() ? said : said.asContrast();
    });
    if (!(answer instanceof StandIn)) return answer;
    const settled = this.solver.settle(answer.term, new Set()) ??
      new Induction(this, this.solver, this.folds, this.readableTypes())
        .settle(answer.term);
    if (settled === undefined) throw new Unsettled("the claim");
    return settled ? Frame.all : Frame.nil;
  }

  public standsFor(owner: MetaFrame, name: string, schema: Frame): Frame {
    const known = this.names.get(owner) ?? new Map<string, Frame>();
    this.names.set(owner, known);
    const stand = known.get(name) ?? this.nameOf(schema);
    known.set(name, stand);
    return stand;
  }

  public standIn(term: Term): StandIn {
    return new StandIn(term, this);
  }

  public isOpen(value: Frame): boolean {
    return this.holdsStandIn(value.referent(), new Set());
  }

  public standsIn(value: Frame): boolean {
    return value.referent() instanceof StandIn;
  }

  public admits(type: Frame, value: Frame): boolean | undefined {
    const held = value.referent();
    if (!this.isOpen(held)) return undefined;
    const asked = this.membership(held, type.referent());
    if (asked === this.yes) return true;
    const settled = this.solver.settle(asked, freeElements(asked));
    if (settled === undefined) throw new Unsettled("a type");
    return settled;
  }

  /**
   * The question whether `value` is of `type`. A name is of the type it was
   * declared with, and that is known without reading the type's laws, so it
   * is so though one of them cannot be read (spec a32/01, 9.4). A signature
   * and `~` both ask here.
   */
  private membership(value: Frame, type: Frame): Term {
    const typed = this.typeTerm(type);
    const term = this.termOf(value);
    return term.type === typed
      ? this.yes
      : this.terms.of("~", term, this.readable(typed));
  }

  public operate(
    key: string,
    source: Frame,
    block: Frame,
    receiverState?: ReceiverState,
  ): Frame | undefined {
    const left = source.referent();
    const right = block.referent();
    if (!this.isOpen(left) && !this.isOpen(right)) return undefined;
    if (left.isError()) return left;
    if (right.isError()) return right;
    if (key === "?" || key === ":") {
      return left instanceof StandIn
        ? this.branch(key, left, right, receiverState)
        : undefined;
    }
    if (key === "=") {
      const same = this.sameLength(left, right);
      if (same) return same;
    }
    if (key === "=" || PURE.has(key)) {
      return this.standIn(
        this.terms.of(key, this.termOf(left), this.termOf(right)),
      );
    }
    for (const [side, other] of [[left, right], [right, left]]) {
      const each = side instanceof StandIn
        ? side.each((value) =>
          side === left
            ? operation(key, value, other, receiverState)
            : operation(key, other, value, receiverState)
        )
        : undefined;
      if (each) return each;
    }
    if (key === "~") return this.member(left, right);
    if (key === "&") return this.map(left, right, receiverState);
    if (PAIRING.has(key)) return this.pair(key, left, right);
    if (key === "|") {
      // What a marked name holds is written by the fold, and this runs a step
      // on something else, so the name would be read as it was before the
      // fold. An unmarked name withholds the write: the fold answers another
      // object, as it does for one no name holds. A group around a marked
      // name, `(o_)`, is no handle, so it is not refused here. That is right
      // by what a group does and not by this line: it withholds the write too
      // (`[0b1] | (o_); o_.n` is `0b0`).
      // kind test: an unmarked name withholds the write (a25/13 F8).
      const withheld = block instanceof FrameHandle && !block.isMutable();
      if (right !== block && !withheld && listOf(left)) {
        throw new Unsettled("a fold into a marked name");
      }
      return this.fold(left, right, receiverState);
    }
    if (key === "+") return this.longer(left, right);
    throw new Unsettled(key);
  }

  /** `frame` as a term of the claim. */
  public termOf(frame: Frame): Term {
    const value = frame.referent();
    if (value instanceof StandIn) return value.term;
    if (value === Frame.nil) return this.no;
    if (value === Frame.all) return this.yes;
    if (isPlainList(value)) {
      return this.terms.of(
        "list",
        ...value.elements().map((element) => this.termOf(element)),
      );
    }
    if (this.isOpen(value)) throw new Unsettled("a list with members");
    return isPlainValue(value)
      ? this.terms.value(`${value.className()} ${value.toString()}`, value)
      : this.typeTerm(value);
  }

  /** `frame` with its elements moved from one depth to another. */
  public moved(frame: Frame, from: number, to: number, side: string): Frame {
    if (from === to && side === "") return frame;
    const value = frame.referent();
    if (value instanceof StandIn) return value.moved(from, to, side);
    if (isPlainValue(value)) return value;
    if (!isPlainList(value)) throw new Unsettled("a closure in a list");
    return new FrameArray(
      value.elements().map((element) => this.moved(element, from, to, side)),
    );
  }

  /** Whether `frame` is nil, or its types do not say that it is not. */
  public mayBeNil(frame: Frame): boolean {
    if (!this.standsIn(frame)) return frame.referent().is.void === true;
    const term = this.termOf(frame);
    if (term === this.notNil) return false;
    const isNil = this.terms.of("=", term, this.no);
    return this.solver.settle(isNil, freeElements(isNil)) !== false;
  }

  /** One of two values, by a question that is not settled yet. */
  public choice(question: Term, whenYes: Frame, whenNo: Frame): Frame {
    return new StandInChoice(this, question, whenYes, whenNo);
  }

  public same(left: Frame, right: Frame): boolean {
    return left === right ||
      withInquiry(undefined, () => left.isEqualTo(right));
  }

  public compute(op: string, values: readonly Frame[]): Term | undefined {
    if (op === "list") {
      const list = new FrameArray([...values]);
      return this.terms.value(`list ${this.termOf(list).id}`, list);
    }
    const [left, right] = values;
    if (schemaPredicateOf(left)) return undefined;
    const answer = withInquiry(undefined, () => {
      if (op === "neg") return new FrameOperator("-").call(left);
      if (op === "?:") return left.asContrast();
      if (op === "fold") return operation("|", left, right);
      return operation(op, left, right);
    });
    return answer.isError() ? undefined : this.termOf(answer);
  }

  /** The laws a type states, read once as terms. */
  public lawsOf(type: Term): readonly Law[] {
    const known = this.laws.get(type);
    if (known) return known;
    const laws: Law[] = [];
    this.laws.set(type, laws);
    const { always, never } = invariantsOf(type.value!);
    for (const law of always) this.readLaw(type, law, true, laws);
    for (const law of never) this.readLaw(type, law, false, laws);
    if (!this.unread.has(type)) return laws;
    // What was read while this type was taken to be readable is dropped.
    const kept = laws.filter((law) =>
      ![...subterms(law.body)].some((term) =>
        term.op === "~" && term.parts[1] === type
      )
    );
    laws.splice(0, laws.length, ...kept);
    return laws;
  }

  public allRead(type: Term): boolean {
    this.lawsOf(type);
    return !this.unread.has(type);
  }

  public listedBy(type: Term): readonly Term[] {
    const schema = type.value!;
    return this.listsValues(schema)
      ? schema.asArray().map((value) => this.termOf(value))
      : [];
  }

  public someElements(list: Term): readonly Term[] {
    const listed = this.types.flatMap(({ type }) =>
      type.asArray().map((value) => value.referent()).filter(isPlainValue)
    );
    const type = list.type?.value;
    const values = new Set(
      [Frame.all, Frame.nil, ...listed].filter((value) =>
        !type ||
        withInquiry(undefined, () =>
          !operation("~", new FrameArray([value]), type).is.void)
      ).map((value) => this.termOf(value)),
    );
    return [...values];
  }

  /** The types met so far that one value can be shown to have. */
  private readableTypes(): Term[] {
    // Reading a law may meet another type, which is then read too.
    for (const { term } of this.types) this.lawsOf(term);
    return this.types.map(({ term }) => term).filter((type) => {
      try {
        // A law about elements says nothing of a value whose elements are not
        // spoken of.
        return this.readable(type) === type &&
          !this.lawsOf(type).some(({ body }) =>
            [...subterms(body)].some((term) => tagOf(term) !== undefined)
          );
      } catch (error) {
        if (!(error instanceof Unsettled)) throw error;
        return false;
      }
    });
  }

  private readLaw(type: Term, law: Frame, always: boolean, laws: Law[]): void {
    const { depth, inLaw } = this;
    this.depth = 0;
    this.inLaw = true;
    try {
      const read = this.lawOf(type, law, always);
      if (read) laws.push(read);
    } catch (error) {
      if (!(error instanceof Unsettled)) throw error;
      this.unread.add(type);
    } finally {
      this.depth = depth;
      this.inLaw = inLaw;
    }
  }

  private lawOf(type: Term, law: Frame, always: boolean): Law | undefined {
    const predicate = schemaPredicateOf(law);
    if (!predicate) {
      const name = this.terms.name(type);
      if (isFrameMatcher(law)) {
        const body = this.terms.of(
          "~",
          name,
          this.readable(this.typeTerm(law.referent())),
        );
        return { names: [name], body, always };
      }
      // A value says what is never there. That something is always there says
      // nothing of `=`, since a kind may match too.
      return always ? undefined : {
        names: [name],
        body: this.terms.of("=", name, this.termOf(law)),
        always,
      };
    }
    const names = this.namesOf(predicate, type);
    const answer = withInquiry(
      this,
      () => callSchemaPredicate(predicate, this.argumentOf(names)),
    );
    if (!(answer instanceof StandIn) || !isAnswer(answer.term)) {
      throw new Unsettled("a law");
    }
    return {
      names: names.map((name) => name.term),
      body: answer.term,
      always,
    };
  }

  /** A stand-in for each name `claim` must be given, or for `_`. */
  private namesOf(claim: Frame, type?: Term): StandIn[] {
    const open = openNamesOf(claim);
    if (open.length === 0) return [this.standIn(this.terms.name(type))];
    return open.map(({ schema }) =>
      schema ? this.nameOf(schema) : this.standIn(this.terms.name(type))
    );
  }

  private argumentFor(claim: Frame): Frame {
    return this.argumentOf(this.namesOf(claim));
  }

  private argumentOf(names: readonly Frame[]): Frame {
    return names.length === 1 ? names[0] : new FrameArray([...names]);
  }

  private nameOf(schema: Frame): StandIn {
    return this.standIn(this.terms.name(this.typeTerm(schema.referent())));
  }

  /**
   * The term for a value told apart by which it is. A read of a name copies a
   * type, so two types are one when they match alike and state the same laws.
   */
  private typeTerm(type: Frame): Term {
    const known = this.types.find((each) => sameType(each.type, type));
    if (known) return known.term;
    const term = this.terms.value(`type ${this.types.length}`, type);
    this.types.push({ type, term });
    return term;
  }

  /**
   * `type`, when what it admits rests only on what its elements are equal to,
   * and on laws that were read. Equal values are then admitted alike.
   */
  private readable(type: Term): Term {
    if (!this.listsValues(type.value!)) throw new Unsettled("a type");
    this.lawsOf(type);
    if (this.unread.has(type)) throw new Unsettled("a law");
    return type;
  }

  /** Whether all a schema lists, if anything, is plain values. */
  private listsValues(schema: Frame): boolean {
    const listed = schema instanceof FrameSchema
      ? schema.compiledMatcher() instanceof EnumerationSchemaMatcher
      : schema instanceof FrameArray;
    return listed &&
      schema.asArray().every((term) => isPlainValue(term.referent()));
  }

  private holdsStandIn(value: Frame, within: Set<Frame>): boolean {
    if (value instanceof StandIn) return true;
    if (!(value instanceof FrameArray) || within.has(value)) return false;
    within.add(value);
    return [...value.asArray(), ...Object.values(value.meta)].some((held) =>
      this.holdsStandIn(held.referent(), within)
    );
  }

  /** `?` and `:`, which run their right side for one answer and not the other. */
  private branch(
    key: string,
    left: StandIn,
    right: Frame,
    receiverState?: ReceiverState,
  ): Frame {
    const each = left.each((value) =>
      operation(key, value, right, receiverState)
    );
    if (each) return each;
    // What is run may not be, so it may not write what is there without it.
    const run = onlyWritingWhatItMakes(() => right.runHere(receiverState));
    // Only nil is `=` to `()`, so that is what both of these ask, of an answer
    // as of anything else (spec a32/01, 9.7).
    const isNil = this.terms.of("=", left.term, this.no);
    return key === "?"
      ? this.choice(isNil, Frame.nil, run)
      : this.choice(isNil, run, left);
  }

  private member(value: Frame, type: Frame): Frame {
    if (type === Frame.all || type === Frame.nil) return type;
    if (this.isOpen(type)) throw new Unsettled("~");
    const asked = this.membership(value, type);
    return asked === this.yes ? Frame.all : this.standIn(asked);
  }

  /** `xs & f`: what `f` answers for any one element of `xs`. */
  private map(
    list: Frame,
    receiver: Frame,
    receiverState?: ReceiverState,
  ): Frame | undefined {
    if (!schemaPredicateOf(receiver)) throw new Unsettled("&");
    if (!(list instanceof StandIn)) return undefined;
    const longer = list.asList();
    if (longer?.last) {
      const first = this.map(longer.list, receiver, receiverState);
      const rest = operation("&", known(longer.last), receiver, receiverState);
      // Mapping a list answers a list with nothing appended, or an error, which
      // is then the answer.
      const mapped = listOf(first);
      return mapped && !mapped.last
        ? new StandInLonger(this, mapped.list, rest.elements())
        : first;
    }
    const depth = this.depth;
    const { source, element } = list.opened(depth);
    this.depth++;
    let answer: Frame;
    try {
      // It is run as often as there are elements, and here once.
      answer = onlyWritingWhatItMakes(() =>
        receiver.collectingCopy().call(element, Frame.nil, receiverState)
      );
    } finally {
      this.depth = depth;
    }
    return answer.isError()
      ? answer
      : new StandInList(this, depth, source, answer);
  }

  private pair(key: string, left: Frame, right: Frame): Frame | undefined {
    if (!(left instanceof StandIn) && !(right instanceof StandIn)) {
      return undefined;
    }
    if (!(left instanceof StandIn) || !(right instanceof StandIn)) {
      throw new Unsettled(key);
    }
    const crossed = key === "&|&";
    if (!crossed) {
      const longer = this.pairLonger(left, right);
      if (longer) return longer;
    }
    const one = left.opened(this.depth, crossed ? "L" : "");
    const other = right.opened(this.depth, crossed ? "R" : "");
    const isCart = (term: Term): boolean =>
      [...subterms(term)].some(({ op }) => op === "cart");
    // Zipped, two carts go through their lists at different paces.
    if (
      !crossed && one.source !== other.source &&
      (isCart(one.source) || isCart(other.source))
    ) throw new Unsettled(key);
    return new StandInList(
      this,
      this.depth,
      crossed
        ? this.terms.of("cart", one.source, other.source)
        : this.terms.zip(one.source, other.source),
      new FrameArray([one.element, other.element]),
    );
  }

  /**
   * Pairs two lists from one source, of which either may be longer. They pair
   * up to the end of the source, and then what is known of both.
   */
  private pairLonger(left: StandIn, right: StandIn): Frame | undefined {
    const [one, other] = [left.asList(), right.asList()];
    if (!one?.last && !other?.last) return undefined;
    if (!one || !other || one.list.source !== other.list.source) {
      throw new Unsettled("lists of two lengths");
    }
    const first = this.pair("|&|", one.list, other.list) as StandInList;
    const [ones, others] = [one, other].map(({ last = [] }) => known(last));
    const last = operation("|&|", ones, others).elements();
    return last.length === 0 ? first : new StandInLonger(this, first, last);
  }

  /** Whether two longer lists are the same: first the lists, then the rest. */
  private sameLength(left: Frame, right: Frame): Frame | undefined {
    const [one, other] = [listOf(left), listOf(right)];
    if (
      !one?.last || !other?.last || one.last.length !== other.last.length
    ) return undefined;
    const { terms } = this;
    return this.choice(
      terms.of("=", one.list.term, other.list.term),
      this.standIn(
        terms.of(
          "=",
          this.termOf(known(one.last)),
          this.termOf(known(other.last)),
        ),
      ),
      Frame.nil,
    );
  }

  /**
   * `xs + [x]`. What a name holds may be Bits, which do not append, and
   * appending nil appends nothing.
   */
  private longer(list: Frame, more: Frame): Frame {
    const open = listOf(list);
    if (!open || !isPlainList(more)) throw new Unsettled("+");
    // Nothing appended is the list as it was (spec a32/01, 9.5).
    if (more.elements().length === 0) return list;
    if (more.elements().some((element) => this.mayBeNil(element))) {
      throw new Unsettled("appending what may be nil");
    }
    const { last = [] } = open;
    return new StandInLonger(this, open.list, [...last, ...more.elements()]);
  }

  /**
   * Folding into Bits is one act. Folding into an object is its parts, which
   * induction speaks of (spec a31/09). No other fold of an open list has a rule.
   */
  private fold(
    list: Frame,
    receiver: Frame,
    receiverState?: ReceiverState,
  ): Frame | undefined {
    if (receiver instanceof FrameBits) {
      return this.standIn(
        this.terms.of("fold", this.termOf(list), this.termOf(receiver)),
      );
    }
    const open = listOf(list);
    if (open) {
      const first = this.foldInto(open.list, receiver, receiverState);
      return open.last
        ? operation("|", known(open.last), first, receiverState)
        : first;
    }
    if (list instanceof StandIn || receiver instanceof StandIn) {
      throw new Unsettled("|");
    }
    return undefined;
  }

  /**
   * An object after a list with no length was folded into it. Each part of its
   * state stands for whatever it has become. One step is run here, on any one
   * element, to see what it makes of the parts.
   */
  private foldInto(
    list: StandInList,
    receiver: Frame,
    receiverState?: ReceiverState,
  ): Frame {
    if (this.depth > 0 || this.inLaw) {
      throw new Unsettled("a fold in a law, or in a call by element");
    }
    const state = ObjectState.of(receiver, (part) => this.termOf(part));
    const parts = state.parts.map((empty) => ({
      now: this.terms.name(),
      empty,
    }));
    const now = (): Frame =>
      state.holding(parts.map((part) => this.standIn(part.now)));
    const { source, element } = list.opened(0);
    // An object never sees nil, so nil leaves every part as it is.
    const skipped = this.mayBeNil(element)
      ? this.terms.of("=", this.termOf(element), this.no)
      : this.no;
    this.depth++;
    this.notNil = this.termOf(element);
    let after: Frame;
    try {
      after = onlyWritingWhatItMakes(() =>
        operation("|", new FrameArray([element]), now(), receiverState)
      );
    } finally {
      this.depth--;
      this.notNil = undefined;
    }
    const next = state.partsOf(after);
    this.folds.push({
      source,
      parts: parts.map((part, at) => ({
        ...part,
        next: skipped === this.no
          ? next[at]
          : this.terms.of("choice", skipped, part.now, next[at]),
      })),
    });
    return now();
  }
}

/** Whether two frames are one type, read twice. */
function sameType(left: Frame, right: Frame): boolean {
  if (left === right) return true;
  if (!(left instanceof FrameSchema) || !(right instanceof FrameSchema)) {
    return false;
  }
  if (left.compiledMatcher() !== right.compiledMatcher()) return false;
  if (!declaresInvariants(left) && !declaresInvariants(right)) return true;
  const [ones, others] = [invariantsOf(left), invariantsOf(right)];
  return ones.always.length === others.always.length &&
    ones.never.length === others.never.length &&
    ones.always.every((law, at) => law === others.always[at]) &&
    ones.never.every((law, at) => law === others.never[at]);
}

/**
 * What a claim is: `<>` when it is always so, `()` when it is never so, the
 * error it answered, or `$!.unsettled` and the claim.
 */
function ask(claim: Frame): Frame {
  // A claim asked inside a claim would be about the outer one's stand-ins.
  if (inquiry()) throw new Unsettled("a claim in a claim");
  try {
    return new Asked().answer(claim);
  } catch (error) {
    if (!(error instanceof Unsettled)) throw error;
    return Frame.error(`$!.unsettled ${claimText(claim)}`);
  }
}

/** A claim as it was written. */
const claimText = (claim: Frame): string =>
  (claim instanceof BoundMethod ? claim.methodBody() : claim).toString();

FrameLazy.ask = ask;
BoundMethod.ask = ask;
