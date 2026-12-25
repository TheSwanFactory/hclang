/**
 * The one limit on how much a single operation may answer, and the one error
 * that refuses more (#663 ruling 1, spec a32/01 5.1).
 *
 * Every operation that multiplies sizes asks here: repetition, a number's
 * positions, the pairings, the product, a deal and a splice. Each had a limit
 * and an error of its own. A handler now matches one reason, `size-budget`.
 *
 * @module
 */
import { countSubject } from "./error-subject.ts";
import { Frame } from "./frame.ts";

/** The most elements one operation may answer. */
export const SIZE_BUDGET = 1_000_000n;

/** Whether an answer of `size` elements is more than one operation may give. */
export const exceedsBudget = (size: bigint | number): boolean =>
  BigInt(size) > SIZE_BUDGET;

/**
 * The refusal of an answer over the budget.
 *
 * @param asked What asked for it, as it is written: the operator, `&|&`, or
 * the count of a repetition, which has no operator. A count too long to read
 * is shortened, as an operand of an error is.
 */
export const overBudget = (asked: string | bigint): Frame =>
  Frame.error(
    `$!.size-budget ${typeof asked === "bigint" ? countSubject(asked) : asked}`,
  );
