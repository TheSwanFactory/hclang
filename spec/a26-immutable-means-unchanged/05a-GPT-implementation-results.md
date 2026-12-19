# 05a: Implementation results — loans and reader snapshots

**Author:** GPT, at Ernie's direction, 2026-12-19

**Status:** Partial implementation of [05](05-Codex-final-plan.md), on the draft
[PR #632](https://github.com/TheSwanFactory/hclang/pull/632). The focused language
gate passes. The full a26 acceptance gate does not yet pass. Do not merge or close
[#624](https://github.com/TheSwanFactory/hclang/issues/624) on this record alone.

## 1. Implemented

- `loan.ts`: a pending loan cell for a marked lexical binding from an immutable
  projection. Direct marked aliases share the cell. Independent crossings
  fork independently. Prepare the root and direct structural path before writing;
  on success publish the exact-slot redirects. Subsequent writes to a borrowed
  descendant detach it lazily. A continuing writer can move the pending loan to
  its reader snapshot.
- `reader-snapshot.ts`: walk ART incoming structural edges to named reader roots
  and still-borrowed edges. Reuse one shell per original for a reader split and
  remap the relevant metadata, physical element and declared-parent edges.
  Certify existing slot owners before publishing; update ART and versions without
  delivering effects from internal redirects.
- `effect-registry.ts`: a scoped prepared-value-write seam, armed by
  `FrameSymbol.apply` and consumed at validated member, element, append and parent
  commits. This is deliberately narrower than moving every commit path in 04.
- `reference-tracking.ts`: explicit lexical name roles, plus an outgoing
  registration index for releasing detached candidates that fail preparation.
  This is infrastructure for invocation retirement, not invocation retirement.
- `bound-method.ts`: synchronous mutating calls reached through a loan use a
  prepared receiver; ordinary marked method writes through aliases reach the
  structural commit seam. Stepped loan calls and certified footprint inference
  conservatively refuse rather than writing a borrowed receiver.

## 2. Measured acceptance results

The exact PR head before implementation was `c2969ba8`. The source was fetched
through GitHub because the checkout failed TLS verification. Node v24.24.0,
`--experimental-transform-types`, executed the revision's TypeScript evaluator;
the local generated HC source map used the revision's Denum and RotorRouter
files. The Deno executable was absent. A focused shim executed the synchronous
BDD assertions below, not the Deno runner.

- **83/83 focused tests passed:** 25 reader snapshot/loan tests, 56 existing
  member-write tests (one old leak expectation changed), and two frame-level
  graph/guard tests.
- L1–L7 and K1–K4 match the proposed answers, including the L7 distinct
  identity and missing original field.
- Reverse-order probe: [2, 1, 1, 9]. Borrowed-descendant probe: [2, 1, 1, 7].
- Independent direct loans and a chain of direct marked aliases behave as
  distinct and common domains respectively. An unmarked view taken before the
  fork retains its old answer. A failed bounds write leaves the loan un-forked.
- Nested direct writes, physical element slots around declaration echoes, a
  reader diamond, two reader names sharing one snapshot, repeated writes,
  and unchanged sibling identity passed. Frame-level self-member cycle and
  refusal of an uncertified reader redirect passed.
- A synchronous mutating method called via a borrowed marked local answers
  its private updated receiver, while its source stays unchanged.

### 2a. Refreshed #624 probes

The member and parent writes, nested-member argument, map argument,
element write, marked argument, fresh literal, and unmarked receiver member
and parent cases all gave the intended content/identity observations in the
focused run. The refreshed import probe using `KD.Denum [3,1]` returned
[1, $!.name-missing, $!.name-missing] for the call result, class field and
instance field (omitting generated diagnostic IDs). The marked-argument
control still returns 9; the known a25 self-member behavior remains.

The fresh-literal result was checked, but its physical frame ownership was not
independently established. This is not a complete #624 closure authorization.

## 3. Cost and retention observations

Five warm evaluator runs per case, median milliseconds, 100 statements/calls,
baseline versus partial implementation, same Node process:

- No external reader: 28.6 → 16.5 ms.
- Bind a reader before each write: 40.1 → 48.8 ms.
- Repeated non-escaping calls: 12.3 → 11.9 ms.

These are small exploratory timings, not a benchmark claim; no scanned-edge or
copy-count instrumentation was added. They do not justify a fast path. After
three finished calls the holder keys still read x, p, p, p. Invocation
retirement is therefore demonstrably unfinished.

## 4. Known counterexamples and outstanding acceptance work

- A marked alias derived from a *nested* loan projection currently starts a
  separate protected loan instead of sharing its original domain: in
  `.a [.child [.a 1]]; .p_ a; .q_ p_.child; .q_.a 9;` the query
  `[a.child.a, p_.child.a, q_.a]` answers [1, 1, 9], not the intended
  [1, 9, 9]. This also leaves path-rebinding/alias-lifetime questions.
- A diamond inside the first **loan fork**, unlike a reader snapshot, is not
  yet remapped throughout the fork. With
  `.leaf_ [.a 1]; .r [.left leaf_; .right leaf_]; .p_ r; .p_.left.a 9;`,
  the query `[r.left.a, p_.left.a, p_.right.a, p_.left === p_.right]`
  answers [1, 9, 1, ()]. The two private paths should retain their alias
  relationship.
- Reassigning an equal atom may still trigger separation because a distinct
  frame reaches the commit seam. The idempotent/observable-change policy
  needs the remaining 04 audit. Declaration echoes can retain old render
  closures after root redirects; full render compatibility has not passed.
- The scoped write seam does not cover every native write, reset, multi-plane
  replacement or shared pattern-result mutation. Namespace dual roles,
  exact hidden keys, all guarded dispatch and callback reentry cases,
  declared-parent diamonds, and full version/echo consistency are not
  certified. Retaining callable receivers across splits, stepped calls,
  capture/signature integration with a25, and explicit freshness provenance
  remain outstanding.
- The outgoing ART index currently releases abandoned candidates only. Full
  invocation retirement and host pin/capture reachability are still owed.
- Deno formatting, lint, type checking and `deno task test` could not run.
  Run the full suite before changing the status of the PR or issue.

## 5. Recommendation

Keep this as a draft, useful implementation checkpoint. It demonstrates that
the two directions of separation in 04a can coexist at the language level:
ordinary continuing writers move readers, and pending loans move private
writers. Finish the loan-domain topology and lifetime/callable seams and
repeat the complete acceptance gate from 05.
