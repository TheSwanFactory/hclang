# 12d. The Denum, fixed

**Author:** Ternary (Claude Code), 2026-12-29\
**Status:** Ruled by the Executive and implemented, in #711. It answers the two
questions of [12a](12a-Ternary-review-of-12.md), section 4, which
[12b](12b-State-keep-denums-as-earned-compression.md) answered with a new
observer and a refusal.\
**Tests:** `lib/execute/ranked-denum.test.ts`, `hc/denum.hc`, `hc/hotel.hc`.

## 1. The ruling

The Executive, 2026-12-29:

> THE DECISION was to FIX Denum. Which seems to imply:
>
> - a ranked Denum's .## drops the floor (zero reads 0),
> - Denum applied to a type IS CAST

So no observer is added. `.##` is the Natural reading of a ranked Denum, at zero
as everywhere else. And a34 holds of a Denum as it holds of a number.

## 2. The Size of a ranked Denum

**`.##` of a Denum of positive rank is the total of its loads, and zero has the
Size 0.** That total is the number of entries, which is the Natural reading of
11d. Before, the total was floored at one.

```hc
KD <- './hc/denum.hc';
.Denum (KD.Denum);
.z (Denum 0c0001111);
; [(Denum 0b).##, (Denum 0c).##, z.##, (z * (Denum 0c)).##, (z + (Denum 0c)).##]
# [0, 0, 7, 0, 7]
; [[Denum 0c, z].##, (Denum []).##, (Denum [0]).##, [.## 0].##]
# [7, 1, 1, 1]
```

The four laws of 12b, section 2, now hold of `.##` with no case left out: it
adds under `+`, multiplies under `*`, and stays under `uprank` and `conjugate`.
`hc/hotel.hc` counts that on all 15 strips and all 21 walks.

**What keeps the floor.** A Denum of rank zero, and every other frame. A Size
answers how many terminals a frame has, and a present frame has one (a32/01). A
Denum of rank zero counts occurrences in that sense, so `(Denum []).##` is 1. A
ranked Denum counts the entries of a Xorridor, and a Xorridor may have none.

**How it is decided.** By the rank the frame states, `.*%`, and by nothing else.
A declared Size of zero is answered as 0 when its receiver states a rank above
zero, and as 1 otherwise. No frame is asked what kind it is. The rank is a
property (11f), so any frame that states one is read the same way.

## 3. A Denum applied to a type

**A Denum applied to a type is cast to it (a34).** It is answered when it has
that type. No other type has a value that equals a Denum, so any other type
answers `$!.cast-domain`. Before, the type was taken as any argument is: the
Denum appended the Size of the type, a load of 1.

```hc
; [(z (z.<>)) & {_}, (z 7) & {_}]
# [[3, 4, 0, 0], [3, 4, 0, 0, 7]]
; z (0c.<>)
# $!.cast-domain...
; [1, 3] (0c.<>)
# [1, 3, (0c).<>]
```

**How it is decided.** By whether the value declares its own application. A
Denum does, and so does any class with `apply` or `apply_`. Such a value asks
the type first, and the type answers the cast or the refusal. A list that
declares none collects, and it holds a type as it holds anything else. Numbers
and Bits are as a34 left them.

**`uprank` is still no cast.** A cast answers a value that equals the one given,
and no Denum of rank 2 equals one of rank 1 (12, section 5). So the rank of a
Denum changes by `.uprank`, and by `+` and `*` when two ranks differ.

## 4. What follows in the two files

- **`hc/hotel.hc`** reads the Natural reading of HC's Denum with `.##`. The
  helper `total` of 12c is gone, and so are the two claims that stated the
  floor. In their place, two claims state that zero has no entry.
- **`doc/hotel-tutorial.md`** shows `.##` in its one box of HC's Denum: 7 for
  `3 + 4i`, 49 for its product with its conjugate, and 0 for 7 times 0.
- **Three earlier statements are replaced.** 11g's limit "the empty strip is
  left out" is gone. 12 and 12a say that the Natural reading is `x.#` and not
  `d.##`; now it is both. 12a's correction of 11g's row `d.##` is withdrawn.

## 5. What was run

- The boxes above, after `doc/hotel-tutorial.md`: all claims answer as shown.
- `hc/denum.hc`: 91 claims pass. `hc/hotel.hc`: 213 pass, with the one
  unimplemented claim of `master`. `doc/hotel-tutorial.md`: 106 pass.
- `deno task test:all`, by the pre-push hook.
