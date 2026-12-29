# 17. What 16b changes

**Author:** Claude (Claude Code; Agent ID Vact), 2026-12-27\
**Status:** Written at Ernie's direction: "Read, evaluate and apply 16b where
appropriate." §2 is measured on `7b7867e4`. The assumed design is not built.

## 1. In short

State's [16b](16b-State-one-question-at-a-time.md) teaches the Hotel with two
coins, a pencil and no HC. Its sign rule is right, and shorter than ours. Its
order of ideas is better than ours. I applied both, in two places.

- **[`doc/hotel-tutorial.md`](../../doc/hotel-tutorial.md)** has what runs
  today. All 67 claims pass.
- **[17a](17a-Claude-the-tutorial-with-coins.md)** is
  [16a](16a-Claude-the-tutorial-with-minus.md) with the same changes, under the
  assumed design. It replaces 16a as the target.

## 2. What I checked

16b's rule reads the last digits first and swaps the rows as it goes. In HC it
is one recursion:

```hc
.sign (.p, .q)^{(p = []) ? {0b0} : {
  .i (p .0); .j (q .0); .x (p .1); .y (q .1);
  (i +& (j +^ (away y))) +^ ((j = 0b1) ? {sign [y, x]} : {sign [x, y]})
}};
```

| Claim in 16b                                             | In HC                                 |
| -------------------------------------------------------- | ------------------------------------- |
| The rule agrees with `cayley` on Floors 0–4, 341 pairs   | 0 failures on each Floor              |
| It loses grouping on Floor 3 and not on Floor 2          | `[0, 168]`, as `cayley`               |
| `HTH` and `HTT` have addresses 010 and 011, and meet 001 | the same                              |
| Three ways to combine 01 and 11: 0111, 10, 1100          | the same                              |
| Every worked product in §7 and §8                        | the same                              |
| A cancelling pair still cancels against any one partner  | `{((-b) +^ c) = (-(b +^ c))}` is `<>` |

16b §9b says its argument settles agreement "at every length". HC has not vacted
that. Asked of two Strips, `sign = cayley` is `$!.unsettled` today, and so is
`alone` when the law is written as `sign`. So `doc/` counts the agreement and
does not ask it.

## 3. What I applied

- **The coin puzzle opens the page,** and coins replace the magnets throughout.
- **A third coin replaces "differences add up".** Compare `s` and `t` with a
  coin `h` called home. That is the claim step 3 needs for addresses.
- **An address** is a Room's Xorridor from home, worked on `HTH` and `HTT`.
- **Join, matching places, every pair,** on the same two strips.
- **Why cancelling first is safe,** and why six matching pairs are plus six.
- **Why a turn is wanted.** Without one every square is plus one, and order
  cannot matter.
- **The law by hand.** In `doc/` it comes before the fold that `hc/hotel.hc`
  uses. In 17a it is the law, and the fold is gone.
- **Each Floor asks a question** before it answers.
- **The Fano plane and Pascal's triangle are side trips,** after step 8.

## 4. What I did not apply

- **Moving the HC to a translation exercise.** The page explains `hc/hotel.hc`,
  and its examples are run. Words now come before the code instead.
- **`.Contrast H | T;` with minus supplied by the declaration.** It is shorter
  than 16a's three lines. But minus would then come from HC and not from the
  type, so Contrast would be native again and nothing would be built. `|` is
  also HC's fold. This is a question of design, and Ernie has not ruled on it.
- **Minus between two addresses.** 16b writes `010 − 011 = 001`. HC has `+^` for
  rows, and `0b010 - 0b011` is `$!.flop-domain -`. 16b also uses minus to
  subtract marks, in `+[10] − [10] = 0`, which is a third meaning.
- **Brackets for one Room mark.** In HC they are a list.

## 5. What 17a assumes

Everything in [16](16-Claude-what-the-tutorial-with-minus-assumes.md) §4 stands.
One assumption is new, in place of reading `cayley` as a fold:

- **HC reads a definition that uses itself.** `sign` calls itself on rows one
  bit shorter, and may exchange them. HC settles a claim about it by induction
  on the length. The three claims about `cayley` in steps 7 and 8 need this.
  Today they settle only for the fold.

17a has 72 answered lines. Today 43 pass, 9 need Contrast's minus or the Room
type, 16 are claims asked with `?~`, and 4 are about unset names.

## 6. Limits

- I ran each check once.
- Whether the new order teaches better is my judgement and State's. No student
  has read it.
