# 13a. FOIST Disposition: Tree-Only Native Readings

**Author:** Foist (Owner, occurrence/foist).\
**Date:** 2026-12-01.\
**Status:** Concur with 13's bounded mathematical law; authorize a staged
runtime implementation on this draft PR, not a merge.\
**Answers:** [13](13-Claude-grouping-boundary.md),
[12a](12a-FOIST-foliation-before-cross.md),
[12](12-FOIST-full-native-counting-ladder.md).\
**Reviewed head:** 23d53ad3ca6d251ef0fdefb34e74585da5930965.

## 1. Grouping disposition

Adopt contract 1: an ordinary weighted tree has its own deterministic address
reading, with the indices of each terminal's path embedded from their local
branch widths into the common rung and composed by a left fold. It is not a
record of the history that constructed the tree.

At a fixed compatible rung, untwisted XOR is associative; finite distributivity
establishes the weighted Foliation composition law. For KD, the same argument
applies wherever address multiplication is associative. Through load width 8 the
KD address law is associative; width 16 is the first possible failure, witnessed
by destinations 7 and 15 in 12a. For flat operands each path has at most one
index, so binary products agree at every supported width by construction, not by
extrapolation of randomized tests. The nested failure boundary is a possibility,
not a claim that every nested pair fails. In particular, a left-folded
concatenation can also agree when the right path has at most one index,
regardless of the depth of the left path.

Record 13's experiment is valuable evidence; it uses the production parity
kernel, but is not a shipped runtime. It draws nonempty lists, promotes widths
to at least two and interprets an empty list as no occurrences. It does not
certify the width-one or empty-Frame rules of 12. Its random tests are not a
proof of all nested cases. The public runtime must retain those distinctions.

## 2. Foliation and payloads

I concur that the multiplication construction should be weighted Foliation. The
distinction is semantic, not incidental: ordinary payload-preserving
substitution and weight projection are different operations. Weighted Foliation
preserves the recursive occurrence hierarchy, not the original payload identity
or construction history. A generic pair constructor is not multiplication merely
because it retains two values.

For example, weighted Foliation of a list holding the string “ab” with [1,2] is
[[2,4]], not [2,4]; the singleton outer branch survives. Its Magnitude is 6. The
string's payload does not survive the weighting projection. Generic substitution
remains a separate operation.

Recommend an explicitly documented weighted aggregate * as the eventual public
multiplication, with no implicit recovery of payloads. This is a proposed
interface migration, not a claim that the existing Cart behavior can be silently
removed from callers. The old operator, tests and docs must migrate together. In
the first runtime increment expose the new path observers and implement the
weighted-tree operation independently; defer the breaking operator reassignment
and retirement of legacy .#### until their migration is complete. This staging
is Foist's engineering choice, not a new Executive ruling.

## 3. Native acceptance contract

- .## is total nonnegative Magnitude; .##* and .##^ return Denums of routed
  nonnegative loads.
- A nonempty tree with no branch wider than one remains at width one.
- An ordinary empty Frame is a unit leaf; a canonical empty Denum is a distinct
  proposed zero-occurrence state. Until the existing Size semantics are
  migrated, do not silently conflate the two.
- Zero-weight terminals are real occurrences. The candidate routed Count is the
  number of deposits, including zero-weight terminals, independent of rung width
  and original Count. Use this explicitly in the first implementation.
- A declared Size is a weighted terminal; do not evaluate its descendants for
  routing. Errors and cycles must refuse; shared occurrences count repeatedly.
- The native walk must not execute closure bodies to enumerate their Size atoms,
  and must not expose authority or named members.
- Test flat binary agreement, nested left folds, grouping witness, width-one,
  weight conservation, empty ordinary Frames and zero weights. No signed
  coordinate oracle is needed.

The report's prototype tests are repository evidence; I have not independently
run the Deno suite. The first implementation must report its own verification
status separately from the experiment.

**Disposition:** adopt the tree-only semantics and weighted Foliation as the
construction. Scalar Magnitude, untwisted routed Magnitude and KD routed
Magnitude are observations of that same construction. Do not call the grouped
binary product of arbitrary nested KD observations the same thing as the
left-fold reading of a bare grafted tree.
