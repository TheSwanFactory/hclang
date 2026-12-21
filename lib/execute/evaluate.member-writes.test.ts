import { expect } from "@std/expect";
import { describe, it } from "@std/testing/bdd";
import { evaluate } from "./evaluate.ts";
import { FrameResource } from "../frames/frame-resource.ts";
import { MemoryStore } from "../frames/resource-store.ts";
import { RESOURCE_ROOT_KEY } from "../frames/resource-binding.ts";
import { lastResultText as answer } from "../test-helpers.test.ts";

/** A declaration through a path writes a member (spec a21/14). */
describe("evaluate: member writes", () => {
  const shelf = ".shelf_ [.label 1; 10, 20];";

  describe("what the path writes", () => {
    it("replaces an element and leaves the name bound as it was", () => {
      expect(answer(shelf, ".shelf_.1 5;", "shelf_")).toBe("[.label 1; 10, 5]");
      expect(answer(shelf, ".shelf_.0 5;", "shelf_")).toBe("[.label 1; 5, 20]");
    });

    it("replaces a property", () => {
      expect(answer(shelf, ".shelf_.label 7;", "shelf_")).toBe(
        "[.label 7; 10, 20]",
      );
    });

    it("means the same with or without a space", () => {
      expect(answer(shelf, ".shelf_ .1 5;", "shelf_")).toBe(
        "[.label 1; 10, 5]",
      );
      expect(answer(shelf, ".shelf_ .label 7;", "shelf_.label")).toBe("7");
    });

    it("answers the value it wrote", () => {
      expect(answer(shelf, ".shelf_.1 5")).toBe("5");
      expect(answer(shelf, ".shelf_.owner 3")).toBe("3");
      expect(answer(shelf, "[.shelf_.owner 3; 2]")).toBe("[2]");
    });

    it("writes the value a held name follows, and no copy (a25/24i §3)", () => {
      expect(answer(shelf, "@other .shelf_; .shelf_.label 9;", "other.label"))
        .toBe("9");
      // Bound by value, it is shared, and the writer gets the copy (a25/27a).
      expect(answer(shelf, ".other shelf_; .shelf_.label 9;", "other.label"))
        .toBe("1");
    });

    it("binds a copy of a named value, so its name's writes stay its own (a25/24i §3)", () => {
      expect(answer(shelf, ".y_ [1]; .shelf_.0 y_; .y_.0 5;", "shelf_")).toBe(
        "[.label 1; [1], 20]",
      );
    });

    it("binds a member to nil", () => {
      expect(answer(shelf, ".shelf_.label ();", "shelf_")).toBe(
        "[.label (); 10, 20]",
      );
    });

    it("declares a parent", () => {
      expect(answer(
        ".a [.k 1;]; .b [.k 2;]; .x_ [.^ a; 5];",
        "[.x_.^ b, x_.k]",
      )).toBe("[[.k 2;], 2]");
      expect(answer(".b [.k 2;]; .x_ [5];", "[.x_.^ b, x_.k]")).toBe(
        "[[.k 2;], 2]",
      );
    });
  });

  describe("a member that is not there yet", () => {
    it("declares a missing property", () => {
      expect(answer(shelf, ".shelf_.owner 3;", "shelf_")).toBe(
        "[.label 1; .owner 3; 10, 20]",
      );
    });

    it("appends at the position one past the last element", () => {
      expect(answer(shelf, ".shelf_.2 5;", "shelf_")).toBe(
        "[.label 1; 10, 20, 5]",
      );
      expect(answer(".empty_ [];", ".empty_.0 5;", "empty_")).toBe("[5]");
    });

    it("refuses a position further out and writes nothing", () => {
      expect(answer(shelf, "[.shelf_.3 5, shelf_]")).toBe(
        "[$!.bounds-exceeded .3, [.label 1; 10, 20]]",
      );
    });
  });

  describe("authority", () => {
    it("refuses an unmarked name", () => {
      expect(answer(".fixed [10, 20];", "[.fixed.1 5, fixed]")).toBe(
        "[$!.not-mutable .fixed, [10, 20]]",
      );
    });

    it("takes its authority from the first name of the path", () => {
      const marked = ".outer_ [.inner_ [.n 1]; .plain [.n 1]];";
      expect(answer(marked, "[.outer_.plain.n 5, outer_.plain.n]")).toBe(
        "[5, 5]",
      );
      expect(answer(marked, "[.outer_.inner_.n 5, outer_.inner_.n]")).toBe(
        "[5, 5]",
      );
    });

    it("gives a later marked name no authority of its own", () => {
      const nest = ".outer [.inner_ [.n 1]];";
      expect(answer(nest, "[.outer.inner_.n 5, outer.inner_.n]")).toBe(
        "[$!.not-mutable .outer, 1]",
      );
    });

    it("writes through an element of a mutable name", () => {
      expect(answer(".rows_ [[.n 1;]];", "[.rows_.0.n 5, rows_]")).toBe(
        "[5, [[.n 5;]]]",
      );
    });

    it("writes through a computed name, since parentheses only group", () => {
      const setup = [".xs_ [10, 20, 30];", ".i 1;"];
      expect(answer(...setup, ".xs_ (.0 + i) 5;", "xs_")).toBe("[10, 5, 30]");
      expect(answer(...setup, ".xs_ (.2 - i) 5;", "xs_")).toBe("[10, 5, 30]");
    });

    it("keeps a path a path when its last name moves by a Count", () => {
      // `.xs_ .0 + i` is the path to element i, with or without the group.
      const setup = [".xs_ [10, 20, 30];", ".i 1;"];
      expect(answer(...setup, ".xs_ .0 + i 5;", "xs_")).toBe("[10, 5, 30]");
      expect(answer(...setup, ".xs_ .2 - i 5;", "xs_")).toBe("[10, 5, 30]");
      expect(answer(".fixed [10, 20];", "[.fixed .0 + 1 5]")).toBe(
        "[$!.not-mutable .fixed]",
      );
    });

    it("reads a method call's authority from the first name too", () => {
      const cell = "[.n 1; .set_ {@n _;}]";
      expect(answer(`.h_ [.inner ${cell}];`, "h_.inner.set_ 9;", "h_.inner.n"))
        .toBe("9");
      expect(answer(`.h [.inner_ ${cell}];`, "h.inner_.set_ 9;", "h.inner_.n"))
        .toBe("1");
    });

    it("writes through a constant mutable name, whose binding stays", () => {
      expect(answer(".Shelf_ [10, 20];", ".Shelf_.1 5;", "Shelf_")).toBe(
        "[10, 5]",
      );
    });

    it("keeps a constant member constant", () => {
      expect(answer(".x_ [.Kind 1];", "[.x_.Kind 2, x_.Kind]")).toBe(
        "[$error{$is-constant .Kind}, 1]",
      );
    });

    it("grades visibility from where the write is written", () => {
      const hidden = ".x_ [.__p 1; ._q 2];";
      expect(answer(hidden, ".x_.__p 5")).toBe("$!.is-private .p");
      expect(answer(hidden, ".x_._q 5")).toBe("$!.is-protected .q");
    });

    it("checks the member's schema", () => {
      const typed = ".x_ [.n <1, 2>; .n 1];";
      expect(answer(typed, ".x_.n 3")).toBe("$!.type-error .n <1, 2> 3");
      expect(answer(typed, ".x_.n 2;", "x_.n")).toBe("2");
    });
  });

  describe("a path that names no aggregate", () => {
    it("misses a name that is not bound", () => {
      expect(answer(".nowhere.n 5")).toContain("$!.name-missing");
    });

    it("writes a member into any value a marked name holds (a25/24i §5)", () => {
      expect(answer(".n_ 3;", ".n_.x 1;", "n_.x")).toBe("1");
      expect(answer(".o_ [.k 3;];", ".o_.k.x 1;", "o_.k.x")).toBe("1");
      expect(answer(".n 3;", ".n.x 1")).toBe("$!.not-mutable .n");
    });

    it("writes a member into a field a mutating method's path holds", () => {
      expect(answer(".o_ [.n 3; .m_ {.n.x 1;};];", "o_.m_ ();", "o_.n.x"))
        .toBe("1");
      expect(answer(".o [.n 3; .m {.n.x 1;};];", "o.m ()")).toBe(
        "$!.not-mutable .n",
      );
    });

    it("answers the member's setter while no value has arrived", () => {
      expect(answer(shelf, ".shelf_.label")).toBe(".label");
    });
  });

  describe("inside a body", () => {
    it("writes a name the closure reads", () => {
      expect(answer(".x_ [10, 20]; .f {.x_.0 _;};", "f 7;", "x_")).toBe(
        "[7, 20]",
      );
    });

    it("lands on the copy during a functional update", () => {
      const bag = ".Bag [.items_ [1, 2]; .first_ {.items_.0 _;}]; .bag Bag;";
      expect(answer(bag, "[(bag.first_ 9).items_, bag.items_]")).toBe(
        "[[9, 2], [1, 2]]",
      );
    });

    it("writes the receiver's member through a mutable handle", () => {
      const bag = ".bag_ [.items_ [1, 2]; .first_ {.items_.0 _;}];";
      expect(answer(bag, "bag_.first_ 9;", "bag_.items_")).toBe("[9, 2]");
    });

    it("writes through its own place inside a functional update (a25/27e T4)", () => {
      expect(answer(
        ".count 0; .o [.v 1; .bump_ {@count 5;};];",
        "[o.bump_ (), count]",
      )).toBe("[[.v 1; .bump_ { @count 5; };], 5]");
      expect(answer(
        ".c_ [.n 0;]; .o [.k 0; .bump_ {.c_.n 1; @k 1;};];",
        ".r (o.bump_ ());",
        "[c_.n, r.k, o.k]",
      )).toBe("[1, 1, 0]");
    });

    it("keeps an aggregate whose declared application answers nothing", () => {
      expect(answer(".d_ [.apply_ {()}; 3];", "[d_ 5]")).toBe(
        "[[.apply_ { () }; 3]]",
      );
    });

    it("refuses an element key declared at the head of a statement", () => {
      expect(answer("[.1 5]")).toBe("$!.numeric-key .1");
    });

    it("copies a shared value a closure writes through its enclosing name", () => {
      expect(answer(
        ".Cell [.n 0; .set_ {@n 5}]; .cell_ Cell; " +
          ".bump {cell_.set_ (); cell_.n};",
        "[bump (), cell_.n, Cell.n]",
      )).toBe("[5, 5, 0]");
    });

    it("copies a shared member it reaches through a held parent", () => {
      expect(answer(
        ".o_ [.^ [.m [.n 1;];];]; .keep o_.m; .o_.m.n 5;",
        "[o_.m.n, keep.n]",
      )).toBe("[5, 1]");
    });

    it("copies a shared parent's member before writing it (a25/27a §1)", () => {
      const source = ".base_ [.items_ [1];]; " +
        ".derived [.^ base_; .put_ {.items_.0 _;};];";
      expect(answer(source, ".r (derived.put_ 9);", "[r.items_, base_.items_]"))
        .toBe("[[9], [1]]");
    });

    it("refuses a resumed walk's write into its closure's scope", () => {
      expect(answer(
        ".x_ [1]; .f {(.x_.0 9)};",
        "[(f & {_}) | (), x_]",
      )).toBe("[$!.resumed-write .x_, [1]]");
    });

    it("refuses a write through an import's view of its caller", () => {
      const store = new MemoryStore();
      store.write("m.hc", ".poke {.k_.0 2};");
      const result = evaluate(".k_ [1]; M <- './m.hc';\n[M.poke (), k_]", {
        [RESOURCE_ROOT_KEY]: FrameResource.root(store),
      });
      expect(result.at(-1).toString()).toBe("[$!.read-only-scope .k_, [1]]");
    });
  });

  describe("a name applied to a name (spec a21/17)", () => {
    it("is a path, however the two are grouped", () => {
      const source = ".x_ [.n 1; 10, 20];";
      expect(answer(source, ".x_ (.n) 7;", "x_.n")).toBe("7");
      expect(answer(source, "(.x_ .1) 5;", "x_")).toBe("[.n 1; 10, 5]");
      expect(answer(source, "(.x_) (.1) 5;", "x_")).toBe("[.n 1; 10, 5]");
    });

    it("reads a name that is not bound as the head of the path", () => {
      expect(answer(".plus .+")).toContain("$!.name-missing");
      expect(answer(".k (.x)")).toContain("$!.name-missing");
      expect(answer(".k @x")).toContain("$!.name-missing");
    });

    it("leaves an element key at the head comparing as a key", () => {
      expect(answer(".1 .< .2")).toBe("<>");
    });

    it("stores a reserved observer, which names no member", () => {
      expect(answer(".k .<>;", "k")).toBe(".<>");
    });
  });

  describe("an alias (spec a21/17)", () => {
    it("sets the name defined earlier when it is applied to a value", () => {
      expect(answer(".x 1; @x 5;", "x")).toBe("5");
      expect(answer(".x 1; @x ();", "[x, 1]")).toBe("[(), 1]");
    });

    it("never defines a name by a value", () => {
      expect(answer("@nowhere 5")).toContain("$!.name-missing");
      expect(answer("@")).toContain("$!.name-missing");
    });

    it("holds a name it is applied to, defined earlier or not", () => {
      expect(answer(".o [.x 5]; @k .x;", "[k, o k]")).toBe("[.x, 5]");
      expect(answer(".k 1; @k .x;", "k")).toBe(".x");
    });

    it("holds the name alone, not what that name is bound to", () => {
      expect(answer(".x 1; .o [.x 5]; @k .x;", "[k, o k, x]")).toBe(
        "[.x, 5, 1]",
      );
    });

    it("holds an operator, a size and an element key", () => {
      expect(answer("@plus .+; @mod .%%;", "[2 plus 3, 7 mod 3]")).toBe(
        "[5, 1]",
      );
      expect(answer("@count .#; @less .<;", "[[1, 2, 3] count, 3 less 2]"))
        .toBe("[3, ()]");
      expect(answer("@k .1;", "[k + 1, [10, 20, 30] k]")).toBe("[.2, 20]");
    });

    it("lets a name bind the name a value holds", () => {
      expect(answer("@k .x; .j k;", "j")).toBe(".x");
    });

    it("selects a member when a value is applied to it", () => {
      expect(answer(".o [.x 5];", "o @x")).toBe("5");
    });

    it("may be written in a method that may not set it", () => {
      const cell = ".c [.n 1; .poke {@n 2}];";
      expect(answer(cell, "[c.poke ()]")).toBe(
        "[$!.method-not-mutating @n]",
      );
    });
  });

  describe("a path that begins with the receiver, `.` (spec a21/19)", () => {
    const row = ".row_ [.n 1; .first_ {. .0 _;}; .name_ {. .n _;}; " +
      ".push_ {. (.0 + (_^ .#)) _;}; .peek {. .0 _}; 10, 20];";

    it("binds the receiver's member and element in a mutating method", () => {
      expect(answer(row, "row_.name_ 5;", "row_.n")).toBe("5");
      expect(answer(row, "row_.first_ 5;", "row_ & {_}")).toBe("[5, 20]");
    });

    it("appends one past the end, as any path does", () => {
      expect(answer(row, "row_.push_ 7; row_.push_ 8;", "row_ & {_}")).toBe(
        "[10, 20, 7, 8]",
      );
      expect(answer(".r_ [.far_ {. .9 _}; 10];", "[r_.far_ 5]")).toBe(
        "[$!.bounds-exceeded .9]",
      );
    });

    it("declares a member the receiver does not have", () => {
      expect(answer(".r_ [.tag_ {. .label _;}];", "r_.tag_ 5;", "r_.label"))
        .toBe("5");
    });

    it("binds the copy a functional update answers", () => {
      expect(answer(
        row,
        ".fixed row_; .next (fixed.first_ 5);",
        "[fixed & {_}, next & {_}]",
      )).toBe("[[10, 20], [5, 20]]");
    });

    it("needs a mutating method", () => {
      expect(answer(row, "[row_.peek 5]")).toBe(
        "[$!.method-not-mutating .]",
      );
    });

    it("keeps the member's own rules", () => {
      expect(answer(".r_ [.K 1; .k_ {. .K _}];", "[r_.k_ 2]")).toBe(
        "[$error{$is-constant .K}]",
      );
    });

    it("binds nothing itself, and names nothing outside a method", () => {
      expect(answer(".r_ [.self_ {. _}];", "[r_.self_ 5]")).toBe(
        "[$!.not-declarable .]",
      );
      expect(answer("[. .x 5]")).toBe("[$!.name-missing “.”;]");
    });

    it("leaves an alias of an element as no name", () => {
      expect(answer(".r_ [.s_ {@0 _}; 10];", "[r_.s_ 5]")).toBe(
        "[$!.name-missing “0”;]",
      );
    });
  });

  describe("a path that ends in the parent, `.name.^ base` (spec a21/21)", () => {
    const base = ".Base [.apply {7}; .kind “base”;];";

    it("declares the parent of what the name holds", () => {
      expect(answer(base, ".d_ [3, 1];", ".d_.^ Base;", "[d_.kind, d_ 5]"))
        .toBe("[“base”, 7]");
    });

    it("collects elements before the parent's Apply can take them", () => {
      expect(answer(
        base,
        ".make {.d_ (_ | [.# 9;]); .d_.^ Base; d_};",
        ".x (make [3, 1]);",
        "[x.#, x & {_}, x 5]",
      )).toBe("[9, [3, 1], 7]");
    });

    it("needs a marked first name, like any path", () => {
      expect(answer(base, ".d [3, 1];", "[.d.^ Base]")).toBe(
        "[$!.not-mutable .d]",
      );
    });

    it("still refuses a value applied to `.^` where nothing is built", () => {
      expect(answer(base, ".^ Base")).toBe("$!.parent-not-declarable .^");
      expect(answer(base, ".c [.peek {.^ Base}];", "[c.peek ()]")).toBe(
        "[$!.method-not-mutating .^]",
      );
    });

    it("refuses a cycle, as a parent declaration does (a25/27a §2.2)", () => {
      expect(answer(".a_ [.x 1];", ".a_.^ a_")).toContain("$!.cyclic-parent");
    });
  });

  describe("the place decides (spec a25/27e)", () => {
    const log = ".log_ [.n 0; .tick_ {@n (n + 1);};];";

    it("an arrow observes the place it was registered through (T3)", () => {
      const source = ".x_ [.v 1;]; .y_ x_; " + log + " x_ -> {log_.tick_ ()};";
      expect(answer(source, ".y_.v 5;", "log_.n")).toBe("0");
      expect(answer(source, ".y_.v 5; .x_.v 9;", "log_.n")).toBe("1");
    });

    it("a call's argument is read through the caller's place (T1)", () => {
      const base = ".base_ [.key 42;];";
      // Read directly in the call, the argument carries the caller's place.
      expect(answer(base, "{@key 113} base_;", "base_.key")).toBe("113");
      expect(answer(base, "{{@key 113} ()} base_;", "base_.key")).toBe("113");
      // Stored, it is a value: `_` bound to a name, and a closure the call
      // answered, hold no authority.
      expect(answer(base, "{.a_ _; .a_.key 7} base_;", "base_.key"))
        .toBe("42");
      const made = ".k ({{@key 113}} base_);";
      expect(answer(base, made, "k ()")).toContain("$!.not-mutable @key");
      expect(answer(base, made, "k ();", "base_.key")).toBe("42");
      expect(answer(base, ".k ({.h _; {h.key}} base_);", "k ()")).toBe("42");
    });

    it("a write replaces the exact slot it came by (F1)", () => {
      expect(answer(
        ".x [.v 1;]; .s_ [x, x]; .s_.0.v 5;",
        "[x.v, (s_ .0).v, (s_ .1).v]",
      )).toBe("[1, 5, 1]");
    });

    it("checks a write before it copies anything (F2)", () => {
      expect(answer(
        ".x_ [.v <0.<>> 1;]; .y x_; .x_.v “s”;",
        "[x_ === y, x_.v]",
      )).toBe("[<>, 1]");
    });

    it("copies a path top-down, so a shared holder never shows the write", () => {
      expect(answer(
        ".x_ [.b [.v 1;];]; .y x_; .x_.b.v 5;",
        "[y.b.v, x_.b.v]",
      )).toBe("[1, 5]");
    });
  });
});
