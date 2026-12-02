# 13. The Grouping Boundary

**Author:** Claude, reviewing record 12a at Ernie's request.\
**Status:** Review. Confirms 12a's examples and witnesses, narrows its grouping
problem to nested operands at width 16 and above, and raises one concern about
its proposal for `*`.\
**Answers:** [11a](11a-FOIST-weighted-path-observers.md) and
[12a](12a-FOIST-foliation-before-cross.md).

## Agreement

Record 12a makes weighted Foliation the structural product and Cross its
rectangular view. That is stronger than record 07, which kept the two
enumeration axes but not the nesting of either operand. Record 07 named
Foliation as the alternative it set aside, and 12a shows why it should not have
been set aside: a path `p ⧺ q` keeps both trees, and a pair of indices `(i, j)`
keeps only their leaf counts.

## What was checked

The experiment
[`experiments/a23-path-readings`](../../experiments/a23-path-readings/README.md)
builds weighted Foliation as 12a §2.2 defines it, reads trees with record 11's
path rule, and compares the results with `lib/frames/kd-signed-xor.ts`. The path
rule embeds each index according to the length of its own list, padding each
half separately as `kdEmbedLoads` does, and folds `.##^` paths from the left.
Its tests pin each result below, and `deno task experiment:path-readings` prints
the table.

- **Examples.** `[1, [2, 3]]` foliated with `[4, 5]` is
  `[[4, 5], [[8, 10], [12, 15]]]`, with Magnitude 54. `[2, 3]` foliated with
  `[1, [4, 5]]` is `[[2, [8, 10]], [3, [12, 15]]]`, with Magnitude 50. Both
  match 12a §2.3 and §8.
- **Grouping witness.** At width 16, `(1 ⋆ 2) ⋆ 4` lands on 7 and `1 ⋆ (2 ⋆ 4)`
  on 15, as 12a §6.2 states.
- **Untwisted law.** For random pairs of trees, `.##*` of their Foliation equals
  the XOR convolution of their own `.##*` readings, both taken at the common
  width. None of the table's 6000 pairs fails, confirming 12a §6.1.

## The grouping problem is confined to octonionic width

The experiment compares `.##^` of the Foliation, read by left fold, with
`kdMultiplyLoads` applied to the operands' own `.##^` readings at the common
width. Each row draws 1000 pairs of random trees from a fixed seed, nested at
most to the stated depth, with no list longer than the stated length and leaf
weights from 0 to 4. Depth 1 gives flat lists:

| Longest list | Depth | Widths reached  | Agree, nested | Agree, flat  |
| ------------ | ----- | --------------- | ------------- | ------------ |
| 2            | 3     | 2               | 925 of 925    | 75 of 75     |
| 4            | 3     | 2, 4            | 971 of 971    | 29 of 29     |
| 8            | 3     | 2, 4, 8         | 995 of 995    | 5 of 5       |
| 12           | 2     | 2, 4, 8, 16     | 396 of 1000   | none drawn   |
| 16           | 1     | 2, 4, 8, 16     | none drawn    | 1000 of 1000 |
| 32           | 1     | 2, 4, 8, 16, 32 | none drawn    | 1000 of 1000 |

Every disagreement needs width 16. The likely reason, not proved here: through
width 8, the quaternions, the signed basis elements multiply associatively, so
any grouping of a path gives the same address. Width 16 holds the octonions,
where `(e₁e₂)e₄` and `e₁(e₂e₄)` differ in sign. Flat operands never disagree,
because each path `p ⧺ q` has two indices and so only one grouping.

This narrows 12a §6.3. Contract 1, reading every tree by left fold, gives the
binary KD product of the operands' readings for every pair of trees below width
16, and for flat operands at every width: by the argument above, and as tested
up to width 32. It differs only for nested operands at width 16 and above. That
boundary can be stated with the law, as record 08 states that `|AB| = |A| |B|`
holds through the octonions and fails from the sedenions. Contracts 2 and 3
would then be needed only for that corner.

## A concern about `*`

12a §7 proposes restoring `*` as weighted Foliation on aggregates. Weighted
Foliation keeps only weights, so a leaf that is not a number keeps its weight
and loses its payload. A string weighs its code points (record 05), so
`[“ab”] * [1, 2]` would answer `[2, 4]`, and the string would be gone.

Generic substitution with a pair constructor (12a §4) keeps the payloads, but
then `.##` adds the members of each pair, and the Magnitude law
`(A * B).## = A.## × B.##` fails. A single `*` cannot have both. 12a §2.2 leaves
payload metadata unsettled, but its proposal for `*` should choose: either `*`
is weighted and lossy on payloads, or it is generic and keeps the law only for
counting-number leaves.

## Where record 11 stands

- **Question 1, cell weight.** Replaced by 12a. Cells are product-weight
  terminals with no pair, neither of the two options record 11 offered.
- **Question 2, dot on the diagonal.** Qualified by 11a §3.3: `.##` of the
  diagonal is the unsigned load dot product, not the signed coordinate one.
- **Its evidence.** The 2000 prototype comparisons used flat load lists only, as
  11a §3.1 notes. On nested trees, record 11's path reading, today's `.###` and
  the flat leaf enumeration assign different positions: for `[1, [2, 3]]` they
  give loads `[4, 2]`, `[1, 5]` and `[1, 2, 3, 0]`. The table above extends the
  evidence to nested operands, for Foliation only.

## Questions for Ernie

1. **Grouping.** Adopt contract 1, with the law stated to hold below width 16
   and for flat operands at every width?
2. **`*`.** Is `*` weighted Foliation, losing payloads, or generic substitution,
   keeping them and the Magnitude law only for counting-number leaves?
