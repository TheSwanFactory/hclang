import { Frame } from "./frame.ts";
import { FrameHandle } from "./frame-handle.ts";
import {
  FrameExpr,
} from "./frame-expr.ts";
import { ClosureSignature } from "./closure-signature.ts";
import { type Context, NilContext } from "./context.ts";
import type { ReceiverState } from "./bound-method.ts";
import { type EvaluationInput, EvaluationScope } from "./evaluation-scope.ts";
import { renderSourceTerm } from "./frame-list.ts";
import type { SigilStart } from "../scan.ts";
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
   * `===` on a closure is identity, as on any frame that owns one (spec
   * a25/11, R1-6): two closures written alike are `=`, and only one closure
   * is `===` itself. A name reads the closure it holds, so `.g f` makes `g`
   * identical to `f`.
   */
  public override identical(other: Frame): Frame {
    return this === other.referent() ? Frame.all : Frame.nil;
  }

  /** Evaluates this closure with optional bound receiver capability. */
  public override call(
    argument: Frame,
    parameter: Frame = Frame.nil,
    receiverState?: ReceiverState,
  ): Frame {
    const scope = this.prelude(argument, parameter, receiverState);
    if (scope instanceof Frame) return scope;
    const result = FrameExpr.evaluateBody(
      this.data,
      scope,
      this.is.sequence === true,
    );
    const answer = result;
    return answer;
  }

  /** Everything `call` does before the body: an answer, or the body's scope. */
  private prelude(
    argument: Frame,
    parameter: Frame,
    receiverState?: ReceiverState,
  ): Frame | EvaluationScope {
    // A name applied to a closure reads it, as it reads any frame: `f.k` is
    // the member `k`, `f.^` its parent, `f.<>` its type and `f.#` its size
    // (spec a25/11, R1-1). Only a value is an argument.
    // It is read through a handle, as an aggregate is, so the read reaches
    // the closure and its declared parents and never the scope it was
    // written in (#400).
    if (argument.isSymbol() && argument.is.address === true) {
      return argument.called_by(
        new FrameHandle(this, false, undefined, Frame.nil),
      );
    }

    // The signature declares the names it supplies into the call's own frame.
    // The argument reaches the body as it was passed, so `_` is the caller's
    // value and a write through it lands there (spec a21/09). An empty body
    // is checked too: its signature admits the argument before it is codified.
    const local = this.signature()?.supply(argument, (key) => this.member(key));
    if (local?.is.error) return local;

    if (this.data.length === 0) {
      // Codify the value, not the caller's captured evaluation context.
      const codified = new FrameExpr(
        argument.asArray(),
        argument.meta_copy(),
      );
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
