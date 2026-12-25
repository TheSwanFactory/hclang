import { expect } from "@std/expect";
import { describe, it } from "@std/testing/bdd";
import { evaluate } from "../execute/evaluate.ts";
import { ObjectState } from "./claim-state.ts";
import type { Term } from "./claim-term.ts";
import type { Frame } from "./frame.ts";
import { Unsettled } from "./inquiry.ts";

/** The objects `source` names, read from the scope it evaluates to. */
function named(source: string, ...names: string[]): Frame[] {
  const scope = evaluate(source) as Frame;
  return names.map((name) => scope.get(name));
}

const termOf = (part: Frame): Term => ({ part }) as unknown as Term;

describe("ObjectState", () => {
  it("names each one-value member a part", () => {
    const [object] = named(".A [.n 0b0; .m 0b1; .apply_ {_};];", "A");
    expect(ObjectState.of(object, termOf).parts).toHaveLength(2);
  });

  it("is unsettled by a member that another replaces", () => {
    const [object, other] = named(
      ".A [.n 0b0; .apply_ {_};]; .B [.other 0b0; .apply_ {_};];",
      "A",
      "B",
    );
    const state = ObjectState.of(object, termOf);
    expect(() => state.partsOf(other)).toThrow(Unsettled);
  });

  it("reads a member the host's objects also name as any other", () => {
    const [object, other] = named(
      ".A [.constructor 0b0; .apply_ {_};]; .B [.other 0b0; .apply_ {_};];",
      "A",
      "B",
    );
    const state = ObjectState.of(object, termOf);
    expect(state.parts).toHaveLength(1);
    // The other object has no `constructor` of its own, only the host's.
    expect(() => state.partsOf(other)).toThrow(Unsettled);
  });
});
