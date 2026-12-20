import { expect } from "@std/expect";
import { describe, it } from "@std/testing/bdd";

import { evaluate } from "../execute/evaluate.ts";
import { Frame } from "./frame.ts";
import { FrameArray } from "./frame-array.ts";
import { FrameCount } from "./frame-count.ts";
import { FrameExpr, FrameScoped } from "./frame-expr.ts";
import { FrameLazy } from "./frame-lazy.ts";
import { FrameResource } from "./frame-resource.ts";
import { BoundMethod } from "./bound-method.ts";
import { methodEffect } from "./effect-marker.ts";
import { EvaluationScope } from "./evaluation-scope.ts";
import { dispatch } from "./event-dispatch.ts";
import { MemoryStore } from "./resource-store.ts";
import { RESOURCE_ROOT_KEY } from "./resource-binding.ts";
import {
  footprintsConflict,
  isOpaque,
  isState,
  type PotentialFootprint,
  potentialFootprint,
} from "./access-footprint.ts";
import { readName } from "../test-helpers.test.ts";

const PROGRAM = `
.x_ [.n 5; .set_ {@n _;}; .get {n}; .inner_ [.k 0; .bump_ {@k (k + 1);}]];
.y_ [.n 10; .set_ {@n _;}];
.row_ [.first_ {. .0 _;}; .peek {. .0 _}; .deep_ {. .cell .k _;}; .cell [.k 0]; 1, 2];
.plain_ [.part [.k 0; .bump_ {@k (k + 1);}]];
.held [.part_ [.k 0; .bump_ {@k (k + 1);}]];
.poke-plain {plain_.part.bump_ ()};
.poke-held {held.part_.bump_ ()};
.computed-write {.plain_ (.0 + 0) 9};
.z x_;
.incr-x {.a x_.n; x_.set_ (a + 1);};
.incr-y {.a y_.n; y_.set_ (a + 1);};
.read-x {x_.n};
.poke-inner {x_.inner_.bump_ ()};
.alias-write {.w_ x_; w_.set_ 99};
.move {.v x_.n; x_.set_ (v - 1); y_.set_ (y_.n + 1);};
.sum {x_.n + y_.n};
.pass-on {sink x_};
.sink {_};
.ghost {nowhere.set_ 1};
.lexical-bump {@counter (counter + 1)};
.counter 0;
.rebind {@x_ y_};
.via-arg {(_ .0).set_ 7};
.member-write {.x_.n 9};
.inner-write {.x_.inner_.k 9};
.spaced-write {.y_ .n 9};
.plain-write {.z.n 9};
.local-write {.w_ y_; .w_.n 9};
.unknown-write {.nowhere_.n 9};
.grouped-write {.y_ (.n) 9};
.keep-key {@k .nowhere; k};
.key-read {@k .n; y_ k};
.alias-read {y_ @n};
.c_ (.a 1) ^ {a};
.closure-write {.c_.a 9};
.call-c {c_ ()};
.b_ {a};
.first-member {.b_.a 9};
`;

/** A program, its identities, and names read as a statement would read them. */
const program = (): {
  scope: Frame;
  name: (frame: Frame) => string;
  read: (key: string) => Frame;
  footprint: (key: string, argument?: Frame) => PotentialFootprint;
} => {
  const scope = evaluate(PROGRAM);
  const x = scope.get_here("x_");
  const y = scope.get_here("y_");
  const inner = x.get_here("inner_");
  const name = (frame: Frame): string =>
    frame === x
      ? "x"
      : frame === y
      ? "y"
      : frame === inner
      ? "x.inner"
      : frame === scope
      ? "file"
      : frame.id;
  const read = (key: string): Frame => readName(scope, key);
  const footprint = (key: string, argument = Frame.nil): PotentialFootprint =>
    potentialFootprint(read(key), argument);
  return { scope, name, read, footprint };
};

const names = (
  frames: ReadonlySet<Frame>,
  name: (frame: Frame) => string,
): string[] => [...frames].map(name).sort();

describe("potential footprint: what a body's names may touch", () => {
  it("marks a marked name's referent writable when a mutating method follows", () => {
    const { footprint, name } = program();
    const fp = footprint("incr-x");
    expect(names(fp.writes, name)).toEqual(["file", "x", "x.inner"]);
    expect(names(fp.reads, name)).toEqual(["file", "x", "x.inner"]);
    expect(isOpaque(fp)).toBe(false);
  });

  it("counts a shared reader-slot owner as a potential conflict", () => {
    const { footprint, name } = program();
    expect(names(footprint("incr-y").writes, name)).toEqual(["y"]);
    expect(names(footprint("incr-y").reads, name)).toEqual(["file", "y"]);
    expect(footprintsConflict(footprint("incr-x"), footprint("incr-y"))).toBe(
      true,
    );
  });

  it("treats a field read through a marked name as a read", () => {
    const { footprint, name } = program();
    const fp = footprint("read-x");
    expect(names(fp.writes, name)).toEqual([]);
    expect(names(fp.reads, name)).toEqual(["file", "x", "x.inner"]);
    expect(names(footprint("sum").writes, name)).toEqual([]);
  });

  it("follows a nested callee to the member it writes", () => {
    const { footprint, name } = program();
    const fp = footprint("poke-inner");
    expect(names(fp.writes, name)).toEqual(["file", "x.inner"]);
    expect(names(fp.reads, name)).toEqual(["file", "x", "x.inner"]);
  });

  it("counts a marked local declaration as minting write authority", () => {
    const { footprint, name } = program();
    expect(names(footprint("alias-write").writes, name)).toEqual([
      "file",
      "x",
      "x.inner",
    ]);
  });

  it("counts a marked name handed on whole as a write", () => {
    const { footprint, name } = program();
    expect(names(footprint("pass-on").writes, name)).toEqual([
      "file",
      "x",
      "x.inner",
    ]);
  });

  it("spans every identity a multi-value body writes", () => {
    const { footprint, name } = program();
    expect(names(footprint("move").writes, name)).toEqual([
      "file",
      "x",
      "x.inner",
      "y",
    ]);
  });

  it("writes the binding owner, not its members, for a lexical alias write", () => {
    const { footprint, name } = program();
    const fp = footprint("lexical-bump");
    expect(names(fp.writes, name)).toEqual(["file"]);
    expect(names(fp.reads, name)).toEqual(["file"]);
    // Rebinding `x_` hands `y_`'s referent to a mutable binding, so it may be
    // written through that binding later: the walk counts it as a write.
    const rebind = footprint("rebind");
    expect(names(rebind.writes, name)).toEqual(["file", "y"]);
  });

  it("reads the argument and resolves a path through it at dispatch time", () => {
    // An element that is a mutable handle carries its own authority. A raw
    // element has the path's, and an argument's path has none (spec a21/18).
    const { footprint, name, read, scope } = program();
    const handed = footprint("via-arg", new FrameArray([read("x_")]));
    expect(names(handed.writes, name)).toEqual(["file", "x", "x.inner"]);
    const raw = footprint("via-arg", new FrameArray([scope.get_here("z")]));
    expect(names(raw.writes, name)).toEqual([]);
  });

  it("is opaque when a name does not resolve", () => {
    const { footprint } = program();
    const fp = footprint("ghost");
    expect(isOpaque(fp)).toBe(true);
    expect(fp.unresolved).toEqual(["nowhere"]);
    expect(footprint("via-arg").unresolved).toEqual([]);
    expect(footprintsConflict(fp, footprint("incr-y"))).toBe(true);
  });

  it("writes the receiver of a mutating method through a mutable handle", () => {
    const { read, name } = program();
    const fp = potentialFootprint(
      read("x_").get("set_"),
      FrameCount.for("1"),
    );
    expect(names(fp.writes, name)).toEqual(["file", "x", "x.inner"]);
  });

  it("does not write the original for a functional update through an immutable handle", () => {
    const { read, name, scope } = program();
    const fp = potentialFootprint(read("z").get("set_"), FrameCount.for("1"));
    expect(fp.writes.has(scope.get_here("x_"))).toBe(false);
    expect(names(fp.writes, name)).toEqual([]);
    expect(names(fp.reads, name)).toContain("x.inner");
  });

  it("is opaque for a target that has no code to walk", () => {
    const fp = potentialFootprint(FrameCount.for("1"));
    expect(isOpaque(fp)).toBe(true);
  });
});

describe("potential footprint: an alias that holds a name (spec a21/17)", () => {
  /** One certified run of `key`: its answer. */
  const certified = (key: string): string => {
    const { read } = program();
    return dispatch([{ label: key, target: read(key) }], "footprint")
      .outcomes[0].result.toString();
  };

  it("declares a local when nothing defined it earlier, and is not opaque", () => {
    const { footprint } = program();
    const fp = footprint("keep-key");
    expect(isOpaque(fp)).toBe(false);
    expect(fp.writes.size).toBe(0);
    expect(certified("keep-key")).toEqual(".nowhere");
  });

  it("selects a member when the path applies it, by alias or by held name", () => {
    const { footprint, name } = program();
    expect(isOpaque(footprint("alias-read"))).toBe(false);
    expect(names(footprint("alias-read").reads, name)).toContain("y");
    expect(certified("alias-read")).toEqual("10");
    expect(isOpaque(footprint("key-read"))).toBe(false);
    expect(certified("key-read")).toEqual("10");
  });
});

describe("potential footprint: a path that begins with the receiver (spec a21/19)", () => {
  it("writes the receiver through a mutating method and a mutable handle", () => {
    const { read, scope } = program();
    const row = scope.get_here("row_");
    const target = read("row_").get("first_");
    const fp = potentialFootprint(target, FrameCount.for("9"));
    expect(fp.writes.has(row)).toBe(true);
    expect(isOpaque(fp)).toBe(false);
    const outcome = dispatch(
      [{ label: "first", target, argument: FrameCount.for("9") }],
      "footprint",
    ).outcomes[0];
    expect(outcome.result.is.error).not.toBe(true);
    expect((row as FrameArray).elements().map(String)).toEqual(["9", "2"]);
  });

  it("writes a member reached through the receiver", () => {
    const { read, scope } = program();
    const cell = scope.get_here("row_").get_here("cell");
    const target = read("row_").get("deep_");
    expect(potentialFootprint(target, FrameCount.for("9")).writes.has(cell))
      .toBe(true);
    const outcome = dispatch(
      [{ label: "deep", target, argument: FrameCount.for("9") }],
      "footprint",
    ).outcomes[0];
    expect(outcome.result.is.error).not.toBe(true);
    expect(cell.get_here("k").toString()).toEqual("9");
  });

  it("writes nothing where the method may not write", () => {
    const { read, scope } = program();
    const row = scope.get_here("row_");
    const target = read("row_").get("peek");
    const fp = potentialFootprint(target, FrameCount.for("9"));
    expect(fp.writes.has(row)).toBe(false);
    expect(isOpaque(fp)).toBe(false);
    const outcome = dispatch(
      [{ label: "peek", target, argument: FrameCount.for("9") }],
      "footprint",
    ).outcomes[0];
    expect(outcome.result.toString()).toEqual("$!.method-not-mutating .");
  });
});

describe("potential footprint: a member write (spec a21/14)", () => {
  /** One sequential run of `key`: what it answered and what it wrote. */
  const ran = (key: string) => {
    const { read, name, scope } = program();
    const outcome =
      dispatch([{ label: key, target: read(key) }], "sequential").outcomes[0];
    return {
      result: outcome.result.toString(),
      wrote: names(new Set(outcome.actual.sharedWrites()), name),
      scope,
    };
  };

  it("writes what holds the member, when a marked name reads it", () => {
    const { footprint, name } = program();
    const fp = footprint("member-write");
    expect(names(fp.writes, name)).toEqual(["file", "x", "x.inner"]);
    expect(isOpaque(fp)).toBe(false);
    expect(ran("member-write").wrote).toEqual(["file", "x"]);
    expect(names(footprint("spaced-write").writes, name)).toEqual(["y"]);
    expect(ran("spaced-write").wrote).toEqual(["y"]);
  });

  it("writes the last holder and the reader-slot owner on a longer path", () => {
    const { footprint, name } = program();
    expect(names(footprint("inner-write").writes, name)).toEqual([
      "file",
      "x.inner",
    ]);
    expect(names(footprint("inner-write").reads, name)).toContain("x");
    expect(ran("inner-write").wrote).toEqual(["file", "x.inner"]);
  });

  it("writes nothing through an unmarked name, which the write refuses", () => {
    const { footprint, name } = program();
    const fp = footprint("plain-write");
    expect(names(fp.writes, name)).toEqual([]);
    expect(names(fp.reads, name)).toContain("x");
    const outcome = ran("plain-write");
    expect(outcome.result).toEqual("$!.not-mutable .z");
    expect(outcome.wrote).toEqual([]);
  });

  it("writes the referent of a marked local", () => {
    const { footprint, name } = program();
    expect(names(footprint("local-write").writes, name)).toEqual(["y"]);
    expect(ran("local-write").wrote).toEqual(["y"]);
  });

  it("is opaque when the head of the path does not resolve", () => {
    const { footprint } = program();
    expect(footprint("unknown-write").unresolved).toEqual(["nowhere_"]);
  });

  it("reads a group of one name as that name", () => {
    const { footprint, name } = program();
    expect(names(footprint("grouped-write").writes, name)).toEqual(["y"]);
    expect(ran("grouped-write").wrote).toEqual(["y"]);
  });

  it("writes a closure that holds the member (spec a25/13)", () => {
    const { footprint, scope } = program();
    const closure = scope.get_here("c_");
    expect([...footprint("closure-write").writes]).toContain(closure);
    // A call reads the members and signature the write may change.
    expect([...footprint("call-c").reads]).toContain(closure);
    expect(
      footprintsConflict(footprint("closure-write"), footprint("call-c")),
    ).toBe(true);
    const outcome = ran("closure-write");
    expect(outcome.result).toEqual("9");
    const certified = program();
    const admitted = dispatch(
      [{ label: "closure-write", target: certified.read("closure-write") }],
      "footprint",
    ).outcomes[0];
    expect(admitted.result.toString()).toEqual("9");
    expect(certified.scope.get_here("c_").get_here("a").toString()).toEqual(
      "9",
    );
  });

  it("is opaque when the write gives a closure its first member", () => {
    const { footprint } = program();
    expect(footprint("first-member").unresolved).toEqual([".b_ FrameLazy"]);
  });

  it("admits the write under a footprint certificate", () => {
    const { read, scope } = program();
    const outcome = dispatch(
      [{ label: "member-write", target: read("member-write") }],
      "footprint",
    ).outcomes[0];
    expect(outcome.result.toString()).toEqual("9");
    expect(scope.get_here("x_").get_here("n").toString()).toEqual("9");
    expect(scope.get_here("z").get_here("n").toString()).toEqual("5");
  });
});

const WALK = `
.x_ [.n 5; .set_ {@n _;}; .who {_^.n}; .poke_ {_^.set_ 1}; .inner_ [.k 0]];
.y_ [.n 10; .set_ {@n _;}];
.z x_;
.P [.tag 1];
.c [.^ P; .v 2];
.sink {_};
.apply {_ ()};
.pair {.q (x_, y_)};
.one {.q (x_)};
.hand-on {.w_ x_; sink w_};
.mark-unknown {.b_ nowhere};
.add-unknown {nowhere + 1};
.alias-unknown {@nowhere 1};
.group-unknown {(nowhere)};
.tight-unknown {sink nowhere.k};
.local-unknown {.l nowhere; l};
.ladder {x_.n + .};
.parents {c .^};
.no-parent {x_ .^};
.receiver-free {_^};
.inner-of {x_.inner_};
.pass-inner {sink x_.inner_};
.holder {{x_.set_ 1}};
.empty {};
`;

/** The walk program, with names for the identities the tests name. */
const walkProgram = (): {
  scope: Frame;
  x: Frame;
  name: (frame: Frame) => string;
  read: (key: string) => Frame;
} => {
  const scope = evaluate(WALK);
  const named = new Map<Frame, string>([
    [scope, "file"],
    [scope.get_here("x_"), "x"],
    [scope.get_here("x_").get_here("inner_"), "x.inner"],
    [scope.get_here("y_"), "y"],
    [scope.get_here("P"), "P"],
    [scope.get_here("c"), "c"],
  ]);
  return {
    scope,
    x: scope.get_here("x_"),
    name: (frame) => named.get(frame) ?? frame.id,
    read: (key) => readName(scope, key),
  };
};

describe("potential footprint: rare walk paths (#524)", () => {
  it("walks each term of a tuple and a one-term group as the path inside it", () => {
    const { read, name } = walkProgram();
    const pair = potentialFootprint(read("pair"));
    expect(names(pair.writes, name)).toEqual(["file", "x", "x.inner", "y"]);
    expect(isOpaque(pair)).toBe(false);
    const one = potentialFootprint(read("one"));
    expect(names(one.writes, name)).toEqual(["file", "x", "x.inner"]);
    expect(isOpaque(one)).toBe(false);
  });

  it("writes a marked local's referent when the local is handed on whole", () => {
    const { read, name } = walkProgram();
    const fp = potentialFootprint(read("hand-on"));
    expect(names(fp.writes, name)).toEqual(["file", "x", "x.inner"]);
    expect(isOpaque(fp)).toBe(false);
  });

  it("refuses an unknown value bound to a marked name, and the name", () => {
    const { read } = walkProgram();
    expect(potentialFootprint(read("mark-unknown")).unresolved).toEqual([
      "nowhere",
      ".b_ <unknown>",
    ]);
  });

  it("refuses an unknown local once, where it was read", () => {
    const { read } = walkProgram();
    expect(potentialFootprint(read("local-unknown")).unresolved).toEqual([
      "nowhere",
      "l",
    ]);
  });

  it("keeps a refused path refused through an operator, a group and a tight expression", () => {
    const { read } = walkProgram();
    for (const key of ["add-unknown", "group-unknown", "tight-unknown"]) {
      const fp = potentialFootprint(read(key));
      expect(fp.unresolved).toEqual(["nowhere"]);
      expect(fp.writes.size).toBe(0);
    }
  });

  it("refuses an alias that names no binding", () => {
    const { read } = walkProgram();
    const fp = potentialFootprint(read("alias-unknown"));
    expect(fp.unresolved).toEqual(["@nowhere"]);
    expect(fp.writes.size).toBe(0);
  });

  it("reads the call's own parameter, not state, for the parameter ladder", () => {
    const { read, name } = walkProgram();
    const fp = potentialFootprint(read("ladder"));
    expect(names(fp.reads, name)).toEqual(["file", "x", "x.inner"]);
    expect(names(fp.writes, name)).toEqual([]);
    expect(isOpaque(fp)).toBe(false);
  });

  it("reads the declared parents of a path for `.^` off method position", () => {
    const { read, name } = walkProgram();
    const fp = potentialFootprint(read("parents"));
    expect(names(fp.reads, name)).toEqual(["P", "c", "file"]);
    expect(names(fp.writes, name)).toEqual([]);
    expect(isOpaque(fp)).toBe(false);
    // A path with no declared parent reads only what it walked to.
    const none = potentialFootprint(read("no-parent"));
    expect(names(none.reads, name)).toEqual(["file", "x", "x.inner"]);
    expect(isOpaque(none)).toBe(false);
  });

  it("resolves `_^` to the receiver, with the authority the call holds", () => {
    const { read, name } = walkProgram();
    const who = potentialFootprint(read("x_").get("who"));
    expect(names(who.reads, name)).toEqual(["x", "x.inner"]);
    expect(names(who.writes, name)).toEqual([]);
    const poke = potentialFootprint(read("x_").get("poke_"));
    expect(names(poke.writes, name)).toEqual(["file", "x", "x.inner"]);
    // Through an immutable handle the call is a functional update.
    const functional = potentialFootprint(read("z").get("poke_"));
    expect(names(functional.writes, name)).toEqual([]);
    expect(isOpaque(functional)).toBe(false);
    // A closure that is no method has no receiver for `_^` to name.
    expect(potentialFootprint(read("receiver-free")).unresolved).toEqual([
      "_^",
    ]);
  });

  it("touches nothing when the bound method refuses the call before its body", () => {
    const { x } = walkProgram();
    // A mutable binding inside a functional update whose copy-on-write graph
    // does not hold the receiver: the call meets the boundary.
    const method = new BoundMethod(
      x.get_here("set_") as FrameLazy,
      x,
      true,
      methodEffect("set_"),
      new WeakSet<Frame>(),
    );
    const fp = potentialFootprint(method, FrameCount.for("7"));
    expect(fp.reads.size).toBe(0);
    expect(fp.writes.size).toBe(0);
    expect(isOpaque(fp)).toBe(false);
    expect(method.call(FrameCount.for("7")).toString()).toEqual(
      "$!.copy-on-write-boundary .set",
    );
    expect(x.get_here("n").toString()).toEqual("5");
  });

  it("does not admit the write of a walked closure atom handed in as the argument", () => {
    const { read, x } = walkProgram();
    const [atom] = read("holder").elements();
    expect(atom).toBeInstanceOf(FrameScoped);
    const fp = potentialFootprint(read("apply"), atom);
    const outcome = dispatch(
      [{ label: "apply", target: read("apply"), argument: atom }],
      "sequential",
    ).outcomes[0];
    // The call writes `x_`, so the footprint must say so or be opaque.
    expect(x.get_here("n").toString()).toEqual("1");
    expect(outcome.actual.sharedWrites()).toContain(x);
    expect(isOpaque(fp) || fp.writes.has(x)).toBe(true);
  });

  it("walks a body holding a walk's scoped atom as the closure it came from", () => {
    const { read, scope, name } = walkProgram();
    // `sink x_.inner_` walks as the word `sink` and the tight `x_.inner_`,
    // which is held with the closure's scope.
    const [, atom] = read("pass-inner").elements();
    expect(atom).toBeInstanceOf(FrameScoped);
    const original = potentialFootprint(read("inner-of"));
    expect(names(original.writes, name)).toEqual(["file", "x.inner"]);
    // The atom as a bare statement, and inside a one-term expression as the
    // parser wraps a term.
    for (const statement of [atom, new FrameExpr([new FrameExpr([atom])])]) {
      const body = new FrameLazy([statement]).bind(
        EvaluationScope.root(scope),
      );
      const fp = potentialFootprint(body);
      expect(names(fp.writes, name)).toEqual(names(original.writes, name));
      expect(names(fp.reads, name)).toEqual(names(original.reads, name));
      expect(isOpaque(fp)).toBe(false);
    }
  });

  it("walks an empty statement as touching nothing", () => {
    const { read, scope } = walkProgram();
    const statement = new FrameExpr([]);
    statement.is.statement = true;
    const body = new FrameLazy([statement]).bind(EvaluationScope.root(scope));
    const fp = potentialFootprint(body);
    const empty = potentialFootprint(read("empty"));
    expect(fp.reads.size).toBe(empty.reads.size);
    expect(fp.writes.size).toBe(0);
    expect(isOpaque(fp)).toBe(false);
  });

  it("writes nothing for an alias that lands on an import's read-only view", () => {
    const store = new MemoryStore();
    store.write("m.hc", ".C_ [.poke_ {@k 2}];");
    const scope = evaluate(".k 1; M <- './m.hc';", {
      [RESOURCE_ROOT_KEY]: FrameResource.root(store),
    });
    const target = readName(scope, "M").get("C_").get("poke_");
    const fp = potentialFootprint(target);
    const outcome = dispatch([{ label: "poke", target }], "sequential")
      .outcomes[0];
    expect(outcome.result.toString()).toEqual("$!.read-only-scope @k");
    expect(fp.writes.size).toBe(0);
    expect(isOpaque(fp)).toBe(false);
    expect(new Set(fp.reads)).toEqual(
      new Set(outcome.actual.sharedReads().filter(isState)),
    );
    expect(scope.get_here("k").toString()).toEqual("1");
  });
});

const NAMES = `
.counter 0;
.x_ [.n 5; .set_ {@n _;}; .bump_ {@counter 1}; .relay {reset}; .inner_ [.k 0]];
.z x_;
.reset {@counter 0};
.P [.tag 1];
.c_ [.^ P; .v 2; .retag_ {@tag 5}];
.g (.a 1; .m {counter});
.group-read {g.a};
.local-alias {.l 1; @l 2; l};
.unknown-local-alias {.l nowhere; @l 2};
.arg-member {_.k_};
.arg-index {(_ .3).set_ 7};
.arg-set {_.set_ 3};
.bound x_.set_;
.use-bound {bound 1};
.error-alias {@e 2};
`;

/** The name-resolution program, with names for the identities tests name. */
const namesProgram = (): {
  scope: Frame;
  name: (frame: Frame) => string;
  read: (key: string) => Frame;
} => {
  const scope = evaluate(NAMES);
  const named = new Map<Frame, string>([
    [scope, "file"],
    [scope.get_here("x_"), "x"],
    [scope.get_here("x_").get_here("inner_"), "x.inner"],
    [scope.get_here("P"), "P"],
    [scope.get_here("c_"), "c"],
  ]);
  return {
    scope,
    name: (frame) => named.get(frame) ?? frame.id,
    read: (key) => readName(scope, key),
  };
};

/** One sequential run of an event: its answer and the state it touched. */
const run = (target: Frame, argument: Frame = Frame.nil) =>
  dispatch([{ label: "event", target, argument }], "sequential").outcomes[0];

describe("potential footprint: name resolution (#524)", () => {
  it("resolves an alias to a local the body declared, which no state holds", () => {
    const { read } = namesProgram();
    const fp = potentialFootprint(read("local-alias"));
    expect(fp.reads.size).toBe(0);
    expect(fp.writes.size).toBe(0);
    expect(isOpaque(fp)).toBe(false);
    const outcome = run(read("local-alias"));
    expect(outcome.result.toString()).toEqual("2");
    expect(outcome.actual.sharedWrites()).toEqual([]);
    // A local denoting an unknown value is refused once, where it was bound.
    expect(potentialFootprint(read("unknown-local-alias")).unresolved)
      .toEqual(["nowhere"]);
  });

  it("reads, never writes, the lexical binding a functional update's alias meets", () => {
    const { read, name, scope } = namesProgram();
    // Through the mutable handle the alias writes the file's `counter`.
    const direct = potentialFootprint(read("x_").get("bump_"));
    expect(names(direct.writes, name)).toContain("file");
    // Through the immutable handle the call is a functional update.
    const functional = potentialFootprint(read("z").get("bump_"));
    expect(names(functional.writes, name)).toEqual([]);
    expect(names(functional.reads, name)).toContain("file");
    expect(isOpaque(functional)).toBe(false);
    expect(run(read("z").get("bump_")).result.toString()).toEqual(
      "$!.copy-on-write-boundary .counter",
    );
    expect(scope.get_here("counter").toString()).toEqual("0");
  });

  it("walks a closure a method finds off its receiver where it was written", () => {
    const { read, name } = namesProgram();
    // `reset` is the file's, not `x_`'s, so its `@counter` writes the file.
    const fp = potentialFootprint(read("x_").get("relay"));
    expect(names(fp.writes, name)).toEqual(["file"]);
    expect(isOpaque(fp)).toBe(false);
  });

  it("walks a closure named by a method that has no receiver where it was written", () => {
    const { scope, name } = namesProgram();
    const relay = scope.get_here("x_").get_here("relay") as FrameLazy;
    const method = new BoundMethod(
      relay,
      Frame.missing,
      false,
      methodEffect("relay"),
    );
    const fp = potentialFootprint(method);
    expect(names(fp.writes, name)).toEqual(["file"]);
    expect(isOpaque(fp)).toBe(false);
  });

  it("is opaque at a name bound to a bound method", () => {
    const { read, scope } = namesProgram();
    const fp = potentialFootprint(read("use-bound"));
    expect(fp.unresolved).toEqual(["bound BoundMethod"]);
    // The method it names writes `x_`, which the walk cannot see from here.
    expect(run(read("use-bound")).actual.sharedWrites()).toEqual([
      scope,
      scope.get_here("x_"),
    ]);
  });

  it("reads a member through an argument handle with that handle's authority", () => {
    const { read, name, scope } = namesProgram();
    const x = scope.get_here("x_");
    const mutable = potentialFootprint(read("arg-set"), read("x_"));
    expect(names(mutable.writes, name)).toEqual(["file", "x", "x.inner"]);
    expect(run(read("arg-set"), read("x_")).actual.sharedWrites()).toEqual([
      scope,
      x,
    ]);
    const immutable = potentialFootprint(read("arg-set"), read("z"));
    expect(names(immutable.writes, name)).toEqual([]);
    expect(isOpaque(immutable)).toBe(false);
    expect(run(read("arg-set"), read("z")).actual.sharedWrites()).toEqual([]);
  });

  it("reads a member of a group bound to a name as a read of the name", () => {
    const { read, name } = namesProgram();
    const fp = potentialFootprint(read("group-read"));
    expect(names(fp.reads, name)).toEqual(["file"]);
    expect(fp.writes.size).toBe(0);
    expect(isOpaque(fp)).toBe(false);
    const outcome = run(read("group-read"));
    expect(outcome.result.toString()).toEqual("1");
    expect(names(new Set(outcome.actual.sharedReads().filter(isState)), name))
      .toEqual(["file"]);
  });

  it("touches nothing through an element index past the argument's end", () => {
    const { read, name } = namesProgram();
    const argument = new FrameArray([read("z")]);
    const fp = potentialFootprint(read("arg-index"), argument);
    expect(names(fp.writes, name)).toEqual([]);
    expect(isOpaque(fp)).toBe(false);
    const outcome = run(read("arg-index"), argument);
    expect(outcome.result.toString()).toMatch(/^\$!\.bounds-exceeded/);
    expect(outcome.actual.sharedWrites()).toEqual([]);
  });

  it("writes the declared parent holding the binding an inherited alias names", () => {
    const { read, name, scope } = namesProgram();
    const fp = potentialFootprint(read("c_").get("retag_"));
    expect(names(fp.writes, name)).toEqual(["P", "c", "file"]);
    expect(isOpaque(fp)).toBe(false);
    const outcome = run(read("c_").get("retag_"));
    expect(names(new Set(outcome.actual.sharedWrites()), name)).toEqual([
      "P",
      "file",
    ]);
    expect(scope.get_here("P").get_here("tag").toString()).toEqual("1");
    expect(scope.get_here("c_").parent.get_here("tag").toString()).toEqual("5");
  });

  it("reads nothing through a missing argument", () => {
    const { read } = namesProgram();
    const fp = potentialFootprint(read("arg-member"), Frame.missing);
    expect(fp.reads.size).toBe(0);
    expect(fp.writes.size).toBe(0);
    expect(isOpaque(fp)).toBe(false);
    const outcome = run(read("arg-member"), Frame.missing);
    expect(outcome.result.toString()).toMatch(/^\$!\.name-missing/);
    expect(outcome.actual.sharedReads().filter(isState)).toEqual([]);
  });

  it("is opaque at an alias whose binding holds an error", () => {
    const { read, scope } = namesProgram();
    // No HC declaration binds an error; a host can.
    scope.set("e", Frame.error("$!.oops"));
    const fp = potentialFootprint(read("error-alias"));
    expect(fp.unresolved).toEqual(["@e"]);
    expect(fp.writes.size).toBe(0);
    expect(run(read("error-alias")).result.toString()).toEqual("$!.oops");
  });

  it("writes the globals for an alias only the globals bind", () => {
    // No HC source binds a name on the globals; a host can.
    const globals = new Frame();
    globals.set("gk", FrameCount.for("1"));
    const saved = Frame.globals;
    Frame.globals = globals;
    try {
      const scope = evaluate(".global-alias {@gk 2}");
      const target = readName(scope, "global-alias");
      const fp = potentialFootprint(target);
      expect(fp.writes).toEqual(new Set([globals]));
      expect(isOpaque(fp)).toBe(false);
      // The run does not reach the globals for an alias, so the footprint
      // over-approximates it: it writes nothing.
      const outcome = run(target);
      expect(outcome.result.toString()).toMatch(/^\$!\.name-missing/);
      expect(outcome.actual.sharedWrites()).toEqual([]);
      expect(globals.get_here("gk").toString()).toEqual("1");
    } finally {
      Frame.globals = saved;
    }
  });
});

describe("footprint conflict", () => {
  const frame = (): Frame => new Frame();
  const fp = (reads: Frame[], writes: Frame[]): PotentialFootprint => ({
    reads: new Set(reads),
    writes: new Set(writes),
    unresolved: [],
  });

  it("is a write meeting a read or a write, never two reads", () => {
    const x = frame();
    const y = frame();
    expect(footprintsConflict(fp([x], []), fp([x], []))).toBe(false);
    expect(footprintsConflict(fp([x], [x]), fp([x], []))).toBe(true);
    expect(footprintsConflict(fp([x], []), fp([x], [x]))).toBe(true);
    expect(footprintsConflict(fp([x], [x]), fp([y], [y]))).toBe(false);
    expect(footprintsConflict(fp([x], [x]), fp([x], [x]))).toBe(true);
  });
});

describe("potential footprint: the first name of a path (spec a21/18)", () => {
  it("writes through an unmarked member of a marked name", () => {
    const { footprint, scope } = program();
    const part = scope.get_here("plain_").get_here("part");
    const fp = footprint("poke-plain");
    expect(fp.writes.has(part)).toBe(true);
    const target = readName(scope, "poke-plain");
    const outcome = dispatch(
      [{ label: "poke", target, argument: Frame.nil }],
      "footprint",
    ).outcomes[0];
    expect(outcome.result.is.error).not.toBe(true);
    expect(part.get_here("k").toString()).toEqual("1");
  });

  it("writes nothing through a marked member of an unmarked name", () => {
    const { footprint, scope } = program();
    const part = scope.get_here("held").get_here("part_");
    expect(footprint("poke-held").writes.has(part)).toBe(false);
  });

  it("counts a path through a computed name as a write of its holder", () => {
    const { footprint, scope } = program();
    const fp = footprint("computed-write");
    expect(fp.writes.has(scope.get_here("plain_"))).toBe(true);
  });
});
