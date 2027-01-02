import { expect } from "@std/expect";
import { describe, it } from "@std/testing/bdd";

import { Frame, installClaimSettler } from "../frames.ts";
import { isStackOverflow } from "../frames/stack-overflow.ts";
import { classOnce } from "./class-prologue.ts";
import { evaluate } from "./evaluate.ts";
import { settlerFrom } from "./prover-prologue.ts";

/** `?~` asks `settle` of `hc/prover.hc` before its own rules (spec a36/10). */

const answer = (source: string): string => evaluate(source).at(-1).toString();

/** A prover that the bundle lacks. */
const missing = () =>
  classOnce(
    { file: "hc/prover.hc", names: ["settle"], prefix: "prover-prologue" },
    () => undefined,
  );

/** Runs `work` with the prover that `load` answers, and then puts it back. */
const withProver = (
  prover: () => Frame[] | Frame,
  work: () => void,
): void => {
  const before = installClaimSettler(settlerFrom(prover));
  try {
    work();
  } finally {
    installClaimSettler(before);
  }
};

const SUMS = "{(a + b) = (b + a)} ?~ (.a <1, 2>, .b <3, 4>)";
const ROWS = ".Bits <0b0.<>>; .Odd {[.odd 0b0; .apply_ {@odd (odd +^ _);}]}";

describe("the prover in HC, asked by ?~", () => {
  it("settles what no rule of claim.ts reaches", () => {
    expect(answer(SUMS)).toBe("<>");
    expect(answer("{(a + b) = 9} ?~ (.a <1, 2>, .b <3, 4>)")).toBe("()");
    withProver(missing(), () => {
      expect(answer(SUMS)).toMatch(/^\$!\.unsettled/);
    });
  });

  it("leaves a claim that is sometimes so to the two examples", () => {
    expect(answer("{a = b} ?~ (.a <1, 2>, .b <1, 2>)"))
      .toBe("$!.sometimes { a = b } <> (.a 1, .b 1) () (.a 1, .b 2)");
  });

  it("is not asked where a name has no type, or a default", () => {
    withProver(() => {
      throw new Error("asked");
    }, () => {
      expect(answer("{1 = 1} ?~ ()")).toBe("<>");
      expect(answer("{a = a} ?~ .a")).toBe("<>");
      expect(answer("{a = a} ?~ (.a 1)")).toMatch(/^\$!\.unsettled/);
    });
  });

  it("is not asked more ways than it counts", () => {
    const die = "<1, 2, 3, 4, 5, 6>";
    const names = (count: number) =>
      ["a", "b", "c", "d"].slice(0, count).map((key) => `.${key} ${die}`);
    expect(answer(`{(a + b) = (b + a)} ?~ (${names(3).join(", ")})`))
      .toBe("<>");
    expect(answer(`{(a + b) = (b + a)} ?~ (${names(4).join(", ")})`))
      .toMatch(/^\$!\.unsettled/);
  });

  it("steps no closure that has a return contract", () => {
    const given = `${ROWS}; .kept {_ & {_} | 0b}; .bound (kept ^^ <5>)`;
    expect(answer(`${given}; {(kept r) = r} ?~ (.r Bits)`)).toBe("<>");
    for (
      const claim of [
        "((.r)^{r = r}^^<5>)",
        "{(bound r) = r}",
        "{.q bound; (q r) = (q r)}",
      ]
    ) {
      expect(answer(`${given}; ${claim} ?~ (.r Bits)`))
        .toMatch(/^\$!\.unsettled/);
    }
  });

  it("does not take an answer if the host's stack overflowed", () => {
    const claim = "{a = b} ?~ (.a <1, 2>, .b <1, 2>)";
    const wrong = (work: () => void) => () => () => {
      work();
      return Frame.all;
    };
    const before = installClaimSettler(wrong(() => {}));
    try {
      expect(answer(claim)).toBe("<>");
      installClaimSettler(
        wrong(() => isStackOverflow(new RangeError("call stack"))),
      );
      expect(answer(claim)).toMatch(/^\$!\.sometimes/);
    } finally {
      installClaimSettler(before);
    }
  });

  it("writes nothing that the claim did not make", () => {
    expect(answer(".n_ 0; (({@n_ 1; a = a} ?~ (.a <1, 2>)) $! {n_}) = 0"))
      .toBe("<>");
  });

  it("asks no claim inside a claim", () => {
    expect(answer("{{x = y} ?~ (.x <0, 1>)} ?~ (.y <0, 1>)"))
      .toMatch(/^\$!\.unsettled/);
  });
});
