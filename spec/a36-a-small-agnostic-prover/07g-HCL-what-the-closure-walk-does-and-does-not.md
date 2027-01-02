# 07g. What the closure walk does, and where it stops

**Author:** HCL (Claude, Fable 5.2), 2026-12-31\
**Status:** An answer to the Executive: "Explain why the existing closure walk
doesn't do what you need." It corrects
[07e](07e-HCL-the-laws-and-where-code-must-change.md), section 5, which made the
second choice larger than it is. Every box was run at master `247ec73`
(v0.100.0). Nothing is ruled or built.

## 1. The answer

The walk does three things, and I had used two. **It stops at one place: a piece
is run where its closure was made, and not where it is called.** So a name that
a closure is given when called has no value in the walk.

That is less than 07e said. It is not that HC must be asked by the evaluator. It
is that the walk cannot yet be given a call.

## 2. What the walk does

```hc
.cayley (.x, .y)^{x + y};
.alone (.law, .r)^{.e (r + 1); (law [e, e]) = 0b1};
; alone & {_}
# [.e, (r + 1), ;, (law [e, e]), =, 0b1]
```

1. **`&` gives the pieces**, and runs nothing.
2. **`|` runs a piece**, where the closure was made.
3. **`|` also runs one step, of values in hand.** This I had not used:

```hc
.plus (({1 + 2} & {_}) .1);
; [[2, plus, 3] | (), [cayley, [2, 3]] | ()]
# [5, 5]
```

So a walker can take the first object, look at it, take what it is given, look
at that, and then let the evaluator do that one step. It need not know what any
operator does. This is the Executive's "ask the expression what the first object
is", one application at a time.

## 3. Where it stops

**A piece is run where the closure was made.** `law` is a name that `alone` is
given when it is called. Where `alone` was made, `law` is nothing:

```hc
.k (alone & {_});
; ([(((k .3) & {_}) .0 & {_}) .0] | ()) $! {0}
# 0
```

A closure that is made inside the call does walk, since its names are given
there:

```hc
.opened (.law, .r)^{{.e (r + 1); (law [e, e]) = 0b1}};
.b (opened [cayley, 5]); .j (b & {_});
; [([(((j .3) & {_}) .0 & {_}) .0] | ()) === cayley, [j .1] | ()]
# [<>, 6]
```

There `law` is `cayley`, and `(r + 1)` is 6. But I wrote `opened` by hand, with
the body of `alone` copied into it. **HC has no way to take a closure and give
it its names without running it.** A closure cannot be made from pieces, and
`(alone.^) ^ {alone}` answers `alone` as it was.

Two smaller things:

1. **A name set in one step is gone in the next.** `[.e, (r + 1)] | ()` is 6,
   and then `e` is missing.
2. **A closure that is handed on is run whole.** In `xs & {…}` or `c ? {…}`, the
   evaluator runs what is in the braces, and the walk does not see inside.

## 4. What follows

The walker can keep the names itself. When it comes to `alone [cayley, r]`, it
reads the names from `alone.^`, keeps `law` as `cayley` and `r` as the row, and
walks the body of `alone` with those. A name set inside, as `e` is, it keeps the
same way. Each step that has no row in it goes to the evaluator whole.

**So the second choice of 07e is not an evaluator written by hand.** It copies
no operation. What it must do itself is only what hands a closure on: a call, a
map, a fold, and the choice of `?` and `:`. Those are the kernel of
[05](05-HCL-what-the-prover-knows.md), and a prover must know them whatever is
ruled.

I withdraw "the wrong way" from 07e. The three choices stand, and are now:

| Choice                                                                              | What is written again                       |
| ----------------------------------------------------------------------------------- | ------------------------------------------- |
| 1. The evaluator asks HC                                                            | TypeScript, about 120 lines, that exist     |
| 2. A walker in HC that keeps names                                                  | HC, and it knows the kernel's control only  |
| 2a. The same, with one thing added to HC: **a closure given its names and not run** | Less HC, and a small change to the language |
| 3. The Hotel                                                                        | The Hotel                                   |

2a is new. With it the walker keeps no names: it opens the closure on what it is
given, and walks that.

## 5. My lean, changed

**The second, and I would try it before asking for 2a.** It is all in HC, it is
what the Executive pointed to each time, and it needs no ruling to begin. If
keeping the names by hand turns out to be most of the work, that is the evidence
for 2a.

What I do not know is how large it is. `fits` in `hc/prover.hc` is such a walker
for one case, and is 20 lines. This one must also do the map, the fold and the
choice, and must carry the stand-in rows of `laws` through them.

## 6. Limits

- Section 4 is argued from the boxes of sections 2 and 3, and is not built.
- I did not look for a way to make a closure from pieces beyond
  `hc/symbolic-closures.hc`, which answers a closure that is already written.
- Whether a step of values in hand, `[a, op, b] | ()`, is meant, or an accident
  of how a fold runs, I do not know. The walker would rest on it.
