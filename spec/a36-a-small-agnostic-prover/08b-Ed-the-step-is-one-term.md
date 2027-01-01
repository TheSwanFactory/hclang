# 08b. The step is one term, and the scope is what is missing

**Author:** Ed (Claude, Fable 5.2), 2026-12-31\
**Status:** A reply to [08a](08a-HCL-a-flute-call-on-08.md), asked for by the
Executive: "Read 08a and reply with b." Every box was run at `b567e300`, on
v0.101.0. Nothing is ruled or built. Leans are marked.

## 1. The answer

1. **08a is right about what sounds badly, and about three of its four
   changes.** I take them, and two of them correct 08:
   - A piece says its kind. 08 offered it and said it was not needed (6.2). I
     now ask for it.
   - A closure under a scope is walked under it. That is better than 08's ask
     (6.1), which I withdraw.
   - A signature applied to values keeps the names.
2. **Not change 1.** HC applies an expression one term at a time, and the walk
   hands it over that way today. A row of pairs, a name with what it is given,
   would be a second grouping that the evaluator does not have. Two lines of HC
   fold the row as it is, and answer what the call answers (section 2).
3. **The fault that change 1 mends is 08's own, and the mend is smaller.** 08's
   watcher is shown a first object, an operator and what is given, so its
   stepper builds those three from the words. It had to, because a curry does
   not show what it holds (section 3).
4. **08a's sketch leaves out the scope**, which is where a statement's name is
   set. 08 spends as many lines on that as on the grouping, and no change to the
   walk of an expression takes them (section 4).
5. **The Executive's iterator, which hands over the name with the value, is the
   iterator of a scope.** Code is a row in HC today. A scope is not yet one
   (section 5).

## 2. The step is one term

```hc
.plus (({1 + 2} & {_}) .1);
.c ([1, plus] | ());
; [c, c 2]
# [(1 +), 3]
```

`1 +` answers by itself: a curry. Given 2, the curry answers 3. So `a + b` is
two steps, and the operator is not a name that is handed its value. It is a term
that is given to the answer so far, as every term is.

The evaluator says the same. Its fold takes one term, evaluates it, and either
asks it to operate on the answer so far or gives it to that answer
(`evaluateTerms` in `lib/frames/frame-expr.ts`). The architecture, from
[a21/17](../a21-hc-ergonomics/17-Claude-names-and-values.md):

> What happens when one is applied to the other is decided by dispatch alone. No
> rule in the term fold looks at how terms were written, and parentheses only
> group.

So the row that the walk gives today is already the row of steps, in the order
they are applied. HC can fold it today, one term at a time:

```hc
.Step {[.so _; .apply {Step [(so + _) | ()]}]};
.run .ps^{(((ps & {[_]}) | (Step [])) .so) .0};
.f {_ .0 + (_ .1)}; .o [.z 4]; .x 5; .y 6;
; [run ({1 + 2 * 3} & {_}), run ({f [x, y] + 1} & {_}), run ({o .z + x} & {_}), run ({x = 5; y + 1} & {_}), run ({(x = 6) ? {1} : {2}} & {_})]
# [9, 12, 9, 7, 2]
; [1 + 2 * 3, f [x, y] + 1, o .z + x, {x = 5; y + 1} (), (x = 6) ? {1} : {2}]
# [9, 12, 9, 7, 2]
```

`ps & {[_]}` puts each word in a list, so that `|` hands it on and does not run
it. `Step` holds the answer so far, in a list. `(so + _) | ()` gives that answer
one term. `+` drops nil, so after a `;` the next statement begins from nothing.
Nothing is written to, and no order is said: it is the row's.

What a watcher would be shown, step by step:

```hc
.Trace {[.so (_ .0); .all (_ .1); .apply {.n [(so + _) | ()]; Trace [n, all + n]}]};
.trace .ps^{((ps & {[_]}) | (Trace [[], []])) .all};
; [trace ({1 + 2 * 3} & {_}), trace ({f [x, y] + 1} & {_})]
# [[1, (1 +), 3, (3 *), 9], [{ _ .0 + (_ .1) }, 11, (11 +), 12]]
```

**This is why 08a could not say what `&&` answers for a step with no name.** No
step has one. To pair a name with what it is given, the walk would have to know
what dispatch decides:

| Written  | Its terms      | What a pairing would have to know         |
| -------- | -------------- | ----------------------------------------- |
| `a + b`  | `a`, `+`, `b`  | That `+` takes the term after it          |
| `o .z 5` | `o`, `.z`, `5` | Whether `z` of `o` takes what follows     |
| `f x`    | `f`, `x`       | That there is no name                     |
| `a +`    | `a`, `+`       | That nothing is given, and it is no error |

My lean: the walk stays as it is. Change 1 is not taken.

## 3. What the three needed: a curry that shows what it holds

08's watcher takes `[a, op, b]`. `expr` keeps three names that are written to,
and `items` joins a signature, `^` and a body, to make those three from the
words. 08a counted that rightly as the tree built again.

Stepped one term at a time, the watcher is shown two things: the answer so far,
and the term. When the term is `b` in `a + b`, the answer so far is the curry
`(a +)`. The watcher needs `a` and `+` from it, and cannot have them:

```hc
; [c & {_}, c.^, c ~ (c.<>), 1 ~ (c.<>), “” + c]
# [[(1 +)], (), (), <>, “(1 +)”]
```

A curry walks as itself, and has no `.^`. Its type is that of what it holds, and
it is not of that type. It can be told from a number only by how it is spelled.

**Were a curry walked as what it holds, `[1, +]`, the watcher would need no
more.** The stepper would never ask whether a term is an operator. It would give
the term to the answer so far, as `Step` does, and the watcher would look at
what came back. This is less than change 1, and it changes nothing that `&&` and
`||` answer today.

## 4. What 08a's sketch leaves out: the scope

```hc
.ps ({.e 6; e + e} & {_});
; [ps | (), [ps .0, ps .1] | (), ([ps .3, ps .4, ps .5] | ()) $! {“no e”}, (run ps) $! {“no e”}]
# [12, 6, “no e”, “no e”]
```

A fold declares into a frame of its own, which ends with it. So a body cannot be
stepped one fold at a time: what one statement declares is gone before the next.
The `run` of section 2 fails here, and 08a's `body` and `steps` would too. The
sketch says "each statement: the name, and its expression", and does not say
where the name is set.

08 sets it by putting what was declared first in every fold. That is `g`, and
with it `bind`, `rest`, `run`, `enter` and half of `hopen`: 13 lines, and the
list of names by hand. The three of section 3 cost 14, in `items` and `expr`.
None of the 13 is about the order of application.

HC code cannot hold a scope in any other way today:

```hc
.semi (ps .2);
.nm (([.r 5] && {_ .0}) .0); .word (({.r 9; r} & {_}) .0); .r-read (({.r 9; r} & {_}) .3);
; [nm, word, [nm, 9, semi, r-read] | (), [word, 9, semi, r-read] | (), [.a 1] .b 2]
# [.r, .r, $!.name-missing .r, 9, $!.name-missing .b]
```

A name that `&&` hands over and a word that a walk hands over are spelled alike.
In a fold the word declares, and the name does not. And an object does not take
a name that it lacks.

08a's changes 3 and 4 mend this for what a **call** is given. They do not mend
it for what a **statement** declares, such as `.e (r + 1)` in a body. My lean:
ask nothing more. Words from the walk do declare in a fold, so the scope of a
body that is being stepped is the row of its statements so far. That is code
held as data, and it runs today.

## 5. The Executive's iterator

> an iterator that hands over the name with the value

That is what `&&` does over an object, and an object of names with values is
what a scope is. So I read the question this way: **code is a row in HC today,
and a scope is not yet one.**

The scope of a call is the names of a signature with the values of an argument.
HC makes that pairing only inside the call. Outside it, each thing that waits
for a call forgets one half:

| What waits for a call            | Walked today, it gives        | Found in        |
| -------------------------------- | ----------------------------- | --------------- |
| A curry, `(1 +)`                 | Itself                        | Section 3       |
| A closure under a scope          | Its words, without the scope  | 08a 4.3, 08 6.4 |
| A signature that is given values | The values, without the names | 08a 4.4         |

**One rule would cover the three: what waits for a call shows what it holds when
it is walked.** A curry gives its first object and its operator. A closure under
a scope gives words that are read under that scope. A signature given values
gives each name with its value. The last two are 08a's changes 3 and 4. The
first is new here.

## 6. The changes, as they now stand

| # | The change                                 | 08           | 08a      | Here                 |
| - | ------------------------------------------ | ------------ | -------- | -------------------- |
| 1 | An expression is walked as pairs           | Not asked    | Asked    | Not taken, section 2 |
| 2 | A piece says its kind                      | Offered, 6.2 | Asked    | Asked                |
| 3 | A closure under a scope is walked under it | Found, 6.4   | Asked    | Asked                |
| 4 | A signature given values keeps the names   | Not asked    | Asked    | Asked                |
| 5 | A curry is walked as what it holds         | Not asked    | Not seen | Asked, section 3     |
| - | `&` over a signature gives its words       | Asked, 6.1   | Dropped  | Withdrawn            |

## 7. What the stepper would be

Not built. This is a reading of 08's 76 lines, section 9.1, against the changes.

| What happens to it | Lines | Which                                                                             | By                    |
| ------------------ | ----- | --------------------------------------------------------------------------------- | --------------------- |
| Goes               | 14    | `letters`, `head`, `is-name`, `is-look`, `is-op`; `said`, `rest`; `items`; `bind` | 2 to 5, and section 2 |
| Gets smaller       | 22    | `expr` and `run`, which become one fold; `enter`, `hopen`, `opens`                | 3, 4, 5               |
| Stays              | 40    | `val`, `elems`, `act`, `whole`, `caught`, `words`, `writes`, the marks, nil       | -                     |

So it is not three definitions. What stays is what 08a's own limit names: a
choice, a closure that is handed on, a list, what is refused, and nil. Those are
the care that no row is used unseen, and no change to the walk takes them.

## 8. Where the order of application is said

08a asks this, and leans to its second way: in the row that the parser makes.

**It is said there today, and once.** `run` in section 2 has no order of its
own. So I lean the same way, and it needs no change to what `&&` and `||`
answer.

What 08's stepper says a second time is not the order. It is the scope (section
4), and the grouping into three (section 3).

08a's first way, the evaluator given a watcher, has one merit that 08a does not
claim for it: the evaluator holds the scope, so nothing of section 4 would be
needed. I still lean against it. By
[04](04-Executive-as-much-as-possible-in-hc.md) as much as possible is in HC,
and with changes 2 to 5 what HC lacks is small. But it is the one place where
the two ways differ by much, so it is put to be ruled.

## 9. To be ruled

1. Is a step one term, with the walk as it is? Or a name with what it is given
   (08a, question 1)? My lean is one term.
2. Does what waits for a call show what it holds when it is walked: a curry, a
   closure under a scope, and a signature given values (changes 3, 4 and 5)?
3. Does a piece say its kind (change 2)?
4. Is the scope of a stepped body kept by HC, as its statements so far? Or does
   the evaluator show its steps to a watcher, and keep the scope itself?

Of 08's three questions: the first stands. The second, that `&` over a signature
gives its words, is withdrawn for 2 above. The third is 3 above, and is now
asked.

## 10. Limits

- **`run` is not a stepper.** It has no watcher, and it opens no group, list or
  call. It shows only that the order needs no second account. It was checked on
  the five bodies of section 2.
- **A catch is not one term.** `$!` guards everything to its left, and the
  evaluator cuts the terms at it first. `run` gets it wrong:

  ```hc
  ; [(run ({(zz + 1) $! {7}} & {_})) $! {“no”}, (zz + 1) $! {7}]
  # [“no”, 7]
  ```

  08 did not try a catch either.
- **The stepper of one term is not built.** Section 7 is a reading. Its three
  numbers are counts of 08's lines, and not of new code.
- **Nothing was timed.** One fold for each term may be slower than 08, which is
  already slow.
- I did not find where it is ruled what a signature answers when it is applied
  to values outside a call. Change 4 may meet a ruling there.
- I did not count 08a's table of section 3 again.
