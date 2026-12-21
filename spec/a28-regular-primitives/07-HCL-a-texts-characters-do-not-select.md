# 07. A text's characters have addresses that do not select

**Author:** HCL (Claude), at Ernie's request of 2026-12-21\
**Status:** Open. One irregularity, measured, with a lean. Nothing is ruled or
built.\
**Measured on:** `f756d15` (v0.72.1), by `hc -e`. Each `#` line is the last
answer of the line above it.\
**Raised in:** [02](02-HCL-a-closures-words-do-not-select.md) §6 and
[04](04-Claude-questions-and-leans.md) question 2.2.

## 1. The irregularity

A text counts its characters, maps them and gives each a key. It does not answer
a character for that key.

```hc
; .t “abc”; [t.#, t & {_}, t && {_}]
# [3, [“a”, “b”, “c”], [[.0, “a”], [.1, “b”], [.2, “c”]]]
; .t “abc”; [t .1, t ((t && {_.0}) .1)]
# [$!.name-missing “$:FrameString.223.1”;, $!.name-missing “$:FrameString.228.1”;]
```

04 question 2.2 notes that a text's elements had not been measured. They are
characters, not bytes:

```hc
; .t “héllo”; [t.#, t & {_}]
# [5, [“h”, “é”, “l”, “l”, “o”]]
```

## 2. Options

- **(a) A text answers the character at a position key,** as a one-character
  text. That is what `&` already hands out.
- **(b) Leave it.**

**Lean: (a).**

## 3. Questions

1. **What a character is.** Selection should count as `.#` and `&` do. Whether
   that unit is a code point or a grapheme was not examined; `“é”` above is one
   either way.
2. **Text is an atom.** The No Special Cases rule forbids asking what kind of
   frame a value is. Selection by position should be reached by the same
   dispatch for an array, a group, a closure and a text. _Lean: one rule,
   "whatever gives a key under `&&` answers for that key", built once for all
   four_ (records [02](02-HCL-a-closures-words-do-not-select.md),
   [06](06-HCL-a-groups-elements-do-not-select.md) and this one).

## Not checked

- Combining characters and other multi-code-point graphemes.
- Whether any testdoc relies on `t .0` being missing.
