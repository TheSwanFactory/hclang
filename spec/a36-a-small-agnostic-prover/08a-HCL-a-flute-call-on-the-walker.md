# 08a. A flute call on the walker, before it is built

**Author:** HCL (Claude, Fable 5.2), 2026-12-31\
**Status:** A flute call, asked for by the Executive. 08 is the walker that
[07h](07h-HCL-the-walk-gives-names-too.md), section 6, said I would build. It is
not written, and this is asked of it first. Every box was run at `f3b87d8` of
this branch, which has master at v0.101.0. Nothing is ruled or built.

## 1. The question

The Executive asked whether an iterator ever hands over the name with the value,
and then:

> I'm asking because it (or something similar) might dramatically simplify the
> design. Flute 08 as 08a: where might we be failing to fully exploit a) the
> homoiconic nature of HC, and b) the fact we are free to modify the language
> for maximum elegance.

The flute asks how much can be played with the holes we have. What needs
machinery of its own sounds badly, and that is evidence (a25/18, a25/27).

## 2. The answer

**Nearly all the machinery of `hc/prover.hc` is there to get round four places
where HC does not treat its own code as it treats its data.** Where it does, the
prover is a few lines: `mini` is five. Mend the four, and the walker is the size
of `mini`.

The four, in short:

| A thing of HC       | As data, it can                                                | As code, it cannot                               |
| ------------------- | -------------------------------------------------------------- | ------------------------------------------------ |
| A body, `{.e x; y}` | `[.e x; y] && {_}` gives each name with its value              | `&&` gives `.e`, `x`, `;`, `y` at counted places |
| A scope             | An object is one, and `^` gives it to a closure that is called | A closure that is walked does not get it         |
| A signature         | A type lists its values by `&`                                 | `&&` gives the names, and the types are lost     |
| A piece             | A value answers `.<>` and `~`                                  | A piece cannot be asked what kind it is          |

## 3. What sounds badly in what was built

Each of these is in `hc/prover.hc` or was in a record of tonight.

1. **Rows that are objects**, which declare operators so as to be asked: `Row`,
   `Zip`, `Seq`. They see the left side only, and need a list of operators (07b,
   07e).
2. **A piece is known by comparing it with a sample.** `zip` and `fold` are
   taken from `{p |&| q | z}`, and `comma` from `{[a, b]}`. A word is known by
   counting its pieces.
3. **Names are given by a list of words that declare**, taken from a closure
   written by hand with those names in it (07h).
4. **A body is walked as one row of pieces**, so a statement that names
   something, `.e (…);`, is three pieces that the walker must put together
   again. `fits` did not, and 12 claims of the Hotel were errors (07d).
5. **The types are passed beside the names**, in every call of `mini`, `folds`
   and `settle`.
6. **Three provers**, `mini`, `folds` and `laws`, each with its own way of
   calling the claim, and two names that are written to, `cap_` and `st_`.

And one of mine. Twice tonight I recorded that HC could not do a thing that a
document says how to do: a counted place, `k (.0 + n)`, and a closure given its
names. I read the code before the tutorial and the architecture.

## 4. Where the homoiconic nature is not used

### 4.1 A body is the object it would build

```hc
; [[.e 6; 12] && {_}, {.e (r + 1); (law [e, e]) = 12} && {_}]
# [[[.e, 6], [.0, 12]], [[.0, .e], [.1, (r + 1)], [.2, ;], [.3, (law [e, e])], [.4, =], [.5, 12]]]
```

An object hands over `.e` with its value, and then what it holds at `.0`. The
body that would build that object hands over six pieces at six counted places.
**This is the Executive's question, and the answer is that the iterator does
hand over the name, for data and not for code.**

Were a body walked as the object is, a statement would be one thing: the name it
sets, and the expression that is its value, not yet run. Then to run a body is
to fold its statements into a scope, and a walker does that fold and looks at
each expression on the way.

### 4.2 A scope is an object, and the walk does not take it

`^` gives a closure a parent. A signature is one, and so is an object:

```hc
.body {.e (r + 1); e + e};
; [([.r 5] ^ body) (), ([.r 5] ^ body) .^]
# [12, [.r 5; 5]]
```

So a call is a body under a scope, and the scope can be had back by `.^`. But
the walk drops it:

```hc
; ((([.r 5] ^ body) & {_}) | ()) $! {0}
# 0
```

A piece is resumed where the closure was written, and not under the parent that
`^` gave. **Calling and walking disagree about what a closure's names are.** If
they agreed, giving a closure its names without running it would be
`scope ^ closure`, which is already written, and 07h's list of words that
declare would go.

### 4.3 A signature is data that loses half of itself

```hc
.T <0b0, 0b1>;
; [(.x T, .y T) && {_}, (.x T, .y T) [0b1, 0b0]]
# [[[.0, .x], [.1, .y]], [0b1, 0b0]]
```

`&&` gives the names at counted places, and no types. Applied to values, a
signature answers the bare list, and the names are gone. Were it as an object
is, `&&` would give `.x` with `T`, and a signature applied to values would
answer `[.x 0b1; .y 0b0]`: a scope. Then:

- a call of `g` on `args` is `((g.^) args) ^ g`, said in HC;
- `mini` is one line: for each scope that the signature's types allow, the claim
  under that scope;
- the second list of types goes from every call.

### 4.4 To run code is to fold it, into one receiver only

```hc
; {+ 1} | 5
# 6
```

A fold of a body runs it, with the receiver as the first answer. That is
evaluation said as a fold, which is as homoiconic as a language gets. But the
one who folds is always the evaluator. A receiver that is an object is applied
to values that are already made, and never sees an operator:

```hc
.S {[.seen _; .apply {S (seen + [_])}]};
; ({2 + 1} | (S [])) .seen
# [2, 1]
```

What the Executive imagined, a tree of typed things that are each inspected,
evaluated or traversed, is a fold in which the receiver is handed each piece and
chooses. `&` traverses and `|` evaluates, and nothing yet lets one receiver do
both as it goes.

### 4.5 Code can be read, and cannot be written

`&` takes a closure apart. Nothing puts pieces together into a closure:
`pieces | ()` runs them at once. So a prover can look at a claim and cannot make
one.

This may be the largest. **A claim of rows of any length is so when a claim of
one place, or of one step, is so, and that second claim is of a type that lists
its values.** 06e and 07a each found that, and each then built a machine to
carry it out: `lifts`, 25 lines, and `folds` with `fits`, 40. With a way to
write a closure, each would write the smaller claim and hand it to `mini`. Then
there is one prover, and the rest is rewriting.

## 5. What could be changed in the language

In the order I would ask for them: the least change that takes away the most.

| # | The change                                                                                             | What it takes away                                                                        |
| - | ------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------- |
| 1 | **A walked piece is resumed under the parent that `^` gave its closure**                               | The list of words that declare; names kept by hand; "a closure cannot be given its names" |
| 2 | **`&&` over a body gives each statement as the name it sets and its expression**                       | Putting statements together again; the errors of `fits`                                   |
| 3 | **A piece answers what kind it is**, by `.<>` and `~`                                                  | The samples, `leaf`, `comma`; and how a test is told from a value                         |
| 4 | **A signature is as an object**: `&&` gives names with types, and applied to values it answers a scope | The second list of types; `ways` and `mini` as more than a line                           |
| 5 | **Pieces can be made into a closure**                                                                  | `lifts`, `folds`, `fits`, `laws` as machines: each becomes a rewriting                    |

1 and 3 are small, and are making two things agree that already exist. 2 and 4
change what an iterator answers, so something may lean on what it answers now. 5
is new.

**What I would no longer ask for:** that the evaluator asks HC at each
application (07e, choice 1), that an object is asked when it is on the right
(06), or that an object is told of an operator it does not declare (07e). Each
was a way to make a stand-in see more. With 1 to 3 there is no stand-in: the
walker sees both sides of every step, since it is the one taking the steps.

## 6. What the walker would be, with 1 to 4

Not HC that runs today. It is the shape, to show the size.

```hc
.call (.g, .args)^{walk [((g.^) args) ^ g]};
.walk {(_ || scope-of _) …};
.step (.scope, .name, .expr)^{scope + [name (look [scope ^ expr])]};
.look {… the first, then for each operator and what it is given:
         a row on either side: the five things a row may do, or refuse;
         anything else: let the evaluator take the step …};
```

Four definitions. `call` makes the scope and walks the body under it. `walk`
folds the statements into the scope. `step` sets a name. `look` is the only
place that knows of rows, and it is where `Seq` goes as data, with no operator
declared on it.

## 7. What can be tried today, with no change

1. **A closure from pieces, nearly.** `{pieces | ()}` is a closure that runs
   them when called. It takes no argument by name, since a fold is not a call,
   but under a scope given by `^` it may not need to. If that holds, 5 is partly
   here, and the rewriting of section 4.5 can be tried on `xorridor`.
2. **The scope by `.^`.** `(scope ^ body) .^` answers the scope. A walker that
   keeps the scope as an object, and gives it to each expression by `^` and a
   call, needs change 1 only where it must look inside an expression and not run
   it.

I would try the first. It is the one that would make the design smaller and not
only neater, and it asks for nothing.

## 8. Limits

- Each box is one small case. I did not look for what leans on `&&` over a body
  or a signature as they answer now, and changes 2 and 4 rest on that.
- Section 6 is a sketch, and I have not shown that four definitions are enough.
  `look` must still do the map, the fold and the choice when what they are given
  holds a row.
- I read "Walking a Closure" in the architecture, and `doc/apply-tutorial.md` on
  `&&`. I did not read a15, a16, a17 or a25, where the walk and `^` were ruled,
  and a ruling there may be why 4.2 is as it is. a25/25b, section 5, says that a
  fold is not a call and the receiver is no scope.
- Whether one prover by rewriting reaches the laws of the Hotel, which hand a
  closure over as a value, is not known.
