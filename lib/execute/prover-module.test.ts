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

  it("refuses a zip of two rows that may end at different places", () => {
    const ended = "{((xs + 0b0) |&| ys) = (xs |&| (ys + 0b0))}";
    const bit = "<0b0, 0b1>";
    const row = "<0b0.<>>";
    expect(answer(
      `[(Prover.rows [${ended}, (.xs, .ys), [${bit}, ${bit}]]) $! {0}, (Prover.settle [${ended}, (.xs, .ys), [${row}, ${row}]]) $! {0}]`,
    )).toEqual("[0, 0]");
  });

  it("refuses rows whose places are not as wide as each other", () => {
    const wide =
      "{((r & {(_ = 0b0) ? {0b0} : {0b00}} | 0b) = (r & {(_ = 0b0) ? {0b00} : {0b0}} | 0b)) = (r = (r & {0b} | 0b))}";
    expect(answer(`(Prover.rows [${wide}, (.r), [<0b0, 0b1>]]) $! {0}`))
      .toEqual("0");
  });

  it("keeps a curry, so a false claim that uses one is never so", () => {
    const claim = (sum: number): string =>
      `{.n ((xs | (Odd ())).odd); ((10 -) 2) = ${sum}}`;
    const asked = (sum: number): string =>
      `Prover.rows [${claim(sum)}, (.xs), [<0b0, 0b1>]]`;
    expect(answer(`${odd}; [${asked(20)}, ${asked(8)}]`)).toEqual("[(), <>]");
  });

  it("refuses a claim that writes", () => {
    const writes = "{.a_ 0b0; @a_ 0b1; (r = r) = (a_ = 0b0)}";
    expect(answer(`(Prover.rows [${writes}, (.r), [<0b0, 0b1>]]) $! {0}`))
      .toEqual("0");
  });

  it("asks a claim of nil when a type lists it", () => {
    expect(answer("Prover.mini [{s = ()}, (.s), [<(), 1>]]"))
      .toEqual("[[()], [1]]");
    expect(answer("Prover.mini [{[s, t].# = 2}, (.s, .t), [<(), 1>, <(), 1>]]"))
      .toEqual("<>");
  });

  it("refuses a third row, and does not read its name outside the claim", () => {
    const named = "{zs = 1}, (.xs, .ys, .zs)";
    const three = (type: string): string => `[${type}, ${type}, ${type}]`;
    const bits = three("<0b0, 0b1>");
    const rows = three("<0b0.<>>");
    expect(answer(
      `.zs 1; [(Prover.rows [${named}, ${bits}]) $! {0}, (Prover.settle [${named}, ${rows}]) $! {0}]`,
    )).toEqual("[0, 0]");
  });

  it("makes nil [] when `?` chooses an answer that waits for the states", () => {
    const even = "{((r | (Odd ())).odd = 0b0)}";
    const asked = (otherwise: string, same: string): string =>
      `Prover.rows [{(<> ? ${even} : {${otherwise}}) = ${same}}, (.r), [<0b0, 0b1>]]`;
    expect(answer(`${odd}; [(${asked("<>", "<>")}) .#, ${asked("5", "5")}]`))
      .toEqual("[2, ()]");
  });

  it("sets aside a case whose error nothing uses", () => {
    const one = ".One {[.n 0; .apply_ {@n ((_ = 0b1) ? {1} : {0});}]}";
    const last = "(r | (One ())).n";
    expect(answer(
      `${one}; Prover.rows [{.y (1 / (${last})); (${last}) = 1}, (.r), [<0b0, 0b1>]]`,
    )).toEqual("<>");
  });

  it("refuses a claim that answers no test", () => {
    expect(answer("(Prover.mini [{b}, (.b), [<0b0, 0b1>]]) $! {0}"))
      .toEqual("0");
  });

  it("does not take an answer that looks like nil for false, or for an error", () => {
    for (const odd of ["0b", "“”", "[()]", "[.a 1;]"]) {
      const claim = `{(s = <>) ? {<>} : {${odd}}}`;
      expect(answer(`(Prover.mini [${claim}, (.s), [<<>, []>]]) $! {0}`))
        .toEqual("0");
    }
  });

  it("raises the error of a last line that ends in a semicolon", () => {
    const fold = "((r | (Odd ())).odd)";
    const claim = `{((1 / 0) = ${fold});}`;
    const waits = `{(1 / ((${fold} = 0b0) ? {0} : {0}));}`;
    for (const asked of [claim, waits]) {
      expect(
        answer(`${odd}; (Prover.rows [${asked}, (.r), [<0b0, 0b1>]]) $! {9}`),
      ).toEqual("9");
    }
  });

  it("refuses a chosen closure that reads a row as `_`", () => {
    const counts = "{({<> ? {_ .#} : {1}} r) = 3}";
    const named = "{.f {_ .#}; ({<> ? f} r) = 3}";
    for (const claim of [counts, named]) {
      expect(answer(`(Prover.rows [${claim}, (.r), [<0b0, 0b1>]]) $! {0}`))
        .toEqual("0");
    }
  });

  it("refuses code that counts the calls or the scopes around it", () => {
    for (const word of ["___ .#", "_^ .#", "__ .#"]) {
      const claim = `{({{{${word}} 0} 0} r) = 3}`;
      expect(answer(`(Prover.rows [${claim}, (.r), [<0b0, 0b1>]]) $! {0}`))
        .toEqual("0");
    }
  });

  it("refuses a held closure whose argument has a field it may read", () => {
    const fold = "((r | (Odd ())).odd)";
    const given = (value: string): string => `{({(${fold}); k} ${value}) = 7}`;
    const asked = (value: string): string =>
      `(Prover.rows [${given(value)}, (.r), [<0b0, 0b1>]]) $! {0}`;
    const waits = `((${fold} = 0b0) ? {[.k 1;]} : {2})`;
    expect(answer(
      `${odd}; .k 7; [${asked("[.k 1;]")}, ${asked(waits)}, ${asked("3")}]`,
    )).toEqual("[0, 0, <>]");
  });

  it("calls the importer's closure a step at a time", () => {
    const stepped = "Prover.stepped [double, 3, Prover.every]";
    expect(answer(`.double {(_ + 1) * 2}; [${stepped}, double 3]`))
      .toEqual("[8, 8]");
  });
});
