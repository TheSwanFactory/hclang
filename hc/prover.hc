#!/usr/bin/env hc
```
# A prover written in HC

`mini` asks a claim of every value that the types of its names list. It runs
each case, so it names no operation and has no rule that could be wrong. `rows`
asks a claim of rows of any length. It steps the claim once, and asks what is
left of every state that the rows can reach (spec a36/08d, 09). `settle` chooses
between them.

Each answers as `?~` does: `<>` when the claim is always so, `()` when it never
is, and otherwise one case of each. This file asks each claim both ways.

## Every way

`Ways` holds every way that the values of some types may be taken together. A
list of types is folded into it, one type at a time.
```
.Ways {[.all _; .apply {.vs (_ & {_}); Ways ((all &|& vs) & (.w, .v)^{w + [[v]]})}]};
.ways {((_ | (Ways [[]])) .all) & {_ & {_ .0}}};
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
set aside. If every case errors, the first error is the answer. Nil given to a
claim of one name gives it nothing, so there the name is declared as nil, and
`_` is nil too. A claim is a test: where it answers anything but `<>`, `[]` or
nil, it is unsettled. `?~` calls that a type error.
```
.mini (.claim, .sig, .ts)^{.f (sig ^ claim);
  .one {((_.#) = 1) ?? {(([] + _) .#) = 0}};
  .ask {(one _) ? {.l (((f.^) && {_ .1}) + [nilp, semi] + (claim & {_})); [{(l | ())} ()]} : {[f (((ts.#) = 1) ? {_ .0} : {_})]} .0};
  .kind {.r [ask _]; ((({r .0; 0} ()) $! {1}) = 1) ? {0} : {((r .0) === <>) ? {1} : {(r .0) ? {3} : {2}}}};
  .all (ways ts); .run ((all & {[kind _, _]}) |& {((_ .0) = 0).!});
  .yes (run |& {(_ .0) = 1}); .no (run |& {(_ .0) = 2});
  ((((all |& {one _}) .#) .> 0) ?? {climbs claim}) ? {$!.unsettled} : {((run.#) = 0) ? {ask (all .0)} : {(((yes.#) + (no.#)) .< (run.#)) ? {$!.unsettled} : {((no.#) = 0) ? {<>} : {((yes.#) .> 0) ? {[(yes .0) .1, (no .0) .1]} : {()}}}}}};
; mini [{s = s.!.!}, (.s Contrast), [Contrast]]
# <>
; mini [{s = s.!}, (.s Contrast), [Contrast]]
# ()
; mini [{s = t}, (.s Contrast, .t Contrast), [Contrast, Contrast]]
# [[<>, <>], [<>, []]]
; [mini [{s}, (.s <0b0, 0b1>), [<0b0, 0b1>]], mini [{5}, (.s Contrast), [Contrast]]]
# [$!!.unsettled, $!!.unsettled]
; [0b, “”, [()], [.a 1;]] & {.v _; mini [{(s = <>) ? {<>} : {v}}, (.s), [Contrast]]}
# [$!!.unsettled, $!!.unsettled, $!!.unsettled, $!!.unsettled]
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

The rules of `?~` do not reach the arithmetic of two numbers (spec a36/05a), so
these were unsettled until it asked this prover. `mini` adds.
```
; [mini [{(k + l) = (l + k)}, (.k Loose, .l Loose), [Loose, Loose]], mini [{((k + l) + m) = (k + (l + m))}, (.k Loose, .l Loose, .m Loose), [Loose, Loose, Loose]]]
# [<>, <>]
; {(k + l) = (l + k)} ?~ (.k Loose, .l Loose)
# <>
```
## When its answer is the whole truth

Only when every type lists all its values. `listed` asks that of one type: it
lists something, it admits each thing that it lists, and each is plain `data`
(spec a36/06c, 10b). `data` names what it takes: a Contrast, a number, bits,
text, nil, and a list of those that has no named field. None may have a parent,
since `held ^ 5` is a number that has the fields of `held`. Nothing else is
taken, since a closure may be held in many ways: in a field, by a
parent, or as the method of an object. `sure` asks `listed` of all the types of
a claim.
```
.Flat <0.<>, (0 - 1).<>, (1/2).<>, 1.5.<>, 0b0.<>, “”.<>>;
.data {(_ === <>) ? {<>} : {((_.^) === ()) ?? {((_ ~ Flat) ? {<>} : {_ === ()}) ? {<>} : {
  ((_ ~ ([].<>)) ?? {((_ && {1}) .#) = (_.#)}) ?? {((_ |& {(data _).!}) .#) = 0}}}}};
.held [.m {held.m}; .mk {.c_ 0; {c_}};];
; [1, 0 - 3, 1/2, 1.5, 0b01, “ab”, <>, [], [1, [2, [<>, 0b]]]] & {(data _) ? 1 : 0}
# [1, 1, 1, 1, 1, 1, 1, 1, 1]
; [held, held.m, held.mk, held.mk (), [held.m], held ^ [1], <5>, 0b0.<>] & {(data _) ? 1 : 0}
# [0, 0, 0, 0, 0, 0, 0, 0]
; [held ^ [], held ^ (held ^ []), held ^ 5, held ^ 1.5, held ^ 0b01, held ^ 0b, held ^ “a”, held ^ “”] & {(data _) ? 1 : 0}
# [0, 0, 0, 0, 0, 0, 0, 0]
.listed {.t [_]; .vs ((t .0) & {_});
  ((vs.#) .> 0) ?? {((vs |& {((_ ~ (t .0)) ?? {data _}).!}) .#) = 0}};
.sure {((_ |& {(listed _).!}) .#) = 0};
; [Contrast, Loose, <0b0, 0b1>] & {listed _}
# [<>, <>, <>]
; [<.?+ {_ = 0b0}; 0b0, 0b1>, <Contrast, 5>, <0b0.<>>, <[Contrast]>] & {listed _}
# [(), (), (), ()]
.self {self}; ; [1 ~ <self>, listed <self>, listed <<self>>, listed <(), 1>]
# [<>, (), (), <>]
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
## Rows of any length

A row of any length is some places and then an end. `rows` does not list rows.
It calls the claim once for each way that one place can be, and once for the
end, with a mark where each row goes. It makes each step of the call itself, so
it sees every use of a mark before the use is made.

A fold of a row is not made. It is kept as a site: the state that the fold
starts from, and a closure that takes the fold one place on. Whatever needs a
fold's answer is not made either, and is kept as a closure that waits for the
states. So one call leaves two things: the claim with its folds taken out, and
what one place does to each fold. From the second, every state that the rows can
reach is listed. `mini` asks the first of that list.

Any other use of a row is refused, and the claim is unsettled.

## The pieces of a call

`&` over a closure gives its pieces, and a fold of pieces runs them. These are
three pieces that are looked for, and the types of the pieces, each made from a
piece.
```
.semi (({a; b} & {_}) .1); .caret (({(.a)^{a}} & {_}) .1); .comma (((({[a, b]} & {_}) .0) & {_}) .1);
.Code ({_}.<>); .Many ([].<>); .Group ((({(a b) c} & {_}) .0).<>);
.Num <0.<>>; .Bits <0b0.<>>; .Text <“”.<>>; .Alias ((({@a} & {_}) .0).<>);
; [semi, caret, comma, ({a + 1} & {_}) & {[_ ~ Code, _ ~ Num]}]
# [;, ^, ,, [[(), ()], [(), ()], [(), <>]]]
```
A word says its kind. It is a name, `.a`, or is looked up, `a`, or is an
operator, `+`, or is an end, `;` or `,`. Each kind is a type, so no word is read
by its letters.
```
.Name ((({.a} & {_}) .0).<>); .Look ((({a} & {_}) .0).<>); .Op (caret.<>); .End (semi.<>);
.Word <Name, Look, Op, End>;
.is-name {_ ~ Name}; .is-look {_ ~ Look}; .is-op {(_ ~ Op) ? {<>} : {_ ~ End}};
.plain .t^{(t ~ Num) ? {<>} : {(t ~ Bits) ? {<>} : {t ~ Text}}};
; ({.a b + 1;} & {_}) & {[_ ~ Name, _ ~ Look, _ ~ Op, _ ~ End, _ ~ Word, plain _]}
# [[<>, (), (), (), <>, ()], [(), <>, (), (), <>, ()], [(), (), <>, (), <>, ()], [(), (), (), (), (), <>], [(), (), (), <>, <>, ()]]
```
## What a step answers

A step answers a list: `[]` for nil, and otherwise a list of the one answer.
`un` opens it. `ev` folds pieces into their answer, with a value for `_`, and
`pad` writes nil as a piece.

Four answers are not values. A row is `[tok, value, rows]`: the mark, what the
row holds in this call, and which rows it draws on. `bad` is what is refused. A
held closure is `[ctok, …]`: a closure that names a row, kept until it is
called. A later is `[ltok, closure]`: an answer that waits for the states.
`holds` asks whether a value has any of them in it, and `rowy` whether it has
one that no state will open. `forced` opens the laters in a value, for one list
of states. `spoilt` asks whether any part was refused, `fails` whether the
answer is an error, and `settable` answers 0 for a value that a name can be
given: a type that is given to a name declares it, and is not its value.

Every step is made by `ran`, and may write only what that step makes. A step is
made here once for each place or for each state, and not as often as the call
makes it, nor always in its order. So a closure that counts its calls would be
given the wrong count. `keeps` makes the step first as a law of a type, where
such a write is refused, and `ran` answers `bad` for it (spec a36/10a).

What a later is, is not known when the call is stepped, so four things wait with
it. `filled` makes nil `[]`, as `?` does. `after` raises the error of a later
that nothing uses. `owed` errs for nil that is given to a closure of one name.
`vetted` shows the watcher a later that is given to a name, since it may be a
type.

A name in a call is looked for in the argument first, when the argument has
fields: `.k 7; {k} [.k 1;]` is 1. A closure that is held is not run where it was
written, so it is not given such an argument. `fielded` asks whether a value has
fields. A number with a fraction has one for each unit. `open-to` asks it of an
argument, now or when the states are known.
```
.tok {0}; .bad {1}; .ctok {2}; .ltok {3}; .err {4};
.is-held {((_ .0) === ctok) $! {()}};
.is-mark {((_ .0) === tok) $! {()}};
.is-late {((_ .0) === ltok) $! {()}};
.holds {(((is-mark _) ? {<>} : {is-held _}) ? {<>} : {is-late _}) ? {<>} : {(_ === bad) ? {<>} : {(_ ~ Many) ?? {((_ |& {holds _}) .#) .> 0}}}};
.un {(((_.#) = 0) ? {[()]} : {_}) .0};
.ev (.l, .it)^{{(l | ())} (un it)};
.keeps .s^{1 ~ <{((ev s) $! {0}); <>}>};
.ran .s^{(keeps s) ? {[ev s]} : {[bad]}};
.nilp (({f ()} & {_}) .1);
.pad {((([] + _) .#) = 0) ? {[nilp]} : {_}};
.rowy {(((is-mark _) ? {<>} : {is-held _}) ? {<>} : {_ === bad}) ? {<>} : {(is-late _) ? {()} : {(_ ~ Many) ?? {((_ |& {rowy _}) .#) .> 0}}}};
.forced (.x, .m)^{(is-late x) ? {(x .1) m} : {((x ~ Many) ?? {holds x}) ? {[x & {un (forced [_, m])}]} : {[x]}}};
.fw (.a, .m)^{((a.#) = 0) ? {[]} : {forced [a .0, m]}};
.late {is-late (un _)};
.filled .r^{(late r) ? {[[ltok, .m^{filled (fw [r, m])}]]} : {((([] + r) .#) = 0) ? {[[]]} : {r}}};
.after (.o, .r)^{(late o) ? {(rowy r) ? {[bad]} : {[[ltok, .m^{un (fw [o, m]); fw [r, m]}]]}} : {r}};
.owed (.v, .n)^{((n = 1) ?? {late v}) ? {[[ltok, .m^{.x (fw [v, m]); ((([] + x) .#) = 0) ? {$!.missing} : {x}}]]} : {v}};
.vet {5}; .vetted (.vs, .w)^{vs & {(late [_]) ? {w [[_], [vet], []]; 0} : {0}}; 0};
.fielded .v^{((fails v) ? {<>} : {(([] + v) .#) = 0}) ? {()} : {.x (v .0);
  (x ~ Many) ? {(((x && {1}) .#) = (x.#)) ? {(x .^) ? {<>} : {()}} : {<>}} : {
  ((((x ~ Code) ? {<>} : {x ~ Bits}) ? {<>} : {x ~ Text}) ? {<>} : {x === <>}) ? {()} : {(((x .zzq) $! {bad}) === bad).!}}}};
.open-to (.v, .w)^{(late v) ? {w [[[ltok, .m^{(fielded (fw [v, m])) ? {[<5>]} : {[0]}}]], [vet], []]; <>} : {(rowy v) ? {<>} : {(fielded v).!}}};
.marked-up {(is-mark _) ? {<>} : {(is-held _) ? {<>} : {is-late _}}};
.spoilt {(_ === bad) ? {<>} : {((_ ~ Many) ?? {(marked-up _).!}) ?? {((((_ |& {spoilt _}) .#) .> 0) $! {<>})}}};
.fails {((un _) $! {err}) === err};
.settable {.q _; ({q; 0} ()) $! {1}};
; [un [], un [5], ev [({a + 1} & {_}), 0] $! {0b}, holds [1, [tok, 0b1, 1]], holds [1, 2], rowy [[ltok, {5}]], un (forced [[1, [ltok, {[_ .0]}]], [7]])]
# [(), 5, 0b, <>, (), (), [1, 7]]
```
## The scope

A closure is run one statement at a time, and `said` splits its pieces at each
`;`. What a statement declares is kept as pieces, a name, its value and `;`, and
those are put first in each fold that follows. `bind` makes the same pieces of a
signature's names and the values given for them: a name in hand folds as the
word that spells it (spec a36/09a).
```
.split (.ps, .at)^{.all_ []; .one_ []; ps & {.x _; (x = at) ? {@all_ (all_ + [one_]); @one_ []; 0} : {@one_ (one_ + [x]); 0}}; ((one_.#) .> 0) ? {all_ + [one_]} : {all_}};
.said .ps^{split [ps, semi]};
.rest .xs^{((xs && {_}) |& {((_ .0) = .0).!}) & {_ .1}};
.bind (.ns, .vs)^{(ns |&| vs) &| {.pv _; [pv .0] + (pad [pv .1]) + [semi]}};
; [said ({.a 1; a + 2} & {_}), bind [[.p, .q], [3, 4]], ((bind [[.p, .q], [3, 4]]) + ({p + q} & {_})) | ()]
# [[[.a, 1], [a, +, 2]], [.p, 3, ;, .q, 4, ;], 7]
```
## A closure that names a row

A closure or a list that is written in the claim is a piece, and is made whole
unless a word in it names something that holds a row. `words` lists what a piece
looks up, and `caught` asks each of the scope. A closure that caught a row is
held, and is stepped when it is called. A closure that writes with `@` and
anything else that caught a row are refused. `solid` is the same for a run of
pieces: it is made whole, or refused. A declaration that is solid is kept as its
pieces, and is made again in each step that follows. So `remade` asks whether it
may keep a state, and it is refused if it may: if it has a closure written in
it, or looks up anything that is not plain `data`.

Some words count the calls or the scopes around them: `__`, `_^`, and what is
longer, and `..`. A step is a call too, so the count would be wrong. `climbs`
asks whether code has such a word. Code that has one is not stepped.
```
.leaves .t^{(t ~ Word) ? {[t]} : {((plain t) ? {<>} : {t ~ Alias}) ? {[]} : {.k (t & {_});
  (((k.#) = 1) ? {(k .0) = t} : {()}) ? {[]} : {k &| {leaves _}}}}};
.words .t^{(leaves t) |& {is-look _}};
.outward {.s (“” + _); (s = “..”) ? {<>} : {.c (s & {_}); ((c.#) .> 1) ?? {((c .0) = “_”) ?? {((c .1) = “_”) ? {<>} : {(c .1) = “^”}}}}};
.climbs .t^{(((leaves t) |& {outward _}) .#) .> 0};
.caught (.t, .g, .it)^{(((words t) |& {((“” + _) = “_”) ? {(t ~ Code) ? {()} : {holds it}} : {holds ((ev [g + [_], it]) $! {0})}}) .#) .> 0};
.unders .t^{(((words t) |& {(“” + _) = “_”}) .#) .> 0};
.chooses .op^{((op.#) = 1) ?? {.s (“” + (op .0)); (s = “?”) ? {<>} : {(s = “??”) ? {<>} : {s = “:”}}}};
.writes .t^{(t ~ Alias) ? {<>} : {((t ~ Word) ? {<>} : {plain t}) ? {()} : {.k (t & {_});
  (((k.#) = 1) ? {(k .0) = t} : {()}) ? {()} : {((k |& {writes _}) .#) .> 0}}}};
.whole (.t, .g, .it)^{(t ~ Code) ? {(writes t) ? {[bad]} : {(caught [t, g, it]) ? {[[ctok, t, g, it, []]]} : {[ev [g + [t], it]]}}} : {
  (caught [t, g, it]) ? {[bad]} : {ran [g + [t], it]}}};
.coded {(_ ~ Code) ? {<>} : {.k ([_] &| {_ & {_}}); (((k.#) = 1) ? {(k .0) = _} : {()}) ? {()} : {((k |& {coded _}) .#) .> 0}}};
.remade (.t, .g, .it)^{((coded t) $! {<>}) ? {<>} : {(((words t) |& {((data (ev [g + [_], it])) $! {()}).!}) .#) .> 0}};
.solid (.s, .g, .it)^{((is-op (s .0)) ? {<>} : {(is-name (s .0)) ?? {(s.#) = 1}}) ? {[bad]} : {
  (((s |& {(writes _) ? {<>} : {(caught [_, g, it]) ? {<>} : {((_ ~ Code) ?? {holds it}) ?? {unders _}}}}) .#) .> 0) ? {[bad]} : {ran [g + s, it]}}};
; [words (({{(a + b.c) * [d, 1]}} & {_}) .0), writes (({{@a 1}} & {_}) .0), whole [({{_ + 1}} & {_}) .0, [], []] & {_ 1}]
# [[a, b, d], <>, [2]]
```
## One term

`items` joins a signature, `^` and a body into one term. `val` answers what a
term is: a word is looked up, a number, bits or text is itself, a list is
stepped element by element, and a group is opened and run.

Not every row of pieces is stepped. `simple` is so of one that begins with a
term, never has two operators together, and ends with a term: so not of a curry,
`1 +`, of a sign, `-2`, of a group with a comma, or of a catch, `$!`. What is
not simple is solid: made whole, or refused. So is a list that declares a
property, and a group that has a statement in it. A line that is a name alone,
or that begins with a sign, is refused.
```
.catch (({a $! b} & {_}) .1);
.simple .s^{.k_ 1; .ok_ 1;
  (((s.#) .> 0) ?? {(is-name (s .0)) ?? {((s.#) = 1) ? {<>} : {((s .1) = caret).!}}}) ? {@ok_ 0; 0} : {0};
  s & {.x _; .o ((is-op x) ? 1 : 0);
    ((o = 1) ? {(k_ = 1) ? {<>} : {x = comma}} : {(x ~ Alias) ? {<>} : {x = catch}}) ? {@ok_ 0; 0} : {0}; @k_ o; 0};
  (k_ = 0) ?? {ok_ = 1}};
.has (.ks, .at)^{((ks |& {_ = at}) .#) .> 0};
.props .ks^{(((split [ks, comma]) |& {((_.#) .> 1) ?? {(is-name (_ .0)) ?? {((_ .1) = caret).!}}}) .#) .> 0};
; [{a + b}, {a +}, {+ a}, {- 2}, {1 $! {2}}, {.a}, {.a^{a}}, {a .> 1}] & {simple (_ & {_})}
# [<>, (), (), (), (), (), <>, <>]
.opens .t^{.k (t & {_}); (t ~ Group) ? {<>} : {((k.#) .> 1) ?? {(is-name (k .1)) ? {<>} : {((k |& {_ = caret}) .#) .> 0}}}};
.items (.ps, .g, .it)^{.out_ []; .hold_ []; .sig_ [];
  ps & {.t _;
    (t = caret) ? {@sig_ [(hold_ .0) .1]; @hold_ []; 0} : {
    ((sig_.#) .> 0) ? {@hold_ [[1, (writes t) ? {bad} : {(caught [t, g, it]) ? {[ctok, t, g, it, sig_]} : {un (ran [g + sig_ + [caret] + [t], it])}}]]; @sig_ []; 0} : {
    @out_ (out_ + hold_); @hold_ [[0, t]]; 0}}};
  out_ + hold_};
.elems (.ks, .g, .it, .w)^{(split [ks, comma]) & {.e ((expr [_, g, it, w]) $! {[bad]}); ((fails e) ? {<>} : {spoilt e}) ? {bad} : {un e}}};
.val (.i, .g, .it, .w)^{.t (i .1);
  ((i .0) = 1) ? {[t]} : {
  (t ~ Word) ? {[ev [g + [t], it]]} : {
  (plain t) ? {[t]} : {
  (t ~ Code) ? {whole [t, g, it]} : {
  .ks (t & {_});
  (t ~ Many) ? {((has [ks, semi]) ? {<>} : {props ks}) ? {whole [t, g, it]} : {[elems [ks, g, it, w]]}} : {
  (((ks.#) .> 1) ?? {is-op (ks .0)}) ? {[bad]} : {
  ((opens t) ?? {((has [ks, semi]) ? {<>} : {(simple ks).!}).!}) ? {run [ks, g, it, w]} : {whole [t, g, it]}}}}}}}};
```
## One step

`act` is given the answer so far, an operator or none, and a term's answer. A
held closure is opened when it is called, and when `&` maps a list over it. `?`,
`??` and `:` open it when they choose it. Where the choice waits for a state,
the closure is opened now, and the choice is a later.

A closure that `?`, `??` or `:` chooses reads the `_` of the call it is in, and
that may be a row or a later. So `picked` holds such a closure where it is
written. One that reads `_` and comes by a name is refused. A step that answers
a name is refused too, since a name in hand is not a value: nil given to `.0`
answers `.0`.

Every other step is shown to the watcher `w` before it is made. The watcher
answers 0 to have it made as written, 1 to have the closure entered and stepped,
or an answer of its own.
```
.args (.v, .n)^{(n = 1) ? {v} : {.x (un v); ((x ~ Many) ?? {(marked-up x).!}) ? {x} : {[]}}};
.fit-args (.as, .n)^{((as.#) = n) ?? {(((n = 1) ?? {(([] + as) .#) = 0}).!) ?? {((as |& {((settable _) = 0).!}) .#) = 0}}};
.hopen (.h, .v, .it, .w)^{.t (h .1); .g (h .2); .sg (h .4); (open-to [v, w]).! ? {[bad]} : {
  ((sg.#) = 0) ? {after [v, run [t & {_}, g, it, w]]} : {
  .ds (((sg .0) & {_}) |& {(_ = comma).!}); .n (ds.#); .as (args [v, n]);
  ((((ds |& {(is-name _).!}) .#) = 0) ?? {fit-args [as, n]}) ? {vetted [as, w]; after [owed [v, n], run [t & {_}, g + (bind [ds, as]), v, w]]} : {[bad]}}}};
.picked (.op, .i, .g, .it, .w)^{((((i .0) = 0) ?? {(i .1) ~ Code}) ?? {(chooses op) ?? {(unders (i .1)) ?? {(writes (i .1)).!}}}) ? {[[ctok, i .1, g, it, []]]} : {val [i, g, it, w]}};
.by-name (.op, .b)^{((chooses op) ?? {(b .0) ~ Code}) ?? {unders (b .0)}};
.go (.a, .op, .b)^{ran [(pad a) + op + ((((op.#) = 1) ? {is-name (op .0)} : {()}) ? {[]} : {pad b}), []]};
.act (.a, .op, .b, .w)^{(fails a) ? {a} : {(fails b) ? {b} : {((spoilt a) ? {<>} : {(spoilt b) ? {<>} : {by-name [op, b]}}) ? {[bad]} : {.r (make [a, op, b, w]); (fails r) ? {r} : {(is-name (un r)) ? {[bad]} : {r}}}}}};
.make (.a, .op, .b, .w)^{.s (((op.#) = 1) ? {“” + (op .0)} : {“”});
  .ha ((((a.#) = 1) ?? {is-held (a .0)}) ? 1 : 0); .hb ((((b.#) = 1) ?? {is-held (b .0)}) ? 1 : 0);
  (ha = 1) ? {(s = “”) ? {hopen [a .0, b, b, w]} : {[bad]}} : {
  (hb = 1) ? {.h (b .0); (rowy a) ? {[bad]} : {.la ((holds a) ? 1 : 0);
    (s = “&”) ? {(la = 1) ? {[bad]} : {.rs ((a .0) & {[hopen [h, [_], [_], w]]});
      ((((rs |& {rowy (_ .0)}) .#) .> 0) ? {<>} : {((rs |& {holds (_ .0)}) .#) = 0}) ? {[rs & {un (_ .0)}]} : {[[ltok, .m^{[rs & {un (fw [_ .0, m])}]}]]}}} : {
    (s = “?”) ? {(la = 1) ? {.r (hopen [h, [], h .3, w]); (rowy r) ? {[bad]} : {[[ltok, .m^{(un (fw [a, m])) ? {filled (fw [r, m])} : {[]}}]]}} : {(un a) ? {filled (hopen [h, [], h .3, w])} : {[]}}} : {
    (s = “??”) ? {(la = 1) ? {.r (hopen [h, [], h .3, w]); (rowy r) ? {[bad]} : {[[ltok, .m^{(un (fw [a, m])) ? {fw [r, m]} : {[]}}]]}} : {(un a) ? {hopen [h, [], h .3, w]} : {[]}}} : {
    (s = “:”) ? {(la = 1) ? {.r (hopen [h, [], h .3, w]); (rowy r) ? {[bad]} : {[[ltok, .m^{.x (fw [a, m]); ((([] + x) .#) = 0) ? {fw [r, m]} : {x}}]]}} : {((([] + a) .#) = 0) ? {hopen [h, [], h .3, w]} : {a}}} : {[bad]}}}}}} : {
  .r (w [a, op, b]);
  (r = 0) ? {go [a, op, b]} : {(r = 1) ? {enter [a .0, b, w]} : {r}}}}};
```
## A call, stepped

`expr` takes a statement one term at a time, left to right, as HC does. `run`
takes a closure one statement at a time. A name that is given one term is
declared, and what more there is on its line makes it solid. A statement that
errs, or that was refused, ends the call. The last statement is the answer, and
is nil when a `;` ends it. `enter` gives a closure's names their values and runs
its pieces. A signature with a default or a type in it is not `bare`, and its
closure is called whole. `stepped` is given a closure, a value and a watcher,
and answers as the call does, or `bad` where it writes with `@`.
```
.walk (.is, .n, .acc, .op, .g, .it, .w)^{((is.#) = 0) ? {acc} : {
  .i (is .0); .t (i .1); .raw ((i .0) = 0); .more {walk [rest is, n + 1, _ .0, _ .1, g, it, w]};
  ((op.#) .> 0) ? {more [act [acc, op, picked [op, i, g, it, w], w], []]} : {
  (raw ? {is-name t} : {()}) ? {more [act [acc, [t], [], w], []]} : {
  (raw ? {is-op t} : {()}) ? {more [acc, [t]]} : {
  (n = 0) ? {more [val [i, g, it, w], []]} : {more [act [acc, [], val [i, g, it, w], w], []]}}}}}};
.expr (.ps, .g, .it, .w)^{(simple ps) ? {walk [items [ps, g, it], 0, [], [], g, it, w]} : {solid [ps, g, it]}};
.single .rs^{(is-name (rs .0)).! ?? {((rs.#) = 1) ? {<>} : {((rs.#) = 3) ?? {(rs .1) = caret}}}};
.stmts (.ss, .shut, .g, .it, .w)^{((ss.#) = 0) ? {[]} : {.s (ss .0);
  ((s.#) = 0) ? {stmts [rest ss, shut, g, it, w]} : {.h (s .0);
  .dn (((is-name h) ?? {((s.#) .> 1) ?? {((s .1) = caret).!}}) ? 1 : 0);
  .lone (((dn = 1) ?? {single (rest s)}) ? 1 : 0);
  .o ((lone = 1) ? {expr [rest s, g, it, w]} : {(dn = 1) ? {(((s |& {remade [_, g, it]}) .#) .> 0) ? {[bad]} : {solid [s, g, it]}} : {expr [s, g, it, w]}});
  (fails o) ? {o} : {
  ((spoilt o) ? {<>} : {(lone = 1) ?? {((settable (un o)) = 0).!}}) ? {[bad]} : {
  ((ss.#) = 1) ? {(shut = 1) ? {after [o, []]} : {o}} : {
  (lone = 1) ? {vetted [o, w]} : {0}; after [o, stmts [rest ss, shut, (lone = 1) ? {g + [h] + (pad o) + [semi]} : {(dn = 1) ? {g + s + [semi]} : {g}}, it, w]]}}}}}};
.run (.ps, .g, .it, .w)^{.shut_ 0; ps & {@shut_ ((_ = semi) ? 1 : 0); 0}; stmts [said ps, shut_, g, it, w]};
.names .f^{(f.^) ? {(f.^) && {_ .1}} : {[]}};
.woven .ns^{(ns &|& [0, 1]) & {((_ .1) = 0) ? {comma} : {_ .0}}};
.bare (.f, .ns)^{((ns.#) = 1) ? {(f.^) = (ns .0)} : {(f.^) = ({} (rest (woven ns)))}};
.enter (.f, .v, .w)^{.ns (names f); .n (ns.#); (climbs f) ? {[bad]} : {
  (n = 0) ? {run [f & {_}, [], v, w]} : {.as (args [v, n]);
  ((bare [f, ns]) ?? {fit-args [as, n]}) ? {vetted [as, w]; run [f & {_}, bind [ns, as], v, w]} : {(rowy v) ? {[bad]} : {(holds v) ? {[bad]} : {ran [[f] + (pad v), []]}}}}}};
.stepped (.f, .v, .w)^{un (enter [f, [v], w])};
.every (.a, .op, .b)^{(((op.#) = 0) ? {(a .0) ~ Code} : {()}) ? {1} : {0}};
.none (.a, .op, .b)^{0};
```
`every` enters each closure that is called, and `none` makes each step as it is
written. Both answer as the call.
```
.plus (.x, .y)^{x + y};
.sums (.law, .r)^{.e (r + 1); (law [e, e]) = 12};
.mapped (.law, .r)^{(r & {_ + law}) = [8, 9]};
.chose (.c, .r)^{c ? {r + 1} : {r + 2}};
.nest (.law, .r)^{r & {.z _; [1, 2] & {_ + (z * law)}}};
.sized (.p, .q)^{(p.#) + (q .1) * 2};
.signed (.p, .q)^{(p |&| q) & (.a, .b)^{a * b}};
.twice {(_ + 1) * 2};
.deep (.n)^{(twice (twice n)) - (plus [n, twice n])};
.fact (.n)^{(n .> 1) ? {n * (fact (n - 1))} : {1}};
; [stepped [sums, [plus, 5], none], stepped [sums, [plus, 5], every], sums [plus, 5]]
# [<>, <>, <>]
; [(stepped [sums, [plus, 4], every]) = (), (sums [plus, 4]) = ()]
# [<>, <>]
; [stepped [mapped, [7, [1, 2]], every], mapped [7, [1, 2]]]
# [<>, <>]
; [stepped [chose, [<>, 5], every], stepped [chose, [[], 5], every], chose [[], 5]]
# [6, 7, 7]
; [stepped [nest, [7, [1, 2]], every], nest [7, [1, 2]]]
# [[[8, 9], [15, 16]], [[8, 9], [15, 16]]]
; [stepped [sized, [[1, 2, 3], [4, 5]], every], sized [[1, 2, 3], [4, 5]]]
# [16, 16]
; [stepped [signed, [[1, 2], [3, 4]], every], signed [[1, 2], [3, 4]]]
# [[3, 8], [3, 8]]
; [stepped [deep, 3, every], deep 3, stepped [fact, 5, every], fact 5]
# [7, 7, 120, 120]
```
What is easy to step wrongly is stepped as it is called: a curry, a list of
three, a line that ends in `;`, a last line that declares, a line with more on
it than one term, nil, and a line that errs. What is not stepped is refused: a
write, a sign, and a name alone.
```
.alike {.f _; .a ([(stepped [f, 4, every])] $! {0}); .b ([f 4] $! {0}); a = b};
; [{(10 -) 2}, {(1 +)}, {(1, 2, 3)}, {[1 +, 2]}, {5;}, {5; .a 1}, {.a 5 + 1; a}, {.a (); [a]}, {(1 / 0); 5}, {.a (1 / 0); 5}, {[1, 2].#}] & {alike _}
# [<>, <>, <>, <>, <>, <>, <>, <>, <>, <>, <>]
; [{.a_ 1; @a_ 2; a_}, {-3}, {1 - -2}, {.a; 3}] & {(stepped [_, 4, every]) === bad}
# [<>, <>, <>, <>]
; [(.x 5)^{x + 1}, (.x <4>)^{x}, (.x)^{_}] & {alike _}
# [<>, <>, <>]
```
It steps through an object's fold too.
```
.Odd {[.odd 0b0; .apply_ {@odd (odd +^ _);}]};
.parity (.p)^{(p | (Odd ())).odd};
.xors (.p, .q)^{(p |&| q) & (.a, .b)^{a +^ b} | 0b};
; [stepped [parity, 0b1101, every], parity 0b1101, stepped [xors, [0b110, 0b011], every], xors [0b110, 0b011]]
# [0b1, 0b1, 0b101, 0b101]
```
## The watcher of rows

`stage` steps a claim with a mark for each row, and its watcher `w` decides each
step that has a mark in it. A row may be zipped with a row, mapped, given bits
or a list on its end, joined to bits, folded by an object, and asked whether it
equals a row that draws on the same rows. A closure that is given a row is
entered. Every other step with a row in it is refused.

Rows that were not given the same rows may end at different places. A zip of
them stops at the shorter, and what was put on its end would meet a place of the
longer, which no call here shows. So such a zip is refused when either has
something on its end. And two rows are equal place by place only when each place
is as wide in the one as in the other, so others are refused.

A fold by an object is a site. `site` keeps the object as the first state, and a
closure that folds this call's places into a state. Two rows that are asked to
be equal are a site too: its state is whether they are equal so far. A step that
holds only laters is itself a later.

`stage` is told whether this call is for the end. There the rows are empty, and
what is put on a row's end is kept. For a place, each row is the one place, and
what is put on its end is left out. It answers the claim's answer, the first
states, the closures that step them, and whether the call is fit: no row is left
in the answer, and every site draws on the same rows.
```
.Seen {[.all _; .new []; .apply_ {.s _; (((all |& {_ = s}) .#) = 0) ? {@all (all + [s]); @new (new + [s])}}]};
.nth (.xs, .i)^{[xs (.0 + i)]};
.mk {((_.#) .> 0) ?? {is-mark (_ .0)}};
.stage (.f, .ps, .end, .most)^{.k_ 0; .ins_ []; .outs_ []; .dr_ []; .vets_ [];
  .site (.first, .fn, .d)^{@ins_ (ins_ + first); @outs_ (outs_ + [fn]); @dr_ (dr_ + [d]); @k_ (k_ + 1); 0};
  .w (.a, .op, .b)^{(((op.#) = 1) ?? {(op .0) === vet}) ? {@vets_ (vets_ + [a]); 0} : {.s (((op.#) .> 0) ? {“” + (op .0)} : {“”}); .A ((mk a) ? 1 : 0); .B ((mk b) ? 1 : 0);
    ((holds a) ? {<>} : {holds b}).! ? {0} : {(k_ .> most) ? {[bad]} : {
    ((rowy a) ? {<>} : {rowy b}).! ? {.l [[ltok, .m^{.x (fw [a, m]); .y (fw [b, m]); un x; un y; go [x, op, y]}]]; @vets_ (vets_ + [[[ltok, .m^{.x (fw [l, m]); ((is-name (un x)) ? {<>} : {(un x) === bad}) ? {[<5>]} : {[0]}}]]]); l} : {
    (s = “”) ? {((A = 0) ? {(a .0) ~ Code} : {()}) ? {1} : {[bad]}} : {
    (A = 0) ? {[bad]} : {.av ((a .0) .1); .d ((a .0) .2);
    (B = 1) ? {.bv ((b .0) .1); .e ((b .0) .2);
      (s = “|&|”) ? {((end = 1) ? {(d = e) ? {<>} : {((av.#) = 0) ?? {(bv.#) = 0}}} : {((av.#) = 1) ?? {(bv.#) = 1}}) ? {[[tok, ev [(pad [av]) + op + (pad [bv]), []], (d = e) ? {d} : {3}]]} : {[bad]}} : {
      ((s = “=”) ? {(d = e) ?? {((end = 1) ? {<>} : {(av.#) = (bv.#)}) ?? {((av ~ Bits) ? 1 : 0) = ((bv ~ Bits) ? 1 : 0)}}} : {()}) ? {.eq ((ev [(pad [av]) + op + (pad [bv]), []]) ? 1 : 0); .k k_;
        .fn .m^{[((((nth [m, k]) .0) = 1) ?? {eq = 1}) ? 1 : 0]};
        site [[1], fn, d]; [[ltok, .m^{[((fn m) .0) = 1]}]]} : {[bad]}}} : {
    (holds b) ? {[bad]} : {
    (s = “&”) ? {(((b .0) ~ Code) ?? {(writes (b .0)).!}) ? {.r (ran [[av] + op + b, []]); (spoilt r) ? {[bad]} : {[[tok, un r, d]]}} : {[bad]}} : {
    (s = “+”) ? {(((b .0) ~ Many) ? {<>} : {(b .0) ~ Bits}) ? {(end = 1) ? {[[tok, ev [[av] + op + b, []], d]]} : {a}} : {[bad]}} : {
    (s = “|”) ? {((b .0) = 0b) ? {[[tok, ev [[av] + op + b, []], d]]} : {((b .0) ~ Many) ? {.k k_;
        .fn .m^{ran [[av] + op + (nth [m, k]), []]};
        site [b, fn, d]; [[ltok, fn]]} : {[bad]}}} : {[bad]}}}}}}}}}}}};
  .marks ((ps |&| [1, 2]) & (.p, .i)^{[tok, (end = 1) ? {0b} : {p}, i]});
  .ns (names f); .out ((((ns.#) = (ps.#)) ?? {((ps.#) .< 3) ?? {(climbs f).!}}) ? {run [f & {_}, bind [ns, marks], [marks], w]} : {[bad]});
  [out, ins_, outs_, (((rowy out) ? {<>} : {((dr_ |& {(_ = (dr_ .0)).!}) .#) .> 0}) ? 0 : 1), vets_]};
.typed .x^{(fails x) ? {()} : {(is-name (un x)) ? {<>} : {((settable (un x)) = 0).!}}};
```
## `rows`

`parts` calls `stage` for the end, and then for each way that a place can be.
Every call must be fit and must meet the same sites, or the claim is refused. `reach`
takes every step from every list of states that was reached, until none is new.
It answers `[X, T]`: X is the claim for a list of states `m`, and T lists every
`m` that is reached. `rows` asks `mini` the one of the other, and answers
`$!.unsettled` where `parts` refused.

A fold that counts reaches a new state at every place, so `reach` would never
end. It stops when more than `Most` lists of states are reached, and the claim
is refused. The claims of `hc/hotel.hc` that `rows` settles reach 16 at most. A
claim is refused too when one call makes more folds than it may, which is `Most`
unless `settle` asks.

It is given the claim and its names as `?~` is, and the types of one place of
each row.
```
.Most 64;
.parted (.claim, .sig, .ts, .most)^{.f (sig ^ claim); .E (stage [f, ts & {0b0}, 1, most]);
  ((E .3) = 1) ? {reached [E, (ways ts) & {stage [f, _, 0, most]}]} : {[]}};
.reached (.E, .Ps)^{.bad_ 0; .n ((E .1) .#);
  .fit ((Ps |& {((_ .3) = 1) ?? {(((_ .2) .#) = n) ?? {(_ .1) = (E .1)}}}) .#);
  .next {(_ &|& Ps) & (.m, .P)^{.new ((P .2) &| {_ m}); (((new.#) = n) ? {((new |& {_ === bad}) .#) .> 0} : {<>}) ? {@bad_ 1; 0} : {0}; new}};
  .reach (.met, .last)^{.more ((next last) | (Seen met)); (((more.new) .#) = 0) ? {met} : {(((more.all) .#) .> Most) ? {@bad_ 1; met} : {reach [more.all, more.new]}}};
  (fit = (Ps.#)) ? {.T (reach [[E .1], [E .1]]); ((bad_ = 1) ? {<>} : {((T |& {.m _; (((E .4) |& {(typed (fw [_, m])) $! {()}}) .#) .> 0}) .#) .> 0}) ? {[]} : {[{un (fw [E .0, m])}, T]}} : {[]}};
.parts (.claim, .sig, .ts)^{parted [claim, sig, ts, Most]};
.rows-of (.claim, .sig, .ts, .most)^{.p (((ts.#) .< 3) ? {parted [claim, sig, ts, most]} : {[]}); (((p.#) = 2) ? {[mini [p .0, (.m), [p .1]]]} : {[$!.unsettled]}) .0};
.rows (.claim, .sig, .ts)^{rows-of [claim, sig, ts, Most]};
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
.Bit <0b0, 0b1>;
.xy (.xs, .ys); .bb [Bit, Bit];
```
Each is asked beside `?~`.
```
.is-walk {(cayley [xs, ys]) = ((xs |&| ys) | (Walk ())).turns};
.is-clifford {(marked [xs, ys]) = ((xs |&| ys) | (Clifford ())).turns};
; [rows [is-walk, xy, bb], is-walk ?~ (.xs Bits, .ys Bits)]
# [<>, <>]
; [rows [is-clifford, xy, bb], is-clifford ?~ (.xs Bits, .ys Bits)]
# [<>, <>]
```
`parts` shows what `rows` asks. `is-walk` has two sites, so a state is a list of
two objects, and six such lists are reached.
```
; .shown (parts [is-walk, xy, bb]); [shown.#, (shown .1).#, (shown .1) & {_ .#}, (shown .1) & {((.m) ^ (shown .0)) _}]
# [2, 6, [2, 2, 2, 2, 2, 2], [<>, <>, <>, <>, <>, <>]]
```
Three claims that are not so. `cayley` is not `Walk` with the rows exchanged, it
is not `marked`'s fold, and it does not commute. `rows` shows a list of states
of which the claim is so, and one of which it is not. `?~` shows rows.
```
.exchanged {(cayley [xs, ys]) = ((ys |&| xs) | (Walk ())).turns};
.mixed {(marked [xs, ys]) = ((xs |&| ys) | (Walk ())).turns};
.commutes {(cayley [xs, ys]) = (cayley [ys, xs])};
; [exchanged, mixed, commutes] & {(rows [_, xy, bb]) = <>}
# [(), (), ()]
; (rows [commutes, xy, bb]) & {(_ .0) & {_ .state}}
# [[[0b0, 0b0, 0b0, 0b0], [0b0, 0b0, 0b0, 0b0]], [[0b1, 0b0, 0b1, 0b1], [0b0, 0b1, 0b1, 0b1]]]
; commutes ?~ (.xs Bits, .ys Bits)
# $!.sometimes...
```
A claim may hold any number of folds, and a fold may be of one row.
```
.four {((cayley [xs, ys]) +^ (marked [xs, ys])) = (((xs |&| ys) | (Walk ())).turns +^ ((xs |&| ys) | (Clifford ())).turns)};
; rows [four, xy, bb]
# <>
; [rows [{((xs | (Odd ())) .odd) = ((xs | (Odd ())) .odd)}, (.xs), [Bit]], (rows [{((xs | (Odd ())) .odd) = 0b0}, (.xs), [Bit]]) = <>]
# [<>, ()]
```
A fold that counts the places has no last state, so its claim is refused.
```
.Len {[.n 0; .apply_ {@n (n + 1);}]};
; rows [{((xs | (Len ())) .n) .< 3}, (.xs), [Bit]]
# $!!.unsettled
```
## Rows made from rows: the laws

The laws of `hc/hotel.hc` make rows from rows before they fold them: a map, a
bit on the end, the halves of a zip. A law is handed over as a value, and is
called by the name it is given. Stepping follows each. These are from
`hc/hotel.hc`, copied.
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
; [rows [{with-identity [cayley, r]}, (.r), [Bit]], {with-identity [cayley, r]} ?~ (.r Bits)]
# [<>, <>]
; [rows [{alone [cayley, r]}, (.r), [Bit]], {alone [cayley, r]} ?~ (.r Bits)]
# [<>, <>]
; [rows [{with-one [cayley, r]}, (.r), [Bit]], {with-one [cayley, r]} ?~ (.r Bits)]
# [<>, <>]
; [rows [{heredity [cayley, xs |&| ys]}, xy, bb], {heredity [cayley, xs |&| ys]} ?~ (.xs Bits, .ys Bits)]
# [<>, <>]
; [rows [{((cayley [r, r]) = 0b0) = (r = (identity r))}, (.r), [Bit]], {((cayley [r, r]) = 0b0) = (r = (identity r))} ?~ (.r Bits)]
# [<>, <>]
```
Two that are not so, and one that is never so. `still` is a law that never
turns, and `marked` does not meet `with-one`.
```
; [rows [{alone [still, r]}, (.r), [Bit]], (rows [{with-one [marked, r]}, (.r), [Bit]]) .#]
# [(), 2]
; {with-one [marked, r]} ?~ (.r Bits)
# $!.sometimes...
.contrary {((cayley [r, r]) = 0b0) = ((cayley [r, r]) = 0b1)};
; [rows [contrary, (.r), [Bit]], contrary ?~ (.r Bits)]
# [(), ()]
```
## Rows place by place

A row that is made from rows and never folded is asked place by place, since two
rows are equal when each place is.
```
.X (.p, .q)^{(p |&| q) & (.a, .b)^{(a = b) ? {0b0} : {0b1}} | 0b};
.N .p^{p & {(_ = 0b0) ? {0b1} : {0b0}} | 0b};
; [rows [{(X [xs, ys]) = (X [ys, xs])}, xy, bb], rows [{(X [N xs, N ys]) = (X [xs, ys])}, xy, bb], rows [{(N (N r)) = r}, (.r), [Bit]]]
# [<>, <>, <>]
; (rows [{(X [xs, ys]) = (N (X [xs, ys]))}, xy, bb]) = <>
# ()
```
## A closure that is held

A closure that names a row is held until it is called. Here one is mapped over a
list, one is mapped with a name of its own, and two are chosen between on an
answer that waits for the states.
```
.pair [identity, older];
.each (.law, .r)^{(pair & {law [_ r, r]}) = (pair & {law [r, _ r]})};
.named (.law, .r)^{([0b0, 0b1] & (.m)^{(law [r, r]) = m}) = ([0b0, 0b1] & {_ = 0b0})};
.either (.law, .r)^{((law [r, r]) = 0b0) ? {(law [identity r, r]) = 0b0} : {(law [r, r]) = 0b1}};
; [rows [{each [cayley, r]}, (.r), [Bit]], (rows [{named [cayley, r]}, (.r), [Bit]]) .#, rows [{either [cayley, r]}, (.r), [Bit]]]
# [<>, 2, <>]
; [{each [cayley, r]} ?~ (.r Bits), ({named [cayley, r]} ?~ (.r Bits)) $! {0b}, {either [cayley, r]} ?~ (.r Bits)]
# [<>, 0b, <>]
```
## An answer that waits

Here a fold's answer waits for the states, and may be nil, an error or a type
when they are known. Each is as the call has it: `?` answers `[]` for nil, and a
case that errs is set aside, though nothing uses what erred. A name that may be
given a type is refused.
```
.One {[.n 0; .apply_ {@n ((_ = 0b1) ? {1} : {0});}]}; .last (.r)^{(r | (One ())).n};
.even (.r)^{(r | (Odd ())).odd = 0b0};
; [(rows [{(<> ? {even r} : {<>}) = <>}, (.r), [Bit]]) .#, rows [{(<> ? {even r} : {5}) = 5}, (.r), [Bit]], (rows [{([<>, ()] & {_ ? {even r} : {5}}) = [[], 5]}, (.r), [Bit]]) .#]
# [2, (), 2]
; [{.y (1 / (last r)); (last r) = 1}, {((.a)^{last r} (1 / (last r))) = 1}, {((.a)^{last r} ((last r) = 0)) = 0}] & {rows [_, (.r), [Bit]]}
# [<>, <>, <>]
; rows [{.t (((last r) = 0) ? {<5>} : {6}); (5 ~ t) = ((last r) = 0)}, (.r), [Bit]]
# $!!.unsettled
; (rows [{(1 / ((last r) - (last r)));}, (.r), [Bit]]) $! {“errs”}
# “errs”
; [{({{{___ .#} 0} 0} r) = 3}, {({{_^ .#} 0} r).# = 1}] & {rows [_, (.r), [Bit]]}
# [$!!.unsettled, $!!.unsettled]
.k 7;
; [rows [{({(last r); k} [.k 1;]) = 7}, (.r), [Bit]], {k} [.k 1;], rows [{({(last r); k} [1, 2]) = 7}, (.r), [Bit]]]
# [$!!.unsettled, 1, <>]
; rows [{(r = r) = ((.a)^{last r} ())}, (.r), [Bit]]
# $!!.unsettled
.sized-by {(_ .#) = 1};
; [(rows [{({<> ? {(last _) = 1} : {1}} r) = <>}, (.r), [Bit]]) .#, rows [{({((last r) = 0) ? {_ + 1} : {_}} (last r)) = 1}, (.r), [Bit]], rows [{{<> ? sized-by} r}, (.r), [Bit]]]
# [2, <>, $!!.unsettled]
; [rows [{.g (.p, .t)^{(5 ~ t) = ((last p) = 0)}; g [r, ((last r) = 0) ? {<5>} : {6}]}, (.r), [Bit]], rows [{[((last r) = 5) .0] = [1]}, (.r), [Bit]]]
# [$!!.unsettled, $!!.unsettled]
```
## What is refused

A row may be used only as the watcher allows. Each of these uses a row in
another way: its count, a comparison with a value, an element, a map by a
closure that keeps a state. Each is unsettled, and none is answered wrongly.
```
.counts (.p, .q)^{(p.#) = (q.#)}; .given (.law, .r)^{(law [r, r]) = 0b0};
; [{given [counts, r]}, {.e r; (e.#) = 0}, {([cayley, counts] & {_ [r, r]}) = [0b0, 0b0]}, {([0, 1] & {(r.#) = _}) = [(), ()]}, {(r & {(r.#) = 1} | 0b) = r}] & {rows [_, (.r), [Bit]]}
# [$!!.unsettled, $!!.unsettled, $!!.unsettled, $!!.unsettled, $!!.unsettled]
; [{([r] & {_ .#}) = [0]}, {((0b1 + r) | (Odd ())).odd = 0b1}, {({_ .#} r) = 0}, {.z_ 0b0; ((r & {.b z_; @z_ 0b1; b} | 0b) | (Odd ())).odd = 0b0}, {(r + 1) = r}] & {rows [_, (.r), [Bit]]}
# [$!!.unsettled, $!!.unsettled, $!!.unsettled, $!!.unsettled, $!!.unsettled]
.sneak (.x, .y)^{((x |&| y) | (Walk ())) .turns +^ (0b0 = y)};
; [{xs = ys}, {(xs +^ ys) = 0b1}, {((cayley [xs, ys]) = 0b0) = ((xs.#) = 0)}, {(cayley [xs, ys]) = (0b0 = ys)}, {[xs, ys] = 0}, {cayley [xs, 0b1]}, {(sneak [xs, ys]) = 0b0}] & {rows [_, xy, bb]}
# [$!!.unsettled, $!!.unsettled, $!!.unsettled, $!!.unsettled, $!!.unsettled, $!!.unsettled, $!!.unsettled]
```
A zip stops at the shorter row, so a fold of `xs` alone may see more places than
a fold of `xs` zipped with `ys`. A claim whose folds draw on different rows is
refused. So is a claim that compares two rows and folds them too.
```
.First {[.seen 0b0; .apply_ (.i, .j)^{@seen (seen +| i);}]};
.Left {[.odd 0b0; .apply_ (.i, .j)^{@odd (odd +^ i);}]};
; [{((xs | (Odd ())) .odd) = (((xs |&| ys) | (First ())) .seen)}, {((xs | (Odd ())).odd) = (((xs |&| ys) | (Left ())).odd)}, {(xs = ys) = ((((xs |&| ys) | (Odd ())) .odd) = 0b1)}] & {rows [_, xy, bb]}
# [$!!.unsettled, $!!.unsettled, $!!.unsettled]
```
There are two rows at most. A third is refused, and is not looked for outside
the claim.
```
.zs 1;
; [rows [{zs = 1}, (.xs, .ys, .zs), [Bit, Bit, Bit]], ((.xs, .ys, .zs)^{zs = 1}) [0b, 0b, 0b]]
# [$!!.unsettled, ()]
```
Where the two rows end at different places, what was put on the end of the
shorter meets the longer. These are so of rows of one length, and not of all.
```
.ended {((xs + 0b0) |&| ys) = (xs |&| (ys + 0b0))};
.folded {(((xs + 0b1) |&| ys) | (Left ())).odd = (((xs |&| ys) | (Left ())).odd)};
; [ended, folded] & {[rows [_, xy, bb], (((.xs, .ys) ^ _) [0b, 0b0])]}
# [[$!!.unsettled, ()], [$!!.unsettled, ()]]
; rows [{((r + 0b0) |&| (r + 0b1)) = ((r + 0b0) |&| (r + 0b0))}, (.r), [Bit]]
# ()
; rows [{(((xs |&| ys) + [[0b1, 0b1]]) | (Left ())).odd = ((((xs |&| ys) | (Left ())).odd) +^ 0b1)}, xy, bb]
# <>
```
Two rows may be equal though their places are not as wide. A map that keeps a
state, and a claim that writes, are refused, and the last line is the claim.
```
.wide {((r & {(_ = 0b0) ? {0b0} : {0b00}} | 0b) = (r & {(_ = 0b0) ? {0b00} : {0b0}} | 0b)) = (r = (r & {0b} | 0b))};
.z_ 0b0; .flip {.b z_; @z_ (b +^ 0b1); b};
; [rows [wide, (.r), [Bit]], ((.r) ^ wide) 0b01]
# [$!!.unsettled, ()]
; [{((r & flip | 0b) | (Odd ())).odd = 0b0}, {.a_ 0b0; @a_ 0b1; (r = r) = (a_ = 0b0)}] & {rows [_, (.r), [Bit]]}
# [$!!.unsettled, $!!.unsettled]
; [rows [{(r = r);}, (.r), [Bit]], rows [{.n ((r | (Odd ())).odd); ((10 -) 2) = 20}, (.r), [Bit]], rows [{.n ((r | (Odd ())).odd); ((10 -) 2) = 8}, (.r), [Bit]]]
# [(), (), <>]
```
A closure may count its calls though the claim makes it, and then the claim is
the same each time that it is called. Here `once` makes one that answers `0b1`
the first time, and then `0b0`. It is used in a map, on a fold's answer, in a
fold, and by a line that is made again. All are refused.
```
.once {.c_ 0; {@c_ (c_ + 1); (c_ = 1) ? {0b1} : {0b0}}};
.Told {.f _; [.s 0b0; .apply_ {@s (f _);}]};
.counting [{(r & (once ())) = (r & {0b1})}, {.i (once ()); (i (even r)) = 0b1}, {((r | (Told (once ()))).s) = ((r | (Told {0b1})).s)}, {.o [once ()] + [0]; .a (.q 1; (o .0) q); .b (.q 1; (o .0) q); (r = r) = (a = b)}];
; counting & {rows [_, (.r), [Bit]]}
# [$!!.unsettled, $!!.unsettled, $!!.unsettled, $!!.unsettled]
; counting & {((.r) ^ _) 0b00}
# [(), <>, (), ()]
```
What a fold answers cannot be used with a row. In `leak`, a fold's answer `e` is
used in a map of the same rows. The claim is so of some rows and not of others,
and `rows` refuses it (spec a36/08d, section 5).
```
.Pre {[.p 0b0; .acc 0b0; .apply_ (.x, .y)^{.np (p +^ x); @p np; @acc (acc +^ (y +^ np))}]};
.Q {[.p 0b0; .acc 0b0; .o 0b0; .apply_ (.x, .y)^{.np (p +^ x); .na (acc +^ (y +^ np)); @p np; @acc na; @o (o +^ (x +^ na))}]};
.leak (.xs, .ys)^{.e (((xs |&| ys) | (Pre ())) .acc); ((((xs |&| ys) & (.a, .b)^{a +^ e}) | (Odd ())) .odd) = (((xs |&| ys) | (Q ())) .o)};
; [leak [[0b1, 0b1], [0b0, 0b0]], leak [[0b1, 0b0], [0b0, 0b0]], rows [{leak [xs, ys]}, xy, bb]]
# [<>, (), $!!.unsettled]
```
A closure that is chosen by a call is followed, and so is a row that is only
handed on. A map to more than one bit is followed too.
```
.chosen {cayley}; .handed (.p)^{p};
.Ones {[.seen 0b0; .apply_ {@seen ((_ = 0b1) ? {0b1} : {seen})}]};
; [(rows [{((chosen 0) [r, r]) = 0b0}, (.r), [Bit]]) .#, rows [{((chosen 0) [r, r]) = ((chosen 1) [r, r])}, (.r), [Bit]], rows [{(handed r) = (handed r)}, (.r), [Bit]], (rows [{((r & {0b11} | 0b) | (Ones ())).seen = 0b0}, (.r), [Bit]]) .#]
# [2, <>, <>, 2]
```
## One thing to ask

`settle` is given a claim, its names, and their types, and chooses. Where every
type lists all its values, it asks `mini`, unless they may be taken together in
more than `Cases` ways. Where every name is a row of bits, it asks `rows`, unless
the claim makes more than `Folds` folds. `rows` takes some seconds for those.
Otherwise it answers `$!.unsettled`, as `?~` does.

`?~` asks `settle` before anything else (spec a36/10). Where `settle` answers
`<>` or `()`, that is the answer of `?~`. So the two agree above wherever
`settle` has an answer, and where it has none `?~` goes on to ask its own rules.

Each branch answers in a list, which is opened at the end, since `?` answers
`[]` for a branch that answers nil.
```
.Cases 1024; .Folds 8; .cases .ts^{(ts & {.t [_]; ((t .0) & {_}).#}) | 1};
.settle (.claim, .sig, .ts)^{((sure ts) ? {((cases ts) .> Cases) ? {[$!.unsettled]} : {[mini [claim, sig, ts]]}} : {
  ((((ts |& {(_ = Bits).!}) .#) = 0) ? {[rows-of [claim, sig, ts & {Bit}, Folds]]} : {[$!.unsettled]})}) .0};
.bs [Bits, Bits];
; [settle [{s = s.!.!}, (.s), [Contrast]], settle [{s = s.!}, (.s), [Contrast]], settle [{(k + l) = (l + k)}, (.k, .l), [Loose, Loose]]]
# [<>, (), <>]
; [settle [{b = b.!.!}, (.b), [Bit0]], {b = b.!.!} ?~ (.b Bit0), settle [{b = b.!}, (.b), [Bit0]], {b = b.!} ?~ (.b Bit0)]
# [<>, <>, (), ()]
; [settle [{a = b}, (.a, .b), [Bit0, Bit0]], ({a = b} ?~ (.a Bit0, .b Bit0)) $! {0b}]
# [[[0b0, 0b0], [0b0, 0b1]], 0b]
; [settle [is-walk, xy, bs], settle [is-clifford, xy, bs], (settle [commutes, xy, bs]) .#, settle [{alone [cayley, r]}, (.r), [Bits]]]
# [<>, <>, 2, <>]
; [settle [{xs = ys}, xy, bs], settle [{s = 1}, (.s, .r), [Contrast, Bits]], settle [{1 = 2}, (.a), [Law]]] & {(_ = 0) $! {0b}}
# [0b, 0b, 0b]
```
Four names of six values each may be taken in 1296 ways, which is more than
`settle` asks, and `mini` may still be asked.
```
.Die <1, 2, 3, 4, 5, 6>; .dice [Die, Die, Die, Die]; .pips (.a, .b, .c, .d);
; [cases two, cases dice, settle [{(a + b) = (b + a)}, pips, dice], mini [{(a + b) = (b + a)}, pips, dice]]
# [4, 1296, $!!.unsettled, <>]
```
A claim of eight folds is asked, and one of ten is not. `rows` may still be asked.
```
.parity-of {(_ | (Odd ())).odd};
.even-folds {((parity-of r) +^ (parity-of r) +^ (parity-of r) +^ (parity-of r) +^ (parity-of r) +^ (parity-of r) +^ (parity-of r) +^ (parity-of r)) = 0b0};
.more-folds {((parity-of r) +^ (parity-of r) +^ (parity-of r) +^ (parity-of r) +^ (parity-of r) +^ (parity-of r) +^ (parity-of r) +^ (parity-of r) +^ (parity-of r) +^ (parity-of r)) = 0b0};
; [settle [even-folds, (.r), [Bits]], settle [more-folds, (.r), [Bits]], rows [more-folds, (.r), [Bit]]]
# [<>, $!!.unsettled, <>]
```
Nil is a value that a type may list.
```
.Maybe <(), 1>;
; [settle [{s = ()}, (.s), [Maybe]], settle [{[s, t].# = 2}, (.s, .t), [Maybe, Maybe]], settle [{s = t}, (.s, .t), [Maybe, Maybe]]]
# [[[()], [1]], <>, [[(), ()], [(), 1]]]
; [mini [{_ = ()}, (.x), [<()>]], mini [{_ = [()]}, (.x), [<()>]]]
# [<>, ()]
; [{s = ()} ?~ (.s Maybe), {[s, t].# = 2} ?~ (.s Maybe, .t Maybe)]
# [$!.sometimes { s = () } <> (.s ()) () (.s 1), <>]
```
## What it does not do yet

`mini` cannot be asked of a row or a list of any length. `rows` takes one row or
two, of single bits, and refuses a claim whose states have no end, as in a fold
that counts. What a fold answers cannot be used with a row. What a
constructor makes, `<^C>`, is not taken: a signature does not hand over the
types of its names.

A walk of a closure does not hand out its return contract, `^^`, so a step does
not check it and `rows` may say that a claim is so where a call is refused. `?~`
does not take its answer there.
```
.bound ((.r)^{r = r}^^<5>);
; [rows [bound, (.r), [Bit]], (bound 0b1) $! {“refused”}]
# [<>, “refused”]
; bound ?~ (.r Bits)
# $!.unsettled...
```
A case that errors is set aside, so this is "never", of the six cases that do
not divide by zero. `?~` does not settle it.
```
; mini [{(1 / (k - l)) = 0}, (.k Loose, .l Loose), [Loose, Loose]]
# ()
; mini [{(1 / (k - k)) = 0}, (.k Loose), [Loose]]
# $!.division-by-zero...
