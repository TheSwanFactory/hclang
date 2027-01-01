# 07h. The walk does give a closure its names. 07g was wrong

**Author:** HCL (Claude, Fable 5.2), 2026-12-31\
**Status:** A correction to
[07g](07g-HCL-what-the-closure-walk-does-and-does-not.md), after the Executive
said what the walk was meant to be. Every box was run at master `247ec73`
(v0.100.0). Nothing is ruled or built.

## 1. What the Executive said

> Walk is not supposed to be law specific, but a general analysis tool.

> What I imagined is that it walks a tree of typed objects, each of which could
> be inspected or evaluated or traversed.

## 2. The answer

**That is what is there, but for "typed".** 07g said that HC has no way to give
a closure its names without running it. That is false. I had not read "Walking a
Closure" in `doc/extra/ARCHITECTURE.md`, which says how: a fold resumes the
pieces, and a piece looks first in what that fold declares.

## 3. The three, each run

```hc
.cayley (.x, .y)^{x + y};
.alone (.law, .r)^{.e (r + 1); (law [e, e]) = 12};
.k (alone & {_});
; k
# [.e, (r + 1), ;, (law [e, e]), =, 12]
```

**Traversed.** `&` over a piece gives its pieces: `(k .3) & {_}` is
`[law, [e, e]]`.

**Evaluated, with its names given.** Put the declarations first, and fold:

```hc
.d ({.law 0; .r 0;} & {_}); .semi (k .2);
.given [d .0, cayley, semi, d .3, 5, semi];
; [(given + k) | (), alone [cayley, 5]]
# [<>, <>]
; [(given + [k .1]) | (), ((given + [((k .3) & {_}) .0]) | ()) === cayley]
# [6, <>]
```

The first is the whole body of `alone`, with `law` as `cayley` and `r` as 5, and
`alone` was not called. The second is one piece, `(r + 1)`, and one word, `law`.
The values are in hand: `cayley` and `5` are put into the list, not written in a
body. A name that an earlier statement sets is there too, when that statement is
in the same fold.

**Inspected.** Two pieces can be compared, and a piece can be counted. That is
all.

## 4. What is missing, and it is small

1. **A piece cannot be asked what it is.** A word, an operator, a declaration, a
   value, a closure and a group all answer `.<>` with a type of their own, and
   none with a kind. So `hc/prover.hc` tells an operator by comparing it with
   one taken from `{p |&| q | z}`, and a word by counting its pieces. This is
   the "typed" of what the Executive imagined, and it is also why a test could
   not be told from a value in [06c](06c-Ed-every-case-and-rows-first.md).
2. **A signature does not hand over words that declare.** `alone.^` gives `.law`
   and `.r`, and a fold does not take those as declarations. I took `d` above
   from a closure that I wrote with those names in it. A walker cannot write one
   for every closure it meets.

The second is one with what [06a](06a-HCL-a-mini-prover-in-hc.md) and
[07f](07f-HCL-settle-and-a-survey-of-the-documents.md) found: a signature does
not hand over its types either.

## 5. What this does to 07e and 07g

- **07g, section 3, is withdrawn** where it says a closure cannot be given its
  names, and that a name set in one step is gone in the next. Both are so only
  of a fold of one piece alone.
- **The walker of 07g, section 4, keeps no names by hand.** It gives each piece
  the declarations and the statements before it, in one fold.
- **Choice 1 of 07e is not needed**, as far as I can now see. The walk is the
  general tool, and the evaluator need not ask HC anything.
- What is left to rule is only section 4: whether a piece may be asked its kind,
  and whether a signature hands over its words.

## 6. What I will do

Build the walker on this, in `hc/prover.hc`, for a call of any closure: it
traverses, looks at the first object of each step and at what it is given, and
evaluates with the names given. Where it needs a declaration it cannot get, it
will refuse, and I will count how often that is.

## 7. Limits

- The boxes are of one closure with two names.
- I have not tried a closure that is handed on, as in `xs & {…}`, with names
  given this way.
- I read one section of the architecture, and not the specs it cites (a15, a16,
  a17, a25/25b).
