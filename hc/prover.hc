#!/usr/bin/env hc
```
# A prover written in HC

`mini` asks a claim of every value that the types of its names list. It runs
each case, so it names no operation and has no rule that could be wrong. It is
the first part of a prover in HC (spec a36/06a, 06b).

It answers as `?~` does: `<>` when the claim is always so, `()` when it never
is, and otherwise one case of each. This file asks each claim both ways.

## Every way

`Ways` holds every way that the values of some types may be taken together. A
list of types is folded into it, one type at a time.
```
.Ways {[.all _; .apply {.vs (_ & {_}); Ways ((all &|& vs) & (.w, .v)^{w + [v]})}]};
.ways {(_ | (Ways [[]])) .all};
.Contrast <<>, []>;
.Loose <1, 2, 3>;
; ways [Contrast, Loose]
# [[<>, 1], [<>, 2], [<>, 3], [[], 1], [[], 2], [[], 3]]
; [(ways [Contrast, Contrast, Contrast]).#, ways []]
# [8, [[]]]
```
## The prover

`mini` is given the claim, its names, and their types. `^` gives the claim its
names, as `?~` does. A claim of one name is called on the value, and not on a
list of one. The value is chosen before the call: a call that answers nil inside
`?` would go on to `:`.
```
.mini (.claim, .sig, .ts)^{.f (sig ^ claim);
  .ask {f (((ts.#) = 1) ? {_ .0} : {_})};
  .all (ways ts); .yes (all |& {ask _}); .no (all |& {(ask _).!});
  ((no.#) = 0) ? {<>} : {((yes.#) .> 0) ? {[yes .0, no .0]} : {()}}};
; mini [{s = s.!.!}, (.s Contrast), [Contrast]]
# <>
; mini [{s = s.!}, (.s Contrast), [Contrast]]
# ()
; mini [{s = t}, (.s Contrast, .t Contrast), [Contrast, Contrast]]
# [[<>, <>], [<>, []]]
```
## Beside `?~`: one name

These are the claims of `hc/hotel.hc` about a Contrast, each asked both ways.
```
; [mini [{s = s.!}, (.s Contrast), [Contrast]], {s = s.!} ?~ (.s Contrast)]
# [(), ()]
; [mini [{s = s.!.!}, (.s Contrast), [Contrast]], {s = s.!.!} ?~ (.s Contrast)]
# [<>, <>]
; [mini [{(s +^ s) = 0b0}, (.s Contrast), [Contrast]], {(s +^ s) = 0b0} ?~ (.s Contrast)]
# [<>, <>]
; [mini [{(s +^ s.!) = 0b1}, (.s Contrast), [Contrast]], {(s +^ s.!) = 0b1} ?~ (.s Contrast)]
# [<>, <>]
```
## Beside `?~`: two names and three
```
.two [Contrast, Contrast];
.three [Contrast, Contrast, Contrast];
; [mini [{(s +^ t) = (t +^ s)}, (.s Contrast, .t Contrast), two], {(s +^ t) = (t +^ s)} ?~ (.s Contrast, .t Contrast)]
# [<>, <>]
; [mini [{(s.! +^ t.!) = (s +^ t)}, (.s Contrast, .t Contrast), two], {(s.! +^ t.!) = (s +^ t)} ?~ (.s Contrast, .t Contrast)]
# [<>, <>]
; [mini [{((s +^ t) +^ (t +^ u)) = (s +^ u)}, (.s Contrast, .t Contrast, .u Contrast), three], {((s +^ t) +^ (t +^ u)) = (s +^ u)} ?~ (.s Contrast, .t Contrast, .u Contrast)]
# [<>, <>]
; [mini [{((r +^ s) +^ (r +^ t)) = (s +^ t)}, (.r Contrast, .s Contrast, .t Contrast), three], {((r +^ s) +^ (r +^ t)) = (s +^ t)} ?~ (.r Contrast, .s Contrast, .t Contrast)]
# [<>, <>]
```
## Beside `?~`: sometimes

Where a claim is so for some values and not for others, each shows one case of
each. They are the same two.
```
; mini [{s = t}, (.s Contrast, .t Contrast), two]
# [[<>, <>], [<>, []]]
; {s = t} ?~ (.s Contrast, .t Contrast)
# $!.sometimes { s = t } <> (.s <>, .t <>) () (.s <>, .t [])
.loosely (.s, .t)^{(s = t) ? 0b0 : 0b1};
.triangle {((loosely [k, l]) +^ (loosely [l, m])) = (loosely [k, m])};
; mini [triangle, (.k Loose, .l Loose, .m Loose), [Loose, Loose, Loose]]
# [[1, 1, 1], [1, 2, 3]]
; {((loosely [k, l]) +^ (loosely [l, m])) = (loosely [k, m])} ?~ (.k Loose, .l Loose, .m Loose)
# $!.sometimes...
```
## Where `mini` settles more

`?~` has no rule for the arithmetic of two numbers, so these are unsettled
there (spec a36/05a). `mini` adds.
```
; [mini [{(k + l) = (l + k)}, (.k Loose, .l Loose), [Loose, Loose]], mini [{((k + l) + m) = (k + (l + m))}, (.k Loose, .l Loose, .m Loose), [Loose, Loose, Loose]]]
# [<>, <>]
; {(k + l) = (l + k)} ?~ (.k Loose, .l Loose)
# $!.unsettled...
```
## When its answer is the whole truth

Only when every type lists all its values. `listed` asks that of one type: it
lists something, and admits each thing that it lists (spec a36/06c). `sure`
asks it of all the types of a claim.
```
.listed .T^{.vs (T & {_}); ((vs.#) .> 0) ? {((vs |& {(_ ~ T).!}) .#) = 0}};
.sure {((_ |& {(listed _).!}) .#) = 0};
; [Contrast, Loose, <0b0, 0b1>] & {listed _}
# [<>, <>, <>]
; [<.?+ {_ = 0b0}; 0b0, 0b1>, <Contrast, 5>, <0b0.<>>, <[Contrast]>] & {listed _}
# [(), (), (), ()]
; [sure [Contrast, Loose], sure [Contrast, <[Contrast]>]]
# [<>, ()]
```
Every claim above is of types for which `sure` is so. Two kinds of type are not
caught yet, and `mini` is wrong of them: a type with a law and no values, of
which no case is run, so that nothing says no; and a type with a test that
admits itself, which `listed` takes for a value.

## What it does not do yet

`mini` cannot be asked of a row or a list of any length. An error in one case
is the answer.
```
; mini [{(1 / (k - l)) = 0}, (.k Loose, .l Loose), [Loose, Loose]]
# $!.division-by-zero...
