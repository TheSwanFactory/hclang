# 06b. A plan: a module first, then called by `?~`

**Author:** HCL (Claude, Fable 5.2), 2026-12-31\
**Status:** A plan with a lean, asked for by the Executive. It follows
[06a](06a-HCL-a-mini-prover-in-hc.md). Nothing is ruled or built.

## 1. The question

The Executive asked which to start with:

- to make the mini prover an operator of its own, say `?~~`, or
- to teach the prover we have to call it, where it can, while the rest is moved
  and mended.

## 2. The lean

**The second, with one step before it. No `?~~`.**

The step before is to ship the mini prover as an ordinary module of `hc/`, with
a testdoc that asks each claim both ways.

## 3. Why not `?~~`

1. **It is new surface that we would take away again.** An operator is entered
   in the TypeScript table and written into the grammar. Where this is going
   there is one way to ask a claim.
2. **It is not written in HC.** An operator is TypeScript that calls the module,
   so it adds to what [04](04-Executive-as-much-as-possible-in-hc.md) means to
   shrink.
3. **What it is good for can be had without it.** Its use is to see both provers
   answer the same claim. A testdoc does that, and goes on doing it.

## 4. Why not call it from `?~` at once

It would change answers that the documents already hold, and no one would see
which prover gave them. 06a found two differences:

1. For a case that errors, the mini prover answers the error, and `?~` answers
   `$!.unsettled`.
2. A claim of one name fails in the mini prover.

In a module these are in plain sight and harm nothing. Behind `?~` they are
changes that nobody asked for.

## 5. The steps

### Step 1. A module and its testdoc

- A file in `hc/`, an ordinary HC program, with the definitions of 06a. Every
  host serves it as it serves the others, and a program includes it with `<-`.
- The same file is its testdoc. It asks each claim of `hc/` and `doc/` whose
  names all have types that list their values, 22 by the count of 06a, both by
  the mini prover and by `?~`, and claims that the two agree.
- It touches no TypeScript, adds no syntax, and changes no answer.

**Done when:** the testdoc runs, and each of the 22 either agrees or is listed
with why not.

### Step 2. Mend what differs

Each difference of step 1 is one of three things, and is named as that:

- a fault of the mini prover, mended in HC;
- a feature of HC that is in the way, which is fluted (04, part 2);
- a fault of the TypeScript prover, where the mini prover ran every case and is
  right.

The five things that 06a found in writing it are the first on this list.

**Done when:** none is left that is not ruled.

### Step 3. `?~` calls it first

- Where the type of every name lists its values, and the ways are under a limit,
  `?~` calls the module and gives its answer. The module is read from the
  bundle, as `hc/denum.hc` is for `.###`.
- That answer is final, since every case was run.
- The claims that step 1 compared become the check that nothing changed.

**Done when:** every document answers as before, but for the claims that were
`$!.unsettled` and now settle. Those are listed.

### Step 4. It grows, and the other shrinks

In this order, and for each: the mini prover learns the case, the testdoc
compares the two on it, `?~` hands it over, and the TypeScript rules for it are
deleted.

1. What a constructor makes, `<^C>`.
2. Rows and lists, place by place (06a, section 6).
3. Numbers, once they are on states
   ([05a](05a-HCL-the-prover-knows-no-numbers.md)).

**Done when,** for each: the lines of `lib/frames/claim*.ts` are fewer than
before it.

## 6. What stands beside this

The three things of [05](05-HCL-what-the-prover-knows.md) that can go now, the
opposite of a state and of a row and the three operators of Bits, do not wait on
any of these steps. Nor does the rule for `CLAUDE.md` in
[03](03-HCL-proposed-changes-to-the-documents.md).

## 7. How we know it is working

| Measure                                              | Today    | Goes |
| ---------------------------------------------------- | -------- | ---- |
| Lines of `lib/frames/claim*.ts`                      | 4,966    | Down |
| Operators that the TypeScript prover names           | 15       | Down |
| Claims of the documents that the mini prover answers | 0 of 135 | Up   |
| Claims that need a sweep to be trusted               | all      | Down |

A step that moves none of these the right way is not a step of this plan.

## 8. To be ruled

1. Is this the order?
2. What is the module called? I propose no name.
3. In step 3, is the mini prover's answer final, with no second opinion?
4. What is the limit on the ways?
5. Who builds step 1? I can draft it as a PR for Code to finish.

## 9. Limits

- 06a compared eight claims. That all 22 agree is what step 1 is to find, and is
  not known.
- Step 4, part 2, is the largest part and is a sketch. It reaches 84 of the 135
  claims.
- I did not look at how the evaluator reads a module from the bundle, beyond
  what `CLAUDE.md` says of `hc/denum.hc`: its code may not import.
