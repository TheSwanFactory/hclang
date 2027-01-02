import { Frame } from "./frame.ts";
import { FrameHandle } from "./frame-handle.ts";
import {
  atomsOf,
  FrameExpr,
  noteEnclosing,
  sitesAround,
} from "./frame-expr.ts";
import { ClosureSignature } from "./closure-signature.ts";
import { type Context, NilContext } from "./context.ts";
import type { ReceiverState } from "./bound-method.ts";
import { type EvaluationInput, EvaluationScope } from "./evaluation-scope.ts";
import { renderSourceTerm } from "./frame-list.ts";
import { isRuntimeClass } from "./runtime-class.ts";
import { renderNested } from "./stringify.ts";
import { isFrameMatcher } from "./frame-match.ts";
import type { SigilStart } from "../scan.ts";
import { isStackOverflow } from "./stack-overflow.ts";
import { subjectOf } from "./error-subject.ts";
import { guardContract } from "./inquiry.ts";

export { isStackOverflow } from "./stack-overflow.ts";

// Both maps describe per-evaluation bound copies. The parsed/shared closure is
// never a key, so evaluating one template in two scopes cannot rebind either
// result or mutate the template's lexical ancestry.
const capturedScopes = new WeakMap<FrameLazy, EvaluationScope>();
const inlineCallbackReceiverStates = new WeakMap<FrameLazy, ReceiverState>();

export class FrameLazy extends FrameExpr {
  public static override readonly TAG: string = "FrameLazy";
  public override isClosure(): this is FrameLazy {
    return true;
  }

  /** Writing a closure in a body defines it; its body runs only when called. */
  public override writesIn(
    _statement: readonly Frame[],
    _at: number,
    _declared: Set<string>,
  ): boolean {
    return false;
  }

  public static readonly LAZY_BEGIN = "{";
  public static readonly LAZY_END = "}";
  public static readonly SIGIL_STARTS = [
    { key: FrameLazy.LAZY_BEGIN, mode: "push" },
    { key: FrameLazy.LAZY_END, mode: "pop" },
  ] as const satisfies readonly SigilStart[];

  constructor(data: Array<Frame>, meta: Context = NilContext) {
    super(data, meta);
  }

  // The optional `^^` output contract, complementary to the `^` input
  // signature, the closure's parent. A declared return schema gates the body's
  // result the way `signature()` gates the argument, and nothing else: it is a type assertion
  // on the exposed value, not a freeze, copy, conversion, or callback.
  private returnContract?: Frame;

  /**
   * Reads a resource as an unevaluated closure, bound at `site` (#443). The
   * parser lives in `lib/execute`, which installs this, since this module
   * cannot import it.
   */
  public static quote?: (resource: Frame, site?: EvaluationScope) => Frame;

  /**
   * Answers `claim ?~ names` (spec a31/18). `claim.ts` installs it, since it
   * needs the operators this module is loaded before.
   */
  public static ask: (claim: Frame, names: Frame) => Frame = () =>
    Frame.error("$!.claim-solver-unavailable");

  /**
   * Makes one piece of a list that holds walked code, for the empty closure
   * (spec a36/09b), or answers nothing for a list that holds none.
   * `reread.ts` installs it, since it needs the classes a word resumes as.
   */
  public static join?: (argument: Frame) => Frame | undefined;

  /** The names a call of this closure must give, and their types. */
  public openNames(): { readonly key: string; readonly schema?: Frame }[] {
    return this.signature()?.open() ?? [];
  }

  /** Whether a call of this closure may leave out a name that has a default. */
  public hasDefaults(): boolean {
    return this.signature()?.hasDefaults() ?? false;
  }

  /** A closure's instance copy keeps the scope it was bound in. */
  public override instanceCopy(): Frame {
    return this.boundCopy();
  }

  /**
   * A closure a call answers holds what it captured as a value (spec a25/27e
   * T1): rebound to its scope without write authority, so it reads the call's
   * argument and never writes through it. One whose scope grants none answers
   * itself.
   */
  public override withoutAuthority(): Frame {
    const scope = capturedScopes.get(this);
    const view = scope?.withoutAuthority();
    if (!view || view === scope) return this;
    const copy = this.boundCopy();
    capturedScopes.set(copy, view);
    return copy;
  }

  /**
   * A copy of this closure that keeps the scope and receiver capability it
   * captured. Both are side tables keyed by the closure, so a plain `copy`
   * would leave the copy unbound. `^` and `^^` refine such a copy (#485).
   */
  public boundCopy(): FrameLazy {
    const copy = this.copy();
    const scope = capturedScopes.get(this);
    if (scope) capturedScopes.set(copy, scope);
    const receiverState = inlineCallbackReceiverStates.get(this);
    if (receiverState) inlineCallbackReceiverStates.set(copy, receiverState);
    return copy;
  }

  /**
   * A copy of this closure whose declared parent is `written`, which is its
   * signature (spec a25/13, R4). This closure is left as it was, so any other
   * name that holds it keeps its own (#485), until a closure read carries how
   * it was reached (a26's R2).
   *
   * @returns The copy, or the refusal `setParent` answers, such as a cycle.
   */
  public withSignature(written: Frame): Frame {
    const refined = this.boundCopy();
    return refined.setParent(written.referent()) ?? refined;
  }

  /**
   * The signature a call reads from this closure's declared parent: the names
   * it declares, in written order, and their schemas. It is read at each call,
   * so a parent changed since keeps nothing stale (spec a25/13, R4).
   */
  private signature(): ClosureSignature | undefined {
    return this.hasDeclaredParent()
      ? ClosureSignature.from(this.parent)
      : undefined;
  }

  /**
   * What this closure holds under `key`: its own member, else the first of its
   * declared parents that holds one, its signature among them (spec a25/13).
   */
  private member(key: string): Frame {
    const own = this.getOwn(key);
    if (!own.is.missing || !this.hasDeclaredParent()) return own;
    // setParent refuses a cycle, so the chain ends.
    for (let frame = this.parent.referent();; frame = frame.parent.referent()) {
      const found = frame.getOwn(key);
      if (!found.is.missing || !frame.hasDeclaredParent()) return found;
    }
  }

  /**
   * A copy of this closure with the `^^` return contract, leaving this one
   * unchanged for any other name that holds it (#485). The schema is kept as
   * written and only consulted after the body runs, so copying the closure
   * template, which the per-evaluation `bind` does, carries the contract
   * to the bound copy.
   */
  public withReturn(returnContract: Frame): FrameLazy {
    const refined = this.boundCopy();
    refined.returnContract = returnContract;
    return refined;
  }

  /**
   * Checks a completed body result against the declared `^^` contract. An
   * undeclared closure keeps HC's implicit constructive behavior and returns
   * the result unchanged. A result that is already a failure is propagated
   * without a second complaint, since the body never produced a value to
   * expose. Otherwise a non-conforming result is refused as a `$!.type-error`,
   * naming the declared schema and the offending value.
   */
  private checkReturn(answer: Frame): Frame {
    // What a call answers has left the names that reached it (a25/25b §6).
    const result = answer.withoutAuthority();
    const contract = this.returnContract;
    if (!contract) return result;
    if (result.is.error) return result;
    if (isFrameMatcher(contract) && !contract.match(result).matched) {
      return Frame.error(
        `$!.type-error ${subjectOf(contract)} ${subjectOf(result)}`,
      );
    }
    return result;
  }

  public override string_open(): string {
    return FrameLazy.LAZY_BEGIN;
  }

  public override string_close(): string {
    return FrameLazy.LAZY_END;
  }

  /**
   * The body in braces, after its signature when it has one: `(P ^ { body })`
   * reads back as the same closure, signed with the same parent (spec
   * a25/13, R1-5b). Its members and captured scope do not print.
   */
  public override toString(): string {
    const body = super.toString();
    if (!this.hasDeclaredParent() || isRuntimeClass(this.parent)) return body;
    const parent = ClosureSignature.render(this.parent) ??
      renderNested(this.parent, () => this.parent.toString());
    return `(${parent} ^ ${body})`;
  }

  public override toStringArray(): string[] {
    // Closures display their body, never the environment they captured.
    const result = this.toStringDataArray();
    if (result.length > 0) {
      const index = result.length - 1;
      const last = result[index];
      if (last.endsWith(",")) {
        result[index] = last.substring(0, last.length - 1);
      }
    }
    return result;
  }

  public override toStringDataArray(): string[] {
    // A body prints as it was written, so it reads back: `;` after a
    // statement, `, ` between terms the source separated, and a tight
    // expression, terms that abut as `o.x` does, in parentheses, since the
    // spacing that bound them cannot be restored (spec a16).
    const parts: string[] = [];
    this.data.forEach((term: Frame, index) => {
      const statement = term.isPlainExpression();
      const text = statement
        ? term.asArray().map(renderSourceTerm).join(" ")
        : renderSourceTerm(term);
      // Only two statements the source separated take a comma; a body built
      // from bare terms, as a test may build one, is one juxtaposition.
      const previous = this.data[index - 1];
      const separated = index > 0 && statement &&
        previous.isPlainExpression() && previous.is.statement !== true;
      parts.push(
        (separated ? ", " : index > 0 ? " " : "") + text +
          (term.is.statement ? ";" : ""),
      );
    });
    const body = parts.join("").trim();
    const display = body.length > 0 ? ` ${body} ` : body;
    return [display + ","];
  }

  /** Binds a reusable closure template to one immutable evaluation scope. */
  public bind(input: EvaluationInput): FrameLazy {
    if (capturedScopes.has(this)) return this;

    const scope = EvaluationScope.from(input);
    if (scope.closure instanceof FrameLazy) noteEnclosing(this, scope.closure);
    const bound = this.copy();
    bound.up = scope.lexicalTarget;
    capturedScopes.set(bound, scope);
    if (scope.receiverState) {
      inlineCallbackReceiverStates.set(bound, scope.receiverState);
    }
    return bound;
  }

  public override in(input: EvaluationInput = []): Frame {
    return this.bind(input);
  }

  /** The scope this bound copy captured; a template no read bound has none. */
  public capturedScope(): EvaluationScope | undefined {
    return capturedScopes.get(this) ?? this.legacyCapture();
  }

  /**
   * The scope a call of this closure evaluates its body in.
   */
  private scopeForCall(
    argument: Frame,
    parameter: Frame = Frame.nil,
    receiverState?: ReceiverState,
    local?: Frame,
  ): EvaluationScope {
    return EvaluationScope.call(
      argument,
      parameter,
      this,
      this.capturedScope(),
      receiverState,
      local,
    );
  }

  /** Returns state only when this literal was evaluated in that invocation. */
  public receiverStateForCallback(
    receiverState: ReceiverState,
  ): ReceiverState | undefined {
    return inlineCallbackReceiverStates.get(this) === receiverState
      ? receiverState
      : undefined;
  }

  /**
   * A closure walks as the atoms of its body, each held with the scope this
   * copy was bound in, so a fold resumes them where the closure would have
   * run (spec a17). A template no evaluation has bound holds none.
   */
  public override elements(): Frame[] {
    if (this.returnContract) guardContract();
    return atomsOf(this.data, sitesAround(this.data), this.walkedScope());
  }

  /**
   * The scope a walk holds each atom with. A closure under a scope is walked
   * under it (spec a36/09): the names its signature gives a value are read
   * first, as a call reads them, and then the scope this copy was bound in.
   * So a piece of `(.r 5) ^ {r + 1}` resumes with `r` as 5.
   */
  private walkedScope(): EvaluationScope | undefined {
    const captured = capturedScopes.get(this);
    const given = captured &&
      this.signature()?.given((key) => this.member(key));
    return given ? captured.withOwnLayer(given) : captured;
  }

  /** Counting needs the atoms only, so it skips the scope wrappers. */
  protected override countedElements(): Frame[] {
    return atomsOf(this.data, sitesAround(this.data));
  }

  /** A closure is one atom of the body that holds it, never unwrapped. */
  public override walked(): Frame {
    return this;
  }

  /**
   * `===` on a closure is identity, as on any frame that owns one (spec
   * a25/11, R1-6): two closures written alike are `=`, and only one closure
   * is `===` itself. A name reads the closure it holds, so `.g f` makes `g`
   * identical to `f`.
   */
  public override identical(other: Frame): Frame {
    return this === other.referent() ? Frame.all : Frame.nil;
  }

  /**
   * A closure run where it stands evaluates its body there rather than being
   * called, so a conditional's branch reads `_` as the code around it does
   * (spec a28/08 §1). Nothing is on the body's left, so `{-x}` negates, as it
   * does in a call (spec a30/07).
   */
  public override runHere(receiverState?: ReceiverState): Frame {
    return this.runBody(undefined, receiverState);
  }

  /** Evaluates this closure with optional bound receiver capability. */
  public override call(
    argument: Frame,
    parameter: Frame = Frame.nil,
    receiverState?: ReceiverState,
  ): Frame {
    // A name applied to a closure reads it, as it reads any frame: `f.k` is
    // the member `k`, `f.^` its parent, `f.<>` its type and `f.#` its size
    // (spec a25/11, R1-1). Only a value is an argument.
    // It is read through a handle, as an aggregate is, so the read reaches
    // the closure and its declared parents and never the scope it was
    // written in (#400).
    if (argument.isSymbol() && argument.is.address === true) {
      return argument.called_by(
        new FrameHandle(this, false, Frame.nil),
      );
    }
    return this.invoke(argument, parameter, receiverState);
  }

  /**
   * What this closure answers of `value`, whatever `value` is. A schema tests a
   * name as it tests any value, where applying the name would read this closure
   * and answer nothing about the name (spec a31/06).
   */
  public test(value: Frame, receiverState?: ReceiverState): Frame {
    return this.invoke(value, Frame.nil, receiverState);
  }

  /** The body run with `argument` as its argument. */
  private invoke(
    argument: Frame,
    parameter: Frame,
    receiverState?: ReceiverState,
  ): Frame {
    const scope = this.prelude(argument, parameter, receiverState);
    if (scope instanceof Frame) return scope;
    let result: Frame;
    try {
      result = FrameExpr.evaluateBody(
        this.data,
        scope,
        this.is.sequence === true,
      );
    } catch (error) {
      // A recursion that never ends exhausts the host stack. The innermost
      // call with room left to build an error answers `$!.recursion-limit`,
      // which then propagates as any failure does, so the program sees an HC
      // error it can catch rather than a host exception that loses the
      // statement. Every other exception is not ours to translate.
      if (isStackOverflow(error)) return Frame.error("$!.recursion-limit");
      throw error;
    }
    return this.checkReturn(result);
  }

  /**
   * `{…} | r`: the body evaluated where this closure was bound, with `r` as
   * its first running answer (spec a25/25b §5). A fold is not a call, so
   * nothing binds `_`, and neither a signature nor a return contract applies.
   */
  public foldFrom(receiver: Frame, receiverState?: ReceiverState): Frame {
    return this.runBody(receiver, receiverState);
  }

  /** The body evaluated where it was bound, from `start` when a fold has one. */
  private runBody(
    start: Frame | undefined,
    receiverState?: ReceiverState,
  ): Frame {
    const bound = this.capturedScope() ?? EvaluationScope.from([]);
    const scope = bound.foldedIn(this, new Frame(), receiverState);
    try {
      return FrameExpr.evaluateBody(
        this.data,
        scope,
        this.is.sequence === true,
        start,
      );
    } catch (error) {
      if (isStackOverflow(error)) return Frame.error("$!.recursion-limit");
      throw error;
    }
  }

  /** Everything `call` does before the body: an answer, or the body's scope. */
  private prelude(
    argument: Frame,
    parameter: Frame,
    receiverState?: ReceiverState,
  ): Frame | EvaluationScope {
    // The signature declares the names it supplies into the call's own frame.
    // The argument reaches the body as it was passed, so `_` is the caller's
    // value and a write through it lands there (spec a21/09). An empty body
    // is checked too: its signature admits the argument before it is codified.
    const local = this.signature()?.supply(argument, (key) => this.member(key));
    if (local?.is.error) return local;

    if (this.data.length === 0) {
      // Pieces of a walk are made into one piece, as a walk holds a group.
      const joined = FrameLazy.join?.(argument);
      if (joined) return joined;
      // Codify the value, not the caller's captured evaluation context.
      const codified = new FrameExpr(argument.asArray(), argument.meta_copy());
      codified.up = this;
      return codified;
    }

    return this.scopeForCall(argument, parameter, receiverState, local);
  }

  private legacyCapture(): EvaluationScope | undefined {
    return this.up && !this.up.is.missing
      ? EvaluationScope.root(this.up)
      : undefined;
  }
}
