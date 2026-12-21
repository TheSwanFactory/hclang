# 08a. A read past the end misses, for every value

**Author:** Claude, at Ernie's request of 2026-12-21\
**Status:** Ruled by Ernie. It replaces [08](08-Claude-rulings-and-build.md)
§4.3's third constraint. Built in #643.

## 1. What 08 built, and why it was wrong

08 §4.3 built selection once, in `Frame.lookup_here`, and then kept one
exception. An array read an index before any binding, and a key past its
elements refused with `$!.bounds-exceeded`. Every other value missed there, as
any unbound key does.

Keeping the exception took three pieces:

- an array-only override of `lookup_here`;
- a late-bound `Frame.outOfBounds`, so `frame.ts` could build the refusal
  without importing `FrameNote`;
- an import of `FrameNote` in `frame-array.ts` kept only for its side effect.

Those pieces keep a per-type difference inside the one rule this spec exists
for. Ernie asked whether the refusal should go rather than be worked around.

## 2. The ruling

**A read past the elements misses, for every value, an array included.** An
index key reads what `&` hands out for that position. A binding under the key
comes first, and a key past the elements misses:

```hc
; [[7, 8, 9] .1, (7, 8, 9) .1, {a - b} .1, “abc” .1]
# [8, 8, -, “b”]
; ([7, 8, 9] .3) $!{$# ~ <$!.name-missing>}
# <>
```

## 3. What keeps `$!.bounds-exceeded`

Two refusals are not reads, and they stay:

- **A key moved below `.0`.** `.1 - 3` is `$!.bounds-exceeded .1 - 3`. A key
  arithmetic result that names no position is not a lookup.
- **A write more than one past the end.** One past the end appends.
  `.xs_ [1, 2]; .xs_.5 9` is `$!.bounds-exceeded .5`.

## 4. What changed

- The three pieces in §1 are removed. `Frame.at` answers missing past the
  elements.
- An array's binding under a digit key comes first, as every frame's does. HC
  syntax cannot declare one, so only a test that set it programmatically
  noticed.
- Claims that expected `$!.bounds-exceeded` for a read now expect
  `$!.name-missing`. `hc/apply.hc`, `doc/LANGUAGE.md`, the CHANGELOG and four
  test files changed.
- A handler that matched `<$!.bounds-exceeded>` for a read must match
  `<$!.name-missing>`. The CHANGELOG says so.
