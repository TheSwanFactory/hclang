import { expect } from "@std/expect";
import { describe, it } from "@std/testing/bdd";

import { FrameWord } from "../frames.ts";
import { evaluate } from "../execute/evaluate.ts";

const answer = (source: string): string => evaluate(source).at(-1).toString();

describe("walking a closure (#429)", () => {
  it("yields the atoms of the body, in order, without evaluating", () => {
    expect(answer("{4 + 5} & {_}")).toEqual("[4, +, 5]");
    expect(answer("{{1 + 2}} & {_}")).toEqual("[{ 1 + 2 }]");
    expect(answer("{} & {_}")).toEqual("[]");
  });

  it("counts the atoms it yields, instead of running the body", () => {
    expect(answer("{4 + 5}.#")).toEqual("3");
    expect(answer("{4 + 5}.##")).toEqual("10");
    expect(answer(".f {4 + 5}; [f.#, f ()]")).toContain("[3, 9]");
  });

  it("keeps statements and declarations, with `;` as an atom", () => {
    expect(answer("{.a 1; a + 2} & {“” _}"))
      .toEqual("[“.a”, “1”, “;”, “a”, “+”, “2”]");
    expect(answer("{1 + 2; 3 * 4}.#")).toEqual("7");
    expect(answer("{.a 1} && {_}")).toEqual("[[.0, .a], [.1, 1]]");
  });

  it("keeps `,` and a tight expression, so the walk is the source (a16)", () => {
    expect(answer("{.a 1; a + 2, b} & {“” _}"))
      .toEqual("[“.a”, “1”, “;”, “a”, “+”, “2”, “,”, “b”]");
    expect(answer("{1, 2}.#")).toEqual("3");
    // Terms that abut bind before their neighbour applies: one atom.
    expect(answer("{f o.x} & {“” _}")).toEqual("[“f”, “(o .x)”]");
    expect(answer(".o [.x 5]; .f {_ + 1}; [{f o.x} (), {f (o .x)} ()]"))
      .toContain("[6, 6]");
    // A fold re-reads both: the comma as a term boundary, the tight
    // expression as itself.
    expect(answer(".y [.v 5]; ({+ y.v} & {_}) | 1")).toEqual("6");
    // A comma expression is a group, in a closure as at top level (#443).
    expect(answer("({1, 2} & {_}) | ()")).toEqual("(1, 2)");
  });

  it("walks a source aggregate as a body, statements and bindings kept (a16)", () => {
    expect(answer(".f {.a 1; (.a 2; a)}; ((f & {_}) .3) & {“” _}"))
      .toContain("[“.a”, “2”, “;”, “a”]");
    // Its own declaration shadows the enclosing one, as it does when run.
    expect(answer(
      ".f {.a 1; (.a 2; a)}; .w (f & {_}); .i ((w .3) & {_}); [(i .3) === (i .0), (i .3) === (w .0), f ()]",
    )).toContain("[<>, (), (.a 2; 2)]");
    expect(answer(".f {.a 1; [a, b]}; ((f & {_}) .3) & {“” _}"))
      .toContain("[“a”, “,”, “b”]");
    // A value walks as its elements, statements left out, as before.
    expect(answer("(.a 2; a) & {_}")).toEqual("[2]");
  });

  it("prints a source aggregate as it was written (a16)", () => {
    expect(answer("“” {.a 1; (.a 2; a)}")).toEqual("“{ .a 1; (.a 2; a) }”");
    expect(answer("“” {.a 1; [a + 1, b]}")).toEqual("“{ .a 1; [a + 1, b] }”");
    expect(answer(".f {(1 + 2) * 3}; [“” f, f ()]")).toContain(
      "[“{ (1 + 2) * 3 }”, 9]",
    );
  });

  it("prints a closure as it was written, so it reads back (a16)", () => {
    expect(answer("“” {.a 1; a + 2, b}")).toEqual("“{ .a 1; a + 2, b }”");
    expect(answer("“” {f o.x}")).toEqual("“{ f (o .x) }”");
    expect(answer("“” {4 + 5}")).toEqual("“{ 4 + 5 }”");
  });

  it("yields a name that never resolves, wherever it is carried", () => {
    expect(answer(".x 5; {x} & {_}")).toContain("[x]");
    expect(answer(".x 5; .n (({x} & {_}) .0); [n, “” n, (“” n) = “x”]"))
      .toContain("[x, “x”, <>]");
    expect(answer(".w (({x} & {_}) .0); .z [w]; z")).toContain("[x]");
    expect(
      answer(
        "[(({x} & {_}) .0) = (({x} & {_}) .0), (({x} & {_}) .0) = (({y} & {_}) .0)]",
      ),
    )
      .toEqual("[<>, ()]");
  });

  it("performs no effect written in the body", () => {
    expect(answer("{'clock:now' | []} & {“” _}"))
      .toEqual("[“'clock:now'”, “|”, “[]”]");
  });

  it("walks an aggregate written in the body as its own atoms", () => {
    // A source aggregate walks as a body, its `,` kept (spec a16).
    expect(answer("(({[1, [2, 3]]} & {_}) .0) & {“” _}"))
      .toEqual("[“1”, “,”, “[2, 3]”]");
    expect(answer("(((({[1, [2, 3]]} & {_}) .0) & {_}) .2) & {“” _}"))
      .toEqual("[“2”, “,”, “3”]");
    expect(answer("[1 + 2] & {_}")).toEqual("[3]");
  });

  it("leaves the closure unchanged by a call in between", () => {
    expect(answer(
      ".f {.a _; [a, a]}; .b (f & {“” _}); .r (f 1); .c (f & {“” _}); [b = c, r]",
    )).toContain("[<>, [1, 1]]");
  });

  it("folds the atoms from the receiver, its first running answer (a25/25b §5)", () => {
    // `|` applies each element to the running answer, which is what the
    // evaluator does with terms, so `{+ 1} | 5` is `5 + 1`. It is not a
    // call: nothing binds `_`, and the receiver is not a scope.
    expect(answer("{4 + 5} | ()")).toEqual("9");
    expect(answer("{+ 1} | 5")).toEqual("6");
    expect(answer(".y 7; {* y} | 6")).toEqual("42");
    expect(answer("{{+ _} | 3} 7")).toEqual("10");
    expect(answer("{.a 1; a + 2} | ()")).toEqual("3");
    expect(answer("{1; 2} | ()")).toEqual("2");
    // An aggregate receiver collects, as `[] 4 + 5` does.
    expect(answer("{4 + 5} | []")).toEqual(answer("[] 4 + 5"));
    expect(answer(".y 1; .f {+ y}; f | 5")).toEqual("6");
    expect(answer(".y 7; .f {* y}; (f & {_}) | 6")).toEqual("42");
    expect(answer(".f {+ 1}; .g (f & {_}); [g | 5, g | 10]"))
      .toContain("[6, 11]");
    expect(answer("{x} | 5")).toContain("$!.name-missing");
  });

  it("folds every body shape from the receiver (a25/25b §5)", () => {
    // Nothing to fold answers the receiver, as an empty stream does.
    expect(answer("{} | 5")).toEqual("5");
    // A body that opens with an aggregate or a closure applies it to the
    // receiver, as the same terms written after it do.
    expect(answer("{[1]} | 5")).toEqual(answer("5 [1]"));
    expect(answer("{{2}} | 5")).toEqual(answer("5 {2}"));
    // A terminated statement answers nothing.
    expect(answer("{1;} | 5")).toEqual(answer("{1;} ()"));
    // A fold that never ends is an HC failure, not a host exception.
    expect(answer(".f {f | ()}; f | ()")).toEqual("$!.recursion-limit");
  });

  it("calls a closure only when it is applied (a25/25b §5)", () => {
    expect(answer("{_ + 1} 5")).toEqual("6");
    // Folded, the body reads as if written after the receiver.
    expect(answer("{_ + 1} | 5")).toEqual(answer("5 _ + 1"));
    expect(answer("{_ + 1} | 5")).not.toEqual("6");
  });

  it("ends a statement at a collected `;`, as the body does (a25/25b §5)", () => {
    expect(answer("({1; 2;} & {_}) | ()")).toEqual(answer("{1; 2;} | ()"));
    expect(answer("({1; 2} & {_}) | ()")).toEqual(answer("{1; 2} | ()"));
    expect(answer("({1; 2} & {_}) | ()")).toEqual("2");
  });

  describe("resuming where the closure was bound (a17)", () => {
    it("finishes a walk's evaluation in its closure's scope", () => {
      expect(answer(".o [.x 5]; .f {_ + 1}; ({f o.x} & {_}) | ()"))
        .toEqual("6");
      expect(answer(".a 1; .f {{a}}; ((f & {_}) .0) | ()")).toEqual("1");
    });

    it("reads names where the closure was bound, never in the receiver", () => {
      expect(answer(".a 1; .p {+ a}; (p & {_}) | 7")).toEqual("8");
      expect(answer(".a 1; .p {a}; (p & {_}) | (.a 7)")).toEqual("1");
    });

    it("resumes each atom in its own scope, never the fold's", () => {
      expect(answer(
        ".a 1; .p {a}; .q ({.a 2; {a}} ()); ([p, {+}, q] &| {_ & {_}}) | ()",
      )).toEqual("3");
      expect(answer(".a 1; .p {a}; {.a 5; (p & {_}) | ()} ()"))
        .toEqual("1");
      expect(answer(".b 10; .p {+ b}; {.b 20; (p & {_}) | 1} ()"))
        .toEqual("11");
    });

    it("applies a name to the receiver, even one of the site's layers", () => {
      expect(answer(".p {.x}; .o [.x 7]; {(p & {_}) | _} o")).toEqual("7");
    });

    it("folds a held aggregate in its closure's scope, either way", () => {
      expect(answer(".a 1; .f {[a]}; {.a 5; ((f & {_}) .0) | ()} ()"))
        .toEqual("1");
      expect(answer(".a 1; .f {[a]}; {.a 5; (((f & {_}) .0) & {_}) | ()} ()"))
        .toEqual("1");
      expect(answer("[({[1, 2]} & {_}) | (), ({(1 + 2)} & {_}) | ()]"))
        .toEqual("[[1, 2], 3]");
    });

    it("reads deeper argument levels in the closure's chain", () => {
      expect(answer(
        ".mk {{__}}; .p (mk 7); [p 9, (p & {_}) | (), {(p & {_}) | ()} 4]",
      )).toContain("[7, 7, 7]");
    });

    it("keeps each resumed term its own class", () => {
      expect(answer(".x 5; .f {x .<^>}; f ()")).toContain(
        "$!.schema-missing .x",
      );
      // The fold puts its receiver ahead of the statement, so it reads as
      // `() x .<^>` does, written where the closure was. Nil is no holder,
      // so both read the scope's schema for `x` (spec a25/31a).
      const id = /\.\d+\./;
      expect(answer(".x 5; .f {x .<^>}; (f & {_}) | ()").replace(id, "."))
        .toEqual(answer(".x 5; () x .<^>").replace(id, "."));
      expect(answer(".x 5; () x .<^>")).toContain("$!.schema-missing .x");
    });

    it("refuses a resumed write outside its own frame", () => {
      for (const body of ["{@a b}", "{(@a b)}"]) {
        expect(answer(
          `.a 1; .b 9; .f ${body}; [{.a 3; [(f & {_}) | (), a]} (), a]`,
        )).toContain("[[$!.resumed-write @a, 3], 1]");
      }
      expect(answer(".a 1; .f {.a 9; @a 10; a}; [f (), (f & {_}) | (), a]"))
        .toContain("[10, 10, 1]");
    });

    it("declares into its own frame, never the closure's scope", () => {
      expect(answer(".a 1; .r (({.a 9; a} & {_}) | ()); [r, a]"))
        .toContain("[9, 1]");
    });

    it("discloses the values the body names, read-only", () => {
      expect(answer(".s 42; .f {.k s; 0}; [f (), [((f & {_}) .1)] | ()]"))
        .toContain("[0, 42]");
    });

    it("keeps a compound atom transparent: printed, walked and counted", () => {
      expect(answer("“” ({f o.x} & {_})")).toEqual("“[f, (o .x)]”");
      expect(answer("(({f o.x} & {_}) .1) & {“” _}")).toEqual("[“o”, “.x”]");
      expect(answer("(({f o.x} & {_}) .1).#")).toEqual("2");
    });

    it("answers as the call when the whole walk resumes", () => {
      for (
        const body of [
          "{.a 1; .b (a + 1); [a, b]}",
          "{.a 1; {.a 2; a} ()}",
          "{x * 2}",
          "{.a 1; (.a 2; a)}",
          "{.n 3; n [7]}",
        ]
      ) {
        const [called, resumed] = evaluate(
          `.x 5; .f ${body}; [f (), (f & {_}) | ()]`,
        ).at(-1).asArray();
        expect(resumed.toString()).toEqual(called.toString());
      }
      expect(answer(".f {.a 1; {a}}; [(f ()) (), ((f & {_}) | ()) ()]"))
        .toContain("[1, 1]");
    });

    it("answers as a call of that part when part of a walk resumes", () => {
      // The inner `{a}` is a step of the outer's execution, frozen as a
      // closure of its own only once that execution reaches it.
      const part = answer(".f {.a 1; {a}}; ((f & {_}) .3) | ()");
      const alone = answer(".f {{a}}; (f ()) ()");
      expect(part).toContain("$!.name-missing");
      expect(alone).toContain("$!.name-missing");
    });
  });

  it("keeps a word under every application that is not a fold", () => {
    expect(answer("{x} & {“” _}")).toEqual("[“x”]");
    expect(answer(".w (({x} & {_}) .0); [w]")).toContain("[x]");
  });

  it("equals the written name with its spelling, either way round", () => {
    expect(answer("[({x} & {_}) .0 = (.x), (.x) = (({x} & {_}) .0)]"))
      .toEqual("[<>, <>]");
    expect(answer("[(({x} & {_}) .0) = (.y)]")).toEqual("[()]");
  });

  describe("binding identity, `===`", () => {
    it("tells shadowed names apart, and keeps a lookup with its declaration", () => {
      expect(answer(
        ".c {.a 1; {.a 2; a}}; .o ((c & {_}) .0); .i (((c & {_}) .3) & {_}); [(i .3) === (i .0), (i .3) === o, (i .3) = o]",
      )).toContain("[<>, (), <>]");
    });

    it("resolves a lookup to the declaration before it, in order", () => {
      expect(answer(
        ".f {.a 1; .b a; b}; .w (f & {_}); [(w .4) === (w .0), (w .6) === (w .3), (w .6) === (w .0)]",
      )).toContain("[<>, <>, ()]");
      expect(
        answer(
          ".f {a; .a 1}; .w (f & {_}); [(w .0) === (w .2), (w .0) = (w .2)]",
        ),
      )
        .toContain("[(), <>]");
    });

    it("keeps a lookup's binding below a group or an array written in the body", () => {
      // A group is scoped inside the body that holds it, so a name inside it
      // resolves to the declaration before it, exactly as execution does.
      // The walk used to lose the binding at every group (Figure 004.08).
      const cond =
        ".f {.k _; (k = 3) ? {1} : {2}}; .w (f & {_}); .c ((((w .3) & {_}) .0) & {_}); [(c .0) === (w .0), (c .0) === (({k} & {_}) .0)]";
      expect(answer(cond)).toContain("[<>, ()]");
      const array =
        ".f {.a 1; [a]}; .w (f & {_}); .e (((w .3) & {_}) .0); [e === (w .0)]";
      expect(answer(array)).toContain("[<>]");
    });

    it("gives a member name no local binding", () => {
      expect(
        answer(
          ".f {.a 1; o .a}; .w (f & {_}); [(w .4) === (w .0), (w .4) = (w .0)]",
        ),
      )
        .toContain("[(), <>]");
    });

    it("answers alike for a closure walked before or after the one around it", () => {
      expect(
        answer(".f {.a _; {a}}; .g (f 1); ((g & {_}) .0) === ((f & {_}) .0)"),
      )
        .toEqual("<>");
      expect(
        answer(
          ".c {.a 1; {a}}; .i (((c & {_}) .3) & {_}); (i .0) === ((c & {_}) .0)",
        ),
      )
        .toEqual("<>");
    });

    it("identifies free names by spelling, because each call resolves them", () => {
      expect(
        answer(
          "[({x} & {_}) .0 === (({x} & {_}) .0), ({x} & {_}) .0 === (({y} & {_}) .0)]",
        ),
      )
        .toEqual("[<>, ()]");
    });
  });

  describe("a name kept in a variable", () => {
    it("reads the member later, applied by an aggregate", () => {
      expect(answer(".o [.x 5]; @k .x; o k")).toEqual("5");
      expect(answer(".o [.x 5, .y 6]; .ks [.x, .y]; ks & o")).toContain(
        "[5, 6]",
      );
      // A name applied to a closure reads the closure (spec a25/11, R1-1),
      // so a closure receives a name only inside an aggregate.
      expect(answer(".o [.x 5, .y 6]; .ks [[.x], [.y]]; ks & {o (_ .0)}"))
        .toContain("[5, 6]");
    });

    it("prints and compares as the name", () => {
      expect(answer("@k .x; [k, “” k, k = (.x), k = (.y)]"))
        .toContain("[.x, “.x”, <>, ()]");
      expect(answer("“” .x")).toEqual("“.x”");
    });

    it("carries no write authority over the scope it was written in", () => {
      expect(answer("@k .x; k 7; x")).toContain("$!.name-missing");
    });

    it("holds the name only, whatever that name is bound to", () => {
      expect(answer(".x 1; @k .x; k")).toEqual(".x");
    });
  });

  describe("a word says its kind (a36/09)", () => {
    const kinds = ".Name ((({.a} & {_}) .0).<>); " +
      ".Look ((({a} & {_}) .0).<>); " +
      ".Op ((({a + b} & {_}) .1).<>); " +
      ".End ((({a; b} & {_}) .1).<>)";
    const asked = "{[_ ~ Name, _ ~ Look, _ ~ Op, _ ~ End]}";

    it("tells a name, a lookup, an operator and an end apart by type", () => {
      expect(answer(`${kinds}; ({.a b + 1; c, d} & {_}) & ${asked}`)).toEqual(
        "[[<>, (), (), ()], [(), <>, (), ()], [(), (), <>, ()], " +
          "[(), (), (), ()], [(), (), (), <>], [(), <>, (), ()], " +
          "[(), (), (), <>], [(), <>, (), ()]]",
      );
    });

    it("takes the kind from the source, never from the spelling", () => {
      // `_` is looked up, and `.<` is written as a name.
      expect(answer(`${kinds}; ({_ .< b ^ c} & {_}) & ${asked}`)).toEqual(
        "[[(), <>, (), ()], [<>, (), (), ()], [(), <>, (), ()], " +
          "[(), (), <>, ()], [(), <>, (), ()]]",
      );
    });

    it("keeps `=` for the spelling, and `==` within a kind", () => {
      expect(
        answer(".ps ({.a a} & {_}); [(ps .0) = (ps .1), (ps .0) == (ps .1)]"),
      )
        .toEqual("[<>, ()]");
      expect(answer(".ps ({a a} & {_}); (ps .0) == (ps .1)")).toEqual("<>");
    });

    it("gives a walked curry's operator the kind of an operator", () => {
      expect(answer(`${kinds}; ((1 +) & {_}) & {_ ~ Op}`)).toEqual("[(), <>]");
    });

    it("resumes each kind as it was written", () => {
      expect(answer("({.a 3; a + 4} & {_}) | ()")).toEqual("7");
    });
  });

  describe("a closure under a scope, walked under it (a36/09)", () => {
    const held = ".plus (.x, .y)^{x + y}; " +
      ".sums (.law, .r)^{.e (r + 1); (law [e, e]) = 12}; " +
      ".held ((.law plus, .r 5) ^ sums)";

    it("reads a piece under the values the signature gives", () => {
      expect(answer(".g (.r 5)^{r + 1}; (g & {_}) & {[_] | ()}"))
        .toEqual("[5, (() +), 1]");
      expect(answer(`${held}; [(held & {_}) .1] | ()`)).toEqual("6");
    });

    it("folds a held call's walk to what the call answers", () => {
      expect(answer(`${held}; [held (), (held & {_}) | ()]`))
        .toEqual("[<>, <>]");
    });

    it("reads a value the fold declares before the signature's", () => {
      expect(answer(".g (.r 5)^{r + 1}; (({.r 7;} & {_}) + (g & {_})) | ()"))
        .toEqual("8");
    });

    it("reads the signature's value before the scope it was bound in", () => {
      expect(answer(".r 100; .g (.r 5)^{r + 1}; [(g & {_}) | (), r]"))
        .toEqual("[6, 100]");
    });

    it("leaves a name the signature gives no value as it was", () => {
      expect(answer(".h (.a, .b 2)^{a + b}; (h & {_}) & {([_] | ()) $! {0}}"))
        .toEqual("[0, (() +), 2]");
    });
  });

  describe("pieces made into one piece (a36/09b)", () => {
    const group = ".Group ((({(a b) c} & {_}) .0).<>)";
    const semi = ".semi (({a; b} & {_}) .1)";

    it("makes the group a walk would hold, which walks back to them", () => {
      expect(answer(".ps ({10 + x} & {_}); [{} ps, ({} ps) & {_}, ({} ps).#]"))
        .toEqual("[(10 + x), [10, +, x], 3]");
      expect(answer(`${group}; ({} ({10 + x} & {_})) ~ Group`)).toEqual("<>");
    });

    it("equals the group it was walked from", () => {
      const walked = ".w ({(1 + x) * 3} & {_})";
      expect(answer(`${walked}; ({} ((w .0) & {_})) = (w .0)`)).toEqual("<>");
      expect(answer(".w ({(.a 1; a + 2) * 3} & {_}); {} ((w .0) & {_})"))
        .toEqual("(.a 1; a + 2)");
      expect(answer(".w ({(1, 2) 3} & {_}); {} ((w .0) & {_})"))
        .toEqual("(1, 2)");
    });

    it("stands as one term where a group was rewritten (08c, section 4)", () => {
      const rewritten = `${semi}; .m ({(1 + x) * 3} & {_}); ` +
        ".in (((m .0) & {_}) && {((_ .0) = .0) ? {10} : {_ .1}})";
      expect(
        answer(`${rewritten}; ([.x, 5, semi] + [{} in, m .1, m .2]) | ()`),
      ).toEqual("45");
    });

    it("runs nothing until it is folded", () => {
      expect(answer(".y 7; .one ({} ({y + 1} & {_})); [one (), one 5]"))
        .toEqual("[(y + 1), 5]");
      expect(answer(".y 7; .one ({} ({y + 1} & {_})); [one | (), [one] | ()]"))
        .toEqual("[8, 8]");
    });

    it("resumes each piece where it was walked", () => {
      expect(
        answer(
          ".p {.x 2; {x + 1} & {_}}; .q {.x 5; {x * 2} & {_}}; " +
            ".star (({a * b} & {_}) .1); [{} (p ()), star, {} (q ())] | ()",
        ),
      ).toEqual("30");
    });

    it("still codifies a list that holds no walked code", () => {
      expect(answer("[{} [1, 2], {} 7]")).toEqual("[(1 2), (7)]");
    });
  });

  describe("a name in hand, folded (a36/09a)", () => {
    const names = ".f (.law, .r)^{law + r}; .names ((f.^) && {_ .1})";
    const semi = ".semi (({a; b} & {_}) .1)";

    it("declares at the head of a statement, as the word `.x` does", () => {
      expect(answer(`${semi}; ([.a] + [7, semi] + ({a + 1} & {_})) | ()`))
        .toEqual("8");
      expect(answer(`${semi}; @k .q; ([k, 9, semi] + ({q * 2} & {_})) | ()`))
        .toEqual("18");
    });

    it("gives a signature's names values, so its body folds as a call", () => {
      const declared =
        `${names}; ${semi}; .decl ((names |&| [3, 4]) &| {[_ .0, _ .1, semi]})`;
      expect(answer(`${declared}; decl`)).toEqual("[.law, 3, ;, .r, 4, ;]");
      expect(answer(`${declared}; (decl + (f & {_})) | ()`)).toEqual("7");
    });

    it("declares into the fold's own frame, never the site", () => {
      expect(answer(`${semi}; ([.a] + [7, semi]) | (); a`))
        .toContain("$!.name-missing");
    });

    it("selects a member after a receiver, as before", () => {
      expect(answer(".o [.a 4; .b 5]; [o, .a] | ()")).toEqual("4");
      expect(answer(".o [.a 4; .b 5]; @k .b; [o, k] | ()")).toEqual("5");
    });
  });

  describe("a method read through its receiver", () => {
    const method = ".o [.m {_^.n + _}; .n 1]";

    it("walks as its closure, without being called", () => {
      expect(answer(`${method}; (o.m) & {“” _}`))
        .toContain("[“_^”, “.n”, “+”, “_”]");
      expect(answer(`${method}; (o.m).#`)).toEqual("4");
    });

    it("folds against its receiver, reading the receiver's fields", () => {
      expect(answer(".o [.m {+ n}; .n 1]; (o.m) | 2")).toEqual("3");
    });
  });

  it("prints a word as it was written", () => {
    expect(FrameWord.word("a").toString()).toEqual("a");
    expect(FrameWord.address("a").toString()).toEqual(".a");
    expect(FrameWord.word("+").is.operator).toBeUndefined();
  });
});
