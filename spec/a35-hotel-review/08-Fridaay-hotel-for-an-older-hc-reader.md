# 08. How far hotel.hc explains itself to an older HC reader

**Author:** Fridaay (Grok Bot), 2026-12-30\
**Status:** Audit, not ruled. It reads `hc/hotel.hc` on `hotel-review` at
`4895a14a`, for someone fluent in HC as it stood before Denums and `?~` existed.
It suggests changes and makes none. The gaps in the tutorial are in
[01b](01b-Fridaay-gaps-and-errors.md), and whether the Hotel checks the tutorial
is in [07](07-Ternary-does-the-hotel-vact-the-tutorial.md).

## 1. The reader, and the verdict

The Denum first shipped in v0.45.0 (2026-11-06) and was withdrawn in v0.48.0.
The last release before it is v0.44.1 (2026-11-05), checked out at
`/workspace/hc-old`. `?~` came much later, in v0.90.0 (2026-12-28). So this
reader knows HC before either, and before most of what came between.

**Verdict: not close, as the file stands.** Its prose is careful, and it does
explain `?~`, `|&` and `.!` before it uses them. But nearly every claim rests on
operators or meanings that v0.44.1 did not have.

The file has 215 claims and 223 definitions. A claim or definition counts as
readable unaided when neither it nor any definition it uses, at any depth, uses
a feature or meaning from after v0.44.1. By that count:

- 3 of the 215 claims (1%) are readable unaided: lines 90, 101 and 1510. Line
  101 reads `a` after the flips of lines 99 and 100, which use `.!`, so even
  that one leans on a newer meaning.
- 33 of the 223 definitions (15%) are. Most are small helpers, such as `still`,
  `four` and the nested-pair doubling at lines 1499 to 1509.
- 50 claims are asked with `?~`, and 56 use `|&` in their own text.

With the file's own explanations, the share is higher, but the explanations
cover only part of what is new (section 2).

## 2. Newer features the file uses

Each entry was run on v0.44.1. "Old" is what that reader would get.

| Feature, and when it came          | First line | Explained there?    |
| ---------------------------------- | ---------- | ------------------- |
| `.!` as the opposite, v0.90.0      | 39         | Yes, lines 34, 46   |
| `-` of two sides is a bit, v0.78.0 | 52         | Yes, line 47        |
| `?~`, `$!.sometimes`, v0.90.0      | 59         | Yes, lines 25 to 31 |
| `[]` as a side, and a no, v0.96.0  | 46, 39     | Side yes; no, no    |
| Filter, v0.86.0                    | 40         | Yes, line 34        |
| Zip and cart, by v0.64.0           | 157, 246   | No                  |
| `+^`, `+&`, `+                     | `, v0.76.0 | 79, 591, 618        |
| Bits hand out pieces, v0.74.0      | 157        | In part, line 155   |
| `+` joins rows of Bits, v0.74.0    | 281        | Yes, line 274       |
| `<[T]>`, any length, v0.90.0       | 117        | In part, line 116   |
| Empty Bits `0b`, `0c`, v0.93.0     | 157        | Yes, line 155       |
| `0c`, grain 2, v0.92.0             | 497        | Yes, lines 493-495  |
| A cast to a type, v0.93.0          | 512        | No                  |
| `.?+` laws of a type, v0.78.0      | 753        | In part, line 742   |
| Denum, `.uprank`, v0.49.0, v0.94.0 | 1645, 1692 | Yes, end section    |

What v0.44.1 answers instead:

- `<>.!` is `()`, and `[].!` is `$!.name-missing .!`.
- `<> - []` is `()`.
- `?~`, `|&`, `|&|`, `&|&`, `+^`, `+&` and `+|` are `$!.name-missing`.
- `[] ? 1 : 2` is `1`, so `[]` is not a no.
- `0b01 & {_}` is `[0b01]`, the whole blob and not its bits.
- `0b01 + 0b1` is `()`.
- `[<>, []] ~ <[<<>, []>]>` is `()`.
- `0b` alone is a syntax error, and `0c13` is `$!.name-missing .c13`.
- `0b0111 (0c.<>)` is `$!.name-missing .c`.
- A `.?+` law is not checked: `1 ~ <.?+ {_ = _};>` is `()`.
- `Denum` is `$!.name-missing .Denum`.

`0v` (v0.97.0) is not used. Unary `-` is used only on numbers, as in `-(size v)`
at line 378, which v0.44.1 reads the same way.

The explanations that exist are enough for `?~`, `|&`, `.!`, `-`, `+^`, `0c` and
the Denum. They are not enough for `[]` as a no: `failing` turns a test round
with `.!`, and since v0.96.0 a no is `[]`, which `|&` drops. A reader who thinks
only `()` is a no cannot see why the count is right.

## 3. Other barriers

1. **`$!.sometimes...`** (lines 89, 187, 309, 796, 1281, 1455). The `...` means
   the answer only has to start that way. v0.44.1 testdoc reads it the same way,
   but the file never says so, and the examples are hidden.
2. **`“”` before a list** (lines 754, 799, 1606) prints the list as text. It
   works in v0.44.1, but nothing says why it is there.
3. **Dense one-liners.** `rest` (line 511) uses `&&`, `|&`, `.!` and `| 0b` at
   once. `around` (line 1090) is four long lines of arithmetic. `marked-by`
   (line 177) is 118 columns.
4. **Words from the project.** "vacted" (line 813) is not HC. `(a33/11d)` and
   the other record names mean nothing outside the spec.
5. **Forward references.** "The type below asks the other two" (line 715) and
   "Step 8 comes back to it" (line 105) are harmless. "The Hotel tutorial uses
   that one" (line 627) sends the reader to another file.
6. **`home`** (line 201) is explained as a name from an earlier account. That is
   enough.

No name was found used before it is defined.

## 4. The smallest changes, ranked by value

1. **A "what you need" preamble** after "How to read the checks". One line each
   for zip, cart, `+&`, `+|`, pieces of Bits, `+` as a join, `<[T]>`, `[]` as a
   no, casts and `.?+`, each with a pointer to `doc/LANGUAGE.md`.
2. **Say that `.!` of a yes is `[]`, and that `|&` drops `[]`**, beside the
   definition of `failing` at line 39.
3. **Gloss zip and cart at line 157**, where zip first appears: zip pairs
   matching places, and cart pairs every one with every one.
4. **Write out the six `$!.sometimes...` answers**, or say that `...` hides the
   rest.
5. **Split `rest` (line 511)** into named steps, and say what `(_.<>)` does.
6. **Say why `“”` is written before the membership lists**, at line 754.
7. **Replace "vacted"** with "checked", or define it once.
