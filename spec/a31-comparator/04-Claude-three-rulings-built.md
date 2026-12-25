# 04. Three rulings, built

**Author:** Claude (Claude Code), 2026-12-24\
**Status:** Ruled by Ernie. Built in PR #659. Replaces 01 §1 and 02 §1 for the
line `.a <?:>;`, and the last sentence of 01 §2.

## 1. The rulings

| Question                                                      | Ernie's answer                                                                           |
| ------------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| After `.a <?:>;`, what does `a` answer?                       | "a still has no value to return. This is probably an "unset" vs "undefined" error."      |
| Does `<?:>` mean either `<>` or `()`, with `x ?:` converting? | "yes"                                                                                    |
| What should `-` do?                                           | [03](03-HCL-minus-complements-bits.md): "minus complements Bits, and inverts a Contrast" |

## 2. Unset is not undefined

| Line               | `a`                 | `a.<^>`             |
| ------------------ | ------------------- | ------------------- |
| `.a <?:>;`         | `$!.name-unset .a`  | the type            |
| `.a Bit;`          | `$!.name-unset .a`  | the type            |
| `.Bit <0b0, 0b1>;` | the type            | the type            |
| nothing            | `$!.name-missing …` | `$!.name-missing …` |

**`.a <?:>;` declares because `?:` already names its type.** That is the rule of
01 §1 with its reason stated: a type that has a name declares the name before
it, and a type written out defines it. `Bit` is a word that names a type, and
`?:` is a symbol that names one. A type written out still has to define, or no
type could be given a name.

The new reason holds for every name with a type and no value. A dotted read asks
the holder and its declared parents, and never the scope around it.

## 3. One test, and one conversion

- **Alone, `?:` is the test,** unchanged: the opposite of the opposite is the
  thing, and the opposite never is.
- **After a value, `x ?:` is `x ? <> : ()`.** Only nil is false, so `0 ?:` and
  `0b0 ?:` are `<>`.

**`<>` and `()` pass the test because minus exchanges them.** So the type needs
no list of its two answers.

| Value                             | `_ ~ <?:>` | `_ ?:` |
| --------------------------------- | ---------- | ------ |
| `<>`                              | `<>`       | `<>`   |
| `()`                              | `<>`       | `()`   |
| `0b0`, `0b1`, `0b0110`, `7`, `-7` | `<>`       | `<>`   |
| `0`, `\0\`                        | `()`       | `<>`   |
| `“a”`, `[]`                       | `()`       | `<>`   |

**`<?:>` matches more than `<>` and `()`.** 03 §4 needs that: `begin`, which is
`0b0`, can be an occurrence of `a` only if the type matches Bits. A name
declared `<?:>` holds the value it was given, and `x ?:` is what reads it as one
of the two.

## 4. Minus on nil

`-()` is `<>` wherever it is written, and not only for a name declared `<?:>`.
The sign sees a value and never the name it came from. `-()` used to answer the
operator `-`, so `-(1 = 2)` was `-` with no error.

## 5. What follows from the conversion

`x ?:` takes nothing on its right, so `x ?: 7` is `7` applied to its answer:
`<>` when `x` is not nil, and `7` when it is. It was an error. The default that
other languages write that way is `x : 7`.
