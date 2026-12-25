import { expect } from "@std/expect";
import { describe, it } from "@std/testing/bdd";

import {
  Frame,
  FrameArray,
  FrameCount,
  FrameExpr,
  FrameInt,
  FrameLazy,
  FrameNumber,
  FrameString,
} from "../frames.ts";
import { evaluate } from "../execute/evaluate.ts";
import {
  lastResult as answer,
  lastResultText as text,
  lastTermOfLast as last,
  loadsOf,
} from "../test-helpers.test.ts";

describe("FrameArray", () => {
  const a_frame = new FrameString("a");
  const b_frame = new FrameString("b");
  const frame_array = new FrameArray([a_frame, b_frame]);

  it("is constructed from an array of frames", () => {
    expect(frame_array).toBeInstanceOf(FrameArray);
  });

  it("stringifies with brackets", () => {
    expect(frame_array.toString()).toEqual("[“a”, “b”]");
  });

  describe("properties print before elements", () => {
    it("prints a declaration as a property, and its value as an element", () => {
      // An unterminated declaration is both; `;` drops the element.
      expect(evaluate("[.a 1]").at(0).toString()).toEqual("[.a 1; 1]");
      expect(evaluate("[.a 1;]").at(0).toString()).toEqual("[.a 1;]");
    });

    it("leaves a property where its declaration landed", () => {
      // An aggregate under construction absorbs declarations, so it holds the
      // properties, then the values they answered as elements.
      expect(evaluate("(.a 1, .b 2)").at(0).toString())
        .toEqual("(.a 1; .b 2; 1, 2)");

      // A bare comma expression is not one, so its terms declare into the
      // enclosing scope and the row holds only their values.
      const program = evaluate(".a 1, .b 2");
      expect(program.toString()).toEqual("[.a 1; .b 2; (1, 2)]");
      expect(program.at(-1).toString()).toEqual("(1, 2)");
    });

    it("prints an element-only aggregate unchanged", () => {
      expect(evaluate("[1, 2]").at(0).toString()).toEqual("[1, 2]");
    });
  });

  describe("indexing", () => {
    it("addresses elements, so a property never shifts an index", () => {
      const aggregate = evaluate("[.k 1; 4, 5]").at(0);

      expect(aggregate.at(0).toString()).toEqual("4");
      expect(aggregate.at(-1).toString()).toEqual("5");
      expect(aggregate.at(2).is.missing).toBe(true);
      expect(evaluate("[.k 1; 4, 5] .1").at(0).toString()).toEqual("5");
    });

    it("skips a declared parent's echo", () => {
      expect(evaluate("[.^ [.m 1]; 4, 5] .0").at(0).toString()).toEqual("4");
    });
  });

  describe("size operators (#411)", () => {
    const names = ".a 1; .b 2; .c 3; ";

    it("counts elements with .# and terminals with .##, as counts", () => {
      const table = [
        ["[a, b, c]", "3", "6"],
        ["[[a, b], [c]]", "2", "6"],
        ["[]", "0", "1"],
        ["[[], [a]]", "2", "2"],
      ];
      for (const [aggregate, count, leaves] of table) {
        const immediate = last(`${names}${aggregate}.#`);
        const recursive = last(`${names}${aggregate}.##`);

        expect(immediate.className()).toEqual("FrameCount");
        expect(immediate.toString()).toEqual(count);
        expect(recursive.className()).toEqual("FrameCount");
        expect(recursive.toString()).toEqual(leaves);
      }
    });

    it("counts elements, never properties", () => {
      expect(last("[.meta [1, 2]; [3]] .##").toString()).toEqual("3");
    });

    it("counts an aggregate with no elements as one terminal (010.02)", () => {
      // The terminals of a nested frame are the nodes with nothing below
      // them, so the empty frame is one, at the root or nested. This is
      // Figure terminal count on property-free nested arrays.
      const table = [
        ["[]", "1"],
        ["[[]]", "1"],
        ["[[], []]", "2"],
        ["[[], [[], []]]", "3"],
        ["[[[], []], [[], [], []]]", "5"],
      ];
      for (const [aggregate, terminals] of table) {
        const answer = last(`${aggregate}.##`);

        expect(answer.className()).toEqual("FrameCount");
        expect(answer.toString()).toEqual(terminals);
      }
      // An atom is a terminal and an empty frame is one, side by side.
      expect(last("[1, [2, []]].##").toString()).toEqual("4");
      expect(last("[[], 5, [[], “ab”]].##").toString()).toEqual("9");
      // Properties are not elements, so a frame holding only properties is a
      // terminal, and repeating a frame zero times leaves one terminal.
      expect(last("[.k 1] .##").toString()).toEqual("1");
      expect(last("[[.k 1], 2] .##").toString()).toEqual("3");
      expect(last("(0 [1, 2]).##").toString()).toEqual("1");
    });

    it("weights nested values by their native Size", () => {
      expect(last("[5, 6].##").toString()).toEqual("11");
      expect(last("[“ab”, 12345, ()].##").toString()).toEqual("12348");
    });

    it("uses group data Sizes and schema alternative counts", () => {
      // Groups sum their data; schemas count alternatives without descending.
      expect(last("[“ab”, (1, 2), [12345]].##").toString()).toEqual("12350");
      expect(last("[1, (2, [3, (4, 5)])].##").toString()).toEqual("15");
      expect(last("[<1, 2>, 3].##").toString()).toEqual("5");
      // `.#` still counts each of them as one element.
      expect(last("[“ab”, (1, 2), [12345]].#").toString()).toEqual("3");
    });

    it("enters a closure, whose elements are the terms of its body", () => {
      // A closure is a list too. Applying one calls it, so it has no size as a
      // receiver, but inside an aggregate `.##` counts its body's terms, and an
      // empty body is one terminal.
      expect(last("[{}, 1].##").toString()).toEqual("2");
      expect(last("[{_ + 1}].##").toString()).toEqual("3");
      expect(last("[{_ + 1}].#").toString()).toEqual("1");
    });

    it("counts a shared branch at every occurrence", () => {
      const shared = `${names}.x [a, b]; `;

      expect(last(`${shared}x.#`).toString()).toEqual("2");
      expect(last(`${shared}[x, x].##`).toString()).toEqual("6");
      expect(last(`${shared}[x, [x]].##`).toString()).toEqual("6");
    });

    it("refuses .## on an aggregate that contains itself, while .# counts", () => {
      // Built directly, since the cycle is the subject and not how one arises.
      const direct = new FrameArray([a_frame]);
      direct.collect(direct);
      const indirect = new FrameArray([]);
      indirect.collect(new FrameArray([indirect]));

      for (const xs of [direct, indirect]) {
        const refusal = evaluate("$$.xs.##", { xs }).at(0);

        expect(refusal.is.error).toBe(true);
        expect(refusal.toString()).toEqual("$!.cyclic-aggregate .##");
      }
      expect(evaluate("$$.xs.#", { xs: direct }).at(0).toString())
        .toEqual("2");
      expect(evaluate("$$.xs.#", { xs: indirect }).at(0).toString())
        .toEqual("1");
    });

    it("still refuses a cycle when empty frames sit beside it (010.02)", () => {
      // An empty frame answers 1 before it joins the walk's path, so a cycle
      // must still be found past one, at the root and nested.
      const empty = new FrameArray([]);
      const beside = new FrameArray([empty]);
      beside.collect(beside);
      const deep = new FrameArray([new FrameArray([])]);
      deep.collect(new FrameArray([new FrameArray([]), deep]));

      for (const xs of [beside, deep]) {
        const refusal = evaluate("$$.xs.##", { xs }).at(0);

        expect(refusal.is.error).toBe(true);
        expect(refusal.toString()).toEqual("$!.cyclic-aggregate .##");
      }
    });

    it("counts a shared empty frame at every occurrence (010.02)", () => {
      // The empty frame is never added to the path, so meeting it again,
      // beside itself or below, is a second terminal rather than a cycle.
      const empty = new FrameArray([]);
      const twice = new FrameArray([empty, empty]);
      const below = new FrameArray([empty, new FrameArray([empty, empty])]);

      expect(evaluate("$$.xs.##", { xs: twice }).at(0).toString())
        .toEqual("2");
      expect(evaluate("$$.xs.##", { xs: below }).at(0).toString())
        .toEqual("3");
    });
  });

  describe("raw Denum and routed readings (FOIST 19a, a23)", () => {
    it("observes immediate terminal Sizes as raw, ordered loads", () => {
      const cases: readonly [string, string, string][] = [
        ["[]", "0", "[]"],
        ["[[]]", "1", "[1]"],
        ["[[], []]", "2", "[1, 1]"],
        ["[[], [[], []]]", "2", "[1, 2]"],
        ["[5, 3, 7]", "3", "[5, 3, 7]"],
      ];
      for (const [source, count, loads] of cases) {
        const raw = evaluate(`${source}.###`).at(0);
        expect(raw.sizeFor("#").toString(), source).toEqual(count);
        expect(loadsOf(raw).toString(), source).toEqual(loads);
      }
    });

    it("observes raw loads without completion", () => {
      const a = new FrameArray([new FrameCount(3n), new FrameCount(1n)]);
      const b = new FrameArray([
        new FrameCount(3n),
        new FrameCount(1n),
        new FrameCount(5n),
      ]);

      expect(loadsOf(a.sizeFor("###")).toString()).toEqual("[3, 1]");
      expect(loadsOf(b.sizeFor("###")).toString()).toEqual("[3, 1, 5]");
    });

    it("counts repeated shared children per occurrence", () => {
      const child = new FrameArray([new FrameCount(5n)]);
      const host = new FrameArray([child, child, new FrameArray([child])]);
      expect(host.sizeFor("#").toString()).toEqual("3");
      expect(loadsOf(host.sizeFor("###")).toString())
        .toEqual("[5, 5, 5]");
    });

    it("ignores named metadata when reading immediate loads", () => {
      const a = new FrameArray([new FrameCount(3n), new FrameCount(1n)]);
      a.set("meta", new FrameCount(99n));
      expect(loadsOf(a.sizeFor("###")).toString()).toEqual("[3, 1]");
    });

    it("propagates a cyclic Size error instead of recursively interpreting it", () => {
      const a = new FrameArray([]);
      a.collect(a);
      expect(a.sizeFor("###").toString()).toContain("cyclic-aggregate");
    });
  });

  describe("a key the aggregate already assigns", () => {
    it("leaves a refused write inspectable, with that write undone", () => {
      const result = evaluate(".owner [.A 1; .A 2; 3]");

      expect(result.asArray()[0].toString()).toContain(
        "$!.is-constant .A",
      );
      expect(result.meta.owner.get_here("A").toString()).toEqual("1");
    });

    it("collects a refusal that arrived as a value", () => {
      // An aggregate holding an error is an ordinary value: that is what a
      // collected refusal looks like, so it is never promoted.
      expect(evaluate("[1, nope, 2]").at(0).toString())
        .toContain("$!.name-missing");
      expect(evaluate("[1, nope, 2]").at(0)).toBeInstanceOf(FrameArray);
    });
  });

  it("uses 'at' to access elements by index", () => {
    const first_element = frame_array.at(0);
    expect(first_element).toBeTruthy();
    expect(first_element).toEqual(a_frame);
  });

  it("uses only decimal digit keys for positional lookup", () => {
    const array = new FrameArray([a_frame, b_frame]);
    for (const key of ["Infinity", "1e3", "0x10", ""]) {
      const value = new FrameString(`property:${key}`);
      array.set(key, value);
      expect(array.get(key)).toBe(value);
    }

    // A binding comes first, as it does for every frame (spec a28/08a).
    const zero = new FrameString("metadata zero");
    array.set("0", zero);
    expect(array.get("0")).toBe(zero);
    expect(array.get("1")).toBe(b_frame);
  });

  it("uses -1 to access last element", () => {
    const last_element = frame_array.at(-1);
    expect(last_element).toBeTruthy();
    expect(last_element).toEqual(b_frame);
  });

  it("appends when called", () => {
    const array = new FrameArray([]);
    array.call(a_frame);
    array.call(b_frame);
    expect(array.toString()).toEqual("[“a”, “b”]");
  });

  it("appends when non-nil", () => {
    const array = new FrameArray([]);
    array.call(a_frame);
    array.call(Frame.nil);
    expect(array.toString()).toEqual("[“a”]");
  });

  describe("a declared application (#375)", () => {
    const summer = (body: string): string => `.Summer {[.total _; ${body}]}; `;

    it("updates a copy through an immutable name and fills a mutable one", () => {
      const result = last(
        summer(".apply_ {@total (total + _);}") +
          ".s (Summer 0); .r_ (Summer 0); " +
          "[1, 2] | r_; [([1, 2] | s) .total, s.total, r_.total]",
      );
      expect(result.toString()).toEqual("[3, 0, 3]");
    });

    it("is found on declared parents but not in the surrounding scope", () => {
      const setup = ".apply {_}; .Tick [.apply_ {@n (n + 1);}]; " +
        ".Ticks {[.^ Tick; .n 0]}; ";
      expect(last(setup + "([7, 7] | (Ticks())) .n").toString()).toEqual("2");
      expect(last(setup + "([1] 2) = [1, 2]").toString()).toEqual("<>");
    });

    it("never runs while the interpreter collects its own output", () => {
      // The file scope is the output array, so a top-level declaration lands
      // on it; collecting each statement's result must not call it.
      const result = evaluate(".apply {()}; 1; 2");
      expect(result.at(-1).toString()).toEqual("2");
      expect(evaluate("[.apply {()}; 1, 2]").at(-1).toString())
        .toEqual("[.apply { () }; 1, 2]");
    });

    it("stops collecting, so a refusal applied to it stays a refusal", () => {
      const declared = last(
        summer(".apply_ {@total (total + _);}") + "Summer 0",
      );
      expect(declared.collects()).toBe(false);
      expect(new FrameArray([]).collects()).toBe(true);
    });
  });

  it("evaluates its components into an array", () => {
    const string = new FrameString("string");
    const array_of_expr = new FrameArray([
      Frame.nil,
      string,
      new FrameExpr([
        new FrameString("prefix-"),
        new FrameString("-suffix"),
      ]),
    ]);
    const result = array_of_expr.in();
    const expr_result = result.at(2);

    expect(result).toBeInstanceOf(FrameArray);
    expect(result.at(0)).toEqual(Frame.nil);
    expect(result.at(1)).toEqual(string);
    expect(expr_result.toString()).toContain("prefix--suffix");
  });

  describe("writeElement (spec a21/14)", () => {
    const fresh = (): FrameArray => answer("[.k 1; 10, 20]") as FrameArray;

    it("replaces the element at a position, counting elements only", () => {
      const array = fresh();
      expect(array.writeElement(1, FrameCount.for("5"))).toBe(true);
      expect(array.toString()).toEqual("[.k 1; 10, 5]");
    });

    it("appends at the position one past the last element", () => {
      const array = fresh();
      expect(array.writeElement(2, FrameCount.for("5"))).toBe(true);
      expect(array.toString()).toEqual("[.k 1; 10, 20, 5]");
    });

    it("writes nothing further out", () => {
      const array = fresh();
      expect(array.writeElement(3, FrameCount.for("5"))).toBe(false);
      expect(array.toString()).toEqual("[.k 1; 10, 20]");
    });
  });

  describe("instanceCopy", () => {
    it("holds its own declaration echoes, so it renders and iterates alike", () => {
      const original = evaluate("[.v 1; 5]").at(-1);
      for (const copy of [original.instanceCopy(), original.collectingCopy()]) {
        expect(copy.toString()).toEqual(original.toString());
        expect(copy.elements().map(String)).toEqual(["5"]);
      }
    });

    it("shares a nested aggregate until a write copies it (#401)", () => {
      const inner = new FrameArray([new FrameNumber("1")]);
      const outer = new FrameArray([inner]);
      outer.set("inner", inner);

      const clone = outer.instanceCopy();

      expect(clone).not.toBe(outer);
      expect(clone.get("inner")).toBe(inner);
      expect(clone.at(0)).toBe(inner);

      // A write installs a copy of the member in the slot it wrote through,
      // and leaves every other binding holding the original (a25/27a §1).
      const copiedInner = inner.writeCopy();
      expect(clone.installCopy(inner, copiedInner, "inner")).toBe(true);
      expect(clone.get("inner")).toBe(copiedInner);
      expect(clone.at(0)).toBe(inner);
      expect(outer.get("inner")).toBe(inner);
      expect(outer.at(0)).toBe(inner);
    });

    it("shares atoms and closure bodies, which own no identity to write to", () => {
      const atom = new FrameNumber("1");
      const method = new FrameLazy([atom]);
      const owner = new FrameArray([atom]);
      owner.set("method", method);

      const clone = owner.instanceCopy();

      expect(clone.at(0)).toBe(atom);
      expect(clone.get("method")).toBe(method);
    });

    it("copies an aggregate that refers to itself without walking it", () => {
      const left = new FrameArray([]);
      const right = new FrameArray([left]);
      left.set("right", right);

      const clone = left.instanceCopy();

      expect(clone.get("right")).toBe(right);
      expect(clone.get("right").at(0)).toBe(left);
    });

    it("shares a declared parent and takes a fresh id (a25/27a §1)", () => {
      const base = new FrameArray([]);
      const derived = new FrameArray([]);
      derived.setParent(base);

      const clone = derived.instanceCopy();

      // A write to an inherited slot copies the parent then (`FrameAlias`).
      expect(clone.parent).toBe(base);
      expect(clone.hasDeclaredParent()).toBe(true);
      expect(clone.id).not.toEqual(derived.id);
    });
  });

  describe("integer repetition (v0.22.0)", () => {
    it("concatenates the elements n times into a fresh array", () => {
      expect(answer("3 [1, 2]")).toBeInstanceOf(FrameArray);
      expect(text("1 [1, 2]")).toEqual("[1, 2]");
      expect(text("(3 [1, 2]).#")).toEqual("6");
    });

    it("never answers or writes the receiver, so it builds no cycle", () => {
      expect(text(".r (3 [1]);", "[r.#, r.##, (r.1) === r]"))
        .toEqual("[3, 3, ()]");
      expect(text(".xs [1, 2];", "[(1 xs) === xs, (1 xs) = xs]"))
        .toEqual("[(), <>]");
      expect(text(".xs [1, 2];", "3 xs;", "xs")).toEqual("[1, 2]");
      // A mutable name is not written either.
      expect(text(".xs_ [1, 2];", "3 xs_;", "xs_")).toEqual("[1, 2]");
      expect(text("(2 [[1, 2]]).##")).toEqual("6");
    });

    it("repeats nothing for a statement, which answered nothing (#635)", () => {
      expect(text("2 [1; 2, 3]")).toEqual("[2, 3, 2, 3]");
      expect(text("0 [1; 2, 3]")).toEqual("[]");
    });

    it("shares the elements rather than copying them", () => {
      expect(text(
        ".y [7];",
        ".t (3 [y]);",
        "[(t .0) === y, (t .1) === y, (t .2) === y]",
      )).toEqual("[<>, <>, <>]");

      const y = new FrameArray([new FrameString("y")]);
      const repeated = new FrameCount(2n).apply(new FrameArray([y]), Frame.nil);
      expect(repeated.elements()[0]).toBe(y);
      expect(repeated.elements()[1]).toBe(y);
    });

    it("keeps the receiver's properties and declared parent once", () => {
      expect(text("3 [.k 1; 4, 5]")).toEqual("[.k 1; 4, 5, 4, 5, 4, 5]");
      expect(text("(3 [.k 1; 4, 5]).k")).toEqual("1");
      expect(text("0 [.k 1; 4, 5]")).toEqual("[.k 1;]");
      expect(text(".p [.^ [.hi {“hi”}]; 1];", "[(2 p).hi(), (2 p).#]"))
        .toEqual("[“hi”, 2]");
    });

    it("concatenates as reducing the receiver into itself does", () => {
      expect(text(".xs [1, 2];", "(3 xs) = (xs | (xs | xs))")).toEqual("<>");
    });

    it("refuses a negative, fractional or non-integer count as text does", () => {
      for (const count of ["(0 - 1)", "1.5", "(3 / 2)", "1.408.555"]) {
        expect(text(`${count} [1]`)).toEqual(text(`${count} “x”`));
        expect(answer(`${count} [1]`).is.error).toBe(true);
      }
      // A whole number repeats as a count does, whatever its rung (spec
      // a32/01, 2.1).
      expect(text("(4 / 2) [1]")).toEqual("[1, 1]");
      expect(text("2.0 [1]")).toEqual("[1, 1]");
      expect(text("(5 - 3) [1]")).toEqual("[1, 1]");
    });

    it("bounds the answer's elements, not the applications", () => {
      const repeat = (count: bigint, items: number): Frame =>
        new FrameInt(count).apply(
          new FrameArray(
            Array.from({ length: items }, () => new FrameString("x")),
          ),
          Frame.nil,
        );

      expect(repeat(65_537n, 1).elements().length).toEqual(65_537);
      expect(repeat(1_000_000n, 1).elements().length).toEqual(1_000_000);
      // The one budget refuses more, and the refusal names the count.
      const refusals: [Frame, string][] = [
        [repeat(1_000_001n, 1), "$!.size-budget 1000001"],
        [repeat(500_001n, 2), "$!.size-budget 500001"],
      ];
      for (const [refused, text] of refusals) {
        expect(refused.is.error).toBe(true);
        expect(refused.toString()).toEqual(text);
      }
      // Nothing to repeat answers at once, however large the count.
      expect(repeat(2n ** 100n, 0).toString()).toEqual("[]");
    });

    it("repeats an aggregate that declares apply by its rule, as before", () => {
      const units = ".Units {[.row _; .apply {Units (_^.row + 1)}]};";

      expect(text(units, "(5 (Units 0)).row")).toEqual("4");
      expect(text(units, "(5 [Units 0]).#")).toEqual("5");
    });
  });
});
