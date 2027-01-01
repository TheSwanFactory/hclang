# 07. From here to no prover in TypeScript

**Author:** HCL (Claude, Fable 5.2), 2026-12-31\
**Status:** A plan at a high level, asked for by the Executive: the steps from
here to retiring the prover that is written in TypeScript. It gathers 03 to 06e
into one order. Nothing in it is ruled. Sizes are at master `247ec73`
(v0.100.0).

## 1. Where we are

| What                                       | Today                          |
| ------------------------------------------ | ------------------------------ |
| The prover in TypeScript, `claim*.ts`      | 10 files, 4,984 lines          |
| Where the evaluator asks it, `inquiry.ts`  | 121 lines                      |
| The prover in HC, `hc/prover.hc`           | 5 definitions, on #739         |
| Claims of the documents that HC can answer | About 12 of 135, not yet wired |

By "retiring" I mean: no file of TypeScript says what any operation of HC does,
or how a claim about one is settled. Section 4 says what may be left.

## 2. The steps

Each step has what it needs first, what leaves TypeScript, and how we know it is
done. Steps 1 and 2 can go at once and side by side. Step 4 is the one that
decides whether the rest can be done.

### Step 1. Hold the line

The rule of [03](03-HCL-proposed-changes-to-the-documents.md) goes into
`CLAUDE.md`: no operation is taught to the TypeScript prover. A claim that does
not settle stays `$!.unsettled` until HC can say why it is so.

- **Needs:** the Executive's wording.
- **Leaves TypeScript:** nothing. It stops the growth.
- **Done when:** the rule is merged.

### Step 2. A prover in HC that can be trusted

`hc/prover.hc` is made right for what it claims to cover: types that list all
their values.

- The two gaps of [06c](06c-Ed-every-case-and-rows-first.md): a type with only a
  law, and a test that admits itself.
- What it answers where it cannot be sure.
- A case that errors (a31/20). A claim of one name. The claims about `Flip`.
- **Needs:** rulings on what 06a, section 7, found, as faults or not.
- **Leaves TypeScript:** nothing yet.
- **Done when:** every claim of the documents over listed types agrees both
  ways, or the difference is ruled.

### Step 3. Operations are defined, and their rules go

Each operation that the prover knows by a copy is written in HC, and the copy is
deleted. In the order of [05](05-HCL-what-the-prover-knows.md):

1. The opposite, of a state and of a row.
2. `+^`, `+&` and `+|` of rows, with the fill of `+^`, which is not yet written
   from the kernel.
3. Zip, the cartesian product, `|&` and joining, where they can be.

- **Needs:** a ruling on what the TypeScript body of an operator is for, once it
  is defined in HC (03, section 4).
- **Leaves TypeScript:** about 600 lines of `claim.ts`
  ([02](02-HCL-audit-of-the-prover.md)).
- **Done when:** `claim.ts` names no operator outside the kernel.

### Step 4. Rows and lists, in HC, by reading the claim

This is the crux. About 100 of the 135 claims are of rows of Bits or of lists,
and a row has no end, so there is no list of cases.

[06e](06e-Ed-rows-by-reading-the-claim.md), written while this was, changes what
I first wrote here. **HC needs no extension to be given an expression.** `&`
over a closure gives its pieces and runs nothing, and `|` over a piece runs it.
So HC reads the shape of a claim, and the evaluator we have runs each piece.
06e's trial did it in 25 lines.

The claims of rows are of four kinds, by 06e's count, which is near and not
exact:

| Kind                                        | Claims | How                                     |
| ------------------------------------------- | ------ | --------------------------------------- |
| Place by place, as `xorridor` is            | 11     | Tried in 06e, and it works              |
| A fold that carries a state, as `cayley` is | 35     | The next trial: a step from every state |
| `+` and the cartesian product               | 17     | Rows in pieces, and every pair          |
| Numbers                                     | 40     | Step 6                                  |

- **Needs:** the trial of a fold that carries a state (06e, section 6). And the
  recursion limit, or a deep walk (06, section 2.4).
- **Leaves TypeScript:** the rows of Bits, about 410 lines, and after it lists,
  joined lists and `claim-induction.ts`, 354.
- **Done when:** the claims of the Hotel over rows, but for those of numbers,
  settle from `hc/`.

**If the trial of a fold fails, the plan stops here** and is thought again.
Steps 1 to 3 still stand.

### Step 5. `?~` calls HC first

`?~` asks `hc/prover.hc`, read from the bundle, and falls to TypeScript only for
what HC does not take. First for listed types, then for rows as step 4 lands.

- **Needs:** step 2, and by 06c and 06e the trials of step 4. A limit on the
  ways. What calls `mini` asks `sure` first (06e, section 5).
- **Leaves TypeScript:** `claim-examples.ts`, 266, as its work is done in HC.
- **Done when:** every document answers as before, but for claims that now
  settle, which are listed.

### Step 6. Numbers on states

Numbers are rebuilt in HC on states
([05a](05a-HCL-the-prover-knows-no-numbers.md)). Then arithmetic is a
definition, and the Denum can be vacted.

- **Needs:** a design. What a Count is, what becomes of the other rungs, and
  what it costs.
- **Leaves TypeScript:** `claim-count.ts`, 214, and the counting in `claim.ts`,
  about 110.
- **Done when:** `{(a + b) = (b + a)}` settles from a definition, and a claim
  about a Denum of `hc/denum.hc` settles.

### Step 7. The flutes

The features that make the prover carry exceptions are looked into, each by a
flute call and a ruling (05, sections 3 and 4):

1. An error that a list keeps.
2. The bases of Bits, and that `=` ignores the grain.
3. Names that are written to.
4. A branch that answers nil and falls through.

- **Needs:** rulings. These change the language, and not only the prover.
- **Leaves TypeScript:** `claim-faults.ts`, 141, and the refusals and limits
  that each feature costs.
- **Done when:** each is ruled, as kept with its cost known, or changed.

### Step 8. The engine

What is left knows nothing of HC: terms, what is `=`, and what follows
(`claim-term.ts`, `claim-graph.ts`, `claim-solver.ts`, `claim-runs.ts`,
`claim-state.ts`, about 1,150 lines).

- **Needs:** the ruling that [06](06-HCL-the-prover-in-hc.md) asks: is the
  engine written in HC, or does it stay a primitive, as `=` is?
- **Leaves TypeScript:** all of it, or none.
- **Done when:** ruled, and done as ruled.

### Step 9. Retire

- `?~` is HC. What is left of `claim.ts` is deleted.
- The random sweeps are deleted. There is one account, and nothing to compare.
- The limits are set again for a prover that unfolds definitions.
- `doc/extra/ARCHITECTURE.md` is written again under Claims, and is short.

## 3. What leaves, and when

| File                                                                                    | Lines | Leaves at                                   |
| --------------------------------------------------------------------------------------- | ----- | ------------------------------------------- |
| `claim.ts`                                                                              | 2,855 | Steps 3, 4 and 6; the rest at 9             |
| `claim-examples.ts`                                                                     | 266   | Step 5                                      |
| `claim-induction.ts`                                                                    | 354   | Step 4                                      |
| `claim-count.ts`                                                                        | 214   | Step 6                                      |
| `claim-faults.ts`                                                                       | 141   | Step 7                                      |
| `claim-term.ts`, `claim-graph.ts`, `claim-solver.ts`, `claim-runs.ts`, `claim-state.ts` | 1,154 | Step 8, or they stay                        |
| `inquiry.ts`                                                                            | 121   | Goes with the last of `claim.ts`, at step 9 |

## 4. What may be left in TypeScript at the end

1. **The engine**, if step 8 is ruled so.
2. **The kernel operators themselves**, `=`, `&`, `|` and the rest, as the
   evaluator runs them.

Neither says what an operation means. That is the test of "retired".

## 5. What is in the way

1. **Step 4 may not work for folds.** Place by place is shown, and it is 11
   claims. A fold that carries a state is 35, and is not tried.
2. **Numbers are the most claims of any kind**, 40, and wait on step 6. So step
   6 may have to come before step 5 is worth much.
3. **Speed.** A prover in HC runs on the evaluator that it asks. Nothing here is
   measured.
4. **Steps 6 and 7 change HC**, and each is a design of its own, with its own
   spec.
5. **The documents must keep their answers** through every step. Each step is
   checked by the claims that are written in `hc/` and `doc/`.

## 6. The measures

From [06b](06b-HCL-a-plan-for-the-mini-prover.md), section 7, and one more:

| Measure                                            | Today    | At the end       |
| -------------------------------------------------- | -------- | ---------------- |
| Lines of `claim*.ts`                               | 4,984    | 0, or the engine |
| Operators that the TypeScript prover names         | 15       | 0                |
| Claims of the documents answered from HC           | 0 of 135 | All              |
| Claims that need a sweep to be trusted             | All      | None             |
| The random sweeps, `evaluate.claims.sweep.test.ts` | Kept     | Deleted          |

## 7. To be ruled first

1. Is this the order? In short: hold the line, trust the module, define the
   operations, try rows, wire it in, numbers, flutes, engine, retire.
2. Is step 4 a trial that may stop the plan?
3. Is the end of section 4 what "retired" means?

## 8. Limits

- This is a plan at a high level. No step is sized in days, and I do not know
  the sizes.
- The lines that leave at each step are by the files and the rough counts of 02
  and 05. They do not add up to a proof that nothing else is needed.
- Steps 4, 6 and 7 each need a spec of their own.
- Step 4 was written twice. The first form rested on 06c, section 4, which 06e
  withdrew. So the last sentence of
  [06d](06d-HCL-the-prover-module-as-written.md), section 5, is withdrawn too:
  06a, section 6, part 2, stands.
