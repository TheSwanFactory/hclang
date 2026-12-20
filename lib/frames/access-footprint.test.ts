import { expect } from "@std/expect";
import { describe, it } from "@std/testing/bdd";

import { evaluate } from "../execute/evaluate.ts";
import { dispatchEvent, readName } from "../test-helpers.test.ts";
import { dispatch, potentialFootprint } from "./event-dispatch.ts";

const program = () => {
  const scope = evaluate(`
.x_ [.n 0];
.y_ [.n 0];
.alias_ x_;
.inc-x {.v x_.n; .x_.n (v + 1)};
.inc-y {.v y_.n; .y_.n (v + 1)};
.inc-alias {.v alias_.n; .alias_.n (v + 1)};
`);
  const count = (key: string) => scope.get_here(key).get_here("n").toString();
  const run = (second: string) =>
    dispatch([
      dispatchEvent(scope, "first", "inc-x"),
      dispatchEvent(scope, "second", second),
    ], "footprint");
  return { scope, count, run };
};

describe("closure footprints", () => {
  it("walks a closure without executing its write", () => {
    const { scope, count } = program();
    potentialFootprint(readName(scope, "inc-x"));
    expect(count("x_")).toBe("0");
  });

  it("lets independent writers proceed without waiting", () => {
    const { count, run } = program();
    const { outcomes } = run("inc-y");
    expect(outcomes[1].waitedFor).toEqual([]);
    expect([count("x_"), count("y_")]).toEqual(["1", "1"]);
  });

  it("preserves both increments through aliases of one value", () => {
    const { count, run } = program();
    run("inc-alias");
    expect(count("x_")).toBe("2");
  });

  it("answers an index past the end under its certificate", () => {
    // Reading the index builds an error note, which is no commit, so the
    // lookup probe that certifies the event does not throw.
    const scope = evaluate(".xs_ [1]; .past {xs_ .5};");
    const { outcomes } = dispatch(
      [dispatchEvent(scope, "past", "past")],
      "footprint",
    );
    expect(outcomes[0].result.toString()).toBe(
      "$!.bounds-exceeded “[0..1].5”;",
    );
  });
});
