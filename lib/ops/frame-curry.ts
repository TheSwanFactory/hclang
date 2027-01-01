import { Frame } from "../frames/frame.ts";
import { inquiry } from "../frames/inquiry.ts";
import { FrameLazy } from "../frames/frame-lazy.ts";
import { FrameOperator } from "../frames/frame-symbol.ts";
import { FrameWord } from "../frames/frame-word.ts";
import type { ReceiverState } from "../frames/bound-method.ts";
import type { EvaluationScope } from "../frames/evaluation-scope.ts";

/**
 * Converts a source Frame and block into a result, optionally preserving the
 * active receiver capability across a built-in control-flow callback.
 */
export type ICurryFunction = (
  source: Frame,
  block: Frame,
  receiverState?: ReceiverState,
  site?: EvaluationScope,
) => Frame;

/** A curried built-in operation bound to its source Frame. */
export class FrameCurry extends Frame {
  private callbackReceiverState?: ReceiverState;

  constructor(
    protected Func: ICurryFunction,
    protected Source: Frame,
    protected key: string,
  ) {
    super();
    this.id += "." + key;
  }

  private site?: EvaluationScope;

  /**
   * Records the scope the operator was written in. The curry is fresh for
   * each evaluation, so this costs a field: no copy, and the scope is held
   * only as long as the curry is. A fold alone reads it (spec a17).
   */
  public override atSite(site: EvaluationScope): this {
    this.site = site;
    return this;
  }

  /**
   * A curry walks as what it holds: its left operand, then its operator as a
   * word, which resumes where the operator was written (spec a36/09). So
   * `(1 +) & {_}` is `[1, +]`, and a fold of those two is the curry again.
   */
  public override elements(): Frame[] {
    // An operator that is written as a name, `.<`, walks as that name.
    const operator = FrameOperator.written(this.key) === this.key
      ? FrameWord.word(this.key, undefined, this.site, true)
      : FrameWord.address(this.key);
    return [this.Source, operator];
  }

  /** A curry joins whole, as the one value it is. */
  public override operands(): Frame[] {
    return [this];
  }

  /** An operation with its left operand waits for its right one. */
  public override awaitsValue(): boolean {
    return true;
  }

  /** Captures method state on this fresh operation lookup for its callbacks. */
  public withReceiverState(receiverState: ReceiverState): this {
    this.callbackReceiverState = receiverState;
    return this;
  }

  /**
   * Invokes the operation, delegating receiver state only to a callback literal
   * evaluated in the same method invocation.
   */
  public override call(
    argument: Frame,
    _parameter: Frame = Frame.nil,
    _receiverState?: ReceiverState,
  ): Frame {
    const receiverState = this.callbackReceiverState;
    // kind test: only a closure body runs with a forwarded receiver (#639).
    const callbackReceiverState = receiverState && argument instanceof FrameLazy
      ? argument.receiverStateForCallback(receiverState)
      : undefined;
    // While a claim is asked, a side may stand for a value (spec a31/08).
    return inquiry()?.operate(
      this.key,
      this.Source,
      argument,
      callbackReceiverState,
    ) ?? this.Func(this.Source, argument, callbackReceiverState, this.site);
  }

  /**
   * An operator waiting for its right operand prints as it is written,
   * `(1 +)`, which reads back as what it is (spec a32/01, 1.4).
   */
  public override toString(): string {
    return `(${this.Source.toString()} ${FrameOperator.written(this.key)})`;
  }
}
