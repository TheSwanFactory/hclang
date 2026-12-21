import { FrameExpr } from "./frame-expr.ts";
import { Frame, propagatedRecursionLimit } from "./frame.ts";
import { isStackOverflow } from "./stack-overflow.ts";
import { FrameList } from "./frame-list.ts";
import { NilContext } from "./context.ts";
import { type EvaluationInput, EvaluationScope } from "./evaluation-scope.ts";
import type { SigilStart } from "../scan.ts";

export class FrameGroup extends FrameList {
  public static override readonly TAG: string = "FrameGroup";
  public static readonly SIGIL_STARTS = [
    { key: Frame.BEGIN_EXPR, mode: "push" },
    { key: Frame.END_EXPR, mode: "pop" },
  ] as const satisfies readonly SigilStart[];
  constructor(data: Array<Frame>, meta = NilContext) {
    super(data, meta);
  }

  /**
   * The scope this group's terms are evaluated in. `target` is the layer they
   * read the group's properties from and, for a group written in source, the
   * frame their declarations land on.
   */
  private scoped(input: EvaluationInput, target: Frame): EvaluationScope {
    const scope = EvaluationScope.from(input).withOwnLayer(target);
    return this.declares
      ? scope.withWriteTarget(target, "construction")
      : scope;
  }

  /**
   * A group of one answers its term's value, so grouping is only precedence:
   * `(x)` is `x`. When evaluating the term gave the group a property, as
   * `(.a 1)` does, it answers the group, holding that value as its one term,
   * so nothing is written onto a value it did not create (spec a27/03). The
   * group is a fresh copy, so one evaluation's declarations never reach a
   * later evaluation of the same group (#404).
   */
  public eval_one(input: EvaluationInput = []): Frame {
    const target = this.copy();
    target.is.source = false;
    const { answers, names } = FrameList.evaluateDeclaring(
      this.data,
      this.scoped(input, target),
      target,
    );
    const result = answers[0];
    if (result.is.recursionLimit === true) return result;
    // A statement answers nothing, so a group of one is nil: `(1;)` is `()`.
    if (target.meta_length() === 0) {
      return FrameExpr.answersNothing(result)
        ? Frame.nil
        : result.withoutAuthority();
    }
    target.adoptAnswered(answers, names);
    return target;
  }

  /**
   * A parsed group is source, and a closure evaluates the same one on every
   * call, so the value is always a fresh group and this one is never written.
   * Evaluating in place replaced its terms with the first call's answers,
   * which every later call then answered again (#404).
   */
  public override in(input: EvaluationInput = []): Frame {
    try {
      switch (this.size()) {
        case 0: {
          return Frame.nil;
        }
        case 1: {
          return this.eval_one(input);
        }
      }
      const result = this.copy();
      result.is.source = false;
      const scope = this.scoped(input, result);
      const { answers: evaluated, names } = FrameList.evaluateDeclaring(
        this.data,
        scope,
        result,
      );
      const limit = propagatedRecursionLimit(evaluated);
      if (limit) return limit;
      result.adoptAnswered(evaluated, names);
      const answered = result.asArray();
      // The statements ran for their effect and answered nothing (#635), so
      // what is left is the group: `(1; 2)` is `(2)`, which is `2`, and a
      // group left with no term and no property is `()`. What is left
      // decides, not how many statements were written: `(1; 1 / 0;)` holds
      // what `(1 / 0;)` holds, so it answers that failure.
      if (answered.length === evaluated.length || result.meta_length() > 0) {
        return result;
      }
      if (answered.length === 0) return Frame.nil;
      return answered.length === 1 ? answered[0] : result;
    } catch (error) {
      if (isStackOverflow(error)) return Frame.recursionLimit();
      throw error;
    }
  }

  /**
   * `()` is nil, so a repetition left with no term at all answers nil:
   * `0 (1, 2)` is `()`, as the literal is. A group that holds properties keeps
   * them, as every aggregate does, so `0 (.k 1; 4, 5)` holds `.k` alone.
   */
  protected override finishRepetition(): Frame {
    return this.size() === 0 && this.meta_length() === 0 ? Frame.nil : this;
  }
}

/**
 * A comma expression in a closure body is a group that declares nothing of
 * its own, as the parser's top-level wrapper is, so its declarations land in
 * the call's frame (#443).
 */
FrameExpr.commaGroup = (terms, scope) =>
  new FrameGroup([...terms], {}).in(scope);
