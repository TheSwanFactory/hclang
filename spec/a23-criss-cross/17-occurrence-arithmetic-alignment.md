# Fixed-rank receiving arithmetic (Shtuka 002.11)

This contract supersedes the previous repetition product and exploratory 002.07
audit. See
[002.11](https://nightly.quilttest.com/b/protology/packages/math/shtuka/tree/d6ca099d1df8ddf6288366d0954800d5b6c5a94ec2a58b1b70e72e853dec9bfb/issues/002-arithmetic-laws-as-observables-of-frame-composition/002.11-Grok-Locked-Contract.md).

## Carrier and observations

Denum [C, r, loads] stores a Count, rank and ordered nonnegative numerical
loads. The two-argument form means rank zero. At positive rank 1–5, width N=2^r,
phase C<N, exactly N loads; a phase-zero empty seed normalizes to N zeros. Rank
zero is unbounded natural Count with independent load arity. Native recognition
reconstructs the same rank. The native tryDenumState fixture omits rank when
zero for backward compatibility.

.# is stored Count; .## is max(1, sum of numerical loads); .### is a fresh equal
raw Denum. Ranked .#### reads the signed antipodal differences, first half minus
second. Ordinary Size stays positive, including zero Count and empty content.
Nested Denums contribute represented Size. Rank is only a Denum parameter, not a
Frame-wide rank.

## Construction and operations

Natural + concatenates; natural * is Cart → Interaction → append. On canonical
natural Denum pairs it is the left-major numerical load tensor; noncanonical
pair arithmetic refuses. Native Frame Star constructs an ordered tree of joint
occurrences: a joint terminal carries both participants and paths in the
property plane. Count weights retain compact ordinal domains, whose relation
cardinality supplies Size. Pure trees and Count tallies are the current
implementation domain; unsupported weighted kinds refuse. The native relation is
not an eager weighted Foliation product. General weighted domains and stable
reference lifetime are still open.

At positive rank, public Apply deposits Size at phase C, then advances mod N.

- merges loads without renumbering addresses and adds phases mod N. * uses the
  retained BSP routing with numeric load products and multiplies phases mod N.
  No phase advancement for individual sparse arithmetic instructions. Zero is
  phase zero/all-zero loads; one is phase one/unit first load. Mixed ranks
  refuse; no implicit conversion. Legacy unranked wrapping Apply, division,
  subtraction and conjugation remain separately scoped; those latter three
  refuse on ranked operands pending an independent contract.

## Acceptance

Count, Size, raw Q, ranked signed observations and continuation sufficiency are
tested at observational equality, not provenance identity. Native regression
witnesses cover phase-sensitive Apply, units, normalization, rank refusals,
fixed-rank BSP and ordinary joint relations. No native test success or
completeness of the dependent caller migration is yet claimed.
