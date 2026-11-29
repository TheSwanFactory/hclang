#!/usr/bin/env hc
```
Apply and iterate: the decisions, and the corpus that holds them (#368)

`apply-tutorial.md` states the model. This file states the decisions behind it
and pins each one to an expectation, so a claim cannot quietly rot into prose.
The tutorial explains behavior and carries no argument; the argument lives here.

The model is implemented, so almost every expectation below is now an executable
assertion rather than a promise. The file that recorded v0.14.0's reversed
operator roles example by example was this one, and it has been replaced rather
than kept beside its own correction; git history holds it.

How to read. An expectation prefixed with `$!.unimplemented` is a promise:
HCTest reports it without failing the suite, and fails deliberately if the
behavior arrives while the marker remains. An expectation without that prefix is
an invariant these decisions must not break. This file runs in
`deno task test:doc`.

This file owns apply and iteration only. The wider property model — visibility,
schemas, handles, equality planes, and what a declaration does beyond writing a
property — was worked out in the a11.1 to a11.4 notes, which have been removed
now that their conclusions live here and in `spec/a11`. Those parts of the model
that iteration does not touch are therefore unspecified rather than settled, and
the notes are in git history.

Five decisions below were taken after those notes and reverse them. They are
collected at the end under what diverges, so a reader who remembers the earlier
design is corrected rather than left to notice.

## Application is the one verb

What a family answers when applied is the whole of its behavior. Every decision
below rests on these
```
; “a” “b”
# “ab”
; “” “h”
# “h”
; 2 3
# 6
; 2 “a”
# “aa”
; 2 [1, 2]
# [1, 2, 1, 2]
; [] 1
# [1]
; [1] 2
# [1, 2]
; [] ()
# []
; {_ + 1} 2
# 3
; './out.txt' “hello”
# 5
```
Two of those answers decide the shape of iteration. An array answers itself, so
applying to one accumulates in place. Text answers a new value, so applying to
it produces something to carry forward.

## Iteration is application, twice

A map applies each element to the value on its right and collects the answers. A
reduce applies each element and keeps the answer as the receiver for the next
one. That is the only difference, and neither adds a verb.

The direction never varies: the right operand is the receiver and the element is
the argument. A map with a text receiver is therefore as ordinary as a map with
a closure, which is worth pinning — a closure-only map would make the operator a
special form rather than an application
```
; [1, 2, 3] & {_ * 2}
# [2, 4, 6]
; [1, 2, 3] & “n=”
# [“n=1”, “n=2”, “n=3”]
```
A reduce threads instead of collecting, so the family it starts from supplies
the combining rule and no rule has to be specified
```
; [1, 2, 3] | []
# [1, 2, 3]
; [1, 2, 3] | “”
# “123”
; [1, 2, 4] | 1
# 8
```
## A map keeps its answers apart, from a literal too

**Decision.** A map never accumulates into its receiver (#417). Each element is
applied to the receiver's collecting copy, a fresh aggregate holding the same
members, as applying through an immutable name already does. A reduce may
write its fresh accumulator in place, since only the final answer escapes, but
a map answers once per element. Before v0.23.1 an aggregate that no name held
collected every element and was answered each time, so `[1, 2] & [0]` was one
array `[0, 1, 2]`, twice
```
; [1, 2, 3] & []
# [[1], [2], [3]]
; .m ([1, 2] & [0]);
; [m, (m .0) === (m .1)]
# [[[0, 1], [0, 2]], ()]
; .r [0];
; [([1, 2] & r) = m, r]
# [<>, [0]]
```
## A splice joins the answers

**Decision.** `&|` is the third thing that can become of each answer (#421).
It applies each element as `&` does, to a fresh copy of the receiver, and
splices the answers into one fresh array: each answer contributes its elements,
in order and shared. Anything which is not an aggregate is its own single
element, and nil contributes nothing. So concatenation is a splice of the
aggregates themselves, and filtering is a splice of a conditional
```
; [[1], [2, 3], []] &| {_}
# [1, 2, 3]
; [1, 2, 3, 4] &| {(_ = 2) ? {__}}
# [2]
; [1, 2] &| {[_, _]}
# [1, 1, 2, 2]
; [1, 2] &| [0]
# [0, 1, 0, 2]
; .inner [9];
; [(([inner] &| {[_]}) .0) === inner, [] &| {_}]
# [<>, []]
```
A splice is native and linear, where a reduce into an accumulator that streams
each answer in would copy what it has so far at every step. Repetition is the
special case of one aggregate spliced n times: `3 [1, 2]` is
`[0, 1, 2] &| {[1, 2]}`
```
; (3 [1, 2]) = ([0, 1, 2] &| {[1, 2]})
# <>
```
## A branch is applied to nil

**Decision.** `?` and `:` are operators, not special forms, and each evaluates
its right operand by applying it to nil (spec a21/05). Nil calls a closure and
leaves any other value as it is, so a branch need not be a closure. Applying the
tested value instead would be applied to a plain branch
```
; 5 ? 3 : 1
# 3
; () ? {3} : {1}
# 1
; 5 ? [7] : 1
# [7]
```
`:` tests whatever `?` answered, so a then-branch that answers nil falls
through (spec a21/06). A branch written as a closure has its own underscore,
which is that nil, and the enclosing argument is one underscore further out
```
; 5 ? {()} : {1}
# 1
; {(_ .> 1) ? {_}} 5
# ()
; {(_ .> 1) ? {__ * 2}} 5
# 10
```
## A name applies like the value it names

**Decision.** Naming a receiver does not change what applying it answers, so a
named seed starts a reduce exactly as its literal does (#386).

A name bound to an aggregate reads it through a handle, and before v0.17.1 the
handle answered the argument instead of collecting it: `xs 3` was `3`, and a
named array seed was skipped, so `[2, 3] | e` multiplied. A collect through a
name lands on a fresh aggregate holding the same elements, so the name is never
written, mutable or not, and every element keeps its identity
```
; .xs [1, 2];
; xs 3
# [1, 2, 3]
; xs
# [1, 2]
; .e [];
; [[2, 3] | e, [2, 3] | []]
# [[2, 3], [2, 3]]
; e
# []
; .ys_ [1];
; [ys_ 2, ys_]
# [[1, 2], [1]]
; .row [xs, xs];
; [((row xs) .2) === xs, (row xs) === row]
# [<>, ()]
```
An argument applies like a name, too (#419). A value an operation is handed,
an element a map gives its block or the operand of a repetition, is read-only:
applying it collects onto a copy, and its declared `apply_` answers a
functional update. Only what the operation created, a fresh literal or a
reduce's own accumulator, is written in place
```
; .nest [[1], [2]];
; [nest & {_ 9}, nest]
# [[[1, 9], [2, 9]], [[1], [2]]]
; .Acc {[.n _; .apply_ {@n (_^.n + 1);}]};
; .acc (Acc 0);
; [(3 acc).n, acc.n]
# [2, 0]
```
A term a walk holds applies like a name as well (#549). Walking a closure yields
the terms of its body, which every call of the closure shares, so applying one
collects onto a copy and the closure keeps its body
```
; .f {[1]};
; ((f & {_}) .0) 2
# [1, 2]
; f ()
# [1]
; .g {[1] 2};
; .w ((g & {_}) .0);
; [w 3, w 4, g ()]
# [[1, 3], [1, 4], [1, 2]]
```
Concatenation therefore needs no operator of its own: reduce one aggregate into
another, named or computed
```
; .cat {(_ .1) | (_ .0)};
; cat [xs, [3, 4]]
# [1, 2, 3, 4]
```
A name declared with an address holds that address, whatever it spells (#566).
The address is written in parentheses, which make it a value: `.k (.x)` keeps
the key `.x`, and the dotted spelling of an operator is kept the same way. The
name then applies as the operator does. Without the parentheses a dot name
after a declaration is a member of the name, `.name.member value`
([`a21/14`](../spec/a21-hc-ergonomics/14-Claude-member-writes.md)).
```
; .plus (.+); .times (.*); .mod (.%%); .count (.#); .less (.<);
; [plus, times, mod, less, count = (.#)]
# [.+, .*, .%%, .<, <>]
; [2 plus 3, 2 times 3, 7 mod 3, [1, 2, 3] count, 3 less 2]
# [5, 6, 1, 3, ()]
; [.k (.x) 2; .j (.*) 2]
# [.k .x; .j .*; (2); 2]
```
## There is no closure form of reduce

**Decision.** `|` threads, always. It does not inspect what it was handed, and
there is no second calling convention in which a closure holds position while
the running value travels in the dot parameter.

An earlier draft had that convention, and it was a special form wearing an
operator's clothes. Threading means the answer of one step is the receiver of
the next, so a receiver only carries a rule across elements if it answers
something that still holds the rule. An array answers itself. Text answers new
text. A closure answers whatever its body answers, so it is spent after one
element and the rest of the source applies to that answer. Both outcomes are
ordinary application: either the answer accumulates, or the receiver has to
answer itself.

So the reduce rules are exactly the ones the families already provide — collect,
join, multiply — and a custom rule needs a receiver that answers itself while
carrying state in its own properties. The next section settles what such a
receiver declares.

Nothing has to refuse a closure in the operator slot. It threads like any other
receiver and is merely useless, which is why no `$!.needs-a-value` refusal
appears anywhere in this design.

## An aggregate may declare its own application

**Decision.** Applying an aggregate collects unless it declares a method named
`apply`, or `apply_` when the rule writes the receiver. Then applying the
aggregate calls that method with the argument, and the answer is the next
receiver (#375).

This is a rule about application, not about `|`, so a reduce needs no special
case: it applies each element, and the receiver says what applying means. The
method is found on the aggregate and its declared parents, the chain a class's
methods come from, and never in the scope around it, so a plain array collects
wherever it is written. A summing accumulator is an ordinary class
```
; .Summer {[.total _; .apply_ {@total (total + _);}]};
; ([1, 2, 4] | (Summer 0)) .total
# 7
```
The accumulated result is the receiver itself, and its state is read by name.
Writes follow the effect axis exactly as a method call does, because a declared
application is a method call. `apply_` reached through an immutable name updates
a copy, so the name keeps its value. Reached through a mutable name, it fills
the receiver in place. Without the declaration, application writes neither
```
; .summer (Summer 0);
; [([1, 2, 4] | summer) .total, summer.total]
# [7, 0]
; .running_ (Summer 0);
; [1, 2, 4] | running_;
; running_.total
# 7
```
A non-mutating `apply` answers whatever its body answers, usually a new
instance. A step that answers nil leaves the receiver as it was, the same way an
aggregate ignores a nil argument, so a step can decline an element
```
; .Max {[.best _; .apply {(_ .> best) ? {Max __}}]};
; ([3, 9, 4] | (Max 0)) .best
# 9
; .Count {[.n _; .apply {Count (n + 1)}]};
; ([“a”, “b”, “c”] | (Count 0)) .n
# 3
```
The declaration is inherited like any method, and an `apply` in the surrounding
scope is not a declaration
```
; .Tick [.apply_ {@n (n + 1);}];
; .Ticks {[.^ Tick; .n 0]};
; ([7, 7, 7] | (Ticks())) .n
# 3
; .apply {_};
; [1] 2
# [1, 2]
```
Integer repetition consults the same declaration. A count concatenates a plain
aggregate's elements, even where the scope binds `apply`, but repeats an
aggregate that declares `apply` by its rule: the first of the n steps answers
the receiver, and each later step applies the running answer to it, so here the
rule runs four times
```
; .Units {[.row _; .apply {Units (_^.row + 1)}]};
; [(5 (Units 0)).row, (5 [Units 0]).#]
# [4, 5]
```

## An empty reduce answers its receiver; an empty map is empty

**Decision.** An empty source reduces to the receiver it started from, and maps
to an empty array (v0.19.0).

The receiver is the accumulator before any element arrives, so a fold over
nothing is that accumulator. Every built-in seed is its rule's identity, so the
empty answers are the familiar ones: an empty collect is `[]`, an empty join is
`“”`, and an empty product is `1`. A map answers a collection of answers, and no
answers is an empty collection
```
; [] | “seed”
# “seed”
; [] | []
# []
; [] | 1
# 1
; [] & {_}
# []
; [] && {_}
# []
```
This is the answer every seeded fold gives, from Haskell's `foldl` and Lisp's
`reduce :initial-value` to Python, JavaScript, and Smalltalk, and the reason is
one law. Folding a whole stream must equal folding its first part and then
continuing from that answer, so `(xs ++ ys) | s` is `ys | (xs | s)`. When `xs`
is empty, that requires `[] | s` to be `s`
```
; .xs [1, 2];
; [[1, 2, 3] | [], [3] | (xs | []), [3] | ([] | [])]
# [[1, 2, 3], [1, 2, 3], [3]]
```
Before v0.19.0 an empty reduce answered nil, on the ground that a seed which met
no element never took part. That broke the law, so code that collected and then
compared had to guard the empty case, the way SQL code wraps an empty `SUM` in
`COALESCE`. The cost of the change is that nil no longer reports an empty source:
compare the answer with the seed instead. An empty resource read is still
distinct from an absent one, which answers a refusal.

## Properties are not elements

The dominant HC object is a list with configuration in its property plane. The
single operators walk the elements only, so a property never reaches a receiver
and a value whose contents are all properties has nothing to iterate.

Reading a property or an index is application, and is spelled as application
```
; [.meta 1; 2, 3] .meta
# 1
; [.meta 1; 2, 3] .0
# 2
; [.meta 1; 2, 3] & {_}
# [2, 3]
; [.a 1] & {_}
# []
```
`.#` counts immediate elements or represented words; properties do not count.
A missing Count rule falls back to native Size, including numbers, text, blobs,
bytes and opaque atoms. Explicit list, schema and all Count rules take precedence; `()` has no Count. `.##` measures represented
quantity: lists sum complete child Sizes, with Size 1 for an empty list. Numeric
magnitude, Unicode text length, blob bits and payload bytes have their own native
Sizes; schemas retain their description/alternative quantities. Other opaque
values have Size 1. `.###` answers the raw Denum, an instance of the class in
`hc/denum.hc`, of the source's Count and each child's Size, and `<>` observes as
`[]`. `.####` answers KD coordinates read from that Denum, propagating failed
observations.
```
; [.meta 1; 2, 3] .#
# 2
; [.meta [1, 2]; [3, []], 4] .##
# 8
; (1, [2, 3]) .##
# 6
; [[].#, [].##, [[], [[], []]].#, [[], [[], []]].##]
# [0, 1, 2, 3]
; 5.#
# 5
; “abc”.#
# 3
```
**Decision.** Canonical rendering puts the properties first, then the elements.
This reverses the spelling this file carried before. It makes print order agree
with the order the doubled operators iterate, and it leaves canonical output
re-readable as input, which elements-first rendering did not.

A declaration prints once, from the property plane it wrote, rather than also as
the data-plane echo an evaluated aggregate retains. Printing both put one value in
two places, and re-reading it declared the same name twice. The echo does print
when this value does not hold the property, because a declaration into an
enclosing scope leaves its echo here and its property there
```
; [.a 1; a, 2]
# [.a 1; 1, 2]
```
Whether a property written twice keeps the last write is a separate subject, and
is parked rather than answered here.

## Tuples restore the index a map withholds

`&` exposes only the element, so there is no address in the parameter slot. The
doubled operators widen the stream to the properties a caller can see, in
declaration order, then the elements by index, each synthesized as a
`[key, value]` tuple. The tuple is what `&&` forces, since a map hands its
receiver one argument, and it is an iteration argument only: no pair is stored

**Decision.** The key half of a tuple is the symbol that addresses the member,
not a spelling of it: `.meta` and `.0`, never `“meta”` and `0`
```
; [10, 20] && {_}
# [[.0, 10], [.1, 20]]
; [.meta 9; 10, 20] && {_}
# [[.meta, 9], [.0, 10], [.1, 20]]
; [10, 20, 30] && {_ .0}
# [.0, .1, .2]
```
A symbol is an address a caller can use, and the evaluator already resolves one
against both planes. Given `.pair [.meta, 9];` then `[.meta 1; 2, 3] (pair .0)`
answers `1`, and given `.ipair [.1, 20];` then `[10, 20] (ipair .0)` answers
`20`. Text is only a description of an address, and no legitimate operation turns
it back into one.

The cost is named rather than denied. A symbol argument addresses rather than
contributing its spelling, so `“n=” (pair .0)` answers `$!.name-missing` today,
and the position arrives as `.0` rather than `0`. Neither the spelling nor the
number is reachable from a tuple key. Both are additive later, and
recoverability runs only this way: an accessor can expose what a symbol spells,
while nothing short of evaluation promotes text to an address.

Canonical rendering therefore has to print the dot. `[meta, 9]` re-read is a
name lookup rather than a symbol, so dropping it costs the re-readability that
properties-first rendering was chosen for. v0.14.0 printed every symbol without
its dot, and the fix is narrower than reversing that: a symbol *in value
position* prints the dot, while one still awaiting lookup prints as written,
because `a` is exactly how a lookup is spelled
```
; .meta
# .meta
; {a + b}
# { a + b }
```

`||` reduces that same stream, threading the answer exactly as `|` does, so it
needs no calling convention of its own
```
; [.meta 9; 10, 20] || []
# [[.meta, 9], [.0, 10], [.1, 20]]
```
**Decision.** The vocabulary of this design is map and reduce, values and
tuples, properties and elements; `fold` and `entry` are retired, including
inside refusal names.

The complete view has no inverse. Folding tuples back does not rebuild the
value, because applying a pair to a frame does not merge it. Reconstruction is a
job for parsed syntax, not for iteration.

## A key has a position

**Decision.** An element key is an address, not a number, and stays one: `.1 = 1`
is nil. But it has a position, so arithmetic moves it (spec a21/07). A key plus
a Count is the key that many places on, which is how a number becomes a key; a
key minus a key is their distance as a number; and keys order by position. That
is what lets a computed position read an element, and lets a tuple map change
one
```
; .n 2;
; [10, 20, 30] (.0 + n)
# 30
; [.0 + 2, .3 - 1, .2 - .0, .0 - .2]
# [.2, .2, 2, -2]
; [10, 20, 30] && {(_ .0) - .0}
# [0, 1, 2]
; .at (.0 + 1);
; [10, 20, 30] && {.key (_ .0); .v (_ .1); (key = at) ? {v + 5} : {v}}
# [10, 25, 30]
; [.1 .< .2, .2 .< .1, .1 .<= .1, .1 = 1]
# [<>, (), <>, ()]
```
A position past the end is the bounds error any key gives, and a key cannot move
below the first
```
; [10, 20, 30] (.0 + 7)
# $!.bounds-exceeded “[0..3].7”;
; .1 - 3
# $!.bounds-exceeded .1 - 3
```
## The one refusal the surface depends on

`.0` already addresses the first element, so a `.0` property would be a second
meaning for an address that is taken, and would put two members under one key in
a doubled stream. Refusing it is what makes one key slot well-formed, whether or
not the index exists yet
```
; .0 9
# $!.numeric-key .0
```
A literal is answered by that refusal rather than holding it as a failed
statement, because the key collides with the addresses the aggregate itself
assigns: the value cannot be well-formed at all, so there is nothing to hand back.

That is narrow on purpose. A refused *write* — a schema mismatch, a constant, a
visibility grade — leaves a well-formed value with one write undone, and a caller
can still inspect it. Only an ill-formed key is promoted
```
; [.0 9; 1, 2]
# $!.numeric-key .0
; [.A 1; .A 2; 3]
# [.A 1; ($error{$is-constant .A}); 3]
```
## Resources are character reduces

Writing is application and answers the characters written. Reading supplies
characters, so what the read starts from is what shapes them
```
; './out.txt' | “”
# “hello”
; './out.txt' | []
# [“h”, “e”, “l”, “l”, “o”]
; './out.txt' & {_}
# [“h”, “e”, “l”, “l”, “o”]
```
A resource publishes its RFC 3986 components as readable properties, but they
describe the reference the value is rather than contents it holds, so they are
not part of the stream. A doubled read is indexed characters, and identity
metadata never leaks into content
```
; './out.txt' .path
# “./out.txt”
; './out.txt' && {_}
# [[.0, “h”], [.1, “e”], [.2, “l”], [.3, “l”], [.4, “o”]]
```
**Decision.** A refusal reaching a receiver mid-stream is collected by an
aggregate and consumed by nothing else. An operation on an error is an error, so
a refusal poisons a join or a multiply and answers itself; collecting is not such
an operation, and an aggregate that dropped the refusal would answer as though
the read had succeeded. This is what a10 relies on, and it is the same thing an
aggregate already did with a missing-name note
```
; './missing.txt' | []
# [$!.resource-absent './missing.txt']
; './missing.txt' | “”
# $!.resource-absent './missing.txt'
```
Only a resource read is a character source. A string is one element and does not
enumerate its characters, and neither does anything else that is not an
aggregate
```
; “abc” & {_}
# [“abc”]
; 1 & {_}
# [1]
```
## Where this reverses the earlier design

The removed notes specified each of these the other way. Listed so that a reader
who learned the earlier design gets corrected, and so a later reconciliation has
a list rather than a diff:

- **There is no closure form of reduce.** The notes gave a single fold
  first-element seeding with the accumulator in the parameter slot, and refused
  a block form of the doubled fold. Both rules go: `|` and `||` thread, and
  nothing refuses.
- **Canonical rendering puts properties first.** Both the notes' spellings and
  this file's earlier ones rendered elements first.
- **A tuple key is a symbol**, not a spelling. The notes paired a value with a
  key or an index, which put `“meta”` and `0` in that slot.
- **`&` carries no address.** The notes left this open. Position is reachable
  only as `.0` by tuple projection under `&&`.

## What this file does not decide

- whether a string should enumerate characters, closing a11's asymmetry;
- what a receiver answering nil mid-reduce does when it declares no
  application. A declared application keeps its receiver on nil, but a closure
  that answers nil still hands the next element the role of receiver;
- whether a stream's receiver contributes named entries;
- whether `()` becomes an ordered set, which is #374;
- what a property written twice does, which is parked above.
```
