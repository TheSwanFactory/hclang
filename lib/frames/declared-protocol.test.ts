import { expect } from "@std/expect";
import { describe, it } from "@std/testing/bdd";
import { lastTermOfLast } from "../test-helpers.test.ts";
describe("declared observation (011.20)", () => {
  it("refuses a method that observes its own receiver the same way (#524)", () => {
    expect(lastTermOfLast(".x [.# {x.#}]; x.#").toString())
      .toEqual("$!.cyclic-observation .#");
    expect(lastTermOfLast(".x [.## {x.##}]; x.##").toString())
      .toEqual("$!.cyclic-observation .##");
  });
  it("refuses nesting past the depth limit, as observing a fresh instance does (#524)", () => {
    expect(lastTermOfLast(".C [.# {(C []).#}]; C.#").toString())
      .toEqual("$!.observation-depth .#");
  });
});

describe("a size member that holds a value (spec a21/20)", () => {
  const last = (source: string): string => lastTermOfLast(source).toString();

  it("answers the value, as a method's result is answered", () => {
    expect(last(".x [.# 2; 10, 20, 30]; x.#")).toEqual("2");
    expect(last(".x [.## 7; 10, 20, 30]; x.##")).toEqual("7");
  });

  it("is found on a declared parent", () => {
    expect(last(".p [.# 2]; .x [.^ p; 10, 20, 30]; x.#")).toEqual("2");
  });

  it("must be a Count", () => {
    expect(last(".x [.# “two”; 10]; x.#")).toEqual(
      "$!.declared-observation .#",
    );
  });

  it("leaves the elements as they are", () => {
    expect(last(".x [.# 2; 10, 20, 30]; x & {_}")).toEqual("[10, 20, 30]");
  });

  it("is bound once, so a method cannot advance it (spec a37)", () => {
    expect(last(
      ".c_ [.# 0; .tick_ {. .# ((_^ .#) + 1)}]; c_.tick_ ()",
    )).toEqual("$!.is-constant .#");
  });
  it("answers a number a method advances under another name", () => {
    expect(last(
      ".c_ [.n 0; .# {n}; .tick_ {@n (n + 1);}]; c_.tick_ (); c_.tick_ (); c_.#",
    )).toEqual("2");
  });
});
