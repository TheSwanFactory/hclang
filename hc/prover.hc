#!/usr/bin/env hc
```
# A prover written in HC

`mini` asks a claim of every value that the types of its names list. It runs
each case, so it names no operation and has no rule that could be wrong. It is
the first part of a prover in HC (spec a36/06a, 06b). `folds` asks a claim of
rows of any length, where the rows are folded (spec a36/07a, 07b). `laws` does
the same where rows are first made from rows, and is not yet final.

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
.Bit0 <0b0, 0b1>;
; ways [Contrast, Loose]
# [[<>, 1], [<>, 2], [<>, 3], [[], 1], [[], 2], [[], 3]]
; [(ways [Contrast, Contrast, Contrast]).#, ways []]
# [8, [[]]]
```
## The prover

`mini` is given the claim, its names, and their types. `^` gives the claim its
names, as `?~` does. A claim of one name is called on the value, and not on a
list of one. The value is chosen before the call: `?` answers `[]` for a call
that answers nil. A claim is not about a case for which it errors, so those are
set aside. If every case errors, the first error is the answer.
```
.mini (.claim, .sig, .ts)^{.f (sig ^ claim);
  .ask {f (((ts.#) = 1) ? {_ .0} : {_})};
  .all (ways ts); .run (all |& {(((ask _) $! {0b}) = 0b).!});
  .yes (run |& {ask _}); .no (run |& {(ask _).!});
  ((run.#) = 0) ? {ask (all .0)} : {((no.#) = 0) ? {<>} : {((yes.#) .> 0) ? {[yes .0, no .0]} : {()}}}};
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
lists something, it admits each thing that it lists, and each is a value and no
test (spec a36/06c). A value given nothing answers itself, and a test does not.
`sure` asks it of all the types of a claim.
```
.listed {.t [_]; .vs ((t .0) & {_});
  ((vs.#) .> 0) ?? {((vs |& {((_ ~ (t .0)) ? {((_ ()) $! {0b}) = _} : {()}).!}) .#) = 0}};
.sure {((_ |& {(listed _).!}) .#) = 0};
; [Contrast, Loose, <0b0, 0b1>] & {listed _}
# [<>, <>, <>]
; [<.?+ {_ = 0b0}; 0b0, 0b1>, <Contrast, 5>, <0b0.<>>, <[Contrast]>] & {listed _}
# [(), (), (), ()]
; [sure [Contrast, Loose], sure [Contrast, <[Contrast]>]]
# [<>, ()]
```
Every claim above is of types for which `sure` is so. A type with a law and no
values lists nothing, and a type with a test in it does not list all that it
admits. Neither is `listed`, and of such a type `mini` would be wrong.
```
.Law <.?+ {_ = _.!.!};>; .Any <{<>}>; .Big <1, {_ .> 5}>;
; [Law, Any, Big] & {listed _}
# [(), (), ()]
; mini [{1 = 2}, (.a Law, .b Bit0), [Law, Bit0]]
# $!.name-missing...
```
## Rows of any length: a fold that carries a state

A fold over a row is a state and a step, and the step knows only the state and
one element. So a claim of a fold can be asked of every row at once: take every
step from every state that was reached, for every element, until no state is
new. What is so of each state reached is so of every row (spec a36/07a).

A row of any length is stood for by a `Row`, an object that answers `|&|` and
`|` itself. The claim is called on such rows as it is written, so what it names
is unfolded by calling it. The first call keeps what each fold starts from. Each
later call gives each fold a state, and the claim answers for it.
```
.Zip (.h, .ks)^{[.| {h [_, ks]}; 0]};
.Row (.h, .i)^{[.tag i; .|&| {Zip [h, [i, _ .tag]]}; .| {h [_, [i]]}; 0]};
.rows (.h, .n)^{(n = 1) ? {Row [h, 0]} : {[Row [h, 0], Row [h, 1]]}};
.seeds (.f, .n)^{.cap_ []; f (rows [{@cap_ (cap_ + [_]); _ .0}, n]); cap_};
.pick (.found, .ms, .s)^{(((found |&| ms) |& (.a, .b)^{a = s}) .0) .1};
.part (.p, .ks)^{((ks.#) = 1) ? {((ks .0) = 0) ? {p .0} : {p .1}} : {[((ks .0) = 0) ? {p .0} : {p .1}, ((ks .1) = 0) ? {p .0} : {p .1}]}};
.Seen {[.all _; .apply {.s _; (((all |& {_ = s}) .#) = 0) ? {Seen (all + [s])}}]};
.folds (.claim, .sig, .ts)^{.f (sig ^ claim); .n (ts.#); .found (seeds [f, n]);
  .read {.ms _; f (rows [{pick [found, ms, _]}, n])};
  .step (.ms, .p)^{(found |&| ms) & (.a, .m)^{[part [p, a .1]] | m}};
  .next {(_ &|& (ways ts)) & (.ms, .p)^{step [ms, p]}};
  .reach {.more (((next _) | (Seen _)) .all); ((more.#) = (_.#)) ? {_} : {reach more}};
  .all (reach [found & {_ .0}]); .yes (all |& {read _}); .no (all |& {(read _).!});
  ((no.#) = 0) ? {<>} : {((yes.#) .> 0) ? {[yes .0, no .0]} : {()}}};
```
These are two folds of `hc/hotel.hc`, copied: `Stepper`, with the settings of
`cayley` and of `marked`, and `Walk` and `Clifford`, which are the same two with
the settings written in.
```
.step (.swapped, .here, .there, .right, .i, .j, .mark)^{((swapped = 0b1) ? {there} : {here}) +^ (i +& (right +^ (j +& mark)))};
.Stepper {[.swap (_ .0); .gather (_ .1); .mark (_ .2); .state [0b0, 0b0, 0b0, 0b0]; .apply_ (.i, .j)^{
  .h (state .0); .t (state .1); .l (state .2); .r (state .3);
  @state [(step [swap [i, j], h, t, r, i, j, mark]), (step [swap [j, i], t, h, l, j, i, mark]), (gather [l, i]), (gather [r, j])];
}]};
.turn (.swap, .gather, .mark, .x, .y)^{((x |&| y) | (Stepper [swap, gather, mark])).state .0};
.at-right (.i, .j)^{j}; .any (.x, .y)^{x +| y}; .never (.i, .j)^{0b0}; .odd (.x, .y)^{x +^ y};
.cayley (.x, .y)^{turn [at-right, any, 0b1, x, y]};
.marked (.x, .y)^{turn [never, odd, 0b1, x, y]};
.Walk {[.turns 0b0; .swapped 0b0; .left-away 0b0; .right-away 0b0;
  .apply_ (.i, .j)^{.t turns; .s swapped; .l left-away; .r right-away;
    @turns ((i +& (j +^ r)) +^ ((j = 0b1) ? s : t));
    @swapped ((j +& (i +^ l)) +^ ((i = 0b1) ? t : s));
    @left-away (l +| i);
    @right-away (r +| j)}]};
.Clifford {[.turns 0b0; .right-odd 0b0; .apply_ (.i, .j)^{.t turns; .r right-odd; @turns ((i +& (j +^ r)) +^ t); @right-odd (r +^ j)}]};
.Bit <0b0, 0b1>; .Bits <0b0.<>>;
.xy (.xs, .ys); .bb [Bit, Bit];
```
`folds` is given the claim as `?~` is, and the types of one place of each row.
It answers as `mini` does: `<>`, or `()` when the claim is so of no state that
is reached, or states of which it is so and of which it is not. The first state
is that of rows with no places, so "never" is never for every row.
```
.is-walk {(cayley [xs, ys]) = ((xs |&| ys) | (Walk ())).turns};
.is-clifford {(marked [xs, ys]) = ((xs |&| ys) | (Clifford ())).turns};
; [folds [is-walk, xy, bb], is-walk ?~ (.xs Bits, .ys Bits)]
# [<>, <>]
; [folds [is-clifford, xy, bb], is-clifford ?~ (.xs Bits, .ys Bits)]
# [<>, <>]
```
Three claims that are not so. `cayley` is not `Walk` with the rows exchanged, it
is not `marked`'s fold, and it does not commute. `?~` shows rows for each.
```
.exchanged {(cayley [xs, ys]) = ((ys |&| xs) | (Walk ())).turns};
.mixed {(marked [xs, ys]) = ((xs |&| ys) | (Walk ())).turns};
.commutes {(cayley [xs, ys]) = (cayley [ys, xs])};
; [exchanged, mixed, commutes] & {(folds [_, xy, bb]) = <>}
# [(), (), ()]
; (folds [commutes, xy, bb]) & {_ & {_ .state}}
# [[[0b0, 0b0, 0b0, 0b0], [0b0, 0b0, 0b0, 0b0]], [[0b1, 0b0, 0b1, 0b1], [0b0, 0b1, 0b1, 0b1]]]
; commutes ?~ (.xs Bits, .ys Bits)
# $!.sometimes...
```
A claim may hold any number of folds, and a fold may be of one row.
```
.four {((cayley [xs, ys]) +^ (marked [xs, ys])) = (((xs |&| ys) | (Walk ())).turns +^ ((xs |&| ys) | (Clifford ())).turns)};
; folds [four, xy, bb]
# <>
.Odd {[.odd 0b0; .apply_ {@odd (odd +^ _);}]};
; [folds [{((xs | (Odd ())) .odd) = ((xs | (Odd ())) .odd)}, (.xs), [Bit]], (folds [{((xs | (Odd ())) .odd) = 0b0}, (.xs), [Bit]]) = <>]
# [<>, ()]
```
## When `folds` may be asked

Only of a claim that uses its rows by zip and fold alone. `fits` asks that of
the claim by reading it, and runs none of it. `&` over an expression gives its
pieces, so the first object of each is seen, and what it is given. A row may be
the first object of a zip or of a fold, and may be given to a zip. A row that is
given to a closure by name is followed into the closure. Any other place is
refused, as is a row that is the answer.

`kind` answers 0 for what is refused, 2 for what is a row, and 1 for the rest.
```
.Num <0.<>>;
.leaf .t^{.k (t & {_}); ((t ~ Num) ? {1} : {k.#}) = 0 ? {<>} : {(t ~ Num) ? {<>} : {((k.#) = 1) ? {(k .0) = t} : {()}}}};
.among (.t, .ns)^{(((ns && {(_ .1) = t}) |& {_}) .#) .> 0};
.leaves .t^{(leaf t) ? {[t]} : {(t & {_}) &| {leaves _}}};
.uses (.t, .ns)^{(((leaves t) |& {among [_, ns]}) .#) .> 0};
.marks ({p |&| q | z} & {_}); .zip (marks .1); .fold (marks .3);
.comma (((({[a, b]} & {_}) .0) & {_}) .1);
.base (.t, .ns)^{(leaf t) ? {(among [t, ns]) ? {2} : {1}} : {kind [t, ns]}};
.call (.c, .t, .ns)^{.g ([c] | ()); .names ((g.^) && {_ .1}); .n (names.#);
  .as ((n = 1) ? {[t]} : {((t & {_}) |& {(_ = comma).!})});
  ((g.^) ? {(as.#) = n} : {()}) ? {.ks (as & {base [_, ns]});
    (((ks |& {_ = 0}) .#) = 0) ? {kind [g, ((names |&| ks) |& (.nm, .k)^{k = 2}) & {_ .0}]} : {0}} : {0}};
.advance (.st, .t, .ns)^{.k (st .0); .p (st .1); .h (st .2); .at (st .3);
  (k = 0) ? {st} : {
  (k = 3) ? {[base [t, ns], 0, (leaf t) ? {t} : {0}, 1]} : {
  (p = 1) ? {[((base [t, ns]) = 2) ? {2} : {0}, 0, 0, at + 1]} : {
  (p = 2) ? {[((base [t, ns]) = 1) ? {1} : {0}, 0, 0, at + 1]} : {
  (k = 2) ? {(t = zip) ? {[2, 1, 0, at + 1]} : {(t = fold) ? {[2, 2, 0, at + 1]} : {[0, 0, 0, at]}}} : {
  (leaf t) ? {(among [t, ns]) ? {((at = 1) ? {(h = 0).!} : {()}) ? {[call [h, t, ns], 0, 0, at + 1]} : {[0, 0, 0, at]}} : {[1, 0, 0, at + 1]}} : {
  (((at = 1) ? {(h = 0).!} : {()}) ? {uses [t, ns]} : {()}) ? {[call [h, t, ns], 0, 0, at + 1]} : {[((kind [t, ns]) = 1) ? {1} : {0}, 0, 0, at + 1]}}}}}}}};
.kind (.e, .ns)^{.st_ [3, 0, 0, 0]; (e & {_}) & {@st_ (advance [st_, _, ns]); 0};
  (((st_ .1) = 0).!) ? {0} : {((st_ .0) = 3) ? {1} : {st_ .0}}};
.fits (.claim, .sig)^{((kind [claim, sig && {_ .1}]) $! {0}) = 1};
.draws .ks^{[(((ks |& {_ = 0}) .#) .> 0) ? 1 : 0, (((ks |& {_ = 1}) .#) .> 0) ? 1 : 0]};
.level (.claim, .sig, .ts)^{.found (seeds [sig ^ claim, ts.#]); .a (draws ((found .0) .1));
  ((found.#) .> 0) ?? {((found |& {((draws (_ .1)) = a).!}) .#) = 0}};
; [fits [is-walk, xy], fits [is-clifford, xy], fits [commutes, xy], fits [four, xy]]
# [<>, <>, <>, <>]
; [fits [{xs = ys}, xy], fits [{(xs +^ ys) = 0b1}, xy], fits [{((cayley [xs, ys]) = 0b0) = ((xs.#) = 0)}, xy]]
# [(), (), ()]
```
`level` asks one thing more, by calling: that every fold of the claim draws on
the same rows. A zip stops at the shorter row, so a fold of `xs` alone may see
more places than a fold of `xs` zipped with `ys`.
```
.First {[.seen 0b0; .apply_ (.i, .j)^{@seen (seen +| i);}]};
.lone {((xs | (Odd ())) .odd) = (((xs |&| ys) | (First ())) .seen)};
; [level [is-walk, xy, bb], level [four, xy, bb], fits [lone, xy], level [lone, xy, bb]]
# [<>, <>, <>, ()]
```
A row on the right of an operator is seen, since the expression is what is
asked, and not the row.
```
; [fits [{(cayley [xs, ys]) = (0b0 = ys)}, xy], fits [{[xs, ys] = 0}, xy], fits [{cayley [xs, 0b1]}, xy]]
# [(), (), ()]
.sneak (.x, .y)^{((x |&| y) | (Walk ())) .turns +^ (0b0 = y)};
.whole (.p)^{p};
; [fits [{(sneak [xs, ys]) = 0b0}, xy], fits [{(whole xs) = (whole xs)}, xy], fits [{({_ .#} xs) = 0}, xy]]
# [(), (), ()]
```
What `fits` cannot read, it refuses. A closure that is handed over and called
by the name it was given cannot be found by reading, and neither can a row that
a closure first gives a name of its own. Most claims of `hc/hotel.hc` are of
these kinds (spec a36/07d).
```
.given (.law, .r)^{(law [r, r]) = 0b0};
.renamed (.law, .r)^{.e (Stepper r); (law [e, e]) = 0b1};
; [fits [{given [cayley, xs]}, (.xs)], fits [{renamed [cayley, xs]}, (.xs)]]
# [(), ()]
```
## Rows made from rows: the laws

The laws of `hc/hotel.hc` make rows from rows before they fold them: a map, a
bit on the end, the halves of a zip. Each is still a fold of few states. A `Seq`
stands for such a row. It keeps how one place is made from the places of the
claim's rows, and what is put on the end, and it answers `&`, `+`, `|&|`, `|`
and `=` itself. `laws` is `folds` for these. A fold that is first met in a later
state is added, and the reach begun again (spec a36/07e).

**Its answer is not final.** Nothing checks that a claim uses its rows only in
these five ways, and an object answers any other operator as if it were a list.
`fits` cannot read these claims, since a law is handed over as a value.
```
.at (.p, .i)^{(i = 0) ? {p .0} : {p .1}};
.val (.e, .p)^{((e .0) = 0) ? {at [p, e .1]} : {((e .0) = 1) ? {(e .2) (val [e .1, p])} : {[val [e .1, p], val [e .2, p]]}}};
.Same {[.so 0b1; .apply_ (.a, .b)^{@so ((a = b) ? so : 0b0);}]};
.Seq (.h, .e0, .s0, .k0)^{[.e e0; .suf s0; .ks k0;
  .& {Seq [h, [1, e0, _], s0 & _, k0]};
  .+ {Seq [h, e0, s0 + _, k0]};
  .|&| {Seq [h, [2, e0, _ .e], s0 |&| (_ .suf), k0 + (_ .ks)]};
  .| {(_ = 0b) ? {Seq [h, e0, s0, k0]} : {h [_, e0, s0, k0]}};
  .= {((s0.#) = ((_ .suf).#)) ?? {((h [Same (), [2, e0, _ .e], s0 |&| (_ .suf), k0 + (_ .ks)]) .so) = 0b1} : {()}};
  0]};
.bases (.h, .n)^{(n = 1) ? {Seq [h, [0, 0], [], [0]]} : {[Seq [h, [0, 0], [], [0]], Seq [h, [0, 1], [], [1]]]}};
.solve (.f, .ts, .found)^{.n (ts.#); .cap_ [];
  .read {.ms _; f (bases [{.s _; .hit ((found |&| ms) |& (.a, .b)^{a = s}); ((hit.#) .> 0) ? {(s .2) | ((hit .0) .1)} : {@cap_ (cap_ + [s]); (s .2) | (s .0)}}, n])};
  .step (.ms, .p)^{(found |&| ms) & (.a, .m)^{[val [a .1, p]] | m}};
  .next {(_ &|& (ways ts)) & (.ms, .p)^{step [ms, p]}};
  .reach {.more (((next _) | (Seen _)) .all); ((more.#) = (_.#)) ? {_} : {reach more}};
  .all (reach [found & {_ .0}]); .no (all |& {(read _).!});
  .new ((cap_ | (Seen [])) .all);
  .yes (all |& {read _});
  (((new.#) .> 0) ? {[solve [f, ts, found + new]]} : {[((no.#) = 0) ? {<>} : {((yes.#) .> 0) ? {[yes .0, no .0]} : {()}}]}) .0};
.laws (.claim, .sig, .ts)^{solve [sig ^ claim, ts, []]};
```
These are from `hc/hotel.hc`, copied.
```
.identity {_ & {0b0} | 0b};
.older {(_ & {_}) + [0b0] | 0b};
.newer {(_ & {_}) + [0b1] | 0b};
.still (.p, .q)^{0b0};
.with-identity (.law, .r)^{[law [identity r, r], law [r, identity r]] = [0b0, 0b0]};
.alone (.law, .r)^{.e (newer (identity r)); (law [e, e]) = 0b1};
.with-one (.law, .r)^{.e (newer (identity r)); .x (older r);
  ((law [e, x]) = (law [x, e])) = (r = (identity r))
};
.lefts {_ & {_ .0} | 0b};
.rights {_ & {_ .1} | 0b};
.heredity (.law, .ps)^{.p (lefts ps); .q (rights ps);
  (law [older p, older q]) = (law [p, q])
};
; [laws [{with-identity [cayley, r]}, (.r), [Bit]], {with-identity [cayley, r]} ?~ (.r Bits)]
# [<>, <>]
; [laws [{alone [cayley, r]}, (.r), [Bit]], {alone [cayley, r]} ?~ (.r Bits)]
# [<>, <>]
; [laws [{with-one [cayley, r]}, (.r), [Bit]], {with-one [cayley, r]} ?~ (.r Bits)]
# [<>, <>]
; [laws [{heredity [cayley, xs |&| ys]}, xy, bb], {heredity [cayley, xs |&| ys]} ?~ (.xs Bits, .ys Bits)]
# [<>, <>]
; [laws [{((cayley [r, r]) = 0b0) = (r = (identity r))}, (.r), [Bit]], {((cayley [r, r]) = 0b0) = (r = (identity r))} ?~ (.r Bits)]
# [<>, <>]
```
Two that are not so. `still` is a law that never turns, and `marked` does not
meet `with-one`.
```
; [(laws [{alone [still, r]}, (.r), [Bit]]) = <>, (laws [{with-one [marked, r]}, (.r), [Bit]]) = <>]
# [(), ()]
; {with-one [marked, r]} ?~ (.r Bits)
# $!.sometimes...
```
`laws` takes what `folds` takes.
```
; [laws [is-walk, xy, bb], (laws [commutes, xy, bb]) = <>]
# [<>, ()]
.contrary {((cayley [r, r]) = 0b0) = ((cayley [r, r]) = 0b1)};
; [laws [contrary, (.r), [Bit]], contrary ?~ (.r Bits)]
# [(), ()]
```
## One thing to ask

`settle` is given a claim, its names, and their types, and chooses. Where every
type lists all its values, it asks `mini`. Where every name is a row of bits,
and the claim `fits` and is `level`, it asks `folds`. Otherwise it answers
`$!.unsettled`, as `?~` does. It does not ask `laws`, whose answer is not final.

Each branch answers in a list, which is opened at the end, since `?` answers
`[]` for a branch that answers nil. `solve` does the same.
```
.settle (.claim, .sig, .ts)^{((sure ts) ? {[mini [claim, sig, ts]]} : {
  ((((ts |& {(_ = <0b0.<>>).!}) .#) = 0) ? {.es (ts & {<0b0, 0b1>});
    ((fits [claim, sig]) ? {level [claim, sig, es]} : {()}) ? {[folds [claim, sig, es]]} : {[$!.unsettled]}} : {[$!.unsettled]})}) .0};
.bs [Bits, Bits];
; [settle [{s = s.!.!}, (.s), [Contrast]], settle [{s = s.!}, (.s), [Contrast]], settle [{(k + l) = (l + k)}, (.k, .l), [Loose, Loose]]]
# [<>, (), <>]
; [settle [{b = b.!.!}, (.b), [Bit0]], {b = b.!.!} ?~ (.b Bit0), settle [{b = b.!}, (.b), [Bit0]], {b = b.!} ?~ (.b Bit0)]
# [<>, <>, (), ()]
; [settle [{a = b}, (.a, .b), [Bit0, Bit0]], ({a = b} ?~ (.a Bit0, .b Bit0)) $! {0b}]
# [[[0b0, 0b0], [0b0, 0b1]], 0b]
; [settle [is-walk, xy, bs], settle [is-clifford, xy, bs], (settle [commutes, xy, bs]) .#]
# [<>, <>, 2]
; [settle [{xs = ys}, xy, bs], settle [{alone [cayley, r]}, (.r), [Bits]], settle [{s = 1}, (.s, .r), [Contrast, Bits]], settle [{1 = 2}, (.a), [Law]]] & {(_ = 0) $! {0b}}
# [0b, 0b, 0b, 0b]
```
## What it does not do yet

`mini` cannot be asked of a row or a list of any length, and `folds` only of
folds. `folds` does not stop where the states have no end, as in a fold that
counts. What a constructor makes, `<^C>`, is not taken: a signature does not
hand over the types of its names.

A case that errors is set aside, so this is "never", of the six cases that do
not divide by zero. `?~` does not settle it.
```
; mini [{(1 / (k - l)) = 0}, (.k Loose, .l Loose), [Loose, Loose]]
# ()
; mini [{(1 / (k - k)) = 0}, (.k Loose), [Loose]]
# $!.division-by-zero...
