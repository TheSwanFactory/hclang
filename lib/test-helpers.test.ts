/**
 * Helpers that two or more lib test files share.
 *
 * Named `.test.ts` on purpose: `deno test` loads it and runs 0 tests,
 * `lib/load-order.test.ts` skips it, and the coverage and publish
 * exclusions treat it as test code.
 */
import {
  type EvaluationInput,
  EvaluationScope,
  Frame,
  FrameArray,
  FrameCount,
  FrameExpr,
  FrameSymbol,
} from "./frames.ts";
import { constructDenum } from "./execute/denum-prologue.ts";
import { evaluate } from "./execute/evaluate.ts";

/** Counts calls; host bindings are copied, so the count is shared. */
export class Counter extends Frame {
  public readonly effects = { calls: 0 };
  public get calls(): number {
    return this.effects.calls;
  }
  public override call(_argument: Frame): Frame {
    return Frame.count(BigInt(++this.effects.calls));
  }
}

/** Counts its evaluations and answers the same frame each time. */
export class CountingExpression extends Frame {
  public calls = 0;

  public constructor(private readonly answer: Frame) {
    super();
  }

  public override in(_input: EvaluationInput = []): Frame {
    this.calls += 1;
    return this.answer;
  }
}

/** Reads a name as a statement would, so the answer is a handle. */
export const readName = (scope: Frame, key: string): Frame =>
  FrameSymbol.for(key).in(EvaluationScope.root(scope));

/** A Count frame for `n`. */
export const countOf = (n: bigint): FrameCount => new FrameCount(n);

/** A genuine Denum of the given children, stating `rank` when given. */
export const denumOf = (loads: readonly bigint[], rank?: bigint): Frame =>
  constructDenum(
    loads.map(countOf),
    rank === undefined ? undefined : countOf(rank),
  );

/** The answer of the last statement in a source sequence. */
export const lastTermOfLast = (source: string): Frame =>
  evaluate(source).at(-1);

/** The answered value of the last statement, as a referent. */
export const answerOfLast = (source: string): Frame =>
  FrameExpr.answeredValue(evaluate(source).at(-1)).referent();

/** The text of the last value an evaluation answered. */
export const lastText = (source: string): string => {
  const results = evaluate(source).asArray();
  return results[results.length - 1].toString();
};

/** The text of the last term of the first statement's answer. */
export const firstEntryLastText = (source: string): string | undefined =>
  evaluate(source).at(-1).toString();

/** The answer of the last line; earlier lines are setup statements. */
export const lastResult = (...lines: string[]): Frame =>
  evaluate(lines.join("\n")).at(-1);

/** The text of `lastResult`. */
export const lastResultText = (...lines: string[]): string =>
  evaluate(lines.join("\n")).at(-1).toString();

/** A Denum's loads, which are its own elements, as an array to print. */
export const loadsOf = (denum: Frame): FrameArray =>
  new FrameArray([...denum.referent().elements()]);

/** The error of a claim that is not settled. */
export const OPEN = "$!.unsettled";
/** So of some values and not of others, with an example of each. */
export const SOME = "$!.sometimes";
/** What has an opposite that is not itself, stated as two laws. */
export const FLIP = ".Flip <.?+ {_ = (_.!).!}; .?- {_ = _.!};>;";
/** Types that claims are asked of, each with its laws. */
export const SIDE =
  ".Side <.?+ [{_ = (_.!).!}, {_.! ~ Side}, (.a, .b)^{(a +^ b) = ((a = b) ? 0b0 : 0b1)}]; .?- {_ = _.!};>;";
export const ROOM = `${SIDE} .Room <.?+ {(_ & {_ ~ Side}) = (_ & {<>})};>;`;
export const BIT =
  ".Bit <.?+ [{_ = (_.!).!}, {_.! ~ Bit}, (.a, .b)^{(a +^ b) ~ Bit}, {(0b0 +^ _) = _}, (.a, .b)^{(a +^ b) = (b +^ a)}, (.a, .b)^{(a.! +^ b) = (a +^ b).!}, {(_ +^ _) = 0b0}]; 0b0, 0b1>;";
export const STRIP = `${BIT} .Strip <.?+ {(_ & {_ ~ Bit}) = (_ & {<>})};>;`;
