#!/usr/bin/env hc
```
# The judge: a question answered from the laws of a declared type

A question is a closure. The judge never calls it and gives no name a
value. It reads the question's words, asks what each name was declared
to be, reads that type's own test as words, and answers from the laws it
finds there: "always", "never" or "open" (State 002.09c to 002.09e).
```
.fails (.xs, .test)^{(xs &| {(test _) ? {[]} : {[1]}}).#};
```
## 1. Reading words

As in 002.09c. Four words are taken from closures, so that they can be
recognized. `mark` is the word that asks for a declared type.
```
.words {_ & {_}};
.minus ((words {-a}) .0);
.equals ((words {a = a}) .1);
.then ((words {a ? {a}}) .1);
.mark ((words {a .<^>}) .1);
.one-word {.w _; (w & {_}) = [w]};
.flat {.w _; (one-word w) ? {[w]} : {(w & {_}) &| {flat _}}};
.has (.ws, .w)^{((ws &| {(_ = w) ? {[1]}}).#) .> 0};
.cut (.ws, .w)^{.z (ws |&| (ws.#)); .d ((z &| {((_ .0) = w) ? {[_ .1]}}) .0);
  [z &| {((_ .1) .> d) ? {[_ .0]}}, z &| {((_ .1) .< d) ? {[_ .0]}}]};
.count {((_ &| {flat _}) &| {(_ = minus) ? {[1]}}).#};
.names {(_ &| {flat _}) &| {(_ = minus) ? {[]} : {[_]}}};
.gap (.p, .q)^{(p .> q) ? {(p - q).#} : {(q - p).#}};
.gap-of {.s (cut [_, equals]); gap [count (s .0), count (s .1)]};
```
## 2. A type's test, read as laws

A type made from a test holds the test as its one element, and the test
is a closure. So its words can be read.
```
.Contrast <{(_ = -(-_)) ? {(_ = -_) = ()}}>;
; “” (words ((Contrast & {_}) .0))
# “[(_ = -(- _)), ?, { (_ = -_) = () }]”
```
A law is a question with its answer. A question that the test asserts
is a law that answers "always". A question that the test compares with
nil is a law that answers "never". `?` joins two laws. Each law is kept
as the gap between its two counts, and its answer.
```
.same-name (.l, .r)^{((names l) = (names r)) ? {((names l).#) = 1}};
.denied (.l, .r)^{((r.#) = 1) ? {((r .0) = ()) ? {has [(l .0) & {_}, equals]}}};
.asserted (.ws)^{.s (cut [ws, equals]); (same-name [s .0, s .1]) ? {[[gap-of ws, “always”]]} : {[]}};
.plain (.ws)^{.s (cut [ws, equals]); (denied [s .0, s .1]) ? {[[gap-of ((s .0 .0) & {_}), “never”]]} : {asserted ws}};
.one-law (.ws)^{(has [ws, equals]) ? {plain ws} : {[]}};
.read (.ws)^{(has [ws, then]) ? {.s (cut [ws, then]); (read ((s .0 .0) & {_})) + (read ((s .1 .0) & {_}))} : {one-law ws}};
.laws-of {(_ & {_}) &| {read (_ & {_})}};
; “” (laws-of Contrast)
# “[[2, “always”], [1, “never”]]”
```
Other types, for comparison. A written list states no law. Neither does
a test about something else.
```
.Bit <0b0, 0b1>;
.Even <{(_ %% 2) = 0}>;
.Back <{_ = -(-_)}>;
.Away <{(_ = -_) = ()}>;
.Quarter <{_ = -(-(-(-_)))}>;
; “” [laws-of Bit, laws-of Even, laws-of Back, laws-of Away, laws-of Quarter]
# “[[], [], [[2, “always”]], [[1, “never”]], [[4, “always”]]]”
```
## 3. Settling a gap from the laws

No gap is always. A gap that a law names has that law's answer. A gap
larger than an "always" law is as good as the gap that is left.
```
.exact (.laws, .d)^{laws &| {((_ .0) = d) ? {[_ .1]}}};
.steps (.laws, .d)^{laws &| {((_ .1) = “always”) ? {((_ .0) .> 0) ? {(d .>= (_ .0)) ? {[_ .0]}}}}};
.step (.laws, .d)^{.s (steps [laws, d]); (s = []) ? {“open”} : {settle [laws, (d - (s .0)).#]}};
.settle (.laws, .d)^{(d = 0) ? {“always”} : {.e (exact [laws, d]); (e = []) ? {step [laws, d]} : {e .0}}};
; “” ([0, 1, 2, 3, 4] & {settle [laws-of Contrast, _]})
# “[“always”, “never”, “always”, “never”, “always”]”
```
## 4. What each name was declared to be

A holder is asked about a word. The word and the mark are folded from
the holder, which reads as the holder, the name, and `.<^>`. A closure
with a signature is its own holder. A plain closure declares nothing.
```
.type-of (.h, .w)^{[w, mark] | h};
.all-names {((words _) &| {flat _}) &| {(_ = minus) ? {[]} : {(_ = equals) ? {[]} : {[_]}}}};
.types (.h, .q)^{(all-names q) & {type-of [h, _]}};
.one-type {.ts _; (ts &| {(_ = (ts .0)) ? {[]} : {[1]}}) = []};
.declared (.h, .q)^{.ts (types [h, q]); (one-type ts) ? {laws-of (ts .0)} : {[]}};
.laws-for {.q _; ((q.^) = ()) ? {[]} : {declared [q, q]}};
; “” [laws-for (.a Contrast)^{a = -a}, laws-for (.a Bit)^{a = -a}, laws-for {a = -a}]
# “[[[2, “always”], [1, “never”]], [], []]”
```
## 5. The judge

It is given a question and nothing else.
```
.parity {((_ %% 2) = 1) ? {0b1} : {0b0}};
.shifted (.cl, .cr)^{(cl .> 0) ? {0b1} : {(cr .> 1) ? {0b1} : {0b0}}};
.form (.laws, .ws)^{
  .s (cut [ws, equals]); .l (s .0); .r (s .1);
  .nl (names l); .nr (names r); .cl (count l); .cr (count r);
  (nl = nr) ? {[settle [laws, gap [cl, cr]], nl, 0b0, 0b0]} : {[“open”, nl + nr, parity (cl + cr), shifted [cl, cr]]}
};
.same-names (.x, .y)^{((x &| {(_ ~ y) ? {[]} : {[_]}}) = []) ? {(y &| {(_ ~ x) ? {[]} : {[_]}}) = []}};
.back-given {((_ &| {(_ = [2, “always”]) ? {[1]}}).#) .> 0};
.agree (.laws, .f, .g)^{(((f .3) +| (g .3)) = 0b0) ? {“always”} : {(back-given laws) ? {“always”} : {“open”}}};
.by-parity (.laws, .f, .g)^{((f .2) = (g .2)) ? {agree [laws, f, g]} : {“open”}};
.both-open (.laws, .f, .g)^{(same-names [f .1, g .1]) ? {by-parity [laws, f, g]} : {“open”}};
.settled (.f, .g)^{((g .0) = “open”) ? {“open”} : {((f .0) = (g .0)) ? {“always”} : {“never”}}};
.compare (.laws, .f, .g)^{((f .0) = “open”) ? {((g .0) = “open”) ? {both-open [laws, f, g]} : {“open”}} : {settled [f, g]}};
.asks {((_ &| {flat _}) &| {(_ = equals) ? {[1]}}) = [1]};
.inner {(_ .0) & {_}};
.judge-with (.laws, .ws)^{
  .s (cut [ws, equals]); .l (s .0); .r (s .1);
  (asks l) ? {compare [laws, form [laws, inner l], form [laws, inner r]]} : {(form [laws, ws]) .0}
};
.judge {.q _; judge-with [laws-for q, words q]};
.judge-in (.h, .q)^{judge-with [declared [h, q], words q]};
```
## 6. The three questions, by the type of `a`
```
; “” [judge (.a Contrast)^{a = a}, judge (.a Contrast)^{a = -a}, judge (.a Contrast)^{a = -(-a)}]
# “[“always”, “never”, “always”]”
```
The same three questions, with `a` declared as other things.
```
; “” [judge (.a Bit)^{a = a}, judge (.a Bit)^{a = -a}, judge (.a Bit)^{a = -(-a)}]
# “[“always”, “open”, “open”]”
; “” [judge (.a Back)^{a = a}, judge (.a Back)^{a = -a}, judge (.a Back)^{a = -(-a)}]
# “[“always”, “open”, “always”]”
; “” [judge (.a Away)^{a = a}, judge (.a Away)^{a = -a}, judge (.a Away)^{a = -(-a)}]
# “[“always”, “never”, “open”]”
; “” [judge {a = a}, judge {a = -a}, judge {a = -(-a)}]
# “[“always”, “open”, “open”]”
```
A type with another law. Four opposites bring the thing back, and two
are not said to.
```
; “” [judge (.a Quarter)^{a = -(-a)}, judge (.a Quarter)^{a = -(-(-(-a)))}, judge (.a Quarter)^{-(-a) = -(-(-(-(-(-(-(-a)))))))}]
# “[“open”, “always”, “open”]”
```
A gap of three, by each type.
```
; “” [judge (.a Contrast)^{a = -(-(-a))}, judge (.a Back)^{a = -(-(-a))}, judge (.a Away)^{a = -(-(-a))}]
# “[“never”, “open”, “open”]”
```
## 7. Two names
```
; “” [judge (.a Contrast, .b Contrast)^{a = b}, judge (.a Contrast, .b Contrast)^{(a = b) = (-a = -b)}, judge (.a Contrast, .b Contrast)^{(b = a) = (b = -a)}]
# “[“open”, “always”, “open”]”
```
Two names of different types share no laws.
```
; “” [judge (.a Contrast, .b Bit)^{(a = b) = (-a = -b)}, judge (.a Away, .b Away)^{(a = b) = (-a = -b)}]
# “[“open”, “open”]”
```
## 8. The same test guards the members

The law the judge reads is the test that admits a value. So what the
judge says of the type holds of every value the type admits, and the
value that would break it is refused.
```
.never-own (.a Contrast)^{a = -a};
.seen {.xs _; ((xs &| {(_ = <>) ? {[]} : {[1]}}) = []) ? {“always”} : {((xs &| {(_ = ()) ? {[]} : {[1]}}) = []) ? {“never”} : {“mixed”}}};
; “” [judge never-own, seen ([1, -1, 7] & never-own), fails [[0], {(never-own _) = ()}]]
# “[“never”, “never”, 1]”
