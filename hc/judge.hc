#!/usr/bin/env hc
```
# The judge: a question answered from Invariants

A question is a closure that compares two things. The judge never calls it
and gives no name a value. It reads the question's words, asks what each
name was declared to be, reads the Invariants of that type, and answers:

- `<>` when it is always so,
- `()` when it is never so,
- `$!!.unsettled` when the Invariants do not settle it, and
- `$!!.unreadable` when the judge cannot read the question.

An error is neither yes nor no, so no program takes "not settled" for
either.

A type states its Invariants under two names (State 003.04). `.?+` holds
what is always so, and `.?-` holds what is never so.
```
; .a <?:>;
; [<?:>.?+, <?:>.?-]
# [{ _ = -(- _) }, { _ = -_ }]
.fails (.xs, .test)^{(xs &| {(test _) ? {[]} : {[1]}}).#};
```
## 1. Reading words

Three words are taken from closures, so that they can be recognized. `mark`
is the word that asks for a declared type.
```
.words {_ & {_}};
.minus ((words {-a}) .0);
.equals ((words {a = a}) .1);
.mark ((words {a .<^>}) .1);
.one-word {.w _; (w & {_}) = [w]};
.flat {.w _; (one-word w) ? {[w]} : {(w & {_}) &| {flat _}}};
.has (.ws, .w)^{((ws &| {(_ = w) ? {[1]}}).#) .> 0};
.cut (.ws, .w)^{.z (ws |&| (ws.#)); .d ((z &| {((_ .0) = w) ? {[_ .1]}}) .0);
  [z &| {((_ .1) .> d) ? {[_ .0]}}, z &| {((_ .1) .< d) ? {[_ .0]}}]};
```
A side of a comparison is one name behind some number of minuses. Two sides
about one name differ by a gap: how many more minuses one has.
```
.count {((_ &| {flat _}) &| {(_ = minus) ? {[1]}}).#};
.names {(_ &| {flat _}) &| {(_ = minus) ? {[]} : {[_]}}};
.gap (.p, .q)^{(p .> q) ? {(p - q).#} : {(q - p).#}};
.gap-of {.s (cut [_, equals]); gap [count (s .0), count (s .1)]};
; [gap-of (words {a = a}), gap-of (words {a = -a}), gap-of (words {-(-a) = -(-(-(-(-a))))})]
# [0, 1, 3]
```
`plain` asks whether words compare two such sides. `nested` asks whether
they compare two plain comparisons.
```
.asks {((_ &| {flat _}) &| {(_ = equals) ? {[1]}}).#};
.side-of {((names _).#) = 1};
.plain {.ws _; (has [ws, equals]) ? {((asks ws) = 1) ? {.s (cut [ws, equals]); (side-of (s .0)) ? {side-of (s .1)}}}};
.inner {(_ .0) & {_}};
.nested {.ws _; (has [ws, equals]) ? {.s (cut [ws, equals]);
  ([(s .0).#, (s .1).#] = [1, 1]) ? {(plain (inner (s .0))) ? {plain (inner (s .1))}}}};
; [plain (words {a = -b}), plain (words {a + b = b}), plain (words {-a}), nested (words {(a = b) = (-a = -b)})]
# [<>, (), (), <>]
```
## 2. Reading Invariants

`always` and `never` list what a type holds under each name, and nothing
when it holds none, which is what `none` answers for a name that is missing. One name may hold one law or a list of them.
```
.none {(($# ~ <$!.name-missing, $!.schema-missing>) .!) ? {$#.!} : {[]}};
.each {.ws (words _); (has [ws, equals]) ? {[ws]} : {ws & {words _}}};
.always {each ((_ .?+) $! none)};
.never {each ((_ .?-) $! none)};
```
The judge uses a law that compares a thing with its own opposites. Each is
kept as its gap, and its answer. It passes over any other law.
```
.own {.ws _; (plain ws) ? {.s (cut [ws, equals]); (names (s .0)) = (names (s .1))}};
.gaps (.held, .answer)^{held &| {(own _) ? {[[gap-of _, answer]]}}};
.laws-of {(gaps [always _, <>]) + (gaps [never _, ()])};
; laws-of <?:>
# [[2, <>], [1, ()]]
```
Other types, for comparison. A list of values states no Invariant, and
neither does a test, until one is declared.
```
.Side <0b0, 0b1>;
.Bit <.?+ (?:.?+); .?- (?:.?-); 0b0, 0b1>;
.Even <{(_ %% 2) = 0}>;
.Back <.?+ {_ = -(-_)};>;
.Away <.?- {_ = -_};>;
.Quarter <.?+ {_ = -(-(-(-_)))};>;
.Both <.?+ [{_ = -(-_)}, {_ = -(-(-(-_)))}];>;
; [Side, Bit, Even, Back, Away, Quarter, Both] & {laws-of _}
# [[], [[2, <>], [1, ()]], [], [[2, <>]], [[1, ()]], [[4, <>]], [[2, <>], [4, <>]]]
```
## 3. Settling a gap from the laws

A finding is a list. It holds the answer, or nothing when the laws do not
settle one. No gap is always so. A gap that a law names has that law's
answer. A gap larger than one that is always so is as good as the gap that
is left.
```
.exact (.laws, .d)^{laws &| {((_ .0) = d) ? {[_ .1]}}};
.steps (.laws, .d)^{laws &| {((_ .1) = <>) ? {((_ .0) .> 0) ? {(d .>= (_ .0)) ? {[_ .0]}}}}};
.step (.laws, .d)^{.s (steps [laws, d]); (s = []) ? {[]} : {settle [laws, (d - (s .0)).#]}};
.settle (.laws, .d)^{(d = 0) ? {[<>]} : {.e (exact [laws, d]); (e = []) ? {step [laws, d]} : {[e .0]}}};
; [0, 1, 2, 3, 4] & {settle [laws-of <?:>, _]}
# [[<>], [()], [<>], [()], [<>]]
; [0, 1, 2] & {settle [laws-of Side, _]}
# [[<>], [], []]
```
## 4. What each name was declared to be

A holder is asked about a word. The word and the mark are folded from the
holder, which reads as the holder, the name, and `.<^>`. Folded from `()`,
a word is read where it was written.
```
.type-of (.h, .w)^{[w, mark] | h};
.all-names {((words _) &| {flat _}) &| {(_ = minus) ? {[]} : {(_ = equals) ? {[]} : {[_]}}}};
```
A question about several names may use only the laws that hold of them all.
```
.shared {.ls _; (ls .0) &| {.l _; ((ls &| {(l ~ _) ? {[]} : {[1]}}) = []) ? {[l]}}};
.laws-for (.h, .w)^{laws-of ((type-of [h, w]) $! none)};
.declared (.h, .q)^{shared ((all-names q) & {laws-for [h, _]})};
```
A question with a signature is its own holder. Any other is asked about in
the scope it was written in.
```
.holder {.q _; (q.^) ? {q}};
; .a <?:>; .b Back;
; [declared [(), {a = -a}], declared [(), {a = b}], declared [(), {nosuch = a}]]
# [[[2, <>], [1, ()]], [[2, <>]], []]
```
## 5. The judge
```
.parity {((_ %% 2) = 1) ? {0b1} : {0b0}};
.shifted (.cl, .cr)^{(cl .> 0) ? {0b1} : {(cr .> 1) ? {0b1} : {0b0}}};
.form (.laws, .ws)^{
  .s (cut [ws, equals]); .l (s .0); .r (s .1);
  .nl (names l); .nr (names r); .cl (count l); .cr (count r);
  (nl = nr) ? {[settle [laws, gap [cl, cr]], nl, 0b0, 0b0]} : {[[], nl + nr, parity (cl + cr), shifted [cl, cr]]}
};
.same-names (.x, .y)^{((x &| {(_ ~ y) ? {[]} : {[_]}}) = []) ? {(y &| {(_ ~ x) ? {[]} : {[_]}}) = []}};
.back-given {[2, <>] ~ _};
.agree (.laws, .f, .g)^{(((f .3) +| (g .3)) = 0b0) ? {[<>]} : {(back-given laws) ? {[<>]} : {[]}}};
.by-parity (.laws, .f, .g)^{((f .2) = (g .2)) ? {agree [laws, f, g]} : {[]}};
.both-open (.laws, .f, .g)^{(same-names [f .1, g .1]) ? {by-parity [laws, f, g]} : {[]}};
.compare (.laws, .f, .g)^{
  ((f .0) = []) ? {((g .0) = []) ? {both-open [laws, f, g]} : {[]}} : {((g .0) = []) ? {[]} : {[(f .0) = (g .0)]}}
};
.find (.laws, .ws)^{(plain ws) ? {(form [laws, ws]) .0} : {
  .s (cut [ws, equals]); compare [laws, form [laws, inner (s .0)], form [laws, inner (s .1)]]
}};
.answer {(_ = []) ? {$!!.unsettled} : {_ .0}};
.readable {(plain _) ? {<>} : {nested _}};
```
`judge` is given a question and nothing else. `judge-in` is also given the
holder that declares the names.
```
.judge-in (.h, .q)^{.ws (words q); answer ((readable ws) ? {find [declared [h, q], ws]} : {[$!!.unreadable]})};
.judge {.q _; judge-in [holder q, q]};
```
## 6. The three questions, by the type of `a`

`a` was declared a Contrast, `<?:>`, at the top of this file, and has no
value.
```
; a
# $!.name-unset .a
; [judge {a = a}, judge {a = -a}, judge {a = -(-a)}]
# [<>, (), <>]
```
A signature can declare the name instead. The same three questions, with
`a` declared as other things. `Bit` borrows its Invariants from `?:`, and
`Side` states none.
```
; [judge (.a Bit)^{a = a}, judge (.a Bit)^{a = -a}, judge (.a Bit)^{a = -(-a)}]
# [<>, (), <>]
; [judge (.a Side)^{a = a}, judge (.a Side)^{a = -a}, judge (.a Side)^{a = -(-a)}]
# [<>, $!!.unsettled, $!!.unsettled]
; [judge (.a Back)^{a = a}, judge (.a Back)^{a = -a}, judge (.a Back)^{a = -(-a)}]
# [<>, $!!.unsettled, <>]
; [judge (.a Away)^{a = a}, judge (.a Away)^{a = -a}, judge (.a Away)^{a = -(-a)}]
# [<>, (), $!!.unsettled]
```
So does an object that a question is asked of.
```
; .held [.a <?:>;]; [judge-in [held, {a = a}], judge-in [held, {a = -a}]]
# [<>, ()]
```
A type with another law. Four opposites bring the thing back, and two are
not said to.
```
; [judge (.a Quarter)^{a = -(-a)}, judge (.a Quarter)^{a = -(-(-(-a)))}, judge (.a Quarter)^{-(-a) = -(-(-(-(-(-(-(-a)))))))}]
# [$!!.unsettled, <>, $!!.unsettled]
```
A gap of three, by each type.
```
; [judge (.a <?:>)^{a = -(-(-a))}, judge (.a Back)^{a = -(-(-a))}, judge (.a Away)^{a = -(-(-a))}]
# [(), $!!.unsettled, $!!.unsettled]
```
## 7. Two names
```
; [judge (.a <?:>, .b <?:>)^{a = b}, judge (.a <?:>, .b <?:>)^{(a = b) = (-a = -b)}, judge (.a <?:>, .b <?:>)^{(b = a) = (b = -a)}]
# [$!!.unsettled, <>, $!!.unsettled]
```
Names of different types are judged by the laws they share. `Back` shares
with `?:` what this question needs, and `Side` shares nothing.
```
; [judge (.a <?:>, .b Back)^{(a = b) = (-a = -b)}, judge (.a <?:>, .b Side)^{(a = b) = (-a = -b)}, judge (.a Away, .b Away)^{(a = b) = (-a = -b)}]
# [<>, $!!.unsettled, $!!.unsettled]
```
A question may be more than the judge can read. It says so, and does not
guess.
```
; [judge {-a}, judge {a + a = a}, judge {-a + a = a + -a}]
# [$!!.unreadable, $!!.unreadable, $!!.unreadable]
```
## 8. The same Invariants guard the members

What the judge reads is also what admits a value. So what it says of a type
holds of every value the type admits, and a value that would break it is
refused.
```
.never-own (.a <?:>)^{a = -a};
.seen {.xs _; ((xs &| {(_ = <>) ? {[]} : {[1]}}) = []) ? {[<>]} : {((xs &| {(_ = ()) ? {[]} : {[1]}}) = []) ? {[()]} : {[]}}};
; [judge never-own, seen ([1, -1, 7] & never-own), fails [[0], {(never-own _) = ()}]]
# [(), [()], 1]
```
A list that states a false Invariant refuses its own value.
```
.Wrong <.?+ {_ = 0b0}; 0b0, 0b1>;
; [0b0, 0b1] & {_ ~ Wrong}
# [<>, ()]
