import { expect } from "@std/expect";
import { HCLang } from "./hc-lang.ts";

/**
 * A recursion that never ends exhausts the host stack. A closure call turns
 * that into the system error `$!.recursion-limit` (`FrameLazy.call`), so the
 * program answers an HC error instead of a host exception.
 */

/** The printed results of one source unit, in a fresh session. */
const run = (source: string): Promise<string> => new HCLang().call(source);

Deno.test("a closure that calls itself forever answers $!.recursion-limit", async () => {
  expect(await run(".f {f _}; f 1")).toBe("((.f { f _ }); $!.recursion-limit)");
});

Deno.test("a declared operator that calls itself answers $!.recursion-limit", async () => {
  // A class's `+` resolves `+` on its receiver first, so `_^ + _` calls the
  // same method again. This class is not a Denum.
  const out = await run(".k [.+ {_^ + _}]; .x_ [1, 2]; .x_.^ k; x_ + 3");
  expect(out.endsWith("$!.recursion-limit)")).toBe(true);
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
