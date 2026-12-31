/**
 * Random claims: each one that `?~` settles is called on every listed value of
 * its types, and none may be contradicted.
 *
 * `deno task test:sweep` runs these, and `test:lib` leaves them out. They are
 * seeded, so a run asks what the last one asked: run them when a rule of claims
 * changes. CI runs them before it publishes a release.
 *
 * @module
 */
import { expect } from "@std/expect";
import { describe, it } from "@std/testing/bdd";
import type { Frame } from "../frames.ts";
import {
  answerOfLast,
  BIT,
  FLIP,
  OPEN,
  ROOM,
  SIDE,
  SOME,
  STRIP,
} from "../test-helpers.test.ts";

const answer = (source: string): string => answerOfLast(source).toString();

describe("evaluate: a claim never says what a call denies", () => {
  /** Values for a name, and lists for a name. */
  const VALUES =
    "0b0 0b1 <> () 1 -1 0 2 1.0 0b01 0x0 0b0000 -1.5 [1] [] [0b1] “a”".split(
      " ",
    );
  const LISTS =
    "[] [0b0] [0b1] [<>] [()] [0b0,0b1] [0b1,0b1] [<>,()] 0b01 0x0 [1] [-1,1] 5"
      .split(" ");
  const TYPES = `${FLIP} ${STRIP} ${ROOM}
.Two <0b0, 0b1>; .Four <.?+ {_ = (((_.!).!).!).!};>; .Not <.?- [1, 0b0];>;
.Mixed <.?+ {(_ & {_ ~ Flip}) = (_ & {<>})};>;
.Sized <.?+ [{_ .# = 1}, {_ = (_.!).!}];>;`;
  const NAMES = ["Side", "Flip", "Bit", "Two", "Four", "Not"];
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
      () => `(${next()}.!)`,
      () => `(${next()} - ${next()})`,
      () => `(${next()} +^ ${next()})`,
      () => `(${next()} ${pick(["+&", "+|"])} ${next()})`,
      () => `([${next()}, ${next()}] .1)`,
      () => `(${test(depth - 1, names)} ? {${next()}} : {${next()}})`,
      () => test(depth - 1, names),
    ])();
  };
  const test = (depth: number, names: string[]): string => {
    if (depth === 0) return `(${pick(names)} = ${pick(["0b1", "<>"])})`;
    const next = (): string => value(depth - 1, names);
    return pick([
      () => `(${next()} = ${next()})`,
      () => `(${test(depth - 1, names)} = ${test(depth - 1, names)})`,
      () => `(${next()} ~ ${pick(["Two", "Side", "Bit"])})`,
      () => `(${test(depth - 1, names)}.!)`,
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
      [/\((\S+) - (\S+)\)/, "(($1.!) - ($2.!))"],
      [/\((\S+) \+\^ (\S+)\)/, "(($1.!) +^ ($2.!))"],
      [/\ba\b/, "((a.!).!)"],
      [/\{_\}/, "{(_.!).!}"],
      [/\bp\b/, "q"],
    ]);
    return made.replace(from, to);
  };

  /** The members of a type, among those listed. */
  const members = (
    type: string,
    among: string[],
    given = TYPES,
  ): string[] =>
    among.filter((each) => answer(`${given} (${each}) ~ ${type}`) === "<>");

  /** Whether an answer is yes, or undefined for an error. */
  const verdict = (said: Frame): boolean | undefined => {
    // A statement that answers nil answers no frame, so nil is read as text.
    // `[]` is a no too, as `?` reads it (spec a35/04).
    if (said.is.error || said.toString() === "()" || said.denies()) {
      return said.is.error ? undefined : false;
    }
    return true;
  };

  /** What a claim is that answers neither yes nor no. */
  const NEITHER = "$!.type-error <<>, ()>";

  /** The types all of whose values are among those listed. */
  const FINITE = ["Two", "<^Obj>"];

  /** Asks `count` claims, and calls each that is settled on every member. */
  const sweep = (
    count: number,
    types: string[],
    among: string[],
    names: string[],
    make: () => string,
    given = TYPES,
  ): {
    settled: number;
    examples: number;
    failures: number;
    wrong: string[];
  } => {
    const known = new Map(
      types.map((type) => [type, members(type, among, given)]),
    );
    const wrong: string[] = [];
    let settled = 0;
    let examples = 0;
    let failures = 0;
    for (let at = 0; at < count; at++) {
      const [one, other] = [pick(types), pick(types)];
      const claim = make();
      const [a, b] = names;
      const answered = answerOfLast(
        `${given} {${claim}} ?~ (.${a} ${one}, .${b} ${other})`,
      );
      const said = verdict(answered);
      // Both examples are called again, as they were printed.
      const shown = answered.toString().match(
        / <> \((\..*)\) \(\) \((\..*)\)$/,
      );
      if (shown && answered.toString().startsWith(SOME)) {
        examples++;
        shown.slice(1).forEach((example, at) => {
          const members = example.replace(`, .${b} `, `; .${b} `);
          const call = answerOfLast(
            `${given} .f (.${a}, .${b})^{${claim}}; f [${members};]`,
          );
          if (verdict(call) !== (at === 0)) {
            wrong.push(`${one} ${other} {${claim}} ${at === 0} ${example}`);
          }
        });
      }
      const open = answered.toString().startsWith(OPEN) &&
        [one, other].every((type) => FINITE.includes(type));
      // The claim's own error, which no call may contradict with an answer.
      const failed = said === undefined &&
        ![OPEN, SOME, NEITHER].some((each) =>
          answered.toString().startsWith(each)
        );
      if (said === undefined && !open && !failed) continue;
      if (said !== undefined) settled++;
      if (failed) failures++;
      const pairs = known.get(one)!.flatMap((x) =>
        known.get(other)!.map((y) => `[${x}, ${y}]`)
      );
      const calls = answerOfLast(
        `${given} .f (.${a}, .${b})^{${claim}}; [${
          pairs.map((pair) => `f ${pair}`).join(", ")
        }]`,
      ).elements();
      // What is so of some of a few values, and not of others, is not open.
      const verdicts = new Set(calls.map(verdict));
      if (open && verdicts.has(true) && verdicts.has(false)) {
        wrong.push(`${one} ${other} {${claim}} is sometimes so`);
      }
      calls.forEach((call, index) => {
        const found = verdict(call);
        if (failed && found !== undefined) {
          wrong.push(`${one} ${other} {${claim}} ${answered} ${pairs[index]}`);
        }
        if (said !== undefined && found !== undefined && found !== said) {
          wrong.push(`${one} ${other} {${claim}} ${said} ${pairs[index]}`);
        }
      });
    }
    return { settled, examples, failures, wrong };
  };

  it("of any two values of its types", () => {
    const { settled, examples, wrong } = sweep(
      250,
      NAMES,
      VALUES,
      ["a", "b"],
      () => {
        const made = value(2, ["a", "b"]);
        return random() < 0.7 ? `${made} = ${near(made)}` : test(3, ["a", "b"]);
      },
    );
    expect(wrong).toEqual([]);
    expect(settled).toBeGreaterThan(60);
    expect(examples).toBeGreaterThan(20);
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

  // Spec a35/02: a name of a type of Bits is a row with no length. Rows of two
  // grains are tried, of lengths up to four pieces, with both empty rows.
  it("of any two rows of Bits of its types", () => {
    // A stream of its own, so the sweeps after it ask what they asked.
    const resumed = seed;
    seed = 35;
    const ROWS =
      "0b 0b0 0b1 0b01 0b10 0b11 0b011 0b100 0b0110 0c 0c0 0c3 0c12 0c21 0c302"
        .split(" ");
    const GIVEN = `.B (0b0.<>); .C (0c0.<>); .Two <0b0, 0b1>;
.Four <0c0, 0c1, 0c2, 0c3>; ${SIDE} ${BIT}`;
    const piece = (names: string[]): string =>
      pick([
        () => pick(names),
        () => `(${pick(names)}.!)`,
        () => `((${pick(names)}.!).!)`,
        () => `(${pick(names)} ${pick(["+^", "+&", "+|"])} ${pick(names)})`,
        () => `(${pick(names)} +^ ${pick(["0b1", "0b0", "0c2"])})`,
        () => `(${pick(names)} ~ ${pick(["Two", "Four", "<B>", "<C>"])})`,
        () => `(${pick(names)} = ${pick(["0b1", "0c2", ...names])})`,
        () => pick(["0b1", "0c1", "<>"]),
      ])();
    const pieces = (depth: number): string => {
      const next = (): string => row(depth - 1);
      return pick([
        () => `(${next()} & {${piece(["_"])}})`,
        () => `((${next()} |&| ${next()}) & (.x, .y)^{${piece(["x", "y"])}})`,
        () => `((${next()} &|& ${next()}) & (.x, .y)^{${piece(["x", "y"])}})`,
        () => `(${next()} & {.o _; ${next()} & {${piece(["o", "_"])}}})`,
        () => `(${next()} |& {${piece(["_"])}})`,
      ])();
    };
    const row = (depth: number): string => {
      if (depth === 0) {
        return random() < 0.85 ? pick(["p", "q"]) : pick(["0b", "0b01", "0c2"]);
      }
      const next = (): string => row(depth - 1);
      return pick([
        () => `(${next()}.!)`,
        () => `(${next()} ${pick(["+^", "+&", "+|"])} ${next()})`,
        () => `(${next()} +^ ${pick(["0b1", "0b0", "0c1"])})`,
        () => `(${pick(["0b1", "0b0"])} +& ${next()})`,
        () => `(${pieces(depth)} | ${pick(["0b", "0b", "0c", "0b1"])})`,
        () => `(${next()} | ${pick(["0b", "0c"])})`,
        () => `(${next()} + ${next()})`,
      ])();
    };
    /** A claim near enough to `made` that some are always so. */
    const beside = (made: string): string => {
      const [from, to] = pick<[RegExp, string]>([
        [/\((\S+) (\+[\^&|]) (\S+)\)/, "($3 $2 $1)"],
        [/\((\S+) \+\^ (\S+)\)/, "(($1.!) +^ ($2.!))"],
        [/\bp\b/, "((p.!).!)"],
        [/\bp\b/, "((p & {_}) | 0b)"],
        [/\bp\b/, "(p.!)"],
        [/\{_\}/, "{(_.!).!}"],
        [/\bp\b/, "q"],
        [/\.!\)/, ")"],
        // What an operator on two rows is not: their zip, when one is one bit.
        [
          /\((\S+) (\+[\^&|]) (\S+)\)/,
          "((($1 |&| $3) & (.x, .y)^{x $2 y}) | 0b)",
        ],
        // A row is not the list of its pieces.
        [/\bp\b/, "(p & {_})"],
        [/ \| 0[bc]\)$/, ")"],
      ]);
      return made.replace(from, to);
    };
    const { settled, examples, wrong } = sweep(
      450,
      ["<B>", "<C>"],
      ROWS,
      ["p", "q"],
      () => {
        const made = pick([() => row(pick([1, 2])), () => pieces(1)])();
        const [one, other] = [row(pick([0, 1])), row(pick([0, 1]))];
        const op = pick(["+^", "+&", "+|"]);
        return pick([
          // An operator on two rows beside the zip of them, which it is not
          // when one row is one bit, or when the two are of two grains.
          () =>
            `(${one} ${op} ${other}) = (((${one} |&| ${other}) & (.x, .y)^{x ${op} y}) | ${
              pick(["0b", "0c"])
            })`,
          // The error of two widths, kept: by a list, by `&`, or by `$!`.
          () => {
            const [same, turned] = [`(p ${op} q)`, `(q ${op} p)`];
            const keep = pick([
              (each: string) => `[${each}]`,
              (each: string) => `([0b1] + [${each}])`,
              (each: string) => `(${one} & {${each}})`,
              (each: string) => `(${one} & {${each} & {_}})`,
              (each: string) => `(${one} & {${each} = p})`,
              (each: string) => `(${each} $! {0b1})`,
              (each: string) => `(${each}.!)`,
            ]);
            return `${keep(same)} = ${keep(turned)}`;
          },
          // A row beside the list of its pieces, which it is not.
          () => `${one} = (${one} & {_})`,
          () => `(${one} & {_}) = (${other} & {_})`,
          () => `${made} = ${beside(made)}`,
          () => `${made} = ${beside(made)}`,
          () => `${made} = ${pick([row(1), pieces(1), "0b", "[]", "()"])}`,
          () =>
            `${made} ~ ${
              pick(["<B>", "<C>", "<[Two]>", "<[Four]>", "Two", "Four"])
            }`,
          () => `(${made} .#) = (${beside(made)} .#)`,
          () => `(${made} ? {0b1} : {0b0}) = 0b1`,
          () => `[${made}, p] = [${beside(made)}, q]`,
        ])();
      },
      GIVEN,
    );
    seed = resumed;
    expect(wrong).toEqual([]);
    expect(settled).toBeGreaterThan(100);
    expect(examples).toBeGreaterThan(60);
  });

  // Spec a35/11: rows and lists joined, at either end and inside a step.
  it("of rows and lists that are joined", () => {
    // A stream of its own, so the sweeps after it ask what they asked.
    const resumed = seed;
    seed = 11;
    const GIVEN =
      ".B (0b0.<>); .C (0c0.<>); .Two <0b0, 0b1>; .Loose <0b1, ()>; .Sum {[.n 0b0; .apply_ {.b _; @n (n +^ b);}]};";
    const ROWS = "0b 0b0 0b1 0b01 0b10 0b011 0c 0c1 0c20 0c012".split(" ");
    // A name of a list type is not Bits (spec a31/18), so none is tried there.
    const LISTS = "[] [0b0] [0b1] [0b0,0b1] [0b1,0b1,0b0] [()] [0b1,()]".split(
      " ",
    );
    const name = (): string => pick(["p", "p", "q"]);
    const some = (depth: number): string => {
      if (depth === 0) {
        return random() < 0.8 ? name() : pick(["0b01", "0b", "0c1"]);
      }
      const next = (): string => some(depth - 1);
      return pick([
        () => `(${next()} + ${next()})`,
        () => `(${next()} + ${next()})`,
        () => `(${next()} + ${next()})`,
        () =>
          `(${next()} + ${pick(["0b1", "0b10", "[0b1]", "[]", "[0b0,0b1]"])})`,
        () => `(${pick(["0b1", "0b10", "[0b1]", "[]"])} + ${next()})`,
        () => `(${next()}.!)`,
        () => `(${next()} & {${pick(["_", "_.!", "[_]"])}})`,
        () => `(${next()} ${pick(["+^", "+&"])} ${next()})`,
        () => `(${next()} | ${pick(["0b", "0b", "0c"])})`,
        () => `((${next()} |&| ${next()}) & (.x, .y)^{x +^ y})`,
        () => `((${next()} &|& ${next()}) & (.x, .y)^{x +& y.!} | 0b)`,
        () => `(${next()} & {_ +^ ${next()}} | ${pick(["0b", "0c"])})`,
        () => `(${next()} & {.x _; ${name()} & {_ +& x} | 0b} | 0b)`,
      ])();
    };
    /** The same said another way, or something near to it. */
    const again = (made: string): string => {
      const [from, to] = pick<[RegExp, string]>([
        [/\((\S+) \+ (\S+)\)/, "($2 + $1)"],
        [/\((\S+) \+ (\S+)\)/, "(($1.! + $2.!).!)"],
        [/\((\S+) \+ (\S+)\)/, "((($1 & {_}) + ($2 & {_})) | 0b)"],
        [/\bp\b/, "((p.!).!)"],
        [/\bp\b/, "(p + 0b)"],
        [/\bp\b/, "(p + [])"],
        [/\bp\b/, "q"],
      ]);
      return made.replace(from, to);
    };
    const claim = (): string => {
      const [a, b, c] = [some(0), some(0), some(0)];
      const times = (x: string, y: string): string =>
        `((${x} &|& ${y}) & (.x, .y)^{x +^ y} | 0b)`;
      return pick([
        () => {
          const made = some(pick([1, 2]));
          return `${made} = ${again(made)}`;
        },
        () => {
          const made = some(pick([1, 2]));
          return `${made} = ${again(made)}`;
        },
        () => `(${a} + ${b}) = (${pick([a, b])} + ${pick([a, b, c])})`,
        () => `((${a} + ${b}) = (${a} + ${c})) = (${b} = ${c})`,
        () => `((${a} + ${b}) = ${pick(["0b", "[]", "[0b1]"])}) = (${a} = 0b)`,
        () =>
          `${times(`(${a} + ${b})`, c)} = (${times(a, c)} + ${times(b, c)})`,
        () =>
          `${times(c, `(${a} + ${b})`)} = (${times(c, a)} + ${times(c, b)})`,
        () =>
          `(${a} & {_ +^ ${b}} | 0b) = ${
            times(...pick([[a, b], [b, a]]) as [string, string])
          }`,
        () =>
          `((${a} + ${b}) |&| (${c} + ${b})) = ((${a} |&| ${c}) + (${b} |&| ${b}))`,
        () =>
          `((${a} + ${b}) +^ (${b} + ${a})) = ((${a} +^ ${b}) + (${b} +^ ${a}))`,
        () => `(${some(1)} + ${some(1)}) ~ ${pick(["<B>", "<C>", "<[Two]>"])}`,
        () => `(${some(1)} ? {0b1} : {0b0}) = 0b1`,
        // Joined as rows and joined as lists, in either order.
        () =>
          `((${a} + ${b}) & {_}) = ((${pick([a, b])} & {_}) + (${
            pick([a, b])
          } & {_}))`,
        () => `(${a} + ${b}) = ${pick([a, b])}`,
        () =>
          `(${pick(["0b10", "[0b1,0b0]"])} + ${a}) = (${
            pick(["0b1", "[0b1]"])
          } + ${b})`,
        // Each piece with every piece of the same row, and not with itself.
        () =>
          `(${a} & {.x _; ${b} & {_ +^ x} | 0b} | 0b) = ((${a} &|& ${b}) & {0b0} | 0b)`,
        // A pairing that ends where the shorter does.
        () =>
          `(((${a} + ${b}) |&| ${c}) & {_ .0}) = ((${
            pick([a, b])
          } + ${b}) & {_})`,
        () => `((${a} |&| (${b} + ${c})) & {_ .1}) = (${b} & {_})`,
        () => `(${some(1)} | (Sum ())).n = (${some(1)} | (Sum ())).n`,
      ])();
    };
    const names = ["p", "q"];
    const rows = sweep(600, ["<B>", "<B>", "<C>"], ROWS, names, claim, GIVEN);
    const lists = sweep(
      350,
      ["<[Two]>", "<[Two]>", "<[Loose]>"],
      LISTS,
      names,
      claim,
      GIVEN,
    );
    seed = resumed;
    expect([...rows.wrong, ...lists.wrong]).toEqual([]);
    expect(rows.settled).toBeGreaterThan(120);
    expect(rows.examples).toBeGreaterThan(80);
    expect(lists.settled).toBeGreaterThan(40);
  });

  // Spec a35/11c: how many there are, and how often each occurs.
  it("of counts of rows and lists", () => {
    // A stream of its own, so the sweeps after it ask what they asked.
    const resumed = seed;
    seed = 35;
    const GIVEN = `.B (0b0.<>); .C (0c0.<>); .Two <0b0, 0b1>; .Loose <0b1, ()>;
.Law <.?+ [{_ = (_.!).!}];>; .tally (.xs, .x)^{(xs |& {_ = x}).#};`;
    const ROWS = "0b 0b0 0b1 0b01 0b10 0b011 0c 0c1 0c20 0c012".split(" ");
    const LISTS = "[] [0b0] [0b1] [0b0,0b1] [0b1,0b1,0b0] [()] [0b1,()]".split(
      " ",
    );
    const name = (): string => pick(["p", "p", "q"]);
    const some = (depth: number): string => {
      if (depth === 0) return random() < 0.85 ? name() : pick(["0b01", "0c1"]);
      const next = (): string => some(depth - 1);
      return pick([
        () => `(${next()} + ${next()})`,
        () => `(${next()} + ${pick(["0b1", "[0b1]", "[0b0,0b1]"])})`,
        () => `(${next()}.!)`,
        () => `(${next()} & {${pick(["_", "_.!", "0b0"])}})`,
        () => `((${next()} |&| ${next()}) & (.x, .y)^{x +^ y})`,
        () => `((${next()} &|& ${next()}) & (.x, .y)^{x +^ y})`,
        () => `((${next()} &|& ${next()}) & (.x, .y)^{x +& y} | 0b)`,
        () => `(${next()} ${pick(["+^", "+&"])} ${next()})`,
        () => `(${next()} & {.x _; ${name()} & {_ +^ x} | 0b} | 0b)`,
        () => `((${name()} = ${name()}) ? {${next()}} : {${next()}})`,
      ])();
    };
    const TESTS = "_=0b0 _=0b1 _=0b1 _=_.! _=0c2 _~<0b0,0b1> _~<0c0,0c1> _ ()"
      .split(" ");
    const count = (list: string): string =>
      random() < 0.3
        ? `(${list}.#)`
        : `((${list} |& {${pick(TESTS).replace("=", " = ")}}).#)`;
    const claim = (): string => {
      const [a, b, c] = [some(0), some(pick([0, 1])), some(0)];
      const one = pick(["0b0", "0b1", "0b1", "0c2"]);
      const of = (list: string): string => `(tally [${list}, ${one}])`;
      const cross = (x: string, y: string): string =>
        `((${x} &|& ${y}) & (.x, .y)^{x +^ y} | 0b)`;
      return pick([
        () => `${of(`(${a} + ${b})`)} = (${of(a)} + ${of(pick([b, b, c]))})`,
        () => `((${a} + ${b}).#) = ((${pick([a, c])}.#) + (${b}.#))`,
        () =>
          `((${a} &|& ${b}).#) = ((${b}.#) ${pick(["*", "*", "+"])} (${a}.#))`,
        () => `((${a} ${pick(["|&|", "&|&"])} ${b}).#) = (${a}.#)`,
        () => `${of(cross(a, b))} = ${of(cross(b, a))}`,
        () =>
          `${of(cross(c, `(${a} + ${b})`))} = (${of(cross(c, a))} + ${
            of(cross(c, pick([a, b, b])))
          })`,
        () =>
          `${of(cross(a, b))} = ((${of(a)} * (tally [${b}, 0b0])) + ((tally [${
            pick([a, b])
          }, 0b0]) * ${of(b)}))`,
        () =>
          `(${a}.#) = ((tally [${a}, 0b0]) + (tally [${
            pick([a, a, c])
          }, 0b1]))`,
        () => `${count(some(1))} = ${count(some(1))}`,
        () => `(${count(a)} = ${count(b)}) = (${count(b)} = ${count(a)})`,
        () =>
          `(${count(some(1))} + ${pick(["1", "2"])}) = ${
            pick(["0", "1", "2", count(a)])
          }`,
        () =>
          `(${count(a)} + ${count(a)}) = ${
            pick(["1", "2", "3", `(2 * ${count(a)})`])
          }`,
        () => `(${count(a)} - ${count(b)}) = (${count(a)} - ${count(b)})`,
        () => `(${count(some(2))} : {1}) = ${count(a)}`,
        () => `(${some(2)} & {_}).# = (${some(1)}.#)`,
        // Asked of each element, of which none need be there.
        () =>
          `(${a} & {.x _; tally [${b}, x]}) = (${a} & {.x _; tally [${
            pick([b, c])
          }, x]})`,
      ])();
    };
    const names = ["p", "q"];
    const rows = sweep(900, ["<B>", "<B>", "<C>"], ROWS, names, claim, GIVEN);
    const lists = sweep(
      500,
      ["<[Two]>", "<[Two]>", "<[Loose]>", "<[Law]>", "<[Law]>"],
      LISTS,
      names,
      claim,
      GIVEN,
    );
    seed = resumed;
    expect([...rows.wrong, ...lists.wrong]).toEqual([]);
    expect(rows.settled).toBeGreaterThan(200);
    expect(rows.examples).toBeGreaterThan(300);
    expect(lists.settled).toBeGreaterThan(80);
  });

  // #729: a row is an integer by its difference, and a length by its sum.
  it("of sums and products of the integers and lengths of rows", () => {
    // A stream of its own, so the sweeps after it ask what they asked.
    const resumed = seed;
    seed = 729;
    const GIVEN = `.B (0b0.<>); .tally (.xs, .x)^{(xs |& {_ = x}).#};
.value {(tally [_, 0b0]) - (tally [_, 0b1])};`;
    const ROWS = "0b 0b0 0b1 0b01 0b00 0b11 0b011 0b001 0b0011".split(" ");
    const some = (depth: number): string => {
      const name = pick(["p", "q"]);
      if (depth === 0) {
        return pick([
          `(value ${name})`,
          `(value ${name})`,
          `(value (${name}.!))`,
          `(${name}.#)`,
          `(tally [${name}, ${pick(["0b0", "0b1"])}])`,
          pick(["1", "2", "3"]),
        ]);
      }
      return `(${some(depth - 1)} ${pick(["+", "-", "*", "*"])} ${
        some(depth - 1)
      })`;
    };
    const claim = (): string => {
      const [a, b, c] = [some(pick([0, 1])), some(pick([0, 1, 2])), some(0)];
      return pick([
        () => `(${a} * (${b} + ${c})) = ((${c} * ${a}) + (${b} * ${a}))`,
        () =>
          `(${a} * (${b} - ${c})) = ((${b} * ${a}) - (${a} * ${pick([c, b])}))`,
        () =>
          `((${a} + ${b}) * (${a} - ${b})) = ((${a} * ${a}) ${
            pick(["-", "-", "+"])
          } (${b} * ${b}))`,
        () => `(${a} + ${b}) = ${pick(["0", "1", "2"])}`,
        () => `((${a} * ${a}) + ${pick(["1", "2"])}) = 0`,
        () => `((2 * ${b}) + 1) = (2 * ${a})`,
        () => `((value p) + (p.#)) = ${pick(["1", "(2 * (tally [p, 0b0]))"])}`,
        () => `${b} = ${some(1)}`,
      ])();
    };
    const { settled, examples, wrong } = sweep(
      500,
      ["<B>"],
      ROWS,
      ["p", "q"],
      claim,
      GIVEN,
    );
    seed = resumed;
    expect(wrong).toEqual([]);
    expect(settled).toBeGreaterThan(150);
    expect(examples).toBeGreaterThan(100);
  });

  // Spec a35/06: what is gathered into a row need only be shown to be a piece.
  it("of a list whose elements are shown to be pieces, gathered", () => {
    // A stream of its own, so the sweeps after it ask what they asked.
    const resumed = seed;
    seed = 719;
    const GIVEN =
      `.Side <<>, []>; .Mix <<>, [], 1>; .Loose <<>, (), 0b1>; .Wide <0b0, 0b1, 0b01>;
.Bit <.?+ {_ ~ <0b0, 0b1>};>; .Quad <.?+ {_ ~ <0c0, 0c1, 0c2, 0c3>};>; .Listed <0c0, 0c1, 0c2, 0c3>;
.Sides <[Side]>; .Mixes <[Mix]>; .Looses <[Loose]>; .Bits <[Bit]>; .Quads <[Quad]>;`;
    const MEMBERS =
      "[] [<>] [[]] [<>,[]] [[],[]] [1,<>] [0b1,<>] [0b0] [0b1,0b0] [0b01] [0b01,0b10] [0c1] [0c2,0c0] [0c0]"
        .split(" ");
    const TYPES =
      "Sides Sides Sides Mixes Looses <[Wide]> <[Wide]> <[Bit]> <[Bit]> <[Quad]> <[Quad]> <[Listed]> <[Listed]>"
        .split(" ");
    const { settled, examples, wrong } = sweep(
      500,
      TYPES,
      MEMBERS,
      ["p", "q"],
      () => {
        const empty = pick(["0b", "0b", "0c"]);
        const row = (): string => {
          const name = pick(["p", "q"]);
          const step = pick([
            "s +^ t",
            "s +^ t",
            "t +^ s",
            "s.! +^ t.!",
            "(s +^ t).!",
            "(s +^ t) +^ (t +^ s)",
            "s +^ t",
          ]);
          return pick([
            `((p ${pick(["|&|", "&|&"])} q) & (.s, .t)^{${step}} | ${empty})`,
            `((${name} & {_}) | ${empty})`,
            `((${name} & {_}) | ${empty})`,
            `(${name} & {_ +^ ${pick(["<>", "[]", "0b1"])}} | ${empty})`,
          ]);
        };
        const one = row();
        return pick([
          `${one} ~ <${empty}0.<>>`,
          `${one} ~ <${empty}0.<>>`,
          `${one} = ${row()}`,
          `${one} = ${one.replace("s +^ t", "t +^ s")}`,
          `${one}.! = ${row()}`,
          `(${one} +^ ${row()}) = ${row()}`,
          `[${one}] = [${row()}]`,
          // As wide as the list is long, when each element is one piece.
          `(${pick(["p", "q"])} & {${empty}0} | ${empty}) = (${one} +^ ${one})`,
          `(${pick(["p", "q"])} & {${empty}0} | ${empty}) = (${one} +^ ${one})`,
        ]);
      },
      GIVEN,
    );
    seed = resumed;
    expect(wrong).toEqual([]);
    expect(settled).toBeGreaterThan(80);
    expect(examples).toBeGreaterThan(50);
  });

  // #733: `+^` fills the shorter row with zeros on the left, takes one bit to
  // the last place, and answers for any two values.
  it("of the contrast of two rows, and of any two values", () => {
    // A stream of its own, so the sweeps after it ask what they asked.
    const resumed = seed;
    seed = 733;
    const GIVEN =
      `.B (0b0.<>); .C (0c0.<>); .Two <0b0, 0b1>; .Side <<>, []>; .Mix <<>, [], (), 1, 2, “ab”, 0b1>;
.Room <[Side]>; .Rooms <[Room]>; .Mixes <[Mix]>; .Text <“ab”, “ac”, “a”, “”>; .Texts <[Text]>;`;
    const ROWS =
      "0b 0b0 0b1 0b00 0b01 0b10 0b011 0b100 0b0110 0c 0c0 0c1 0c3 0c12 0c302"
        .split(" ");
    const VALUES =
      "<> [] () 1 2 “ab” “ac” “a” “” 0b0 0b1 [<>] [[]] [<>,[]] [[],<>,<>] [[<>]] [[<>,[]],[]] [[[]],[<>]] [1,<>] [(),[]] [“ab”] [“a”,“”]"
        .split(" ");
    const row = (depth: number): string => {
      if (depth === 0) return pick(["p", "p", "q", "q", "0b1", "0b0", "0c1"]);
      const next = (): string => row(depth - 1);
      return pick([
        () => `(${next()} +^ ${next()})`,
        () => `(${next()} +^ ${next()})`,
        () => `(${next()} +^ ${next()})`,
        () => `(${next()}.!)`,
        () => `(${next()} & {_ +^ ${pick(["q", "0b1"])}} | 0b)`,
        () => `(p & {q +^ _} | 0b)`,
        () => `(${next()} & {0b0} | ${pick(["0b", "0c"])})`,
      ])();
    };
    const rowClaim = (): string => {
      const [a, b, c] = [row(1), row(0), row(0)];
      const made = row(2);
      return pick([
        () => `((${a} +^ ${b}) +^ ${c}) = ((${a} +^ ${c}) +^ ${b})`,
        () => `((${a} +^ ${b}) +^ ${c}) = (${a} +^ (${b} +^ ${c}))`,
        () => `((${a} +^ ${b}) +^ ${b}) = ${a}`,
        () => `(${a} +^ ${b}) = (${b} +^ ${a})`,
        () => `(${a} +^ ${a}) = (${a} & {0b0} | 0b)`,
        () => `((${a} +^ ${b}).!) = ((${a}.!) +^ ${b})`,
        () => `(${a} +^ ${b}).# = (${pick([a, b])}.#)`,
        () => `(${a} +^ ${b}) = ((${a} |&| ${b}) & (.x, .y)^{x +^ y} | 0b)`,
        () => `(${a} +^ ${b}) ~ ${pick(["<B>", "<C>", "Two"])}`,
        () => `(p & {${a} +^ ${b}}) = (p & {${b} +^ ${a}})`,
        () => `((${a} +^ ${b}) |& {_ = 0b1}).# = (${pick([a, b])}.#)`,
        () => `${made} = ${made.replace(/\((\S+) \+\^ (\S+)\)/, "($2 +^ $1)")}`,
        () => `${made} = ${row(2)}`,
      ])();
    };
    const any = (depth: number): string => {
      if (depth === 0) return pick(["p", "q", "p", "q", "<>", "[]", "0b1"]);
      const next = (): string => any(depth - 1);
      return pick([
        () => `(${next()} +^ ${next()})`,
        () => `(${next()} +^ ${next()})`,
        () => `(${next()} & {_ +^ ${pick(["<>", "[]", "q"])}})`,
        () => `((p |&| q) & (.x, .y)^{x +^ y})`,
        () => `((p &|& q) & (.x, .y)^{(x +^ y) = 0b0})`,
      ])();
    };
    const anyClaim = (): string => {
      const [a, b, c] = [any(0), any(0), any(0)];
      const made = any(pick([1, 2]));
      return pick([
        () => `(${a} +^ ${b}) = (${b} +^ ${a})`,
        () => `((${a} +^ ${b}) +^ (${b} +^ ${c})) = (${a} +^ ${c})`,
        () => `((${a} +^ ${b}) = 0b0) = (${a} = ${b})`,
        () => `(${a} +^ ${b}) = ((${a} = ${b}) ? 0b0 : 0b1)`,
        () => `(${a} +^ ${b}) = ((${a} |&| ${b}) & (.x, .y)^{x +^ y} | 0b)`,
        () => `(${a} +^ ${a}) = ${pick(["0b0", `(${a} & {0b0} | 0b)`])}`,
        () => `(${made}) ~ ${pick(["<0b0, 0b1>", "<B>"])}`,
        () => `${made} = ${made.replace(/\((\S+) \+\^ (\S+)\)/, "($2 +^ $1)")}`,
        () => `${made} = ${any(1)}`,
      ])();
    };
    const names = ["p", "q"];
    const rows = sweep(
      450,
      ["<B>", "<B>", "<C>", "Two"],
      ROWS,
      names,
      rowClaim,
      GIVEN,
    );
    const values = sweep(
      450,
      "Side Side Mix Text Room Room Rooms Mixes Texts".split(" "),
      VALUES,
      names,
      anyClaim,
      GIVEN,
    );
    seed = resumed;
    expect([...rows.wrong, ...values.wrong]).toEqual([]);
    console.log(
      "733",
      rows.settled,
      rows.examples,
      values.settled,
      values.examples,
    );
    expect(rows.settled).toBeGreaterThan(60);
    expect(rows.examples).toBeGreaterThan(60);
    expect(values.settled).toBeGreaterThan(60);
    expect(values.examples).toBeGreaterThan(60);
  });

  // Spec a35/02d: an operator may error for some of the values that a type
  // lists, and a list, `&` or `$!` may keep that error and go on.
  it("of an operator that errors where something keeps the error", () => {
    // A stream of its own, so the sweeps after it ask what they asked.
    const resumed = seed;
    seed = 714;
    const MEMBERS = "0b0 0b1 <> () 1 2 “a” 0b01 0b011 0b [] [0b0] [0b1,0b0]"
      .split(" ");
    const GIVEN = `${FLIP} .Two <0b0, 0b1>; .Three <0b0, 0b1, ()>;
.Odd <0b0, <>, 1>; .Contrast <<>, []>; .Text <“a”, 2, 0b01>; .B (0b0.<>); .Twos <[Two]>; .Odds <[Odd]>;`;
    const ONES = "Two Two Three Odd Contrast Text Flip <B>".split(" ");
    const MANY = ["Twos", "Twos", "Odds", "<B>"];
    /** An operator that errors for some values, on one of `names`. */
    const failing = (names: string[]): string => {
      const other = pick([...names, ...names, "<>", "0b1", "0b01", "1"]);
      return pick([
        `(${pick(names)} ${pick(["+|", "+&", "+^", "-"])} ${other})`,
        `(${other} ${pick(["+|", "+^", "-"])} ${pick(names)})`,
        `(${pick(names)}.!)`,
      ]);
    };
    /** Something made of it, which may be the same for every value. */
    const made = (names: string[]): string => {
      const one = failing(names);
      const bit = pick(["0b0", "0b1", "<>"]);
      return pick([
        one,
        `((${one} = ${pick(names)}) ? 0b0 : 0b0)`,
        `((${one} = ${one}) ? ${bit} : 0b0)`,
        `((${one} = ${one}) ? ${bit})`,
        `((${pick(names)} = 0b1) ? {${one}} : {${bit}})`,
        `(${one} = ${one})`,
        `(${one} ~ Two)`,
      ]);
    };
    const near = (from: string, names: string[]): string =>
      pick([
        from,
        "0b0",
        "<>",
        pick(names),
        failing(names),
        from.replace(/\(([^\s()]+) (\+[|&^]|-) ([^\s()]+)\)/, "($3 $2 $1)"),
        from.replace(/\? \S+ : \S+\)$/, "? 0b0 : 0b0)"),
      ]);
    /** `[left, right]`, each kept in the same way. */
    const bothKept = (
      left: string,
      right: string,
      names: string[],
    ): [string, string] => {
      const list = pick([...names, "[0b0, 0b1]"]);
      const keep = pick([
        (each: string) => `[${each}]`,
        (each: string) => `[${each}, ${names[0]}]`,
        (each: string) => `[[${each}]]`,
        (each: string) => `([0b1] + [${each}])`,
        (each: string) => `(${list} & {${each}})`,
        (each: string) => `(${each} $! {0b0})`,
        (each: string) => `([${each}] & {0b0})`,
        (each: string) => `([0b1, ${each}] .0)`,
        (each: string) => `([${each}] ? {0b1} : {0b0})`,
        (each: string) => `[([${each}] | 0b)]`,
      ]);
      return [keep(left), keep(right)];
    };
    const ones = sweep(400, ONES, MEMBERS, ["a", "b"], () => {
      const names = ["a", "b"];
      const from = made(names);
      const [left, right] = bothKept(from, near(from, names), names);
      return pick([
        `${left} = ${right}`,
        `${left} = ${right}`,
        `(${left} = ${right}) = ((${failing(names)} = 0b0) ? <> : <>)`,
      ]);
    }, GIVEN);
    const lists = sweep(400, MANY, MEMBERS, ["p", "q"], () => {
      const step = (names: string[], outer = ""): [string, string] => {
        const from = made(names);
        return [`{${outer}${from}}`, `{${outer}${near(from, names)}}`];
      };
      const [one, two] = step(["_"]);
      const [three, four] = step(["x", "y"]).map((each) => `(.x, .y)^${each}`);
      const [five, six] = step(["o", "_"]);
      const name = pick(["p", "q"]);
      const pairs = `(p ${pick(["|&|", "&|&"])} q)`;
      const over = pick(["{_}", "{[_]}", "{0b0}", "{_ = 0b0}", "{_ +^ 0b1}"]);
      const [left, right] = pick([
        [`(${name} & ${one})`, `(${name} & ${two})`],
        [`(${name} & ${one})`, `(${name} & ${two})`],
        [`(${pairs} & ${three})`, `(${pairs} & ${four})`],
        [
          `(${name} & {.o _; q & ${five}})`,
          `(${name} & {.o _; q & ${six}})`,
        ],
        [`((${name} & ${one}) & ${over})`, `((${name} & ${two}) & ${over})`],
        [`((${name} & ${one}) |&| p)`, `((${name} & ${two}) |&| p)`],
      ]);
      return pick([
        () => `${left} = ${right}`,
        () => `${left} = ${right}`,
        () => `(${left} | 0b) = (${right} | 0b)`,
        () => `[(${left} | 0b)] = [(${right} | 0b)]`,
        () => `(${left} + [0b1]) = (${right} + [0b1])`,
        () => `(${left} + [0b1]) = (${right} + [0b0])`,
        () => `(${left} ? {0b1} : {0b0}) = 0b1`,
        () => `[${left}, p] = [${right}, p]`,
        () => `(${left} = ${right}) = (${right} = ${left})`,
      ])();
    }, GIVEN);
    // A law may keep an error too, and admit the value that errs.
    const laws = Array.from({ length: 60 }, () => {
      const from = made(["_"]);
      const [left, right] = bothKept(from, near(from, ["_"]), ["_"]);
      const same = `(${left} = ${right})`;
      const law = pick([
        `.?+ {${same}}`,
        `.?- {${same}}`,
        `.?+ {${same} = ()}`,
        `.?- {${same} ? {<>} : {_ = 1}}`,
      ]);
      return sweep(8, ["U"], MEMBERS, ["a", "b"], () => {
        // Of what the law speaks of, and of what it does not.
        const asked = pick([from, from, made(["_"])]).replaceAll("_", "a");
        const [one, other] = bothKept(asked, near(asked, ["a", "b"]), ["a"]);
        return `${one} = ${other}`;
      }, `${GIVEN} .U <${law};>;`);
    });
    // Folds into objects, of which each may err, told apart or not.
    const folds = sweep(
      200,
      ["Twos", "Odds"],
      MEMBERS,
      ["p", "q"],
      () => {
        const fold = (): string =>
          `(((${pick(["p", "p", "q"])} & {${
            pick(["_", "_.!", "(_ = 0b0) ? <> : 0b0", "_ +^ 0b1"])
          }}) | (${pick(["Kept", "Kept", "Lost"])} ())) .n)`;
        const [one, other] = [fold(), fold()];
        return pick([
          `[${one}] = [${other}]`,
          `[${one}] = [${one}]`,
          `[${one} = 0b0] = [${other} = 0b0]`,
          `([${one}] = [0b0]) ? {<>} : {[${one}] = [${other}]}`,
        ]);
      },
      `${GIVEN} ${
        ["Kept", "Lost"].map((name) =>
          `.${name} {[.n 0b0; .apply_ {.x _; .v (x ${
            name === "Kept" ? "+|" : "+^"
          } 0b0); @n 0b0};]};`
        ).join(" ")
      }`,
    );
    // Rows of pieces that are wider than a bit, which are paired as lists are.
    const PIECES = "0c 0c0 0c1 0c3 0c01 0c10 0c21 0c012".split(" ");
    const rows = sweep(200, ["<C>"], PIECES, ["p", "q"], () => {
      const row = (): string => {
        const name = pick(["p", "p", "q"]);
        const more = pick(["0c0", "0c1", "0c0, 0c1"]);
        return pick([name, `(((${name} & {_}) + [${more}]) | 0c)`]);
      };
      const op = pick(["+^", "+|", "+&"]);
      const [one, other] = [row(), row()];
      const sum = `(${one} ${op} ${other})`;
      const next = pick([`(${other} ${op} ${one})`, `(${row()} ${op} ${one})`]);
      return pick([
        `[${sum}] = [${next}]`,
        `${sum} = ${next}`,
        `[${sum} = ${sum}] = [<>]`,
      ]);
    }, `${GIVEN} .C (0c0.<>);`);
    seed = resumed;
    const all = [ones, lists, ...laws, folds, rows];
    expect(all.flatMap(({ wrong }) => wrong)).toEqual([]);
    expect(ones.settled).toBeGreaterThan(60);
    expect(lists.settled).toBeGreaterThan(60);
    const ofLaws = laws.reduce((sum, { settled }) => sum + settled, 0);
    expect(ofLaws).toBeGreaterThan(60);
    expect(folds.settled).toBeGreaterThan(30);
    expect(rows.settled).toBeGreaterThan(30);
  });

  it("of any two values of a type that lists `[]` (spec a35/04)", () => {
    const resumed = seed;
    const { settled, wrong } = sweep(
      300,
      ["Contrast", "Three", "Nos", "Side"],
      VALUES,
      ["a", "b"],
      () => {
        const made = value(2, ["a", "b"]);
        const claim = pick([
          () => value(1, ["a", "b"]),
          () => `${made} = ${near(made)}`,
          () => `${made} = ${pick(["[]", "()", "<>"])}`,
          () => test(2, ["a", "b"]),
        ])();
        return random() < 0.5 ? claim : claim.replaceAll("()", "[]");
      },
      `${TYPES} .Contrast <<>, []>; .Three <<>, (), []>; .Nos <(), []>;`,
    );
    seed = resumed;
    expect(wrong).toEqual([]);
    expect(settled).toBeGreaterThan(60);
  });

  it("of a fold of any list of its types into any object", () => {
    const FOLDED = `.State <0b0, 0b1>; .Three <0b0, 0b1, ()>; ${SIDE}
.States <.?+ {(_ & {_ ~ State}) = (_ & {<>})};>;
.Sides <.?+ {(_ & {_ ~ Side}) = (_ & {<>})};>;
.Threes <.?+ {(_ & {_ ~ Three}) = (_ & {<>})};>;`;
    const SHORT: Record<string, string> = {
      States: "[], [0b0], [0b1], [0b0, 0b1], [0b1, 0b1], [0b1, 0b0, 0b1], 0b01",
      Sides: "[], [<>], [[]], [0b1], [<>, []], [0b0, 0b1], [<>, <>, []]",
      Threes: "[], [()], [0b1], [(), 0b1], [0b1, ()], [0b1, (), 0b1, 0b1]",
    };
    for (const [type, lists] of Object.entries(SHORT)) {
      const refused = `${FOLDED} ([${lists}] |& {(_ ~ ${type}).!}) .#`;
      expect([type, answerOfLast(refused).toString()]).toEqual([type, "0"]);
    }
    /**
     * One random object with two parts, what is done before the claim, and the
     * claim. A fold is read where it is made. One in two is made into a name
     * first. A marked name is written by the fold, and the claim reads it. An
     * unmarked one is not, and the claim reads it or what the fold answered.
     */
    const claimOf = (): [string, string, string] => {
      const paired = random() < 0.6;
      const names = ["s", "t", "s", "t", "i", paired ? "j" : "i"];
      const start = (): string => pick(["0b0", "0b0", "0b1", "<>", "()"]);
      const object = `.Obj {[.st [${start()}, ${start()}]; .apply_ ${
        paired ? "(.i, .j)^{" : "{.i _; "
      }.s (st .0); .t (st .1); @st [${value(1, names)}, ${
        value(pick([0, 1, 2]), names)
      }];${
        random() < 0.2 ? ` (i = 0b1) ? {@st [${value(0, names)}, s]};` : ""
      } }]};`;
      const list = (): string =>
        `(xs & {${pick(["_", "_", "0b0", "_.!", "(_ = 0b1) ? 0b1 : 0b0"])}})`;
      const longer = (): string =>
        random() < 0.3 ? `(${list()} + [${pick(["0b0", "0b1"])}])` : list();
      const folded = (): string =>
        paired ? `(${longer()} |&| ${longer()})` : longer();
      const fold = (): string =>
        `((${folded()} | (Obj ())).st .${pick([0, 1])})`;
      const name = pick(["", "", "o_", "o"]);
      const before = name === ""
        ? ""
        : `.${name} (Obj ()); .r (${folded()} | ${name});`;
      const one = name === ""
        ? fold()
        : `(${name === "o" ? pick(["o", "r"]) : name} .st .${pick([0, 1])})`;
      const other = fold();
      const bit = pick(["0b0", "0b1", "<>"]);
      return [
        object,
        before,
        pick([
          `${one} = ${other}`,
          `${one} = ${bit}`,
          `${one} ~ ${pick(["State", "Three", "Side"])}`,
          `(${one} = ${bit}) = (${longer()} = ${longer()})`,
          `(${one} = ${other}) = (${list()} = ${list()})`,
        ]),
      ];
    };
    const wrong: string[] = [];
    let settled = 0;
    for (let at = 0; at < 250; at++) {
      const type = pick(Object.keys(SHORT));
      const [object, before, claim] = claimOf();
      const given = `${FOLDED} ${object}`;
      const said = verdict(
        answerOfLast(`${given} {${before} ${claim}} ?~ (.xs ${type})`),
      );
      if (said === undefined) continue;
      settled++;
      const calls = answerOfLast(
        `${given} [${SHORT[type]}] & {.xs _; ${before} [${claim}]}`,
      ).elements();
      for (const [index, call] of calls.entries()) {
        const found = call.elements()[0];
        const called = found === undefined ? false : verdict(found);
        if (called !== undefined && called !== said) {
          wrong.push(
            `${object} ${type} {${before} ${claim}} ${said} at ${index}`,
          );
        }
      }
    }
    expect(wrong).toEqual([]);
    expect(settled).toBeGreaterThan(30);
  });

  // Spec a32/01, 9.4: a name is of the type it was declared with, though a law
  // of that type cannot be read. `Sized` has such a law.
  it("of a name asked whether it is of a type whose law cannot be read", () => {
    const { settled, wrong } = sweep(
      120,
      // Twice, so that half the names are of the type that is asked about.
      ["Sized", "Sized", "Two", "Side"],
      VALUES,
      ["a", "b"],
      () => {
        const name = pick(["a", "b"]);
        const member = `(${name} ~ ${pick(["Sized", "Sized", "Two"])})`;
        return pick([
          () => member,
          () => `${member} = ${test(1, ["a", "b"])}`,
          () => `(${member} ? {${name}} : {0b0}) = ${value(1, ["a", "b"])}`,
        ])();
      },
    );
    expect(wrong).toEqual([]);
    // Of these, 12 were settled before a name was known to be of its type.
    expect(settled).toBeGreaterThan(25);
  });

  // Spec a32/01, 9.4: a signature and `~` ask one question, so a signature is
  // settled for a list of names as `~` is. A claim that says a call is
  // admitted is wrong if any call is refused, so here an error counts.
  it("of a list of names handed to a signature", () => {
    const admit = LIST_NAMES.map((type) => `.in${type} (.x ${type})^{<>};`)
      .join(" ");
    const known = new Map(NAMES.map((type) => [type, members(type, VALUES)]));
    const wrong: string[] = [];
    let settled = 0;
    for (let at = 0; at < 80; at++) {
      const [one, other] = [pick(NAMES), pick(NAMES)];
      const call = `in${pick(LIST_NAMES)} ${
        pick([
          () => "[a, b]",
          () => "[a]",
          () => "[b, a, b]",
          () => `[${value(1, ["a", "b"])}, a]`,
        ])()
      }`;
      const said = verdict(answerOfLast(
        `${TYPES} ${admit} {${call}} ?~ (.a ${one}, .b ${other})`,
      ));
      if (said === undefined) continue;
      settled++;
      const pairs = known.get(one)!.flatMap((x) =>
        known.get(other)!.map((y) => `[${x}, ${y}]`)
      );
      const calls = answerOfLast(
        `${TYPES} ${admit} .f (.a, .b)^{${call}}; [${
          pairs.map((pair) => `f ${pair}`).join(", ")
        }]`,
      ).elements();
      calls.forEach((found, index) => {
        if (verdict(found) !== said) {
          wrong.push(`${one} ${other} {${call}} ${said} ${pairs[index]}`);
        }
      });
    }
    expect(wrong).toEqual([]);
    // None of these was settled while a signature refused every list.
    expect(settled).toBeGreaterThan(10);
  });

  // Spec a32/01, 9.5: appending nothing answers the list, and no list is nil.
  it("of a list with nothing appended, and asked whether it is nil", () => {
    const { settled, wrong } = sweep(
      160,
      LIST_NAMES,
      LISTS,
      ["p", "q"],
      () => {
        const made = list(1, ["p", "q"]);
        const other = random() < 0.5 ? made : near(made);
        const bit = pick(["0b0", "0b1", "<>"]);
        return pick([
          () => `(${made} + []) = ${other}`,
          () => `((${made} + []) + [${bit}]) = (${other} + [${bit}])`,
          () => `(${made} ? {${bit}} : {()}) = ${bit}`,
          () => `(${made} : {${bit}}) = ${other}`,
          () => `${made} = ()`,
          () => `(${made} + [${other}]) = (${made} + [${other}])`,
          () => `((${made} + [${bit}]) ? {0b1}) = 0b1`,
        ])();
      },
    );
    expect(wrong).toEqual([]);
    // Of these, 20 were settled before either rule.
    expect(settled).toBeGreaterThan(60);
  });

  // Spec a31/18: a name of `<^Obj>` is what `Obj` answers, and a name of
  // `<[^Obj]>` is a list of those. Every object the constructor makes is tried.
  it("of what any constructor makes, and of lists of it", () => {
    const BITS = ["0b0", "0b1"];
    const made = BITS.flatMap((m) => BITS.map((n) => `(Obj [${m}, ${n}])`));
    const LISTED = ["[]", ...made.map((one) => `[${one}]`)].concat(
      [`[${made.join(", ")}]`, `[${made[1]}, ${made[1]}, ${made[2]}]`],
    );
    const wrong: string[] = [];
    let settled = 0;
    for (let at = 0; at < 24; at++) {
      const own = (): string => value(pick([0, 1]), ["m", "n"]);
      const bit = (names: string[]): string =>
        `((${value(1, names)} = ${pick(names)}) ? 0b0 : 0b1)`;
      const given = `.Two <0b0, 0b1>; ${SIDE} ${BIT}
.Obj (.m Two, .n Two)^{[.^ Obj; .! {Obj [${bit(["m", "n"])}, ${
        bit(["n"])
      }]}; .- .t^{${bit(["m", "n", "(t .0)", "(t .1)"])}}; m, n]};`;
      const one = (names: string[]): string => {
        const name = pick(names);
        return pick([
          name,
          `(${name}.!)`,
          `((${name}.!).!)`,
          `(${name} - ${pick(names)})`,
          `((${name}.!) +^ (${pick(names)}.!))`,
          `(${name} .${pick([0, 1])})`,
          own().replace(/\b[mn]\b/g, `(${name} .0)`),
        ]);
      };
      const mapped = (): string => `(${pick(["a", "b"])} & {${one(["_"])}})`;
      const objects = sweep(8, ["<^Obj>"], made, ["a", "b"], () => {
        const left = one(["a", "b"]);
        return `${left} = ${random() < 0.4 ? near(left) : one(["a", "b"])}`;
      }, given);
      const lists = sweep(4, ["<[^Obj]>"], LISTED, ["a", "b"], () => {
        const left = mapped();
        return `${left} = ${random() < 0.4 ? near(left) : mapped()}`;
      }, given);
      settled += objects.settled + lists.settled;
      wrong.push(
        ...[...objects.wrong, ...lists.wrong].map((each) => given + each),
      );
    }
    expect(wrong).toEqual([]);
    expect(settled).toBeGreaterThan(60);
  });

  // Spec a31/20: a list whose elements error is a list, and `[]` has none.
  it("of a list with a step that errors for some elements, or for all", () => {
    const steps = ["{nosuch}", "{5.!}", "{1 / _}", "{_ .nosuch}", "{_ + _}"];
    const { examples, failures, wrong } = sweep(
      240,
      LIST_NAMES,
      LISTS,
      ["p", "q"],
      () => {
        const name = pick(["p", "q"]);
        const failing = pick([
          () => `(${name} & ${pick(steps)})`,
          () => `((${name} + [0b1]) & ${pick(steps)})`,
          () => `((${name} & {_}) & ${pick(steps)})`,
          () => `(((${name} & {_}) + [0b1]) & ${pick(steps)})`,
          () => `(${name} & {q & ${pick(steps)}})`,
          () => `(${name} & {(_ = 0b1) ? ${pick(steps)} : {_}})`,
          () => `((${name} |&| ${name}) & (.x, .y)^{x .nosuch y})`,
        ])();
        const other = pick([failing, "[]", "p", "q", list(1, ["p", "q"])]);
        return pick([
          () => `${failing} = ${other}`,
          () => `(${name} = []) : (${failing} = ${other})`,
          () => `(${name} = []) ? {<>} : {${failing} = ${other}}`,
          () => `(${failing} + [0b1]) = (${other} + [0b1])`,
          () => `(${failing} ? {0b1} : {0b0}) = 0b1`,
          () => `(${failing} + nosuch) = ${other}`,
          () => `(${failing} | 0b0) = 0b0`,
          () => `(${failing} & {0b1}) = (${name} & {0b1})`,
          () => `((${failing} .0) $! {0b1}) = 0b1`,
        ])();
      },
    );
    expect(wrong).toEqual([]);
    expect(examples).toBeGreaterThan(40);
    expect(failures).toBeGreaterThan(5);
  });
});
