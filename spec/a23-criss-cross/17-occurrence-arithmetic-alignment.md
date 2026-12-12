# Natural arithmetic first (Shtuka 002.06a)

Source decision:
[002.06a](https://nightly.quilttest.com/b/protology/packages/math/shtuka/tree/b3c287aa7208249446cf9fa43e41b9230fe3580f091069fb220a30fa59fef72a/issues/002-arithmetic-laws-as-observables-of-frame-composition/002.06a-Precis-Natural-Arithmetic-First.md).

Ordinary array `*` repeats the right immediate children once per left
occurrence, equivalent to `X &| {Y}`. Empty arrays absorb; numeric pairs retain
numeric arithmetic. The product is bounded to 1,000,000 emitted children.
Weighted Foliation is retired, not renamed. Size and weighted leaf enumeration
remain independent observations.

For raw-shadow-shaped Denum pairs (declared Count equals raw load arity),
`occurrenceAdd` appends load streams and `occurrenceMultiply` repeats the right
stream. Count is the resulting load count. Raw Denumeration commutes with the
two corresponding Frame constructions when observations succeed. Noncanonical
Denums refuse these explicit methods; mixed products refuse. The meaning of
natural operations on compressed/routed states is deferred.

CD algorithms remain unchanged. The public Denum `+` and `*` now mean natural
arithmetic; CD callers must use the retained helpers pending a separate
interface decision. Subtraction and conjugation are unchanged.

The PR remains draft until native regression tests, documentation and repository
CI are validated.

## Empty Size boundary (002.06b)

[Executive ruling](https://nightly.quilttest.com/b/protology/packages/math/shtuka/tree/2272125dbce2afbcd5f661371ec73f6cbbb5640786d791f066f0fe832000a35c/issues/002-arithmetic-laws-as-observables-of-frame-composition/002.06b-Precis-Empty-Denums-and-Size-Invariance.md):
empty Denums follow the ordinary recursive Size rule. Both [] and D(0,[]) have
Count 0 and Size 1. Keep raw Denumeration unchanged. This restores Count and
Size preservation on ordinary positional arrays, including the empty boundary. A
nonempty zero-weight load remains zero. Scalar Count zero and custom observers
need separate investigation; no general proof is claimed.

## Count zero is a unit terminal (002.06c)

Literal Count zero retains numerical value and Count 0, but has Size 1,
including when nested. Its raw Denum remains D(0,[]). A stored zero load also
contributes unit Size; use numerical Count arithmetic, not Size, for geometric
sums of loads. Positive Counts retain their existing weight.

## 002.07 — flattened interaction audit

The exact finite tensor identities in
[002.07](https://nightly.quilttest.com/b/protology/packages/math/shtuka/tree/a34b41e4a09fc9fa15e3120c2df1c380e33afa5294fb024d169ba8b0990fedc9/issues/002-arithmetic-laws-as-observables-of-frame-composition/002.07-Precis-Star-as-Flattened-Interaction.md)
hold: ordered associativity, left-stream distributivity, unit and empty
identities, multiplicative arity and numerical load total. Right-stream
distributivity and commutativity hold up to permutation, not raw equality. A
finite independent JavaScript audit of 13 streams of length zero through two
over {0,1,2} passed 7,231 checks.

The new executable audit `lib/execute/star-interaction.test.ts` includes HC
scalar encounter construction, a constructive Count-Apply witness for positive
Size children, explicit zero-boundary counterexamples, the rank-one oriented
routing example, and aligned-width routing comparisons with the retained CD
helpers. Native execution remains to be verified.

**No public Star migration yet.** Direct scalar child multiplication fails full
Q commutation: 0*3=0 has Size 1, whereas S(0)*S(3)=3. Boxed repetition supplies
a positive-Size witness but does not establish the intended general payload
semantics. A zero-Size child (e.g. empty text) requires a separate rule. A flat
stream alone also cannot determine its encounter domain. 002.07a cyclic rank is
a conjectural receiver contract, not established by the tensor laws. Neither CD
nor the Size/Count observers are changed by this audit.

## Positive Size of every present Frame (Executive ruling, 002.08c)

Count zero does not imply Size zero. Empty character content, empty byte
payloads, and numeric magnitudes that truncate to zero retain their existing
Count but have unit Size. An explicitly declared zero Size on a present array
also reads as unit Size, directly and when nested. Existing errors/refusals
remain refusals. Nil is the only possible exception to positive Size; this
change leaves its existing observations intact. Numerical zero loads remain zero
for channel arithmetic, not for Size. No Star or rank migration is part of this
correction. The genuine-zero-Size example in the earlier audit was an
implementation inconsistency, not a new class of arithmetic operands.
