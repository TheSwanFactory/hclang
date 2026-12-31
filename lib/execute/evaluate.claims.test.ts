import { expect } from "@std/expect";
import { describe, it } from "@std/testing/bdd";
import { answerOfLast } from "../test-helpers.test.ts";
import {
  type Frame,
  FrameResource,
  MemoryStore,
  RESOURCE_ROOT_KEY,
} from "../frames.ts";
import { evaluate } from "./evaluate.ts";

const answer = (source: string): string => answerOfLast(source).toString();

/** Each claim, judged of names with these schemas, and what it answers. */
const asked = (
  given: string,
  names: string,
  rows: [string, string][],
): void => {
  for (const [claim, expected] of rows) {
    const said = answer(`${given} {${claim}} ?~ (${names})`);
    // Both of these go on with the claim, as it prints.
    const short = [OPEN, SOME].find((each) => said.startsWith(each)) ?? said;
    expect([claim, short]).toEqual([claim, expected]);
  }
};

const OPEN = "$!.unsettled";
/** So of some values and not of others, with an example of each. */
const SOME = "$!.sometimes";
/** What has an opposite that is not itself, stated as two laws. */
const FLIP = ".Flip <.?+ {_ = (_.!).!}; .?- {_ = _.!};>;";
const SIDE =
  ".Side <.?+ [{_ = (_.!).!}, {_.! ~ Side}, (.a, .b)^{(a - b) = ((a = b) ? 0b0 : 0b1)}]; .?- {_ = _.!};>;";
const ROOM = `${SIDE} .Room <.?+ {(_ & {_ ~ Side}) = (_ & {<>})};>;`;
const BIT =
  ".Bit <.?+ [{_ = (_.!).!}, {_.! ~ Bit}, (.a, .b)^{(a +^ b) ~ Bit}, {(0b0 +^ _) = _}, (.a, .b)^{(a +^ b) = (b +^ a)}, (.a, .b)^{(a.! +^ b) = (a +^ b).!}, {(_ +^ _) = 0b0}]; 0b0, 0b1>;";
const STRIP = `${BIT} .Strip <.?+ {(_ & {_ ~ Bit}) = (_ & {<>})};>;`;

describe("evaluate: a claim, asked with ?~ (spec a31/08, a31/18)", () => {
  describe("what a claim is", () => {
    it("is a closure, and one with nothing to settle is run", () => {
      asked("", "", [["1 = 1", "<>"], ["1 = 2", "()"]]);
      expect(answer("7 ?~ ()")).toBe("$!.claim-missing 7");
      expect(answer("(1 / 0) ?~ ()")).toMatch(/^\$!\.division-by-zero/);
    });

    it("is asked of a list of names", () => {
      expect(answer("{1 = 1} ?~ 7")).toBe("$!.claim-names-missing 7");
      expect(answer("{a = a} ?~ (.a)")).toBe("<>");
      expect(answer("(.a <0b0, 0b1>)^{a = a} ?~ ()")).toBe(
        "$!.claim-names-missing ()",
      );
      // `_` is any one value, as in a law.
      expect(answer("{_ = _} ?~ ()")).toBe("<>");
      expect(answer(`${FLIP} {a = a} ?~ (.a Flip, .a Flip)`))
        .toBe("$!.duplicate-argument-name .a");
    });

    it("answers its own error, which claims nothing", () => {
      asked("", "", [["1 / 0", "$!.division-by-zero /"]]);
      expect(answer("{nosuch = 1} ?~ ()")).toMatch(/^\$!\.name-missing/);
    });

    it("answers yes or no, and nothing else (spec a31/18)", () => {
      asked(FLIP, ".a Flip", [
        ["7", "$!.type-error <<>, ()> 7"],
        // `[]` is a no, so a claim that answers it has said no (spec a35/04).
        ["[]", "()"],
        ["0b0", "$!.type-error <<>, ()> 0b0"],
      ]);
      // What stands for several values has no text, so the claim is named.
      const never: [string, string][] = [
        ["s", ".s <0>"],
        ["s", ".s <0, 1>"],
        ["[s]", ".s <0, 1>"],
        ["(s = 0) ? {1} : {2}", ".s <0, 1>"],
        ["(s = 0) ? {[s]} : {7}", ".s <0, 1>"],
      ];
      for (const [claim, names] of never) {
        expect([claim, answer(`{${claim}} ?~ (${names})`)]).toEqual([
          claim,
          expect.stringMatching(/^\$!\.type-error <<>, \(\)> \{ /),
        ]);
      }
      expect(answer(".C {[.^ C; _]}; {s} ?~ (.s <^C>)"))
        .toBe("$!.type-error <<>, ()> { s }");
      // A list with no known element may be `[]`, which is a no.
      expect(answer("{s & {_}} ?~ (.s <[<0b0, 0b1>]>)"))
        .toMatch(/^\$!\.unsettled/);
      expect(answer("{s} ?~ (.s <[], 3>)")).toMatch(/^\$!\.unsettled/);
      // One that can only be `[]` is a no.
      expect(answer("{s} ?~ (.s <[]>)")).toBe("()");
      expect(answer("{s.!} ?~ (.s <<>>)")).toBe("()");
    });

    it("is so only sometimes when what it answers may be yes or no", () => {
      asked(FLIP, ".a, .b Flip, .c <0, <>>, .d <<>, ()>", [
        // A Flip may be `<>` or `[]`, which are yes and no.
        ["a", SOME],
        ["b", SOME],
        ["c", OPEN],
        ["d", SOME],
        ["(d = <>) ? {7} : {d}", OPEN],
        // No rule says what a sum of two names is.
        ["c + 1", OPEN],
      ]);
    });

    it("may be a method, asked of its receiver", () => {
      expect(answer(".o [.k 2; .same {k = 2};]; o.same ?~ ()")).toBe("<>");
      expect(
        answer(
          ".Two <0b0, 0b1>; .o [.k 0b0; .same {n = k};]; o.same ?~ (.n Two)",
        ),
      ).toBe("$!.sometimes { n = k } <> (.n 0b0) () (.n 0b1)");
      expect(
        answer(
          ".Two <0b0, 0b1>; .o [.k 5; .same {n = k};]; o.same ?~ (.n Two)",
        ),
      ).toBe("()");
    });

    it("names only what is in the list", () => {
      expect(answer(`${FLIP} {a = a} ?~ (.a Flip); a`))
        .toMatch(/^\$!\.name-missing/);
      expect(answer(`${FLIP} .a Flip; {a = a} ?~ ()`)).toMatch(/^\$!/);
      expect(answer(`${FLIP} .a 3; {a = a.!} ?~ (.a Flip)`)).toBe("()");
    });

    it("is not asked inside another", () => {
      asked(FLIP, ".a Flip", [["{a = a} ?~ ()", OPEN]]);
    });
  });

  describe("one Contrast", () => {
    it("is settled by its two Invariants", () => {
      asked(FLIP, ".a Flip, .b Flip", [
        ["a = a", "<>"],
        ["a = a.!", "()"],
        ["a = (a.!).!", "<>"],
        ["a = ((a.!).!).!", "()"],
        ["a = b", SOME],
        ["(a.! = b.!) = (a = b)", "<>"],
        ["(a = b.!) = (b = a.!)", "<>"],
        ["(b = a) = (b = a.!)", SOME],
        ["(a.! - b.!) = (a - b)", OPEN],
      ]);
    });

    it("is settled by the laws of its own type, and no others", () => {
      asked(".Q <.?+ {_ = (((_.!).!).!).!};>;", ".a Q", [
        ["a = (((a.!).!).!).!", "<>"],
        ["a = (a.!).!", OPEN],
        ["(a = a.!) = (a = (a.!).!)", OPEN],
      ]);
    });

    it("may never be a value its type refuses", () => {
      asked(".N <.?- 7;>;", ".n N", [["n = 7", "()"], ["n = 8", OPEN]]);
    });

    it("is settled by a type stated as a law", () => {
      const two = ".Two <0b0, 0b1>;";
      asked(`${two} .K <.?+ [Two];>;`, ".k K", [["k ~ Two", "<>"]]);
      asked(`${two} .K <.?- [Two];>;`, ".k K", [["k ~ Two", "()"]]);
      asked(".K <.?+ 7;>;", ".k K", [["k = 7", OPEN]]);
    });

    it("may be given to a closure that asks for its type", () => {
      const given = `${FLIP} ${SIDE} .f (.x Side)^{x.!}; .g (.x Flip)^{x.!};`;
      asked(given, ".a Side, .b Flip", [
        ["(f a) = a.!", "<>"],
        ["(f (a.!)) = a", "<>"],
        ["(f b) = b.!", OPEN],
        ["(f [b]) = b.!", OPEN],
      ]);
      asked(".Not7 <.?- 7;>; .Is <.?- 7;>; .f (.x Is)^{x};", ".a Not7", [
        ["(f a) = a", OPEN],
      ]);
    });

    it("may be chosen between, and each way is taken", () => {
      asked(FLIP, ".a Flip, .b Flip", [
        // The first way may be nil, and then the second is run: the same here.
        ["((a = b) ? {a.!} : {b.!}) = b.!", "<>"],
        ["((a = b) ? {a.!} : {b}) = b", SOME],
        ["((a = b) ? 1 : 1) = 1", "<>"],
        ["(((a = b) ? {[a]} : {[b]}) .0) = b", "<>"],
        ["((a = b) ? {1}) = 1", SOME],
        ["((a = b) : {<>})", "<>"],
        ["[(a = b), 1] = [(b = a), 2]", "()"],
        ["[a, 1] = [a]", "()"],
        ["[a, b] = [a, b]", "<>"],
      ]);
    });
  });

  describe("the two built-in sides, `<>` and `[]` (spec a35/04)", () => {
    const given = ".Contrast <<>, []>; .Room <[Contrast]>; " +
      ".xorridor (.p, .q)^{(p |&| q) & (.s, .t)^{s - t}}; " +
      ".opposite {_ & {_.!}};";

    it("have an opposite and a difference, with nothing defined", () => {
      asked(given, ".h Contrast, .s Contrast, .t Contrast", [
        ["s.!.! = s", "<>"],
        ["s.! = s", "()"],
        ["(s - s.!) = 0b1", "<>"],
        ["(s.! - t.!) = (s - t)", "<>"],
        ["((h - s) +^ (h - t)) = (s - t)", "<>"],
        ["s = t", SOME],
        ["s ? {s = <>} : {s = []}", "<>"],
        ["s.!", SOME],
        ["s.! = []", SOME],
        ["s.! = ()", "()"],
      ]);
    });

    it("are the no of a negated law, `.?+` or `.?-`", () => {
      const laws = ".Only <.?+ {(_ = 2).!}; 1, 2>; " +
        ".Never <.?- {(_ = 2).!}; 1, 2>; " +
        ".Either <.?- {(_ = 1) ? {(_ = 1).!} : {(_ = 1).!}}; 1, 2, 3>;";
      expect(answer(`${laws} [1 ~ Only, 2 ~ Only]`)).toBe("[<>, ()]");
      expect(answer(`${laws} [1 ~ Never, 2 ~ Never]`)).toBe("[(), <>]");
      asked(laws, ".a Only, .b Never, .c Either", [
        ["a = 1", "<>"],
        ["b = 2", "<>"],
        ["b = 1", "()"],
        ["c = 1", "<>"],
      ]);
      expect(answer(`${laws} {(a ~ Only) = (a = 1)} ?~ (.a <1, 2>)`))
        .toBe("<>");
    });

    it("have differences that are gathered into a row of Bits", () => {
      const rows = `.Contrast <<>, []>; .Room <[Contrast]>; .Loose <<>, [], 1>;
.xorridor (.p, .q)^{(p |&| q) & (.s, .t)^{s - t} | 0b}; .opposite {_ & {_.!}};`;
      asked(rows, ".p Room, .q Room", [
        ["(xorridor [p, q]) ~ <0b0.<>>", "<>"],
        ["(xorridor [opposite p, q]) = (xorridor [p, q]).!", "<>"],
        ["(xorridor [p, p]) = (p & {0b0} | 0b)", "<>"],
        ["(xorridor [p, q]) = (xorridor [p, p])", SOME],
      ]);
      // Not where a difference may be something else, or an error.
      asked(rows, ".p <[Loose]>, .q <[Loose]>", [
        ["(xorridor [p, q]) ~ <0b0.<>>", OPEN],
      ]);
      // `=` ignores the grain, so `0b01` is a `Quad` and is no piece of `0c`,
      // though `0c` converts it to one (#717).
      const quads = ".Quad <.?+ {_ ~ <0c0, 0c1, 0c2, 0c3>};>;";
      const gathered = "((xs & {_}) | 0c) ~ <0c0.<>>";
      expect(answer(`${quads} .f (.xs <[Quad]>)^{${gathered}}; f [0b01, 0b10]`))
        .toBe("<>");
      asked(quads, ".xs <[Quad]>", [[gathered, OPEN]]);
      // Nor when the type lists the pieces itself.
      const listed = ".Listed <0c0, 0c1, 0c2, 0c3>;";
      expect(
        answer(`${listed} .f (.xs <[Listed]>)^{${gathered}}; f [0b01, 0b10]`),
      ).toBe("<>");
      asked(listed, ".xs <[Listed]>", [[gathered, OPEN]]);
    });

    it("are not a row of Bits, nor a list that holds something", () => {
      asked("", ".xs <0b0.<>>", [
        ["(xs ? {1} : {2}) = 1", "<>"],
        ["(xs : 7) = xs", "<>"],
      ]);
      expect(answer("0b ? {1} : {2}")).toBe("1");
      // Nor is a list with a known element, where one with none may be.
      asked("", ".xs <[<0b0, 0b1>]>", [
        ["((xs + [0b0]) ? {1} : {2}) = 1", "<>"],
        ["(xs ? {1} : {2}) = 1", SOME],
      ]);
    });

    it("make Rooms that a list holds, and Xorridors that do not change", () => {
      asked(given, ".p Room, .q Room", [
        ["(xorridor [opposite p, opposite q]) = (xorridor [p, q])", "<>"],
      ]);
      expect(answer(`${given} [[<>, [], []] ~ Room, [<>, ()] ~ Room]`))
        .toBe("[<>, ()]");
      expect(answer(".a <>; .k [a]; .a (a.!); .k (k + [a]); k")).toBe(
        "[<>, []]",
      );
    });
  });

  describe("two sides", () => {
    it("differ by a bit, which is what one law says", () => {
      asked(SIDE, ".a Side, .b Side", [
        ["(a - a) = 0b0", "<>"],
        ["(a - a.!) = 0b1", "<>"],
        ["(a - a.!) = 0b0", "()"],
        ["(a.! - b.!) = (a - b)", "<>"],
        ["(a - b) = (b - a)", "<>"],
        ["(a.! - b) = (a - b.!)", "<>"],
        ["(a - b) = 0b0", SOME],
        // 0b1 and <> differ, and are not opposites.
        ["(a.! - b) = (a - b)", OPEN],
      ]);
    });

    it("admits what keeps the law with itself", () => {
      expect(
        answer(
          `${SIDE} [0b0, 0b1, <>, [], (), 0b01, 0x0, 1, -1, 0, “a”] & {_ ~ Side}`,
        ),
      ).toBe("[<>, <>, <>, <>, (), (), (), (), (), (), ()]");
    });
  });

  describe("a list with no value", () => {
    const given = `${ROOM}
.xorridor (.p, .q)^{((p |&| q) & (.a, .b)^{a - b}) | \\0\\};
.opposite {_ & {_.!}};`;

    it("is settled for any one of its elements", () => {
      asked(given, ".p Room, .q Room", [
        ["(p & {(_.!).!}) = (p & {_})", "<>"],
        ["(p & {_ - _.!}) = (p & {0b1})", "<>"],
        ["(xorridor [opposite p, opposite q]) = (xorridor [p, q])", "<>"],
        ["(xorridor [p, q]) = (xorridor [q, p])", "<>"],
      ]);
    });

    it("may be empty, so what differs in each element is not never so", () => {
      asked(given, ".p Room, .q Room", [
        ["(p & {_.!}) = (p & {_})", SOME],
        ["(p & {1}) = (p & {2})", SOME],
        ["(xorridor [opposite p, q]) = (xorridor [p, q])", SOME],
        ["(xorridor [p, p]) = (xorridor [q, q])", SOME],
        ["(p = q) = ((p & {_.!}) = (q & {_.!}))", SOME],
        ["((p & {_.!}) = q) = (q = (p & {((_.!).!).!}))", "<>"],
      ]);
    });

    it("is paired with every element of another", () => {
      asked(STRIP, ".xs Strip, .ys Strip", [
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
      asked(given, ".p Room, .q Room", [
        ["(p & {((_ = 0b1) ? {[_.!]} : {[_.!]}) .0}) = (p & {_.!})", "<>"],
        ["(p & {((_ = 0b1) ? {[_.!]} : {[_]}) .0}) = (p & {_.!})", SOME],
      ]);
    });
  });

  describe("a type that lists its values", () => {
    it("holds nothing else, so its names are each of them", () => {
      asked(".Two <0b0, 0b1>;", ".a Two, .b Two", [
        ["((a +^ b) = 0b0) = (a = b)", "<>"],
        ["(a +^ b) ~ Two", "<>"],
        ["(a +| b) = (a +& b)", SOME],
        // The opposite of `<>` is `[]`, which is not `=` to `()`.
        ["(a = 0b0) = (a = 0b1).!", SOME],
        ["((a = 0b0).!) = (a = 0b1).!.!", "<>"],
        ["a = 5", "()"],
      ]);
    });

    it("says whether a name of it may be nil", () => {
      asked(".Two <0b0, 0b1>; .Three <0b0, 0b1, ()>;", ".a Two, .b Three", [
        ["(a : 5) = a", "<>"],
        ["(a ? 5) = 5", "<>"],
        ["(b : 5) = b", SOME],
        ["(b ? 5) = 5", SOME],
      ]);
    });

    it("settles nothing when nothing has the type", () => {
      asked(".None <.?+ {_ = 0b1}; 0b0>;", ".a None", [["a = 0b0", OPEN]]);
    });
  });

  describe("an object applied to a name with no value", () => {
    const given = ".Two <0b0, 0b1>; .Three <0b0, 0b1, ()>; " +
      ".K [.apply {5};]; .Set {[.n 0b0; .apply_ {.x _; @n x};]};";

    it("is asked what applying it does, written in place or held by a name (spec a32/01, 9.3)", () => {
      asked(given, ".a Two, .c Three", [
        ["([.apply {5};] a) = 5", "<>"],
        ["(K a) = 5", "<>"],
        [".J [.apply {5};]; (J a) = 5", "<>"],
        // An object never sees nil, and this one may be handed it.
        ["(K c) = 5", SOME],
      ]);
    });

    it("writes a marked name, and answers another object for an unmarked one", () => {
      asked(given, ".a Two, .c Three", [
        [".k_ (Set ()); k_ a; (k_ .n) = a", "<>"],
        [".k (Set ()); k a; (k .n) = 0b0", "<>"],
        [".k (Set ()); ((k a) .n) = a", "<>"],
      ]);
    });
  });

  describe("a fold into an object (spec a31/09)", () => {
    const FOLD = `.Two <0b0, 0b1>; .Pairs <.?+ {(_ & {_ ~ Two}) = (_ & {<>})};>;
.Or {[.n 0b0; .apply_ {.x _; @n (n +| x)};]};
.Last {[.n 0b0; .apply_ {.x _; @n x};]};
.Xor {[.n 0b0; .m 0b1; .apply_ {.x _; @n (n +^ x); @m (m +^ x)};]};
`;

    it("is settled by the empty list and one more element", () => {
      asked(FOLD, ".xs Pairs, .ys Pairs", [
        ["(((xs & {_}) | (Or ())).n) ~ Two", "<>"],
        ["(((xs & {0b0}) | (Or ())).n) = 0b0", "<>"],
        ["(((xs & {0b0}) | (Or ())).n) = 0b1", "()"],
        ["(((xs & {_}) | (Or ())).n) = 0b0", SOME],
        [
          "((((xs & {_}) | (Or ())).n) = 0b0) = ((xs & {_}) = (xs & {0b0}))",
          "<>",
        ],
      ]);
    });

    it("may rest on what the claim does not mention", () => {
      asked(FOLD, ".xs Pairs, .ys Pairs", [
        [".o ((xs & {_}) | (Xor ())); (o .n) = (o .m)", "()"],
        [".o ((xs & {_}) | (Xor ())); ((o .n) +^ (o .m)) = 0b1", "<>"],
      ]);
    });

    it("may be of a list with known elements at its end", () => {
      asked(FOLD, ".xs Pairs, .ys Pairs", [
        ["((((xs & {_}) + [0b1]) | (Last ())).n) = 0b1", "<>"],
        ["(((((xs & {_}) + [0b1]) + [0b0]) | (Last ())).n) = 0b1", "()"],
        ["((((xs & {_}) + [0b1]) & {_.!}) | (Last ())).n = 0b0", "<>"],
        ["((xs & {_}) + [0b1]) = ((xs & {_}) + [0b0])", "()"],
        ["((xs & {_}) + [0b1]) = ((xs & {(_.!).!}) + [0b1])", "<>"],
        ["((xs & {_}) + [0b1]) = ((ys & {_}) + [0b1])", SOME],
        [
          "((((xs & {_}) + [0b1]) |&| ((xs & {_}) + [0b0])) & (.x, .y)^{x +^ y}) = ((xs & {0b0}) + [0b1])",
          "<>",
        ],
        [
          "((((xs & {_}) + [0b1]) |&| (xs & {_})) & (.x, .y)^{x +^ y}) = (xs & {0b0})",
          "<>",
        ],
        ["(((xs & {_}) + [0b1]) |&| (ys & {_})) = []", SOME],
      ]);
    });

    it("skips nil, which an object never sees", () => {
      asked(
        `${FOLD} .Three <0b0, 0b1, ()>; .Loose <.?+ {(_ & {_ ~ Three}) = (_ & {<>})};>;`,
        ".xs Pairs, .ys Pairs, .zs Loose",
        [
          ["(((zs & {_}) | (Or ())).n) ~ Two", "<>"],
          ["(((zs & {()}) | (Last ())).n) = 0b0", "<>"],
          // Appending nil appends nothing.
          ["(((zs & {_}) + [()]) | (Last ())).n = 0b0", SOME],
        ],
      );
    });

    it("is not settled when a law is about more than each element", () => {
      const law = (body: string): string =>
        `${FOLD} .Odd <.?+ ${body};>; .os Odd;`;
      for (const body of ["{_ = [0b1]}", "{(_ = []) = ()}", "{_ .# = 2}"]) {
        asked(law(body), ".os Odd", [[
          "(((os & {_}) | (Or ())).n) ~ Two",
          OPEN,
        ]]);
      }
      // Nor by a law that folds, which speaks of one list at a time.
      asked(law("{(((_ & {_}) | (Or ())).n) = 0b0}"), ".os Odd", [
        ["(((os & {_}) | (Or ())).n) = 0b0", OPEN],
      ]);
    });

    it("is of the object an unmarked name holds, which no fold writes", () => {
      asked(FOLD, ".xs Pairs, .ys Pairs", [
        [".o (Or ()); (((xs & {_}) | o).n) ~ Two", "<>"],
        [".o (Or ()); ((((xs & {_}) + [0b1]) | o).n) = 0b1", "<>"],
        // The name holds what it held.
        [".o (Or ()); (xs & {_}) | o; (o .n) = 0b0", "<>"],
        [".o (Or ()); ((xs & {_}) + [0b1]) | o; (o .n) = 0b0", "<>"],
        [".o (Or ()); .r ((xs & {_}) | o); (r .n) = (o .n)", SOME],
        [".o (Or ()); .r ((xs & {0b0}) | o); (r .n) = (o .n)", "<>"],
      ]);
    });

    it("is not settled into a marked name of the scope around the claim", () => {
      asked(`${FOLD} .o_ (Or ());`, ".xs Pairs, .ys Pairs", [
        ["(xs & {_}) | o_; (o_ .n) = 0b0", OPEN],
        ["((xs & {_}) + [0b1]) | o_; (o_ .n) = 0b0", OPEN],
      ]);
    });

    it("is of another object when a group withholds the write", () => {
      // `[0b1] | (o_); o_.n` is `0b0`: the name holds what it held.
      asked(FOLD, ".xs Pairs, .ys Pairs", [
        [".o_ (Or ()); ((xs & {_}) + [0b1]) | (o_); (o_ .n) = 0b0", "<>"],
        [".o_ (Or ()); ((xs & {_}) + [0b1]) | (o_); (o_ .n) = 0b1", "()"],
      ]);
    });

    it("is not settled by a step it cannot follow", () => {
      asked(
        `${FOLD} .seen_ 0b0;
.Grow {[.l []; .apply_ {.x _; @l (l + [x])};]};
.Tell {[.n 0b0; .apply_ {.x _; @seen x; @n 0b0};]};
.Hit {[.n 0b0; .apply_ {.x _; (x = 0b1) ? {@n 0b1} : {@n 0b0}};]};
.Other {[.n 0b0; .apply {5};]};
.Swap {[.n 0b0; .apply {[.n 0b0; .apply {_};]};]};
.Method {[.n 0b0; .f {_}; .apply_ {.x _; @f {x}};]};
.Fail {[.n 0b0; .apply_ {.x _; @n (1 / 0)};]};`,
        ".xs Pairs, .ys Pairs",
        [
          ["(((xs & {_}) | (Grow ())).l) = []", SOME],
          ["(((xs & {_}) | (Tell ())).n) = 0b0", OPEN],
          // Only one way is taken, and each writes (spec a31/08a).
          ["(((xs & {_}) | (Hit ())).n) = 0b0", SOME],
          ["((xs & {_}) | (Other ())) = 5", SOME],
          ["(((xs & {_}) | (Swap ())).n) = 0b0", OPEN],
          ["(((xs & {_}) | (Method ())).n) = 0b0", OPEN],
          ["(((xs & {_}) | (Fail ())).n) = 0b0", OPEN],
          ["((xs & {_}) | 0) = 0", SOME],
          // A name may hold code, and folding code runs it.
          ["((xs | (Or ())).n) ~ Two", OPEN],
          // The fold writes what a marked name holds, whatever the list ends in.
          [".o_ (Or ()); (xs & {_}) | o_; (o_ .n) = 0b0", SOME],
          [".o_ (Or ()); ((xs & {_}) + [0b1]) | o_; (o_ .n) = 0b0", OPEN],
          [".o_ (Or ()); ((xs & {_}) + [0b1]) | o_; (o_ .n) = 0b1", OPEN],
          // The fold reaches the name through a closure, and through a map.
          [
            ".o_ (Or ()); .f {_ | o_}; f ((xs & {_}) + [0b1]); (o_ .n) = 0b0",
            OPEN,
          ],
          [
            ".o_ (Or ()); [(xs & {_}) + [0b1]] & {_ | o_}; (o_ .n) = 0b0",
            OPEN,
          ],
          // A fold for each element is another list each time.
          ["(xs & {((ys & {_}) | (Or ())).n}) = (xs & {0b0})", SOME],
          // Two lists have two lengths.
          [
            "(((xs & {_}) | (Or ())).n) = (((ys & {_}) | (Or ())).n)",
            SOME,
          ],
        ],
      );
    });

    it("does not take a whole list's answer for a shorter one's", () => {
      asked(FOLD, ".xs Pairs, .ys Pairs", [[
        ".s (((xs & {_}) | (Or ())).n); ((xs & {s}) = (xs & {_})) = (s = 0b0)",
        SOME,
      ]]);
    });
  });

  describe("what has no rule", () => {
    it("is not settled, whatever is asked of the name", () => {
      asked(`${FLIP} ${SIDE}`, ".a Side, .k Flip", [
        ["a + 1 = a", SOME],
        ["a .# = 1", SOME],
        ["(a $! 5) = a", OPEN],
        ["[1] a = [1, a]", OPEN],
        ["“” a = “a”", OPEN],
        ["(a | 0) = a", OPEN],
        ["(a == a)", OPEN],
        ["(a ? 1 : 2) = 1", SOME],
        ["a.nosuch = 1", OPEN],
        ["(a ~ <{_ = 1}>) = <>", OPEN],
        ["([a] & {_ ~ Side}) = [<>]", "<>"],
        ["(a & {_}) = [a]", SOME],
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
        ["(a : 5) = a", "<>"],
        ["([a, 1] ~ Side)", OPEN],
        ["{.x a; x} ()", SOME],
      ]);
    });

    it("is not settled by a law that cannot be read", () => {
      asked(
        `${FLIP} .Sized <.?+ [{_ .# = 1}, {_ = (_.!).!}];>;`,
        ".a Sized, .b Flip",
        [
          ["a = (a.!).!", "<>"],
          ["(b ~ Sized) = (b ~ Sized)", OPEN],
          ["(a.!) ~ Sized", OPEN],
        ],
      );
    });

    it("is not settled by what may not be run, or not once, and writes", () => {
      asked(ROOM, ".p Room, .s Side, .t Side", [
        [".k 0b0; (s = t) ? {@k 0b1}; k = 0b1", SOME],
        [".k 0b0; (s = t) ? {@k 0b1} : {@k 0b0}; k = 0b0", SOME],
        [".k 0b0; ((s = t) ? {[1]} : {[2]}) & {@k 0b1}; k = 0b1", OPEN],
        [".k 0b0; p & {@k 0b1}; k = 0b1", SOME],
        // What it makes itself, it may write.
        ["((s = t) ? {.k 0b0; @k 0b1; k} : {0b1}) = 0b1", "<>"],
        ["(p & {.k 0b0; @k 0b1; k}) = (p & {0b1})", "<>"],
      ]);
    });

    it("is not settled for lists that are paced differently", () => {
      asked(ROOM, ".p Room, .q Room", [
        ["(((p &|& q) |&| p) & {1}) = (((p &|& q) |&| p) & {1})", OPEN],
        ["((p |&| [1]) & {1}) = 5", OPEN],
        ["(p & {[_, {1}]}) = (p & {[_, {1}]})", "<>"],
        ["(p & {[_, {1}]}) = (p & {[_, {2}]})", SOME],
      ]);
    });
  });

  describe("a name asked whether it is of its own type (spec a32/01, 9.4)", () => {
    const sized = `${FLIP} .Sized <.?+ [{_ .# = 1}, {_ = (_.!).!}];>;`;

    it("is of it, though a law of the type cannot be read", () => {
      asked(sized, ".a Sized, .b Flip", [
        ["a ~ Sized", "<>"],
        ["(a ~ Sized) = <>", "<>"],
        ["((a ~ Sized) ? {0b1} : {0b0}) = 0b1", "<>"],
      ]);
    });

    it("as a signature already took it to be", () => {
      asked(`${sized} .f (.x Sized)^{<>};`, ".a Sized, .b Flip", [[
        "f a",
        "<>",
      ]]);
    });

    it("and nothing else is settled while the law is unread", () => {
      asked(sized, ".a Sized, .b Flip", [
        ["(a.!) ~ Sized", OPEN],
        ["b ~ Sized", SOME],
        ["[a] ~ Sized", OPEN],
        // A type written again is another type, to `~` as to a signature.
        ["a ~ <.?+ [{_ .# = 1}, {_ = (_.!).!}];>", OPEN],
      ]);
    });
  });

  describe("a list with nothing appended, and asked whether it is nil (spec a32/01, 9.5)", () => {
    const given =
      ".Two <0b0, 0b1>; .Pairs <.?+ {(_ & {_ ~ Two}) = (_ & {<>})};>;";

    it("is the list it was when nothing is appended", () => {
      asked(given, ".xs Pairs, .ys Pairs", [
        ["((xs & {_}) + []) = (xs & {_})", "<>"],
        ["(((xs & {_}) + []) + [0b1]) = ((xs & {_}) + [0b1])", "<>"],
        ["(((xs & {_}) + [0b1]) + []) = ((xs & {_}) + [0b1])", "<>"],
        ["(((xs |&| ys) & {_}) + []) = ((xs |&| ys) & {_})", "<>"],
      ]);
    });

    it("is never nil, so `:` does not run, and `?` runs unless it is empty", () => {
      asked(given, ".xs Pairs, .ys Pairs", [
        ["((xs & {_}) ? {1} : {2}) = 1", SOME],
        ["((xs & {_}) : {2}) = (xs & {_})", "<>"],
        ["(xs & {_}) = ()", "()"],
        ["((xs & {_}) + [0b1]) = ()", "()"],
        ["((xs &|& ys) ? {1} : {2}) = 1", SOME],
      ]);
    });

    it("is appended as an element, since it is not nil", () => {
      asked(given, ".xs Pairs, .ys Pairs", [
        [
          "((xs & {_}) + [ys & {_}]) = ((xs & {_}) + [ys & {_}])",
          "<>",
        ],
      ]);
    });

    it("is not the list it was when something is appended (spec a35/11)", () => {
      asked(given, ".xs Pairs, .ys Pairs", [
        ["((xs & {_}) + [0b1]) = (xs & {_})", "()"],
        ["((xs & {_}) + [0b1, 0b0]) = ((xs & {_}) + [0b1])", "()"],
        // What a name holds may be no list, and Bits do not append.
        ["(xs + []) = xs", OPEN],
      ]);
    });
  });
});

describe("evaluate: a claim about what a constructor makes (spec a31/18)", () => {
  const COIN = ".Coin (.mark <<>, []>)^{[.^ Coin; " +
    ".! {Coin ((mark = <>) ? [] : <>)}; " +
    ".- .t^{(mark = (t .0)) ? 0b0 : 0b1}; mark]};";
  const TWO = ".s <^Coin>, .t <^Coin>";

  it("rests on what the constructor says, and on no law", () => {
    asked(COIN, TWO, [
      ["s = s.!", "()"],
      ["s = s.!.!", "<>"],
      ["(s - s) = 0b0", "<>"],
      ["(s - s.!) = 0b1", "<>"],
      ["(s - t) = (t - s)", "<>"],
      ["(s.! - t.!) = (s - t)", "<>"],
      ["(s.! - t) = (s - t)", "()"],
      ["(s - t) ~ <0b0, 0b1>", "<>"],
      ["s ~ <^Coin>", "<>"],
      ["s = t", SOME],
      ["s = 7", "()"],
    ]);
  });

  it("is of what it makes, and not of all that has it for a parent", () => {
    expect(answer(
      `${COIN} .fake [.^ Coin; .- {42}; <>]; ` +
        "[fake ~ <^Coin>, fake - fake, {(s - s) = 0b0} ?~ (.s <^Coin>)]",
    )).toBe("[<>, 42, <>]");
  });

  it("is about no constructor that is missing (spec a31/20)", () => {
    const missing = "$!.name-missing .Cion";
    for (
      const schema of ["<^Cion>", "<[^Cion]>", "<(^ Cion)>", "<^Cion, 5>"]
    ) {
      expect(answer(schema)).toBe(missing);
      expect(answer(`{s = s} ?~ (.s ${schema})`)).toBe(missing);
      expect(answer(`[.^ Cion; 1] ~ ${schema}`)).toBe(missing);
    }
    // A signature is read before the name it is for is bound.
    expect(answer(".Nest (.inner <^Nest>)^{[.^ Nest; inner]}; Nest 5"))
      .toBe("(($!.name-missing .Nest); $!.name-missing .Nest)");
    // Any frame may be a parent.
    expect(answer("[.^ 5; 1] ~ <^5>")).toBe("<>");
  });

  it("is of a list of them", () => {
    asked(
      `${COIN} .Room <[^Coin]>; .flip {_ & {_.!}};
.diff (.p, .q)^{(p |&| q) & (.x, .y)^{x - y}};`,
      ".p Room, .q Room",
      [
        ["(diff [flip p, flip q]) = (diff [p, q])", "<>"],
        ["(diff [flip p, q]) = (diff [p, q])", SOME],
        ["(flip (flip p)) = p", "<>"],
        ["(flip p) ~ Room", "<>"],
        ["p ~ Room", "<>"],
        ["p = ()", "()"],
        ["p = []", SOME],
      ],
    );
  });

  it("is of a list of values, though Bits may have its schema too", () => {
    asked(".Bit <0b0, 0b1>; .Strip <[Bit]>;", ".xs Strip, .ys Strip", [
      ["(xs & {_.!.!}) = xs", "<>"],
      ["(xs &|& ys) ~ Strip", SOME],
      [
        "((xs &|& ys) & (.x, .y)^{x +^ y}) = ((xs &|& ys) & (.x, .y)^{y +^ x})",
        "<>",
      ],
    ]);
  });

  it("is not settled when a constructor cannot say what it makes", () => {
    const about = (given: string): void =>
      asked(given, ".s <^C>", [["s = s", OPEN]]);
    // It is no closure, one of its arguments has a default, and it answers
    // something of another parent.
    about(".C [1];");
    about(".C (.m <0b0, 0b1>, .n 5)^{[.^ C; m, n]};");
    about(".C (.m <0b0, 0b1>)^{[m]};");
  });

  it("is not settled for a list of lists, or of a test", () => {
    asked(".Bit <0b0, 0b1>;", ".s <[<[Bit]>]>", [["(s & {_}) = s", OPEN]]);
    asked("", ".s <[{_ .> 5}]>", [["(s & {_}) = (s & {7})", OPEN]]);
    // Nor of what is made from a list, alone or with something else.
    const box = (names: string): string =>
      `.Box (.items <[<0, 1>]>${names})^{[.^ Box; items]};`;
    asked(box(""), ".s <[^Box]>", [["s = s", OPEN], ["s = []", SOME]]);
    asked(box(", .n <0, 1>"), ".s <[^Box]>", [["s = s", OPEN]]);
    asked(box(""), ".s <^Box>", [["s = s", "<>"]]);
  });

  it("is of a list that has nothing but elements (spec a31/19)", () => {
    // Mapping drops `.foo`, so a claim that forgot it would be wrong.
    expect(answer(
      ".L <[<0, 1>]>; .v [.foo 1; 0]; " +
        "[v ~ L, [0] ~ L, (v & {_}) = v, {(s & {_}) = s} ?~ (.s L)]",
    )).toBe("[(), <>, (), <>]");
    expect(answer(`${COIN} (Coin <>) ~ <[<<>, []>]>`)).toBe("()");
  });
});

describe("evaluate: a claim about a count (spec a35/11, a35/11c)", () => {
  const COUNTS = `.B (0b0.<>); .C (0c0.<>); .Bit <0b0, 0b1>;
.mul (.xs, .ys)^{(xs &|& ys) & (.x, .y)^{x +^ y} | 0b};
.tally (.xs, .x)^{(xs |& {_ = x}).#};
.sides {[(tally [_, 0b0]), (tally [_, 0b1])]};
.value {.s (sides _); (s .0) - (s .1)};
.counted (.a, .b)^{
  [(a .0 * (b .0)) + (a .1 * (b .1)), (a .0 * (b .1)) + (a .1 * (b .0))]
};`;
  const THREE = ".xs <B>, .ys <B>, .zs <B>";

  it("adds for what is joined, and multiplies for pairs", () => {
    asked(COUNTS, THREE, [
      ["(xs + ys).# = (xs.# + (ys.#))", "<>"],
      ["(xs + ys).# = (ys + xs).#", "<>"],
      ["(xs + 0b01).# = (xs.# + 2)", "<>"],
      ["(mul [xs, ys]).# = (xs.# * (ys.#))", "<>"],
      ["(mul [xs, ys + zs]).# = ((mul [xs, ys]).# + ((mul [xs, zs]).#))", "<>"],
      ["(xs & {_.!}).# = (xs.#)", "<>"],
      ["(xs + 0b1).# = (xs.#)", "()"],
      ["(xs + xs).# = 3", "()"],
      ["(xs + xs).# = 2", SOME],
      ["(xs + ys).# = (xs.# * (ys.#))", SOME],
      ["(xs + ys).# = (xs.#)", SOME],
      ["xs.# = (ys.#)", SOME],
      // As many pairs as the shorter has, and as many bits as the longer.
      ["(xs |&| ys).# = (xs.#)", SOME],
      ["(xs +^ ys).# = (xs.#)", SOME],
    ]);
  });

  it("is a sum over the kinds of piece, of how often each occurs", () => {
    asked(COUNTS, THREE, [
      ["(((sides xs) .0) + ((sides xs) .1)) = (xs.#)", "<>"],
      ["(sides (xs.!)) = [(sides xs) .1, (sides xs) .0]", "<>"],
      ["(sides (xs + ys)) = (sides (ys + xs))", "<>"],
      ["(sides (mul [xs, ys])) = (sides (mul [ys, xs]))", "<>"],
      ["(sides (mul [xs, ys])) = (counted [sides xs, sides ys])", "<>"],
      [
        "(sides (mul [mul [xs, ys], zs])) = (sides (mul [xs, mul [ys, zs]]))",
        "<>",
      ],
      ["(value (xs + (ys.!))) = ((value xs) - (value ys))", "<>"],
      ["(value (mul [xs, ys])) = ((value xs) * (value ys))", "<>"],
      ["(value (xs + (xs.!))) = 0", "<>"],
      ["(-(value xs)) = (value (xs.!))", "<>"],
      ["((value xs) = (value ys)) = ((value (xs + (ys.!))) = 0)", "<>"],
      ["(value (xs + 0b0)) = (value xs)", "()"],
      ["(value xs) = (xs.#)", SOME],
      ["(sides xs) = (sides (xs.!))", SOME],
      ["(sides (mul [xs, ys])) = (sides (xs + ys))", SOME],
      // A Denum is not the row, since the order is forgotten.
      ["((sides xs) = (sides ys)) = (xs = ys)", SOME],
    ]);
    asked(COUNTS, ".xs <C>, .ys <C>", [
      [
        "(0c0123 & {tally [xs + ys, _]}) = (0c0123 & {tally [ys + xs, _]})",
        "<>",
      ],
      [
        "((xs |& {_ ~ <0c0, 0c1>}).# + ((xs |& {_ ~ <0c2, 0c3>}).#)) = (xs.#)",
        "<>",
      ],
      [
        "((xs |& {_ ~ <0c0, 0c1>}).# + ((xs |& {_ ~ <0c1, 0c2>}).#)) = (xs.#)",
        SOME,
      ],
    ]);
  });

  // #729: a Denum is resolved before it is multiplied, and not after.
  it("multiplies integers many times over", () => {
    const four = ".as <B>, .bs <B>, .cs <B>, .ds <B>";
    const given =
      ".s ((value (as + bs)) + (value (cs + ds))); .t ((s * s) * s);";
    asked(COUNTS, four, [
      [`${given} (t * t) = ((s * t) * (s * s))`, "<>"],
      [`${given} (t * t) = ((s * t) * (s * t))`, SOME],
      [`${given} ((t * t) + 1) = (t * t)`, "()"],
      // Even, and so never 1.
      [`${given} ((t * 2) + 1) = 0`, "()"],
      [`${given} ((s * s) + 1) = 0`, OPEN],
    ]);
  });

  it("does not depend on an order, where the order is not known", () => {
    asked(COUNTS, THREE, [
      [
        "(sides (mul [zs, xs + ys])) = (sides ((mul [zs, xs]) + (mul [zs, ys])))",
        "<>",
      ],
      [
        "(sides (mul [xs + zs, xs + ys])) = (sides (mul [xs + ys, xs + zs]))",
        "<>",
      ],
      ["(mul [zs, xs + ys]) ~ <B>", "<>"],
      ["(mul [zs, xs + ys]) = ((mul [zs, xs]) + (mul [zs, ys]))", SOME],
      // Two orders that are not known are not one order.
      ["(mul [zs, xs + ys]) = (mul [zs, ys + xs])", SOME],
      ["((mul [zs, xs + ys]) +^ (mul [zs, xs + ys])) = 0b", SOME],
    ]);
  });

  it("is of a list too, and of one whose elements are not listed", () => {
    const LISTS = `${COUNTS} .Law <.?+ [{_ = (_.!).!}];>;`;
    asked(LISTS, ".ps <[Bit]>, .qs <[Law]>, .rs <[Law]>", [
      ["(ps & {_}).# = (ps.#)", "<>"],
      ["((ps |& {_ = 0b0}).# + ((ps |& {_ = 0b1}).#)) = (ps.#)", "<>"],
      ["(qs &|& rs).# = (rs.# * (qs.#))", "<>"],
      ["(qs |& {<>}).# = (qs.#)", "<>"],
      ["(qs |& {()}).# = 0", "<>"],
      // What lists no value is not said to have none.
      ["qs.# = 0", SOME],
      ["(qs |& {_ = <>}).# = (qs.#)", SOME],
    ]);
  });

  it("is of one of several lists, which each is asked of", () => {
    const one = "((bit = 0b0) ? {ps} : {[0b1]})";
    asked(COUNTS, ".ps <[Bit]>, .bit Bit, .xs <B>", [
      // Fridaay's, from the review of #723: it was a TypeError.
      [`((${one} |& {<>}).#) = 1`, SOME],
      [`((${one} |& {<>}).#) = (${one}.#)`, "<>"],
      [`((${one} |& {()}).#) = 0`, "<>"],
      [
        `((${one} |& {_ = 0b1}).#) = ((bit = 0b0) ? {tally [ps, 0b1]} : {1})`,
        "<>",
      ],
      ["((((bit = 0b0) ? {xs} : {0b01}) |& {_ = 0b1}).#) = 1", SOME],
      ["(((bit = 0b0) ? {ps} : {()}) |& {<>}).# = (ps.#)", SOME],
    ]);
  });

  it("is worked out with one of several numbers", () => {
    const one = "((bit = 0b0) ? {1} : {2})";
    asked(COUNTS, ".bit Bit, .xs <B>", [
      [`(xs.# + ${one}) = (${one} + (xs.#))`, "<>"],
      [`(xs.# + ${one}) = (xs.#)`, "()"],
      [`(xs.# * ((bit = 0b0) ? {0} : {2})) = 0`, SOME],
      // The error is the claim's own, or one that a list keeps.
      ["xs.# = ((bit = 0b0) ? {xs.#} : {nosuch 1})", "<>"],
      ["[xs.# = ((bit = 0b0) ? {xs.#} : {nosuch 1})] = [<>]", SOME],
    ]);
  });

  it("is a number: not nil, not a no, and of no type that is asked", () => {
    asked(COUNTS, THREE, [
      ["xs.# = ()", "()"],
      ["(xs.# ? {1} : {2}) = 1", "<>"],
      ["(xs.# : {2}) = (xs.#)", "<>"],
      ["xs.# ~ <0, 1>", SOME],
      ["((xs.#).!) = (xs.#)", OPEN],
      ["(xs.# / 2) = (xs.# / 2)", OPEN],
    ]);
    expect(answer(`${COUNTS} {xs.# + 1} ?~ (.xs <B>)`)).toContain(
      "$!.type-error",
    );
  });

  it("is not of what a law says, nor of a list that keeps an error", () => {
    // `1 +^ 0b1` errors, and the list keeps that as an element.
    asked(".Odds <[<0b0, 1>]>;", ".os Odds", [
      ["(os & {_ +^ 0b1}).# = (os.#)", OPEN],
      ["(os |& {(_ +^ 0b1) = 0b1}).# = (os.#)", OPEN],
      // One test that errors is the whole answer, though both sides are alike.
      ["[(os |& {(_ +^ 0b1) = (_ +^ 0b1)}).#] = [os.#]", SOME],
    ]);
    // A law is read of any one value, and not of how many it has in it.
    asked(".Sized <.?+ [{_ .# = 1}];>;", ".s Sized", [["s.# = 1", OPEN]]);
  });
});

describe("evaluate: a claim about a row of Bits (spec a35/02, a35/02b)", () => {
  const ROWS = `.B (0b0.<>); .C (0c0.<>); .Bit <0b0, 0b1>; .Strip <[Bit]>;
.multiply (.xs, .ys)^{(xs &|& ys) & (.x, .y)^{x +^ y}};
.mul (.xs, .ys)^{(multiply [xs, ys]) | 0b};`;
  /** The Hotel tutorial's Cayley rule, and what it is claimed to keep. */
  const HOTEL = `${ROWS}
.Walk {[
  .turns 0b0; .swapped 0b0; .left-away 0b0; .right-away 0b0;
  .apply_ (.i, .j)^{
    .t turns; .s swapped; .l left-away; .r right-away;
    @turns ((i +& (j +^ r)) +^ ((j = 0b1) ? s : t));
    @swapped ((j +& (i +^ l)) +^ ((i = 0b1) ? t : s));
    @left-away (l +| i);
    @right-away (r +| j)
  }
]};
.cayley (.x, .y)^{((x |&| y) | (Walk ())).turns};
.still (.p, .q)^{0b0};
.home {_ & {0b0}};
.newer {(_ & {_}) + [0b1]};
.alone (.law, .r)^{.e (newer (home r)); (law [e, e]) = 0b1};
.older {(_ & {_}) + [0b0]};
.lefts {_ & {_ .0}};
.rights {_ & {_ .1}};
.heredity (.law, .ps)^{.p (lefts ps); .q (rights ps);
  (law [older p, older q]) = (law [p, q])
};
.close {.ps _; .h (home ps);
  (((lefts ps) = h) : ((rights ps) = h)) : ((lefts ps) = (rights ps))
};
.order (.law, .ps)^{.p (lefts ps); .q (rights ps);
  ((law [p, q]) = (law [q, p])) = (close ps)
};`;

  it("is of a row with no length, each piece one of its grain's", () => {
    asked(ROWS, ".xs <B>, .ys <B>", [
      ["(xs & {_ ~ Bit}) = (xs & {<>})", "<>"],
      ["(xs & {_ ~ <B>}) = (xs & {<>})", "<>"],
      ["(xs & {_ = _.!}) = (xs & {()})", "<>"],
      ["(multiply [xs, ys]) ~ Strip", "<>"],
      ["(multiply [xs & {_.!}, ys & {_.!}]) = (multiply [xs, ys])", "<>"],
      // The control: one row exchanged is another product, but for no pieces.
      ["(multiply [xs & {_.!}, ys]) = (multiply [xs, ys])", SOME],
    ]);
    asked(ROWS, ".xs <C>", [
      ["(xs & {_ ~ <0c0, 0c1, 0c2, 0c3>}) = (xs & {<>})", "<>"],
      ["(xs & {_ ~ <C>}) = (xs & {<>})", "<>"],
      ["(xs & {_ ~ <0c0, 0c1, 0c2>}) = (xs & {<>})", SOME],
      ["(xs & {(_.!).!}) = (xs & {_})", "<>"],
    ]);
    asked(ROWS, ".xs <0x0.<>>", [["(xs & {(_.!).!}) = (xs & {_})", "<>"]]);
  });

  it("is of its own type, and of no other grain's", () => {
    asked(ROWS, ".xs <B>, .ys <C>", [
      ["xs ~ <B>", "<>"],
      ["xs ~ <C>", "()"],
      ["ys ~ <C>", "<>"],
      ["(xs.!) ~ <B>", "<>"],
      // One bit is a row, and a value that `Bit` lists.
      ["xs ~ Bit", SOME],
    ]);
  });

  it("is not the list of its pieces, and is not nil", () => {
    asked(ROWS, ".xs <B>, .ys Strip", [
      ["(xs & {_}) = xs", "()"],
      ["xs = [xs]", "()"],
      ["xs = ys", "()"],
      ["xs = ()", "()"],
      ["(xs ? {0b1} : {0b0}) = 0b1", "<>"],
      // A name of `<[T]>` is a list and not Bits (spec a31/18).
      ["ys ~ <B>", "()"],
      ["(xs & {_}) ~ <B>", "()"],
    ]);
  });

  it("has an opposite, which is the row of its pieces' opposites", () => {
    asked(ROWS, ".xs <B>, .ys <C>", [
      ["xs.!.! = xs", "<>"],
      ["ys.!.! = ys", "<>"],
      ["((xs & {_.!}) | 0b) = (xs.!)", "<>"],
      // So of the empty row, and of no other.
      ["xs.! = xs", SOME],
    ]);
  });

  it("is the fold of its pieces into the empty row of its grain", () => {
    asked(ROWS, ".xs <B>, .ys <B>, .zs Strip, .ws <C>", [
      ["((xs & {_}) | 0b) = xs", "<>"],
      ["((ws & {_}) | 0c) = ws", "<>"],
      ["(xs | 0b) = xs", "<>"],
      ["(mul [xs, ys]) ~ <B>", "<>"],
      ["(mul [xs.!, ys.!]) = (mul [xs, ys])", "<>"],
      ["(zs | 0b) ~ <B>", "<>"],
      ["((zs | 0b) & {_}) = zs", "<>"],
      // Folded into a row of another grain, or one that is not empty, it is
      // another row. It is of the grain it is folded into (#717), so there is
      // no example of a `B`.
      ["((xs & {_}) | 0c) ~ <B>", OPEN],
      ["(xs | 0b1) = xs", OPEN],
    ]);
  });

  it("is worked on bit by bit, with another row or with one bit", () => {
    asked(ROWS, ".xs <B>, .ys <B>, .ws <C>", [
      ["(xs +^ ys) = (ys +^ xs)", "<>"],
      ["(xs +& ys) = (ys +& xs)", "<>"],
      ["(xs +^ xs) = (xs +& (xs.!))", "<>"],
      ["(xs +^ 0b1) = (xs.!)", "<>"],
      ["(0b1 +^ ws) = (ws.!)", "<>"],
      ["(ws +^ ws.!) = (ws +| ws.!)", "<>"],
      ["(xs +^ ys) = xs", SOME],
      // Rows of two grains are worked on where they are as wide.
      ["(xs +^ ws) = (ws +^ xs)", OPEN],
    ]);
  });

  // One bit is spread over every bit of the other row, so the answer is as
  // long as the longer row. A zip is as long as the shorter.
  it("is not zipped with a row of one bit, which is spread over it", () => {
    const zipped = "((xs |&| ys) & (.x, .y)^{x +^ y})";
    asked(ROWS, ".xs <B>, .ys <B>", [
      [`((xs +^ ys) & {_}) = ${zipped}`, SOME],
      [`(xs +^ ys) = (${zipped} | 0b)`, SOME],
    ]);
    expect(
      answer(
        `${ROWS} .f (.xs <B>, .ys <B>)^{(xs +^ ys) = (${zipped} | 0b)}; [f [0b01, 0b10], f [0b01, 0b1]]`,
      ),
    ).toBe("[<>, ()]");
    // At another grain no row is one bit, so two rows are as wide or error.
    asked(ROWS, ".xs <C>, .ys <C>", [
      [`(xs +^ ys) = (${zipped} | 0c)`, "<>"],
    ]);
  });

  it("is the row it is known to be, when its pieces are known", () => {
    asked(ROWS, ".xs <B>, .ys <C>", [
      ["((xs & {_}) = [0b0]) ? {[xs] = [0b0]} : {<>}", "<>"],
      ["((xs & {_}) = [0b0]) ? {xs ~ Bit} : {<>}", "<>"],
      ["xs = 0b01", SOME],
      // Bits are `=` whatever their grain, when they are as wide.
      ["xs = 0c1", SOME],
      ["ys = 0b0110", SOME],
      ["ys = 0b011", "()"],
    ]);
  });

  it("is itself inside a step, and at either side of a pairing", () => {
    asked(ROWS, ".xs <B>, .ys <B>, .ws <C>", [
      ["(xs & {ys +^ _}) = (xs & {_ +^ ys})", "<>"],
      ["(xs & {.o _; ys & {o +^ _}}) = (xs & {.o _; ys & {_ +^ o}})", "<>"],
      [
        "((xs &|& xs) & (.x, .y)^{ws +^ (x +^ y)}) = ((xs &|& xs) & (.x, .y)^{(y +^ x) +^ ws})",
        "<>",
      ],
      ["(((xs = ys) ? {0b0} : {0b1}) +^ xs) ~ <B>", "<>"],
      ["((xs & {(_ = 0b0) ? {0b1} : {0b0}}) | 0b) = (xs.!)", "<>"],
      ["((xs & {ys}) &|& xs) = ((xs & {ys.!.!}) &|& xs)", OPEN],
    ]);
  });

  it("may be a list made longer, folded", () => {
    const longer = "((zs + [0b1]) | 0b)";
    asked(ROWS, ".zs Strip", [
      [`${longer}.! = (((zs & {_.!}) + [0b0]) | 0b)`, "<>"],
      [`(${longer} & {_}) = (zs + [0b1])`, "<>"],
      [`(0b1 +^ ${longer}) = (${longer}.!)`, "<>"],
      // Two such rows are as wide, since they are in step throughout.
      [`(${longer} +^ ${longer}) = (((zs & {0b0}) + [0b0]) | 0b)`, "<>"],
      [`(${longer} +^ (zs | 0b)) = (zs | 0b)`, SOME],
    ]);
  });

  // Two rows of two widths error. Where that is the claim's own error, the
  // claim is not about them. Where a list or `$!` keeps it, a call answers.
  it("is not taken to be as wide as another where the error is kept (a35/02c)", () => {
    for (const type of ["<B>", "<C>"]) {
      asked(ROWS, `.xs ${type}, .ys ${type}, .zs Strip`, [
        ["(xs +^ ys) = (ys +^ xs)", "<>"],
        ["((xs +^ ys) & {_}) = ((ys +^ xs) & {_})", "<>"],
        ["((xs +^ ys).!) = ((xs.!) +^ ys)", "<>"],
        ["(xs & {xs +^ ys}) = (xs & {ys +^ xs})", SOME],
        ["(zs & {(xs +^ ys) = xs}) = (zs & {xs = (ys +^ xs)})", SOME],
        ["[xs +^ ys] = [ys +^ xs]", SOME],
        ["([0b1] + [xs +^ ys]) = ([0b1] + [ys +^ xs])", SOME],
        ["((xs +^ ys) $! {0b1}) = ((ys +^ xs) $! {0b0})", SOME],
        // One operator on the same rows errors alike, kept or not.
        ["(xs & {xs +^ ys}) = (xs & {xs +^ ys})", "<>"],
        // Always so, since the test errors first. That is not followed.
        ["((xs +^ ys) = (ys +^ xs)) ? {[xs +& ys] = [ys +& xs]}", OPEN],
      ]);
    }
    expect(
      answer(
        `${ROWS} .f (.xs <B>, .ys <B>)^{(xs & {xs +^ ys}) = (xs & {ys +^ xs})}; [f [0b01, 0b10], f [0b00, 0b011]]`,
      ),
    ).toBe("[<>, ()]");
  });

  it("gives rows as its examples, the shortest first", () => {
    expect(answer(`${ROWS} {xs = 0b0} ?~ (.xs <B>)`)).toBe(
      "$!.sometimes { xs = 0b0 } <> (.xs 0b0) () (.xs 0b)",
    );
    expect(answer(`${ROWS} {xs.! = xs} ?~ (.xs <C>)`)).toBe(
      "$!.sometimes { xs .! = xs } <> (.xs 0c) () (.xs 0c0)",
    );
    expect(answer(`${ROWS} {(xs & {_}) .# = 2} ?~ (.xs <B>)`)).toBe(
      "$!.sometimes { (xs & { _ }) .# = 2 } <> (.xs 0b00) () (.xs 0b)",
    );
  });

  // Two rows of grain 5 have 1024 pairs of pieces, and one has 32 examples of a
  // single piece (#715).
  it("is settled at grain 5 as at grain 4", () => {
    for (const [sigil, last] of [["0x", "0xf"], ["0v", "0vv"]]) {
      asked("", `.xs <${sigil}0.<>>, .ys <${sigil}0.<>>`, [
        ["xs.!.! = xs", "<>"],
        [`((xs & {_}) | ${sigil}) = xs`, "<>"],
        ["(xs & {_}) = xs", "()"],
        ["xs ~ <0c0.<>>", "()"],
        ["(xs +^ ys) = (ys +^ xs)", "<>"],
        ["((xs +& ys).!) = ((xs.!) +| (ys.!))", "<>"],
        ["(xs +^ ys) = xs", SOME],
      ]);
      expect(answer(`{xs = ${last}} ?~ (.xs <${sigil}.<>>)`)).toBe(
        `$!.sometimes { xs = ${last} } <> (.xs ${last}) () (.xs ${sigil})`,
      );
    }
  });

  it("settles what the Hotel claims of every strip", () => {
    asked(HOTEL, ".r <B>, .xs <B>, .ys <B>", [
      ["alone [cayley, r]", "<>"],
      ["alone [still, r]", "()"],
      ["heredity [cayley, xs |&| ys]", "<>"],
      ["order [cayley, xs |&| ys]", "<>"],
    ]);
  });

  // Spec a35/11: a row is the empty row, one bit, or two rows joined.
  it("is joined to another, piece after piece (spec a35/11)", () => {
    asked(ROWS, ".xs <B>, .ys <B>, .zs <B>", [
      ["(xs + ys) ~ <B>", "<>"],
      ["(xs + (ys + zs)) = ((xs + ys) + zs)", "<>"],
      ["[xs + 0b, 0b + xs] = [xs, xs]", "<>"],
      ["(xs + 0b1) = xs", "()"],
      ["(xs + 0b01) = (ys + 0b10)", "()"],
      ["((xs + ys) = (xs + zs)) = (ys = zs)", "<>"],
      ["((ys + xs) = (zs + xs)) = (ys = zs)", "<>"],
      ["((xs + ys) = 0b) = ((xs = 0b) ? {ys = 0b} : {()})", "<>"],
      ["(xs + ys) = (ys + xs)", SOME],
      ["(xs + ys) = xs", SOME],
    ]);
    asked(ROWS, ".a Bit, .b Bit, .xs <B>, .ws <C>", [
      ["(a + b) ~ <B>", "<>"],
      ["((a + b).!) = ((a.!) + (b.!))", "<>"],
      ["(a + b) = (b + a)", SOME],
      ["(ws + ws) ~ <C>", "<>"],
      // Bits of two grains are cut again when they are joined.
      ["(xs + ws) ~ <B>", OPEN],
    ]);
  });

  it("is worked on part by part when it is joined", () => {
    asked(ROWS, ".xs <B>, .ys <B>, .zs <B>", [
      ["((xs + ys).!) = ((xs.!) + (ys.!))", "<>"],
      ["((xs + ys) & {_}) = ((xs & {_}) + (ys & {_}))", "<>"],
      ["(0b1 +^ (xs + ys)) = ((xs + ys).!)", "<>"],
      ["((xs + ys) +^ (xs + ys)) = (((xs + ys) & {0b0}) | 0b)", "<>"],
      // Not in step, so nothing says which pieces meet.
      ["((xs + ys) +^ (ys + xs)) ~ <B>", OPEN],
      ["((xs + ys) |&| (xs + ys)) = ((xs |&| xs) + (ys |&| ys))", "<>"],
      ["((xs + ys) |&| zs) = ((xs + ys) |&| zs)", OPEN],
    ]);
  });

  it("is multiplied as its first row is built (spec a35/11)", () => {
    asked(ROWS, ".xs <B>, .ys <B>, .zs <B>", [
      ["[mul [0b0, ys], mul [0b1, ys]] = [ys, ys.!]", "<>"],
      ["(mul [xs, 0b0]) = xs", "<>"],
      ["[mul [0b, ys], mul [xs, 0b]] = [0b, 0b]", "<>"],
      ["(mul [xs + zs, ys]) = ((mul [xs, ys]) + (mul [zs, ys]))", "<>"],
      ["((xs & {_ +^ ys}) | 0b) = (mul [xs, ys])", "<>"],
      ["((ys & {_ +^ xs}) | 0b) = (mul [xs, ys])", SOME],
      // Joined on the right, the bits come in another order.
      ["(mul [ys, xs + zs]) = ((mul [ys, xs]) + (mul [ys, zs]))", SOME],
      // One list for each element is not one source for them all.
      ["(((xs &|& ys) & {(_ | 0b)}) | 0b) ~ <B>", OPEN],
    ]);
  });

  it("is folded into an object piece by piece", () => {
    asked(
      `${ROWS} .Sum {[.n 0b0; .apply_ {.b _; @n (n +^ b);}]};`,
      ".xs <B>, .ys <B>",
      [
        ["((xs & {_}) | (Sum ())).n = (xs | (Sum ())).n", "<>"],
        ["((xs.!) | (Sum ())).n = (xs | (Sum ())).n", SOME],
        // The second fold starts where the first ended, which no rule follows.
        ["((xs + ys) | (Sum ())).n = ((ys + xs) | (Sum ())).n", OPEN],
        // Known elements before the list are a part of where the fold starts.
        ["((0b11 + xs) | (Sum ())).n = (xs | (Sum ())).n", "<>"],
        ["((0b1 + xs) | (Sum ())).n = (xs | (Sum ())).n", "()"],
      ],
    );
  });

  it("leaves bytes to no rule, and an order that is not known", () => {
    asked(ROWS, ".xs <0b0.<>>, .ys <0b0.<>>, .zs <0b0.<>>", [
      ["(mul [zs, xs + ys]) = (mul [zs, xs + ys])", OPEN],
    ]);
    asked("", ".xs <\\00\\.<>>", [
      ["(xs & {_}) = (xs & {_})", "<>"],
      ["xs.!.! = xs", OPEN],
      ["(xs + xs) = (xs + xs)", OPEN],
    ]);
  });
});

describe("evaluate: a claim whose operators may error (spec a35/02d, #714)", () => {
  const GIVEN = ".Two <0b0, 0b1>; .Twos <[Two]>; .Odds <[<0b0, 1>]>;";

  it("is about the values for which something keeps the error", () => {
    asked(GIVEN, ".n Two, .xs Twos", [
      // `+|` of a bit and `<>` always errors, and the list keeps it.
      ["[((n +| <>) = n) ? 0b0 : 0b0] = [0b0]", OPEN],
      ["(xs & {((_ +| <>) = _) ? 0b0 : 0b0}) = (xs & {0b0})", SOME],
      ["[(n +| <>) = (n +| <>)] = [<>]", OPEN],
      // The error is the claim's own, so no call denies it.
      ["(((n +| <>) = n) ? 0b0 : 0b0) = 0b0", "<>"],
      [
        "((xs & {((_ +| <>) = _) ? 0b0 : 0b0}) | 0b) = ((xs & {0b0}) | 0b)",
        "<>",
      ],
      // The same fold, kept by a list, is not the claim's own.
      [
        "[(xs & {((_ +| <>) = _) ? 0b0 : 0b0}) | 0b] = [(xs & {0b0}) | 0b]",
        SOME,
      ],
    ]);
  });

  it("is so where both sides keep the same error", () => {
    asked(GIVEN, ".n Two, .m, .xs Twos, .ys Odds", [
      ["[n +| m] = [n +| m]", "<>"],
      ["[n +| m] = [m +| n]", SOME],
      ["(ys & {_ +^ 0b1}) = (ys & {_ +^ 0b1})", "<>"],
      ["((ys & {_ +^ 0b1}) & {[_]}) = (ys & {[_ +^ 0b1]})", "<>"],
      ["(ys & {.o _; xs & {o +^ _}}) = (ys & {.o _; xs & {o +^ _}})", "<>"],
      ["((ys & {_ +^ 0b1}) + [n]) = ((ys & {_ +^ 0b1}) + [n.!])", "()"],
    ]);
  });

  it("is settled as before where no operator can error", () => {
    asked(GIVEN, ".n Two, .m Two, .xs Twos", [
      ["[n +^ m] = [m +^ n]", "<>"],
      ["(xs & {_ +^ n}) = (xs & {n +^ _})", "<>"],
      ["(xs & {(_ +^ n) = _}) = (xs & {n = 0b0})", "<>"],
    ]);
    // A law says that two sides differ by a bit, for any two.
    asked(SIDE, ".a Side, .b Side", [["[a - b] = [b - a]", "<>"]]);
  });

  it("is settled by what a fold keeps so, though its state is a list", () => {
    const fold =
      `${GIVEN} .Odd {[.st [0b0, 0b0]; .apply_ {.x _; .s (st .0); .t (st .1); @st [s +^ x, t +| x]}]};`;
    asked(fold, ".xs Twos", [
      ["[(((xs & {_}) | (Odd ())).st .0) ~ Two] = [<>]", "<>"],
      ["((((xs & {_}) + [0b1]) | (Odd ())).st .1) = 0b1", "<>"],
    ]);
  });

  it("takes the errors of two folds for two errors", () => {
    const fold = ".S <0b0, <>>; .Ss <.?+ {(_ & {_ ~ S}) = (_ & {<>})};>; " +
      ".OE {[.n 0b0; .apply_ {.x _; .v (x +| 0b0); @n 0b0};]};";
    const one = "[(((xs & {_}) | (OE ())) .n)]";
    const other = "[(((xs & {(_ = 0b0) ? <> : 0b0}) | (OE ())) .n)]";
    asked(fold, ".xs Ss", [
      [`.a ${one}; ((a = [0b0]) ? {<>} : {a = ${other}})`, SOME],
    ]);
  });

  it("does not read a law as said of values for which it keeps an error", () => {
    // Each admits `<>`, for which `+|` errors.
    const claims = [
      "[((x +| 0b0) = x) ? 0b0 : 0b0] = [0b0]",
      "[(x +| 0b0) = x] = [<>]",
    ];
    const laws = [
      ".?- {[(_ +| 0b0)] = [0b0]}",
      ".?+ {([(_ +| 0b0)] = [0b0]) = ()}",
      ".?- {[((_ +| 0b0) = _) ? 0b1 : 0b0] = [0b0]}",
      ".?- {([(_ +| 0b0)] = [0b0]) ? {<>} : {(_ = 1)}}",
    ];
    for (const law of laws) {
      const given = `.U <${law};>;`;
      expect(answer(`${given} <> ~ U`)).toBe("<>");
      asked(given, ".x U", claims.map((claim) => [claim, SOME]));
    }
    // This one refuses every value for which it keeps an error.
    asked(".U <.?+ {[(_ +| 0b0)] = [0b0]};>;", ".x U", [[claims[0], "<>"]]);
  });

  it("does not take a row to be as wide as it is with more pieces", () => {
    const row = (more: string): string => `(((xs & {_}) + [${more}]) | 0c)`;
    asked(".C (0c0.<>);", ".xs <C>", [
      [`[(xs +^ ${row("0c0")})] = [(xs +^ xs)]`, OPEN],
      [
        `[${row("0c1")} +^ ${row("0c0")}] = [${row("0c0")} +^ ${row("0c1")}]`,
        "<>",
      ],
    ]);
  });

  it("is not settled when more may error than is tried", () => {
    const names = "abcdefgh".split("");
    const sums = names.map((name) => `${name} +^ 0b1`).join(", ");
    asked("", names.map((name) => `.${name}`).join(", "), [
      [`[${sums}] = [${sums}]`, OPEN],
    ]);
  });
});

describe("evaluate: a claim that is so of some values only (spec a31/19)", () => {
  const COIN = ".Coin (.mark <<>, []>)^{[.^ Coin; mark]};";
  const both = (given: string, claim: string, names: string): string =>
    answer(`${given} {${claim}} ?~ (${names})`).replace(/^.*?\} (?=<> \()/, "");

  it("answers one value for which it is so, and one for which it is not", () => {
    expect(answer("{x = 0b0} ?~ (.x <0b0, 0b1>)")).toBe(
      "$!.sometimes { x = 0b0 } <> (.x 0b0) () (.x 0b1)",
    );
  });

  it("says how each value was made", () => {
    expect(both(COIN, "s = t", ".s <^Coin>, .t <^Coin>")).toBe(
      "<> (.s (Coin <>), .t (Coin <>)) () (.s (Coin <>), .t (Coin []))",
    );
    expect(both(COIN, "p = []", ".p <[^Coin]>")).toBe(
      "<> (.p []) () (.p [(Coin <>)])",
    );
    const pair = ".Pair (.m <0, 1>, .n <0, 1>)^{[.^ Pair; m, n]};";
    expect(both(pair, "(p .0) = (p .1)", ".p <^Pair>")).toBe(
      "<> (.p (Pair [0, 0])) () (.p (Pair [0, 1]))",
    );
    // What reads `_` may be given anything.
    expect(both(".Any {[.^ Any; _]};", "(a .0) = 1", ".a <^Any>")).toBe(
      "<> (.a (Any 1)) () (.a (Any <>))",
    );
    // One that no name holds is written whole.
    const held = ".l [(.m <0, 1>)^{[.^ (l .0); m]}];";
    expect(both(held, "(a .0) = 1", ".a <^(l .0)>")).toBe(
      "<> (.a (((.m <0, 1>) ^ { [.^ (l .0); m] }) 1)) " +
        "() (.a (((.m <0, 1>) ^ { [.^ (l .0); m] }) 0))",
    );
  });

  it("tries what a name of each kind of schema may be", () => {
    const rows: [string, string, string][] = [
      ["a = b", ".a, .b", "<> (.a <>, .b <>) () (.a <>, .b [])"],
      ["a .> 0", ".a <{_ .> -1}>", "<> (.a 1) () (.a 0)"],
      ["a = 2", ".a <<1, 2>, 3>", "<> (.a 2) () (.a 1)"],
      ["a = 1", ".a <1, {_ = 0}>", "<> (.a 1) () (.a 0)"],
      ["a = []", ".a <[<0b0, 0b1>]>", "<> (.a []) () (.a [0b0])"],
    ];
    for (const [claim, names, expected] of rows) {
      expect(both("", claim, names)).toBe(expected);
    }
  });

  it("passes over a value for which it errors", () => {
    expect(both("", "(1 / x) = 1", ".x <0, 1, 2>")).toBe(
      "<> (.x 1) () (.x 2)",
    );
  });

  it("is never taken from values that agree", () => {
    asked("", ".x <0, 1>", [["(x + 1) = (1 + x)", OPEN], ["x + 1 = 7", OPEN]]);
  });

  it("is what a list of errors is, which is a list (spec a31/20)", () => {
    asked("", ".xs <[<0, 1>]>", [
      ["(xs & {5.!}) = xs", SOME],
      ["(xs = []) : ((xs & {nosuch}) = [])", SOME],
      // The first is a list whatever `xs` is, and an empty one is a no.
      ["(xs & {nosuch}) ? {<>} : {()}", SOME],
      // No call answers, so the claim's error is one a call gives.
      ["(xs & {nosuch}) + 5.!", "$!.name-missing .!"],
    ]);
  });

  it("does not ask another claim, or use a resource", () => {
    asked("", ".y <0, 1>", [["{x = y} ?~ (.x <0, 1>)", OPEN]]);
    const store = new MemoryStore();
    const write = "{((x + 1) = 1) ? {'./f' 1}; (x + 1) = 1} ?~ (.x <0, 1>)";
    const said = evaluate(write, {
      [RESOURCE_ROOT_KEY]: FrameResource.root(store),
    }).at(0);
    expect(said.toString()).toMatch(/^\$!\.unsettled/);
    expect(store.read("f").ok).toBe(false);
  });

  it("gives up on a claim of too many values", () => {
    const names = "abcdefghij".split("").map((key) => `.${key} <0, 1>`);
    // It is not so only where the last name tried of all is reached.
    const sum = "abcdefghij".split("").join(" + ");
    asked("", names.join(", "), [[`(${sum}) = 10`, OPEN]]);
    // With no value to try for one name, none of the others is tried: that
    // would be a thousand million ways.
    const digits = "abcdefghi".split("")
      .map((key) => `.${key} <0, 1, 2, 3, 4, 5, 6, 7, 8, 9>`);
    asked("", `${digits.join(", ")}, .z <{_ .> 100}>`, [
      ["(a + z) = (z + a)", OPEN],
    ]);
  });
});

describe("evaluate: Invariants that name their type (spec a31/08)", () => {
  it("do not ask again what is being asked", () => {
    expect(answer(".Loop <.?+ {_.! ~ Loop}; 0b0, 0b1>; [0b0, 7] & {_ ~ Loop}"))
      .toBe("[<>, ()]");
    expect(answer(".Half <.?+ {_.! ~ Half}; 0b0>; 0b0 ~ Half")).toBe("()");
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
            "s - t",
            "s - t",
            "t - s",
            "s.! - t.!",
            "(s - t).!",
            "(s - t) +^ (t - s)",
            "s +^ t",
          ]);
          return pick([
            `((p ${pick(["|&|", "&|&"])} q) & (.s, .t)^{${step}} | ${empty})`,
            `((${name} & {_}) | ${empty})`,
            `((${name} & {_}) | ${empty})`,
            `(${name} & {_ - ${pick(["<>", "[]", "0b1"])}} | ${empty})`,
          ]);
        };
        const one = row();
        return pick([
          `${one} ~ <${empty}0.<>>`,
          `${one} ~ <${empty}0.<>>`,
          `${one} = ${row()}`,
          `${one} = ${one.replace("s - t", "t - s")}`,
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
          `((${name}.!) - (${pick(names)}.!))`,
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
