import { expect } from "@std/expect";
import { describe, it } from "@std/testing/bdd";
import { evaluate } from "./evaluate.ts";

const answer = (source: string) => evaluate(source).at(-1).toString();

describe("elliptical evaluation", () => {
  it("evaluates the same body directly and through |", () => {
    expect(answer("{x + 1} (.x 5)")).toBe("6");
    expect(answer("{x + 1} | (.x 5)")).toBe("6");
    expect(answer("[1, 2] | []")).toBe("[1, 2]");
    expect(answer("1 + 2 * 3")).toBe("9");
  });

  it("collects the unbound words without running them", () => {
    expect(answer("{x + 1} & {_}")).toBe("[x, +, 1]");
    expect(answer("({x + 1} & {_}) | (.x 5)")).toBe("6");
    expect(answer("(({x + 1} & {_}) & {_}) | (.x 5)")).toBe("6");
    expect(answer("({1, 2} & {9}) | ()")).toBe("729");
  });

  it("retains lexical bindings alongside argument and parent lookup", () => {
    expect(answer(".make {.x _; {x + _}};\n.f (make 2);\nf 5")).toBe("7");
    expect(answer(".f (.a 1)^{a};\n[f (), f (.a 7)]")).toBe("[1, 7]");
  });
});
