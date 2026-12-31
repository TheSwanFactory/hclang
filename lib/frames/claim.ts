/**
 * Asking a claim: `{a = a.!.!} ?~ (.a Bit)` (spec a31/18).
 *
 * A claim is a closure. Asking it runs its body as a call does, except that
 * each name in the list after `?~` stands for anything of its type. An operator
 * given such a stand-in builds a term. The body therefore unfolds every
 * definition it uses, because it calls them. What it answers is settled from
 * what the types in it say.
 *
 * A name of type `<^C>` is what `C` answers when its own arguments stand for
 * anything. It is an object like any other that `C` makes, with stand-ins in
 * it, so its operators run as they are written. A name of type `<[T]>` is a
 * list with no length, and any one of its elements is what a name of type `T`
 * is.
 *
 * What a stand-in is asked that has no rule here is not settled. Nothing falls
 * through to the rule for ordinary values, which would answer for the stand-in
 * and not for what it stands for.
 *
 * A claim is about the values for which it answers. One that errors on some
 * value has not been shown false by it. An error that a list keeps is not the
 * claim's own, so what an operator answers where it errors is followed too
 * (`claim-faults.ts`). A stand-in stands for a value that
 * declares no members of its own.
 *
 * @module
 */
import { Frame } from "./frame.ts";
import { FrameArray } from "./frame-array.ts";
import { FrameBits, type Grain } from "./frame-bits.ts";
import { FrameHandle } from "./frame-handle.ts";
import { FrameInt } from "./frame-int.ts";
import { FrameLazy } from "./frame-lazy.ts";
import { FrameListType } from "./frame-list-type.ts";
import { FrameParentType } from "./frame-parent-type.ts";
import { FrameSchema } from "./frame-schema.ts";
import { FrameType } from "./frame-type.ts";
import { FrameOperator } from "./frame-symbol.ts";
import { BoundMethod, type ReceiverState } from "./bound-method.ts";
import { isFrameMatcher } from "./frame-match.ts";
import { declaresInvariants, invariantsOf } from "./invariants.ts";
import {
  admits,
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
import { APART, Count } from "./claim-count.ts";
import type { Knowledge, Law } from "./claim-graph.ts";
import { ClaimSolver } from "./claim-solver.ts";
import { Induction, type OpenFold } from "./claim-induction.ts";
import { everyWay, FaultError, Faults, type Outcome } from "./claim-faults.ts";
import { ClosureSignature } from "./closure-signature.ts";
import { type Examples, examplesOf } from "./claim-examples.ts";
import { subjectOf } from "./error-subject.ts";
import { RepetitionBitLayout } from "./schema-bit-layout.ts";
import { isPlainList, isPlainValue, ObjectState } from "./claim-state.ts";
import {
  asExample,
  ElementFailed,
  type Inquiry,
  mayAsk,
  onlyWritingWhatItMakes,
  Unsettled,
  withInquiry,
} from "./inquiry.ts";

/** The binary operators that answer equal values for equal operands. */
const PURE: ReadonlySet<string> = new Set(["-", "+^", "+&", "+|"]);

/** The operators that work on Bits bit by bit, and so on each piece. */
const BITWISE: ReadonlySet<string> = new Set(["+^", "+&", "+|"]);

/** How many ways the elements a count is over may be taken. */
const MAX_WAYS = 1024;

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
  constructor(public readonly term: Term, public readonly asked: Asked) {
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
   * This as a list, when it is known to be one: its segments, in order. What
   * stands for a name is not: what a name holds may be Bits, or code.
   */
  public asList(): readonly Segment[] | undefined {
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

  public override opposite(): Frame {
    return this.asked.operated("!", this);
  }

  /** Whether this may be an object, whose own operators answer for it. */
  public mayBeMade(): boolean {
    return false;
  }

  /** Nil applied to a value answers the value; a member but `.!` has no rule. */
  public override call(argument: Frame): Frame {
    if (argument.isSymbol() && argument.asksReceiver()) {
      return argument.called_by(this);
    }
    return argument === Frame.nil ? this : this.refuse("a member");
  }

  public override called_by(context: Frame, parameter: Frame): Frame {
    if (context instanceof FrameOperator) {
      if (context.operator === "-") {
        return this.asked.operated("neg", this);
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

  public override sizeFor(key: string): Frame {
    return this.asked.sizeOf(this, key);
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

/**
 * Lists put one after another: `xs + [x]`, or `xs + ys` (spec a35/11). At least
 * one of them has no length.
 */
class StandInJoined extends StandIn {
  constructor(asked: Asked, private readonly segments: readonly Segment[]) {
    super(
      asked.terms.of(
        "joined",
        ...segments.map((each) => termOfPart(asked, each)),
      ),
      asked,
    );
  }

  public override asList(): readonly Segment[] {
    return this.segments;
  }

  public override opened(): Opened {
    throw new Unsettled("a joined list");
  }

  public override moved(from: number, to: number, side: string): Frame {
    return new StandInJoined(
      this.asked,
      this.segments.map((segment) =>
        segment instanceof StandInList
          ? segment.moved(from, to, side)
          : segment.map((each) => this.asked.moved(each, from, to, side))
      ),
    );
  }
}

/** Where the elements of a list come from, and what any one of them is. */
type Opened = { readonly source: Term; readonly element: Frame };

/**
 * What a list is made of, one after another: a list with no length, or some
 * known elements. A list has no two runs of known elements side by side, and no
 * empty one.
 */
type Segment = StandInList | readonly Frame[];

/** A segment as a term: what it is as a list of its own. */
const termOfPart = (asked: Asked, segment: Segment): Term =>
  segment instanceof StandInList
    ? segment.term
    : asked.wholeTerm(new FrameArray([...segment]));

/** The element of a list, made again at another depth and side of a cart. */
type Remade = (depth: number, side: string) => Frame;

/** What `&`, `|&|` or `&|&` answers: any one of its elements, and their source. */
class StandInList extends StandIn {
  constructor(
    asked: Asked,
    public readonly depth: number,
    public readonly source: Term,
    public readonly element: Frame,
    /** Makes the element again at another depth, for one that is an object. */
    public readonly remade: Remade,
    term = asked.terms.of(`each:${depth}`, source, asked.wholeTerm(element)),
  ) {
    super(term, asked);
  }

  public override asList(): readonly Segment[] {
    return [this];
  }

  public override opened(depth: number, side = ""): Opened {
    const { asked, element } = this;
    const stays = depth === this.depth && side === "";
    return {
      source: this.source,
      element: !stays && asked.isMade(element)
        ? this.remade(depth, side)
        : asked.moved(element, this.depth, depth, side),
    };
  }

  public override moved(from: number, to: number, side: string): StandInList {
    const source = this.asked.terms.moved(this.source, from, to, side);
    return new StandInList(
      this.asked,
      this.depth + to - from,
      source,
      this.asked.moved(this.element, from, to, side),
      (depth, inner) => this.remade(depth, inner),
    );
  }
}

/**
 * A list whose elements may be errors, for some values (spec a35/02d). `inner`
 * is the list as it is when none is. The term says what each element is in
 * every case, so another list is `=` to it when it is alike in each.
 */
class StandInKept extends StandInList {
  constructor(
    term: Term,
    public readonly inner: StandInList,
    /** Whether an element is an error whenever anything in its step errs. */
    public readonly passesOn: boolean,
    /** Makes the element again, in the step that is run on it. */
    private readonly again?: Remade,
  ) {
    super(
      inner.asked,
      inner.depth,
      inner.source,
      inner.element,
      inner.remade,
      term,
    );
  }

  /** The element is made in the step it is given to, which may be an error. */
  public override opened(depth: number, side = ""): Opened {
    if (!this.again) throw new Unsettled("an element that may be an error");
    return { source: this.source, element: this.again(depth, side) };
  }

  public override moved(from: number, to: number, side: string): StandInList {
    return new StandInKept(
      this.asked.terms.moved(this.term, from, to, side),
      this.inner.moved(from, to, side),
      this.passesOn,
    );
  }
}

/** What `c ? {x} : {y}` answers while `c` is not known: one of two values. */
class StandInChoice extends StandIn {
  constructor(
    asked: Asked,
    public readonly question: Term,
    private readonly whenYes: Frame,
    private readonly whenNo: Frame,
  ) {
    super(
      asked.terms.of(
        "choice",
        question,
        asked.wholeTerm(whenYes),
        asked.wholeTerm(whenNo),
      ),
      asked,
    );
  }

  /** An error is asked for itself too, since it is no part of a value. */
  public override mayBeMade(): boolean {
    return this.ways().some((way) =>
      this.mayFail(way) || this.asked.isMade(way)
    );
  }

  private mayFail(way: Frame): boolean {
    const value = way.referent();
    return value.isError() ||
      (value instanceof StandInChoice && value.mayBeMade());
  }

  public override opposite(): Frame {
    return this.mayBeMade() ? this.each(oppositeOf) : super.opposite();
  }

  /** Both ways, for a question that is asked of each. */
  public ways(): readonly Frame[] {
    return [this.whenYes, this.whenNo];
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

/**
 * What stands for one piece of Bits: one of the values that a piece of its
 * grain can be (spec a35/02). Its opposite is such a piece too.
 */
class StandInPiece extends StandIn {
  constructor(term: Term, asked: Asked, public readonly grain: Grain) {
    super(term, asked);
  }

  public override opposite(): Frame {
    return this.asked.piece(this.asked.terms.of("!", this.term), this.grain);
  }

  public override moved(from: number, to: number, side: string): Frame {
    const term = this.asked.terms.moved(this.term, from, to, side);
    return term === this.term ? this : this.asked.piece(term, this.grain);
  }
}

/**
 * A row of Bits with no length (spec a35/02). It is the fold of its pieces,
 * which are kept as the list they would be. It is not that list: what is
 * appended to it is Bits, and it is `=` to no list.
 */
class StandInRow extends StandIn {
  constructor(
    asked: Asked,
    public readonly grain: Grain,
    /** The pieces, as a list: with no length, joined, or of known pieces. */
    public readonly pieces: Frame,
  ) {
    super(asked.terms.of(`row:${grain}`, asked.wholeTerm(pieces)), asked);
  }

  public override moved(from: number, to: number, side: string): Frame {
    const pieces = this.asked.moved(this.pieces, from, to, side);
    return pieces === this.pieces ? this : this.asked.rowOf(this.grain, pieces);
  }

  /** The opposite of a row is the row of the opposites of its pieces. */
  public override opposite(): Frame {
    return this.asked.rowOf(
      this.grain,
      this.asked.mapped(this.pieces, (piece) => oppositeOf(piece)),
    );
  }
}

/** A whole number counted from lists with no length (spec a35/11). */
class StandInCount extends StandIn {
  constructor(term: Term, asked: Asked, public readonly count: Count) {
    super(term, asked);
  }

  public override opposite(): Frame {
    throw new Unsettled("the opposite of a count");
  }

  public override moved(from: number, to: number, side: string): Frame {
    const { terms } = this.asked;
    return this.asked.counted(
      this.count.mapped((term) => terms.moved(term, from, to, side)),
    );
  }
}

/** What `|&` keeps of a list with no length. Only how many is known of it. */
class StandInFilter extends StandIn {
  constructor(term: Term, asked: Asked, public readonly size: Frame) {
    super(term, asked);
  }

  public override moved(from: number, to: number, side: string): Frame {
    return new StandInFilter(
      this.asked.terms.moved(this.term, from, to, side),
      this.asked,
      this.asked.moved(this.size, from, to, side),
    );
  }

  public override sizeFor(key: string): Frame {
    return key === Frame.kCOUNT ? this.size : super.sizeFor(key);
  }
}

/**
 * A list whose elements are those of `inner`, in an order that is not known
 * (spec a35/11c). It is told apart from every other, so it is `=` only to
 * itself. What does not depend on the order is known of it.
 */
class StandInShuffled extends StandIn {
  constructor(term: Term, asked: Asked, public readonly inner: Frame) {
    super(term, asked);
  }

  public override moved(from: number, to: number, side: string): Frame {
    return new StandInShuffled(
      this.asked.terms.moved(this.term, from, to, side),
      this.asked,
      this.asked.moved(this.inner, from, to, side),
    );
  }

  public override sizeFor(key: string): Frame {
    return this.asked.sizeOf(this.inner, key);
  }
}

/** What `.!` answers for `value`, as `compute` asks it. */
const oppositeOf = (value: Frame): Frame =>
  value.referent().opposite() ?? Frame.error("$!.name-missing .!");

/** The segments of `value`, when it stands for a list. */
const listOf = (value: Frame | undefined): readonly Segment[] | undefined =>
  value instanceof StandIn ? value.asList() : undefined;

/** The segments of `value`, when it is a list, whether or not it is open. */
const segmentsOf = (value: Frame): readonly Segment[] | undefined =>
  listOf(value) ??
    (!isPlainList(value)
      ? undefined
      : value.elements().length === 0
      ? []
      : [value.elements()]);

/** `value`, in some order when its own is not known. */
const orderedAnyhow = (value: Frame): Frame =>
  value instanceof StandInShuffled ? value.inner : value;

/** Whether `list` is known to hold something. */
const holdsSome = (list: readonly Segment[] | undefined): boolean =>
  list?.some((segment) => !(segment instanceof StandInList)) ?? false;

/** Where the elements that `list` hands out come from. */
const sourceOf = (list: StandIn): Term =>
  list instanceof StandInList ? list.source : list.opened(0).source;

/** Some known elements, as a list. */
const known = (elements: readonly Frame[]): FrameArray =>
  new FrameArray([...elements]);

/** The first segments of two lists that are in step, and what comes after. */
type InStep = {
  readonly left: Segment;
  readonly right: Segment;
  readonly ones: readonly Segment[];
  readonly others: readonly Segment[];
};

/**
 * What is as long at the start of two lists: elements from one source, or as
 * many known ones as both have. Undefined when neither is so.
 */
function inStep(
  [left, ...ones]: readonly Segment[],
  [right, ...others]: readonly Segment[],
): InStep | undefined {
  if (!left || !right) return undefined;
  if (left instanceof StandInList || right instanceof StandInList) {
    return left instanceof StandInList && right instanceof StandInList &&
        left.source === right.source
      ? { left, right, ones, others }
      : undefined;
  }
  const both = Math.min(left.length, right.length);
  const after = (part: readonly Frame[], rest: Segment[]): Segment[] =>
    part.length > both ? [part.slice(both), ...rest] : rest;
  return {
    left: left.slice(0, both),
    right: right.slice(0, both),
    ones: after(left, ones),
    others: after(right, others),
  };
}

/** What is as long at the end of two lists, and what comes before it. */
function inStepAtEnd(
  ones: readonly Segment[],
  others: readonly Segment[],
): InStep | undefined {
  const turned = (list: readonly Segment[]): Segment[] =>
    list.map((each) => each instanceof StandInList ? each : [...each].reverse())
      .reverse();
  const found = inStep(turned(ones), turned(others));
  if (!found) return undefined;
  const [[left], [right]] = [[found.left], [found.right]].map(turned);
  return {
    left,
    right,
    ones: turned(found.ones),
    others: turned(found.others),
  };
}

/** The pieces of Bits that is a whole number of them, as a list. */
const piecesOfBits = (bits: FrameBits, grain: Grain): FrameArray =>
  known(
    bits.bitLength() === 0
      ? []
      : new FrameBits(bits.unsignedValue(), bits.bitLength(), grain).elements(),
  );

/** One claim under way. */
class Asked implements Inquiry, Knowledge {
  public readonly terms = new Terms();
  public readonly yes = this.terms.value("<>", Frame.all);
  public readonly no = this.terms.value("()", Frame.nil);
  public readonly empty = this.compute("list", [])!;
  private readonly solver = new ClaimSolver(this);
  /** The kinds of object met so far, told apart by what no name decides. */
  private readonly shapes: { slots: readonly Slot[]; term: Term }[] = [];
  /** The objects being read as terms, outermost first. */
  private readonly within = new Set<Frame>();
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
  /** Whether what stands for an element of a list is being made. */
  private inElement = false;
  /** The counts met so far, by the term that stands for each. */
  private readonly counts = new Map<Term, Count>();
  /** How many lists were met whose order is not known. */
  private shuffles = 0;
  /** How many element-by-element calls this is inside. */
  private depth = 0;
  /** The steps under way, outermost first, and the faults met in each. */
  private steps: Step[] = [];
  private readonly pieceTypes = new Map<Grain, Frame>();
  /**
   * Where the one piece of a row of one bit comes from (`filledPairsOf`). That it
   * holds one is not stated, so what is concluded holds of any length.
   */
  private readonly single = this.terms.name();
  /** What is known of the parts of each fold, once it was asked. */
  private readonly facts = new Map<OpenFold, readonly Term[]>();
  /** Whether each term is known to be a value, whatever its names are. */
  private readonly values = new Map<Term, boolean>();

  /** @param faults The faults of the claim itself, and not of a step in it. */
  constructor(private faults: Faults) {}

  private run(claim: Frame): Frame {
    return withInquiry(
      this,
      () => callSchemaPredicate(claim, this.argumentFor(claim)).referent(),
    );
  }

  /**
   * Runs `claim` on stand-ins and settles what it answers.
   *
   * @param claim The claim, with the names it is about as its signature.
   * @param written The claim as it was written, for an error that names it.
   */
  public answer(claim: Frame, written: string): Frame {
    const answer = this.run(claim);
    if (answer.isError() || answer === Frame.all) return answer;
    // A claim that answers `[]` has said no, as `?` reads it (spec a35/04).
    if (!(answer instanceof StandIn) && answer.denies()) return Frame.nil;
    if (this.neverAnswers(answer)) {
      // What stands for several values has no text, so the claim is named.
      const subject = this.isOpen(answer) ? written : subjectOf(answer);
      return Frame.error(`$!.type-error <<>, ()> ${subject}`);
    }
    // A claim is not about values for which it errors, so an error among what
    // it may answer says neither yes nor no.
    const [ifYes, ifNo] = [this.yes, this.no].map((said) =>
      this.answerTerm(answer, said)
    );
    if (ifYes === ifNo) {
      const settled = this.settledTerm(ifYes);
      if (settled === undefined) throw new Unsettled("the claim");
      return settled ? Frame.all : Frame.nil;
    }
    if (this.settledTerm(ifYes) === true) return Frame.all;
    if (this.settledTerm(ifNo) === false) return Frame.nil;
    throw new Unsettled("the claim");
  }

  private settledTerm(answer: Term): boolean | undefined {
    return this.solver.settle(answer, new Set()) ??
      new Induction(this, this.solver, this.folds, this.readableTypes())
        .settle(answer);
  }

  /** `answer` as a term, with `said` in place of each error it may be. */
  private answerTerm(answer: Frame, said: Term): Term {
    const value = answer.referent();
    if (value.isError()) return said;
    if (value instanceof StandInChoice && value.mayBeMade()) {
      const [yes, no] = value.ways().map((way) => this.answerTerm(way, said));
      return this.terms.of("choice", value.question, yes, no);
    }
    const term = this.termOf(value);
    if (isAnswer(term)) return term;
    // `[]` is a no, and something open may be known to be one (spec a35/04).
    if (this.isEmpty(term) === true) return this.no;
    throw new Unsettled("neither yes nor no");
  }

  /**
   * Whether `answer` is no answer, neither `<>` nor a no, whatever the names
   * stand for. A list that holds something and an object never are. A value
   * that may be one is not known to be.
   */
  private neverAnswers(answer: Frame): boolean {
    if (answer instanceof StandInChoice) {
      return answer.ways().every((way) => this.neverAnswers(way.referent()));
    }
    if (!(answer instanceof StandIn)) {
      return !answer.isError() && answer !== Frame.all && !answer.denies();
    }
    const list = answer.asList();
    // One with no known element may hold none, and `[]` is a no.
    if (list) return holdsSome(list);
    // A row of Bits is no list, so an empty one is not a no.
    if (answer instanceof StandInRow) return true;
    if (answer instanceof StandInCount) return true;
    return !isAnswer(answer.term) && this.isEmpty(answer.term) === false &&
      [this.yes, this.no].every((side) =>
        this.solver.settle(
          this.terms.of("=", answer.term, side),
          new Set(),
        ) === false
      );
  }

  /** Whether `term` is always `[]`, or never. */
  private isEmpty(term: Term): boolean | undefined {
    return this.solver.settle(
      this.terms.of("=", term, this.empty),
      new Set(),
    );
  }

  public standIn(term: Term): StandIn {
    return new StandIn(term, this);
  }

  /** What the operator `op` answers for `value` alone. */
  public operated(op: string, value: StandIn): Frame {
    if (value instanceof StandInCount && op === "neg") {
      return this.counted(value.count.opposite(), false);
    }
    const term = this.terms.of(op, value.term);
    // An answer is one of two, and each has an opposite.
    const isValue = op === "!" && isAnswer(value.term);
    return (isValue ? undefined : this.fault(term)) ?? this.standIn(term);
  }

  /**
   * The error of the operator that `term` is, if it errors here. One that is
   * known to answer a value never does. A law is taken to hold, and what is
   * asked in it then answers.
   */
  private fault(term: Term): Frame | undefined {
    // Reading a law is what tells which are values, so it does not ask.
    if (!this.inLaw && this.isValue(term)) return undefined;
    const key = `${term.id}`;
    return this.faultsOf(term).fails(key, term)
      ? new FaultError(key)
      : undefined;
  }

  /**
   * Whether `term` is a value whatever its names stand for: what the types list
   * for them never errors, or a law speaks of it.
   */
  private isValue(term: Term): boolean {
    const within = subterms(term);
    const given = this.folds.filter(({ parts }) =>
      parts.some(({ now }) => within.has(now))
    ).flatMap((fold) => this.factsOf(fold));
    // What a list decided is known only once it is folded.
    const known = this.values.get(term);
    if (known === true || (known === false && given.length === 0)) return known;
    const { terms, solver } = this;
    const found = solver.follows(
      terms.of("value?", term),
      given,
      freeElements(term),
    );
    this.values.set(term, found);
    return found;
  }

  /** What is known of the parts of `fold`, worked out once. */
  private factsOf(fold: OpenFold): readonly Term[] {
    let facts = this.facts.get(fold);
    if (!facts) {
      // A part that starts as one piece of Bits may be such a piece always,
      // though no type in the claim says so. That is asked, and not taken.
      const grains = new Set(
        fold.parts.map(({ empty }) =>
          empty.value && this.pieceGrain(empty.value)
        ),
      );
      const pieces = [...grains].flatMap((grain) =>
        grain === undefined ? [] : [this.typeTerm(this.pieceType(grain))]
      );
      const types = new Set([...this.readableTypes(), ...pieces]);
      facts = Induction.facts(this, this.solver, fold, [...types]);
      this.facts.set(fold, facts);
    }
    return facts;
  }

  /**
   * The faults that `term` is one of. An operator on an element errors for some
   * elements and not for others, so it is a fault of the step that is run on
   * that element. So is one on the state of an object a list is folded into.
   */
  private faultsOf(term: Term): Faults {
    const parts = subterms(term);
    const depths = [...freeElements(term)].map((each) =>
      parseInt(tagOf(each)!)
    );
    const depth = Math.max(-1, ...depths);
    const step = this.steps.findLast((each) =>
      each.depth === depth || each.parts.some((part) => parts.has(part))
    );
    if (step) return step.faults;
    if (depth >= 0) throw new Unsettled("an element that may be an error");
    return this.faults;
  }

  /** Runs `step` as `everyWay` does, at the present depth. */
  private stepped(
    step: () => Frame,
    parts: readonly Term[] = [],
  ): Generator<Outcome<Frame>, void> {
    const { depth } = this;
    return everyWay((faults) => {
      this.steps.push({ depth, parts, faults });
      try {
        return step();
      } finally {
        this.steps.pop();
      }
    });
  }

  /** What stands for one piece of Bits of `grain`. */
  public piece(term: Term, grain: Grain): StandIn {
    return new StandInPiece(term, this, grain);
  }

  /** The row of Bits of `grain` whose pieces are the list `pieces`. */
  public rowOf(grain: Grain, pieces: Frame): Frame {
    return this.isOpen(pieces)
      ? new StandInRow(this, grain, pieces)
      : operation("|", pieces, new FrameBits(0n, 0, grain));
  }

  /** `list`, in an order that is not known, unless there is only one. */
  private shuffled(list: Frame): Frame {
    const inner = orderedAnyhow(list);
    if (!this.isOpen(inner)) throw new Unsettled("an order");
    const op = `shuffled:${this.shuffles++}`;
    return new StandInShuffled(
      this.terms.of(op, this.wholeTerm(inner)),
      this,
      inner,
    );
  }

  /** What stands for `count`, or the number it is. */
  public counted(count: Count, whole = true): Frame {
    const { value } = count;
    if (value !== undefined) {
      return whole && value >= 0n ? Frame.count(value) : new FrameInt(value);
    }
    const term = this.countTerm(count);
    return new StandInCount(term, this, count);
  }

  /**
   * The term of `count`. Its operator says which sum of products it is, so two
   * counts have one term when they are one sum.
   */
  private countTerm(count: Count): Term {
    const { value, products, over } = count;
    if (value !== undefined) return this.termOf(this.counted(count));
    const parts = [...new Set(products.flatMap((each) => each.of))];
    const spelled = products.map(({ times, of }) =>
      [times, ...of.map((term) => parts.indexOf(term))].join("*")
    );
    const term = this.terms.of(
      `count:${spelled.join("+")}/${over}`,
      ...parts,
    );
    this.counts.set(term, count);
    return term;
  }

  /** `value` as a count, when it is a whole number. */
  private countOf(value: Frame | undefined): Count | undefined {
    if (value instanceof StandInCount) return value.count;
    // Other rungs of numbers, as a ratio, are not whole.
    return value instanceof FrameInt && isPlainValue(value)
      ? Count.known(value.data)
      : undefined;
  }

  /** What an operator answers for whole numbers of which one is counted. */
  private reckon(key: string, left: Frame, right: Frame): Frame {
    if (key === "=") {
      return this.standIn(
        this.equal(this.wholeTerm(left), this.wholeTerm(right)),
      );
    }
    const [one, other] = [this.countOf(left), this.countOf(right)];
    if (!one || !other) throw new Unsettled(key);
    const answer = key === "+"
      ? one.plus(other)
      : key === "-"
      ? one.plus(other.opposite())
      : key === "*"
      ? one.times(other)
      : undefined;
    if (!answer) throw new Unsettled(key);
    return this.counted(answer, key !== "-");
  }

  /** The question whether two terms are `=`, of which one is a count. */
  private equalCounts(left: Term, right: Term): Term {
    // No number is nil.
    if (left === this.no || right === this.no) return this.no;
    const [one, other] = [left, right].map((term) =>
      this.counts.get(term) ?? this.countOf(term.value)
    );
    if (!one || !other) return this.terms.of("=", left, right);
    const apart = one.plus(other.opposite()).reduced();
    if (apart.value !== undefined) {
      return apart.value === 0n ? this.yes : this.no;
    }
    if (apart.isNeverZero()) return this.no;
    // `a = b` and `b + c = a + c` are one question.
    return this.terms.of(
      "=",
      this.countTerm(apart),
      this.termOf(Frame.count(0n)),
    );
  }

  /** `.#` of a list with no length, or of a row of Bits. */
  public sizeOf(value: Frame, key: string): Frame {
    if (key !== Frame.kCOUNT || this.inLaw) throw new Unsettled("its size");
    if (value instanceof StandInRow) return this.sizeOf(value.pieces, key);
    if (value instanceof StandInPiece) return Frame.count(1n);
    if (value instanceof StandIn && !value.asList()) {
      // A name is known to be a list only by its type.
      if (value instanceof StandInShuffled) return value.sizeFor(key);
      const type = value.term.type?.value;
      if (!type || !(plainType(type) instanceof FrameListType)) {
        throw new Unsettled("its size");
      }
      return this.counted(this.kept(value.opened(this.depth).source));
    }
    let count = Count.known(0n);
    for (const segment of segmentsOf(value)!) {
      if (segment instanceof StandInKept) throw new Unsettled("its size");
      count = count.plus(
        segment instanceof StandInList
          ? this.kept(segment.source)
          : Count.known(BigInt(segment.length)),
      );
    }
    return this.counted(count);
  }

  /** `xs |& f`: how many elements `f` does not deny, since that is asked. */
  private filter(
    list: Frame,
    receiver: Frame,
    receiverState?: ReceiverState,
  ): Frame | undefined {
    if (this.inLaw || !schemaPredicateOf(receiver)) throw new Unsettled("|&");
    const pieces = orderedAnyhow(
      list instanceof StandInRow ? list.pieces : list,
    );
    if (!(pieces instanceof StandIn)) return undefined;
    const answers = operation("&", pieces, receiver, receiverState);
    const segments = segmentsOf(answers);
    if (!segments) throw new Unsettled("|&");
    let size = Count.known(0n);
    for (const segment of segments) {
      if (segment instanceof StandInKept) throw new Unsettled("|&");
      if (segment instanceof StandInList) {
        size = size.plus(this.kept(segment.source, segment));
        continue;
      }
      const kept = segment.filter((answer) => {
        const failed = answer.referent().isError();
        if (failed || this.isOpen(answer)) throw new Unsettled("|&");
        return !answer.referent().denies();
      });
      size = size.plus(Count.known(BigInt(kept.length)));
    }
    return new StandInFilter(
      this.terms.of(
        "filter",
        this.wholeTerm(list),
        this.wholeTerm(answers),
      ),
      this,
      this.counted(size),
    );
  }

  /**
   * How many elements a source hands out, or how many of them `test` keeps:
   * the sum, over the values an element may be, of how often it is that one.
   */
  private kept(source: Term, test?: StandInList): Count {
    const depth = test?.depth ?? this.depth;
    let count = Count.known(0n);
    for (const { given, times } of this.ways(source, `${depth}`)) {
      if (!test || this.keeps(test.element, given)) count = count.plus(times);
    }
    return count;
  }

  /** Whether `answer` is not denied, for the elements that are `given`. */
  private keeps(answer: Frame, given: readonly Term[]): boolean {
    const value = answer.referent();
    if (!this.isOpen(value)) return !value.denies();
    const term = this.termOf(value);
    if (!isAnswer(term)) throw new Unsettled("|&");
    const elements = new Set(
      [term, ...given].flatMap((each) => [...freeElements(each)]),
    );
    const { solver, terms } = this;
    if (solver.follows(term, given, elements)) return true;
    if (solver.follows(terms.of("!", term), given, elements)) return false;
    throw new Unsettled("|&");
  }

  /**
   * The values that the elements drawn from `source` may be, all of them, and
   * how often they are those. A cart draws each pair, so there it is a product.
   * What lists no values is counted whole.
   */
  private ways(
    source: Term,
    tag: string,
  ): readonly { given: readonly Term[]; times: Count }[] {
    const { terms } = this;
    if (source.op === "cart") {
      const [ones, others] = ["L", "R"].map((side, at) =>
        this.ways(source.parts[at], tag + side)
      );
      if (ones.length * others.length > MAX_WAYS) {
        throw new Unsettled("a count");
      }
      return ones.flatMap((one) =>
        others.map((other) => {
          const times = one.times.times(other.times);
          if (!times) throw new Unsettled("a count");
          return { given: [...one.given, ...other.given], times };
        })
      );
    }
    const from = ["zip", "spread", "fill"].includes(source.op)
      ? source.parts
      : [source];
    const listed = from.map((each) => this.valuesIn(each));
    if (listed.some((values) => !values)) {
      return [{ given: [], times: Count.occurs(terms.of("occurs", source)) }];
    }
    const drawn = terms.drawn(source, tag);
    let taken: Term[][] = [[]];
    for (const values of listed) {
      taken = taken.flatMap((some) => values!.map((value) => [...some, value]));
      if (taken.length > MAX_WAYS) throw new Unsettled("a count");
    }
    const whole = terms.of("occurs", source);
    // Two ways are a Denum, which is held as its two readings.
    const counts = taken.length === 2
      ? Count.ofTwo(whole, terms.of(APART, whole, ...taken.flat()))
      : taken.map((values) =>
        Count.occurs(terms.of("occurs", source, ...values))
      );
    return taken.map((values, way) => ({
      given: values.map((value, at) => terms.of("=", drawn[at], value)),
      times: counts[way],
    }));
  }

  /** The values an element of the list `source` may be, no two of them `=`. */
  private valuesIn(source: Term): readonly Term[] | undefined {
    const type = source.type?.value;
    if (!type) return undefined;
    const grain = bitsGrainOf(type);
    const list = plainType(type);
    const element = grain !== undefined
      ? this.pieceType(grain)
      : list instanceof FrameListType
      ? plainType(list.element)
      : undefined;
    if (!element || !this.listsValues(element)) return undefined;
    const values: Term[] = [];
    for (const value of this.listedBy(this.typeTerm(element))) {
      if (!values.some((each) => this.same(each.value!, value.value!))) {
        values.push(value);
      }
    }
    // A type of laws alone lists nothing, which is not to say it has no value.
    return values.length === 0 ? undefined : values;
  }

  /** The list with these segments, one after another. */
  public joined(segments: readonly Segment[]): Frame {
    const merged: Segment[] = [];
    for (const segment of segments) {
      const before = merged.at(-1);
      if (segment instanceof StandInList) merged.push(segment);
      else if (segment.length === 0) continue;
      else if (before === undefined || before instanceof StandInList) {
        merged.push(segment);
      } else merged[merged.length - 1] = [...before, ...segment];
    }
    if (merged.length === 0) return known([]);
    if (merged.length > 1) return new StandInJoined(this, merged);
    const [only] = merged;
    return only instanceof StandInList ? only : known(only);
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
    if (held instanceof StandInCount) {
      throw new Unsettled("the type of a count");
    }
    const plain = plainType(type);
    if (plain instanceof FrameParentType || plain instanceof FrameListType) {
      return held instanceof StandIn
        ? this.admitsParts(plain, held)
        : undefined;
    }
    const asked = this.membership(held, plain);
    if (asked === this.yes) return true;
    const settled = this.solver.settle(asked, freeElements(asked));
    if (settled === undefined) throw new Unsettled("a type");
    return settled;
  }

  /**
   * Whether a stand-in has the parent, or the elements, that `type` asks for.
   * One of two values does when both do. A list does when any one element does,
   * and when one may not, it still does if it holds nothing.
   */
  private admitsParts(
    type: FrameParentType | FrameListType,
    value: StandIn,
  ): boolean {
    if (value instanceof StandInChoice) {
      const [yes, no] = value.ways().map((way) => type.match(way).matched);
      if (yes === no) return yes;
      throw new Unsettled("a type");
    }
    const list = listOf(orderedAnyhow(value));
    if (!list) throw new Unsettled("a type");
    if (type instanceof FrameParentType) return false;
    const elements = list.flatMap((segment) => this.anyOf(segment));
    if (
      elements.every((each) => admits(type.element, each, type).admitted)
    ) return true;
    throw new Unsettled("a type");
  }

  /** What stands for every element of a segment: any one, or each known. */
  private anyOf(segment: Segment): readonly Frame[] {
    return segment instanceof StandInList
      ? [segment.opened(this.depth).element]
      : segment;
  }

  /**
   * The question whether `value` is of `type`. A name is of the type it was
   * declared with, and that is known without reading the type's laws, so it
   * is so though one of them cannot be read (spec a32/01, 9.4). A signature
   * and `~` both ask here.
   */
  private membership(value: Frame, type: Frame): Term {
    // A row is of the type of Bits of its grain, and so is one piece of it.
    const grain = bitsGrainOf(type);
    const held = value.referent();
    const own = held instanceof StandInRow ? held.grain : this.pieceGrain(held);
    if (grain !== undefined && own !== undefined) {
      return own === grain ? this.yes : this.no;
    }
    // A list is not Bits, whatever it holds.
    if (grain !== undefined && listOf(held)) return this.no;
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
    if (
      left instanceof StandInCount || right instanceof StandInCount ||
      key === "|&"
    ) {
      return this.eachWay(key, left, right, receiverState) ??
        (key === "|&"
          ? this.filter(left, right, receiverState)
          : this.reckon(key, left, right));
    }
    const rowed = this.operateOnRow(key, left, right);
    if (rowed) return rowed;
    if (key === "=") {
      const same = this.sameJoined(left, right);
      if (same) return same;
    }
    const made = this.isMade(left) || this.isMade(right);
    if (key === "=" && !this.mayBeMade(left) && !this.mayBeMade(right)) {
      return this.standIn(
        this.equal(this.wholeTerm(left), this.wholeTerm(right)),
      );
    }
    // An object's own operators answered before this was asked, so one that
    // reaches here has none of this spelling.
    if (PURE.has(key) && !made) {
      const term = this.terms.of(key, this.termOf(left), this.termOf(right));
      const grain = BITWISE.has(key)
        ? this.pieceOf(key, left, right)
        : undefined;
      // Any two values have a contrast.
      if (grain === undefined && key === "+^") return this.standIn(term);
      // Two pieces of one grain are as wide, so the operator answers.
      return grain === undefined
        ? this.fault(term) ?? this.standIn(term)
        : this.piece(term, grain);
    }
    const each = this.eachWay(key, left, right, receiverState);
    if (each) return each;
    if (key === "+^") return this.contrastOfMade(left, right);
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
    if (key === "+") {
      return this.joinedRow(left, right) ?? this.longer(left, right);
    }
    throw new Unsettled(key);
  }

  /** An object is contrasted as one value, by whether the other is `=` to it. */
  private contrastOfMade(left: Frame, right: Frame): Frame {
    const same = operation("=", left, right).referent();
    const [alike, apart] = ["0b0", "0b1"].map(FrameBits.fromLiteral);
    if (same instanceof StandIn) return this.choice(same.term, alike, apart);
    return same.isError() ? same : same.denies() ? apart : alike;
  }

  /** What `key` answers for each value of a side that is one of several. */
  private eachWay(
    key: string,
    left: Frame,
    right: Frame,
    receiverState?: ReceiverState,
  ): Frame | undefined {
    const ofLeft = left instanceof StandIn
      ? left.each((value) => operation(key, value, right, receiverState))
      : undefined;
    return ofLeft ??
      (right instanceof StandIn
        ? right.each((value) => operation(key, left, value, receiverState))
        : undefined);
  }

  /** `frame` as a term of the claim. */
  public termOf(frame: Frame): Term {
    const value = frame.referent();
    if (value instanceof StandIn) return value.term;
    if (value === Frame.nil) return this.no;
    if (value === Frame.all) return this.yes;
    if (value instanceof FaultError) {
      return this.terms.value(`error ${value.key}`, value);
    }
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

  /** Whether `frame` is an object, or is one of several that may be. */
  public isMade(frame: Frame): boolean {
    const value = frame.referent();
    return this.mayBeMade(value) ||
      (value instanceof FrameArray && !isPlainList(value)) ||
      (isPlainList(value) &&
        value.elements().some((each) => this.isMade(each)));
  }

  private mayBeMade(value: Frame): boolean {
    return value instanceof StandIn && value.mayBeMade();
  }

  /**
   * `frame` as a term that only `=` is asked of. An object is a list of what
   * may differ between two of its kind, after a value that tells its kind apart
   * from every other. No operator is run on it.
   */
  public wholeTerm(frame: Frame): Term {
    const value = frame.referent();
    if (!this.isMade(value) || !(value instanceof FrameArray)) {
      return this.termOf(value);
    }
    if (this.within.has(value)) throw new Unsettled("what holds itself");
    this.within.add(value);
    try {
      return this.partsTerm(value);
    } finally {
      this.within.delete(value);
    }
  }

  private partsTerm(value: FrameArray): Term {
    // A parent is not compared, so without members it is the list it holds.
    if (value.visibleKeys().length === 0) {
      return this.terms.of(
        "list",
        ...value.elements().map((each) => this.wholeTerm(each)),
      );
    }
    const slots: Slot[] = [
      ...value.visibleKeys().map((key) => ({ key, held: value.get_here(key) })),
      ...value.elements().map((held) => ({ key: "", held })),
    ].map(({ key, held }) => {
      const member = held.referent();
      return isTermable(member) ? { key } : { key, fixed: member };
    });
    const parts = [
      ...value.visibleKeys().map((key) => value.get_here(key)),
      ...value.elements(),
    ].map((held) => held.referent()).filter(isTermable);
    return this.terms.of(
      "list",
      this.shapeOf(slots),
      ...parts.map((part) => this.wholeTerm(part)),
    );
  }

  /** The value that stands for every object with these slots. */
  private shapeOf(slots: readonly Slot[]): Term {
    const known = this.shapes.find((each) =>
      each.slots.length === slots.length &&
      each.slots.every(({ key, fixed }, at) => {
        const other = slots[at];
        return key === other.key &&
          (fixed && other.fixed
            ? this.same(fixed, other.fixed)
            : fixed === other.fixed);
      })
    );
    if (known) return known.term;
    const term = this.terms.value(`shape ${this.shapes.length}`, new Shape());
    this.shapes.push({ slots, term });
    return term;
  }

  /**
   * The question whether two terms are `=`. Two lists are when they are as long
   * and equal at each place, which is asked of each place.
   */
  public equal(left: Term, right: Term): Term {
    if (left === right) return this.yes;
    if (this.counts.has(left) || this.counts.has(right)) {
      return this.equalCounts(left, right);
    }
    const [ones, others] = [
      this.piecesTerm(left, right),
      this.piecesTerm(right, left),
    ];
    if (ones && others) return this.equal(ones, others);
    if (left.op !== "list" || right.op !== "list") {
      return left.value && right.value
        ? this.same(left.value, right.value) ? this.yes : this.no
        : this.terms.of("=", left, right);
    }
    if (left.parts.length !== right.parts.length) return this.no;
    return left.parts.reduceRight((rest, part, at) => {
      const same = this.equal(part, right.parts[at]);
      if (same === this.no || rest === this.no) return this.no;
      if (same === this.yes) return rest;
      return rest === this.yes
        ? same
        : this.terms.of("choice", same, rest, this.no);
    }, this.yes);
  }

  /**
   * The list of the pieces of a row of Bits, to be compared with `other`: when
   * both are rows of one grain, or one is and the other is Bits it may be.
   */
  private piecesTerm(row: Term, other: Term): Term | undefined {
    const op = row.op.startsWith("row:") ? row.op : other.op;
    if (!op.startsWith("row:")) return undefined;
    if (row.op === op) return row.parts[0];
    const { value } = row;
    const grain = Number(op.slice("row:".length)) as Grain;
    if (!(value instanceof FrameBits) || value.bitLength() % grain !== 0) {
      return undefined;
    }
    return this.termOf(piecesOfBits(value, grain));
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
    // Bits are not nil, whether a row or one piece.
    if (
      frame.referent() instanceof StandInRow ||
      frame.referent() instanceof StandInCount ||
      this.pieceGrain(frame) !== undefined
    ) return false;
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
    // Nothing runs these. What a count is made of is never one value.
    if (/^(count:|filter$|shuffled:)/.test(op)) return undefined;
    const [left, right] = values;
    if (op === "joined") {
      return values.every((value) => isPlainList(value))
        ? this.compute("list", values.flatMap((value) => value.elements()))
        : undefined;
    }
    if (op === "=" && values.some((value) => value.isError())) {
      // Asked of a list, whose elements may be errors.
      return this.same(left, right) ? this.yes : this.no;
    }
    if (schemaPredicateOf(left)) return undefined;
    const answer = withInquiry(undefined, () => {
      if (op.startsWith("row:")) {
        const grain = Number(op.slice("row:".length)) as Grain;
        return operation("|", left, new FrameBits(0n, 0, grain));
      }
      if (op === "neg") return new FrameOperator("-").call(left);
      if (op === "!") {
        return left.opposite() ?? Frame.error("$!.name-missing .!");
      }
      if (op === "fold") return operation("|", left, right);
      return operation(op, left, right);
    });
    if (answer.isError()) return undefined;
    const term = this.termOf(answer);
    // An empty list that was answered is a value, the no (spec a35/04).
    return term.value === undefined && answer.referent().denies()
      ? this.terms.value(`list ${term.id}`, answer.referent())
      : term;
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
    const grain = bitsGrainOf(type.value!);
    if (grain !== undefined) laws.push(this.pieceLaw(type, grain));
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
    // Each is given as a value, and `[]` is a list to `termOf`.
    return this.listsValues(schema)
      ? schema.asArray().map((value) => {
        const term = this.termOf(value);
        return term.value ? term : this.empty;
      })
      : [];
  }

  /** A type of Bits lists no value: its law about each piece is all it says. */
  public listsNothing(type: Term): boolean {
    const schema = type.value!;
    return bitsGrainOf(schema) !== undefined || schema.asArray().length === 0;
  }

  public someElements(list: Term): readonly Term[] {
    const listed = this.types.flatMap(({ type }) =>
      type.asArray().map((value) => value.referent()).filter(isPlainValue)
    );
    const type = list.type?.value;
    // A row of Bits is no list, so its pieces are asked for by its grain.
    const grain = type && bitsGrainOf(type);
    if (grain !== undefined) {
      return this.pieceType(grain).asArray().map((piece) => this.termOf(piece));
    }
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
    // A law may be read while a step of the claim is run, and is no part of it.
    const { depth, inLaw, steps, faults } = this;
    this.depth = 0;
    this.inLaw = true;
    this.steps = [];
    try {
      const read = this.lawOf(type, law, always);
      if (read) laws.push(read);
    } catch (error) {
      if (!(error instanceof Unsettled)) throw error;
      this.unread.add(type);
    } finally {
      this.depth = depth;
      this.inLaw = inLaw;
      this.steps = steps;
      this.faults = faults;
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
    const [{ answer }, ...failing] = everyWay((faults) => {
      this.faults = faults;
      return withInquiry(
        this,
        () => callSchemaPredicate(predicate, this.argumentOf(names)),
      ).referent();
    });
    // What the law says is taken to be of values. So a value for which one of
    // its operators errors must be refused by it, or be told the same.
    if (
      !(answer instanceof StandIn) || !isAnswer(answer.term) ||
      !failing.every((each) => this.addsNothing(each.answer, answer, always))
    ) throw new Unsettled("a law");
    return {
      names: names.map((name) => name.term),
      body: answer.term,
      always,
    };
  }

  /**
   * Whether a law that answers `answer` when an operator errors, and otherwise
   * `read`, admits no value but those of which `read` is so.
   */
  private addsNothing(answer: Frame, read: Frame, always: boolean): boolean {
    const [one, other] = [answer.referent(), read.referent()];
    if (one.isError()) return true;
    const said = one instanceof StandIn ? one.term.value : one;
    if (said) return always ? said.denies() : said === Frame.all;
    if (
      one instanceof StandInChoice && other instanceof StandInChoice &&
      one.question === other.question
    ) {
      const ways = other.ways();
      return one.ways().every((way, at) =>
        this.addsNothing(way, ways[at], always)
      );
    }
    return this.termOf(one) === this.termOf(other);
  }

  /** A stand-in for each name a law must be given, or for `_`. */
  private namesOf(law: Frame, type: Term): StandIn[] {
    const open = openNamesOf(law);
    if (open.length === 0) return [this.standIn(this.terms.name(type))];
    return open.map(({ schema }) =>
      this.standIn(
        this.terms.name(schema ? this.typeTerm(plainType(schema)) : type),
      )
    );
  }

  private argumentOf(names: readonly Frame[]): Frame {
    return names.length === 1 ? names[0] : new FrameArray([...names]);
  }

  /** What `claim` is called on: a stand-in for each name it must be given. */
  private argumentFor(claim: Frame): Frame {
    return this.argumentFrom(claim, (type) => this.terms.name(type));
  }

  /**
   * An argument for `closure`, with a stand-in for each name. An object that
   * has a member of a lone name's own spelling is given by name, or the member
   * would be taken for it.
   *
   * @param termFor Makes the term for any one value of a type.
   */
  private argumentFrom(closure: Frame, termFor: TermFor): Frame {
    const open = openNamesOf(closure);
    if (open.length === 0) return this.standIn(termFor());
    const names = open.map(({ schema }) => this.valueOf(schema, termFor));
    const [{ key }] = open;
    return names.length === 1 && names[0] instanceof FrameArray &&
        !names[0].getOwn(key).is.missing
      ? new FrameArray([], { [key]: names[0] })
      : this.argumentOf(names);
  }

  /** What a name of type `schema` stands for. */
  private valueOf(schema: Frame | undefined, termFor: TermFor): Frame {
    if (!schema) return this.standIn(termFor());
    const type = plainType(schema);
    if (type instanceof FrameParentType) return this.madeBy(type, termFor);
    if (type instanceof FrameListType) return this.listOfAny(type.element);
    const grain = bitsGrainOf(type);
    // An element of a list has no name of its own for its pieces to come from.
    if (grain !== undefined && !this.inElement) {
      return this.rowOfAny(type, grain, termFor);
    }
    const term = termFor(this.typeTerm(type));
    const piece = this.listedPiece(type);
    return piece === undefined ? this.standIn(term) : this.piece(term, piece);
  }

  /**
   * A row of Bits with no length (spec a35/02, 4.1). Any one piece stands for
   * all of them, as any one element does for a list.
   */
  private rowOfAny(type: Frame, grain: Grain, termFor: TermFor): Frame {
    const source = termFor(this.typeTerm(type));
    const at = (depth: number, side: string): Frame =>
      this.piece(this.terms.of(`elem:${depth}${side}`, source), grain);
    return this.rowOf(
      grain,
      new StandInList(this, 0, source, at(0, ""), at),
    );
  }

  /** The type that lists the pieces a row of `grain` can have. */
  private pieceType(grain: Grain): Frame {
    let type = this.pieceTypes.get(grain);
    if (!type) {
      type = new FrameArray(Array.from(
        { length: 2 ** grain },
        (_, value) => new FrameBits(BigInt(value), grain, grain),
      ));
      this.pieceTypes.set(grain, type);
    }
    return type;
  }

  /**
   * The one law of a type of Bits: any piece of a row is one of the pieces of
   * its grain. It is the law `listTypeTerm` states of a list.
   */
  private pieceLaw(type: Term, grain: Grain): Law {
    const name = this.terms.name(type);
    const element = this.terms.of("elem:0", name);
    const pieces = this.typeTerm(this.pieceType(grain));
    const typed = this.terms.of("~", element, pieces);
    const each = (body: Term): Term => this.terms.of("each:0", name, body);
    const body = this.terms.of("=", each(typed), each(this.yes));
    return { names: [name], body, always: true };
  }

  /**
   * The grain of the pieces `type` lists, when it lists nothing else and any
   * value it admits is such a piece. A value is admitted by `=`, which ignores
   * the grain, so `<0c0, 0c1>` admits `0b01`, which is two pieces of grain 1.
   * What is `=` to one bit is one bit wide, and has no other grain.
   */
  private listedPiece(type: Frame): Grain | undefined {
    if (!this.listsValues(type)) return undefined;
    const grains = type.asArray().map((each) => this.pieceGrain(each));
    return grains.length > 0 && grains.every((grain) => grain === 1)
      ? 1
      : undefined;
  }

  /** The grain of `frame`, when it is known to be one piece of Bits. */
  private pieceGrain(frame: Frame): Grain | undefined {
    const value = frame.referent();
    if (value instanceof StandInPiece) return value.grain;
    if (value instanceof StandInChoice) {
      const [yes, no] = value.ways().map((way) => this.pieceGrain(way));
      return yes === no ? yes : undefined;
    }
    return value instanceof FrameBits && value.hasDigits() &&
        value.bitLength() === value.grain
      ? value.grain
      : undefined;
  }

  /**
   * The grain of what a bitwise operator answers for two pieces of one grain,
   * or for a piece and one bit, which is applied to every bit of the piece.
   */
  private pieceOf(key: string, left: Frame, right: Frame): Grain | undefined {
    const [one, other] = [this.pieceGrain(left), this.pieceGrain(right)];
    if (one === undefined || other === undefined) return undefined;
    if (one === other) return one;
    // A narrower right side is filled to one piece of the left's grain.
    if (key === "+^") return one > other ? one : undefined;
    return one === 1 ? other : other === 1 ? one : undefined;
  }

  /**
   * What the constructor of `type` answers for arguments that stand for
   * anything, so that a claim is about what it makes and not about whatever
   * else names it as a parent.
   */
  private madeBy(type: FrameParentType, termFor: TermFor): Frame {
    const maker = schemaPredicateOf(type.maker);
    if (!maker) throw new Unsettled("what makes a value");
    if (hasDefaults(maker)) {
      throw new Unsettled("every argument of a constructor");
    }
    const made = onlyWritingWhatItMakes(() =>
      callSchemaPredicate(maker, this.argumentFrom(maker, termFor))
    );
    if (this.standsIn(made) || !type.match(made).matched) {
      throw new Unsettled("what a constructor answers");
    }
    return made;
  }

  /**
   * A list with no length, whose every element `type` admits. What an element
   * is made from is drawn from lists of its own, in step. A list has no such
   * source, so neither an element nor what it is made from may be one.
   */
  private listOfAny(type: Frame): Frame {
    if (!isFrameMatcher(type)) throw new Unsettled("a list of what passes");
    if (this.inElement) throw new Unsettled("a list of lists");
    const sources: Term[] = [];
    const at = (depth: number, side: string): Frame => {
      let drawn = 0;
      this.inElement = true;
      try {
        return this.valueOf(type, (each) => {
          const source = sources[drawn++] ??= this.terms.name(
            each && this.listTypeTerm(each),
          );
          return this.terms.of(`elem:${depth}${side}`, source);
        });
      } finally {
        this.inElement = false;
      }
    };
    const element = at(0, "");
    const source = sources.reduce((left, right) => this.terms.zip(left, right));
    return new StandInList(this, 0, source, element, at);
  }

  /** The type of a list of `type`, whose one law is about any element of it. */
  private listTypeTerm(type: Term): Term {
    const term = this.terms.value(
      `list of ${type.id}`,
      new FrameListType(type.value!),
    );
    if (this.laws.has(term)) return term;
    this.laws.set(term, []);
    try {
      const name = this.terms.name(term);
      const element = this.terms.of("elem:0", name);
      const typed = this.terms.of("~", element, this.readable(type));
      const each = (body: Term): Term => this.terms.of("each:0", name, body);
      const body = this.terms.of("=", each(typed), each(this.yes));
      this.laws.set(term, [{ names: [name], body, always: true }]);
    } catch (error) {
      if (!(error instanceof Unsettled)) throw error;
      this.unread.add(term);
    }
    return term;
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
    return listed && schema.asArray().every((term) => {
      const value = term.referent();
      return isPlainValue(value) ||
        (isPlainList(value) && value.elements().length === 0);
    });
  }

  private holdsStandIn(value: Frame, within: Set<Frame>): boolean {
    if (value instanceof StandIn || value instanceof FaultError) return true;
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
    // A row of Bits is neither nil nor a list, and a list with a known
    // element holds something, so neither is a no.
    if (
      left instanceof StandInRow || left instanceof StandInCount ||
      holdsSome(left.asList())
    ) {
      return key === "?" ? run : left;
    }
    // Only nil is `=` to `()`, so that is what `:` asks, of an answer as of
    // anything else (spec a32/01, 9.7). `?` asks whether it is a no, and `[]`
    // is one too (spec a35/04).
    const isNil = this.terms.of("=", left.term, this.no);
    if (key === ":") return this.choice(isNil, run, left);
    const { term } = left;
    // The opposite of an answer is a no exactly when the answer is `<>`.
    if (term.op === "!" && isAnswer(term.parts[0])) {
      return this.choice(term.parts[0], Frame.nil, run);
    }
    if (isAnswer(term)) return this.choice(isNil, Frame.nil, run);
    const isEmpty = this.terms.of("=", term, this.empty);
    return this.choice(isNil, Frame.nil, this.choice(isEmpty, Frame.nil, run));
  }

  private member(value: Frame, type: Frame): Frame {
    if (type === Frame.all || type === Frame.nil) return type;
    if (this.isOpen(type)) throw new Unsettled("~");
    const plain = plainType(type);
    if (plain instanceof FrameParentType || plain instanceof FrameListType) {
      return plain.match(value).matched ? Frame.all : Frame.nil;
    }
    if (this.isMade(value)) throw new Unsettled("the type of an object");
    if (value instanceof StandInCount) {
      throw new Unsettled("the type of a count");
    }
    const asked = this.membership(value, plain);
    return asked === this.yes ? Frame.all : this.standIn(asked);
  }

  /** `xs & f`: what `f` answers for any one element of `xs`. */
  private map(
    list: Frame,
    receiver: Frame,
    receiverState?: ReceiverState,
  ): Frame | undefined {
    if (!schemaPredicateOf(receiver)) throw new Unsettled("&");
    // `&` hands out the pieces of a row as it does the elements of a list.
    if (list instanceof StandInRow) {
      return operation("&", list.pieces, receiver, receiverState);
    }
    if (list instanceof StandInShuffled) {
      return this.shuffled(
        operation("&", list.inner, receiver, receiverState),
      );
    }
    if (!(list instanceof StandIn)) return undefined;
    const step = (element: Frame): Frame =>
      receiver.collectingCopy().call(element, Frame.nil, receiverState);
    const joined = list.asList();
    if (!joined) return this.mapEach(list, step);
    return this.joined(
      joined.map((segment) =>
        segment instanceof StandInList
          ? this.mapEach(segment, step)
          : operation("&", known(segment), receiver, receiverState).elements()
      ),
    );
  }

  /** `list` with `step` done to each of its elements, as `&` does it. */
  public mapped(list: Frame, step: (element: Frame) => Frame): Frame {
    if (list instanceof StandInShuffled) {
      return this.shuffled(this.mapped(list.inner, step));
    }
    const segments = segmentsOf(list);
    if (!segments) return this.mapEach(list as StandIn, step);
    return this.joined(
      segments.map((segment) =>
        segment instanceof StandInList
          ? this.mapEach(segment, step)
          : segment.map(step)
      ),
    );
  }

  /** What `f` answers for any one element of a list with no known element. */
  private mapEach(
    list: StandIn,
    step: (element: Frame) => Frame,
  ): StandInList {
    const at = (inner: number, side: string): Frame => {
      const outer = this.depth;
      const { element } = list.opened(inner, side);
      this.depth = inner + 1;
      try {
        // It is run as often as there are elements, and here once.
        return onlyWritingWhatItMakes(() => step(element));
      } finally {
        this.depth = outer;
      }
    };
    return this.listFrom(sourceOf(list), at);
  }

  /**
   * The list whose elements come from `source` and are what `at` makes. An
   * operator in that may error for some elements and not for others, so it is
   * run for every way they may.
   */
  private listFrom(source: Term, at: Remade): StandInList {
    const { depth, terms } = this;
    const outcomes = [...this.stepped(() => at(depth, ""))];
    const [{ answer }, ...failing] = outcomes;
    // An operator on no element errors for all of them alike.
    if (answer.isError() && !(answer instanceof FaultError)) {
      throw new ElementFailed();
    }
    const made = new StandInList(this, depth, source, answer, at);
    if (failing.length === 0) return made;
    const each = (body: Term): Term => terms.of(`each:${depth}`, source, body);
    // Which operators may error is a part of what the list is. They are told
    // apart as they are written, since what is `=` may not error alike.
    const cases = outcomes.flatMap((outcome) => [
      ...outcome.faults.map((fault) => each(terms.of("fault", fault))),
      each(this.wholeTerm(outcome.answer)),
    ]);
    const ways = outcomes.map(({ way, faults }) => `${way}/${faults.length}`);
    return new StandInKept(
      terms.of(`kept:${ways.join(";")}`, ...cases),
      made,
      failing.every((outcome) => outcome.answer.isError()),
      at,
    );
  }

  /** `list` as it is when none of its elements is an error. */
  private ofValues(list: Frame): Frame {
    const segments = listOf(list);
    if (
      !segments?.some((each) => each instanceof StandInKept && each.passesOn)
    ) return list;
    return this.joined(
      segments.map((each) =>
        each instanceof StandInKept && each.passesOn ? each.inner : each
      ),
    );
  }

  /** `|&|` and `&|&`, of which at least one side is open. */
  private pair(key: string, left: Frame, right: Frame): Frame | undefined {
    if (!(left instanceof StandIn) && !(right instanceof StandIn)) {
      return undefined;
    }
    // A row is paired by its pieces.
    const [one, other] = [left, right].map((side) =>
      this.rowSegments(side)?.segments ?? segmentsOf(side)
    );
    // What stands for a name is a source of elements, though not a known list.
    if (!one || !other) {
      if (!(left instanceof StandIn) || !(right instanceof StandIn)) {
        throw new Unsettled(key);
      }
      return this.pairOpen(key, left, right);
    }
    if (key !== "&|&") return this.joined(this.zipped(one, other));
    // The pairs that any one element on the left is in go through the whole of
    // the right. So when that is joined, so are the pairs, but in another order.
    return other.length > 1 && one.some((each) => each instanceof StandInList)
      ? this.shuffled(
        this.joined(other.flatMap((right) => this.crossed(one, [right]))),
      )
      : this.joined(this.crossed(one, other));
  }

  /**
   * Every pair of an element of `one` and an element of `other`, in order. What
   * is joined on the left is gone through one list after the other, so its
   * pairs are joined too. Any one element on the left goes through the whole of
   * the right, so a list with no length is paired here with one list, or with
   * one element, and `other` is then one segment.
   */
  private crossed(
    one: readonly Segment[],
    other: readonly Segment[],
  ): Segment[] {
    if (other.length === 0) return [];
    return one.flatMap((left): Segment[] => {
      if (!(left instanceof StandInList)) {
        return left.flatMap((x) =>
          other.map((right): Segment =>
            right instanceof StandInList
              ? this.mapEach(right, (y) => known([x, y]))
              : right.map((y) => known([x, y]))
          )
        );
      }
      const [right] = other;
      if (right instanceof StandInList) {
        return [this.pairOpen("&|&", left, right)];
      }
      if (right.length > 1) throw new Unsettled("&|&");
      return [this.mapEach(left, (x) => known([x, right[0]]))];
    });
  }

  /**
   * The pairs of two lists in step. Two segments are as long when their
   * elements come from one source, or when both are known. Where that is not
   * so, what comes after them is not known to be in step.
   */
  private zipped(
    one: readonly Segment[],
    other: readonly Segment[],
  ): Segment[] {
    const pairs: Segment[] = [];
    let [ones, others] = [one, other];
    while (ones.length > 0 && others.length > 0) {
      const next = inStep(ones, others);
      if (!next) {
        const [[left], [right]] = [ones, others];
        if (
          ones.length > 1 || others.length > 1 ||
          !(left instanceof StandInList) || !(right instanceof StandInList)
        ) throw new Unsettled("lists of two lengths");
        return [...pairs, this.pairOpen("|&|", left, right)];
      }
      const { left, right } = next;
      pairs.push(
        left instanceof StandInList
          ? this.pairOpen("|&|", left, right as StandInList)
          : left.map((x, at) => known([x, (right as readonly Frame[])[at]])),
      );
      ({ ones, others } = next);
    }
    return pairs;
  }

  /** The pairs of two lists with no known element. */
  private pairOpen(key: string, left: StandIn, right: StandIn): StandInList {
    const crossed = key === "&|&";
    const [one, other] = [left, right].map((side) => sourceOf(side));
    const at = (depth: number, side: string): Opened[] => [
      left.opened(depth, side + (crossed ? "L" : "")),
      right.opened(depth, side + (crossed ? "R" : "")),
    ];
    const pairOf = (ends: Opened[]): Frame =>
      known(ends.map(({ element }) => element));
    const isCart = (term: Term): boolean =>
      [...subterms(term)].some(({ op }) => op === "cart");
    // Zipped, two carts go through their lists at different paces.
    if (
      !crossed && one !== other && (isCart(one) || isCart(other))
    ) throw new Unsettled(key);
    return this.listFrom(
      crossed ? this.terms.of("cart", one, other) : this.terms.zip(one, other),
      (depth, side) => pairOf(at(depth, side)),
    );
  }

  /**
   * Whether two lists are `=`, of which one is joined. What is as long at the
   * start of both is compared part by part, and so is what is as long at the
   * end. What is left between is one question, or none.
   */
  private sameJoined(left: Frame, right: Frame): Frame | undefined {
    if (![left, right].some((side) => side instanceof StandInJoined)) {
      return undefined;
    }
    let [ones, others] = [segmentsOf(left), segmentsOf(right)];
    if (!ones || !others) return undefined;
    const { terms, yes, no } = this;
    const asked: Term[] = [];
    for (const side of [inStep, inStepAtEnd]) {
      for (let next = side(ones, others); next; next = side(ones, others)) {
        const [x, y] = [next.left, next.right].map((part) =>
          termOfPart(this, part)
        );
        asked.push(this.equal(x, y));
        ({ ones, others } = next);
      }
    }
    const rest = [ones, others].find((side) => side.length > 0) ?? [];
    if (ones.length === 0 || others.length === 0) {
      // One of them has ended, so the other holds nothing more.
      if (holdsSome(rest)) return Frame.nil;
      asked.push(
        ...rest.map((each) =>
          terms.of("=", termOfPart(this, each), this.empty)
        ),
      );
    } else {
      const [x, y] = [ones, others].map((side) =>
        this.wholeTerm(this.joined(side))
      );
      asked.push(this.equal(x, y));
    }
    return this.standIn(
      asked.reduceRight(
        (after, same) =>
          same === no || after === no
            ? no
            : same === yes
            ? after
            : after === yes
            ? same
            : terms.of("choice", same, after, no),
        yes,
      ),
    );
  }

  /**
   * `xs + ys`, of two lists. What a name holds may be Bits, which do not append
   * so. Nil is dropped from the right, so nothing there may be nil.
   */
  private longer(list: Frame, more: Frame): Frame {
    const [one, other] = [segmentsOf(list), segmentsOf(more)];
    if (!one || !other) throw new Unsettled("+");
    // Nothing appended is the list as it was (spec a32/01, 9.5).
    if (other.length === 0) return list;
    if (other.some((segment) => segment instanceof StandInKept)) {
      throw new Unsettled("appending what may be an error");
    }
    if (
      other.some((segment) =>
        this.anyOf(segment).some((element) => this.mayBeNil(element))
      )
    ) throw new Unsettled("appending what may be nil");
    return this.joined([...one, ...other]);
  }

  /**
   * `xs + ys`, of two rows of one grain: the row with the pieces of one and
   * then those of the other (spec a35/11). Rows of two grains are cut again.
   */
  private joinedRow(left: Frame, right: Frame): Frame | undefined {
    const [one, other] = [left, right].map((side) => this.rowSegments(side));
    if (!one || !other || one.grain !== other.grain) return undefined;
    return this.rowOf(
      one.grain,
      this.joined([...one.segments, ...other.segments]),
    );
  }

  /** The pieces of `value` as segments, when it is a row of Bits or a piece. */
  private rowSegments(
    value: Frame,
  ): { grain: Grain; segments: readonly Segment[] } | undefined {
    if (value instanceof StandInRow) {
      const segments = segmentsOf(value.pieces);
      return segments && { grain: value.grain, segments };
    }
    if (value instanceof FrameBits) {
      const { grain } = value;
      if (!value.hasDigits()) return undefined;
      const segments = value.bitLength() === 0 ? [] : [value.elements()];
      return { grain, segments };
    }
    const grain = this.pieceGrain(value);
    return grain === undefined ? undefined : { grain, segments: [[value]] };
  }

  /**
   * Folding into Bits is one act. Folding into an object is its parts, which
   * induction speaks of (spec a31/09), and a fold of joined lists goes on from
   * one to the next. No other fold of an open list has a rule.
   */
  private fold(
    list: Frame,
    receiver: Frame,
    receiverState?: ReceiverState,
  ): Frame | undefined {
    if (receiver instanceof FrameBits) {
      // An error among the elements is what the fold answers. So it is a fault
      // of the fold, told apart by all that the list may be, and the fold is
      // otherwise of elements that are values.
      const values = this.ofValues(list);
      const row = this.gathered(values, receiver);
      if (row && values === list) return row;
      const foldOf = (from: Frame): Term =>
        this.terms.of("fold", this.termOf(from), this.termOf(receiver));
      return this.fault(foldOf(list)) ?? row ?? this.standIn(foldOf(values));
    }
    // An object is given the pieces of a row, as it is a list's elements.
    const open = list instanceof StandInRow
      ? segmentsOf(list.pieces)
      : listOf(list);
    if (open) {
      return open.reduce(
        (into: Frame, segment) =>
          segment instanceof StandInList
            ? this.foldInto(segment, into, receiverState)
            : operation("|", known(segment), into, receiverState),
        receiver,
      );
    }
    if (list instanceof StandIn || receiver instanceof StandIn) {
      throw new Unsettled("|");
    }
    return undefined;
  }

  /**
   * A list of pieces and rows, folded into the empty Bits of their grain, is the
   * row with those pieces, one after another (spec a35/02, 4.2; a35/11).
   */
  private gathered(list: Frame, receiver: FrameBits): Frame | undefined {
    const { grain } = receiver;
    if (!receiver.hasDigits() || receiver.bitLength() !== 0) return undefined;
    // A row folded into it is the row.
    if (list instanceof StandInRow) {
      return list.grain === grain ? list : undefined;
    }
    if (list instanceof StandInShuffled) {
      const row = this.gathered(list.inner, receiver);
      // One row may give its pieces to many places, and then no part of what is
      // gathered is a part of `inner` in another order. Its pieces still are.
      return row instanceof StandInRow
        ? this.rowOf(grain, this.shuffled(row.pieces))
        : undefined;
    }
    const gathered: Segment[] = [];
    for (const segment of segmentsOf(list) ?? [undefined]) {
      const pieces = segment && this.piecesOf(segment, grain);
      if (!pieces) return undefined;
      gathered.push(...pieces);
    }
    return this.rowOf(grain, this.joined(gathered));
  }

  /** The pieces of `grain` that a segment gives when it is folded into Bits. */
  private piecesOf(
    segment: Segment,
    grain: Grain,
  ): readonly Segment[] | undefined {
    if (segment instanceof StandInKept) return undefined;
    if (!(segment instanceof StandInList)) {
      const each = segment.map((element) => this.piecesIn(element, grain));
      return each.includes(undefined)
        ? undefined
        : each.flatMap((some) => some!);
    }
    const { element } = segment.opened(this.depth);
    if (this.pieceGrain(element) === grain) return [segment];
    if (element instanceof StandInRow) {
      return element.grain === grain ? this.flattened(segment) : undefined;
    }
    if (!this.isPiece(element, grain)) return undefined;
    return [
      this.mapEach(
        segment,
        (each) =>
          this.pieceGrain(each) === undefined
            ? this.piece(this.termOf(each), grain)
            : each,
      ),
    ];
  }

  /** The pieces that one known element gives. */
  private piecesIn(
    element: Frame,
    grain: Grain,
  ): readonly Segment[] | undefined {
    const value = element.referent();
    const row = this.rowSegments(value);
    if (row) return row.grain === grain ? row.segments : undefined;
    return this.isPiece(value, grain)
      ? [[this.piece(this.termOf(value), grain)]]
      : undefined;
  }

  /**
   * A list of rows, gathered: every piece of every row, in order, which is
   * where a `cart` of the two sources goes. Each row must be made from one list,
   * and from the same one whichever element it is made for.
   */
  private flattened(rows: StandInList): readonly Segment[] | undefined {
    const inner = (row: Frame): StandInList | undefined => {
      const segments = row instanceof StandInRow && segmentsOf(row.pieces);
      const [only] = segments && segments.length === 1 ? segments : [];
      return only instanceof StandInList && !(only instanceof StandInKept)
        ? only
        : undefined;
    };
    const pieces = inner(rows.element);
    if (
      !pieces ||
      [...freeElements(pieces.source)].some((element) =>
        parseInt(tagOf(element)!) >= rows.depth
      )
    ) return undefined;
    // A row made outside the step is the same for every element, and speaks of
    // none. Its own elements are not those of `rows`, whatever their depth.
    const isFixed = pieces.depth <= rows.depth;
    return [
      this.listFrom(
        this.terms.of("cart", rows.source, pieces.source),
        (depth, side) => {
          const from = isFixed
            ? pieces
            : inner(rows.opened(depth, `${side}L`).element);
          if (!from) throw new Unsettled("a list of rows");
          return from.opened(depth, `${side}R`).element;
        },
      ),
    ];
  }

  /**
   * Whether `frame` is always one piece of Bits of `grain`, though it is not
   * made as one, which is asked of grain 1 alone. The difference of two sides, `s - t`, is always one bit when
   * each side is `<>` or `[]` (spec a35/04).
   */
  private isPiece(frame: Frame, grain: Grain): boolean {
    const known = this.pieceGrain(frame);
    if (known !== undefined) return known === grain;
    // `=` ignores the grain, so `0b01` is `=` to `0c1` and is two pieces. What
    // is `=` to one bit is one bit wide, and has no other grain.
    if (grain !== 1) return false;
    if (!this.standsIn(frame)) return false;
    const pieces = this.typeTerm(this.pieceType(grain));
    const asked = this.terms.of("~", this.termOf(frame), pieces);
    return this.solver.settle(asked, freeElements(asked)) === true;
  }

  /**
   * What an operator answers for a row of Bits (spec a35/02, 4.2). Two rows are
   * `=` when their pieces are. A row is `=` to no list, and it is not nil. An
   * operator that works bit by bit works on each piece: of a row and one bit,
   * or of two rows of one grain, pair by pair (`pairsOf`). Rows of two grains
   * are not paired, since their pieces are not as wide.
   */
  private operateOnRow(
    key: string,
    left: Frame,
    right: Frame,
  ): Frame | undefined {
    const [one, other] = [left, right].map((side) =>
      side instanceof StandInRow ? side : undefined
    );
    if (!one && !other) return undefined;
    if (key === "=") return this.sameRow(one ?? other!, one ? right : left);
    if (!BITWISE.has(key)) return undefined;
    if (one && other) {
      if (one.grain !== other.grain) return undefined;
      if (this.inLaw) return undefined;
      const fills = key === "+^" && !this.asWide(one, other);
      const pairs = fills
        ? this.filledPairsOf(one, other)
        : this.pairsOf(one, other);
      if (!pairs) return undefined;
      const term = this.terms.of(key, one.term, other.term);
      const failed = fills || this.asWide(one, other)
        ? undefined
        : this.fault(term);
      return failed ?? this.rowOf(
        one.grain,
        this.mapped(pairs, (pair) => {
          const [x, y] = pair.elements();
          return operation(key, x, y);
        }),
      );
    }
    const row = (one ?? other)!;
    const bit = one ? right : left;
    if (this.pieceGrain(bit) !== 1) return undefined;
    // `+^` takes one bit to the last place only, and answers in the left's base.
    if (key === "+^") {
      if (this.inLaw || (other && other.grain !== 1)) return undefined;
      const pairs = this.filledPairsOf(row, bit);
      return pairs && this.rowOf(
        row.grain,
        this.mapped(pairs, (pair) => {
          const [piece, last] = pair.elements();
          return operation(key, piece, last);
        }),
      );
    }
    return this.rowOf(
      row.grain,
      this.mapped(
        row.pieces,
        (piece) =>
          one ? operation(key, piece, bit) : operation(key, bit, piece),
      ),
    );
  }

  /** Whether two rows are as wide, since their pieces are in step throughout. */
  private asWide(one: StandInRow, other: StandInRow): boolean {
    let [ones, others] = [one, other].map((row) => segmentsOf(row.pieces));
    if (!ones || !others) return false;
    for (let next = inStep(ones, others); next; next = inStep(ones, others)) {
      ({ ones, others } = next);
    }
    return ones.length === 0 && others.length === 0;
  }

  /**
   * The pieces of two rows of one grain, pair by pair, for an operator that
   * works bit by bit (spec a35/02b). Rows of two widths error, which is a fault
   * of the operator, and otherwise the pairs are a zip's. The
   * exception is a row of one bit, which is spread over every bit of the other:
   * at grain 1 the pairs are as many as the longer row has, and not the
   * shorter. Joined rows are paired only when they are in step throughout.
   */
  private pairsOf(one: StandInRow, other: StandInRow): Frame | undefined {
    const lists = [one, other].map(({ pieces }) => pieces);
    if (lists.some((list) => list instanceof StandInShuffled)) return undefined;
    if (one.grain !== 1 || this.asWide(one, other)) {
      return operation("|&|", one.pieces, other.pieces);
    }
    if (!lists.every((list) => list instanceof StandInList)) return undefined;
    const at = (depth: number, side: string): Opened[] =>
      lists.map((list) => list.opened(depth, side));
    const pairOf = (ends: Opened[]): Frame =>
      new FrameArray(ends.map(({ element }) => element));
    const ends = at(this.depth, "");
    return new StandInList(
      this,
      this.depth,
      this.terms.spread(ends[0].source, ends[1].source),
      pairOf(ends),
      (depth, side) => pairOf(at(depth, side)),
    );
  }

  /**
   * The pieces of two rows of one grain, pair by pair from the right, where the
   * shorter is filled with zeros (#733). One bit is a row of one piece. Undefined
   * unless each row is one list whose values are listed, or a zero might not be
   * one of them.
   */
  private filledPairsOf(
    one: StandInRow,
    other: Frame,
  ): Frame | undefined {
    const isListed = (source: Term): boolean =>
      ["zip", "spread", "fill", "cart"].includes(source.op)
        ? source.parts.every(isListed)
        : (source.op === "filled" ? source.parts[0] : source) === this.single ||
          this.valuesIn(source) !== undefined;
    const lists = [one, other].flatMap((side) => {
      const pieces = side instanceof StandInRow
        ? side.pieces
        : new StandInList(this, this.depth, this.single, side, () => side);
      // One list, and not several joined, nor one in an order that is not known.
      const isOne = pieces instanceof StandInList ||
        (pieces instanceof StandIn && !pieces.asList() &&
          !(pieces instanceof StandInShuffled));
      return isOne && isListed(pieces.opened(this.depth).source)
        ? [pieces]
        : [];
    });
    if (lists.length < 2) return undefined;
    const grains = [one, other].map((side) =>
      side instanceof StandInRow ? side.grain : 1
    );
    const pairOf = (depth: number, side: string): Frame =>
      new FrameArray(
        lists.map((list, at) =>
          this.filledPiece(
            list.opened(depth, side),
            `${depth}${side}`,
            grains[at],
          )
        ),
      );
    const [left, right] = lists.map((list) => list.opened(this.depth).source);
    return new StandInList(
      this,
      this.depth,
      this.terms.fill(left, right),
      pairOf(this.depth, ""),
      pairOf,
    );
  }

  /**
   * Any one piece of a row that is filled: one of its own, or a zero. When some
   * element of what the row is made from gives a zero, any one of its own may be
   * that already. Otherwise whether there is one is asked, and not known.
   */
  private filledPiece(
    { source, element }: Opened,
    tag: string,
    grain: Grain,
  ): Frame {
    const { terms } = this;
    const filled = terms.filled(source);
    const drawn = terms.drawn(filled, tag);
    const own = terms.bound(
      this.termOf(element),
      new Map(terms.drawn(source, tag).map((each, at) => [each, drawn[at]])),
    );
    const zero = this.termOf(new FrameBits(0n, grain, grain));
    const absent = new Map([
      ...drawn.flatMap((each) =>
        (this.valuesIn(each.parts[0]) ?? []).slice(0, 1).map((value) =>
          [each, value] as const
        )
      ),
      ...[...subterms(own)].filter(({ op }) => op === "answer").map((each) =>
        [each, this.no] as const
      ),
    ]);
    const without = terms.of("=", terms.bound(own, absent), zero);
    return this.piece(
      this.solver.follows(without, [], new Set())
        ? own
        : terms.of("choice", terms.of("answer", ...drawn), own, zero),
      grain,
    );
  }

  /** Whether a row is `=` to `other`: by its pieces, when `other` is Bits. */
  private sameRow(row: StandInRow, other: Frame): Frame | undefined {
    if (other instanceof StandInRow) {
      return row.grain === other.grain
        ? operation("=", row.pieces, other.pieces)
        : undefined;
    }
    if (other instanceof FrameBits) {
      // Bits that are no whole number of pieces are no row of this grain.
      if (other.bitLength() % row.grain !== 0) return Frame.nil;
      return operation("=", row.pieces, piecesOfBits(other, row.grain));
    }
    return other === Frame.nil || other === Frame.all || isPlainList(other) ||
        listOf(other)
      ? Frame.nil
      : undefined;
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
    const names = parts.map((part) => part.now);
    const runs = this.stepped(() => {
      this.depth++;
      this.notNil = this.termOf(element);
      try {
        return onlyWritingWhatItMakes(() =>
          operation("|", new FrameArray([element]), now(), receiverState)
        );
      } finally {
        this.depth--;
        this.notNil = undefined;
      }
    }, names);
    const { answer: after, faults } = runs.next().value!;
    const next = state.partsOf(after);
    const fold: OpenFold = {
      source,
      parts: parts.map((part, at) => ({
        ...part,
        next: skipped === this.no
          ? next[at]
          : this.terms.of("choice", skipped, part.now, next[at]),
      })),
    };
    const elements = new Set(this.terms.drawn(source, "0"));
    const answers = (fault: Term): boolean =>
      this.solver.follows(
        this.terms.of("value?", fault),
        this.factsOf(fold),
        elements,
      );
    if (!faults.every(answers)) {
      // A step that errors ends the fold, which answers that error.
      if (![...runs].every(({ answer }) => answer.isError())) {
        throw new Unsettled("a step that keeps an error");
      }
      const key = this.faults.apart();
      if (this.faults.fails(key)) return new FaultError(key);
    }
    this.folds.push(fold);
    return now();
  }
}

/** A step that is run for each element, and the faults met in it. */
interface Step {
  readonly depth: number;
  /** What stands for the state it is given, when it is a step of a fold. */
  readonly parts: readonly Term[];
  readonly faults: Faults;
}

/** Makes the term for any one value of a type, or of any type. */
type TermFor = (type?: Term) => Term;

/** A member or an element of an object: what it holds, when that is code. */
type Slot = { readonly key: string; readonly fixed?: Frame };

/** Stands for a kind of object in a term, and is `=` only to itself. */
class Shape extends Frame {
  public override equals(other: Frame): Frame {
    return other.referent() === this ? Frame.all : Frame.nil;
  }
}

/** Whether a member can be a part of a term, and so differ between objects. */
const isTermable = (value: Frame): boolean =>
  value instanceof StandIn || value instanceof FrameArray ||
  isPlainValue(value);

/**
 * The type a schema is. One that lists a single type and states nothing else is
 * that type, so `<<0b0, 0b1>>` is `<0b0, 0b1>`. A repeated bit layout is the
 * type of the list, and a name of it stands for a list and not for Bits.
 */
function plainType(schema: Frame): Frame {
  const type = schema.referent();
  if (!(type instanceof FrameSchema) || declaresInvariants(type)) return type;
  const matcher = type.compiledMatcher();
  if (matcher instanceof RepetitionBitLayout) return matcher.listed;
  if (!(matcher instanceof EnumerationSchemaMatcher)) return type;
  const terms = type.asArray();
  const only = terms[0]?.referent();
  return terms.length === 1 && isFrameMatcher(only) ? plainType(only) : type;
}

/** Whether a call of `maker` may leave out an argument it has a default for. */
function hasDefaults(maker: Frame): boolean {
  const closure = maker instanceof BoundMethod ? maker.methodBody() : maker;
  return closure instanceof FrameLazy && closure.hasDefaults();
}

/** The grain of a type of Bits whose pieces have digits, or undefined. */
function bitsGrainOf(type: Frame): Grain | undefined {
  const sample = type instanceof FrameType ? type.sample() : undefined;
  return sample instanceof FrameBits && sample.hasDigits()
    ? sample.grain
    : undefined;
}

/** Whether two frames are one type, read twice. */
function sameType(left: Frame, right: Frame): boolean {
  if (left === right) return true;
  // A type of Bits is told apart by its grain, and by nothing else.
  const [one, other] = [bitsGrainOf(left), bitsGrainOf(right)];
  if (one !== undefined || other !== undefined) return one === other;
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
 * What `claim ?~ names` answers: `<>` when it is always so, `()` when it is
 * never so, or the error it answered. Otherwise it is `$!.sometimes`, the claim
 * and two examples of it, or `$!.unsettled` and the claim (spec a31/19).
 */
function ask(claim: Frame, names: Frame): Frame {
  // A claim asked inside a claim would be about the outer one's stand-ins.
  if (!mayAsk()) throw new Unsettled("a claim in a claim");
  const failed = [claim, names].find((side) => side.isError());
  if (failed) return failed;
  const closure = schemaPredicateOf(claim);
  if (!closure) return Frame.error(`$!.claim-missing ${subjectOf(claim)}`);
  const signed = withNames(closure, names);
  if (signed.isError()) return signed;
  try {
    return settled(signed, claimText(closure));
  } catch (error) {
    if (!(error instanceof Unsettled)) throw error;
    const { both, failure } = tried(signed);
    if (both) return Frame.error(`$!.sometimes ${claimText(closure)} ${both}`);
    return failure && error instanceof ElementFailed
      ? failure
      : Frame.error(`$!.unsettled ${claimText(closure)}`);
  }
}

/**
 * What `claim` answers for every value of its names, or `Unsettled`.
 *
 * A claim is not about values for which it errors. So it is run again for each
 * way that its operators may error, and in each it answers an error, or what it
 * answers when none does (spec a35/02d). Otherwise something kept an error, and
 * the claim says something else of those values.
 */
function settled(claim: Frame, written: string): Frame {
  let ran = 0;
  const run = (faults: Faults): Frame =>
    new Asked(faults).answer(claim, written);
  const [first, ...failing] = everyWay((faults) =>
    // It is run once as it is, so what it writes or reads is not done again.
    ran++ === 0
      ? run(faults)
      : asExample(() => onlyWritingWhatItMakes(() => run(faults)))
  );
  if (
    failing.some(({ answer }) => !answer.isError() && answer !== first.answer)
  ) throw new Unsettled("an error that is kept");
  return first.answer;
}

/** What calls of `claim` showed, unless they met what may not run. */
function tried(claim: Frame): Examples {
  try {
    return examplesOf(claim);
  } catch (error) {
    if (!(error instanceof Unsettled)) throw error;
    return {};
  }
}

/** `claim` about `names`, which are its signature and the only one it has. */
function withNames(claim: Frame, names: Frame): Frame {
  if (names.referent() === Frame.nil) {
    return openNamesOf(claim).length === 0
      ? claim
      : Frame.error("$!.claim-names-missing ()");
  }
  const twice = ClosureSignature.duplicateName(names);
  if (twice !== undefined) {
    return Frame.error(`$!.duplicate-argument-name .${twice}`);
  }
  if (!ClosureSignature.from(names)) {
    return Frame.error(`$!.claim-names-missing ${subjectOf(names)}`);
  }
  return (claim as FrameLazy | BoundMethod).withSignature(names);
}

/** A claim as it was written. */
const claimText = (claim: Frame): string =>
  (claim instanceof BoundMethod ? claim.methodBody() : claim).toString();

FrameLazy.ask = ask;
