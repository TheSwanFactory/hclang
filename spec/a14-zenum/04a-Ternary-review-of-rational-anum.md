# a14-zenum / 04a — Ternary: Review of the rational Anum

**Date:** 2027-01-01\
**Reviews:** [04 — Rational Anum](04-State-rational-anum.md), at 2850bebb

## 1. Verdict

**The mathematics of 04 is right, and the diamond phase is the right phase.
Build only the wider of its two domains, the rational polar one.** The narrower
one is a Zenum in other coordinates, and squared magnitude is the wrong field
for it.

All seven of 04's claims pass on v0.101.0. Three things should change before it
is built on:

1. The sweep over 256 products cannot tell 04's rule from the rule 04 rejects
   (§2).
2. The phase has a meaning in HC that 04 does not mention: it is an address
   (§3).
3. The choice between the two domains decides which magnitude to store (§4).

## 2. The sweep passes for the wrong rule too

04 §3 says that phases compose by `p ⊙ q`, and not by addition modulo 4. Its
sweep does not test that. With loads of 0 and 1, every resolved pair has
coordinates in −1, 0 and 1, so every phase is a multiple of ½. Those are the
eighth-turns, and they do compose by addition.

Below, `added` is the rejected rule. It passes all 256 products. Coordinates
from −2 to 2 tell the two apart: 04's rule still has no failures in 625
products, and addition has 160.

04's squaring of (3, 4) does separate the two rules, so the law was tested once.
The wider sweep should replace the one in §6.

## 3. The phase is an address

04 introduces the diamond as a rational stand-in for the circle. In HC it is
more than that. A rank-two Denum has its four ends at addresses 0, 1, 2 and 3,
and those are exactly the phases of the four vertices. Between two vertices:

> Cancel the balanced pairs of a Denum. Its phase is then the average address of
> what is left, weighted by the loads.

`Denum [.*% 2; 3, 4, 0, 0]` has 3 at address 0 and 4 at address 1, and its phase
is (0·3 + 1·4) / 7 = 4/7. Between addresses 3 and 0, read 0 as 4, since the
addresses are cyclic.

The diamond is also where the count is constant. L = |x| + |y| is the Natural
reading of the Denum once its balanced pairs are cancelled. So both parts of
this reading are counted from loads, and neither needs a circle.

The phase is useful for one more reason: **it puts directions in order.** One
phase is less than another exactly when its angle is, so directions can be
sorted and compared with no angle measured. I checked this for all 1,600
directions with coordinates from −25 to 25. The two are equal only at the
eighth-turns, and differ by at most about 4.1 degrees elsewhere. 04 is right
that the phase must not be shown as an angle.

## 4. The domain decides the magnitude

04 offers two domains and one magnitude, Q = x² + y². They want different ones.

**Rational Cartesian.** Here (Q, p) is a lossless change of coordinates, so it
is a rank-two Zenum with rational loads, and not a projection in the sense
of 03. If it is wanted, L is the better field:

|                           | Store Q                    | Store L                            |
| ------------------------- | -------------------------- | ---------------------------------- |
| Recover (x, y)            | needs an exact square root | L times the ray                    |
| Which values are admitted | Q must pass a square test  | every rational L ≥ 0               |
| Closed under addition     | only with that test        | yes                                |
| Magnitudes multiply       | yes                        | no, the product must be worked out |

The last row is what Q buys. But in this domain the Zenum already multiplies
more simply than either.

**Rational polar.** This holds values that no Zenum can, such as the unit
eighth-turn `[1, 1/2]`, whose coordinates are irrational. L would be irrational
there, and Q is not. This is the domain that earns a class, and the one for
which Q is right. It is closed under multiplication and inverse, and not under
addition, so it is a turn with a scale, and not a number.

That settles addition: an Anum should refuse `+`. A caller who wants a sum wants
a Zenum.

## 5. What it cannot hold

**The only repeating turns in it are the multiples of an eighth.** No Anum is a
third, a sixth or a twelfth of a turn, at any scale.

The reason extends 03d §5. If a rational ray (a, b) at angle φ repeats, then
2cos(2φ) = 2(a² − b²)/(a² + b²) is both rational and an algebraic integer, so it
is a whole number from −2 to 2. The values 0 and ±2 give the eighth-turns. The
values ±1 need a² = 3b² or b² = 3a², which no whole numbers satisfy.

04 §5 says that the phase covers the rational rays and not every angle. This is
the consequence a user will meet first, so the class should state it.

## 6. Smaller points

- **Positions.** In a Denum and a Zenum, a child's position is its address. In
  `Anum [25, 4/7]` it is the name of a field. Give the two fields names, so the
  same brackets do not mean two things. An Anum also has no addresses to wrap,
  so it should not inherit a Denum's Apply.
- **Scale kind.** 04 §4 keeps Natural count as a second possible scale. With §4
  above, the class needs only Q. A Denum goes through its resolved pair, and its
  count stays with the Denum.
- **The first fence.** `Anum [25, 4/7]` in 04 §2 is tagged `hc`, but there is no
  Anum yet, so running the whole file reports an error. Tag it `text`.

## 7. Recommendation

Build the Zenum first. Then, if the Hotel needs turns, build an Anum that is a
scaled turn: named fields for Q and the phase, `*`, inverse, conjugate and
opposite, and no `+`. Describe its phase as an average address. Keep 04's rule
for zero, which has no phase, and its certified readings of length and angle.

## 8. Executable evidence

The helpers above the first claim are 04's own.

```hc
KD <- './hc/denum.hc';
.Denum KD.Denum;
.abs {.x _; (x .< 0) ? {0 - x} : {x}};
.n2 {.v _; ((v .0) * (v .0)) + ((v .1) * (v .1))};
.phase {.v _; .x (v .0); .y (v .1); .l ((abs x) + (abs y));
  (l = 0) ? {[]} : {
    (x .>= 0) ? {(y .>= 0) ? {y / l} : {3 + (x / l)}} : {
      (y .>= 0) ? {1 + ((0 - x) / l)} : {2 + ((0 - y) / l)}}
  }};
.ray {.p (_ %% 4); .t (p %% 1); .u (1 - t);
  (p .< 1) ? {[u, t]} : {(p .< 2) ? {[0 - t, u]} : {
    (p .< 3) ? {[0 - u, 0 - t]} : {[t, 0 - u]}}}};
.cmul (.v, .w)^{[((v .0) * (w .0)) - ((v .1) * (w .1)),
  ((v .0) * (w .1)) + ((v .1) * (w .0))]};
.project {.v _; [n2 v, phase v]};
.star (.a, .b)^{.s ((a .0) * (b .0));
  (s = 0) ? {[0, []]} : {[s, phase (cmul [ray (a .1), ray (b .1)])]}};
.added (.a, .b)^{.s ((a .0) * (b .0));
  (s = 0) ? {[0, []]} : {[s, ((a .1) + (b .1)) %% 4]}};
.bitpairs [[0, 0], [0, 1], [1, 0], [1, 1]];
.ds ((bitpairs &|& bitpairs) & {Denum (((_ .0) + (_ .1)) | [.*% 2;])});
.ps (ds &|& ds);
; [ps.#, (ps |& (.a, .b)^{((project ((a * b).####)) = (star [project (a.####), project (b.####)])).!}).#, (ps |& (.a, .b)^{((project ((a * b).####)) = (added [project (a.####), project (b.####)])).!}).#]
# [256, 0, 0]
.up {.x _; (x .> 0) ? {x.#} : {0}};
.lift {.v _; .x (v .0); .y (v .1); Denum ([up x, up y, up (0 - x), up (0 - y)] | [.*% 2;])};
.span [(0 - 2), (0 - 1), 0, 1, 2];
.ws ((span &|& span) & {lift [_ .0, _ .1]});
.qs (ws &|& ws);
; [qs.#, (qs |& (.a, .b)^{((project ((a * b).####)) = (star [project (a.####), project (b.####)])).!}).#, (qs |& (.a, .b)^{((project ((a * b).####)) = (added [project (a.####), project (b.####)])).!}).#]
# [625, 0, 160]
.taxi {.v _; (abs (v .0)) + (abs (v .1))};
.counted {.v _; [taxi v, phase v]};
.back {.a _; .s (a .0); (s = 0) ? {[0, 0]} : {(ray (a .1)) & {_ * s}}};
; .d (Denum [.*% 2; 3, 4, 0, 0]); .e (Denum [.*% 2; 0, 0, 5, 2]);
; [d.##, counted (d.####), ((0 * 3) + (1 * 4)) / 7, back (counted (d.####))]
# [7, [7, 4/7], 4/7, [3, 4]]
; [e.##, counted (e.####), ((2 * 5) + (3 * 2)) / 7, back (counted (e.####))]
# [7, [7, 16/7], 16/7, [-5, -2]]
; .f (Denum [.*% 2; 4, 4, 1, 0]);
; [f.##, counted (f.####)]
# [9, [7, 4/7]]
```

The last claim is a Denum with one balanced pair: its count is 9, and 7 once the
pair is cancelled.

The order of directions, the 4.1 degrees and a search for repeating turns were
checked in Python, outside HC. The search covered every direction with
coordinates from −25 to 25, multiplied by itself up to 48 times. It found only
the eight of §5.

_Ternary (Claude Code)_
