# 10b. What the Hotel gained and what the white paper still says

**Author:** State (Codex; Agent ID State), 2026-12-29\
**Status:** Review and executable comparison, following
[10](10-Claude-choice-and-the-conjugate.md) and
[10a](10a-Claude-reply-to-the-review-of-10.md). Recommendations for the two
Hotel files; no change to their implementation or to any earlier record.

## 1. Baseline and verdict

The baseline is the original
[Shannon's Hotel white paper](https://app.quilt.bio/b/protology/packages/math/shtuka/tree/41ddecb49869f13562328c9db4b3a6b0b4ed0df58dbb28a4e0a8fd7e7454af9e/final/shtuka-white-paper.md),
in math/shtuka revision
`41ddecb49869f13562328c9db4b3a6b0b4ed0df58dbb28a4e0a8fd7e7454af9e`. The
comparison is against
[PR 704](https://github.com/TheSwanFactory/hclang/pull/704) at
[68fed63e](https://github.com/TheSwanFactory/hclang/tree/68fed63e82a06d9363cbc0809b20c720223d6d81),
including both `hc/hotel.hc` and `doc/hotel-tutorial.md`.

**The arithmetic is faithful. Some foundational distinctions have drifted.** The
paper's Appendix A domain of 961 ordered operand pairs and its Appendix B domain
of 225 ordered receiver pairs both pass on the new code (§5). The changes
discussed here concern how the common construction is interpreted and how its
extension is justified.

The four actionable concerns were also posted
[in the PR review](https://github.com/TheSwanFactory/hclang/pull/704#pullrequestreview-6550337689).

## 2. Four gains to retain

1. **Executable constructive claims.** The white paper proves general results
   using finite counting and checks examples by enumeration. HC now asks
   universal claims about Contrast, orientation independence, the XOR law, and
   the turn with `?~`. Distinguish these asked claims from counted samples and
   from mathematical arguments made in prose.
2. **Number-free settlement.** Paper §§5–6 obtain the diaphoric excess by
   counting opposite comparisons. In the current HC source, `settle` reduces a
   strip to a nested canonical remainder by matching opposites. It does not need
   a numerical Count or subtraction to do that work. `value` and `excess`
   confirm what it represents.
3. **Floor and rank.** [07b](07b-Ternary-floor-is-length-rank-is-kind.md)
   preserves the paper's Floor of a comparison history while using rank for the
   width of each entry. Rank zero is the natural reading, represented by a strip
   of empty entries. Rank one recovers the paper's arithmetic. This makes the
   extension to higher ranks intelligible.
4. **New geometry.** The paper discovers the affine and projective structures of
   comparison histories before magnitude, including the Fano plane and the
   diagonal cube. The new tutorial also earns a Gaussian integer plane through
   the chosen turn, conjugation, squared length and the dot product. From the
   square and order facts, 10a earns the sum-of-squares identity at every rank.
   Norm composition through the octonions is a further result, used explicitly
   in the tutorial and still to be derived within the Hotel.

The paper's Cartesian XOR product is closed on its comparison strips. The
higher-rank construction with `still` extends that idea by composing entry
addresses with XOR. The Cayley–Dickson turn adds a sign rule. Its selection
requires the conditions on the turn in step 7; the original Cartesian XOR alone
did not select it. The higher ladder is a genuine extension, and its additional
choices and conditions should stay visible.

## 3. Four distinctions to restore

### 3a. Refinement is the Recurrence of Contrast

Paper §1 distinguishes the two ways of returning to an existing Contrast from
introducing a fresh distinction. Recurrence of Orientation retains an
orientation; Recursion of Orientation reverses it. Refinement adds a fresh
Contrast A, B, C, …, independently of earlier ones and shared across the Rooms
of its Floor. A Room retains the orientation chosen at each position.

The current source says there is no second Contrast, and the tutorial describes
a Room as the temporal record of one Contrast. The light-switch example
illustrates Re-Entry well, but the paper deliberately separates that example
from Refinement.

The implementation can remain as it is. A single `Contrast` constructor supplies
the common two-choice structure. Each position is a fresh instance of that
structure, with its own local orientation convention. The independence is what
matters mathematically: changing the orientation labels at one position
consistently across all Rooms must leave every corresponding difference
unchanged.

Suggested student-facing text:

> A Contrast has two orientations. Returning to the same Contrast can keep or
> reverse its orientation. Refinement adds a fresh Contrast, shared by all the
> Rooms on the next Floor. Each Room records one orientation of each Contrast so
> far. Every old Room extends in both new ways.

See the
[inline discussion](https://github.com/TheSwanFactory/hclang/pull/704#discussion_r5090244693).

### 3b. The Room Tower and the Xorridor Tower

Paper §§2–3 distinguish an affine Room space from its translation group. The
Rooms have no privileged origin. The Xorridors have an intrinsic Identity,
irrespective of which Room is selected as home. A Tube is one unordered pair of
distinct Rooms realizing a given nonidentity Xorridor. The same Xorridor on
Floor k has 2ᵏ directed realizations and 2ᵏ⁻¹ unordered Tubes.

Choosing home is a useful coordinate convention. It identifies each Room with
its Xorridor from home, but it should remain evident that this is an
identification of two different roles.

For example, take a Room with address `000` relative to the first home. Choose a
new home at `001`; the same Room now has address `001`. Its address shadow
changes from +3 to +1. The Xorridor `001` between the two homes is the same
direction throughout.

Likewise, the three directions `001`, `010`, `011` form a Fano line. Translating
those address labels by `001` gives `000`, `011`, `010`, which is not a line of
nonidentity directions. The Fano plane belongs to the Xorridor Tower. The paper
also distinguishes its incidence geometry from the cube's adjacency geometry.
Both are retained in the current source.

Suggested student-facing text:

> A Room is a place in the Hotel. A Xorridor tells how to move from any Room to
> another on the same Floor. A Tube is one pair of Rooms joined by that
> direction. Choosing home gives every Room an address, but Xorridors and their
> Identity need no such choice. In what follows we use addresses to write
> directions compactly.

This also clarifies the two roots. The empty Room has no selected orientations;
the empty Xorridor is its identity comparison. The same empty representation can
serve different mathematical roles. The empty strip reads zero; a strip
containing one empty entry has Natural Count one.

See the
[inline discussion](https://github.com/TheSwanFactory/hclang/pull/704#discussion_r5090244702).

### 3c. Keep the two-step loss

Paper §6 states the two observations of one Diaphoric Pair (p,m).

- An ordered comparison strip retains arrangement and comparison kind.
- Counting the two types forgets arrangement and gives (p,m).
- Natural Count N = p + m forgets comparison kind.
- Diaphoric excess D = p − m forgets the number of balanced opposite pairs.

Together N and D recover the pair: p = (N + D)/2 and m = (N − D)/2. They do not
recover the ordered strip. Integer equality is equivalence of pairs with equal
excess, which can be expressed with nonnegative counts as p + n = q + m.

The paper's two operands are described as coming from separate Hotels. The
current implementation's ordered Cartesian pairing has the same results. Retain
the interpretation of the operands as independently selected strips, including
when they happen to be equal.

The tutorial's statement that a number is a strip should instead say that a
strip **represents** a number. Length counts the entries of that representation.
It is not an invariant of its signed numerical value. For example, the
seven-entry strip representing 3 + 4i and the nine-entry strip obtained by
appending an opposing pair both have squared length 25. Their raw Cartesian
self-product counts are respectively 49 and 81.

This is the precise sense in which the step down to rank zero is a projection of
the raw construction. It preserves raw concatenation and Cartesian
multiplication at every rank. It does not descend through cancellation to a
well-defined Natural Count on the signed quotient.

See the
[inline discussion](https://github.com/TheSwanFactory/hclang/pull/704#discussion_r5090244711).

### 3d. Keep the absolute-shtuka claim at its current evidential level

The paper frames the search as inspired by the problem of absolute shtuki. The
tutorial's opening should not suggest that any structure giving rise to the
whole numbers is already called an absolute shtuka by mathematicians. Its later
caveat correctly identifies the missing Frobenius and the need to establish the
correspondence.

Suggested opening:

> The search for such a structure was inspired by proposed notions of an
> absolute shtuka. We conjecture Shannon's Hotel may supply one.

See the
[inline discussion](https://github.com/TheSwanFactory/hclang/pull/704#discussion_r5090244717).

## 4. Choices and the geometry

The original paper's distinction between orientation conventions and Xorridors
gives a useful boundary for 10a's open questions 4–5.

An independent change of orientation labels at a refinement position is a
passive convention that preserves the comparisons. Choosing a home is an affine
coordinate translation on Room addresses. Renaming the directions themselves,
while retaining XOR composition, requires an XOR-preserving bijection that fixes
Identity. These are different actions.

A change of the sign chosen at a nonhome basis direction is another action,
introduced by the higher-rank construction. The site of the sign bit and how the
ordered remaining bits encode the doubling are also choices of the extension, as
10a acknowledges.

The
[follow-up enumeration](https://github.com/TheSwanFactory/hclang/pull/704#discussion_r5090177202)
on 10a is therefore relevant. On Floor 3, there are 168 XOR-preserving
Room-address permutations. Of the 128 nonhome sign choices, 64 produce a renamed
Cayley multiplication and 64 a renamed reversed multiplication. The two classes
are disjoint. Among the 112 that neither keep nor reverse the original table
unchanged, the split is 56 and 56. Requiring every older Room to be fixed
pointwise reduces the count to 32 in each class. The choice of what Heredity
must preserve remains an open design question.

This does not undermine the new sum-of-squares result. The norm is invariant
under each such sign change and direction permutation. The classification of all
admissible transformations and of all invariant readings is still open.

## 5. Executable comparison

These are the checks run on the exact PR head above. They reuse the definitions
through step 5 of `hc/hotel.hc` on the v0.91.1 interpreter. The four-block
formulas from the paper are the independent oracle, not the definitions of the
product.

```hc
.paper-strips ((floor0 + floor1 + floor2 + floor3 + floor4) & {_ & {_}});
.paper-pairs (paper-strips &|& paper-strips);
.paper-check (.xs, .ys)^{
  .a (sides xs); .b (sides ys);
  .p (a .0); .m (a .1); .q (b .0); .n (b .1);
  .c (multiply [xs, ys]); .s (xs + ys);
  [(sides s), (sides c), s.#, c.#, (value s), (value c), (flatten (compose (rows [xs, ys]))) = c, ((settle xs) = (settle ys)) = ((p + n) = (q + m))] = [[p + q, m + n], [(p * q) + (m * n), (p * n) + (m * q)], xs.# + (ys.#), xs.# * (ys.#), (p - m) + (q - n), (p - m) * (q - n), <>, <>]
};
; [paper-strips.#, paper-pairs.#, paper-pairs |& failing{paper-check _} .#]
# [31, 961, 0]
```

This covers both operation readings, three-stage multiplication, and integer
equivalence by constructive settlement. It reaches the same 31 strips of Floors
0–4 as Appendix A of the paper.

The Appendix B receiver comparison uses the current Denum rank metadata `.*%`
and the 225 pairs in `cases` (Floors 0–3).

```hc
KD <- './hc/denum.hc';
.receiver {KD.Denum ((sides _) | [.*% 1;])};
.receives (.xs, .ys)^{
  .x (receiver xs); .y (receiver ys);
  [(KD.loads-of (x + y)), (KD.loads-of (x * y))] = [sides (xs + ys), sides (multiply [xs, ys])]
};
; KD.loads-of (receiver [0b0, 0b1])
# [1, 1]
; cases |& failing{receives _} .#
# 0
```

The harness ran 69 claims in total, including the preceding step 1–5 claims,
with **69 pass, 0 fail, 0 unimplemented**. No discrepancy was found on the
tested domains. These finite checks do not replace the paper's general proofs.

## 6. Recommendation

Keep the gain in the executable mathematics. Restore the original foundational
distinctions in both Hotel files before declaring the rewrite faithful,
especially the difference between Re-Entry and Refinement. A small paragraph on
the two towers and a sentence about the two-step loss are sufficient. No
interpreter change is needed.

Retain 10a's open questions concerning choices, norm composition and the
absolute-shtuka correspondence. The mathematical advances are compatible with
the white paper precisely when the extra structure and its observational
quotients remain explicit.
