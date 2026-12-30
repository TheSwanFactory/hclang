# 02a. Bits, without a strip

**Author:** Review (Claude Code), 2026-12-29\
**Status:** An answer to the Executive, who asked whether Bits can be fixed so
that the Hotel needs no separate `Strip`, and allowed breaking changes if their
cost is told. Nothing here is implemented. Every box runs at v0.95.0.

## 1. The answer

**Yes, and Bits need one fix: [02](02-Review-a-claim-about-a-row-of-bits.md).**
It breaks nothing and overrides no ruling.

The arithmetic of the Hotel runs on Bits as they are, at every rank. The list of
bits was needed for one thing only: `?~` settles a claim about a list and not a
claim about a row.

| The tutorial builds on            | On Bits, today              | Runs |
| --------------------------------- | --------------------------- | ---- |
| a strip, `[0b0, 0b1]`             | a row, `0b01`               | yes  |
| join, XOR, `multiply`, `value`    | the same, on rows           | yes  |
| the 225 pairs of step 5           | the same, on rows           | yes  |
| a strip of histories, rank 2 to 4 | a row of grain 2 to 4       | yes  |
| a strip of histories, rank 5      | a list of rows of five bits | yes  |
| `{…} ?~ (.xs Strip)`, 6 claims    | `{…} ?~ (.xs <B>)`          | no   |

## 2. Rank 1, on rows

No `Bit`, no `Strip`, no list of bits.

```hc
.multiply (.xs, .ys)^{((xs &|& ys) & (.x, .y)^{x +^ y}) | 0b};
.tally (.xs, .x)^{(xs |& {_ = x}).#};
.sides {[(tally [_, 0b0]), (tally [_, 0b1])]};
.value {.s (sides _); (s .0) - (s .1)};
; [0b01 + 0b110, 0b01 +^ 0b11, multiply [0b01, 0b110], multiply [0b01.!, 0b110.!]]
# [0b01110, 0b10, 0b110001, 0b110001]
; [sides 0b001, 0b001.#, value 0b001, value 0b11, value (0b000 + 0b11111), value 0b01, 0b01 = 0b]
# [[2, 1], 3, 1, -2, -2, 0, ()]
; [value (multiply [0b11, 0b111]), value (multiply [0b00, 0b111]), sides (multiply [0b001, 0b011]), multiply [0b, 0b01], (multiply [0b, 0b01]).#]
# [6, -6, [4, 5], 0b, 0]
```

`&` keeps its answers apart, in a list, and `| 0b` gathers them into a row. That
is the one sign `multiply` gains. The 225 pairs of step 5 are the rows of Floors
0 to 3, with no `& {_}` to turn each into a list.

```hc
.next {[_ 0b0, _ 0b1]};
.floor0 [0b]; .floor1 (floor0 &| {next _}); .floor2 (floor1 &| {next _}); .floor3 (floor2 &| {next _});
.failing (.test)^{{(test _).!}};
.strips (floor0 + floor1 + floor2 + floor3);
.cases (strips &|& strips);
; [strips.#, cases.#, cases |& failing((.xs, .ys)^{(value (xs + ys)) = ((value xs) + (value ys))}) .#, cases |& failing((.xs, .ys)^{(value (multiply [xs, ys])) = ((value xs) * (value ys))}) .#]
# [15, 225, 0, 0]
```

## 3. Ranks 2 to 5, on rows

A number of rank `r` is a row of grain `r`. An entry is one piece: its first bit
is the sign bit, and the rest is the Xorridor of the Floor below. So a history
needs no pair, and `as-xorridor` and `stay` are not needed. `cayley` is the
tutorial's.

```hc
.rest {((_ && {_}) |& {((_ .0) = .0).!}) & {_ .1} | 0b};
.meet (.law, .p, .q)^{.a (0b + p); .b (0b + q); .r (rest a); .s (rest b);
  (((law [r, s]) +^ ((a .0) +^ (b .0))) + (r +^ s))};
.times (.law, .xs, .ys)^{(((xs &|& ys) & {meet [law, _ .0, _ .1]}) | (0 xs)) (xs.<>)};
.conj {((_ & {.a (0b + _); .r (rest a); ((0b1 ~ r) ? (a .0).! : (a .0)) + r}) | (0 _)) (_.<>)};
.walk 0c0001111;
; [times [cayley, 0c1, 0c1], conj walk, times [cayley, 0c1, walk], (times [cayley, walk, conj walk]).#]
# [0c2, 0c0003333, 0c1112222, 49]
```

`i * i` is -1. The conjugate of `3 + 4i` is `3 - 4i`, and `i` times it is
`-4 + 3i`. HC's `Denum` agrees with the product made by hand:

```hc
KD <- './hc/denum.hc';
.Denum (KD.Denum);
; [(Denum (times [cayley, walk, conj walk])) & {_}, ((Denum walk) * ((Denum walk).conjugate ())) & {_}, (Denum (times [cayley, walk, walk])) & {_}]
# [[25, 12, 0, 12], [25, 12, 0, 12], [9, 24, 16, 0]]
```

Rank 3, where the order matters, and rank 4, where the grouping does:

```hc
; [times [cayley, 0o2, 0o1], times [cayley, 0o1, 0o2]]
# [0o3, 0o7]
; [times [cayley, (times [cayley, 0x4, 0x2]), 0x1], times [cayley, 0x4, (times [cayley, 0x2, 0x1])]]
# [0x7, 0xf]
```

Rank 5 has no digit, so its number is a list of rows of five bits: a list of
Xorridors of Floor 5. The four entries are those of the tutorial's zero divisor.

```hc
.times5 (.law, .xs, .ys)^{(xs &|& ys) & {meet [law, _ .0, _ .1]}};
; times5 [cayley, [0b01000, 0b00101], [0b01010, 0b00111]]
# [0b10010, 0b01111, 0b11111, 0b00010]
```

## 4. Three rough places, and what each would cost to smooth

None of them stops the Hotel. Each fix overrides a decision, so each is priced.

| Rough place                                                 | Today                         | The fix, and its cost                                                                                                                             | Lean |
| ----------------------------------------------------------- | ----------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- | ---- |
| A map over a row answers a list                             | `\| 0b` gathers it            | Make `&`, `\|&` and `&\|` answer a row. Overrides the design of iteration, where a map keeps its answers apart for every receiver, text included. | No   |
| Gathering loses the grain: `[0b01, 0b11] \| 0c` is `0b0111` | a cast, `(xs.<>)`             | Keep the receiver's grain when the bits fit. Overrides the rule of a29 that a join takes the common grain.                                        | No   |
| No row of grain 5, or of grain 0                            | a list of rows; `.#` of a row | A grain of any size. New syntax for the rows that have no digit, and a new type for each.                                                         | No   |

The first is the largest. A map that answers a row cannot answer `<>` or a list
for a piece, so `xs & {_ = 0b1}` and `xs & {[x, _]}` would be refused or
flattened. The rectangle of step 4 is such a map, and it would be lost. I did
not count the maps over Bits in the test suite; `hc/` and `doc/` hold five over
a literal, and more over names.

One more thing is awkward and has no rule to override: a row is taken apart only
through `&&`, as `rest` does. A sign for "all but the first piece" would be new.

## 5. The cost of the one fix

- **The interpreter.** The three rules of 02, in `lib/frames/claim.ts` and
  `lib/frames/claim-examples.ts`. No program answers differently. A claim that
  is `$!.unsettled` today may be settled. No claim in `hc/`, `doc/` or `lib/` is
  asked of a type of Bits today, so no recorded answer changes.
- **The solver's work.** A piece of grain 4 is one of sixteen, where a bit is
  one of two. Work is bounded, so a claim about wide pieces may stay unsettled.
  `hc/hotel.hc` takes about two minutes now, and I cannot say what it will take.
- **The two files.** `hc/hotel.hc` names `Strip` on 40 lines, and 34 of its 54
  lines of `?~` ask of it. The tutorial names it on 8, and 6 of its 16 ask of
  it. Both are rewritten on rows, and they must stay in step.
- **The records.**
  [a33/12](../a33-shannons-hotel/12-Claude-one-strip-and-one-place-for-the-denum.md),
  section 5, says a row is "a shorter way to write a strip of rank 1 to 4, and
  no more", and
  [a33/12b](../a33-shannons-hotel/12b-State-keep-denums-as-earned-compression.md)
  recommends keeping the derivation on strips. Both are reversed for ranks 1
  to 4. The word "strip" in a33 then names nothing in the files.

## 6. What the tutorial gains and loses

- **Gains.** Step 4 is "multiply two Xorridors". `Bit`, `Strip`, `pack`,
  `as-xorridor`, `stay` and the `& {_}` that turns a row into a list all go. A
  number of rank `r` is a row of grain `r`, which is what `Denum` reads at the
  end.
- **Loses.** Three helpers are less plain than what they replace: `rest`, the
  cast `(xs.<>)` in `times`, and the schema written `<B>`. Rank 5 is written
  another way than ranks 1 to 4.
