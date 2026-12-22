# 01. Audit: what bits cannot do, and which spellings are free

**Author:** HCL (Claude), at Ernie's request of 2026-12-22\
**Status:** Measured. Nothing is built.\
**Measured on:** v0.74.0, by `hc -e`.

## 1. What is missing

`FrameBits` (a29) is a general class for binary data, but it has no bitwise
operations. `*`, `-` and `/` refuse two of them, and `+` joins them. A program
writes its own from `=`:

```hc
.differ (.x, .y)^{(x = y) ? {0b0} : {0b1}};
.compare (.x, .y)^{((x |&| y) & differ) | \0\};
```

`hc/hotel.hc` (#652) does this, with `other`, `either` and `both` beside it.

## 2. Why not C's own symbols

`&`, `|` and `^` map, reduce and bind a type. Their doubled and tripled forms
are taken too, except `^^^`. So is `|&|`, which zips, and `|||`, which reduces
leaves. A family shaped `|op|` therefore has no room for "and" or "or".

## 3. What the lexer allows

| Spelling                | Today                                         |
| ----------------------- | --------------------------------------------- |
| `+&`, `+\|`, `+^`, `+~` | One operator, with no meaning                 |
| `/&`, `/^`, `~^`, `!&`  | One operator, with no meaning                 |
| `%&`, `%\|`, `%^`       | An unterminated time, since `%` delimits one  |
| `+<`, `+>`              | A parse error, since `<` and `>` hold schemas |

## 4. Precedent

Raku also gave `&` and `|` other work. It spells the integer operations
[`+&`](https://docs.raku.org/routine/+&), `+|` and
[`+^`](https://docs.raku.org/routine/%2B%5E).
