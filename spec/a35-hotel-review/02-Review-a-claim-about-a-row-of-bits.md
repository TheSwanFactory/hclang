# 02. A claim about a row of Bits is not settled

**Author:** Review (Claude Code), 2026-12-29\
**Status:** A defect and a proposed fix. The Executive called it a bug on
2026-12-29 and asked for this record. Nothing here is implemented. Every box was
run at v0.95.0 (`59a3e9d0`); the two commits since change no file in `lib/`.

## 1. The defect

A claim that `?~` settles for a list of bits is `$!.unsettled` for a row of
Bits.

```hc
.B (0b0.<>); .Bit <0b0, 0b1>; .Strip <[Bit]>;
.multiply (.xs, .ys)^{(xs &|& ys) & (.x, .y)^{x +^ y}};
; {(multiply [xs & {_.!}, ys & {_.!}]) = (multiply [xs, ys])} ?~ (.xs Strip, .ys Strip)
# <>
; {(multiply [xs & {_.!}, ys & {_.!}]) = (multiply [xs, ys])} ?~ (.xs <B>, .ys <B>)
# $!.unsettled { (multiply [xs & { _ .! }, ys & { _ .! }]) = (multiply [xs, ys]) }
```

Here are the tutorial's claims about every strip, asked both ways. The
definitions are the tutorial's.

| Claim                                             | Of `Strip`     | Of `<B>`       |
| ------------------------------------------------- | -------------- | -------------- |
| step 4: `(multiply [xs, ys]) ~ Strip`             | `<>`           | `$!.unsettled` |
| step 4: both strips exchanged, the same product   | `<>`           | `$!.unsettled` |
| step 7: `alone [cayley, r]`                       | `<>`           | `$!.unsettled` |
| appendix C: `heredity [cayley, xs \|&\| ys]`      | `<>`           | `$!.unsettled` |
| appendix C: `order [cayley, xs \|&\| ys]`         | `<>`           | `$!.unsettled` |
| control: `alone [still, r]`                       | `()`           | `()`           |
| control: one strip exchanged, the same product    | `$!.sometimes` | `$!.unsettled` |
| control: `(xs & {_}) = xs`, a row is not its list | `<>`           | `$!.unsettled` |

The schema is written `<B>`. In a signature, `.xs B` gives the name a default
and no schema, so a claim written that way is `$!.unsettled` whatever it says.

## 2. Why it matters

`Strip` admits a row: `0b010 ~ Strip` is `<>`. But a name of schema `<[T]>` is
"a list and not Bits, even where `<[T]>` admits both"
([a31/18](../a31-comparator/18-Claude-the-0.90-cleanup.md), section 5). So a
`<>` asked of `Strip` says nothing of rows. The last line of the table shows it:
the claim is `<>` of `Strip`, and it is `()` for `0b010`.

```hc
; .c (.xs Strip)^{(xs & {_}) = xs}; [c [0b0, 0b1, 0b0], c 0b010]
# [<>, ()]
```

A claim about rows can only be asked of a type of Bits, and none of the claims
above is settled there. So the Hotel cannot be built on Bits and keep its
claims, which is the reason it is built on lists
([01](01-Review-outline-of-the-tutorial.md), item 5).

## 3. The cause

One fact is missing: what a piece of a row is.

```hc
; [{(xs & {_ ~ Bit}) = (xs & {<>})} ?~ (.xs Strip), {(xs & {_ ~ Bit}) = (xs & {<>})} ?~ (.xs <B>)]
# [<>, $!.unsettled { (xs & { _ ~ Bit }) = (xs & { <> }) }]
```

`Asked.valueOf` in `lib/frames/claim.ts` has a rule for `<^C>` and a rule for
`<[T]>`. A name of any other type is a stand-in about which only its type is
known. `&` and the zips open it as they open a list, but the element they hand
out has no type. The solver takes an undecided value each way only when its type
lists its values (`readable`). For a list, `listTypeTerm` supplies that: every
element is a `T`. Nothing supplies it for a row. The five claims of the tutorial
in section 1 stop there, each with the reason "a type".

Two more things follow from the same lack.

- **A row is not tied to the list of its pieces.** `xs.!`, `xs +^ ys` and
  `list | 0b` each answer a term that nothing relates to the pieces. So
  `{xs.!.! = xs}` and `{((xs & {_}) | 0b) = xs}` are unsettled of `<B>`.
- **No example is a row of another length.** `claim-examples.ts` tries lists
  from the shortest for `<[T]>`. For a type of Bits it tries `0b0` and `0b1`. So
  a claim that holds of the empty row only is `$!.unsettled`, where the list
  gives `$!.sometimes`.

## 4. The fix

Three rules. The first is enough for every claim in section 1.

**4.1 A name whose schema is a type of Bits is a row with no length.** Each
piece of it is one of the pieces of its grain: `0b0` or `0b1` at grain 1, and
four, eight and sixteen at grains 2, 3 and 4. Any one piece stands for all of
them, as any one element does for a list. It is a row and not a list: it is of
its own type, it is not `=` to a list, and nothing is appended to it.

**4.2 A row is the fold of its pieces.** Three things are known of it.

- The opposite of a row is the row of the opposites of its pieces.
- `+^`, `+&` and `+|` of two rows of one width is the row of that operator on
  each pair of pieces. One bit against a row is that bit against each bit. Where
  the widths differ the step errors, and a claim is not about such values.
- A list of single pieces of grain `g`, folded into the empty row of grain `g`,
  is the row with those pieces. So `(xs & {_}) | 0b` is `xs`, and
  `(list | 0b) & f` is `list & f`.

Two rows are `=` when their pieces are, place by place.

**4.3 The examples of a type of Bits are rows, the shortest first,** beginning
with the empty row, as lists are tried for `<[T]>`.

The rule reads the type a name was declared with, as the rules for `<^C>` and
`<[T]>` do. No value is asked what kind of frame it is.

## 5. What must answer

After 4.1 and 4.3, with the definitions of section 1 and the tutorial's `cayley`
and `still`:

```hc
; [{(xs & {_ ~ Bit}) = (xs & {<>})} ?~ (.xs <B>), {(xs & {_ ~ <0c0, 0c1, 0c2, 0c3>}) = (xs & {<>})} ?~ (.xs <0c0.<>>)]
# [<>, <>]
; [{(multiply [xs, ys]) ~ Strip} ?~ (.xs <B>, .ys <B>), {(multiply [xs & {_.!}, ys & {_.!}]) = (multiply [xs, ys])} ?~ (.xs <B>, .ys <B>)]
# [<>, <>]
; [{alone [cayley, r]} ?~ (.r <B>), {alone [still, r]} ?~ (.r <B>)]
# [<>, ()]
; [{heredity [cayley, xs |&| ys]} ?~ (.xs <B>, .ys <B>), {order [cayley, xs |&| ys]} ?~ (.xs <B>, .ys <B>)]
# [<>, <>]
; {(xs & {_}) = xs} ?~ (.xs <B>)
# ()
```

The control with one strip exchanged must answer `$!.sometimes`, with the empty
row among its examples. It must never answer `<>`.

After 4.2, with `.mul (.xs, .ys)^{(multiply [xs, ys]) | 0b}`:

```hc
; [{xs.!.! = xs} ?~ (.xs <B>), {(xs +^ ys) = (ys +^ xs)} ?~ (.xs <B>, .ys <B>)]
# [<>, <>]
; [{((xs & {_}) | 0b) = xs} ?~ (.xs <B>), {((xs & {_.!}) | 0b) = (xs.!)} ?~ (.xs <B>)]
# [<>, <>]
; [{(mul [xs, ys]) ~ <B>} ?~ (.xs <B>, .ys <B>), {(mul [xs.!, ys.!]) = (mul [xs, ys])} ?~ (.xs <B>, .ys <B>)]
# [<>, <>]
; [{(xs | 0b) ~ <B>} ?~ (.xs Strip), {((xs | 0b) & {_}) = xs} ?~ (.xs Strip)]
# [<>, <>]
```

`{xs.! = xs} ?~ (.xs <B>)` must answer `$!.sometimes`: it is so of `0b` and of
no other row.

Every claim that is settled today must answer as it does. The claims of
`hc/hotel.hc` and of the tutorial are the check.

## 6. What this does not fix

- **Joining and counting.** `xs + ys` and `xs.#` are unsettled of a row, and of
  a list with no length too. `hc/hotel.hc` says so in step 4. That is another
  defect, and this fix does not need it.
- **Bytes.** A piece of grain 8 is one of 256. The rule of 4.1 is stated for the
  four grains that have digits.
- **The tutorial.** Whether it then says "Bits" where it says "strip" is for
  another record. Ranks 0 and 5 have no row
  ([a33/12](../a33-shannons-hotel/12-Claude-one-strip-and-one-place-for-the-denum.md),
  section 5).

## 7. Where

- `lib/frames/claim.ts`: `valueOf` and what a stand-in opens to (4.1), `operate`
  and `fold` (4.2). `lib/frames/claim-examples.ts`: `candidatesOf` (4.3).
- Tests in `lib/frames/claim.test.ts` and `lib/execute/evaluate.claims.test.ts`,
  holding the boxes of section 5.
- `doc/LANGUAGE.md` names what a name of `<^C>` and of `<[T]>` stands for. It
  gains the sentence of 4.1. `doc/extra/ARCHITECTURE.md`, under "Claims", gains
  the rules of 4.1 and 4.2.
