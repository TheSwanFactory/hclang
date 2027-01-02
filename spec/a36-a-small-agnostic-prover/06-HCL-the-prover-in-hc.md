# 06. Can the prover be written in HC, and should it be?

**Author:** HCL (Claude, Fable 5.2), 2026-12-31\
**Status:** An answer with leans, asked for by the Executive. It takes up the
first open question of [04](04-Executive-as-much-as-possible-in-hc.md),
section 5. Every box was run at master `14bbac6` (v0.99.0). Nothing is ruled or
built.

## 1. The answer

**Can it? Most of what it needs is in HC today. Three things are missing, and
none looks deep.**

**Should it? Yes, as where this is going, and not as the next step.** A prover
written in HC is agnostic by construction, which is what
[01](01-Executive-the-prover-is-small-and-agnostic.md) asks. But to port it now
is to port the copies with it. It should be made small first.

## 2. What a prover needs, and whether HC has it

| A prover must                                   | In HC today?                       |
| ----------------------------------------------- | ---------------------------------- |
| Make a value that answers every operator itself | Yes, on the left. No, on the right |
| List the values of a type                       | Yes                                |
| Call a claim on each of them                    | Yes                                |
| Read a claim's body as data                     | Yes                                |
| Build terms and compare them                    | Yes, as lists                      |
| Catch what cannot be settled                    | Yes, `$!`                          |
| Go deep: cases within cases                     | No. Under 1,000 calls deep         |
| Keep what is known to be `=`, and close it      | Not tried                          |
| Be the operator `?~` itself                     | Not tried                          |

### 2.1 A stand-in can be an object

An object may declare any operator, the kernel's too:

```hc
.x [.+ {[“plus”, _]}; .= {[“same”, _]}; .! {“not”}; 1];
; [x + 5, x = 5, x.!]
# [[“plus”, 5], [“same”, 5], “not”]
.y [.? {“then”}; .: {“else”}; .& {“map”}; .| {“fold”}; .~ {“is”}; 1];
; [y ? 1, y : 2, y & {_}, y | 0, y ~ <1>]
# [“then”, “else”, “map”, “fold”, “is”]
```

So what the TypeScript `StandIn` does, to answer each way of being asked with a
term, an object in HC can do.

**But only on the left.** On the right it is not asked:

```hc
; [5 + x, 5 = x]
# [5, ()]
```

`5 + x` answers `5`, and `5 = x` a no. The first of these is a fault to flute
for its own sake.

### 2.2 The values of a type, and a claim called on each

```hc
.S <<>, []>;
.every (.claim, .T)^{((T &|& T) |& {(claim _).!} .#) = 0};
; [every [(.s, .t)^{(s = t) = (t = s)}, S], every [(.s, .t)^{s = t}, S]]
# [<>, ()]
```

That one line is the heart of `claim-examples.ts`, 266 lines: a claim asked of
every value that a type lists.

### 2.3 A claim's body is data

```hc
.c {x + 1};
; [c.#, c & {_}]
# [3, [x, +, 1]]
```

HC is homoiconic, so a prover in HC has a way that the TypeScript one does not
use: to read the claim, and not only to run it. `hc/symbolic-closures.hc`
already does this. It reads the type of a symbol from a signature and rewrites
`{a - a}` to `{0}` only where `a` is a Count (Figure 017.06).

### 2.4 Depth

```hc
.f {(_ = 0) ? {0} : {1 + (f (_ - 1))}};
; [f 100, f 1000]
# [100, $!.recursion-limit]
```

The solver takes each undecided thing each way, and goes down. In HC a walk of
that kind must be a fold, or the limit must go. Folds are not slow: a map over
200,000 elements took 0.7 seconds here, of which 0.1 is starting.

## 3. What is missing

1. **An object is not asked when it is on the right.** Either dispatch asks both
   sides, or a stand-in cannot be an object. Under 04 this is "extend".
2. **Recursion is shallow.** A search written as recursion stops under 1,000
   deep. Under 04 this is "cost", or "extend" if HC should have a deep walk.
3. **Not tried: the graph.** `claim-graph.ts`, 548 lines, holds what is `=` and
   closes it under equal parts. It needs something keyed by a term, and state
   that grows. HC has identity, `===`, and names that are written to. I did not
   try to build one.
4. **Not tried: `?~` as HC.** `hc/denum.hc` shows that a part of HC may be read
   from the bundle by the evaluator. It may not import. Whether an operator may
   be so defined, I did not look.
5. **Not measured: the speed of a solver in HC.** The prover is already where
   the time goes, with 14 limits on its work.

## 4. Should it be

**For:**

1. **It cannot cheat.** A prover in HC cannot name `FrameBits`, or reach into an
   operator. It can know only what HC can say. The rule of 03 would hold with no
   one to keep it.
2. **It is what 04 says.** "As much as possible", and the prover is the largest
   thing outside.
3. **It is the code we vact.** A prover in HC can be asked claims about its own
   parts, as any HC can.
4. **It tests the language.** Each thing of section 3 is a thing HC should have
   or should lose, and the prover finds them.

**Against:**

1. **It is slow already.** A prover in HC runs on the evaluator that it asks.
2. **It cannot vouch for itself.** That a prover is right must still be shown
   from outside it, on real values.
3. **It would port the copies.** A fifth of `claim.ts` is to go
   ([02](02-HCL-audit-of-the-prover.md)), and numbers are to be rebuilt
   ([05a](05a-HCL-the-prover-knows-no-numbers.md)). To port before that is to
   write in HC what is about to be deleted.
4. **It is 4,966 lines that changed three and a half times in a week.**

## 5. My lean: yes, from the outside in, after it is small

1. **First make it small**, in TypeScript: the three things that can go now,
   then numbers on states. This is 05 and 05a, and stands whatever is ruled
   here.
2. **Then the part that needs nothing new: examples.** Section 2.2 is most of
   it. It is the part that checks the rest, so it is the best part to have in HC
   first.
3. **Then stand-ins as objects**, once an object is asked on the right. This is
   where "agnostic" is won, since a stand-in in HC can only build a term.
4. **The solver and the graph last**, or not at all. They know nothing of HC:
   they take terms and say what follows. If anything is to stay outside with an
   annotation, as 01 allows, it is this.

So the answer to "should" is not all or nothing. The line that matters is
between what knows HC and what does not. All that knows HC should be in HC. The
engine that only closes terms may stay a primitive, as `=` is.

## 6. To be ruled

1. Is the prover to be in HC, as where this goes?
2. Is the line of section 5 the right one: what knows HC is in HC, and the
   engine may stay outside?
3. Is an object to be asked when it is on the right?
4. Is `5 + x` answering `5` a fault?

## 7. Limits

- Each "yes" of section 2 is one small box, and not a prover.
- I did not build a graph, a term store, or `?~` in HC.
- Nothing was measured but one map.
- The recursion limit is the host's stack, and differs from one machine to the
  next. Depths between 900 and 2,400 were seen in #695.
