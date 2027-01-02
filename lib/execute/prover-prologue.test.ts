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

  it("gives `_` what a call of a claim about nil gives it", () => {
    expect(answer("{_ = ()} ?~ (.x <()>)")).toBe("<>");
    expect(answer("{_ = [()]} ?~ (.x <()>)")).toBe("()");
  });

  it("does not take a closure that answers itself for a value", () => {
    for (const type of ["<f>", "<<f>>"]) {
      expect(answer(`.f {f}; {x = 1} ?~ (.x ${type})`))
        .toMatch(/^\$!\.sometimes/);
    }
  });

  it("does not take a method that answers itself for a value", () => {
    const object = ".o [.m {o.m};]";
    for (const type of ["<o.m>", "<o.m, 1>", "<1, [o.m]>"]) {
      expect(answer(`${object}; {x = 1} ?~ (.x ${type})`))
        .not.toMatch(/^(<>|\(\))$/);
    }
  });

  it("gives no answer where a closure counts its calls", () => {
    // Each call of such a claim answers the same, so the claim is pure. The
    // prover makes its steps another number of times than the call does.
    const once = ".once {.c_ 0; {@c_ (c_ + 1); (c_ = 1) ? {0b1} : {0b0}}}";
    const given = `${ROWS}; ${once}; .par {(_ | (Odd ())).odd}`;
    expect(answer(`${given}; {(r & (once ())) = (r & {0b1})} ?~ (.r Bits)`))
      .toMatch(/^\$!\.sometimes/);
    expect(
      answer(`${given}; {.i (once ()); (i (par r)) = 0b1} ?~ (.r Bits)`),
    ).toBe("<>");
    // A line that is kept as its pieces would make a new counter in each step.
    const again =
      "{.o [once ()] + [0]; .a (.q 1; (o .0) q); .b (.q 1; (o .0) q); (r = r) = (a = b)}";
    expect(answer(`${given}; ${again} ?~ (.r Bits)`)).toBe("()");
    // The closure may be in a field, in a field of a field, or in a parent,
    // and a number, bits and text may have a parent too.
    const made = ".fac [.mk once;]; .box [.g fac;]; .ch (fac ^ []); " +
      ".g2 (ch ^ []); .n (fac ^ 5); .b (fac ^ 0b01); .t (fac ^ “a”)";
    const makers = ["fac.mk ()", "(box.g).mk ()", "ch.mk ()", "g2.mk ()"];
    makers.push("(ch.^).mk ()", "n.mk ()", "b.mk ()", "t.mk ()");
    for (const maker of makers) {
      const kept = again.replace("once ()", maker);
      expect(answer(`${given}; ${made}; ${kept} ?~ (.r Bits)`)).toBe("()");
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
