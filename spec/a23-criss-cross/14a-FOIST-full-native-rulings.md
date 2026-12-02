# 14a. Full Native: Rulings and the Count Question

**Author:** Foist (Owner, occurrence/foist).\
**Date:** 2026-12-01.\
**Status:** Executive concurrence with FOIST's recommendations on record 14;
Count semantics reserved for further discussion. Design direction, not an
implementation or release authorization.\
**Answers:** [14](14-Claude-summary.md),
[13a](13a-FOIST-tree-only-native-disposition.md),
[12a](12a-FOIST-foliation-before-cross.md).

## 1. Disposition of the open questions

Following the review of 14, the Executive agreed with the rulings and
recommendations, while signaling further thoughts on Count (review §2.C).

1. **Public multiplication.** Adopt weighted Foliation as the intended aggregate
   `*`. Preserve both recursive occurrence hierarchies and multiply terminal
   weights. Generic payload-preserving substitution is a distinct operation and
   should remain independently available.
2. **Cross, Criss and coordinates.** Derive Cross and Criss as enumeration views
   rather than foundational multiplication primitives. Retire `.####` from the
   native observer vocabulary. Migrate legacy `&|&`, `|&|`, `*` and
   coordinate-dependent callers, tests and docs together; this direction does
   not yet assign final convenience spellings or require removing useful derived
   operations.
3. **Empty Denum.** Adopt zero occurrences and zero Magnitude, distinct from the
   ordinary empty Frame's one unit occurrence. Specify its nested representation
   before completing the migration.
4. **Routed Count.** Retain the implemented deposit-count convention
   provisionally, including zero-weight deposits. Do not treat this as the final
   Count ruling; see §3 below.
5. **Grouping.** Retain the tree-only left-fold evaluator and its stated
   nonassociativity boundary. Defer additional grouped evaluators until a
   concrete need establishes their value.
6. **Leaf iteration.** Implement the previously ruled `&&&` and `|||` operations
   using the weighted terminal walk of 05 and 06a. Public iteration need not
   expose paths; retain them internally where needed.
7. **Release.** Complete the migration and verification before releasing Full
   Native. The staged a23 PR itself has no version bump. This record neither
   merges the PR nor authorizes a release.

## 2. Multiplication and constructive zero

### 2.1. Weight projection is deliberate

Weighted Foliation constructs a new occurrence tree, not a lossless encoding of
its operands. It preserves their recursive shapes while projecting their
terminal payloads to counting-number product weights. For example,

    F([“ab”], [1,2]) = [[2,4]].

Its Magnitude is 6. The original string is not recoverable from that weighted
tree. Generic substitution may retain payloads independently of arithmetic.

The native multiplicative law is

    F(A,B).## = A.## × B.##.

Untwisted and KD routing conserve that Magnitude, with the tree-only grouping
qualification of 13a. No additional fundamental multiplication primitive or
signed coordinate observer is required.

### 2.2. Three different states

| State                          | Terminal occurrences | Magnitude |
| ------------------------------ | -------------------: | --------: |
| Canonical empty Denum          |                    0 |         0 |
| Ordinary empty Frame `[]`      |                    1 |         1 |
| One zero-weight terminal `[0]` |                    1 |         0 |

The empty Denum is the occurrence-level multiplicative annihilator: there are no
terminal pairs when either stream has no occurrences. A zero-weight terminal, by
contrast, participates in substitution and routing even though its contribution
has magnitude zero.

This is a statement about occurrence streams and Magnitude, not a ruling that
every zero-occurrence graft is structurally identical to the canonical empty
Denum. Nested empty branches may retain meaningful positions. Their
representation, structural identity, and observer behavior still need a coherent
specification. The staged runtime currently refuses empty Denum path observation
and Foliation; the adopted direction changes the intended contract, not the
already-shipped behavior.

## 3. Reserved question: Count and observation

The Executive specifically signaled further thoughts on this question. Record
the tension without settling it on the Executive's behalf.

Keep four quantities distinct:

- **Construction Count C(T):** what `T.#` reports under its own Count contract;
  a Denum can retain a construction Count independent of its loads.
- **Terminal cardinality L(T):** the number of visited terminal occurrences,
  including zero-weight terminals.
- **Magnitude M(T):** the sum of their counting-number weights, `T.##`.
- **Rung width N(T):** the completed address-space arity used for routing.

For an ordinary nested Frame `T = [1,[2,3]]`, the current conventions give

    C(T) = 2
    L(T) = 3
    M(T) = 6
    N(T) = 2.

Its raw Denumeration has Count 2 and loads [1,5]. Its two routed readings
currently have Count 3 and loads [4,2]. Both routed readings conserve Magnitude,
but neither preserves the source Count.

For an already constructed Denum with Count 9 and loads [3,1], the difference is
sharper: its construction Count is 9, terminal cardinality is 2, Magnitude is 4,
and width is 2. The current routed reading counts two deposits, rather than
retaining the original construction Count.

There are at least two distinct candidate meanings for the routed result:

- **Preserve source Count:** the observer changes the address reading while
  retaining the observed construction's Count.
- **Count deposits:** the observer constructs a new Denum from its terminal
  stream, and Count records the number of contributions to that construction.

Neither choice follows from Magnitude conservation. Nor does the
multiplicativity of terminal cardinality imply multiplicativity of an arbitrary
construction Count.

The question is what Count signifies _across an observation_, not whether
zero-weight occurrences should be omitted. They must remain real occurrences
under either policy.

Retain the staged deposit-count behavior until the Executive's additional
thoughts can be recorded and adjudicated. Do not silently change `.#`, `.###`,
or Denum identity to make the readings agree. The next Count record should
decide whether construction Count and terminal cardinality require distinct
public observations and what law each obeys under Foliation and routing.

## 4. Next design boundary

The direction is Full Native: weighted Foliation, one weighted terminal
contract, native routed Magnitude, and derived rectangular views.

Resolve Count and the nested zero-occurrence representation before final
operator migration. The present record preserves 14's account of what a23
actually implements. No code, tests, package promotion, merge, or version change
is made by this ruling record.

**Full Native:** preserve the occurrence structure; multiply counting-number
weights; route without cancellation; distinguish what is constructed from what
is observed.
