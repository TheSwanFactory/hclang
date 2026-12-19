import { expect } from "@std/expect";
import { describe, it } from "@std/testing/bdd";
import { evaluate } from "../execute/evaluate.ts";
import { Frame } from "./frame.ts";
import { FrameLazy } from "./frame-lazy.ts";
import { holdersOf } from "./reference-tracking.ts";
import {
  beginInvocation,
  finishInvocation,
  pinInvocationFrame,
  pinReturnedValue,
} from "./invocation-lifetime.ts";
import { EvaluationScope } from "./evaluation-scope.ts";

const keys = (value: Frame): string[] =>
  holdersOf(value.referent()).map((holding) => holding.key).sort();

describe("a26: invocation holdings", () => {
  it("retires finished private lexical slots", () => {
    const scope = evaluate(".x [.a 1]; .f {.p _; 0}; f x; f x; f x;");
    expect(keys(scope.get_here("x"))).toEqual(["x"]);
  });

  it("retires a refused body", () => {
    const scope = evaluate(".x [.a 1]; .f {.p _; $!!.fail}; f x;");
    expect(keys(scope.get_here("x"))).toEqual(["x"]);
  });

  it("keeps a returned closure's local reader", () => {
    const result = evaluate(
      ".x_ [.a 1]; .r x_; .make {.p _; {p.a}}; .c (make r); .x_.a 5;\n" +
        "[c (), r.a, x_.a]",
    );
    expect(result.at(-1).toString()).toBe("[1, 1, 5]");
    expect(keys(result.get_here("r"))).toEqual(["p", "r"]);
  });

  it("pins a capture escaping by an outer store even with a scalar return", () => {
    const result = evaluate(
      ".x_ [.a 1]; .r x_; .saved (); " +
        ".make {.p _; @saved {p.a}; 0}; make r; .x_.a 5;\n" +
        "[saved (), r.a, x_.a]",
    );
    expect(result.at(-1).toString()).toBe("[1, 1, 5]");
  });

  it("keeps suspended steps live, then retires on close", () => {
    const scope = evaluate(".x [.a 1]; .f {.p _; 0};");
    const x = scope.get_here("x");
    const f = scope.get_here("f") as FrameLazy;
    const steps = f.steps(x);
    steps.next();
    expect(keys(x)).toEqual(["p", "x"]);
    steps.return(Frame.nil);
    expect(keys(x)).toEqual(["x"]);
  });

  it("retires stepped holdings on a host throw", () => {
    const scope = evaluate(".x [.a 1]; .f {.p _; 0};");
    const x = scope.get_here("x");
    const steps = (scope.get_here("f") as FrameLazy).steps(x);
    steps.next();
    expect(() => steps.throw(new Error("host throw"))).toThrow();
    expect(keys(x)).toEqual(["x"]);
  });

  it("honors an explicit host pin on a suspended invocation", () => {
    const scope = evaluate(".x [.a 1]; .f {.p _; 0};");
    const x = scope.get_here("x");
    const steps = (scope.get_here("f") as FrameLazy).steps(x);
    steps.next();
    const holding = holdersOf(x).find((item) => item.key === "p")!;
    pinInvocationFrame(holding.holder);
    steps.return(Frame.nil);
    expect(keys(x)).toEqual(["p", "x"]);
  });

  it("retires a signature-local holding after the call", () => {
    const scope = evaluate(".x [.a 1]; .f (.p ^ {0}); f x;");
    expect(keys(scope.get_here("x"))).toEqual(["x"]);
  });

  it("leaves a scope that is no invocation alone", () => {
    const scope = EvaluationScope.root(new Frame());
    const value = new Frame();
    beginInvocation(scope);
    pinReturnedValue(scope, value);
    finishInvocation(scope);
    expect(holdersOf(value)).toEqual([]);
  });
});
