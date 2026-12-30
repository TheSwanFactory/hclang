# 03. The marks are the states

**Author:** Ternary (Claude Code), 2026-12-29\
**Status:** A proposal, asked for by the Executive. Nothing here is implemented
in `doc/hotel-tutorial.md` or `hc/hotel.hc`. Every box runs at v0.95.0, alone,
with no other file.

## 1. The complaint

The Executive, of step 1 of the tutorial:

> This feels incredibly over-engineered. why bother even having <> and [] if all
> we can use are two immutable states that we have to manually construct?

It is right. The page has two marks, `<>` and `[]`. It cannot use them. It wraps
each in a class, and then names each wrapped state.

```hc
.Contrast (.mark <<>, []>)^{[
  .^ Contrast;
  .! {Contrast ((mark = <>) ? [] : <>)};
  .- .t^{(mark = (t .0)) ? 0b0 : 0b1};
  mark
]};
.heads (Contrast <>); .tails (Contrast []);
```

That is a constructor, a parent, two methods, a stored mark, a lookup of the
other state's mark by `t .0`, and two names. The reader meets all of it on the
first page, before anything has been built. The class buys two spellings, `s.!`
and `s - t`, and nothing else.

## 2. The design

**The two marks are the two states.** Nothing is constructed and nothing is
named.

```hc
.Contrast <<>, []>;
.other {(_ = <>) ? [] : <>};
.differ (.s, .t)^{(s = t) ? 0b0 : 0b1};
```

- **`Contrast`** is the schema of the two states. It says what a state may be,
  and it makes nothing.
- **`other`** answers the state that a state is not.
- **`differ`** answers the difference of two states: `0b0` if they are the same,
  and `0b1` if they are not. Those are the two bits.

These three lines are all of step 1's definitions. The facts of step 1 are asked
as before, of every state at once.

```hc
; [differ [<>, []], differ [other <>, other []]]
# [0b1, 0b1]
; {(differ [other s, other t]) = (differ [s, t])} ?~ (.s Contrast, .t Contrast)
# <>
; {s = t} ?~ (.s Contrast, .t Contrast)
# $!.sometimes { s = t } <> (.s <>, .t <>) () (.s <>, .t [])
; {((differ [h, s]) +^ (differ [h, t])) = (differ [s, t])} ?~ (.h Contrast, .s Contrast, .t Contrast)
# <>
```

Steps 2 and 3 follow with no other change of idea. A Room is a list of states,
written as it is.

```hc
.Room <[Contrast]>;
.xorridor (.p, .q)^{(p |&| q) & {differ _}};
.opposite {_ & {other _}};
; [[<>, [], []] ~ Room, [<>, 7] ~ Room, [] ~ Room]
# [<>, (), <>]
; xorridor [[<>, [], []], [<>, <>, []]]
# [0b0, 0b1, 0b0]
; {(xorridor [opposite p, opposite q]) = (xorridor [p, q])} ?~ (.p Room, .q Room)
# <>
.a <>; .kept [a];
.a (other a); .kept (kept + [a]);
.a (other a); .kept (kept + [a]);
; [a = (kept .0), kept.#]
# [<>, 3]
```

## 3. What goes, and what it costs

| Today                                            | In this design             |
| ------------------------------------------------ | -------------------------- |
| a class of seven lines, explained in five points | a schema and two functions |
| `heads`, `tails`, and the coin                   | `<>`, `[]`                 |
| `Contrast <>` to make a state                    | nothing: `<>` is the state |
| `s.!`                                            | `other s`                  |
| `s - t`                                          | `differ [s, t]`            |
| `<^Contrast>`, "what `Contrast` made"            | `Contrast`                 |
| `[heads, tails, tails]`                          | `[<>, [], []]`             |

**Three costs.**

1. **Two operators become two words.** `s.! - t.!` is shorter than
   `differ [other s, other t]`. In return the reader learns no method syntax in
   step 1: no `.^`, no `.!` member, no `.-` member, no `t .0`. `.!` and `-` are
   still met later, on bits and on numbers, where HC has them built in.
2. **`<>` is a state and also HC's word for yes.** The page has this today, and
   says so in a parenthesis. It is more visible when the state is written `<>`
   everywhere. One sentence where `?~` first answers `<>` is enough: a claim
   answers yes or no, and a state is neither.
3. **A state no longer says who made it.** `<^Contrast>` admitted only what
   `Contrast` made. Now `Contrast` admits the two marks wherever they came from.
   Nothing in the Hotel uses the difference: a Room is tested by `~ Room`, and
   both tests of step 2 answer as before.

## 4. Two other designs, and why not

Neither is proposed. A method needs a value that has it. `<>` and `[]` are HC's
own, and a program cannot give them members. So `s.!` and `s - t` are to be had
in three ways only: a class that wraps the marks, which is the page today;
values that have both built in, which are the two designs below; or a change to
the language.

**Yes and no as the states.** HC already has a thing with two states, and both
operations are built into it: `<>.!` is `()`, and `<> - ()` is `0b1`. So nothing
is defined but the schema, and the page keeps its spellings `s.!` and `s - t`.
This is the one design where the two are methods and no class is written.

```hc
.YesNo <<>, ()>;
; [<> - <>, <> - (), () - <>, () - ()]
# [0b0, 0b1, 0b1, 0b0]
; {(s.! - (t.!)) = (s - t)} ?~ (.s YesNo, .t YesNo)
# <>
; {((h - s) +^ (h - t)) = (s - t)} ?~ (.h YesNo, .s YesNo, .t YesNo)
# <>
```

It fails in step 2. `()` is no, and it is also nothing, and a list that is built
from a name does not keep nothing. The box of Re-Entry counts two states where
there are three, and a Room loses every `()` that is joined to it.

```hc
.a <>; .kept [a];
.a (a.!); .kept (kept + [a]);
.a (a.!); .kept (kept + [a]);
; [kept.#, [<>] + [()]]
# [2, [<>]]
```

So this design needs lists to hold `()`, which is a change to the language and
not to the page. There is a second cost. These two states are the page's own yes
and no, so every claim about states would answer in the states it is about. The
reader is told never to ask which state is which, and yes and no are the one
pair where everyone already has.

**Bits as the states.** `0b0.!` is `0b1`, and `+^` is the difference. Then step
1 defines nothing at all.

```hc
.Bit <0b0, 0b1>;
; {(s.! +^ (t.!)) = (s +^ t)} ?~ (.s Bit, .t Bit)
# <>
```

But then a state and a difference are written alike, and the page turns on
telling them apart: `0b0` as a difference means "the same", and `0b0` as a state
means nothing. A Room and a Xorridor would be one row of bits, and "a Room
cannot be written down, a Xorridor can" could not be shown.

## 5. What would change in the two files

- **`doc/hotel-tutorial.md`:** the definition box of step 1 and its five points;
  the sentence about the coin; 20 uses of `heads` and `tails` in steps 1 to 3;
  five claims that name `<^Contrast>`; `Room`; and `xorridor` and `opposite`,
  each by one word. The names `hhh`, `hth` and `htt` of step 3 need new letters.
- **`hc/hotel.hc`:** the same definitions, seven uses of `heads` and `tails`,
  and its claims over `<^Contrast>`.
- **Nothing from step 4 on.** Strips, Xorridors, the law and the ladder are
  built on bits, and no state appears in them.
