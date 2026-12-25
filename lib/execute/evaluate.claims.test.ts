import { expect } from "@std/expect";
import { describe, it } from "@std/testing/bdd";
import { answerOfLast } from "../test-helpers.test.ts";
import type { Frame } from "../frames.ts";

const answer = (source: string): string => answerOfLast(source).toString();

/** Each claim, asked of names already declared, and what it answers. */
const asked = (given: string, rows: [string, string][]): void => {
  for (const [claim, expected] of rows) {
    const said = answer(`${given} {${claim}} ?:`);
    // An unsettled claim is answered with the claim, as it prints.
    const short = said.startsWith("$!.unsettled") ? "$!.unsettled" : said;
    expect([claim, short]).toEqual([claim, expected]);
  }
};

const OPEN = "$!.unsettled";
const SIDE =
  ".Side <.^ <?:>; .?+ [?:.?+, {-_ ~ Side}, (.a, .b)^{(a - b) = ((a = b) ? 0b0 : 0b1)}];>;";
const ANY =
  ".Any <.^ <?:>; .?+ [?:.?+, {-_ ~ Any}, (.a, .b)^{((a - b) ?:) = -(a = b)}];>;";
const ROOM = `${SIDE} .Room <.?+ {(_ & {_ ~ Side}) = (_ & {<>})};>;`;
const BIT =
  ".Bit <.?+ [?:.?+, {-_ ~ Bit}, (.a, .b)^{(a +^ b) ~ Bit}, {(0b0 +^ _) = _}, (.a, .b)^{(a +^ b) = (b +^ a)}, (.a, .b)^{(-a +^ b) = -(a +^ b)}, {(_ +^ _) = 0b0}]; 0b0, 0b1>;";
const STRIP = `${BIT} .Strip <.?+ {(_ & {_ ~ Bit}) = (_ & {<>})};>;`;

describe("evaluate: a claim, asked with ?: (spec a31/08)", () => {
  describe("what a claim is", () => {
    it("is a closure, and one with nothing to settle is run", () => {
      asked("", [["1 = 1", "<>"], ["1 = 2", "()"], ["_ = _", "<>"]]);
      expect(answer("{} ?:")).toBe("()");
    });

    it("answers its own error, which claims nothing", () => {
      expect(answer("{nosuch = 1} ?:")).toMatch(/^\$!\.name-missing/);
      expect(answer("{1 / 0} ?:")).toMatch(/^\$!\.division-by-zero/);
    });

    it("may name what it is about in its signature", () => {
      expect(answer("((.a <?:>)^{a = -(-a)}) ?:")).toBe("<>");
      expect(answer(`${SIDE} ((.a Side, .b Side)^{(a - b) = (b - a)}) ?:`))
        .toBe("<>");
    });

    it("may be a method, asked of its receiver", () => {
      expect(answer(".o [.k 2; .same {k = 2};]; o.same ?:")).toBe("<>");
      expect(answer(".o [.k 2; .same {_ = _};]; o.same ?:")).toBe("<>");
      expect(answer(".o [.k 2; .same {_ = k};]; o.same ?:"))
        .toBe("$!.unsettled { _ = k }");
    });

    it("leaves a name with no value unset, asked or not", () => {
      expect(answer(".a <?:>; {a = a} ?:; a")).toBe("$!.name-unset .a");
      expect(answer(".a <?:>; {a = a} ()")).toMatch(/\$!\.name-unset/);
    });

    it("is not asked inside another", () => {
      asked(".a <?:>;", [["{a = a} ?:", OPEN]]);
    });
  });

  describe("one Contrast", () => {
    it("is settled by its two Invariants", () => {
      asked(".a <?:>; .b <?:>;", [
        ["a = a", "<>"],
        ["a = -a", "()"],
        ["a = -(-a)", "<>"],
        ["a = -(-(-a))", "()"],
        ["a = b", OPEN],
        ["(-a = -b) = (a = b)", "<>"],
        ["(a = -b) = (b = -a)", "<>"],
        ["(b = a) = (b = -a)", OPEN],
        ["(-a - -b) = (a - b)", OPEN],
      ]);
    });

    it("is settled by the laws of its own type, and no others", () => {
      asked(".Q <.?+ {_ = -(-(-(-_)))};>; .a Q;", [
        ["a = -(-(-(-a)))", "<>"],
        ["a = -(-a)", OPEN],
        ["(a = -a) = (a = -(-a))", OPEN],
      ]);
    });

    it("may never be a value its type refuses", () => {
      asked(".N <.?- 7;>; .n N;", [["n = 7", "()"], ["n = 8", OPEN]]);
    });

    it("is settled by a type stated as a law", () => {
      const two = ".Two <0b0, 0b1>;";
      asked(`${two} .K <.?+ [Two];>; .k K;`, [["k ~ Two", "<>"]]);
      asked(`${two} .K <.?- [Two];>; .k K;`, [["k ~ Two", "()"]]);
      asked(".K <.?+ 7;>; .k K;", [["k = 7", OPEN]]);
    });

    it("may be given to a closure that asks for its type", () => {
      const given = `${SIDE} .f (.x Side)^{-x}; .g (.x <?:>)^{-x};`;
      asked(`${given} .a Side; .b <?:>;`, [
        ["(f a) = -a", "<>"],
        ["(f (-a)) = a", "<>"],
        ["(f b) = -b", OPEN],
        ["(f [b]) = -b", OPEN],
      ]);
      asked(".Not7 <.?- 7;>; .Is <.?- 7;>; .f (.x Is)^{x}; .a Not7;", [
        ["(f a) = a", OPEN],
      ]);
    });

    it("may be chosen between, and each way is taken", () => {
      asked(".a <?:>; .b <?:>;", [
        // The first way may be nil, and then the second is run.
        ["((a = b) ? {-a} : {-b}) = -b", OPEN],
        ["((a = b) ? 1 : 1) = 1", "<>"],
        ["(((a = b) ? {[a]} : {[b]}) .0) = b", "<>"],
        ["((a = b) ? {1}) = 1", OPEN],
        ["((a = b) : {<>})", "<>"],
        ["[(a = b), 1] = [(b = a), 2]", "()"],
        ["[a, 1] = [a]", "()"],
        ["[a, b] = [a, b]", "<>"],
      ]);
    });
  });

  describe("two sides", () => {
    it("differ by a bit, which is what one law says", () => {
      asked(`${SIDE} .a Side; .b Side;`, [
        ["(a - a) = 0b0", "<>"],
        ["(a - -a) = 0b1", "<>"],
        ["(a - -a) = 0b0", "()"],
        ["(-a - -b) = (a - b)", "<>"],
        ["(a - b) = (b - a)", "<>"],
        ["(-a - b) = (a - -b)", "<>"],
        ["(a - b) = 0b0", OPEN],
        // 0b1 and <> differ, and are not opposites.
        ["(-a - b) = (a - b)", OPEN],
      ]);
    });

    it("admits what keeps the law with itself", () => {
      expect(
        answer(
          `${SIDE} [0b0, 0b1, <>, (), 0b01, 0x0, 1, -1, 0, “a”] & {_ ~ Side}`,
        ),
      ).toBe("[<>, <>, <>, <>, (), (), (), (), (), ()]");
    });

    it("holds of numbers only as a contrast", () => {
      asked(`${ANY} .a Any; .b Any;`, [
        ["((-a - -b) ?:) = ((a - b) ?:)", "<>"],
        ["(a - b) ?:", OPEN],
        ["(a - a) ?:", "()"],
        ["(-a - -b) = (a - b)", OPEN],
      ]);
    });
  });

  describe("a list with no value", () => {
    const given = `${ROOM} .p Room; .q Room;
.xorridor (.p, .q)^{((p |&| q) & (.a, .b)^{a - b}) | \\0\\};
.opposite {_ & {-_}};`;

    it("is settled for any one of its elements", () => {
      asked(given, [
        ["(p & {-(-_)}) = (p & {_})", "<>"],
        ["(p & {_ - -_}) = (p & {0b1})", "<>"],
        ["(xorridor [opposite p, opposite q]) = (xorridor [p, q])", "<>"],
        ["(xorridor [p, q]) = (xorridor [q, p])", "<>"],
      ]);
    });

    it("may be empty, so what differs in each element is not never so", () => {
      asked(given, [
        ["(p & {-_}) = (p & {_})", OPEN],
        ["(p & {1}) = (p & {2})", OPEN],
        ["(xorridor [opposite p, q]) = (xorridor [p, q])", OPEN],
        ["(xorridor [p, p]) = (xorridor [q, q])", OPEN],
        ["(p = q) = ((p & {-_}) = (q & {-_}))", OPEN],
        ["((p & {-_}) = q) = (q = (p & {-(-(-_))}))", "<>"],
      ]);
    });

    it("is paired with every element of another", () => {
      const strips = `${STRIP} .xs Strip; .ys Strip;`;
      asked(strips, [
        [
          "((xs &|& ys) & (.x, .y)^{x +^ y}) = ((xs &|& ys) & (.x, .y)^{y +^ x})",
          "<>",
        ],
        ["((xs &|& xs) & (.x, .y)^{x +^ y}) = ((xs &|& xs) & {0b0})", OPEN],
        ["((xs |&| xs) & (.x, .y)^{x +^ y}) = ((xs |&| xs) & {0b0})", "<>"],
        [
          "(xs & {.x _; ys & {x +^ _}}) = (xs & {.x _; ys & {_ +^ x}})",
          "<>",
        ],
      ]);
    });

    it("may choose by an element", () => {
      asked(given, [
        ["(p & {((_ ?:) ? {[-_]} : {[-_]}) .0}) = (p & {-_})", "<>"],
        ["(p & {((_ ?:) ? {[-_]} : {[_]}) .0}) = (p & {-_})", OPEN],
      ]);
    });
  });

  describe("what has no rule", () => {
    it("is not settled, whatever is asked of the name", () => {
      asked(`${SIDE} .a Side; .k <?:>;`, [
        ["a + 1 = a", OPEN],
        ["a .# = 1", OPEN],
        ["(a $! 5) = a", OPEN],
        ["[1] a = [1, a]", OPEN],
        ["“” a = “a”", OPEN],
        ["(a | 0) = a", OPEN],
        ["(a == a)", OPEN],
        ["(a ? 1 : 2) = 1", OPEN],
        ["a.nosuch = 1", OPEN],
        ["(a ~ <{_ = 1}>) = <>", OPEN],
        ["([a] & {_ ~ Side}) = [<>]", "<>"],
        ["(a & {_}) = [a]", OPEN],
        ["(a & 5) = 5", OPEN],
        ["(a |&| [1]) = 5", OPEN],
        ["(a |&| 5) = 5", OPEN],
        ["([a] | 0) = 0", OPEN],
        ["([a] | \\0\\) = a", OPEN],
        ["(a .< 3) = <>", OPEN],
        ["(a 5) = 1", OPEN],
        ["(5 a) = 1", OPEN],
        ["({_} a) = a", "<>"],
        ["(a ()) = a", "<>"],
        ["([.k 1; a]) = a", OPEN],
        ["(a = {1}) = (a = {1})", OPEN],
        ["(a ~ [0b0, a])", OPEN],
        ["(a ~ <>) = <>", "<>"],
        ["(a : 5) = a", OPEN],
        ["([a, 1] ~ Side)", OPEN],
        ["{.x a; x} ()", OPEN],
      ]);
    });

    it("is not settled by a law that cannot be read", () => {
      asked(".Sized <.?+ [{_ .# = 1}, {_ = -(-_)}];>; .a Sized; .b <?:>;", [
        ["a = -(-a)", "<>"],
        ["(b ~ Sized) = (b ~ Sized)", OPEN],
        ["(-a) ~ Sized", OPEN],
      ]);
    });

    it("is not settled by what may not be run, or not once, and writes", () => {
      asked(`${ROOM} .p Room; .s Side; .t Side;`, [
        [".k 0b0; (s = t) ? {@k 0b1}; k = 0b1", OPEN],
        [".k 0b0; (s = t) ? {@k 0b1} : {@k 0b0}; k = 0b0", OPEN],
        [".k 0b0; ((s = t) ? {[1]} : {[2]}) & {@k 0b1}; k = 0b1", OPEN],
        [".k 0b0; p & {@k 0b1}; k = 0b1", OPEN],
        // What it makes itself, it may write.
        ["((s = t) ? {.k 0b0; @k 0b1; k} : {0b1}) = 0b1", "<>"],
        ["(p & {.k 0b0; @k 0b1; k}) = (p & {0b1})", "<>"],
      ]);
    });

    it("is not settled for lists that are paced differently", () => {
      asked(`${ROOM} .p Room; .q Room;`, [
        ["(((p &|& q) |&| p) & {1}) = (((p &|& q) |&| p) & {1})", OPEN],
        ["((p |&| [1]) & {1}) = 5", OPEN],
        ["(p & {[_, {1}]}) = (p & {[_, {1}]})", OPEN],
      ]);
    });
  });
});

describe("evaluate: Invariants that name their type (spec a31/08)", () => {
  it("do not ask again what is being asked", () => {
    expect(answer(".Loop <.?+ {-_ ~ Loop}; 0b0, 0b1>; [0b0, 7] & {_ ~ Loop}"))
      .toBe("[<>, ()]");
    expect(answer(".Half <.?+ {-_ ~ Half}; 0b0>; 0b0 ~ Half")).toBe("()");
  });

  it("with several names are asked of one value for each", () => {
    expect(
      answer(".T <.?+ (.a, .b)^{(a + b) = 4};>; [2, 3] & {_ ~ T}"),
    ).toBe("[<>, ()]");
  });
});

describe("evaluate: a claim never says what a call denies", () => {
  /** Values for a name, and lists for a name. */
  const VALUES =
    "0b0 0b1 <> () 1 -1 0 2 1.0 0b01 0x0 0b0000 -1.5 [1] [] [0b1] “a”".split(
      " ",
    );
  const LISTS =
    "[] [0b0] [0b1] [<>] [()] [0b0,0b1] [0b1,0b1] [<>,()] 0b01 0x0 [1] [-1,1] 5"
      .split(" ");
  const TYPES = `${STRIP} ${ROOM} ${ANY}
.Two <0b0, 0b1>; .Four <.?+ {_ = -(-(-(-_)))};>; .Not <.?- [1, 0b0];>;
.Mixed <.?+ {(_ & {_ ~ <?:>}) = (_ & {<>})};>;`;
  const NAMES = ["Side", "Any", "Bit", "Two", "Four", "Not"];
  const LIST_NAMES = ["Room", "Strip", "Mixed"];

  /** mulberry32, so a failure can be run again. */
  let seed = 31;
  const random = (): number => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const pick = <T>(from: readonly T[]): T =>
    from[Math.floor(random() * from.length)];

  const value = (depth: number, names: string[]): string => {
    if (depth === 0) {
      return random() < 0.8
        ? pick(names)
        : pick(["0b0", "0b1", "<>", "()", "1"]);
    }
    const next = (): string => value(depth - 1, names);
    return pick([
      () => `(-${next()})`,
      () => `(${next()} - ${next()})`,
      () => `(${next()} +^ ${next()})`,
      () => `(${next()} ${pick(["+&", "+|"])} ${next()})`,
      () => `([${next()}, ${next()}] .1)`,
      () => `(${test(depth - 1, names)} ? {${next()}} : {${next()}})`,
      () => test(depth - 1, names),
    ])();
  };
  const test = (depth: number, names: string[]): string => {
    if (depth === 0) return `(${pick(names)} ?:)`;
    const next = (): string => value(depth - 1, names);
    return pick([
      () => `(${next()} = ${next()})`,
      () => `(${test(depth - 1, names)} = ${test(depth - 1, names)})`,
      () => `(${next()} ~ ${pick(["Two", "Side", "Bit"])})`,
      () => `(-${test(depth - 1, names)})`,
    ])();
  };
  const list = (depth: number, names: string[]): string => {
    if (depth === 0) return pick(names);
    const next = (): string => list(depth - 1, names);
    return pick([
      () => `(${next()} & {${value(1, ["_"])}})`,
      () => `((${next()} |&| ${next()}) & (.x, .y)^{${value(1, ["x", "y"])}})`,
      () => `((${next()} &|& ${next()}) & (.x, .y)^{${value(1, ["x", "y"])}})`,
      () => `(${next()} & {.o _; ${next()} & {${value(1, ["o", "_"])}}})`,
      () => `(${next()} | \\0\\)`,
    ])();
  };
  /** A claim near enough to `made` that some are always so. */
  const near = (made: string): string => {
    const [from, to] = pick<[RegExp, string]>([
      [/\((\S+) - (\S+)\)/, "($2 - $1)"],
      [/\((\S+) \+\^ (\S+)\)/, "($2 +^ $1)"],
      [/\((\S+) - (\S+)\)/, "((-$1) - (-$2))"],
      [/\ba\b/, "(-(-a))"],
      [/\{_\}/, "{-(-_)}"],
      [/\bp\b/, "q"],
    ]);
    return made.replace(from, to);
  };

  /** The members of a type, among those listed. */
  const members = (type: string, among: string[]): string[] =>
    among.filter((each) => answer(`${TYPES} (${each}) ~ ${type}`) === "<>");

  /** Whether an answer is `<>` as a contrast, or undefined for an error. */
  const verdict = (said: Frame): boolean | undefined => {
    // A statement that answers nil answers no frame, so nil is read as text.
    if (said.is.error || said.toString() === "()") {
      return said.is.error ? undefined : false;
    }
    const contrast = said.asContrast();
    return contrast.is.error ? undefined : contrast.toString() !== "()";
  };

  /** Asks `count` claims, and calls each that is settled on every member. */
  const sweep = (
    count: number,
    types: string[],
    among: string[],
    names: string[],
    make: () => string,
  ): { settled: number; wrong: string[] } => {
    const known = new Map(types.map((type) => [type, members(type, among)]));
    const wrong: string[] = [];
    let settled = 0;
    for (let at = 0; at < count; at++) {
      const [one, other] = [pick(types), pick(types)];
      const claim = make();
      const [a, b] = names;
      const said = verdict(answerOfLast(
        `${TYPES} ((.${a} ${one}, .${b} ${other})^{${claim}}) ?:`,
      ));
      if (said === undefined) continue;
      settled++;
      const pairs = known.get(one)!.flatMap((x) =>
        known.get(other)!.map((y) => `[${x}, ${y}]`)
      );
      const calls = answerOfLast(
        `${TYPES} .f (.${a}, .${b})^{${claim}}; [${
          pairs.map((pair) => `f ${pair}`).join(", ")
        }]`,
      ).elements();
      calls.forEach((call, index) => {
        const found = verdict(call);
        if (found !== undefined && found !== said) {
          wrong.push(`${one} ${other} {${claim}} ${said} ${pairs[index]}`);
        }
      });
    }
    return { settled, wrong };
  };

  it("of any two values of its types", () => {
    const { settled, wrong } = sweep(250, NAMES, VALUES, ["a", "b"], () => {
      const made = value(2, ["a", "b"]);
      return random() < 0.7 ? `${made} = ${near(made)}` : test(3, ["a", "b"]);
    });
    expect(wrong).toEqual([]);
    expect(settled).toBeGreaterThan(60);
  });

  it("of any two lists of its types", () => {
    const { settled, wrong } = sweep(
      200,
      LIST_NAMES,
      LISTS,
      ["p", "q"],
      () => {
        const made = list(2, ["p", "q"]);
        return `${made} = ${near(made)}`;
      },
    );
    expect(wrong).toEqual([]);
    expect(settled).toBeGreaterThan(40);
  });
});
