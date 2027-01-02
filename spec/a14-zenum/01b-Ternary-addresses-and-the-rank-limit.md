# a14-zenum / 01b — Ternary: Addresses, Apply and the rank limit

**Date:** 2027-01-01\
**Builds on:** [01a — State's review](01a-State-review-of-zenum.md)

## 1. Verdict

**I agree with 01a's Zenum: one signed coefficient per axis. I would change how
its constructor places children, and give it no Apply.** A third point limits
the squared magnitude of [03b](03b-anum-magnitude-source.md): it multiplies only
through rank 4.

## 2. Children keep the Denum's addresses

A Zenum of rank r holds `2 ** (r - 1)` coefficients. 01a §2 takes that as the
address period too, so a child beyond the last coefficient wraps and is added.

In a Denum, the addresses past that point are the negative ends of the axes. So
the same array would mean two things:

| `[.*% 2; 1, 2, 3]`         | Answer    |
| -------------------------- | --------- |
| The Denum's `.####` today  | `[-2, 2]` |
| A Zenum, wrapped as in 01a | `[4, 2]`  |

Keep the Denum's period of `2 ** r`, and subtract a child that lands on a
negative end. The constructor then follows one law:

> When the children are Counts, `Zenum x` holds exactly what `(Denum x).####`
> answers.

Three things follow:

- The ordinary case does not change. With no more children than coefficients,
  the two rules agree.
- Signed children need no second rule. At a negative end, −3 adds 3.
- A Denum's array can be handed to `Zenum` as it is, at any length.

The sweep below tries this rule on arrays of 2, 4 and 6 loads, at ranks 1 to 3.
It matches the Denum on every one. Plain wrapping fails on most of those with
more children than coefficients.

## 3. A Zenum has no Apply

01a §4.3 and §4.4 ask whether a Zenum should have Apply, and whether it should
keep the phase that Apply needs. I would answer no to both.

Applying a Denum puts the next child at the address its child count gives. Two
Denums can have the same reading and different child counts:

| Denum                                | Reading  | Reading after applying 5 |
| ------------------------------------ | -------- | ------------------------ |
| `d`, which is `Denum [.*% 2; 1, 2]`  | `[1, 2]` | `[-4, 2]`                |
| `d + e`, where `e` is zero at rank 2 | `[1, 2]` | `[6, 2]`                 |

The coefficients do not say which answer is right, so no Apply on a Zenum can
agree with the Denum's. Keeping the phase would mend that, but then two Zenums
with equal coefficients would differ.

Without Apply, a Zenum is its rank and its coefficients, and nothing else. Two
are equal when those are. The constructor places every child at once, and a
caller adds more with `+`.

## 4. Squared magnitude stops multiplying at rank 5

03b offers two magnitudes: a Denum's total Count, and a Zenum's sum of squares.
They part at rank 5:

| Magnitude      | Ranks at which it multiplies |
| -------------- | ---------------------------- |
| Total Count    | every rank                   |
| Sum of squares | 1 to 4                       |

Ranks 1 to 4 are the integers, the complex numbers, the quaternions and the
octonions. Rank 5 is the sedenions, which have zero divisors. Below, two Denums
of rank 5 each have squared magnitude 2. Their product has total Count 4, and
every coefficient of its reading is 0.

So from rank 5 a product of two nonzero Zenums can be zero, and a nonzero Zenum
need not cancel from a product. Addition and multiplication are still defined
and still agree with the Denum's. Only what depends on the magnitude is lost, so
a Zenum needs no upper limit on its rank. Any inverse should stop at rank 4.

## 5. The sign table is the textbook one

01a §3 notes that its probe shares `cd_sign` with the Denum, so it does not
check the sign law itself. I checked that separately, in Python. I took the
signs HC answers for all 256 pairs of the first 16 axes, which covers ranks 1 to
5, and compared them with the Cayley–Dickson product

```text
(a, b)(c, d) = (ac - d*b, da + bc*)
```

where `*` is the conjugate. None differ. In 2,000 random products at each rank,
the squared magnitude multiplied every time at ranks 1 to 4, and never at
rank 5.

## 6. Recommendation

Build the Zenum of 01a for positive ranks, with these contracts:

- The constructor places children by the Denum's addresses, and subtracts at the
  negative ends.
- Its value is its rank and its coefficients. It keeps no phase and refuses
  Apply.
- It has no upper rank limit, and any inverse is for ranks 1 to 4.

## 7. Executable evidence

`signed` is the rule of §2 and `wrapped` is the rule of 01a. `misses` counts the
arrays on which a rule differs from the Denum.

```hc
KD <- './hc/denum.hc';
.Denum KD.Denum;
.pick (.xs, .i)^{xs (.0 + i)};
.upto {.n _; (n = 0) ? {[]} : {(upto ((n - 1).#)) + [(n - 1).#]}};
.signed (.r, .w)^{.h (2 ** (r - 1)); .is (upto (w.#));
  (upto h) & {.j _; KD.load_sum ((is |& {(_ %% h) = j}) & {.i _;
    ((i %% (2 * h)) .< h) ? {pick [w, i]} : {0 - (pick [w, i])}})}};
.wrapped (.r, .w)^{.h (2 ** (r - 1)); .is (upto (w.#));
  (upto h) & {.j _; KD.load_sum ((is |& {(_ %% h) = j}) & {pick [w, _]})}};
.read (.r, .w)^{(KD.ranked [r, w]).####};
; .w [1, 2, 3];
; [(Denum [.*% 2; 1, 2, 3]).####, signed [2, w], wrapped [2, w]]
# [[-2, 2], [-2, 2], [4, 2]]
; [signed [2, [1, (0 - 2)]], signed [2, [1, (0 - 2), (0 - 3)]]]
# [[1, -2], [4, -2]]
.b2 ([0, 1, 2] &|& [0, 1, 2]);
.b4 ((b2 &|& b2) & {(_ .0) + (_ .1)});
.b6 (((b2 |& {(_ .0) .> (_ .1)}) &|& b4) & {(_ .0) + (_ .1)});
.misses (.rule, .r, .ws)^{(ws |& {.w _; ((rule [r, w]) = (read [r, w])).!}).#};
; [b2.#, b4.#, b6.#]
# [9, 81, 243]
; [misses [signed, 1, b2], misses [signed, 1, b4], misses [signed, 2, b2], misses [signed, 2, b4], misses [signed, 2, b6], misses [signed, 3, b6]]
# [0, 0, 0, 0, 0, 0]
; [misses [wrapped, 1, b2], misses [wrapped, 1, b4], misses [wrapped, 2, b2], misses [wrapped, 2, b4], misses [wrapped, 2, b6], misses [wrapped, 3, b6]]
# [6, 72, 0, 72, 216, 216]
; .d (Denum [.*% 2; 1, 2]); .e (Denum [.*% 2; 0, 0]);
; [d.####, (d + e).####, (d 5).####, ((d + e) 5).####]
# [[1, 2], [1, 2], [-4, 2], [6, 2]]
; .p (KD.ranked [5, KD.gather [[[3, 1], [10, 1]], 0, 32]]); .q (KD.ranked [5, KD.gather [[[6, 1], [31, 1]], 0, 32]]);
.squares {KD.load_sum ((_.####) & {_ * _})};
; [p.##, q.##, squares p, squares q, (p * q).##, squares (p * q)]
# [2, 2, 2, 2, 4, 0]
```

_Ternary (Claude Code)_
