import { expect } from "@std/expect";
import { evaluate } from "./evaluate.ts";
import { renderResults } from "./execute.ts";
import { HCLang } from "./hc-lang.ts";
import { Frame, FrameArray, FrameNumber } from "../frames.ts";
import { Member } from "../ops/membership.ts";

/**
 * A recursion that never ends exhausts the host stack. The host exception
 * becomes the system error `$!.recursion-limit`, so the program answers an HC
 * error instead of crashing.
 *
 * Closure calls catch it in `FrameLazy.call`, and the dispatcher in
 * `FrameLazy.steps`. Nested arrays, groups, and schemas catch it in `in`.
 * Comparison catches it in `equals` / `typeEquals`, and membership passes that
 * error on. A declared-parent chain catches it in `get`. Display catches it
 * while rendering, and `evaluateInto` is the backstop for a path that still
 * throws. The depth is the host stack, not a fixed HC number.
 *
 * Some walks never reach that stack. Weighted Foliation, leaf map, and leaf
 * reduce stop at `$!.weighted-path-budget` (depth 128). Declared observations
 * stop at `$!.observation-depth`. Cart and zip iterate immediate elements in a
 * loop. The parser's pipe is an explicit stack. Runaway effect delivery of one
 * value throws the registry's own `RangeError`, whose message is not a stack
 * overflow, and that one is left as a host exception on purpose.
 */

/** The printed results of one source unit, in a fresh session. */
const run = (source: string): Promise<string> => new HCLang().call(source);

Deno.test("a closure that calls itself forever answers $!.recursion-limit", async () => {
  expect(await run(".f {f _}; f 1")).toBe("((.f { f _ }); $!.recursion-limit)");
});

Deno.test("a declared operator that calls itself answers $!.recursion-limit", async () => {
  // A class's `+` resolves `+` on its receiver first, so `_^ + _` calls the
  // same method again. This class is not a Denum.
  expect(await run(".k [.+ {_^ + _}]; .x_ [1, 2]; .x_.^ k; x_ + 3")).toBe(
    // The echo of `.x_` prints the parent the next statement gave it (a25/11).
    "((.k [.+ { _^ + _ };]); (.x_ [.^ [.+ { _^ + _ };]; 1, 2]); ([.+ { _^ + _ };]); $!.recursion-limit)",
  );
});

Deno.test("two closures that call each other answer $!.recursion-limit", async () => {
  expect(await run(".a {b _}; .b {a _}; a 1")).toBe(
    "((.a { b _ }); (.b { a _ }); $!.recursion-limit)",
  );
});

Deno.test("an array keeps a closure's recursion limit as an element", async () => {
  expect(await run(".f {f _}; [f 1, 2]")).toBe(
    "((.f { f _ }); [$!.recursion-limit, 2])",
  );
});

Deno.test("dispatching a runaway closure answers $!.recursion-limit", async () => {
  expect(await run(".f {f _}; $$.dispatch.sequential [[f, 1]]")).toBe(
    "((.f { f _ }); [.trace “0:1”; .waited [[]]; .escapes [0]; $!.recursion-limit])",
  );
});

Deno.test("the recursion limit is a system error a handler can catch and match", async () => {
  expect(await run(".g {g _}; (g 1) $! {$# .#}")).toBe(
    "((.g { g _ }); “recursion-limit”)",
  );
  expect(await run(".g {g _}; (g 1) $! {($# ~ <$!.recursion-limit>) ? {0}}"))
    .toBe("((.g { g _ }); 0)");
});

Deno.test("the statements after an overflow still run", async () => {
  expect(await run(".f {f _}; f 1; 2")).toBe(
    "((.f { f _ }); ($!.recursion-limit); 2)",
  );
});

Deno.test("a recursion that ends within the stack is unchanged", async () => {
  expect(await run(".n {.m _; (m = 0) ? {0} : {1 + (n (m - 1))}}; n 100")).toBe(
    "((.n { .m _; (m = 0) ? { 0 } : { 1 + (n (m - 1)) } }); 100)",
  );
});

Deno.test("a session keeps its declarations after an overflow", async () => {
  const hc = new HCLang();
  expect(await hc.call(".f {f _}; f 1")).toBe(
    "((.f { f _ }); $!.recursion-limit)",
  );
  expect(await hc.call(".h {_ + 1}; h 2")).toBe("((.h { _ + 1 }); 3)");
  expect(await hc.call("f 1")).toBe("$!.recursion-limit");
});

/** `open` repeated `depth` times around `1`. */
const nested = (depth: number, open = "[", close = "]"): string =>
  open.repeat(depth) + "1" + close.repeat(depth);

/**
 * The first depth in `depths` whose `run` answers a recursion limit, after
 * asserting the shallower ones do not.
 */
const firstLimited = async (
  depths: readonly number[],
  attempt: (depth: number) => Promise<boolean>,
): Promise<number> => {
  for (const depth of depths) {
    if (await attempt(depth)) return depth;
  }
  throw new Error("host stack did not overflow");
};

const depths = [1024, 2048, 4096, 8192, 16384, 32768, 65536];

Deno.test("a nested array or group past the host stack answers $!.recursion-limit", async () => {
  expect(await run(nested(64))).toBe(`[${nested(63)}]`);
  expect(await run(nested(64, "(", ")"))).toBe("1");
  const arrays = await firstLimited(
    depths,
    async (n) => (await run(nested(n))) === "$!.recursion-limit",
  );
  expect(await run(`(${nested(arrays * 2)}) $! {$#.#}`)).toBe(
    "“recursion-limit”",
  );
  // A group of several terms propagates the limit instead of keeping a nest.
  expect(await run(`(1, ${nested(arrays * 2)})`)).toBe("$!.recursion-limit");
  const groups = await firstLimited(
    depths,
    async (n) => (await run(nested(n, "(", ")"))) === "$!.recursion-limit",
  );
  expect(await run(`(${nested(groups * 2, "(", ")")}) $! {0}`)).toBe("0");
});

Deno.test("a nested schema past the host stack answers $!.recursion-limit", async () => {
  expect(await run("<1>")).toBe("<1>");
  const depth = await firstLimited(
    depths,
    async (n) => (await run(nested(n, "<", ">"))) === "$!.recursion-limit",
  );
  // Twice the first depth that failed, so a stack that only just overflowed
  // on that call still overflows here.
  expect(await run(`(${nested(depth * 2, "<", ">")}) $! {$#.#}`)).toBe(
    "“recursion-limit”",
  );
});

/** A unary array of `digit`, `depth` arrays deep. */
const chain = (depth: number, digit: string): Frame => {
  let value: Frame = new FrameNumber(digit);
  for (let i = 0; i < depth; i++) value = new FrameArray([value]);
  return value;
};

Deno.test("comparing values nested past the host stack answers $!.recursion-limit", () => {
  expect(chain(32, "1").equals(chain(32, "1"))).toBe(Frame.all);
  expect(chain(32, "1").equals(chain(32, "2"))).toBe(Frame.nil);
  let depth = 1024;
  for (; depth <= 65536; depth *= 2) {
    if (chain(depth, "1").equals(chain(depth, "1")).is.recursionLimit) break;
  }
  expect(depth).toBeLessThanOrEqual(65536);
  const deeper = depth * 2;
  expect(chain(deeper, "1").equals(chain(deeper, "2")).is.recursionLimit)
    .toBe(true);
  expect(chain(deeper, "1").typeEquals(chain(deeper, "1")).is.recursionLimit)
    .toBe(true);
  expect(chain(deeper, "1").dataEquals(chain(deeper, "1")).is.recursionLimit)
    .toBe(true);
  expect(
    Member(chain(deeper, "1"), new FrameArray([chain(deeper, "1")]))
      .is.recursionLimit,
  ).toBe(true);
});

Deno.test("displaying a value nested past the host stack renders the error", () => {
  const shallow = chain(4, "1");
  expect(shallow.renderWithinStack()).toBe(shallow.toString());
  let depth = 1024;
  for (; depth <= 65536; depth *= 2) {
    if (chain(depth, "1").renderWithinStack().includes("$!.recursion-limit")) {
      break;
    }
  }
  expect(chain(depth, "1").renderWithinStack()).toBe("[$!.recursion-limit]");
  const marked = chain(depth, "1");
  marked.set("tag", new FrameNumber("9"));
  expect(marked.renderWithinStack()).toContain(".tag 9");
  expect(
    renderResults(new FrameArray([chain(depth, "1"), new FrameNumber("2")])),
  )
    .toBe("[$!.recursion-limit]\n2");
});

/** The last term of one source unit, without rendering the terms before it. */
const lastTerm = (source: string): string => {
  const out = evaluate(source);
  const [group] = out.asArray();
  const terms = group.asArray();
  return terms[terms.length - 1].toString();
};

Deno.test("comparing two iteratively built nests answers $!.recursion-limit", () => {
  const source = (depth: number): string => {
    const lines = [".a [1]; .b [1];"];
    for (let i = 0; i < depth; i++) lines.push(".a [a]; .b [b];");
    lines.push("(a = b) $! {$#.#}");
    return lines.join(" ");
  };
  let depth = 4096;
  for (; depth <= 65536; depth *= 2) {
    const last = lastTerm(source(depth));
    if (last === "“recursion-limit”") break;
    expect(last).toBe("(<>)");
  }
  expect(depth).toBeLessThanOrEqual(65536);
});

Deno.test("a declared-parent chain past the host stack answers $!.recursion-limit", async () => {
  expect(await run(".base [.n 7]; .mid [.^ base]; .tip [.^ mid]; tip.n"))
    .toMatch(/; 7\)$/);
  const lookup = (depth: number): Frame => {
    let node = new Frame();
    for (let i = 0; i < depth; i++) {
      const next = new Frame();
      next.setParent(node);
      node = next;
    }
    return node.get("nope");
  };
  expect(lookup(64).is.missing).toBe(true);
  let depth = 1024;
  for (; depth <= 131072; depth *= 2) {
    if (lookup(depth).is.recursionLimit === true) break;
  }
  expect(lookup(depth).toString()).toBe("$!.recursion-limit");
  const node = (() => {
    let current = new Frame();
    for (let i = 0; i < depth; i++) {
      const next = new Frame();
      next.setParent(current);
      current = next;
    }
    return current;
  })();
  expect(node.resolve("nope")?.value.toString()).toBe("$!.recursion-limit");
});
