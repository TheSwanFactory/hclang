# 16a. Stage A Review

**Author:** Claude, reviewing the branch against record 16 at Ernie's request.\
**Date:** 2026-12-01.\
**Status:** Review of `5ea0571c`, the head after commit `af2182de` ("Stage A,
unverified") and the checkpoint commits. Reports what fails, the smallest fix
for each, and what remains of Stages B and C. Rules nothing.\
**Answers:** [16](16-FOIST-Full-Native-implementation-handoff.md).

## Where the branch stands

Stage A is in place but does not yet pass. Stages B and C have not started: the
checkpoint is committed but fails, so no validation has been recorded, and
nothing has been deleted. CI's `build` check fails on this head.

| Check                                                | Result at `5ea0571c` |
| ---------------------------------------------------- | -------------------- |
| `hc/denum.hc` testdoc                                | 34 of 44 claims pass |
| `lib/execute/full-native-checkpoint.test.ts` (B)     | 0 of 2 tests pass    |
| `lib/execute/full-native-denum.test.ts` (witnesses)  | 1 of 3 tests pass    |
| Unary `-` and `.conjugate`, including the 15d Counts | pass                 |
| Empty-operand and width-cap claims                   | pass                 |

## Three defects, each one line

With the three fixes below applied in a scratch copy, the testdoc passes all 44
claims. The Stage B checkpoint passes too: every ordered pair of signed basis
elements at widths 1, 2, 4, 8, 16 and 32, which is 1,365 products, then the
seeded and mixed-width pairs and negation, all with loads equal to the native
kernel's and the Count rule of 15d. The octonion associator and sedenion zero
divisor witnesses pass. I restored the file afterwards. Nothing here is
committed.

### 1. `is-denum` never recognizes a Denum

    .is-denum { (is-array _) ? {(_ .^) == denum-class} };

The `_` inside `? {…}` is that branch closure's own argument, which is nil, not
the argument of `is-denum`. So `is-denum` answers nil for every value, and every
Denum pair takes the mixed branch. `D * D` folds the loads by Foliation, and
`D + D` fails as below. This is the cause of 8 of the 10 failing claims and of
every checkpoint failure. The rest of `denum.hc` binds the argument first, and
so should this:

    .is-denum {.v _; (is-array v) ? {(v .^) == denum-class}};

### 2. Subtraction answers a curried `:`

    (kd_overwidth […]) ? {$!!.denum-width} :
      {kd_add [left, kd_unary [right, 1]]}};

With `:` ending the line and its `{` on the next, `D - D` answers the curried
`:` instead of a Denum. The fix keeps the `{` on the same line as `:`, as every
other conditional in the file does:

    (kd_overwidth […]) ? {$!!.denum-width} : {
      kd_add [left, kd_unary [right, 1]]}};

Whether a line break after `:` should be legal HC is a separate question for the
parser, outside #604.

### 3. Mixed Flop writes through a read-only view

`mixed_flop` keeps the fresh Denum in a field of a cursor and applies it as
`(_^ .out) v`. `_^ .out` is a read-only view, so the Denum's writing Apply
refuses with `$!.copy-on-write-boundary .apply`. Flop already does what is
needed when the fresh Denum is applied directly:

    .mixed_flop {.a _; .d (a .0); .x (a .1);
      (x & {_}) | (Denum [(d.#), (d & {_})])};

This passes 16 §4's discriminator, `D(9,[3,1]) + [2,3] = D(11,[6,3])`. It gives
`D(10,[3,6])` for the scalar `5`, drops named members, and leaves the receiver
unchanged.

## Departures from 16 to settle

1. **A new public read, `value.^`.** `FrameSymbol` now answers a value's
   declared parent for `.^` in receiver position, and `doc/LANGUAGE.md` was
   changed to say so. Until now LANGUAGE said there is no read of the parent.
   `is-denum` needs it, since 15c recognizes a Denum by its parent. But 16 §2.1
   says not to change general Frame behavior just to implement a Denum method.
   If it stays, it is a language feature. It needs a GRAMMAR entry, tests beyond
   the Denum, and a CHANGELOG line.
2. **Two built-in method names.** `FrameSymbol` calls a declared `negate` or
   `conjugate` with no argument when it reads either name, and
   `declared-protocol.ts` lists both as operator keys. 15c asked for
   zero-argument declared reads, so this matches. But the runtime now knows the
   word `conjugate`, which only the Denum uses. Keeping the names in one list
   would make that visible.
3. **Two recognizers.** HC recognizes a Denum by its parent (15c). Binary `-`
   with a Denum on the right still recognizes it natively, through
   `tryDenumState`, before calling the declared `negate`. A class that isn't a
   Denum but declares `negate` is negated by unary `-`, and refused by
   `[1] - x`. 16 §2.4 asks that negation go through the generic read.
4. **The gate runs the checkpoint twice.** `test:all` now runs the two new test
   files before `test:cli`, and `test:lib` runs them again. Stage C should
   remove that prefix along with the checkpoint.

## Stage C, still to do

None of 16 §3's deletions has started:

- `lib/frames/kd-signed-xor.ts` and `cayley-dickson.ts`, and their tests.
- `.##*` and `.##^`, still bound (`Frame.kUNTWISTED_MAGNITUDE` and its sibling).
- `hc/kd.hc` (147 lines) repeats the bit, sign and gather helpers now in
  `denum.hc`, so the tree briefly holds two HC copies as well as the native one.
  `hc/cd-bit-kernel.hc` (687 lines) is unchanged.
- `experiments/007-observer-algebras`, `017-classical-cd` and the code of
  `a23-path-readings`, with their tasks and coverage floors.
- `doc/extra/FRAME-DENUM.md`, GRAMMAR, ARCHITECTURE, testdoc summaries, the
  CHANGELOG's v0.64.0 entry, which still announces `.##*` and `.##^`, and the PR
  description.

## Cost

A dense product at the 32-slot cap, 1,024 ordered pairs, takes 1.5 s in HC. The
checkpoint's 1,365 basis products and its seeded cases take about 15 s. Loading
the larger class adds about 28 ms to the first `.###` of a process. All three
are acceptable under 15c's cap.

## Recommended order

1. Apply the three one-line fixes, and run the testdoc and both new test files.
2. Commit the passing checkpoint, and record the commit, command, case counts
   and result in the PR, as 16 §3 Stage B requires.
3. Settle the four departures above.
4. Do Stage C, then run the full gate and coverage on the final head.
