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
 * reduce stop at `$!.size-budget` (depth 128). Declared observations
 * stop at `$!.observation-depth`. Cart and zip iterate immediate elements in a
 * loop. The parser's pipe is an explicit stack. Runaway effect delivery of one
 * value throws the registry's own `RangeError`, whose message is not a stack
 * overflow, and that one is left as a host exception on purpose.
 */

/** The printed results of one source unit, in a fresh session. */
const run = (source: string): Promise<string> => new HCLang().call(source);

Deno.test("a closure that calls itself forever answers $!.recursion-limit", async () => {
  expect(await run(".f {f _}; f 1")).toBe("$!.recursion-limit");
});

Deno.test("a declared operator that calls itself answers $!.recursion-limit", async () => {
  // A class's `+` resolves `+` on its receiver first, so `_^ + _` calls the
  // same method again. This class is not a Denum.
  expect(await run(".k [.+ {_^ + _};]; .x_ [1, 2]; .x_.^ k; x_ + 3")).toBe(
    "$!.recursion-limit",
  );
});

Deno.test("two closures that call each other answer $!.recursion-limit", async () => {
  expect(await run(".a {b _}; .b {a _}; a 1")).toBe("$!.recursion-limit");
});

Deno.test("an array keeps a closure's recursion limit as an element", async () => {
  expect(await run(".f {f _}; [f 1, 2]")).toBe("[$!.recursion-limit, 2]");
});

Deno.test("the recursion limit is a system error a handler can catch and match", async () => {
  expect(await run(".g {g _}; (g 1) $! {$# .#}")).toBe("“recursion-limit”");
  expect(await run(".g {g _}; (g 1) $! {($# ~ <$!.recursion-limit>) ? {0}}"))
    .toBe("0");
});

Deno.test("the statements after an overflow still run", async () => {
  // The failed statement stays in the program's answer, beside the last one.
  expect(await run(".f {f _}; f 1; 2")).toBe("(($!.recursion-limit); 2)");
});

Deno.test("a recursion that ends within the stack is unchanged", async () => {
  expect(await run(".n {.m _; (m = 0) ? {0} : {1 + (n (m - 1))}}; n 100")).toBe(
    "100",
  );
});

Deno.test("a session keeps its declarations after an overflow", async () => {
  const hc = new HCLang();
  expect(await hc.call(".f {f _}; f 1")).toBe("$!.recursion-limit");
  expect(await hc.call(".h {_ + 1}; h 2")).toBe("3");
  expect(await hc.call("f 1")).toBe("$!.recursion-limit");
});

/** `open` repeated `depth` times around `1`. */
const nested = (depth: number, open = "[", close = "]"): string =>
  open.repeat(depth) + "1" + close.repeat(depth);

/**
 * Double the depth through `candidates` until `attempt` overflows the host
 * stack, and return once an answer is `limited`.
 *
 * Before that, every answer must be one `fits` allows: the value the call
 * gives when it does not overflow, or, for a source nest, the nest with the
 * limit in place of what printing it could not reach. Anything else fails at
 * once, naming the depth and the answer.
 *
 * Each answer is read once, from the call that gave it, rather than by calling
 * again at that depth or at twice it. How much stack one call takes can change
 * between calls, once the engine compiles the path, so a depth that overflowed
 * before can succeed later, and twice it is not always past the new limit
 * (#684).
 */
const overflows = async <T>(
  attempt: (depth: number) => T | Promise<T>,
  fits: (answer: T, depth: number) => boolean,
  limited: (answer: T) => boolean,
  candidates: readonly number[] = depths,
): Promise<void> => {
  for (const depth of candidates) {
    const answer = await attempt(depth);
    if (limited(answer)) return;
    if (!fits(answer, depth)) {
      throw new Error(
        `depth ${depth} answered neither its value nor the limit: ${
          String(answer)
        }`,
      );
    }
  }
  throw new Error("host stack did not overflow");
};

const depths = [1024, 2048, 4096, 8192, 16384, 32768, 65536];

const isLimit = (answer: string): boolean => answer === "$!.recursion-limit";

/**
 * A source nest can be built, and overflow only when it is printed. The
 * printed answer is then the nest with `$!.recursion-limit` where the printer
 * stopped, such as `[$!.recursion-limit]`, `(1, $!.recursion-limit)`, or
 * `<$!.recursion-limit>`. That is neither the nest nor the limit the nest
 * itself answers once building it overflows, so `fits` allows it by name.
 */

Deno.test("a nested array or group past the host stack answers $!.recursion-limit", async () => {
  expect(await run(nested(64))).toBe(`[${nested(63)}]`);
  expect(await run(nested(64, "(", ")"))).toBe("1");
  await overflows(
    (n) => run(nested(n)),
    (answer, n) =>
      answer === nested(n) ||
      // Built, but printing it overflowed.
      answer === "[$!.recursion-limit]",
    isLimit,
  );
  await overflows(
    (n) => run(`(${nested(n)}) $! {$#.#}`),
    (answer, n) =>
      answer === nested(n) ||
      // Built, but printing it overflowed.
      answer === "[$!.recursion-limit]",
    (answer) => answer === "“recursion-limit”",
  );
  // A group of several terms propagates the limit instead of keeping a nest.
  await overflows(
    (n) => run(`(1, ${nested(n)})`),
    (answer, n) =>
      answer === `(1, ${nested(n)})` ||
      // Built, but printing it overflowed.
      answer === "(1, $!.recursion-limit)",
    isLimit,
  );
  // A group of one term is that term, so a nested group answers `1`.
  await overflows(
    (n) => run(nested(n, "(", ")")),
    (answer) => answer === "1",
    isLimit,
  );
  await overflows(
    (n) => run(`(${nested(n, "(", ")")}) $! {0}`),
    (answer) => answer === "1",
    (answer) => answer === "0",
  );
});

Deno.test("a nested schema past the host stack answers $!.recursion-limit", async () => {
  expect(await run("<1>")).toBe("<1>");
  await overflows(
    (n) => run(nested(n, "<", ">")),
    (answer, n) =>
      answer === nested(n, "<", ">") ||
      // Built, but printing it overflowed.
      answer === "<$!.recursion-limit>",
    isLimit,
  );
  await overflows(
    (n) => run(`(${nested(n, "<", ">")}) $! {$#.#}`),
    (answer, n) =>
      answer === nested(n, "<", ">") ||
      // Built, but printing it overflowed.
      answer === "<$!.recursion-limit>",
    (answer) => answer === "“recursion-limit”",
  );
});

/** A unary array of `digit`, `depth` arrays deep. */
const chain = (depth: number, digit: string): Frame => {
  let value: Frame = new FrameNumber(digit);
  for (let i = 0; i < depth; i++) value = new FrameArray([value]);
  return value;
};

Deno.test("comparing values nested past the host stack answers $!.recursion-limit", async () => {
  expect(chain(32, "1").equals(chain(32, "1"))).toBe(Frame.all);
  expect(chain(32, "1").equals(chain(32, "2"))).toBe(Frame.nil);
  const limited = (answer: Frame): boolean => answer.is.recursionLimit === true;
  const yes = (answer: Frame): boolean => answer === Frame.all;
  const no = (answer: Frame): boolean => answer === Frame.nil;
  await overflows((n) => chain(n, "1").equals(chain(n, "1")), yes, limited);
  await overflows((n) => chain(n, "1").equals(chain(n, "2")), no, limited);
  await overflows((n) => chain(n, "1").typeEquals(chain(n, "1")), yes, limited);
  await overflows((n) => chain(n, "1").dataEquals(chain(n, "1")), yes, limited);
  await overflows(
    (n) => Member(chain(n, "1"), new FrameArray([chain(n, "1")])),
    yes,
    limited,
  );
});

Deno.test("displaying a value nested past the host stack renders the error", async () => {
  const shallow = chain(4, "1");
  expect(shallow.renderWithinStack()).toBe(shallow.toString());
  await overflows(
    (n) => chain(n, "1").renderWithinStack(),
    (answer, n) => answer === nested(n),
    (answer) => answer === "[$!.recursion-limit]",
  );
  await overflows(
    (n) => {
      const marked = chain(n, "1");
      marked.set("tag", new FrameNumber("9"));
      return marked.renderWithinStack();
    },
    (answer, n) => answer === `[.tag 9; ${nested(n - 1)}]`,
    (answer) => answer === "[.tag 9; $!.recursion-limit]",
  );
  await overflows(
    (n) => renderResults(new FrameArray([chain(n, "1"), new FrameNumber("2")])),
    (answer, n) => answer === `${nested(n)}\n2`,
    (answer) => answer === "[$!.recursion-limit]\n2",
  );
});

/** The answer of one source unit, without rendering the terms before it. */
const lastTerm = (source: string): string => evaluate(source).at(-1).toString();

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
    expect(last).toBe("<>");
  }
  expect(depth).toBeLessThanOrEqual(65536);
});

Deno.test("a declared-parent chain past the host stack answers $!.recursion-limit", async () => {
  expect(await run(".base [.n 7]; .mid [.^ base]; .tip [.^ mid]; tip.n"))
    .toBe("7");
  const parentChain = (depth: number): Frame => {
    let node = new Frame();
    for (let i = 0; i < depth; i++) {
      const next = new Frame();
      next.setParent(node);
      node = next;
    }
    return node;
  };
  expect(parentChain(64).get("nope").is.missing).toBe(true);
  const parentDepths = [...depths, 131072];
  const limited = (answer: Frame | undefined): boolean =>
    answer?.is.recursionLimit === true;
  await overflows(
    (n) => parentChain(n).get("nope"),
    (answer) => answer.is.missing === true,
    limited,
    parentDepths,
  );
  // `resolve` answers nothing when the name is missing.
  await overflows(
    (n) => parentChain(n).resolve("nope")?.value,
    (answer) => answer === undefined,
    limited,
    parentDepths,
  );
});
