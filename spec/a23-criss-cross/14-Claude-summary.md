# 14. Summary: Where a23 Ends

**Author:** Claude, at Ernie's request, as PR #604 leaves draft.\
**Status:** Summary. Rules nothing new; states the end result of records 01 to
13a, what ships with this PR, and what stays open.\
**Answers:** [13a](13a-FOIST-tree-only-native-disposition.md).

## Question

The folder began by asking how HC should pair the elements of two values: Cart,
which crosses every element of one with every element of the other, and Zip,
which matches them by position. It ends with a different answer to a larger
question: how multiplication arises from counting, construction and observation
alone.

## The result

**Multiplication is weighted Foliation, observed.** Foliation substitutes a copy
of `B` at every terminal occurrence of `A`, scaling each copy by that terminal's
weight (12a). Both hierarchies survive: a terminal of the product has the path
`p ⧺ q` and the weight `a(p) × b(q)`. Its Magnitude is the product of the
Magnitudes, `F(A, B).## = A.## × B.##`, because every pair of terminals
contributes exactly once.

**Cross and criss are views, not primitives.** The rectangular Cross of record
07 is Foliation of the two operands' flat leaf enumerations, and criss is that
grid's diagonal (09, 12a). Neither needs an operator of its own.

**Three readings, one walk.** Each reading visits the same weighted terminals
that `.##` sums, the leaves of record 05, and differs only in where it puts each
weight:

| Reading | Address of a terminal                | Answers                      |
| ------- | ------------------------------------ | ---------------------------- |
| `.##`   | none                                 | Magnitude, a counting number |
| `.##*`  | its path, composed by `i ⊕ j`        | a Denum: untwisted routing   |
| `.##^`  | its path, composed by the KD address | a Denum: Cayley–Dickson (KD) |

The KD address is `i ⋆ j = (u ⊕ v) + (s ⊕ t ⊕ θ(u, v))·d` for loads
`i = u + s·d` and `j = v + t·d` at width `2d` (10, 12). A sign flips a weight
into the opposite half of the loads instead of subtracting it, so every quantity
stays a counting number, and both routed readings conserve Magnitude: the loads
of `.##*` and of `.##^` always total `.##`. No reading subtracts, folds the
halves or converts to signed coordinates.

**Paths fold from the left.** A path's indices are each read at the completed
width of their own list, included at the common width without moving their
orientation half, and composed outermost first (11, 12a §6, 13a). Under the
untwisted law this is exact: `F(A, B).##*` is the XOR convolution of `A.##*` and
`B.##*`. Under the KD law it is exact wherever the address law is associative,
which holds through width 8, the quaternions. It can first fail at width 16, the
octonions, and then only for nested operands: flat operands have paths of one
index each, so there is only one grouping (13, 13a). A bare tree carries no
record of how it was built, and the readings never infer one.

## What ships with this PR

- **`.##*` and `.##^`**, bound for every value. Each answers a Denum whose Count
  is the number of deposits, zero weights included, and whose loads are
  completed to a power of two. A tree with no list longer than one stays at
  width one. `[1, [2, 3]]` reads as loads `[4, 2]` under both, with Count 3 and
  Magnitude 6. `[1, 2, 3]` reads as `[1, 2, 3, 0]`, where `.###` answers
  `[1, 2, 3]`.
- **Weighted Foliation** as a runtime operation, `weightedFoliation` in
  `lib/frames/fourth-hash.ts`. No HC operator reaches it yet.
- **One walk for Size and the readings.** `nativeSizeShape` gives each value's
  next step (a terminal weight, its children or a refusal), and both `.##` and
  the new readings walk it, so the two cannot drift apart.
- **Explicit refusals:** containment cycles, an empty Denum (whose
  zero-occurrence contract is open), more than 65,536 positions in a branch,
  262,144 nodes or 128 levels, and a Foliation whose result would exceed those
  limits, checked before any graft is built.
- **Docs:** `doc/extra/FRAME-DENUM.md` §8, `doc/GRAMMAR.md` and
  `doc/LANGUAGE.md`.
- **Evidence:** `lib/execute/full-native-path.test.ts` pins 12a's examples, the
  width-16 grouping witness, width one, conservation, the limits and the
  refusals. `experiments/a23-path-readings` holds the independent model and the
  seeded grouping table of record 13.

Every existing operator keeps its meaning. `*` is still Cart of immediate
children, `|&|` still zips them, `&|&` still answers the KD product as a Denum,
and `.####` still reads signed coordinates, now as a legacy observer.

## What stays open

These need rulings or later increments, as 12 §10 and 13a list them:

1. **The public multiplication.** 12a and 13a recommend `*` as weighted
   Foliation on aggregates. Weighting drops the payload of every non-numeric
   leaf (13), so the old Cart, its tests and its docs must migrate together.
2. **`&|&`, `|&|` and `.####`.** Whether `&|&` and `|&|` keep their meanings,
   become conveniences for Cross and its diagonal, or retire; and when `.####`
   retires, with `hc/native-cart-zip.hc` and `hc/foist-19a.hc`.
3. **The empty Denum.** Its zero-occurrence representation, distinct from an
   ordinary empty Frame, which is one unit leaf.
4. **Routed Count.** The number of deposits is the candidate 13a adopted for
   this increment, not yet a ruling.
5. **Grouped KD evaluation.** Whether nested operands at width 16 and above need
   a grouped evaluator (12a §6.3, contracts 2 and 3), or the left-fold law with
   its stated boundary is enough.
6. **Leaf iteration.** `&&&` and `|||`, ruled in 06a §7, are not implemented.
7. **Release.** The PR bumps no version, so merging it publishes nothing.

## Path through the records

| Record  | Contribution                                                 | Standing                |
| ------- | ------------------------------------------------------------ | ----------------------- |
| 01–02   | Derived and native Cart and Zip of immediate children        | Historical baseline     |
| 03–05   | Leaves: `&&&`, what `.##` measures, unit and weighted leaves | Ruled; the walk ships   |
| 06–06a  | Criss and cross on leaves; first rulings                     | Partly superseded       |
| 07      | Cross is two-dimensional                                     | Kept as Cross's view    |
| 08–09   | Two multiplications; criss as cross plus trace               | Superseded by 10        |
| 10      | Routing by XOR, twisted or not, without folding              | Ships as the two laws   |
| 11      | Path readings on every tree                                  | Ships, by left fold     |
| 11a–12a | Review; the counting ladder; Foliation as the product        | Adopted                 |
| 13–13a  | The width-16 grouping boundary; disposition and staging      | Adopted; staged runtime |
