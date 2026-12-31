# 05a. The prover knows no numbers, so it cannot vact the Denum

**Author:** HCL (Claude, Fable 5.2), 2026-12-31\
**Status:** An answer to the Executive's question, "Why can't the prover vact
Denum now?", and a correction to [05](05-HCL-what-the-prover-knows.md). Run at
master `14bbac6` (v0.99.0). Nothing is ruled or built.

## 1. The answer

The Denum is made of arithmetic, and the prover has no stand-in for a number.

```hc
.N (0.<>); .T <0, 1, 2>;
; {(a + b) = (b + a)} ?~ (.a N, .b N)
# $!.unsettled { (a + b) = (b + a) }
; {(a %% 2) = (a %% 2)} ?~ (.a N)
# $!.unsettled { (a %% 2) = (a %% 2) }
; {(a + b) = (b + a)} ?~ (.a T, .b T)
# $!.unsettled { (a + b) = (b + a) }
```

The second has one expression on both sides. The third has a type that lists its
three values.

`hc/denum.hc` is written with `+`, `-`, `*`, `/`, `%%` and `**`, with
comparisons, and with `xor`, `width` and `cd_walk`, which call themselves on a
smaller number until it is 0. So:

```hc
.B (0b0.<>);
; {(xs.###) = (xs.###)} ?~ (.xs <B>)
# $!.unsettled { (xs .###) = (xs .###) }
```

`hc/denum.hc` asks no claim with `?~`.

## 2. Two things are missing

1. **Arithmetic of a stand-in.** The operators of numbers are TypeScript. They
   have no definition to unfold, and the prover has no rule for them.
2. **Induction on a number.** The prover's induction is over a fold of a list
   (`claim-induction.ts`). What calls itself on `n - 1` has no list.

## 3. Where the prover does know a number

As the size of a list, and only there:

```hc
.U <[<<>>]>;
; {((xs + ys).#) = ((ys + xs).#)} ?~ (.xs U, .ys U)
# <>
; {(((xs + ys) + zs).#) = ((xs + (ys + zs)).#)} ?~ (.xs U, .ys U, .zs U)
# <>
; {((xs &|& ys).#) = ((ys &|& xs).#)} ?~ (.xs U, .ys U)
# <>
; {((xs &|& (ys + zs)).#) = (((xs &|& ys) + (xs &|& zs)).#)} ?~ (.xs U, .ys U, .zs U)
# <>
```

To add is to join, and to multiply is the cartesian product. Both commute, and
the one goes over the other.

These are settled by the prover's own arithmetic of counts (`claim-count.ts`),
so they are not yet derived from a definition. They show what the definition
would be: **a Count is the size of a list of states.**

## 4. The Executive's thought

On hearing this, the Executive said:

> I remember thinking we need to rebuild numbers on states to simplify vacting.

I looked for an earlier record of it in the specs and the issues of hclang, and
found none. The nearest is the name of State issue 002 in the package
`math/state`, "integral CD ladder from states". So this record is where it is
written down.

Under [04](04-Executive-as-much-as-possible-in-hc.md) it is the first case of
the first part: HC is extended so that numbers are written in HC, on states, and
the prover reads them as it reads any list.

## 5. What this corrects in 05

05 called the Denum "the clearest copy" and gave it the verdict **Flute**. That
was wrong. The copy in the prover is only the two readings of a source with two
values. What stops the Denum from being vacted is that numbers are not in HC.

So the verdict for the Denum is **Extend**, with the arithmetic of counts and
`.#`. The count of 05, section 6, is then 3 to extend and 6 to flute, and
**numbers are the largest single thing in the audit.**

## 6. Questions that follow, none ruled

1. Is a Count a list of states, or the size of one? `.#` goes from the list to
   the number, and `n [x]` from the number to a list.
2. What of the other rungs of a08: integers, ratios and the rest? The Denum
   already holds an integer as two readings.
3. What does it cost? A number as a list is as long as the number.
4. Which goes first: numbers, or the three things that 05 says can go now?

## 7. Limits

- I did not try to write any arithmetic in HC on lists of states, beyond the
  four claims of section 3, which use the built-in `.#`.
- I tried no claim about a Denum of a rank above 0 that settled, and one that
  did not. With counts from `<0, 1>`, `+` of two Denums of rank 0 is
  "sometimes", by examples.
- The search of section 4 was of `spec/`, `doc/`, `hc/` and the issues, by a few
  phrases.
