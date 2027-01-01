# 08. One pass: step the claim, and give it real rows

**Author:** Ed (Claude, Fable 5.2), 2026-12-31\
**Status:** A proposal with a trial, asked for by the Executive after
[07h](07h-HCL-the-walk-gives-names-too.md): "Propose a better design." Every box
and count was run at `f3b87d8b`, on v0.101.0. The trial is in this record only:
`hc/prover.hc` is not changed. Leans are marked. Nothing is ruled.

## 1. The answer

1. **Ask a claim of rows in one pass.** Today it is asked three ways, and a
   fourth is planned. `folds` and `laws` run the claim on stand-ins. `fits`
   reads it. `allowed`, in math/state 002.19x, reads it again and keeps the
   names. 07h plans a walker. Each is there to see what another cannot.
2. **The one pass is the Executive's walk, used to run the claim.** A stepper
   takes a closure and what it is given, and does what a call does, one
   application at a time. Before each, HC code is shown the first object and
   what it is given. That code may let the step run, open it, or answer it.
3. **A row is then a real row, of one place.** The real operators run on it. No
   object stands for a row, so nothing is asked "on the right", and the two
   facts of [07e](07e-HCL-the-laws-and-where-code-must-change.md), section 5,
   need no ruling.
4. **The trial is 108 lines of HC, and answers the 42 claims of the Hotel as the
   121 lines it replaces do**: 17 so, 5 not, 20 unsettled, the same claim by
   claim. It refuses all 20 hidden uses that I wrote. It settles four claims
   that both readers refuse.
5. **It asks one thing of HC**: that a signature gives its words when it is
   walked. Section 6 has it, and one thing more that is offered.

## 2. Why there are three accounts

| Account                           | It sees                                   | It cannot see                                             | Lines     |
| --------------------------------- | ----------------------------------------- | --------------------------------------------------------- | --------- |
| The run, `folds` and `laws`       | What each name was given, as HC binds it  | A use it does not declare, and any use on the right (07e) | 13 + 23   |
| The reading, `fits` and `allowed` | Every use, on either side, before it runs | What a name was given, unless it keeps the names itself   | 26 and 59 |

So each covers the other, and each repeats something. `allowed` repeats how HC
binds names. A `Seq` repeats how a map and a zip make a place, as data of its
own.

What the run lacks is only that it is not shown each use. What the reading lacks
is only that it does not run. One pass that runs the claim, and is shown each
use first, lacks neither.

## 3. The design

### 3.1 The stepper

The Executive, as 07h has it:

> Walk is not supposed to be law specific, but a general analysis tool.

> What I imagined is that it walks a tree of typed objects, each of which could
> be inspected or evaluated or traversed.

The stepper is that walk. It takes a closure, what the closure is given, and a
**watcher**. It goes through the body as a call does: each statement in turn,
and in each the first object, and then what that is given, from the left. Before
each application it gives the watcher three things: the first object, the
operator or name if there is one, and what is given. The watcher answers one of
three:

| The watcher says | What happens                                          | The Executive's word |
| ---------------- | ----------------------------------------------------- | -------------------- |
| Go on            | HC runs that one step, whole                          | Evaluated            |
| Open it          | The closure that is called is stepped, with its names | Traversed            |
| The answer is v  | Nothing runs, and the step answers v                  | Inspected            |

The stepper knows how terms are grouped and applied. It knows no operator, and
it is no part of the prover. It rests on three things that HC does today, which
07g and 07h found, and one that is new here.

```hc
.plus (({1 + 2} & {_}) .1);
; [2, plus, 3] | ()
# 5
```

**One step, of values in hand, is run by HC.** So the stepper never says what an
operator does.

```hc
.alone (.law, .r)^{.e (r + 1); (law [e, e]) = 12};
.d ({.law 0; .r 0;} & {_}); .k (alone & {_}); .sm (k .2);
; ([d .0, {_ .0 + (_ .1)}, sm, d .3, 5, sm] + k) | ()
# <>
```

**HC binds the names**, when the words that declare them come first in the fold.
A name that a statement sets is kept the same way: the statement's own word,
then the value it was stepped to.

```hc
.c (([d .0, 7, sm] + [({r & {_ + law}} & {_}) .2]) | ());
; c 1
# 8
```

**A closure that is made in such a fold keeps its names**, and can be handed on
as any closure is. So the stepper keeps no list of what a closure holds.

### 3.2 A row is one of its places

The prover for rows is a watcher. A row of the claim is a real row with a mark
on it. The claim is stepped many times, in two ways:

- **A place.** Each row is one bit. The watcher keeps the state of each fold.
- **The end.** Each row is `0b`, the row of no places.

| A use of a marked row                         | A place                               | The end                         |
| --------------------------------------------- | ------------------------------------- | ------------------------------- |
| A zip of two rows, a map, a fold into `0b`    | The real operator, and still a row    | The same                        |
| Something put on the end, `+`                 | Left out: it is not at this place     | The real operator               |
| A fold into an object                         | The real fold, from the state reached | The same, and the claim goes on |
| `=` of two rows that draw on the same rows    | Kept: the same so far, or not         | The same, and the claim goes on |
| A call that is given a row                    | Opened                                | Opened                          |
| A closure that names a row                    | Held, and opened where it is called   | The same                        |
| Any other, with a row on either side or in it | Refused                               | Refused                         |

Then the reach is that of [07a](07a-HCL-a-fold-that-carries-a-state.md): a place
from every state reached, until none is new, and the end from each. What is so
at every end is so of every row.

**Nothing here stands for an operator.** A zip is the real zip, of two rows of
one place. A map is the real map. What a fold does to one place is the real
fold, begun from the object that the fold before it answered. The watcher knows
five uses of a row, and that a fold goes along the places. That is the kernel of
[05](05-HCL-what-the-prover-knows.md), and no more.

**Why no use is missed.** A row comes in only as what the claim is given. It
moves only by an application, and the stepper does every application and shows
it first. A closure made while a row is in view is looked through for the names
of rows. This is argued, and not vacted.

### 3.3 What goes

| From `hc/prover.hc`, and from 19x              | Lines | In its place              |
| ---------------------------------------------- | ----- | ------------------------- |
| `Row`, `Zip`, `seeds`, `pick`, `part`, `folds` | 13    | A marked row of one place |
| `fits`, `kind`, `call`, `advance`, `level`     | 26    | The watcher sees each use |
| `Seq`, `val`, `at`, `Same`, `solve`, `laws`    | 23    | The real operators        |
| `allowed` and all under it (19x)               | 59    | The stepper opens a call  |

121 lines, of which 62 are on this branch. The trial is 76 lines for the stepper
and 32 for rows, 3 of which the module has already. Of the 76, 9 tell the kinds
of pieces apart and would go with section 6.2.

The two faults that 19x mended in `laws` do not arise. A map that answers two
bits for one place is run, and answers two bits. Two rows of different lengths
are refused where they are compared.

## 4. The trial

`stepped [f, v, watcher]` steps `f` given `v`. `rowly [claim, names, types]` is
`laws`, by this way. The code is in section 9.

| What was asked                                                    | Result                             |
| ----------------------------------------------------------------- | ---------------------------------- |
| 22 calls of 14 closures, stepped, most with every call opened     | 20 answer as the call does         |
| The 42 claims of the Hotel that 07e and 19x asked                 | 17 so, 5 not, 20 unsettled: as 19x |
| 20 hidden uses of a row: those of 07c and 19x, and the right side | 20 refused                         |
| 4 claims that `fits` and `allowed` both refuse                    | 4 settled, and as `?~` has them    |
| 3 claims where a closure that names a row is mapped or chosen     | 3 settled, and as `?~` has them    |
| 4 laws that go place by place, as `X` and `N` of 06e              | 4 settled                          |

The two that differ are one closure, stepped two ways. It answers a list with
nil in it, and the stepper refuses that (section 8).

### 4.1 The laws

```hc
; [rowly [{alone [cayley, r]}, (.r), [Bit]], rowly [{with-identity [cayley, r]}, (.r), [Bit]], rowly [{with-one [cayley, r]}, (.r), [Bit]]]
# [<>, <>, <>]
; [rowly [{alone [still, r]}, (.r), [Bit]], (rowly [{with-one [marked, r]}, (.r), [Bit]]) .#]
# [(), 2]
; [rowly [is-walk, xys, Bb], rowly [four, xys, Bb], rowly [{heredity [cayley, xs |&| ys]}, xys, Bb]]
# [<>, <>, <>]
```

### 4.2 Hidden uses

Each of these is `$!.unsettled`. The first three are refused where the row is
used, inside a closure that was handed over, or on the right.

```hc
.counts (.p, .q)^{(p.#) = (q.#)}; .given (.law, .r)^{(law [r, r]) = 0b0};
; rowly [{given [counts, r]}, (.r), [Bit]]
; rowly [{((0b1 + r) | (Odd ())).odd = 0b1}, (.r), [Bit]]
; rowly [{(cayley [xs, ys]) = (0b0 = ys)}, xys, Bb]
; rowly [{([0, 1] & {(r.#) = _}) = [(), ()]}, (.r), [Bit]]
; rowly [{(xs +^ ys) = 0b1}, xys, Bb]
```

### 4.3 What reading refuses, and stepping settles

A reader must refuse what it cannot follow. The stepper follows whatever HC
runs.

```hc
.chosen {cayley}; .whole-row (.p)^{p};
; rowly [{((chosen 0) [r, r]) = ((chosen 1) [r, r])}, (.r), [Bit]]
# <>
; rowly [{(whole-row r) = (whole-row r)}, (.r), [Bit]]
# <>
.pair [identity, older];
.each (.law, .r)^{(pair & {law [_ r, r]}) = (pair & {law [r, _ r]})};
; [rowly [{each [cayley, r]}, (.r), [Bit]], {each [cayley, r]} ?~ (.r Bits)]
# [<>, <>]
```

`chosen 0` is a call that answers the law. `allowed` refused it, since the law
is not named where it is called.

### 4.4 What it costs to run

| Claim                            | The trial | `folds` or `laws` |
| -------------------------------- | --------- | ----------------- |
| `with-one [cayley, r]`           | 1 s       | 1 s               |
| `is-walk`                        | 3 s       | 1 s               |
| `heredity [cayley, xs \|&\| ys]` | 8 s       | 1 s               |
| `four`                           | 58 s      | 2 s               |

It is slower, by up to thirty times where a claim has four folds. Each step is a
fold of its own, and each state steps the whole claim again. Nothing was tuned.
By [04](04-Executive-as-much-as-possible-in-hc.md) that is a cost to meet, and
it is not met here.

## 5. What this does to 07 and 07h

- **The walker of 07h, section 6, is this stepper.** What differs is that it is
  the only account. It does not carry a `Seq` through the claim, and no reader
  checks it.
- **`settle` chooses between two**: `mini` where every type lists its values,
  and the stepped claim where every name is a row of bits.
- **Place by place, `lifts` of [06e](06e-Ed-rows-by-reading-the-claim.md), needs
  no code of its own.** It is the case with no fold into an object.
- **Step 4 of [07](07-HCL-from-here-to-no-typescript-prover.md) is one thing to
  build**, and the first of its four kinds and the second are done by it.

## 6. What is asked of HC

### 6.1 Asked: a signature gives its words when it is walked

```hc
; [(alone.^) & {_ $! {“no”}}, (({(.law, .r)^{1}} & {_}) .0) & {_}]
# [[$!.name-missing .law, $!.name-missing .r], [.law, ,, .r]]
```

`&` over a signature that is written in a body gives its words. `&` over the
signature of a closure in hand runs the names, and errors. The stepper needs the
words, to put them first in the fold.

**The trial has a list of names written by hand in their place.** Without it or
this change, a closure with a signature cannot be opened, and 2 of the 42 settle
where 22 do. A closure of `_` can be opened today, and so can one whose
signature is written in a body that is walked.

My lean: rule it. It is small, it is of walking and not of laws, and it makes
`&` over a signature answer as `&` over a closure does.

### 6.2 Offered: a piece says its kind

A word, an operator, a name and `;` all answer one type. The trial tells them
apart by how they are spelled, `“” + piece`, and by the first letter. That is 9
lines, and is the "typed" that 07h found missing. It works, so this is for
clearness and is not needed.

### 6.3 Not asked

- **An object that is asked on the right**, and **an object told of an operator
  it does not declare** (07e, section 5). No object stands for a row.
- **The evaluator asking HC** (07e, choice 1). 07h withdrew it, and this agrees.

### 6.4 Found on the way: HC can hold a call

```hc
.held ((.law {_ .0 + (_ .1)}, .r 5) ^ alone);
; [held (), held & {_}]
# [<>, [.e, (r + 1), ;, (law [e, e]), =, 12]]
; (held & {_}) & {([_] | ()) $! {“no”}}
# [.e, “no”, (), “no”, (() =), 12]
```

A signature whose names have values, put on a closure, is the closure given what
it takes and not run. `held ()` runs it, `held.^` shows what it was given, and
`held & {_}` walks it. That is one object that is inspected, evaluated and
traversed. But its walk does not see what it was given: `r + 1` is not 6.

If that were mended, the stepper would need no words of declaration for what a
closure is given. I do not ask for it: 6.1 is enough, and a held call cannot yet
be made from names in hand.

## 7. To be ruled

1. Is a claim of rows asked by stepping it, and in no other way? Then `fits`,
   `level`, `folds`, `laws` and the `allowed` of 19x go.
2. Does `&` over a signature give its words (6.1)?
3. Does a piece say its kind (6.2)?

The question that 19x put, whether a reader that repeats how HC binds names may
be in `hc/prover.hc`, is withdrawn. Under 1 there is no such reader.

## 8. Limits

- **That no use of a row is missed is argued, and not vacted.** The evidence is
  42 claims, 20 hidden uses and 11 more.
- **The stepper is a second account of one thing: the order in which terms are
  applied.** It is checked by 22 calls. A form it does not know may be refused
  or may be wrong: a path of names, and an operator with nothing after it, were
  not tried.
- **Nil is delicate.** A list cannot be built with nil in it, so the stepper
  refuses one. An operator given nil lost it, and answered `<>` wrongly for one
  claim, until the step was given the piece `()` in its place.
- **A fold that is first met in a later state is refused.** `laws` adds it and
  begins again. None of the 42 needed that.
- **A closure that writes is refused** wherever it is made while the claim is
  stepped. A fold's own object may write, since its step is run whole.
- **One row or two, of single bits.** As `laws` is.
- **The folds of a claim are told apart by the order in which they are met.**
- **It is slow** (4.4).
- **The list of names is by hand** (6.1).
- The times of 4.4 are one run each, with seven others running.

## 9. The trial, as run

`reg` is the list of section 6.1: `({.law 0; .r 0; …} & {_})`, with every name
that a closure of the claim is given.

### 9.1 The stepper

```hc
.Word ((({zz} & {_}) .0).<>); .Code ({_}.<>); .Many ([].<>); .Group ((({(a b) c} & {_}) .0).<>);
.Num <0.<>>; .Bitz <0b0.<>>; .Text <“”.<>>; .Alias ((({@a} & {_}) .0).<>);
.semi (({a; b} & {_}) .1); .caret (({(.a)^{a}} & {_}) .1); .comma (((({[a, b]} & {_}) .0) & {_}) .1);
.letters “abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ_”;
.head .t^{((“” + t) |& {_}) .0};
.is-name .t^{(t ~ Word) ?? {(head t) = “.”}};
.is-look .t^{(t ~ Word) ?? {((letters |& {_ = (head t)}) .#) .> 0}};
.is-op .t^{(t ~ Word) ?? {((is-name t) ? {<>} : {is-look t}).!}};
.plain .t^{(t ~ Num) ? {<>} : {(t ~ Bitz) ? {<>} : {t ~ Text}}};
.tok {“row”}; .bad {“refused”}; .ctok {“held”};
.is-held {((_ .0) === ctok) $! {()}};
.is-mark {((_ .0) === tok) $! {()}};
.holds {((is-mark _) ? {<>} : {is-held _}) ? {<>} : {(_ === bad) ? {<>} : {(_ ~ Many) ?? {((_ |& {holds _}) .#) .> 0}}}};
.un {(((_.#) = 0) ? {[()]} : {_}) .0};
.ev (.l, .it)^{{(l | ())} (un it)};
.nilp (({f ()} & {_}) .1);
.pad {((([] + _) .#) = 0) ? {[nilp]} : {_}};
.said .ps^{.all_ []; .one_ []; ps & {.x _; (x = semi) ? {@all_ (all_ + [one_]); @one_ []; 0} : {@one_ (one_ + [x]); 0}}; ((one_.#) .> 0) ? {all_ + [one_]} : {all_}};
.rest .xs^{((xs && {_}) |& {((_ .0) = .0).!}) & {_ .1}};
.bind (.ns, .vs)^{(ns |&| vs) &| {.pv _; (reg |& {_ = (pv .0)}) + [pv .1] + [semi]}};
.words .t^{(t ~ Word) ? {(is-look t) ? {[t]} : {[]}} : {((plain t) ? {<>} : {t ~ Alias}) ? {[]} : {.k (t & {_});
  (((k.#) = 1) ? {(k .0) = t} : {()}) ? {[]} : {k &| {words _}}}}};
.caught (.t, .g, .it)^{(((words t) |& {((“” + _) = “_”) ? {()} : {holds ((ev [g + [_], it]) $! {0})}}) .#) .> 0};
.writes .t^{(t ~ Alias) ? {<>} : {((t ~ Word) ? {<>} : {plain t}) ? {()} : {.k (t & {_});
  (((k.#) = 1) ? {(k .0) = t} : {()}) ? {()} : {((k |& {writes _}) .#) .> 0}}}};
.whole (.t, .g, .it)^{(t ~ Code) ? {(writes t) ? {[bad]} : {(caught [t, g, it]) ? {[[ctok, t, g, it, []]]} : {[ev [g + [t], it]]}}} : {
  (caught [t, g, it]) ? {[bad]} : {[ev [g + [t], it]]}}};
.opens .t^{.k (t & {_}); (t ~ Group) ? {<>} : {((k.#) .> 1) ?? {(is-name (k .1)) ? {<>} : {((k |& {_ = caret}) .#) .> 0}}}};
.items (.ps, .g, .it)^{.out_ []; .hold_ []; .sig_ [];
  ps & {.t _;
    (t = caret) ? {@sig_ [(hold_ .0) .1]; @hold_ []; 0} : {
    ((sig_.#) .> 0) ? {@hold_ [[1, (writes t) ? {bad} : {(caught [t, g, it]) ? {[ctok, t, g, it, sig_]} : {ev [g + sig_ + [caret] + [t], it]}}]]; @sig_ []; 0} : {
    @out_ (out_ + hold_); @hold_ [[0, t]]; 0}}};
  out_ + hold_};
.elems (.t, .g, .it, .w)^{.out_ []; .one_ [];
  ((t & {_}) + [comma]) & {.x _; (x = comma) ? {((one_.#) .> 0) ? {.e (expr [one_, g, it, w]); @out_ (out_ + ((((pad e) .0) = nilp) ? {[bad]} : {e})); @one_ []; 0} : {0}} : {@one_ (one_ + [x]); 0}};
  out_};
.val (.i, .g, .it, .w)^{.t (i .1);
  ((i .0) = 1) ? {[t]} : {
  (t ~ Word) ? {[ev [g + [t], it]]} : {
  (plain t) ? {[t]} : {
  (t ~ Code) ? {whole [t, g, it]} : {
  (t ~ Many) ? {((((t & {_}) |& {_ = semi}) .#) .> 0) ? {whole [t, g, it]} : {[elems [t, g, it, w]]}} : {
  (opens t) ? {run [t & {_}, g, it, w]} : {whole [t, g, it]}}}}}}};
.hopen (.h, .v, .it, .w)^{.t (h .1); .g (h .2); .sg (h .4);
  ((sg.#) = 0) ? {run [t & {_}, g, it, w]} : {
  .ds (((sg .0) & {_}) |& {(_ = comma).!}); .n (ds.#); .as ((n = 1) ? {v} : {un v});
  ((as.#) = n) ? {run [t & {_}, g + ((ds |&| as) &| {.pv _; [pv .0] + [pv .1] + [semi]}), [], w]} : {[bad]}}};
.act (.a, .op, .b, .w)^{.s (((op.#) = 1) ? {“” + (op .0)} : {“”});
  .ha ((((a.#) = 1) ?? {is-held (a .0)}) ? 1 : 0); .hb ((((b.#) = 1) ?? {is-held (b .0)}) ? 1 : 0);
  (ha = 1) ? {(s = “”) ? {hopen [a .0, b, b, w]} : {[bad]}} : {
  (hb = 1) ? {.h (b .0); (holds a) ? {[bad]} : {
    (s = “&”) ? {[(a .0) & {un (hopen [h, [_], [_], w])}]} : {
    (s = “?”) ? {(un a) ? {.r (hopen [h, [], h .3, w]); ((([] + r) .#) = 0) ? {[[]]} : {r}} : {[]}} : {
    (s = “??”) ? {(un a) ? {hopen [h, [], h .3, w]} : {[]}} : {
    (s = “:”) ? {((([] + a) .#) = 0) ? {hopen [h, [], h .3, w]} : {a}} : {[bad]}}}}}} : {
  .r (w [a, op, b]);
  (r = 0) ? {[ev [(pad a) + op + ((((op.#) = 1) ? {is-name (op .0)} : {()}) ? {[]} : {pad b}), []]]} : {(r = 1) ? {enter [a .0, b, w]} : {r}}}}};
.expr (.ps, .g, .it, .w)^{.acc_ []; .op_ []; .n_ 0;
  (items [ps, g, it]) & {.i _; .t (i .1); .raw ((i .0) = 0);
    ((op_.#) .> 0) ? {@acc_ (act [acc_, op_, val [i, g, it, w], w]); @op_ []; 0} : {
    (raw ? {is-name t} : {()}) ? {@acc_ (act [acc_, [t], [], w]); 0} : {
    (raw ? {is-op t} : {()}) ? {@op_ [t]; 0} : {
    (n_ = 0) ? {@acc_ (val [i, g, it, w]); 0} : {@acc_ (act [acc_, [], val [i, g, it, w], w]); 0}}}};
    @n_ (n_ + 1); 0};
  acc_};
.run (.ps, .g, .it, .w)^{.g_ g; .out_ [];
  (said ps) & {.s _; .h (s .0);
    ((is-name h) ? {(s.#) .> 1} : {()}) ? {@g_ (g_ + [h] + (expr [rest s, g_, it, w]) + [semi]); 0} : {
    (h ~ Alias) ? {@out_ [bad]; 0} : {@out_ (expr [s, g_, it, w]); 0}}};
  out_};
.enter (.f, .v, .w)^{.ns ((f.^) ? {(f.^) && {_ .1}} : {[]}); .n (ns.#);
  (n = 0) ? {run [f & {_}, [], v, w]} : {
  .as ((n = 1) ? {v} : {v .0});
  ((as.#) = n) ? {run [f & {_}, bind [ns, as], [], w]} : {[bad]}}};
.stepped (.f, .v, .w)^{un (enter [f, [v], w])};
```

### 9.2 Rows

`Ways`, `ways` and `Seen` are those of `hc/prover.hc`.

```hc
.nth (.xs, .i)^{.j_ 0; .out_ []; xs & {(j_ = i) ? {@out_ [_]; 0} : {0}; @j_ (j_ + 1); 0}; out_};
.mk {((_.#) .> 0) ?? {is-mark (_ .0)}};
.try (.f, .ps, .ms, .end)^{.k_ 0; .ins_ []; .outs_ []; .dr_ [];
  .site (.first, .next, .d)^{@ins_ (ins_ + first); @outs_ (outs_ + next); @dr_ (dr_ + [d]); @k_ (k_ + 1); 0};
  .w (.a, .op, .b)^{.s (((op.#) .> 0) ? {“” + (op .0)} : {“”}); .A ((mk a) ? 1 : 0); .B ((mk b) ? 1 : 0);
    ((holds a) ? {<>} : {holds b}).! ? {0} : {
    (s = “”) ? {((A = 0) ? {(a .0) ~ Code} : {()}) ? {1} : {[bad]}} : {
    (A = 0) ? {[bad]} : {.av ((a .0) .1); .d ((a .0) .2);
    (B = 1) ? {.bv ((b .0) .1); .e ((b .0) .2);
      (s = “|&|”) ? {((end = 1) ? {<>} : {((av.#) = 1) ?? {(bv.#) = 1}}) ? {[[tok, ev [(pad [av]) + op + (pad [bv]), []], (d = e) ? {d} : {3}]]} : {[bad]}} : {
      ((s = “=”) ? {(d = e) ?? {((av ~ Bitz) ? 1 : 0) = ((bv ~ Bitz) ? 1 : 0)}} : {()}) ? {.was (nth [ms, k_]); .so ((((was.#) = 0) ? {<>} : {(was .0) = 1}) ? {ev [(pad [av]) + op + (pad [bv]), []]} : {()});
        site [[1], [so ? 1 : 0], d]; so ? {[<>]} : {[()]}} : {[bad]}}} : {
    (holds b) ? {[bad]} : {
    (s = “&”) ? {((b .0) ~ Code) ? {[[tok, ev [[av] + op + b, []], d]]} : {[bad]}} : {
    (s = “+”) ? {(((b .0) ~ Many) ? {<>} : {(b .0) ~ Bitz}) ? {(end = 1) ? {[[tok, ev [[av] + op + b, []], d]]} : {a}} : {[bad]}} : {
    (s = “|”) ? {((b .0) = 0b) ? {[[tok, ev [[av] + op + b, []], d]]} : {((b .0) ~ Many) ? {.was (nth [ms, k_]); .from (((was.#) = 0) ? {b} : {was});
        .to [ev [[av] + op + from, []]]; site [b, to, d]; to} : {[bad]}}} : {[bad]}}}}}}}}};
  .marks ((ps |&| [1, 2]) & (.p, .i)^{[tok, (end = 1) ? {0b} : {p}, i]});
  .out (enter [f, [((ps.#) = 1) ? {marks .0} : {marks}], w]);
  [out, ins_, outs_, (((holds out) ? {<>} : {((dr_ |& {(_ = (dr_ .0)).!}) .#) .> 0}) ? 0 : 1)]};
.rowly (.claim, .sig, .ts)^{.f (sig ^ claim); .bad_ 0; .z (ts & {0b0});
  .seed (try [f, z, [], 1]);
  .next {(_ &|& (ways ts)) & (.ms, .p)^{.t (try [f, p, ms, 0]); ((((t .3) = 1) ? {((t .2) .#) = (ms.#)} : {()}).!) ? {@bad_ 1; 0} : {0}; t .2}};
  .reach {.more (((next _) | (Seen _)) .all); ((more.#) = (_.#)) ? {_} : {reach more}};
  .all (reach [seed .1]);
  .ans (all & {try [f, z, _, 1]});
  ((((bad_ = 1) ? {<>} : {((seed .3) = 0) ? {<>} : {(((ans |&| all) |& (.t, .ms)^{(((t .3) = 1) ? {((t .2) .#) = (ms.#)} : {()}).!}) .#) .> 0}}) ? {[$!.unsettled]} : {
    .yes (ans |& {un (_ .0)}); .no (ans |& {(un (_ .0)).!});
    [((no.#) = 0) ? {<>} : {((yes.#) .> 0) ? {[(yes .0) .1, (no .0) .1]} : {()}}]}) .0)};
```
