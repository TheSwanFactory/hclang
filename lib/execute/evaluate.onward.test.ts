import { expect } from "@std/expect";
import { describe, it } from "@std/testing/bdd";
import { lastText } from "../test-helpers.test.ts";

/**
 * `..` goes on looking (#677). Inside a closure that a name found, `.. .x`
 * looks for `x` from the next place along, and what it finds runs with the
 * same `_^`. The walk is the one every dotted name takes: the frame that is
 * asked, then along its `.^`, then HC's own table.
 */
describe("evaluate: `..` goes on looking", () => {
  describe("the programs of #677", () => {
    it("runs what the next frame holds, with the same `_^`", () => {
      // `_^` stays `C_`, so the answer is its `1` times ten, not the `7`.
      expect(lastText(
        ".P [.+ {(_^ .0) * 10}; 7]; .C_ [.+ {.. .+ _}; 1]; .C_.^ P; C_ + 5",
      )).toEqual("10");
    });

    it("reaches HC's own `+` when the frame has no `.^`", () => {
      expect(lastText(".C [.+ {.. .+ _}; 1]; (C + 5) & {_}")).toEqual(
        "[1, 5]",
      );
    });

    it("reaches HC's own `&` the same way", () => {
      expect(lastText(".o [.& {.. .& {_}}; 1]; o .& 5")).toEqual("[1]");
    });

    it("goes forward from where each closure was found, three in a row", () => {
      expect(lastText(
        ".A [.who {[“A”, _^ .0]}; 1];" +
          " .B_ [.who {[“B”, .. .who ()]}; 2]; .B_.^ A;" +
          " .C_ [.who {[“C”, .. .who ()]}; 3]; .C_.^ B_;" +
          " C_ .who ()",
      )).toEqual("[“C”, [“B”, [“A”, 3]]]");
    });

    it("leaves a frame that asks itself at the recursion limit", () => {
      expect(lastText(".o [.+ {_^ + 1}; 1]; o + 5")).toEqual(
        "$!.recursion-limit",
      );
    });
  });

  describe("the walk", () => {
    it("passes a frame along the way that does not hold the name", () => {
      expect(lastText(
        ".A [.who {[“A”, _^ .0]}; 1]; .B_ [2]; .B_.^ A;" +
          " .C_ [.who {[“C”, .. .who ()]}; 3]; .C_.^ B_; C_ .who ()",
      )).toEqual("[“C”, [“A”, 3]]");
    });

    it("starts from where the closure was found, not from the frame asked", () => {
      // `C_` holds no `who`: the one that runs was found in `B_`, so `..`
      // goes on from `B_`.
      expect(lastText(
        ".A [.who {[“A”, _^ .0]}; 1];" +
          " .B_ [.who {[“B”, .. .who ()]}; 2]; .B_.^ A;" +
          " .C_ [3]; .C_.^ B_; C_ .who ()",
      )).toEqual("[“B”, [“A”, 3]]");
    });

    it("answers `$!.name-missing` for a name nothing further along holds", () => {
      expect(lastText(".C [.f {.. .nosuch}; 1]; C .f ()")).toEqual(
        "$!.name-missing .nosuch",
      );
    });

    it("never finds the name in the frame the closure was found in", () => {
      expect(lastText(".C [.f {.. .f ()}; 1]; C .f ()")).toEqual(
        "$!.name-missing .f",
      );
      expect(lastText(".C [.f {.. .x}; .x 3; 1]; C .f ()")).toEqual(
        "$!.name-missing .x",
      );
    });

    it("reads a value the next frame holds, past the frame's own", () => {
      expect(lastText(
        ".A [.x 7]; .B_ [.f {.. .x}; .x 2; 5]; .B_.^ A; B_ .f ()",
      )).toEqual("7");
      expect(lastText(
        ".A [.xs [1, 2]]; .C_ [.f {.. .xs}; .xs [9]; 3]; .C_.^ A; C_ .f ()",
      )).toEqual("[1, 2]");
    });

    it("takes no name from the scope a frame was written in", () => {
      expect(lastText(".x 5; .C [.f {.. .x}; 1]; C .f ()")).toEqual(
        "$!.name-missing .x",
      );
    });
  });

  describe("however the closure was found", () => {
    const next = ".A [.who {[“A”, _^ .0]}; 1];";

    it("by a bare name inside another closure of the frame", () => {
      expect(lastText(
        next + " .C_ [.who {[“C”, .. .who ()]}; .go {who ()}; 3];" +
          " .C_.^ A; C_ .go ()",
      )).toEqual("[“C”, [“A”, 3]]");
    });

    it("by a dot on a value no name holds", () => {
      expect(lastText(
        next + " ([.^ A; .who {[“C”, .. .who ()]}; 3]) .who ()",
      )).toEqual("[“C”, [“A”, 3]]");
    });

    it("in a block inside the closure", () => {
      expect(lastText(
        next + " .C_ [.who {[“C”, [1] & {.. .who ()}]}; 3];" +
          " .C_.^ A; C_ .who ()",
      )).toEqual("[“C”, [[“A”, 3]]]");
    });

    it("as the text the frame contributes", () => {
      expect(lastText(
        ".A [.toText {“a”}]; .C [.^ A; .toText {“c” (.. .toText ())}]; “” C",
      )).toEqual("“ca”");
    });

    it("as the frame's own application", () => {
      expect(lastText(".C [.apply {.. .apply _}; 1]; C 5")).toEqual(
        "$!.name-missing .apply",
      );
    });
  });

  describe("an operator", () => {
    it("is looked for the same way without its dot", () => {
      expect(lastText(".C [.+ {.. + _}; 1]; (C + 5) & {_}")).toEqual(
        "[1, 5]",
      );
      expect(lastText(
        ".P [.+ {(_^ .0) * 10}; 7]; .C_ [.+ {.. + _}; 1]; .C_.^ P; C_ + 5",
      )).toEqual("10");
    });

    it("is found when the frame was asked by a dotted operator", () => {
      expect(lastText(".C [.+ {.. .+ _}; 1]; (C .+ 5) & {_}")).toEqual(
        "[1, 5]",
      );
    });
  });

  describe("what `..` is not", () => {
    it("names nothing in a closure no name found on a frame", () => {
      expect(lastText(".f {..}; f 1")).toEqual("$!.name-missing ..");
      expect(lastText(".f {.. .x}; f 1")).toEqual("$!.name-missing ..");
      expect(lastText("..")).toEqual("$!.name-missing ..");
    });

    it("names nothing by itself", () => {
      expect(lastText(".C [.f {..}; 1]; C .f ()")).toEqual(
        "$!.name-missing ..",
      );
      expect(lastText(".C [.f {[.., 1]}; 1]; C .f ()")).toEqual(
        "[$!.name-missing .., 1]",
      );
      expect(lastText(".C [.f {.y ..; y}; 1]; C .f ()")).toEqual(
        "$!.name-missing ..",
      );
      expect(lastText(".C [.f {.. 5}; 1]; C .f ()")).toEqual(
        "$!.name-missing ..",
      );
      expect(lastText(".C [.f {.. .#}; 1]; C .f ()")).toEqual(
        "$!.name-missing ..",
      );
    });

    it("binds nothing: `.. .x 5` applies what it reads", () => {
      expect(lastText(
        ".A [.x 7]; .C [.^ A; .f {.. .x 5}; 1]; [C .f (), C.x, A.x]",
      )).toEqual("[35, 7, 7]");
    });

    it("is refused as a longer run of dots", () => {
      expect(lastText(".C [.f {... .x}; .x 3; 1]; C .f ()")).toEqual(
        "$!.name-missing ...",
      );
      expect(lastText(".C [.f {....}; 1]; C .f ()")).toEqual(
        "$!.name-missing ....",
      );
    });
  });

  describe("authority", () => {
    const next = ".A [.set_ {. .v _}; .v 0; 1];";

    it("lets a marked closure write the frame a marked call may write", () => {
      expect(lastText(
        next + " .C_ [.set_ {.. .set_ (_ + 1)}; .v 0; 3]; .C_.^ A;" +
          " C_ .set_ 5; C_.v",
      )).toEqual("6");
    });

    it("gives an unmarked call no more than a functional update", () => {
      const program = next +
        " .C_ [.set {.. .set_ (_ + 1)}; .v 0; 3]; .C_.^ A;";
      expect(lastText(program + " (C_ .set 5) .v")).toEqual("6");
      expect(lastText(program + " C_ .set 5; C_.v")).toEqual("0");
    });

    it("goes on from the copy a functional update runs on", () => {
      expect(lastText(
        next + " .C [.^ A; .set_ {.. .set_ (_ + 1)}; .v 0; 3];" +
          " [(C .set_ 5) .v, C.v]",
      )).toEqual("[6, 0]");
    });
  });
});
