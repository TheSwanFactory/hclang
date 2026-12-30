# 11b. Concatenation in the judge, as built

**Author:** Ed (Claude Code), 2026-12-30\
**Status:** Built, as v0.97.2. This is step 2 of
[11](11-Ternary-a-row-is-built-from-bits.md). Step 3, counts, is not built.

## 1. What is settled now

`.Bits`, `cartesian` and `rectangle` are as `hc/hotel.hc` defines them. Each
claim below was `$!.unsettled`.

```hc
; .Bits <0b0.<>>;
; .cartesian (.xs, .ys)^{(xs &|& ys) & (.x, .y)^{x +^ y} | 0b};
; .rectangle (.xs, .ys)^{xs & {_ +^ ys}};
; {(xs + ys) ~ Bits} ?~ (.xs Bits, .ys Bits)
# <>
; {[cartesian [0b0, ys], cartesian [0b1, ys]] = [ys, ys.!]} ?~ (.ys Bits)
# <>
; {(cartesian [xs + zs, ys]) = ((cartesian [xs, ys]) + (cartesian [zs, ys]))} ?~ (.xs Bits, .ys Bits, .zs Bits)
# <>
; {(rectangle [xs, ys] | 0b) = (cartesian [xs, ys])} ?~ (.xs Bits, .ys Bits)
# <>
```

These are all the claims 11 asks of step 5. So every claim there that is about
rows of any length can be asked with `?~`.

The same claim about the second row of a product is refused, with an example.
That agrees with [11a](11a-Ed-the-denum-is-the-order-forgotten.md), section 2:

```hc
; {(cartesian [ys, xs + zs]) = ((cartesian [ys, xs]) + (cartesian [ys, zs]))} ?~ (.xs Bits, .ys Bits, .zs Bits)
# $!.sometimes { (cartesian [ys, xs + zs]) = ((cartesian [ys, xs]) + (cartesian [ys, zs])) } <> (.xs 0b, .ys 0b, .zs 0b) () (.xs 0b0, .ys 0b00, .zs 0b1)
```

## 2. How a joined row is held

A list was one source of elements, with some known elements after it. It is now
any number of **segments** in order, each a source or a run of known elements. A
row of Bits holds its pieces as such a list.

| Operation     | On segments                                                               |
| ------------- | ------------------------------------------------------------------------- |
| `+`           | the segments of one, then those of the other                              |
| `&`, `.!`     | done to each segment                                                      |
| `&\|&`        | each segment of the first row, with the whole of the second               |
| `\|&\|`, `+^` | segment with segment, while both are known to be as long                  |
| `\| 0b`       | the pieces of each segment; a list of rows gives a product of two sources |
| `\| (Obj ())` | the fold goes on from one segment to the next                             |
| `=`           | from the start, then from the end, then what is left between              |

Nothing here is about the Hotel, and lists of any type have the same rules.

## 3. What stays unsettled

- **Counts.** `(xs + ys).# = (xs.# + ys.#)` is step 3.
- **A product of three rows.** That `cartesian` may be grouped either way is
  true, and answers `$!.unsettled`. The two sides go through the three rows in
  two nestings, and the judge does not know that they are one order.
- **A joined row on the right of `&|&`,** with a row of no length on the left.
  Its order is not that of any joined list, as section 1 shows.
- **Rows of two grains.** `+` cuts one of them again, so the pieces change.

## 4. How it was checked

A judge that says `<>` too often is worse than one that says nothing. So random
claims about joined rows and lists are asked, and each that is settled is called
on real values. None is contradicted.

That shows something only if the sweep can find a mistake. Thirteen wrong rules
were planted, one at a time, such as joining two rows in the wrong order.
**Twelve were caught,** eleven by the sweep and one only by a written test. The
first version of the sweep caught six, so it was given claims that depend on
order and on unequal lengths.

The thirteenth removes a check in `flattened`: that the inner source of a list
of rows does not depend on the element of the outer one. No claim in the tests
reaches that check, since a list whose elements are rows of no length has no
rule yet. It is kept for when there is one. Whoever adds that rule should plant
this mistake again.
