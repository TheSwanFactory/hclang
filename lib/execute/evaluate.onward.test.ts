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

  describe("a size (#685)", () => {
    it("reaches HC's own count and size when the frame has no `.^`", () => {
      expect(lastText(".C [.# {(.. .#) + 1}; 1, 2]; C.#")).toEqual("3");
      expect(lastText(".C [.## {(.. .##) + 1}; 1, 2]; C.##")).toEqual("4");
    });

    it("reaches what the next frame holds, a closure or a value", () => {
      const asks = " .C [.^ A; .# {(.. .#) + 1}; 1, 2]; C.#";
      expect(lastText(".A [.# {7}];" + asks)).toEqual("8");
      expect(lastText(".A [.# 7];" + asks)).toEqual("8");
    });

    it("goes forward from where each was found, past a frame with none", () => {
      expect(lastText(
        ".A [.# {(.. .#) + 10}]; .B [.^ A; 5];" +
          " .C [.^ B; .# {(.. .#) + 1}; 1, 2]; C.#",
      )).toEqual("13");
    });

    it("is what the frame contributes inside another", () => {
      expect(lastText(
        ".C [.## {(.. .##) + 1}; 1, 2]; [C, C].##",
      )).toEqual("8");
    });

    it("passes the frame's own in any closure a name found", () => {
      expect(lastText(
        ".C [.f {[.. .#, .. .##, .. .###]}; .# 9; .## 8; 1, 2]; C .f ()",
      )).toEqual("[2, 3, [1, 2]]");
    });

    it("answers a chain deeper than observations may nest", () => {
      const depth = 40;
      const frames = Array.from(
        { length: depth },
        (_, i) => `.C${i + 1} [.^ C${i}; .# {(.. .#) + 1}; 1, 2];`,
      );
      expect(lastText(
        `.C0 [.# {(.. .#) + 1}; 1, 2]; ${frames.join(" ")} C${depth}.#`,
      )).toEqual(String(2 + depth + 1));
    });

    it("answers a Size of zero as one, and a Count of zero as zero", () => {
      const program = ".A [.# 0; .## 0]; .C [.^ A; .f {[.. .#, .. .##]}; 5];";
      expect(lastText(program + " C .f ()")).toEqual("[0, 1]");
    });

    it("refuses what is no count, as a declared size does", () => {
      const refused = "$!.declared-observation .#";
      expect(lastText(
        ".A [.# “x”]; .C [.^ A; .# {.. .#}; 1]; C.#",
      )).toEqual(refused);
      // A closure of another frame is a value here, and not a size to run.
      const held = ".B [.m {4}]; .A [.# B.m];";
      expect(lastText(held + " A.#")).toEqual(refused);
      expect(lastText(held + " .C [.^ A; .# {.. .#}; 1]; C.#")).toEqual(
        refused,
      );
    });

    it("ends a loop that never asks the frame itself", () => {
      expect(lastText(
        ".A [.# {_^ .f ()}]; .C [.^ A; .f {.. .#}; 1]; C .f ()",
      )).toEqual("$!.recursion-limit");
    });

    it("still refuses a size that reads itself", () => {
      const cyclic = "$!.cyclic-observation .#";
      expect(lastText(".C [.# {(_^ .#) + 1}; 1, 2]; C.#")).toEqual(cyclic);
      // The next frame's asks the frame that was asked, which is running.
      expect(lastText(
        ".A [.# {_^ .#}]; .C [.^ A; .# {(.. .#) + 1}; 1]; C.#",
      )).toEqual(cyclic);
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
      expect(lastText(".C [.f {.. ?:}; 1]; C .f ()")).toEqual(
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

  describe("the place, after a write", () => {
    // A write to a member held along `.^` copies that frame into its place.
    const chain = ".G [.who_ {. .g “G”}; .g 0; 9];" +
      " .P_ [.n 0; .bump_ {@n (n + 1)}; .who_ {BODY}; 7]; .P_.^ G;" +
      " .C_ [.g 0; 1]; .C_.^ P_;";
    const holding = (body: string): string => chain.replace("BODY", body);

    it("is kept by a closure that writes before it goes on", () => {
      const program = holding("@n (n + 1); .. .who_ ()");
      expect(lastText(program + " C_.who_ (); [C_.n, C_.g]")).toEqual(
        "[1, “G”]",
      );
    });

    it("is kept when the argument is what writes", () => {
      const program = holding(".. .who_ ()");
      expect(lastText(
        program + " C_.who_ (C_.bump_ ()); [C_.n, C_.g]",
      )).toEqual("[1, “G”]");
    });

    it("is kept by a closure held while the frame is written", () => {
      const program = holding(".. .who_ ()");
      expect(lastText(
        program + " .m C_.who_; C_.bump_ (); (m ()).g",
      )).toEqual("“G”");
    });

    it("is kept by an application that counts and then goes on", () => {
      expect(lastText(
        ".G [.apply_ {[“G”, _]}]; .P_ [.n 0; .apply_ {@n (n + _); .. .apply_ _}];" +
          " .P_.^ G; .make {[.^ P_;]}; ([1, 2, 3] | (make ())) .n",
      )).toEqual("6");
    });

    it("never goes back when the call shortens the chain", () => {
      // `f_` is found two steps along, and then `C_` has one step only.
      expect(lastText(
        ".Q [.f_ {“Q”}; 1]; .G [.f_ {.^ Q; .. .f_ ()}]; .P_ [2]; .P_.^ G;" +
          " .C_ [3]; .C_.^ P_; C_.f_ ()",
      )).toEqual("$!.name-missing .f_");
    });
  });

  describe("visibility", () => {
    it("reaches a `_name` further along, as its bare name does", () => {
      const next = ".P [._go {“P”}];";
      expect(lastText(
        next + " .C_ [.g {_go ()}; 1]; .C_.^ P; C_ .g ()",
      )).toEqual("“P”");
      expect(lastText(
        next + " .C_ [._go {.. ._go ()}; .g {_go ()}; 1]; .C_.^ P; C_ .g ()",
      )).toEqual("“P”");
    });

    it("refuses a `__name`, which belongs to the frame that holds it", () => {
      expect(lastText(
        ".P [.__go {“P”}]; .C_ [.g {.. .__go ()}; 1]; .C_.^ P; C_ .g ()",
      )).toEqual("$!.is-private .go");
    });

    it("does not open a `_name` to a program outside the frame", () => {
      expect(lastText(
        ".P [._go {“P”}]; .C_ [1]; .C_.^ P; C_ ._go ()",
      )).toEqual("$!.is-protected .go");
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
