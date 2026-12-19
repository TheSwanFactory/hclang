# 05b. Implementation continuation

**Author:** GPT, at Ernie's direction

**Status:** Incremental implementation, continuing
[05a](05a-GPT-implementation-results.md) toward [05](05-Codex-final-plan.md).
The branch is pushed, not accepted for merge.
[PR #632](https://github.com/TheSwanFactory/hclang/pull/632) remains draft;
[#624](https://github.com/TheSwanFactory/hclang/issues/624) remains open.

## 0. Summary

**Core result:** a26's ordinary-reader snapshot and loan-separation mechanisms
now work together in the tested structural cases. A continuing writer retains
its identity while protected readers retain the old answer; a loan's first write
instead moves its private aliases, preserving sharing and diamond topology.
Refusals leave the tested graph intact. Native commits, effect delivery, and
dispatch certificates now honor those redirects.

- **Delivered:** nine incremental implementation commits, including nested
  loans, ordinary invocation retirement, atomic multi-plane replacement,
  footprint certification, and isolated pattern answers.
- **Evidence:** 639/639 targeted assertions across 22 files and 103/103 VACT
  examples in the Node harness. Deno lint and type checking now pass in CI; the
  full test/coverage step still fails.
- **Known gaps:** nonescaping capture retention (100 temporary captures retained
  after 100 calls), transactional loan publication around callbacks, declaration
  echoes and other exact-slot cases, and persistent callable/signature edges
  pending a25.
- **Decision:** continue the implementation, not merge. Require the complete 05
  acceptance gate and a green Deno CI run before closing #624.

## 1. Small implementation commits

- [c602523](https://github.com/TheSwanFactory/hclang/commit/c6025231ea0193f8602034b48d29efc86d8bd0f6):
  loan aliases anchor a graph, including nested-derived aliases and detached
  aliases after rebinding. Preserve diamond topology and continuing owned
  identities. 87 focused assertions passed.
- [d882db9](https://github.com/TheSwanFactory/hclang/commit/d882db9f7933b641eec76c18344d3f2634b278a8):
  preflight reader snapshots of live loan-slot owners whose shared children are
  about to detach. Guard refusal leaves the old slots and versions intact. 90
  passed.
- [a555712](https://github.com/TheSwanFactory/hclang/commit/a555712783f327641466c1f50439c13af88bad8f):
  retire ordinary private invocation holdings on completion, refusal, host
  throw, signature refusal and generator close. Keep suspended scopes, known
  captures and explicit host pins live. 98 passed.
- [fa12267](https://github.com/TheSwanFactory/hclang/commit/fa122670080289bcc28fc0787f7c1cff3d7601da):
  move reader separation from the symbol setter to the native structural commit
  seam, including member, parent, element, collect and reset writes. Preserve
  same-reference element-write notification without splitting. 101 passed.
- [479cdb3](https://github.com/TheSwanFactory/hclang/commit/479cdb368c3f99e10fbe99ab7dfca5c096bb0535):
  replace a held member across metadata and element planes with one preflight,
  one version increment and one effect delivery after both planes change. 102
  passed.
- [97f2b01](https://github.com/TheSwanFactory/hclang/commit/97f2b01997a9394ba7a1bc029a6f94124a14d508):
  reuse protected-root discovery in the potential footprint walk. Certify reads
  of snapshot originals and writes of exact reader-slot owners without running
  callbacks on the internal redirects. The existing dispatch guards remain in
  force. Update a pre-a26 test that expected live immutable reads.
- [4ee40af](https://github.com/TheSwanFactory/hclang/commit/4ee40af2b7ec28ecb13ed6a584515dfd255c00d5):
  update dispatch witnesses to observe the added slot-owner conflicts, keeping a
  control that disjoint identities without reader redirects still interleave. 82
  dispatch and VACT assertions passed.
- [e056e4c](https://github.com/TheSwanFactory/hclang/commit/e056e4c4cc55023617b97d3694b05c2bd84a13b9):
  materialize matched spellings on per-answer pattern projections. Preserve the
  write guard, effect deduplication and pure probes without mutating a shared
  template or previously returned answer.
- [215fe85](https://github.com/TheSwanFactory/hclang/commit/215fe85d1005eb15fcb55cf263d73d081792612d):
  explicit return type on the graph helper, addressing the observed Deno lint
  diagnostic.

CI also produced automatic formatting commits between these increments.

## 2. Verification

The real evaluator ran on Node 24.24.0, with its TypeScript transformed at
runtime, the relevant bundled HC sources, and a local Node assertion/BDD adapter
for the Deno test declarations. This is not the Deno test runner.

After the pattern change, 639 assertions passed and zero failed across 22
targeted test files: reader snapshots, member writes, invocation lifetime,
access/closure evaluation, effect boundaries and registry, potential footprints
and lookup, bound methods, signatures, effect markers, arrays, scope anchors,
symbols, reference tracking, dispatch and VACT witnesses, meta frames, dispatch
host and resource-import scope. The VACT testdoc itself reported 103/103
examples. After the type-only lint fix, both graph and footprint tests passed
again (61/61). No full-suite claim is made.

The two loan counterexamples from 05a now have the required answers:

- Derived nested aliases: [1, 9, 9].
- First loan fork with a diamond: [1, 9, 9, <>].

The 04a reader-slot refusal, same-reference native element write, subsequent
loan detach, and two-plane effect observation are covered by focused tests. The
first ordinary writer still retains identity and the protected reader moves. On
first loan write, the private aliases move instead.

### 2.1. Dispatch

Before this continuation, a member write through a continuing writer could
attempt an uncertified redirect of the protected reader. The same write now
passes a certificate that includes its reader-slot owner and leaves the reader
unchanged. This may conservatively serialize two distinct referents that share a
lexical slot owner. It does not change the dispatch scheduling policy: the
no-reader disjoint-writer control still interleaves.

### 2.2. Retention

A simple exploratory 100-call run gave these ART holder counts for the original
aggregate:

- No escaped or created capture: x (one holder).
- A temporary closure created but not returned: x plus 100 p holdings.
- Returned closures retained: x plus 100 p holdings.

This shows that ordinary private invocation retirement now works, but
conservative capture pinning still retains temporary, nonescaping captures. The
capture churn case is therefore not accepted. No reliable scanned-edge or
copied-frame count, or comparable warm baseline timing, was recorded for these
increments. No no-reader fast path was added.

### 2.3. CI

Deno is unavailable in the local execution environment. GitHub CI has run Deno
2.9.8; the earlier build, lint and check steps passed, but the full
test/coverage step failed (for example,
[run 1442](https://github.com/TheSwanFactory/hclang/actions/runs/50528840836)).
Some of the old live-reader and footprint assertions were reproduced and
corrected locally. Large failing job logs could not be retrieved through the
connector; the public browser required sign-in for logs. Not all full-suite
failures have been diagnosed.

A later run
([build job](https://github.com/TheSwanFactory/hclang/actions/runs/50530407136/job/155915487988))
failed lint with `explicit-function-return-type` on `readerGraph`. 215fe85 fixes
that specific diagnostic. Subsequent
[run 1454](https://github.com/TheSwanFactory/hclang/actions/runs/50530815100)
and
[run 1455](https://github.com/TheSwanFactory/hclang/actions/runs/50530927857)
both passed lint and type checking but failed the full test/coverage step.
Require green Deno CI before accepting 05.

## 3. Remaining acceptance work

- Persistent callable/receiver and signature edges still depend on the
  representation in
  [a25 PR #631](https://github.com/TheSwanFactory/hclang/pull/631). It is open
  and unmerged at this checkpoint. Loan-bound stepped mutators and dynamic loan
  redirects lack full certification.
- Candidate loan publication around method bodies, callback reentry and host
  throws needs a transactional first-commit audit. The atomic two-plane
  replacement test observes both planes, but does not itself prove nested
  callback publication for every loan path.
- Capture reachability and host-visible pins need stronger lifetime handling
  than conservative creation-time pinning. The 100-call temporary-capture case
  above is a concrete remaining failure.
- Declaration echoes still need remapping of echoed values at redirected exact
  slots. Finish render compatibility, schema/visibility, namespace dual roles
  and idempotent equal-atom writes. Same-reference changes are covered;
  equal-content but distinct atom frames are not.
- Re-run the complete #624 matrix with callable/signature integration and a25's
  writable-argument control. Finish the all-suite regression and
  baseline-versus-implementation cost instrumentation from 05.

## 4. Recommendation

Continue in small commits. Keep the draft and issue open until the acceptance
gate in 05 passes; neither focused results nor a type-only lint fix warrants a
merge or issue closure.
