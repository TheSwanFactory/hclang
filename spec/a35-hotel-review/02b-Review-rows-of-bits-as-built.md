# 02b. Rows of Bits, as built

**Author:** Review (Claude Code), 2026-12-29\
**Status:** What was built for [02](02-Review-a-claim-about-a-row-of-bits.md),
in v0.95.1. One rule of 02 was wrong as written, and section 2 replaces it.
Every box runs at v0.95.1.

## 1. What answers now

Every box of 02, section 5, answers as written there. The definitions are those
of 02, section 1: `.B (0b0.<>)`, the tutorial's `Bit`, `Strip`, `multiply`,
`cayley` and `still`, and `.mul (.xs, .ys)^{(multiply [xs, ys]) | 0b}`.

| Claim, of `<B>`                                 | v0.95.0        | v0.95.1        |
| ----------------------------------------------- | -------------- | -------------- |
| step 4: `(multiply [xs, ys]) ~ Strip`           | `$!.unsettled` | `<>`           |
| step 4: both rows exchanged, the same product   | `$!.unsettled` | `<>`           |
| step 7: `alone [cayley, r]`                     | `$!.unsettled` | `<>`           |
| appendix C: `heredity [cayley, xs \|&\| ys]`    | `$!.unsettled` | `<>`           |
| appendix C: `order [cayley, xs \|&\| ys]`       | `$!.unsettled` | `<>`           |
| control: `alone [still, r]`                     | `()`           | `()`           |
| control: one row exchanged, the same product    | `$!.unsettled` | `$!.sometimes` |
| control: `(xs & {_}) = xs`, a row is not a list | `$!.unsettled` | `()`           |
| `xs.!.! = xs`                                   | `$!.unsettled` | `<>`           |
| `(xs +^ ys) = (ys +^ xs)`                       | `$!.unsettled` | `<>`           |
| `((xs & {_}) \| 0b) = xs`                       | `$!.unsettled` | `<>`           |
| `(mul [xs, ys]) ~ <B>`                          | `$!.unsettled` | `<>`           |
| `(mul [xs.!, ys.!]) = (mul [xs, ys])`           | `$!.unsettled` | `<>`           |
| `xs.! = xs`, so of the empty row only           | `$!.unsettled` | `$!.sometimes` |

No claim that was settled at v0.95.0 answers another way. The claims of
`hc/hotel.hc` and of the tutorial are among the tests, and all pass unchanged.

## 2. A correction to 02, rule 4.2

02 said: "`+^`, `+&` and `+|` of two rows of one width is the row of that
operator on each pair of pieces. One bit against a row is that bit against each
bit. Where the widths differ the step errors."

The last sentence is wrong at grain 1. **A row of one bit is one bit.** So it is
spread over every bit of a longer row, and the step does not error.

```hc
; [0b01 +^ 0b10, 0b01 +^ 0b1, 0b01 +^ 0b110, 0c12 +^ 0c1]
# [0b11, 0b10, $!.bit-width 2 3, $!.bit-width 4 2]
```

So the answer for two rows of grain 1 is as long as the longer row. A zip is as
long as the shorter. Built as 02 says, this claim was `<>`, and a call denies
it:

```hc
; .B (0b0.<>); .z (.xs <B>, .ys <B>)^{(xs +^ ys) = (((xs |&| ys) & (.x, .y)^{x +^ y}) | 0b)}; [z [0b01, 0b10], z [0b01, 0b1]]
# [<>, ()]
; {(xs +^ ys) = (((xs |&| ys) & (.x, .y)^{x +^ y}) | 0b)} ?~ (.xs <B>, .ys <B>)
# $!.sometimes { (xs +^ ys) = (((xs |&| ys) & ((.x, .y) ^ { x +^ y })) | 0b) } <> (.xs 0b, .ys 0b) () (.xs 0b0, .ys 0b00)
```

**The rule as built.** An operator on two rows of grain 1 answers the row of
that operator on each pair of pieces, and nothing says how many pairs there are.
The pairs come from a source of their own, a _spread_ of the two rows. It is
another source than their zip, so the answer is not known to be as long as the
zip, nor as either row. Two answers from one spread are as long as each other,
which is all that `(xs +^ ys) = (ys +^ xs)` needs.

At grains 2, 3 and 4 no row is one bit. Two rows are as wide or the step errors,
so the pairs are a zip's, as 02 says:

```hc
; .C (0c0.<>); {(xs +^ ys) = (((xs |&| ys) & (.x, .y)^{x +^ y}) | 0c)} ?~ (.xs <C>, .ys <C>)
# <>
```

## 3. What else was settled in building

- **Rows of two grains.** `0b0110 +^ 0c12` answers `0b0000`: Bits of two grains
  are worked on where they are as wide. Their pieces are not as wide, so the two
  rows are not paired, and a claim that needs the answer is `$!.unsettled`. Bits
  of two grains may be `=`, and `xs = ys` of `<B>` and `<C>` is `$!.sometimes`.
- **A row against a list name.** A name of `<[T]>` is a list and not Bits
  ([a31/18](../a31-comparator/18-Claude-the-0.90-cleanup.md), section 5). So
  `{xs ~ <B>} ?~ (.xs Strip)` is `()`, and a row is `=` to no such name. A call
  that hands `0b01` to a name of `Strip` answers otherwise, as it did for every
  claim about such a name before this.
- **A piece.** What is one of the pieces of a grain is a piece wherever it comes
  from: an element of `<[Bit]>`, a name of `Bit`, its opposite, and what `+^`,
  `+&` or `+|` makes of two. So `(xs | 0b) ~ <B>` is `<>` of `Strip`.
- **A row made longer.** `((xs + [0b1]) | 0b)` is a row whose last piece is
  known. Its opposite and its map are settled. An operator on two such rows is
  not.
- **Still no rule:** `xs + ys`, `xs.#`, a row folded into an object, and bytes.
  These are 02, section 6, and one more.

## 4. How it was checked

`lib/execute/evaluate.claims.test.ts` has a sweep: it asks random claims, and
calls each one that is settled on every listed value of its types. It has a new
case for rows. It asks 400 claims of `<B>` and `<C>`, and calls them on fifteen
rows: nine of grain 1 and six of grain 2, of lengths up to four pieces, with
both empty rows. 135 of the 400 settle and 113 answer `$!.sometimes`; no call
denies one.

A sweep shows only the shapes it asks. So six wrong rules were built in turn,
and the sweep was run on each:

| Wrong rule                                      | Caught |
| ----------------------------------------------- | ------ |
| the opposite of a row is the row                | yes    |
| a fold takes pieces of any grain                | yes    |
| a row is of every type of Bits                  | yes    |
| rows of two grains are paired piece by piece    | yes    |
| a row is `=` to the list of its pieces          | yes    |
| two rows of grain 1 are zipped (02, as written) | yes    |

The first form of the sweep missed the last three. It gained three claim shapes
for them: an operator on two rows beside their zip, a row beside the list of its
pieces, and two rows mapped beside each other.

## 5. Where

- `lib/frames/claim.ts`: `StandInRow`, `StandInPiece`, `valueOf` (4.1);
  `operateOnRow`, `paired`, `gathered`, `sameRow` (4.2).
- `lib/frames/claim-term.ts`: `spread`.
- `lib/frames/claim-examples.ts`: `rowsOf` (4.3).
- `lib/frames/claim-induction.ts`: a type of Bits lists no value, so a fold over
  a row's pieces is settled by induction as one over a list is.
- `doc/LANGUAGE.md` and `doc/extra/ARCHITECTURE.md`, under "Claims".

The tutorial and `hc/hotel.hc` are as they were. Whether they are then written
on rows is [02a](02a-Review-bits-without-a-strip.md), and is not decided here.
