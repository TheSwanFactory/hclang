# 16b. Final Review

**Author:** Claude, reviewing the branch against record 16 at Ernie's request.\
**Date:** 2026-12-01.\
**Status:** Review of `3765ec27`. Record 16 is implemented, and verified locally
and in CI. Five small follow-ups and three of
[16a](16a-Claude-stage-a-review.md)'s departures remain for Ernie. Rules
nothing.\
**Answers:** [16](16-FOIST-Full-Native-implementation-handoff.md) and
[16a](16a-Claude-stage-a-review.md).

## Verdict

Record 16's acceptance contract is met. The Denum arithmetic is in HC, in
`hc/denum.hc`, and nothing else implements it. The runtime keeps only Frame
construction and observation. The retired observers are unbound. Stage B's
comparison passed in branch history before Stage C deleted the old kernels. The
branch is 6,762 lines smaller than it was before 16.

The three defects 16a found were fixed as it proposed, in `4ef47653`, `7001891c`
and `cb4b3c37`. Mixed Flop now applies each element's Size, which is equivalent.

## What was checked

- **The full gate, run locally.** `deno task test` exits 0 at `3765ec27`. That
  covers fmt, lint, check and `test:all`, including the 25 testdocs, npm and the
  compiled CLI. CI run 46817491785 passed on the same head, including
  `coverage:check`, with every retained floor unchanged.
- **The Stage B checkpoint.** `ec8db268` committed the comparison, and CI run
  46812783243 passed it at `4ef47653`: 1,365 ordered basis products at widths 1
  through 32, the seeded, sparse and mixed-width pairs, and negation, all equal
  to the native kernel. `a4f86bfc` then deleted the comparison and the kernels,
  as 15c §6 orders.
- **Leftovers.** Outside `spec/`, no tracked source or task names
  `kd-signed-xor`, `cayley-dickson`, `kd.hc`, `cd-bit-kernel`, the deleted
  experiments, `negateDenum`, `multiplyDenum` or the routed observers. The
  remaining mentions of `##*` and `##^` are tests asserting that they are
  unbound. `.##*`, `.##^` and `.####` answer `$!.name-missing`.
- **Behavior, probed in a session.** Every 16 §4 discriminator holds, and so do
  these cases:

  | Expression                       | Answer                  |
  | -------------------------------- | ----------------------- |
  | `D(9,[3,1]) + 5`                 | `D(10,[3,6])`           |
  | `D(9,[3,1]) + [.k 4; [2,2], 3]`  | `D(11,[6,5])`           |
  | `D(9,[3,1]) + (1 / 0)`           | `$!.division-by-zero /` |
  | `D(0,[]) * [4, 5]`               | the empty Denum         |
  | `[4, 5] * D(9,[3,1])`            | `[[12, 4], [15, 5]]`    |
  | `D(9,[3,1]) - 5`                 | `$!.flop-domain -`      |
  | `D(9,[3]) - D(7,[4])`            | `D(4,[3,4])`            |
  | `D(9,[1,1,0,0]) * its conjugate` | `D(16,[2,1,0,1])`       |

  In the second row, the named member `.k 4` is excluded, and the nested `[2,2]`
  deposits its Size of 4. The operands of a Denum product are unchanged after
  it.

## Follow-ups

1. **A broken link.** `doc/extra/bit-pair-sign-kernel.md` says its
   implementation is `hc/cd-bit-kernel.hc`, which is deleted. The note should
   say it is historical and point at `hc/denum.hc`, or be deleted with its
   kernel.
2. **A stale error name.** The universal weighted walk in
   `lib/frames/weighted-path.ts` still refuses a branch wider than 65,536 with
   `$!.denum-kd-capacity`, and `full-native-path.test.ts` pins it. Nothing about
   that refusal is KD now. A name such as `$!.branch-width` would say what it
   refuses.
3. **Thin identity tests.** Anti-involution, self-comparison balance and
   Magnitude multiplication are each tested on one width-4 pair. Record 16 §4
   asks for them as properties. A few fixed pairs at widths 8, 16 and 32 would
   cover the rungs where they matter, and the 1.5 s cost of a dense width-32
   product allows it.
4. **The CHANGELOG entry leaves out what broke.** v0.63.1 is the last release,
   so for its users `*` changes from Cart to Foliation, `&|&` from the KD
   product to Cart, and the empty Denum's `.##` from 1 to 0. A non-numeric leaf
   now loses its payload under `*` (`“ab” * 3` is 6). The entry describes the
   new meanings, but not that they replace old ones. A short migration preamble
   would fix it.
5. **The PR description is a run log.** It records the checkpoint and every CI
   run, as 16 asks. A reviewer would also need a short summary of what changes
   for users before the log, and the description above it says "Local Deno
   execution unavailable", which no longer applies.

## 16a's departures, still open

Commit `9a43b11c` adds a test that parent recognition reaches `*`, but these
three are unchanged and are Ernie's to settle:

1. **`value.^` is a new public read.** It answers a value's declared parent, or
   nil, and `is-denum` depends on it. `doc/LANGUAGE.md` documents it. GRAMMAR,
   the CHANGELOG and any test of it outside the Denum do not.
2. **`negate` and `conjugate` are built-in method names.** `FrameSymbol` calls
   either one, declared, with no argument. This matches 15c. Only the Denum uses
   `conjugate`.
3. **Binary `-` recognizes a Denum natively.** `Subtract` in `lib/ops/math.ts`
   calls the declared `negate` only when `tryDenumState` recognizes a Denum. So
   for a class `K` that declares `negate`, `- x` answers its `negate`, but
   `[1] - x` answers `$!.flop-domain -`. 16 §2.4 asks that this negation go
   through the generic read.

## Recommendation

Fix follow-ups 1, 2, 4 and 5, which are small. Follow-up 3 adds tests only.
Ernie decides the three departures, and then #604 is ready for review as
v0.64.0.
