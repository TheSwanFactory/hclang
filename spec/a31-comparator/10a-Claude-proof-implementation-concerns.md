# 10a. What building 10 would take

**Author:** Claude (Claude Code), 2026-12-26\
**Status:** Claude's reading of the code on this branch, for the five questions
of [10](10-Claude-proposed-proof-syntax.md) §7. Nothing is built. What is
measured says so.

In short: questions 1 and 2 need no interpreter work. Question 3 is small.
Question 5 is small. Question 4 is the only large one, and it has a cheap first
step.

## 1. The Hotel runs today (10, questions 1 and 2)

A type that lists its values was built for 09a §2. The solver takes a name of
such a type each way, and when every operand is then a value it runs the real
operator (`compute`, in `lib/frames/claim.ts`). That is already the rule of 10
§2.

The edit to `hc/hotel.hc` is in step 1 only:

- **`Side`** goes from five lines to one.
- **`Loose`** becomes the type of three in 10 §3, with `differ`.
- **`lawful`** and its count go. They exist to count the two laws on pairs of
  values, and the claims of 10 §3 ask the same of every pair.
- **One answer changes:** which of seven values are Sides.
- **The prose** of step 1 says that a side is never written.

Measured: with only the first of these made, 138 of 139 answered claims are
unchanged, and the file takes 78 s against 76 s.

`doc/hotel-tutorial.md` is written this way now, and its 61 claims pass.

## 2. Refusing a law of two values (question 3)

**Where.** A law is called with one value for each of its names in
`lib/frames/invariants.ts`, and read as a term in `lawOf`, in
`lib/frames/claim.ts`. Both count the law's names with `openNamesOf`. Refusing
is one test in each place: a law that names more than one value is an error.

**What rests on such laws today:**

| Where                                 | What                                        | What becomes of it                |
| ------------------------------------- | ------------------------------------------- | --------------------------------- |
| `hc/hotel.hc`                         | `Side`, `Loose`                             | §1                                |
| `doc/LANGUAGE.md`, on Invariants      | One paragraph, and its example              | Removed                           |
| `lib/execute/evaluate.claims.test.ts` | `SIDE`, and `BIT` with five such laws       | Listed types. 09a §2 foresaw this |
| The same file                         | `ANY`: `((a - b) ?:) = -(a = b)` of numbers | §4. It is a law of minus          |

The last row is the one real loss until §4 is built. A Contrast that lists
nothing, such as a number, would have nothing said of its minus.

**The other choice in question 3** is to keep such a law on a type that lists
its values, and run it on every pair when the type is built. That is no harder.
It costs the square of the list, once. It adds a second way to write a claim.

## 3. A listed type still needs a rule (question 1)

```hc
.Num <1, 2, 3>;
; .k Num; .l Num;
; {(k + l) = (l + k)} ?:
# $!.unsettled...
```

Nine cases would settle that. It is unsettled because a name with no value is a
stand-in, and an operator given a stand-in builds a term. `+` has no rule for
terms (08 §5), so it refuses before any case is taken. Today "each way" holds
only of the operators the solver knows.

**A way to make it hold of all of them.** When every name in a claim has a type
that lists its values, run the claim itself once for each choice, with no
stand-in. Every operator and every definition then works, with no rule written.

Concerns:

- **Cost** is the product of the lists. Eight Sides are 256 runs. Three names of
  a type of 256 values are 16 million. Work is already bounded (08 §5), and a
  claim that runs out is `$!.unsettled`.
- **A claim that mixes** a listed name with a list of no length still needs the
  terms. The listed name could be taken each way outside, at the same cost.
- **A claim that errors on some choice** is about the values for which it
  answers (08 §2). Running keeps that: a choice that errors is passed over.
- **A claim that writes** is 08a. Each run would need its own copy of what it
  writes.

## 4. An operator's law in HC (question 4)

**Where the rules are now.** In TypeScript: about 2,400 lines in
`lib/frames/claim*.ts`. `evaluate.claims.test.ts` ties them to the operators, by
calling each settled claim on the listed members of its types (08 §6).

**The member can be read today, and nothing is there:**

```hc
; [?:.?+, +^.?+]
# [{ _ = -(- _) }, $!.name-missing .?+]
```

There are two ways to go.

**State, and do not drive.** A bundled file states each rule the solver uses, as
a claim with a signature. The tests ask each one, and run each on values. The
solver stays as it is.

- Every rule can then be read in HC, and is tied to its operator by a test.
- No one can add a rule without changing the solver.
- It is small: a file, and a test that walks it.

**Drive.** The solver reads those claims, and uses them.

- **The means exist.** The graph already applies a type's law to everything of
  its type (`claim-graph.ts`). What changes is whose law it is: the operator's,
  for the kinds of its operands, and not the declared type of a name.
- **The kinds need names.** "Any list" and "any number" have no type to write in
  a signature today.
- **It must stop.** A law such as `(a + b) = (b + a)` can be applied for ever.
  The graph is bounded, at 12 rounds and 2,500 terms, and a graph that stops
  early knows less and is still right. The bounds would need to be measured
  again with more laws in play.
- **A false law is still believed.** That is the fault of 10 §1 again. It would
  be in one file that ships with HC and is tested, and not in each program.
- **A class's own operator** (03 §5) is code, and a claim that calls code
  unfolds it. `differ` in 10 §3 is settled so. An instance that has members is
  not, since a stand-in declares none (08 §5).

**Lean: state first.** It closes the gap of 10 §1 for the rules that exist, and
shows how many there are before anything reads them.

**What it would not buy the Hotel.** A law of `+` on lists would settle that a
sum of strips is a strip, and how long it is. The Hotel's sums are of `value`,
which folds into a member that grows, and that is unsettled for another reason
(09 §4). Those counts would stay counts.

## 5. An answer for "sometimes" (question 5)

`ClaimSolver.settle` asks whether the claim follows, and whether its opposite
does. When neither follows it answers nothing, and the claim is `$!.unsettled`.

To answer `$!.sometimes` it has to hold one way in which the claim is `<>`, and
one in which it is `()`, both of which can happen.

- **For listed names** the ways are already taken one at a time. It would need
  to remember one of each.
- **For lists** a few short ones are already run first (09a §3), and "a claim
  that is so of one and not of another is unsettled at once." That is the same
  finding, and it is thrown away.

It changes the answer of claims that are `$!.unsettled` today, in `hc/hotel.hc`
and in the tests, wherever the reason is that the claim is so of some.

## 6. The order I would build in

1. `hc/hotel.hc`, as §1. No interpreter work.
2. Refuse laws of two values, as §2, with `ANY` held back until 4.
3. `$!.sometimes`, as §5.
4. State the solver's rules in HC, as §4.
5. Run a listed claim directly, as §3.
6. Drive the solver from the stated rules, if 4 shows it is worth it.
