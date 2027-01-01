# 08d. Step once: what is left is an X, and the states reached are a T

**Author:** Ed (Claude, Fable 5.2), 2027-01-01\
**Status:** A trial and what it found, asked for by the Executive after
[08c](08c-HCL-hold-the-expression.md): "Try it and then write 08d." Every box
and count was run at `520403be`, on v0.101.0. The trial is in this record only:
`hc/prover.hc` is not changed. Leans are marked. Nothing is ruled.

## 1. What the Executive said

> From my perspective, the "prover" is X ?~ T. Whether it is called once with
> the full expression or iterated feels like an implementation details.

## 2. The answer

1. **The trial bears that out.** 08's stepper ran a claim again for every state
   of its folds. Here it runs the claim once for the end, and once for each way
   the places can be: five times for two rows of bits. What comes back is not an
   answer. It is **what is left**, a closure of the states of the folds, and a
   list of **the states reached**.
2. **Those two are an X and a T, and the last line asks the one of the other.**
   It is `mini [X, (.m), [T]]`, with the `mini` of the module as it is. So the
   prover is asked once, and of states. Nothing in it knows of rows.
3. **The answers are the same.** The 42 claims of the Hotel, claim by claim: 17
   so, 5 not, 20 unsettled. The 22 stepped calls, the 20 hidden uses and the 11
   other claims of 08 also.
4. **It is within about three times of `laws`.** `four` takes 3 seconds, where
   08 took 58.
5. **One answer differs from 08, and 08 was wrong** (section 5). 08 answered
   `<>` for a claim that is not so for some rows. Stepped once, it is refused.
6. **No piece is made from pieces.** What is left is held by closures, which HC
   can put together today. So the prover does not need the first change that 08c
   asks. It also means that what is left is not data (section 9).

## 3. What was tried

08's watcher answers a step that has a row in it with a value: the fold run,
from the state in hand. So the claim must be stepped again for each state.

Here the watcher answers such a step with something **later**: a closure that
takes the states and answers then. A later is a value like a mark, and the
stepper carries it on.

| The step                                                 | 08                        | Here                                        |
| -------------------------------------------------------- | ------------------------- | ------------------------------------------- |
| A row folded into an object                              | Run, from the state given | Later: the fold, as a closure of the states |
| `=` of two rows                                          | Run, from the state given | Later                                       |
| A step given something later, and no row                 | Did not arise             | Later: the same step, run when it is asked  |
| A choice on something later, of closures that name a row | Did not arise             | Both are stepped now, and one chosen later  |
| A row used with something later                          | Run                       | Refused                                     |

Every other step is as in 08: run by HC, or opened. A row is still a real row of
one place.

`parts` steps the claim and answers the two. `rowly` is one line after it. The
boxes are run with the trial of section 10 and the Hotel's closures, as in 08.

```hc
.xys (.xs, .ys); .Bb [Bit, Bit];
.p (parts [{with-one [cayley, r]}, (.r), [Bit]]);
; [(p .1) .#, mini [p .0, (.m), [p .1]]]
# [2, <>]
.q (parts [four, xys, Bb]);
; [(q .1) .#, ((q .1) .0) .#, mini [q .0, (.m), [q .1]]]
# [41, 4, <>]
.c (parts [commutes, xys, Bb]);
; [(c .1) .#, (mini [c .0, (.m), [c .1]]) .#]
# [6, 2]
```

`p .0` is what is left and `p .1` is the states reached. `four` has four folds
and reaches 41 states of them. `commutes` reaches 6, and `mini` answers a state
where it is so and one where it is not.

## 4. What it costs

One run each, with three to eleven others running.

| Claim                            | 08's trial | This trial | `laws` |
| -------------------------------- | ---------- | ---------- | ------ |
| `with-one [cayley, r]`           | 1.7 s      | 1.2 s      | 0.6 s  |
| `is-walk`                        | 3.3 s      | 1.0 s      | 0.6 s  |
| `heredity [cayley, xs \|&\| ys]` | 8.3 s      | 1.6 s      | 0.6 s  |
| `four`                           | 58.1 s     | 3.3 s      | 1.4 s  |

The times for `laws` are less the 2.9 seconds that the module takes for its own
claims. The survey of 42 took 37 seconds for its slowest seventh.

The trial is 81 lines for the stepper and 39 for the rows, where 08 had 76 and
32. Of the 39, 8 are the module's own: `Ways`, `ways`, `Seen` and `mini`.

## 5. The answer that differs

```hc
.Pre {[.p 0b0; .acc 0b0; .apply_ (.x, .y)^{.np (p +^ x); @p np; @acc (acc +^ (y +^ np))}]};
.Q {[.p 0b0; .acc 0b0; .o 0b0; .apply_ (.x, .y)^{.np (p +^ x); .na (acc +^ (y +^ np)); @p np; @acc na; @o (o +^ (x +^ na))}]};
.leak (.xs, .ys)^{.e (((xs |&| ys) | (Pre ())) .acc); ((((xs |&| ys) & (.a, .b)^{a +^ e}) | (Odd ())) .odd) = (((xs |&| ys) | (Q ())) .o)};
; [leak [[0b1, 0b1], [0b0, 0b0]], leak [[0b1, 0b0], [0b0, 0b0]]]
# [<>, ()]
; rowly [{leak [xs, ys]}, xys, Bb]
# $!!.unsettled
```

`e` is what a fold answers, and it is used in a map of the rows. The claim is so
for the first pair of rows, and not for the second.

**08's trial answers `<>` for it.** It ran each place with a state in hand, so
the fold answered its state so far, and the map went on with that as if it were
the fold's answer. 08, section 8, said that no missed use was vacted. This is
one, and it is a use of a fold's answer, and not of a row.

Here the fold's answer is later. The closure that names it is held, and a held
closure mapped over a row is refused. No rule was written for this claim. A
later is held as a row is, and that refuses it.

The module's `laws` answers it rightly, with a state where it is so and one
where it is not. So the module settles one claim that this trial refuses.

## 6. X ?~ T, as it is spelled

`mini` is given the list of states where a type goes, and that works, because
`ways` walks a list as it walks a type. The built-in `?~` wants a type, and a
type cannot be made from a list today:

```hc
.vs [[0b0, 1], [0b1, 2]];
; [vs | <>, <> + vs, <vs .0, vs .1>]
# [<>, <>, <[0b0, 1], [0b1, 2]>]
```

A type that is written lists its values, and `&` walks them out of it. Nothing
puts them in. This is 08c's rule, that to walk and to make are each other's
undoing, at the one place where the prover meets it.

My lean: it is worth a ruling only if `?~` itself is to be asked of the states.
`mini` does not need it.

## 7. What this does to the questions

| The question                                                                             | From          | Now                                                                   |
| ---------------------------------------------------------------------------------------- | ------------- | --------------------------------------------------------------------- |
| Is a claim of rows asked by stepping it, so that `fits`, `level`, `folds` and `laws` go? | 08, 1         | Stands. Its cost in time no longer speaks against it                  |
| Is the prover a writer of expressions, and no stepper?                                   | 08c, 1        | Withdrawn as a question. It is how, and not what. Measured: step once |
| Does HC keep the scope, or the evaluator?                                                | 08b, 4        | Withdrawn, for the same reason                                        |
| Is a step one term?                                                                      | 08b, 1        | Agreed in 08c. Not tried here: this trial still makes the three       |
| Does what waits for a call show what it holds?                                           | 08b, 2        | Stands. The trial still has its list of names by hand                 |
| Does a piece say its kind?                                                               | 08a, 08b, 08c | Stands. The trial still tells a kind by its spelling                  |
| Can pieces be made into one piece?                                                       | 08c, 2        | The prover does not need it. It stands as a question of the language  |

## 8. To be ruled

1. The first question of 08: is a claim of rows asked in this one way, and do
   `fits`, `level`, `folds` and `laws` go? One claim is known that `laws`
   settles and this refuses (section 5).
2. Does what waits for a call show what it holds, and does a piece say its kind
   (08b, 2 and 3)?
3. Can a type be made from a list of values (section 6)? Only if `?~` itself is
   to be asked.

## 9. Limits

- **What is left is closures, and not data.** It cannot be indexed, read or
  written again. So the Executive's "index into the expression" and "rewrite it"
  are not tried here, and 08c's gain, that a use can be read off what is left,
  is not had. That no row is used unseen is argued as in 08, by the watcher.
- **A choice on something later steps both of its closures.** A fold in the one
  that is not taken is still counted among the states. That gives more states,
  and I argue the same answers. It was tried on one claim, `chose` of 08.
- **What a fold answers cannot be used with a row.** It is refused (section 5).
- **The list of names by hand, the kinds by spelling and the three are as in
  08.** Nothing of 08a, 08b or 08c was built into the language.
- One row or two, of single bits. The folds are told apart by the order in which
  they are met, and each way the places can be must meet the same folds with the
  same first states, or the claim is refused.
- The survey and the controls are compared with what 08's trial answered, which
  for the 42 is what the module and 19x answer.
- The times are one run each.

## 10. The trial, as run

### 10.1 The stepper

As 08, section 9.1, with these lines changed or added. `holds` now tells a later
also. `rowy` is the old `holds`. `forced` and `fw` give a later its states. In
`act`, a closure that names a row may now be chosen or mapped by something
later.

```hc
.tok {“row”}; .bad {“refused”}; .ctok {“held”}; .ltok {“later”};
.is-late {((_ .0) === ltok) $! {()}};
.holds {(((is-mark _) ? {<>} : {is-held _}) ? {<>} : {is-late _}) ? {<>} : {(_ === bad) ? {<>} : {(_ ~ Many) ?? {((_ |& {holds _}) .#) .> 0}}}};
.rowy {(((is-mark _) ? {<>} : {is-held _}) ? {<>} : {_ === bad}) ? {<>} : {(is-late _) ? {()} : {(_ ~ Many) ?? {((_ |& {rowy _}) .#) .> 0}}}};
.forced (.x, .m)^{(is-late x) ? {(x .1) m} : {((x ~ Many) ?? {holds x}) ? {[x & {un (forced [_, m])}]} : {[x]}}};
.fw (.a, .m)^{((a.#) = 0) ? {[]} : {forced [a .0, m]}};
  (hb = 1) ? {.h (b .0); (rowy a) ? {[bad]} : {.la ((holds a) ? 1 : 0);
    (s = “&”) ? {(la = 1) ? {[bad]} : {.rs ((a .0) & {[hopen [h, [_], [_], w]]});
      ((((rs |& {rowy (_ .0)}) .#) .> 0) ? {<>} : {((rs |& {holds (_ .0)}) .#) = 0}) ? {[rs & {un (_ .0)}]} : {[[ltok, .m^{[rs & {un (fw [_ .0, m])}]}]]}}} : {
    (s = “?”) ? {(la = 1) ? {.r (hopen [h, [], h .3, w]); (rowy r) ? {[bad]} : {[[ltok, .m^{(un (fw [a, m])) ? {.x (fw [r, m]); ((([] + x) .#) = 0) ? {[[]]} : {x}} : {[]}}]]}} : {(un a) ? {.r (hopen [h, [], h .3, w]); ((([] + r) .#) = 0) ? {[[]]} : {r}} : {[]}}} : {
    (s = “??”) ? {(la = 1) ? {.r (hopen [h, [], h .3, w]); (rowy r) ? {[bad]} : {[[ltok, .m^{(un (fw [a, m])) ? {fw [r, m]} : {[]}}]]}} : {(un a) ? {hopen [h, [], h .3, w]} : {[]}}} : {
    (s = “:”) ? {(la = 1) ? {.r (hopen [h, [], h .3, w]); (rowy r) ? {[bad]} : {[[ltok, .m^{.x (fw [a, m]); ((([] + x) .#) = 0) ? {fw [r, m]} : {x}}]]}} : {((([] + a) .#) = 0) ? {hopen [h, [], h .3, w]} : {a}}} : {[bad]}}}}}} : {
```

### 10.2 The rows

In place of 08, section 9.2. `Ways`, `ways`, `Seen` and `mini` are the module's,
and are not shown.

```hc
.nth (.xs, .i)^{.j_ 0; .out_ []; xs & {(j_ = i) ? {@out_ [_]; 0} : {0}; @j_ (j_ + 1); 0}; out_};
.mk {((_.#) .> 0) ?? {is-mark (_ .0)}};
.go (.a, .op, .b)^{[ev [(pad a) + op + ((((op.#) = 1) ? {is-name (op .0)} : {()}) ? {[]} : {pad b}), []]]};
.stage (.f, .ps, .end)^{.k_ 0; .ins_ []; .outs_ []; .dr_ [];
  .site (.first, .fn, .d)^{@ins_ (ins_ + first); @outs_ (outs_ + [fn]); @dr_ (dr_ + [d]); @k_ (k_ + 1); 0};
  .w (.a, .op, .b)^{.s (((op.#) .> 0) ? {“” + (op .0)} : {“”}); .A ((mk a) ? 1 : 0); .B ((mk b) ? 1 : 0);
    ((holds a) ? {<>} : {holds b}).! ? {0} : {
    ((rowy a) ? {<>} : {rowy b}).! ? {[[ltok, .m^{go [fw [a, m], op, fw [b, m]]}]]} : {
    (s = “”) ? {((A = 0) ? {(a .0) ~ Code} : {()}) ? {1} : {[bad]}} : {
    (A = 0) ? {[bad]} : {.av ((a .0) .1); .d ((a .0) .2);
    (B = 1) ? {.bv ((b .0) .1); .e ((b .0) .2);
      (s = “|&|”) ? {((end = 1) ? {<>} : {((av.#) = 1) ?? {(bv.#) = 1}}) ? {[[tok, ev [(pad [av]) + op + (pad [bv]), []], (d = e) ? {d} : {3}]]} : {[bad]}} : {
      ((s = “=”) ? {(d = e) ?? {((av ~ Bitz) ? 1 : 0) = ((bv ~ Bitz) ? 1 : 0)}} : {()}) ? {.eq ((ev [(pad [av]) + op + (pad [bv]), []]) ? 1 : 0); .k k_;
        .fn .m^{[((((nth [m, k]) .0) = 1) ?? {eq = 1}) ? 1 : 0]};
        site [[1], fn, d]; [[ltok, .m^{[((fn m) .0) = 1]}]]} : {[bad]}}} : {
    (holds b) ? {[bad]} : {
    (s = “&”) ? {((b .0) ~ Code) ? {[[tok, ev [[av] + op + b, []], d]]} : {[bad]}} : {
    (s = “+”) ? {(((b .0) ~ Many) ? {<>} : {(b .0) ~ Bitz}) ? {(end = 1) ? {[[tok, ev [[av] + op + b, []], d]]} : {a}} : {[bad]}} : {
    (s = “|”) ? {((b .0) = 0b) ? {[[tok, ev [[av] + op + b, []], d]]} : {((b .0) ~ Many) ? {.k k_;
        .fn .m^{[ev [[av] + op + (nth [m, k]), []]]};
        site [b, fn, d]; [[ltok, fn]]} : {[bad]}}} : {[bad]}}}}}}}}}};
  .marks ((ps |&| [1, 2]) & (.p, .i)^{[tok, (end = 1) ? {0b} : {p}, i]});
  .out (enter [f, [((ps.#) = 1) ? {marks .0} : {marks}], w]);
  [out, ins_, outs_, (((rowy out) ? {<>} : {((dr_ |& {(_ = (dr_ .0)).!}) .#) .> 0}) ? 0 : 1)]};
.parts (.claim, .sig, .ts)^{.f (sig ^ claim); .bad_ 0; .z (ts & {0b0});
  .E (stage [f, z, 1]); .Ps ((ways ts) & {stage [f, _, 0]}); .n ((E .1) .#);
  .fit ((([E] + Ps) |& {((_ .3) = 1) ?? {(((_ .2) .#) = n) ?? {(_ .1) = (E .1)}}}) .#);
  .next {(_ &|& Ps) & (.m, .P)^{.new ((P .2) &| {_ m}); (((new.#) = n).!) ? {@bad_ 1; 0} : {0}; new}};
  .reach {.more (((next _) | (Seen _)) .all); ((more.#) = (_.#)) ? {_} : {reach more}};
  (fit = ((Ps.#) + 1)) ? {.T (reach [E .1]); (bad_ = 1) ? {[]} : {[{un (fw [E .0, m])}, T]}} : {[]}};
.rowly (.claim, .sig, .ts)^{.p (parts [claim, sig, ts]); (((p.#) = 2) ? {[mini [p .0, (.m), [p .1]]]} : {[$!.unsettled]}) .0};
```
