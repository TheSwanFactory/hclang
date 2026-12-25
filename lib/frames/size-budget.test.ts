import { expect } from "@std/expect";
import { describe, it } from "@std/testing/bdd";
import { exceedsBudget, overBudget, SIZE_BUDGET } from "./size-budget.ts";

describe("the size budget (spec a32/01, 5.1)", () => {
  it("allows a million elements and refuses one more", () => {
    expect(SIZE_BUDGET).toEqual(1_000_000n);
    expect(exceedsBudget(SIZE_BUDGET)).toBe(false);
    expect(exceedsBudget(SIZE_BUDGET + 1n)).toBe(true);
  });

  it("takes a size as a number or a bigint", () => {
    expect(exceedsBudget(1_000_000)).toBe(false);
    expect(exceedsBudget(1_000_001)).toBe(true);
    expect(exceedsBudget(2n ** 80n)).toBe(true);
  });

  it("answers one error, which names what asked", () => {
    expect(overBudget("&|&").toString()).toEqual("$!.size-budget &|&");
    expect(overBudget(1_000_001n).toString()).toEqual(
      "$!.size-budget 1000001",
    );
    expect(overBudget("*").isError()).toBe(true);
  });

  it("shortens a count too long to read", () => {
    expect(overBudget(10n ** 79n).toString()).toEqual(
      `$!.size-budget 1${"0".repeat(79)}`,
    );
    expect(overBudget(10n ** 400n).toString()).toEqual(
      `$!.size-budget (1${"0".repeat(55)}…00000000)`,
    );
  });
});
