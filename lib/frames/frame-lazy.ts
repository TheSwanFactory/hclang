import { Frame } from "./frame.ts";
import { FrameType } from "./frame-type.ts";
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
import { isFrameMatcher } from "./frame-match.ts";
import type { SigilStart } from "../scan.ts";
import { isStackOverflow } from "./stack-overflow.ts";
import {
  beginInvocation,
  finishInvocation,
  pinCapturedScope,
  pinReturnedValue,
} from "./invocation-lifetime.ts";
import { releaseHoldings } from "./reference-tracking.ts";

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

  public static readonly LAZY_BEGIN = "{";
  public static readonly LAZY_END = "}";
  public static readonly SIGIL_STARTS = [
    { key: FrameLazy.LAZY_BEGIN, mode: "push" },
    { key: FrameLazy.LAZY_END, mode: "pop" },
  ] as const satisfies readonly SigilStart[];

  constructor(data: Array<Frame>, meta: Context = NilContext) {
    super(data, meta);
  }

  private signature?: ClosureSignature;

  // The optional `^^` output contract, complementary to the `^` input
  // signature above. A declared return schema gates the body's result the way
  // `signature` gates the argument, and nothing else: it is a type assertion
  // on the exposed value, not a freeze, copy, conversion, or callback.
  private returnContract?: Frame;

  /**
   * Reads a resource as an unevaluated closure, bound at `site` (#443). The
   * parser lives in `lib/execute`, which installs this, since this module
   * cannot import it.
   */
  public static quote?: (resource: Frame, site?: EvaluationScope) => Frame;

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
   * A copy of this closure with the `^` input signature. This closure is left
   * as it was, so any other name that holds it keeps its own signature (#485).
   * A value that declares no name is no signature, and leaves the copy with
   * the one this closure had.
   */
  public withSignature(written: Frame): FrameLazy {
    const refined = this.boundCopy();
    const signature = ClosureSignature.from(written);
    if (signature) refined.signature = signature;
    return refined;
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
  private checkReturn(result: Frame): Frame {
    const contract = this.returnContract;
    if (!contract) return result;
    if (result.is.error) return result;
    if (isFrameMatcher(contract) && !contract.match(result).matched) {
      return Frame.error(
        `$!.type-error ${contract.toString()} ${result.toString()}`,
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
    pinCapturedScope(scope);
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
   * The scope a call of this closure would evaluate its body in, built as
   * `call` builds it, without running the body. A static walk of the body
   * resolves names against this scope's lookup frames (`access-footprint.ts`).
   */
  public scopeForCall(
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
   * `.#` counts the body's represented words (#429). `.##` sums their native
   * Sizes without execution or evaluation-site registration; an empty body
   * retains Size 1. `.###` is the raw Denum of that Count and the words'
   * Sizes. The operator reaches a
   * closure as its argument and is answered before its body runs.
   */
  private sizeOperator(argument: Frame): Frame | undefined {
    const key = argument.isSymbol() ? argument.sizeOperatorKey() : undefined;
    return key === undefined ? undefined : this.sizeFor(key);
  }

  /**
   * A closure walks as the atoms of its body, each held with the scope this
   * copy was bound in, so a fold resumes them where the closure would have
   * run (spec a17). A template no evaluation has bound holds none.
   */
  public override elements(): Frame[] {
    return atomsOf(this.data, sitesAround(this.data), capturedScopes.get(this));
  }

  /** Counting needs the atoms only, so it skips the scope wrappers. */
  protected override countedElements(): Frame[] {
    return atomsOf(this.data, sitesAround(this.data));
  }

  /** A closure is one atom of the body that holds it, never unwrapped. */
  public override walked(): Frame {
    return this;
  }

  /** Evaluates this closure with optional bound receiver capability. */
  public override call(
    argument: Frame,
    parameter: Frame = Frame.nil,
    receiverState?: ReceiverState,
  ): Frame {
    const scope = this.prelude(argument, parameter, receiverState);
    if (scope instanceof Frame) return scope;
    beginInvocation(scope);
    try {
      const result = FrameExpr.evaluateBody(
        this.data,
        scope,
        this.is.sequence === true,
      );
      const answer = this.checkReturn(result);
      pinReturnedValue(scope, answer);
      return answer;
    } catch (error) {
      // A recursion that never ends exhausts the host stack. The innermost
      // call with room left to build an error answers `$!.recursion-limit`,
      // which then propagates as any failure does, so the program sees an HC
      // error it can catch rather than a host exception that loses the
      // statement. Every other exception is not ours to translate.
      if (isStackOverflow(error)) return Frame.error("$!.recursion-limit");
      throw error;
    } finally {
      finishInvocation(scope);
    }
  }

  /**
   * `call`, one statement at a time (`FrameExpr.stepBody`). The generator
   * yields after each statement and returns what `call` would have answered.
   * A call that never reaches the body, a size operator, an empty body, or a
   * refused argument, is one step.
   */
  public *steps(
    argument: Frame,
    parameter: Frame = Frame.nil,
    receiverState?: ReceiverState,
  ): Generator<Frame, Frame> {
    const scope = this.prelude(argument, parameter, receiverState);
    if (scope instanceof Frame) {
      yield scope;
      return scope;
    }
    beginInvocation(scope);
    try {
      const result = yield* FrameExpr.stepBody(
        this.data,
        scope,
        this.is.sequence === true,
      );
      const answer = this.checkReturn(result);
      pinReturnedValue(scope, answer);
      return answer;
    } catch (error) {
      // The dispatcher steps a body instead of calling it. A stack overflow
      // in that step is the same limit `call` answers.
      if (isStackOverflow(error)) return Frame.error("$!.recursion-limit");
      throw error;
    } finally {
      finishInvocation(scope);
    }
  }

  /** Everything `call` does before the body: an answer, or the body's scope. */
  private prelude(
    argument: Frame,
    parameter: Frame,
    receiverState?: ReceiverState,
  ): Frame | EvaluationScope {
    if (
      argument.isSymbol() && argument.is.address === true &&
      argument.spelling() === "<>"
    ) return FrameType.of(this);
    const size = this.sizeOperator(argument);
    if (size) return size;

    // The signature declares the names it supplies into the call's own frame.
    // The argument reaches the body as it was passed, so `_` is the caller's
    // value and a write through it lands there (spec a21/09). An empty body
    // is checked too: its signature admits the argument before it is codified.
    const local = this.signature?.supply(argument);
    if (local?.is.error) return local;

    if (this.data.length === 0) {
      // Codify the value, not the caller's captured evaluation context.
      try {
        const codified = new FrameExpr(
          argument.asArray(),
          argument.meta_copy(),
        );
        codified.up = this;
        return codified;
      } finally {
        if (local) releaseHoldings(local);
      }
    }

    return this.scopeForCall(argument, parameter, receiverState, local);
  }

  private legacyCapture(): EvaluationScope | undefined {
    return this.up && !this.up.is.missing
      ? EvaluationScope.root(this.up)
      : undefined;
  }
}
