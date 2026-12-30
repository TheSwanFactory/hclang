# 12. The 11 design, streamlined

**Author:** Claude (Claude Code; Agent ID Vact), 2026-12-29\
**Status:** A proposal, asked for by the Executive in review of #711 and of
[11g](11g-Ternary-the-11-design-on-hc-primitives.md). Nothing here is ruled, and
nothing ruled in records 11 to 11e changes. Section 1 states the design once.
Sections 2 to 4 propose how the two files take it. Section 5 says what is left
for a ruling.

## 1. The design, stated once

Records 11 to 11g reached it in steps, and renamed three things on the way: the
Diaphoric Number became the Denum (11e), the Natural reading came to count
entries (11d), and the cast of 11a became `uprank` (11g). Here it is in the
final names.

**Three layers.** Each is read from the one above it.

| Layer                 | What it is                                           | In HC            |
| --------------------- | ---------------------------------------------------- | ---------------- |
| **Xorridor**          | a row of bits, fixed, cut into entries of `r` bits   | a strip `x`      |
| **Denum**             | how many entries of each kind, with nothing resolved | `Denum x`        |
| **Natural reading**   | how many entries                                     | `x.#`            |
| **Diaphoric reading** | each axis, with its two ends cancelled               | `(Denum x).####` |

`r` is the **rank**. The first bit of an entry says which end, and the others
say which axis.

**Four constructions.** Each is defined on Xorridors, and each layer below
follows it.

| Construction  | On the Xorridors                              | The Denum            | Natural    | Diaphoric               |
| ------------- | --------------------------------------------- | -------------------- | ---------- | ----------------------- |
| **join**      | one after the other                           | counts add           | adds       | adds                    |
| **meet**      | every entry meets every entry                 | by the sign rule     | multiplies | multiplies              |
| **uprank**    | ID for the bits that each entry lacks         | counts move          | stays      | gains 0 on the new axes |
| **conjugate** | the other end, for each entry on a later axis | counts change places | stays      | later axes change sign  |

**One rule is chosen.** The sign rule of a meeting is what HICI leaves (11c):
Cayley-Dickson, up to orientation.

That is the whole design. Section 4 runs it.

## 2. What #711 does, and where it strains

#711 keeps every definition that the tutorial builds by hand, and sets HC's
`Denum` beside each one. The page then says each thing twice.

| Idea                  | Built on the page   | Added beside it by #711 |
| --------------------- | ------------------- | ----------------------- |
| a strip               | `[0b0, 0b0, 0b1]`   | `0b001`, through `row`  |
| the Denum, rank 1     | `sides`             | `counts (Denum …)`      |
| the Denum, rank 2     | `denum`             | `counts (Denum …)`      |
| the Natural reading   | `.#`                | `.##`                   |
| the Diaphoric reading | `value`, `point`    | `.####`                 |
| the product           | `multiply`, `times` | `*`                     |
| the conjugate         | `conjugate`         | `.conjugate ()`         |
| a higher rank         | not said            | `.uprank`               |

- **It is four interruptions.** They are in step 5, twice at rank 2, and in "The
  ranks together". The tutorial grows from 1528 lines to 1611, and from 101
  claims to 111.
- **Three of the new claims check HC, and say nothing new about numbers.** They
  count that `hc/denum.hc` agrees with the page on 225 pairs. That is the work
  of `hc/hotel.hc`.
- **`hc/hotel.hc` now imports in step 5.** On `master` its opening says "Every
  name is short for native operators. The Denum is imported at the end." #711
  changes that sentence to fit.
- **Two claims leave out the case they fail on.** `.##` answers 1 for the empty
  strip, so the claims that compare it are asked of the strips that are not
  empty. The empty strip is zero, at every rank.

What #711 gets right, and this keeps: the names of 11e throughout, the names of
the four requirements in step 7, and the 13 claims in `hc/hotel.hc`.

## 3. Four things the page already has

Each removes something that #711 adds. The boxes run after the tutorial.

**A row of grain 1 is a strip already.** `sides`, `value`, `.#`, `+` and
`multiply` answer on `0b001` as they do on `[0b0, 0b0, 0b1]`. So rank 1 needs no
`row`.

```hc
; [sides 0b001, 0b001 .#, value 0b001, sides (0b001 + 0b011), sides (multiply [0b001, 0b011])]
# [[2, 1], 3, 1, [3, 3], [4, 5]]
; [sides 0b, 0b.#, value 0b]
# [[0, 0], 0, 0]
```

**`&` lists what a Denum holds.** Its loads are its children. So `counts` is not
needed.

**`=` compares bits at any grain.** So a walk is shown to be its row with `=`,
and the tutorial needs no cast.

**The Natural reading is `.#` of the strip.** 11d rules that it is the number of
entries, and its own box counts them with `.#`. That is exact for the empty
strip, and it is there at every rank, 0 and 5 included. `.##` is a Size. It is
floored at one, and on the row itself it counts bits.

```hc
KD <- './hc/denum.hc';
.Denum (KD.Denum);
.z (Denum 0c0001111);
; [(Denum 0b001) & {_}, ((walk & {as-xorridor _}) | 0b) = 0c0001111, z & {_}]
# [[2, 1], <>, [3, 4, 0, 0]]
; [0c0001111 .#, 0c0001111 .##, z.#, z.##]
# [7, 14, 4, 7]
; [0b.#, (Denum 0b) & {_}, (Denum 0b).#, (Denum 0b).##]
# [0, [0, 0], 2, 1]
```

|                   | `.#`           | `.##`    |
| ----------------- | -------------- | -------- |
| `0c0001111`       | 7, its entries | 14, bits |
| `Denum 0c0001111` | 4, its loads   | 7        |
| `0b`              | 0              | 1        |
| `Denum 0b`        | 2, its loads   | 1        |

So in the table of 11g, the Natural reading is `x.#`, and not `d.##`. Then no
claim has to leave the empty strip out.

## 4. The proposal

**`doc/hotel-tutorial.md`.**

1. **Keep from #711** the names of 11e, and the sentence that names Identity,
   Conjugation, Independence and Heredity in step 7.
2. **Say that two ranks add, by hand.** It is one line, in the page's own terms.
   An integer is read at rank 2 by giving each bit the Identity for the axis bit
   it lacks.
3. **Show HC's Denum once,** after "The ranks together", in one box. It reads a
   row, and gives the numbers the page has earned.
4. **Take out** the other three places, the claims over 225 pairs, `row`,
   `counts`, the cast, and three of the four new rows of the syntax table.

Here are items 2 and 3. `z` is the Denum of section 3.

```hc
.lifted {_ & {[0b0, _]}};
; [(lifted [0b0, 0b0, 0b1]) & {as-xorridor _}, point ((lifted [0b0, 0b0, 0b1]) + walk), point (times [cayley, lifted [0b0, 0b0, 0b1], walk])]
# [[0b00, 0b00, 0b10], [4, 4], [3, 4]]
; [z.####, (z * (z.conjugate ())) & {_}, (z * (z.conjugate ())).####]
# [[3, 4], [25, 12, 0, 12], [25, 0]]
; [((Denum 0b001) + z) & {_}, ((Denum 0b001) + z).####, ((Denum 0b001) * z).####]
# [[5, 4, 1, 0], [4, 4], [3, 4]]
```

The first claim is the integer 1, written `0b001`, read at rank 2: its sum with
`3 + 4i` is `4 + 4i`, and its product is `3 + 4i`. The last two are HC's Denum,
with the same answers.

**`hc/hotel.hc`.**

1. **Keep the 13 claims,** in one section at the end, where `master` imports the
   Denum. The opening sentence then stays as it is on `master`.
2. **State the empty strip, and leave nothing out.** One claim says that
   `(Denum 0b).##` is 1 where `0b.#` is 0. The Natural reading is counted with
   `.#`, on all 15 strips and all 21 walks.

## 5. What is left for a ruling

- **Whether `.##` of a ranked Denum keeps its floor.** A Denum made by `*` has
  no strip to count, so its Natural reading has to come from its loads, and
  `.##` is the one observer that totals them. Without the floor it would be the
  Natural reading of 11d exactly. With it, zero reads 1. Lean: leave Size as the
  002.11 contract has it, and read the Natural reading from the strip in the two
  files. Then the one place that still shows the floor is the claim that states
  it.
- **Ranks 0 and 5 have no row.** With the list of entries as the strip, the
  tutorial has nothing to work around. A row is a shorter way to write a strip
  of rank 1 to 4, and no more.

**11g is right that `uprank` is no cast.** A cast answers the value of a type
that equals the one given (a34). `=` compares the children of two Denums, so no
Denum of rank 2 equals one of rank 1.

```hc
; [(Denum 0b001) = (Denum 0c002), ((Denum 0b001).uprank 2) = (Denum 0c002)]
# [(), <>]
; [(Denum (0b0111 (0c.<>))) & {_}, ((Denum 0b0111).uprank 2) & {_}, ((Denum 0b0111) (0c.<>)) & {_}]
# [[0, 1, 0, 1], [1, 0, 3, 0], [1, 3, 1]]
```

The last answer is a caution for the row of 11g's table that reads `r (0c.<>)`.
There `r` is a row of bits. A Denum applied to a type is Apply, and it appends a
load.

## 6. What was run

- **The boxes above,** after the definitions of `doc/hotel-tutorial.md` at
  `219eb2f2` (`master`): all 10 claims answer as shown. After the tutorial of
  #711, at `ed9e0350`, they answer the same, once the two lines that import `KD`
  and name `Denum` are left out, because that tutorial has them already.
- **#711 as it is:** the tutorial passes its 111 claims, and `hc/hotel.hc`
  passes 213 with the one unimplemented claim it had.
- **Not built:** the two files as section 4 proposes them. The line and claim
  counts of the proposal are not measured.
