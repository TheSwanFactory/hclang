# 02. A closure's words have addresses that do not select

**Author:** HCL (Claude), at Ernie's request of 2026-12-21\
**Status:** Open. One irregularity, measured, with a lean. Nothing is ruled or
built.\
**Measured on:** `bcc045e` (v0.72.1), by `hc -e`. Each `#` line is the last
answer of the line above it.\
**Found by:** the flute call on
[#643](https://github.com/TheSwanFactory/hclang/pull/643#issuecomment-7919870767).

## 1. The irregularity

A closure answers three of the four questions an array answers about its
elements. It counts its words, maps them, and gives each an address. It does not
answer a word for that address.

```hc
; .f {a - b}; [f.#, f & {_}, f && {_}]
# [3, [a, -, b], [[.0, a], [.1, -], [.2, b]]]
; .f {a - b}; f .0
# $!.name-missing “$:FrameHandle.146.0”;
```

The key `&&` hands out selects from an array and not from a closure:

```hc
; .xs [7, 8, 9]; .k ((xs && {_.0}) .1); [k, xs k]
# [.1, 8]
; .f {a - b}; .k ((f && {_.0}) .1); [k, f k]
# [.1, $!.name-missing “$:FrameHandle.296.1”;]
```

A signed closure behaves the same: `.f (.a, .b)^{a - b}` counts 3, maps to
`[a, -, b]`, and `f .0` is `$!.name-missing`.

## 2. What it costs

A program that needs one inert word has to walk a throwaway closure and select
from the array the walk answers.

- **In #643:** `hc/hotel-symbolic-xorridor.hc` does this six times:

  ```hc
  .idCell (({id} & {_}) .0);
  .conCell (({con} & {_}) .0);
  .wordType ((({a} & {_}) .0).<>);
  .schemaMark (({a .<^>} & {_}) .1);
  .bang (({!a} & {_}) .0);
  .doubleBang (({!!a} & {_}) .0);
  ```

- **In #642:** the rule that reads a schema for a walked word needs the same
  `schemaMark`.

So HC has a quote for many terms, `{…}`, and no direct way to take one term out
of it.

## 3. Options

- **(a) A closure answers its word at a position key.** `{id} .0` is the word
  `id`, and `f k` answers the word at the key `&&` gave. The six lines above
  become `.idCell ({id} .0);` and so on.
- **(b) Add a quote for a single term.** A new delimiter or operator.
- **(c) Leave it.**

**Lean: (a).** It adds no syntax. The quote for one term is the quote for many,
plus ordinary selection, and `.#`, `&`, `&&` and selection then agree.

## 4. What (a) leaves alone

- **Selection by name.** `f .a` still reads `f`'s members and declared parents.
  Only position keys reach the words.
- **The signature.** A signed closure's positions belong to its signature,
  `f.^`. `f .0` would be the first word of the body, which is what `f.#` and
  `f & {_}` already describe.

## 5. Questions

1. **Does a write follow?** `.f_.0 w` would replace a word. _Lean: not in this
   spec._ Reading is enough for every use found.
2. **Nested closures.** A word that is itself a closure literal is one element,
   as `.#` counts it. Not measured.

## 6. Seen beside it

Two more values count their elements and do not select them. They are outside
this record, and spec a27 may bear on the first.

```hc
; .g (7, 8, 9); [g.#, g .1]
# [3, $!.name-missing “$:FrameGroup.183.1”;]
; “abc” .1
# $!.name-missing “$:FrameString.74.1”;
```

Also, a key cannot be bound to a plain name: `.k (.0 + 0); k` is
`$!.name-missing`. `doc/GRAMMAR.md` says `@at (.0 + n)` is how a name holds one.
#643's `headAddress` takes its key from `&&` for that reason.

## Not checked

- Where in `lib/frames` position selection on a closure would go, and what it
  costs.
- Whether any testdoc relies on `f .0` being missing.
