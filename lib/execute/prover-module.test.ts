import { expect } from "@std/expect";
import { describe, it } from "@std/testing/bdd";

import {
  FrameResource,
  MemoryStore,
  RESOURCE_ROOT_KEY,
  ResourceHandlers,
} from "../frames.ts";
import { withHCBundle } from "../bundle/hc-bundle.ts";
import { evaluate } from "./evaluate.ts";

/**
 * `hc/prover.hc` as a program imports it (spec a36/09a). Its testdoc, which
 * the CLI tests run, asks its claims inside the file. Here it is read through
 * `<-`, which refuses what a direct run allows, such as a name declared
 * twice, and it is asked of closures that the importing program wrote.
 */

/** The last answer of `source`, with the prover imported as `Prover`. */
const answer = (source: string): string => {
  const root = FrameResource.root(
    withHCBundle(new MemoryStore("prover-module")),
    ResourceHandlers.of({}),
  );
  const out = evaluate(`Prover <- './hc/prover.hc'; ${source}`, {
    [RESOURCE_ROOT_KEY]: root,
  });
  return out.at(-1).toString();
};

const odd = ".Odd {[.odd 0b0; .apply_ {@odd (odd +^ _);}]}";

describe("hc/prover.hc, imported", () => {
  it("imports, and asks a claim of every listed value", () => {
    expect(answer("Prover.mini [{s = s.!.!}, (.s), [<<>, []>]]"))
      .toEqual("<>");
    expect(answer("Prover.mini [{s = s.!}, (.s), [<<>, []>]]")).toEqual("()");
  });

  it("steps a claim of rows that folds the importer's own object", () => {
    const same = "{((xs | (Odd ())) .odd) = ((xs | (Odd ())) .odd)}";
    expect(answer(`${odd}; Prover.rows [${same}, (.xs), [<0b0, 0b1>]]`))
      .toEqual("<>");
  });

  it("shows a state of each kind for a claim that is sometimes so", () => {
    const even = "{((xs | (Odd ())) .odd) = 0b0}";
    expect(answer(`${odd}; (Prover.settle [${even}, (.xs), [<0b0.<>>]]) .#`))
      .toEqual("2");
  });

  it("refuses a row that is used in a way it cannot follow", () => {
    expect(answer("(Prover.rows [{(xs.#) = 0}, (.xs), [<0b0, 0b1>]]) $! {0}"))
      .toEqual("0");
  });

  it("refuses a fold that counts, which reaches a new state at every place", () => {
    const len = ".Len {[.n 0; .apply_ {@n (n + 1);}]}";
    const short = "{((xs | (Len ())) .n) .< 3}";
    expect(
      answer(`${len}; (Prover.rows [${short}, (.xs), [<0b0, 0b1>]]) $! {0}`),
    )
      .toEqual("0");
  });

  it("calls the importer's closure a step at a time", () => {
    const stepped = "Prover.stepped [double, 3, Prover.every]";
    expect(answer(`.double {(_ + 1) * 2}; [${stepped}, double 3]`))
      .toEqual("[8, 8]");
  });
});
