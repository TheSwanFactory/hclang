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
        // The first way may be nil, and then the second is run: the same here.
        ["((a = b) ? {-a} : {-b}) = -b", "<>"],
        ["((a = b) ? {-a} : {b}) = b", OPEN],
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

  describe("a type that lists its values", () => {
    it("holds nothing else, so its names are each of them", () => {
      asked(".Two <0b0, 0b1>; .a Two; .b Two;", [
        ["((a +^ b) = 0b0) = (a = b)", "<>"],
        ["(a +^ b) ~ Two", "<>"],
        ["(a +| b) = (a +& b)", OPEN],
        ["(a = 0b0) = -(a = 0b1)", "<>"],
        ["a = 5", "()"],
      ]);
    });

    it("says whether a name of it may be nil", () => {
      asked(".Two <0b0, 0b1>; .Three <0b0, 0b1, ()>; .a Two; .b Three;", [
        ["(a : 5) = a", "<>"],
        ["(a ? 5) = 5", "<>"],
        ["(b : 5) = b", OPEN],
        ["(b ? 5) = 5", OPEN],
      ]);
    });

    it("settles nothing when nothing has the type", () => {
      asked(".None <.?+ {_ = 0b1}; 0b0>; .a None;", [["a = 0b0", OPEN]]);
    });
  });

  describe("an object applied to a name with no value", () => {
    const given = ".Two <0b0, 0b1>; .Three <0b0, 0b1, ()>; .a Two; .c Three; " +
      ".K [.apply {5};]; .Set {[.n 0b0; .apply_ {.x _; @n x};]};";

    it("is asked what applying it does, written in place or held by a name (spec a32/01, 9.3)", () => {
      asked(given, [
        ["([.apply {5};] a) = 5", "<>"],
        ["(K a) = 5", "<>"],
        [".J [.apply {5};]; (J a) = 5", "<>"],
        // An object never sees nil, and this one may be handed it.
        ["(K c) = 5", OPEN],
      ]);
    });

    it("writes a marked name, and answers another object for an unmarked one", () => {
      asked(given, [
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
.xs Pairs; .ys Pairs;`;

    it("is settled by the empty list and one more element", () => {
      asked(FOLD, [
        ["(((xs & {_}) | (Or ())).n) ~ Two", "<>"],
        ["(((xs & {0b0}) | (Or ())).n) = 0b0", "<>"],
        ["(((xs & {0b0}) | (Or ())).n) = 0b1", "()"],
        ["(((xs & {_}) | (Or ())).n) = 0b0", OPEN],
        [
          "((((xs & {_}) | (Or ())).n) = 0b0) = ((xs & {_}) = (xs & {0b0}))",
          "<>",
        ],
      ]);
    });

    it("may rest on what the claim does not mention", () => {
      asked(FOLD, [
        [".o ((xs & {_}) | (Xor ())); (o .n) = (o .m)", "()"],
        [".o ((xs & {_}) | (Xor ())); ((o .n) +^ (o .m)) = 0b1", "<>"],
      ]);
    });

    it("may be of a list with known elements at its end", () => {
      asked(FOLD, [
        ["((((xs & {_}) + [0b1]) | (Last ())).n) = 0b1", "<>"],
        ["(((((xs & {_}) + [0b1]) + [0b0]) | (Last ())).n) = 0b1", "()"],
        ["((((xs & {_}) + [0b1]) & {-_}) | (Last ())).n = 0b0", "<>"],
        ["((xs & {_}) + [0b1]) = ((xs & {_}) + [0b0])", "()"],
        ["((xs & {_}) + [0b1]) = ((xs & {-(-_)}) + [0b1])", "<>"],
        ["((xs & {_}) + [0b1]) = ((ys & {_}) + [0b1])", OPEN],
        [
          "((((xs & {_}) + [0b1]) |&| ((xs & {_}) + [0b0])) & (.x, .y)^{x +^ y}) = ((xs & {0b0}) + [0b1])",
          "<>",
        ],
        [
          "((((xs & {_}) + [0b1]) |&| (xs & {_})) & (.x, .y)^{x +^ y}) = (xs & {0b0})",
          "<>",
        ],
        ["(((xs & {_}) + [0b1]) |&| (ys & {_})) = []", OPEN],
      ]);
    });

    it("skips nil, which an object never sees", () => {
      asked(
        `${FOLD} .Three <0b0, 0b1, ()>; .Loose <.?+ {(_ & {_ ~ Three}) = (_ & {<>})};>; .zs Loose;`,
        [
          ["(((zs & {_}) | (Or ())).n) ~ Two", "<>"],
          ["(((zs & {()}) | (Last ())).n) = 0b0", "<>"],
          // Appending nil appends nothing.
          ["(((zs & {_}) + [()]) | (Last ())).n = 0b0", OPEN],
        ],
      );
    });

    it("is not settled when a law is about more than each element", () => {
      const law = (body: string): string =>
        `${FOLD} .Odd <.?+ ${body};>; .os Odd;`;
      for (const body of ["{_ = [0b1]}", "{(_ = []) = ()}", "{_ .# = 2}"]) {
        asked(law(body), [["(((os & {_}) | (Or ())).n) ~ Two", OPEN]]);
      }
      // Nor by a law that folds, which speaks of one list at a time.
      asked(law("{(((_ & {_}) | (Or ())).n) = 0b0}"), [
        ["(((os & {_}) | (Or ())).n) = 0b0", OPEN],
      ]);
    });

    it("is of the object an unmarked name holds, which no fold writes", () => {
      asked(FOLD, [
        [".o (Or ()); (((xs & {_}) | o).n) ~ Two", "<>"],
        [".o (Or ()); ((((xs & {_}) + [0b1]) | o).n) = 0b1", "<>"],
        // The name holds what it held.
        [".o (Or ()); (xs & {_}) | o; (o .n) = 0b0", "<>"],
        [".o (Or ()); ((xs & {_}) + [0b1]) | o; (o .n) = 0b0", "<>"],
        [".o (Or ()); .r ((xs & {_}) | o); (r .n) = (o .n)", OPEN],
        [".o (Or ()); .r ((xs & {0b0}) | o); (r .n) = (o .n)", "<>"],
      ]);
    });

    it("is not settled into a marked name of the scope around the claim", () => {
      asked(`${FOLD} .o_ (Or ());`, [
        ["(xs & {_}) | o_; (o_ .n) = 0b0", OPEN],
        ["((xs & {_}) + [0b1]) | o_; (o_ .n) = 0b0", OPEN],
      ]);
    });

    it("is of another object when a group withholds the write", () => {
      // `[0b1] | (o_); o_.n` is `0b0`: the name holds what it held.
      asked(FOLD, [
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
        [
          ["(((xs & {_}) | (Grow ())).l) = []", OPEN],
          ["(((xs & {_}) | (Tell ())).n) = 0b0", OPEN],
          // Only one way is taken, and each writes (spec a31/08a).
          ["(((xs & {_}) | (Hit ())).n) = 0b0", OPEN],
          ["((xs & {_}) | (Other ())) = 5", OPEN],
          ["(((xs & {_}) | (Swap ())).n) = 0b0", OPEN],
          ["(((xs & {_}) | (Method ())).n) = 0b0", OPEN],
          ["(((xs & {_}) | (Fail ())).n) = 0b0", OPEN],
          ["((xs & {_}) | 0) = 0", OPEN],
          // A name may hold code, and folding code runs it.
          ["((xs | (Or ())).n) ~ Two", OPEN],
          // The fold writes what a marked name holds, whatever the list ends in.
          [".o_ (Or ()); (xs & {_}) | o_; (o_ .n) = 0b0", OPEN],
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
          ["(xs & {((ys & {_}) | (Or ())).n}) = (xs & {0b0})", OPEN],
          // Two lists have two lengths.
          [
            "(((xs & {_}) | (Or ())).n) = (((ys & {_}) | (Or ())).n)",
            OPEN,
          ],
        ],
      );
    });

    it("does not take a whole list's answer for a shorter one's", () => {
      asked(FOLD, [[
        ".s (((xs & {_}) | (Or ())).n); ((xs & {s}) = (xs & {_})) = (s = 0b0)",
        OPEN,
      ]]);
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

  describe("a name asked whether it is of its own type (spec a32/01, 9.4)", () => {
    const sized = ".Sized <.?+ [{_ .# = 1}, {_ = -(-_)}];>; .a Sized; .b <?:>;";

    it("is of it, though a law of the type cannot be read", () => {
      asked(sized, [
        ["a ~ Sized", "<>"],
        ["(a ~ Sized) = <>", "<>"],
        ["((a ~ Sized) ? {0b1} : {0b0}) = 0b1", "<>"],
      ]);
    });

    it("as a signature already took it to be", () => {
      asked(`${sized} .f (.x Sized)^{<>};`, [["f a", "<>"]]);
    });

    it("and nothing else is settled while the law is unread", () => {
      asked(sized, [
        ["(-a) ~ Sized", OPEN],
        ["b ~ Sized", OPEN],
        ["[a] ~ Sized", OPEN],
        // A type written again is another type, to `~` as to a signature.
        ["a ~ <.?+ [{_ .# = 1}, {_ = -(-_)}];>", OPEN],
      ]);
    });
  });

  describe("a list with nothing appended, and asked whether it is nil (spec a32/01, 9.5)", () => {
    const given =
      ".Two <0b0, 0b1>; .Pairs <.?+ {(_ & {_ ~ Two}) = (_ & {<>})};>; .xs Pairs; .ys Pairs;";

    it("is the list it was when nothing is appended", () => {
      asked(given, [
        ["((xs & {_}) + []) = (xs & {_})", "<>"],
        ["(((xs & {_}) + []) + [0b1]) = ((xs & {_}) + [0b1])", "<>"],
        ["(((xs & {_}) + [0b1]) + []) = ((xs & {_}) + [0b1])", "<>"],
        ["(((xs |&| ys) & {_}) + []) = ((xs |&| ys) & {_})", "<>"],
      ]);
    });

    it("is never nil, so `?` runs what follows and `:` does not", () => {
      asked(given, [
        ["((xs & {_}) ? {1} : {2}) = 1", "<>"],
        ["((xs & {_}) : {2}) = (xs & {_})", "<>"],
        ["(xs & {_}) = ()", "()"],
        ["((xs & {_}) + [0b1]) = ()", "()"],
        ["((xs &|& ys) ? {1} : {2}) = 1", "<>"],
      ]);
    });

    it("is appended as an element, since it is not nil", () => {
      asked(given, [
        [
          "((xs & {_}) + [ys & {_}]) = ((xs & {_}) + [ys & {_}])",
          "<>",
        ],
      ]);
    });

    it("is unsettled where the rest of 9.5 is not built", () => {
      asked(given, [
        ["((xs & {_}) + [0b1]) = (xs & {_})", OPEN],
        ["((xs & {_}) + [0b1, 0b0]) = ((xs & {_}) + [0b1])", OPEN],
        // What a name holds may be no list, and Bits do not append.
        ["(xs + []) = xs", OPEN],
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
.Mixed <.?+ {(_ & {_ ~ <?:>}) = (_ & {<>})};>;
.Sized <.?+ [{_ .# = 1}, {_ = -(-_)}];>;`;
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

  it("of a fold of any list of its types into any object", () => {
    const FOLDED = `.State <0b0, 0b1>; .Three <0b0, 0b1, ()>; ${SIDE}
.States <.?+ {(_ & {_ ~ State}) = (_ & {<>})};>;
.Sides <.?+ {(_ & {_ ~ Side}) = (_ & {<>})};>;
.Threes <.?+ {(_ & {_ ~ Three}) = (_ & {<>})};>;`;
    const SHORT: Record<string, string> = {
      States: "[], [0b0], [0b1], [0b0, 0b1], [0b1, 0b1], [0b1, 0b0, 0b1], 0b01",
      Sides: "[], [<>], [()], [0b1], [<>, ()], [0b0, 0b1], [<>, <>, ()]",
      Threes: "[], [()], [0b1], [(), 0b1], [0b1, ()], [0b1, (), 0b1, 0b1]",
    };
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
        random() < 0.2 ? ` (i ?:) ? {@st [${value(0, names)}, s]};` : ""
      } }]};`;
      const list = (): string =>
        `(xs & {${pick(["_", "_", "0b0", "-_", "(_ = 0b1) ? 0b1 : 0b0"])}})`;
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
        answerOfLast(`${given} ((.xs ${type})^{${before} ${claim}}) ?:`),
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
        `${TYPES} ${admit} ((.a ${one}, .b ${other})^{${call}}) ?:`,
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
});
