import { Frame } from "./frame.ts";
import { FrameList } from "./frame-list.ts";
import { type EvaluationInput, EvaluationScope } from "./evaluation-scope.ts";

/**
 * A parsed expression: an ordered list of terms evaluated against a scope.
 *
 * Constructing one establishes no ancestry over its terms. Syntax containment
 * is not lexical ancestry, and closure calls may evaluate these shared items
 * repeatedly, so re-parenting them here would make one call's scope visible to
 * the next (#329).
 */
export class FrameExpr extends FrameList {
  public override in(input: EvaluationInput = []): Frame {
    return this.asStatement(this.evaluate(input));
  }

  /** Evaluates this expression without exposing its statement wrapper. */
  public evaluate(input: EvaluationInput = []): Frame {
    const scope = EvaluationScope.from(input).withLayer(this);
    return FrameExpr.evaluateTerms(this.data, scope);
  }

  /**
   * Evaluates a closure body: `;` sequences, and `,` collects, as everywhere.
   *
   * `sequence` records that the author wrote `;` between terms, so intent comes
   * from the parser rather than from inspecting flags on the body's children.
   * Terms the source separated with `,`, or with a newline, which is the same
   * separator, form one comma expression, and a comma expression is the group
   * of its terms' values, as it is at top level and in a group (#443). So
   * `{3, 4} ()` answers `(3, 4)`, as `3, 4` does. The group does not declare,
   * so its declarations land in the call's own frame, as top level's land in
   * the file: `{.a 1, .b 2; a + b} ()` is `3`.
   *
   * A body assembled programmatically from bare atoms, or from statements with
   * no recorded `;`, stays one juxtaposed expression, which is what the Frame
   * API has always meant by a multi-item body. A one-term body keeps its
   * existing value and representation either way, so a trailing separator
   * alone does not unwrap a single statement.
   */
  public static evaluateBody(
    body: readonly Frame[],
    input: EvaluationInput,
    sequence = false,
  ): Frame {
    const scope = EvaluationScope.from(input);
    if (body.length === 1) return FrameExpr.evaluateTerms(body, scope);
    if (!sequence) {
      return isCommaExpression(body)
        ? FrameExpr.commaGroup(body, scope)
        : FrameExpr.evaluateTerms(body, scope);
    }

    let result = Frame.nil;
    for (const run of commaRuns(body)) {
      result = FrameExpr.evaluateRun(run, scope);
      // A sequence stops at the first failing statement, because later
      // statements were written to run after the earlier ones succeeded.
      if (result.isFailedResult()) return result;
    }
    return result;
  }

  /** One statement of a sequenced body: a comma group, or a single term. */
  private static evaluateRun(
    run: readonly Frame[],
    scope: EvaluationScope,
  ): Frame {
    const [item] = run;
    return run.length > 1
      ? FrameExpr.commaGroup(run, scope)
      : item instanceof FrameExpr
      ? item.evaluate(scope)
      : item.in(scope);
  }

  /**
   * The value of a comma expression: a group of its terms' values that
   * declares nothing of its own. Installed by `frame-group.ts`, which this
   * module cannot import without closing a cycle.
   */
  public static commaGroup: (
    terms: readonly Frame[],
    scope: EvaluationScope,
  ) => Frame;

  public override call(argument: Frame, parameter = Frame.nil): Frame {
    return this.in(EvaluationScope.call(argument, parameter));
  }

  public override isPlainExpression(): boolean {
    return Object.getPrototypeOf(this) === FrameExpr.prototype;
  }

  /**
   * An expression or a closure is called, not collected, so its terms are code
   * rather than elements to concatenate: repetition applies it, as before.
   */
  public override repetitionFor(_count: bigint): Frame | undefined {
    return undefined;
  }

  public override toStringDataArray(): string[] {
    const body = this.data
      .map((obj: Frame) => obj.toString())
      .join(" ");
    // Don't add separator here - let parent FrameList handle it
    return [body];
  }

  private static evaluateTerms(
    terms: readonly Frame[],
    scope: EvaluationScope,
  ): Frame {
    let sum = Frame.nil;
    for (let index = 0; index < terms.length; index++) {
      const item = terms[index];
      // A failed term is the result of the expression. In particular, a
      // missing dot-parameter read must not be replaced by the operator or
      // operand that follows it. Only the value itself counts: an aggregate
      // that collected a failure is still an ordinary value its later terms
      // can read (`[E, 7] .1` is 7), as it was before #467 flagged notes.
      if (sum.isError()) continue;

      let value = item.in(scope);
      if (value.is.error === true) {
        sum = value;
        continue;
      }
      sum = sum.call(value);
    }
    return sum;
  }

  private asStatement(result: Frame): Frame {
    if (!this.is.statement) return result;
    const statement = new FrameExpr([result]);
    statement.is.statement = true;
    statement.is.error = result.isFailedResult();
    // A terminated declaration is still a declaration. The wrapper carries that
    // so an aggregate can leave the echo out of its rendering without looking
    // inside every statement it holds.
    statement.is.declaration = result.is.declaration === true;
    return statement;
  }

  /** The value this frame answered, looking through a statement's wrapper. */
  public static answeredValue(term: Frame): Frame {
    return term.is.statement === true && term instanceof FrameExpr &&
        term.size() === 1
      ? term.asArray()[0]
      : term;
  }
}

/**
 * The parser's marker for a bind pipe, what one whitespace started. It names
 * the pipe only: a bind emits its one term bare, or several abutting terms as
 * a tight `FrameExpr`, so no `FrameBind` is ever a node of the graph (a16).
 */
export class FrameBind extends FrameExpr {
}

/**
 * Whether a body's terms are one comma expression: two or more parsed terms
 * the source separated with `,`, rather than bare atoms or statements.
 */
function isCommaExpression(terms: readonly Frame[]): boolean {
  return terms.length > 1 &&
    terms.every((term) =>
      term.isPlainExpression() && term.is.statement !== true
    );
}

/**
 * A sequenced body split at its `;`s: each run is the terms of one statement,
 * a comma expression when it has more than one.
 */
function commaRuns(body: readonly Frame[]): Frame[][] {
  const runs: Frame[][] = [];
  let run: Frame[] = [];
  for (const term of body) {
    run.push(term);
    if (term.is.statement === true) {
      runs.push(run);
      run = [];
    }
  }
  if (run.length > 0) runs.push(run);
  return runs;
}
