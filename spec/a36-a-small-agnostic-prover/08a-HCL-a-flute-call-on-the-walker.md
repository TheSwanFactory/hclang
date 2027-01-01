# 08a. A flute call on 08

**Author:** HCL (Claude, Fable 5.2), 2026-12-31\
**Status:** A flute call on [08](08-Ed-one-pass-step-the-claim.md), asked for by
the Executive. **It replaces what I pushed under this name at `96e6a07`**, which
was written a minute after 08 and before I had read it, and was of a walker that
nobody had proposed. Every box was run at `96e6a07` of this branch, on v0.101.0.
Nothing is ruled or built.

## 1. The question

> I'm asking because it (or something similar) might dramatically simplify the
> design. Flute 08 as 08a: where might we be failing to fully exploit a) the
> homoiconic nature of HC, and b) the fact we are free to modify the language
> for maximum elegance.

"It" is an iterator that hands over the name with the value. The flute asks how
much can be played with the holes we have. What needs machinery of its own
sounds badly, and that is evidence (a25/18, a25/27).

## 2. The answer

**08 has the right shape, and I would build on it and not on mine.** One pass. A
watcher that is shown each step and says go on, open it, or here is the answer.
A row that is a real row of one place, so that the real operators run. That last
is better than anything I built tonight: no `Seq`, and nothing to ask "on the
right".

**It sounds badly in one place, and it is the place the Executive pointed to.**
08 takes two things as fixed that are not:

1. **That code is walked as a flat row of words with no kinds.** So 34 of the
   stepper's 76 lines put the tree together again and tell the kinds apart by
   how a word is spelled.
2. **That only the evaluator may fold code.** So the stepper is a second account
   of the order in which terms are applied, checked by 22 calls, and up to
   thirty times slower.

**The iterator that hands over the name is what mends both.** In HC an
expression is a first answer, and then steps: a name or an operator, and what it
is given. That is a row of pairs, a name with a value, and `||` is the fold of
such a row. Were an expression walked so, to run it is one `||`, and to watch it
is the closure given to that `||`.

## 3. What sounds badly in 08

By counting section 9.1 of 08, the stepper:

| What the lines are for                                            | Lines |
| ----------------------------------------------------------------- | ----- |
| Putting statements, lists and steps together again from the words | 25    |
| Telling a closure that names a row, and holding it                | 14    |
| Taking a step, and what the watcher said                          | 10    |
| Giving a closure its names                                        | 10    |
| Telling the kinds of pieces apart, by type and by spelling        | 9     |
| Marks, and carrying nil                                           | 8     |

1. **The tree is built again.** `said` cuts at `;`. `items` and `expr` keep
   three names that are written to, to know whether the next word is a first
   object, an operator or what is given. `elems` cuts a list at its commas. The
   parser had all of this, and the walk gives it back as one row.
2. **A kind is told by spelling.** A name begins with `.`, a word that is looked
   up begins with one of 53 letters, and an operator is what is left. 08 offers
   to mend this and says it is not needed (6.2). I think it is the flute's
   clearest note: a program reads its own code by the first letter.
3. **The names are in a list written by hand**, `reg`, one for every name that
   any closure of the claim is given. 08 asks for the signature's words in its
   place (6.1).
4. **Nothing is folded.** The stepper writes to nine names from inside maps, 22
   times, since a fold of pieces runs them. I did the same in `fits`.
5. **The watcher names operators by their spelling**, `“|&|”`, `“&”`, `“+”`,
   `“|”`, `“=”`, and the stepper `“?”`, `“??”` and `“:”`. These are the kernel,
   so it is the right list. It is still by spelling.
6. **A value is marked by putting it in a list with a closure that answers a
   word**: `{“row”}`, `{“held”}`, `{“refused”}`. Nothing in HC but an error
   holds an English word.
7. **It is slow**: 58 seconds for a claim of four folds, where `laws` takes 2.

None of these is a fault in 08. Each is 08 being careful to ask little of HC.

## 4. Where the homoiconic nature is not used

### 4.1 An expression is a row of names with values, and is not walked as one

```hc
; [[.a 1; .b 2; 9] && {_}, {a + b * c} && {_}, {f [x, y] .z} && {_}]
# [[[.a, 1], [.b, 2], [.0, 9]], [[.0, a], [.1, +], [.2, b], [.3, *], [.4, c]], [[.0, f], [.1, [x, y]], [.2, .z]]]
```

An object hands over each name with its value. An expression hands over its
words at counted places. But `a + b * c` is `a`, then `+` given `b`, then `*`
given `c`. **The operator is the name, and what follows is its value.** So it is
this row: `a`, then `[+, b]`, then `[*, c]`. And `f [x, y] .z` is `f`, then
`[.0, [x, y]]` or some such for a step with no name, then the name `.z` with
nothing given.

A body is the same one level up: `{.e (r + 1); y}` is the name `.e` with an
expression, and then `y`, as `[.e 6; 12]` is.

**This is the Executive's question answered: the iterator hands over the name
for data, and a count for code.** Were it the name for code too, then:

- to run an expression is `||` over it: the answer so far, then each name
  applied and given its value;
- to watch it is to look at each pair before applying it;
- `said`, `items`, `expr`, `elems`, `rest` and the spelling go. That is the 25
  lines and most of the 9.

### 4.2 To run code is a fold, and only the evaluator may be the one who folds

```hc
; {+ 1} | 5
# 6
```

The architecture says that a walk is evaluation stopped before each term's last
step, and that a fold is where words turn back into code. So HC already says
that to run is to fold. But the fold of code cannot be given a closure of one's
own: `|` over pieces runs them all. **The stepper is that fold, written again in
HC, so as to be let in.**

With 4.1 there is nothing to write again. The order of the steps is the order of
the row, which the parser made. What is left for HC to say is one step: the
answer so far, a name, and what it is given. 08 already has that step run by HC
whole: `[a, op, b] | ()`.

### 4.3 HC can hold a call, and its walk forgets what it holds

08 found this (6.4) and does not ask for it. I found it from the other side:

```hc
.body {.e (r + 1); e + e};
; [([.r 5] ^ body) (), ([.r 5] ^ body) .^, ((([.r 5] ^ body) & {_}) | ()) $! {0}]
# [12, [.r 5; 5], 0]
```

A closure under a scope runs with its names, and gives the scope back by `.^`.
Walked, it has lost them. **Calling and walking disagree.** 08 asks instead that
a signature give its words (6.1), so that they can be put first in each fold.
That mends the list written by hand, and leaves the disagreement, and 10 lines.

### 4.4 A signature applied to values forgets the names

```hc
.T <0b0, 0b1>;
; [(.x T, .y T) && {_}, (.x T, .y T) [0b1, 0b0]]
# [[[.0, .x], [.1, .y]], [0b1, 0b0]]
```

08 says that a held call cannot be made from names in hand. This is why. Were a
signature applied to values to answer `(.x 0b1, .y 0b0)`, a call of `g` on
`args` is `((g.^) args) ^ g`, said in HC. That is 08's `enter` and `bind`.

## 5. What could be changed in the language

Against 08's own asks. In the order I would take them.

| # | The change                                                                                                                                                      | 08                    | What it takes from the stepper            |
| - | --------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------- | ----------------------------------------- |
| 1 | **`&&` and `\|\|` over an expression hand over each step as its name and what it is given; over a body, each statement as the name it sets and its expression** | Not asked             | The 25 lines, and most of the spelling    |
| 2 | **A piece says its kind**                                                                                                                                       | Offered, 6.2          | The rest of the spelling; marks by a word |
| 3 | **A closure under a scope is walked under it**                                                                                                                  | Found, 6.4, not asked | The list by hand, `bind`, and 6.1         |
| 4 | **A signature applied to values answers them with their names**                                                                                                 | Not asked             | `enter`                                   |

With these four I would **not** ask for 6.1. It gives words to put first in a
fold, and 3 makes that fold unneeded.

**One thing to rule, which is larger than any of these: where the order of
application is said.** 08 says it twice, in the evaluator and in the stepper.
There are three ways to say it once:

1. **In the evaluator, which is given a watcher.** This is `inquiry.ts`, 121
   lines that know no operation. 07h withdrew it and 08 agrees. I now think that
   was too quick: 08's stepper is that hook written in HC.
2. **In the row that the parser makes** (change 1). Then nobody says it again.
   The evaluator folds the row, and so may anyone.
3. **In HC, with the stepper as the evaluator.** One account, and the largest
   change.

**My lean is the second.** It is the homoiconic one: the order is in the data.
It is what the Executive's question was pointing at. And it leaves the third
open, since an evaluator that is one `||` is small enough to be written in HC.

## 6. What the stepper would be

Not HC that runs today. It is the shape, to show the size.

```hc
.call (.g, .args, .w)^{body [((g.^) args) ^ g, w]};
.body (.c, .w)^{(c || …) each statement: the name, and (steps [its expression, w])};
.steps (.e, .w)^{e || (.so-far, .name, .given)^{.said (w [so-far, name, given]); …
    go on: [so-far, name, given] | ();   open it: call [so-far, given, w];   else: said}};
```

Three definitions where 08 has thirty. The watcher of 08, its 29 lines for rows,
is unchanged: it is already small, and it is the part that is the prover.

## 7. What 08 has that my first flute missed

I wrote that the largest thing missing was that code cannot be written, so that
a claim of rows could be rewritten as a claim of one place and given to `mini`.
**08 does that with no rewriting**: it gives the real claim a real row of one
place. So that is withdrawn. Code that writes code may be wanted one day, and
the prover does not need it.

## 8. To be ruled

1. Is an expression walked as its steps, a name with what it is given (change
   1)? What does `&&` then answer for a step with no name, as in `f x`?
2. Where is the order of application said (section 5)?
3. Changes 2, 3 and 4.

## 9. Limits

- **I did not run 08's trial.** The counts of section 3 are of its text.
- Section 6 is a sketch. A choice, `?` and `:`, and a closure that is handed on,
  are in 08's `act` and `hopen`, and I have not shown where they go. They may
  not get smaller.
- Change 1 changes what `&&` and `||` answer over code. I did not look for what
  leans on what they answer now. `hc/symbolic-closures.hc` walks with `&`.
- I read "Walking a Closure" in the architecture, and not a15, a16, a17 or a25,
  where the walk and `^` were ruled. a25/25b, section 5, says that a fold is not
  a call and the receiver is no scope. That may be why 4.3 is as it is.
- Whether `a + b * c` is steps from the left for every operator, I took from the
  architecture's "a tight expression is one atom" and from how 08's `expr` goes.
  I did not check it against the grammar.
