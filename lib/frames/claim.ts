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
import { FrameLazy } from "./frame-lazy.ts";
import { FrameNumeric } from "./frame-numeric.ts";
import { FrameSchema } from "./frame-schema.ts";
import { FrameOperator } from "./frame-symbol.ts";
import { FrameText } from "./frame-text.ts";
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
  type Term,
  Terms,
} from "./claim-term.ts";
import type { Knowledge, Law } from "./claim-graph.ts";
import { ClaimSolver } from "./claim-solver.ts";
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
  }

  /** It stands for a value, and an error is not one of those. */
  public override isFailedResult(): boolean {
    return false;
  }

  /** An error names the frame a name was looked for in, as for any value. */
  public override className(): string {
    return "Frame";
  }

  /** What this answers when `on` is done to each value it may be. */
  public each(on: (value: Frame) => Frame): Frame {
    return on(this);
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
    // A name being bound takes any value, and nil is one.
    if (context.isSymbol() && context.awaitsValue()) {
      return context.apply(this, parameter);
    }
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

/** Where the elements of a list come from, and what any one of them is. */
type Opened = { readonly source: Term; readonly element: Frame };

/** What `&`, `|&|` or `&|&` answers: any one of its elements, and their source. */
class StandInList extends StandIn {
  constructor(
    asked: Asked,
    private readonly depth: number,
    private readonly source: Term,
    private readonly element: Frame,
  ) {
    super(
      asked.terms.of(`each:${depth}`, source, asked.termOf(element)),
      asked,
    );
  }

  public override opened(depth: number, side = ""): Opened {
    return {
      source: this.source,
      element: this.asked.moved(this.element, this.depth, depth, side),
    };
  }

  public override moved(from: number, to: number, side: string): Frame {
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

/** Whether a frame is a list of elements and nothing else. */
const isPlainList = (frame: Frame): frame is FrameArray =>
  frame instanceof FrameArray && frame.meta_length() === 0 &&
  !frame.hasDeclaredParent();

/** Whether a frame is one value, which prints as nothing else does. */
const isPlainValue = (frame: Frame): boolean =>
  frame === Frame.nil || frame === Frame.all ||
  (frame.meta_length() === 0 &&
    (frame instanceof FrameBits || frame instanceof FrameNumeric ||
      frame instanceof FrameText));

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
    const settled = this.solver.settle(answer.term, new Set());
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

  public standIn(term: Term): Frame {
    return new StandIn(term, this);
  }

  public isOpen(value: Frame): boolean {
    return this.holdsStandIn(value.referent(), new Set());
  }

  public admits(type: Frame, value: Frame): boolean | undefined {
    const held = value.referent();
    if (!this.isOpen(held)) return undefined;
    if (!(held instanceof StandIn)) throw new Unsettled("a list's type");
    const typed = this.typeTerm(type.referent());
    if (held.term.type === typed) return true;
    const asked = this.terms.of("~", held.term, this.readable(typed));
    const settled = this.solver.settle(asked, freeElements(asked));
    if (settled === undefined) throw new Unsettled("a type");
    return settled;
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
    if (key === "=" || PURE.has(key)) {
      return this.standIn(
        this.terms.of(key, this.termOf(left), this.termOf(right)),
      );
    }
    for (const [side, other] of [[left, right], [right, left]]) {
      if (side instanceof StandInChoice) {
        return side.each((value) =>
          side === left
            ? operation(key, value, other, receiverState)
            : operation(key, other, value, receiverState)
        );
      }
    }
    if (key === "~") return this.member(left, right);
    if (key === "&") return this.map(left, right, receiverState);
    if (PAIRING.has(key)) return this.pair(key, left, right);
    if (key === "|") return this.fold(left, right);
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

  private readLaw(type: Term, law: Frame, always: boolean, laws: Law[]): void {
    const depth = this.depth;
    this.depth = 0;
    try {
      const read = this.lawOf(type, law, always);
      if (read) laws.push(read);
    } catch (error) {
      if (!(error instanceof Unsettled)) throw error;
      this.unread.add(type);
    } finally {
      this.depth = depth;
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
      names: names.map((name) => (name as StandIn).term),
      body: answer.term,
      always,
    };
  }

  /** A stand-in for each name `claim` must be given, or for `_`. */
  private namesOf(claim: Frame, type?: Term): Frame[] {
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

  private nameOf(schema: Frame): Frame {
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
    const schema = type.value!;
    const listed = schema instanceof FrameSchema
      ? schema.compiledMatcher() instanceof EnumerationSchemaMatcher
      : schema instanceof FrameArray;
    if (
      !listed ||
      !schema.asArray().every((term) => isPlainValue(term.referent()))
    ) throw new Unsettled("a type");
    this.lawsOf(type);
    if (this.unread.has(type)) throw new Unsettled("a law");
    return type;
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
    if (left instanceof StandInChoice) {
      return left.each((value) => operation(key, value, right, receiverState));
    }
    // Whether a value that is no answer is nil is a question with no term.
    if (!isAnswer(left.term)) throw new Unsettled(key);
    // What is run may not be, so it may not write what is there without it.
    const run = onlyWritingWhatItMakes(() => right.runHere(receiverState));
    return key === "?"
      ? this.choice(left.term, run, Frame.nil)
      : this.choice(left.term, Frame.all, run);
  }

  private member(value: Frame, type: Frame): Frame {
    if (type === Frame.all || type === Frame.nil) return type;
    if (this.isOpen(type)) throw new Unsettled("~");
    return this.standIn(
      this.terms.of(
        "~",
        this.termOf(value),
        this.readable(this.typeTerm(type)),
      ),
    );
  }

  /** `xs & f`: what `f` answers for any one element of `xs`. */
  private map(
    list: Frame,
    receiver: Frame,
    receiverState?: ReceiverState,
  ): Frame | undefined {
    if (!schemaPredicateOf(receiver)) throw new Unsettled("&");
    if (!(list instanceof StandIn)) return undefined;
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

  /** Folding into Bits is one act; any other fold of an open list has no rule. */
  private fold(list: Frame, receiver: Frame): Frame | undefined {
    if (receiver instanceof FrameBits) {
      return this.standIn(
        this.terms.of("fold", this.termOf(list), this.termOf(receiver)),
      );
    }
    if (list instanceof StandIn || this.isOpen(receiver)) {
      throw new Unsettled("|");
    }
    return undefined;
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
