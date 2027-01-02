# a14-zenum / 10a — State: Implementation priorities and design leans

**Date:** 2027-01-01\
**Builds on:**
[10 — Final reconciliation](10-State-final-design-and-mainline-reconciliation.md),
[09 — Numerical observers and sign rules](09-State-numerical-observers-and-sign-rules.md),
[09a — Review](09a-Grok-review-of-09.md),
[04 — Rational Anum](04-State-rational-anum.md).\
**Status:** Recommendations for implementation, not new Executive rulings.\
**Checked:**
[master 85dbc22b](https://github.com/TheSwanFactory/hclang/commit/85dbc22bce0f2c3e7c33294cca960d8f2bd0c157)
and [open PR #742](https://github.com/TheSwanFactory/hclang/pull/742), head
[9cb01886](https://github.com/TheSwanFactory/hclang/commit/9cb018860e622c0205ea40a4d0eaa9c050e06cb7).

## 1. The order

**Ship a sound Zenum, supply the rule once, expose the observers, then build an
exact Anum.** Do not extend the rounded Anum sketch or optimize signed kernels
before the contracts are right.

1. **P0 — Unblock the Zenum release.** Separate the unfinished Anum; rebase and
   validate #742.
2. **P1 — Parameterize the existing Denum product by `.*-`.** Keep CD as the
   default and propagate the effective law through Zenum.
3. **P2 — Add `.#+` and `.#-`.** Establish the class-returning observation
   contracts while preserving legacy names.
4. **P3 — Build exact Anum and `.#=`.** One squared magnitude and a complete
   oriented ray; use the supplied product law.
5. **P4 — Integrate the Hotel and documentation.** Adopt the new observations
   selectively, release, and only then measure or optimize performance.

P1 is the highest-priority new arithmetic work; P0 is delivery hygiene for
already working code. Each stage should be independently reviewable and
runnable. There is no need to wait for Anum to release the narrower Zenum or the
sign-rule facility.

## 2. P0 — Recover the Zenum PR (first delivery)

The checked PR is still open and reports nonmergeable; its two new marked
modules previously passed 32/32 and 10/10 claims respectively. Master v0.102.0
is the prover release.
[08 on the implementation branch](https://github.com/TheSwanFactory/hclang/blob/9cb018860e622c0205ea40a4d0eaa9c050e06cb7/spec/a14-zenum/08-Ternary-joint-status.md)
explicitly warns against shipping its rounded Anum as finished mathematics.

**Lean:** Release the Zenum alone. Preserve the Anum prototype and its records
on a separate branch or in a non-shipping experiment; remove it from the
shipping HC module set for this PR. Do not delete the design history. Rebase
against master, resolve the version collision (next available version; lean a
minor release for a new public class), reconcile CHANGELOG/PR description, and
include the applicable numbered records from both branches append-only. Update
the scope of the PR rather than silently including the unfinished module.

Keep the implemented Zenum contracts:

- Positive rank and one Integer per axis; children use the full Denum address
  period and subtract at the negative ends.
- No Apply and no hidden historical phase. Binary addition/subtraction, product,
  explicit negate/conjugate, and compatible uprank.
- `.denum ()` is the explicit minimal lift. `.##` is its L1 Size, not the
  original Denum count or squared length.
- Keep the minimal-Denum lift/product/resolve implementation. It avoids a second
  product engine. Do not claim it accelerates multiplication.

**Exit:** all 32 Zenum claims, constructor/import and signed-zero cases pass on
the rebased runtime; full CI is green; no rounded public Anum module; release
metadata matches master. If the Executive wants a single coordinated release
rather than incremental releases, hold it until P1–P3 are ready, but retain
these same scope boundaries.

## 3. P1 — Supply the sign rule at the existing product boundary

Start in
[`hc/denum.hc`](https://github.com/TheSwanFactory/hclang/blob/85dbc22bce0f2c3e7c33294cca960d8f2bd0c157/hc/denum.hc#L62-L89),
where `bsp_product` already calls `cd_sign` for each active axis pair. Do not
write separate CD, split, complex and quaternion products. Turn this into a
lookup of the supplied sign, retaining the existing CD walk for the default.

### 3.1 Rule representation and validation

**Lean:** A custom rule is a Zenum of rank 2r−1 for numbers of rank r, with
exactly n² signed coefficients (n=2ʳ⁻¹), indexed by a·n+b. A sign is +1 or −1,
not an address; XOR continues to choose the output axis. Require the first row
and column to be +1 for the home axis to remain an identity. This is the minimal
contract, not a restriction to CD. Do not require associativity, alternativity,
commutativity, norm preservation or the absence of zero divisors.

Treat a rule Zenum as coefficient data: its own product-law metadata is
irrelevant when the rule is interpreted. Do not recursively multiply sign rules.
Rank zero has no signed axes; leave unranked occurrence multiplication unchanged
and refuse a custom ranked sign rule there.

**Dependency lean:** keep the numerical kernels in HC. Zenum already imports
Denum, so do not have Denum import the full Zenum module in return. Factor a
small shared sign-table validation/lookup protocol or neutral module if needed;
at the public boundary the custom rule is a validated Zenum, while the kernel
only needs its signed coefficients. Validate its class or contract, rank, shape
and signs without creating a Denum → Zenum → Denum import cycle.

**Default and resource lean:** absence of a supplied rule means the effective CD
law for the current rank, evaluated on demand by `cd_sign`. Do not allocate the
entire default sign table when multiplying sparse high-rank values. Explicitly
reading the full `.*-` Zenum may be resource-bounded until HC supports a lazy
rule view; report a refusal, not a truncated table. With the current Zenum limit
of rank 19, an explicit full table is possible through operand rank 10; the
existing CD default can still operate at higher permitted ranks because it needs
no such table. Do not reduce the existing operand rank limit merely to make the
default table materializable.

### 3.2 Property replacement and propagation

**Lean:** the property `.*-` supports setting a table at construction and
replacing it in the ordinary HC property style, consistent with the Executive's
ruling. Follow HC's existing copy/write semantics; do not introduce special
mutable state to change a rule. A replacement must be validated against the
number's rank; it changes future products, not coefficients, Size, phase or the
meaning of the observational representation. Ensure invalid metadata cannot
bypass validation via an ordinary property override.

Review `ranked`, the Denum constructor, `ranked_star`, lifts, opposites,
conjugates, Apply and same-rank arithmetic, not just the product call. The
existing constructors that reconstruct arrays with `.*%` must carry the law too.
Zenum must propagate it through its minimal Denum lift and resolved result.
Denum Apply keeps the property; Zenum and Anum still refuse Apply.

### 3.3 Compatibility, equality and uprank

My leans for the remaining policy questions:

- **Mixed laws:** refuse a product of different effective tables, even for equal
  coefficients. For addition/subtraction, the coordinates themselves are
  law-independent, but a result would have to select a law; refuse incompatible
  metadata for these class-returning operations too, unless the caller
  explicitly rebinds both to a common law. Do not silently prefer the left
  operand.
- **Equality:** rank, coefficients and effective law define algebraic value
  equality; a default CD and an explicit table with the same signs are
  equivalent, subject to resource limits. Keep identity/effect semantics of
  `===` unchanged. Offer explicit coefficient/reading comparison for someone who
  wants to ignore algebraic context. The rule Zenum used as a table is compared
  by its table content, not its own recursive law. Avoid a dense comparison on
  every default/default operation.
- **Uprank:** keep automatic CD extension and compatible positive-rank mixed
  arithmetic. A custom table needs an explicit target-rank extension T′ with
  T′[ι(a),ι(b)]=T[a,b] for ι(a)=a×2^(s−r). Lean a named uprank-with-rule
  operation separate from ordinary `.uprank r` (spelling to be decided); refuse
  missing or incompatible extensions. Reset and uprank are distinct: changing
  the law at fixed rank need not preserve it, whereas embedding must.
- **Conjugate:** keep the established geometric operation (home unchanged, other
  axes negated). It need not be a product anti-automorphism or provide an
  inverse under every supplied table. Test identities only for the laws that
  satisfy them. Negation/opposite remains universal.

**Exit:** default CD reproduces all existing Denum/Hotel and Zenum arithmetic;
explicit CD matches the default; at least a split and a different valid
higher-rank table demonstrably change products while preserving cancellation and
Natural multiplicity. Test law propagation through construction, Apply, lift,
projection, arithmetic and property replacement. Test malformed tables, mismatch
refusals, identity validation, equivalent-law equality, and both valid and
invalid extensions. The
[09 witness](09-State-numerical-observers-and-sign-rules.md) is a ready-made
independent starting point; add weighted/off-unit products so the tests
distinguish wrong laws, not just binary-load basis cases.

## 4. P2 — Expose the numerical observations

Implement the Executive's new dotted names:

```text
.#    Count
.##   Size
.#+   Denum
.#-   Zenum
.#=   Anum (in P3)
.*%   Rank
.*-   Sign-rule Zenum
```

The current
[native observation dispatch](https://github.com/TheSwanFactory/hclang/blob/85dbc22bce0f2c3e7c33294cca960d8f2bd0c157/lib/frames/fourth-hash.ts)
and
[Denum constructor prologue](https://github.com/TheSwanFactory/hclang/blob/85dbc22bce0f2c3e7c33294cca960d8f2bd0c157/lib/execute/denum-prologue.ts)
are the relevant boundaries.
[Declared Count/Size](https://github.com/TheSwanFactory/hclang/blob/85dbc22bce0f2c3e7c33294cca960d8f2bd0c157/lib/frames/declared-protocol.ts#L190-L257)
has its own Count contract; do not route the new class-valued readings through
that count-only validator. The operator-name lexer already treats punctuation as
an operator run, but write syntax/parser/import tests for all these
property/observer spellings in context rather than assuming they work. Only
introduce the minimum native observation dispatch needed; the numerical
constructors and laws remain HC code, using the existing constructor
registration pattern if bare evaluation must import them implicitly.

### 4.1 Observation leans

- **Compatibility:** keep `.###` and `.####` working with their existing result
  types. Add `.#+` for the equivalent raw Denum class and `.#-` for a Zenum, not
  the old anonymous signed-vector reading. Do not change old names' types or
  remove them as part of this release. Deprecation/removal, if desired, is a
  later explicit ruling.
- **Forward readings:** Frame → Denum → Zenum → Anum; preserve rank and
  effective law. A value already in the requested representation may answer
  itself as a reading. Rank-zero Denum is legitimate, but `.#-` and `.#=` refuse
  until given a positive rank rather than invent an axis.
- **Reverse readings:** do not claim to recover the original unresolved Denum
  from a Zenum or Anum. Lean refuse that raw source reading, keep the explicit
  `.denum ()` minimal lift, and use a named reconstruction or an explicitly
  exact backward conversion when meaningful. A class-returning observer must not
  insert missing occurrence history.
- **Count and Size:** preserve the contracts, including the special
  positive-rank zero Size. A Zenum's Size remains the minimal lift's L1 count.
  Avoid redefining `.##` as the Anum squared magnitude, since the latter can be
  rational and the Size protocol is Count-valued.
- **Effects:** observations are readings, not mutations. No hidden rule changes.
  Keep HC value-application and type-cast distinctions intact.

**Exit:** old and new observers agree on raw Denum content; new signed observer
agrees with old fourth-hash coefficients while returning the correct class and
preserved algebraic metadata; bare evaluator, Home/Hotel-style imports, refusal
cases, and legacy docs continue to work. Only publish implemented observations:
`.#=` joins once Anum is real.

## 5. P3 — Build exact Anum on the shared algebra

Do not try to correct the 1000-scale square-root normalization one rounding at a
time. Replace the
[sketch](https://github.com/TheSwanFactory/hclang/blob/9cb018860e622c0205ea40a4d0eaa9c050e06cb7/hc/anum.hc)
with the exact result of 04, 09 and 10.

### 5.1 Stored form

**Lean:** an Anum holds its rank, effective sign rule, a nonnegative exact
rational squared Euclidean magnitude Q, and a primitive oriented integer-ray
Zenum (or absent direction for zero). Use named fields; do not give the result
the illusion of cyclic child addressing.

Why a primitive Zenum ray rather than floating unit vectors or multiple angles?

- Any rational direction can be turned into a signed integer ray by clearing
  positive denominators and dividing by the positive gcd of its absolute
  coefficients; its opposite remains distinct.
- Every Gaussian integer and signed higher-rank integer vector has one such
  direction, and the entire direction preserves the inter-axis ratios that
  independent plane arguments lose.
- Zenum's existing Integer domain suffices: no reason to broaden it to rationals
  merely to store this ray. A normalized cross-polytope vector (divide by L1)
  and the rank-two diamond phase can be exact rational observations of the
  primitive direction. No need to store both.

The ray need not have Euclidean unit length. Its Q-normalized Cartesian
coordinates may be irrational. This is precisely why the broader class is
useful, not a defect in the representation. Neither rotation nor split geometry
is implied by choosing this storage.

**Zero lean:** canonical Q=0 with absent direction, retaining rank/law; Q>0
requires a nonzero direction. Reject negative, inexact or inconsistent fields.
No angle is defined for zero. A directly supplied rational Q with a rational ray
need not correspond to a Zenum; that is the intended extended polar domain.

### 5.2 Construction and observations

- `Anum d` and `Anum z` should agree: resolve first, set Q=Σzᵢ², reduce the
  oriented ray by gcd, preserve rank and rule. `.#=` follows the same path. A
  Denum's unresolved Natural count stays in the Denum. It is not the Anum scale.
- Provide a named exact constructor for Q and a ray; a rational ray can be
  normalized to the primitive signed form with the existing exact rational
  arithmetic. Use explicit rank and rule (or take them from the direction
  Zenum), rejecting conflicts.
- Give Q a named reading such as squared magnitude; expose the direction and, at
  rank two, the exact rational diamond phase/average address. Measure true
  circular angle and length with the existing
  [certified geometry](https://github.com/TheSwanFactory/hclang/blob/85dbc22bce0f2c3e7c33294cca960d8f2bd0c157/hc/rotation.hc),
  [refinement](https://github.com/TheSwanFactory/hclang/blob/85dbc22bce0f2c3e7c33294cca960d8f2bd0c157/hc/refinable.hc),
  and requested tolerances. Do not present a diamond address, octant bin or
  indefinite metric as an exact Euclidean angle/length.
- For an exact nonzero integer lift back to Zenum, require Q/(Σuᵢ²) to be a
  nonnegative perfect integer square for primitive direction u. If so recover
  the uniquely scaled vector; otherwise refuse an exact Zenum reading (or expose
  an explicitly named rational/approximate coordinate observation). Do not round
  into the Integer class. Canonical zero lifts directly to the zero Zenum. The
  stored broader polar domain is not just an alternative integer encoding.

### 5.3 Multiplication and operators

For A=(Q,u), B=(R,v), obtain w=M(u,v) by the **same** signed Zenum product with
the supplied `.*-`. For nonzero w,

    Qout = QR × (Σwᵢ²) / ((Σuᵢ²)(Σvᵢ²)).

Then reduce w to its primitive integer ray. If w=0, return canonical zero; do
not try to take its direction. The formula is independent of the scale used to
represent the ray. It reduces to QR for norm-multiplicative laws, handles a
supplied split plane, and remains valid past octonions even when a product
vanishes. No length-dispatch special cases and no forced CD sign law are needed.

**Arithmetic leans:**

- Implement `*`, opposite and geometric conjugate first; preserve Q in the
  latter two operations. Use the established unary method vocabulary rather than
  expand native unary-dispatch semantics in this task.
- Refuse unrestricted Cartesian `+` and binary `-`. A caller who needs a
  Gaussian/integer sum can explicitly obtain exact Zenums, add there and project
  back. This is preferable to inventing polar addition or pretending the broad
  polar domain is closed under it.
- Do not make general inversion/division part of the first custom-law
  implementation. For the standard norm-multiplicative CD domains, nonzero
  conjugate/reciprocal scale gives a well-defined inverse; higher CD ranks and
  arbitrary tables do not guarantee cancellation or division. A later,
  law-specific inverse may certify its domain. The standard complex case can
  earn it after the shared product is established. Split phase, boosts, physical
  rotors and general angle extraction at higher rank are separate geometric
  observations, not requirements for this arithmetic.
- No Apply or hidden phase history. Addresses belong to the direction's Zenum.
  Upranking, if offered, follows P1's compatible extension and embeds the ray;
  do not pad angle tuples or silently change the law.

**Exit:** direct and projected Gaussian-integer Anums agree exactly and have
exact integer lifts; a unit eighth-turn retains rational Q and exact direction
but cannot be lifted as an integer vector; weighted Gaussian products (not just
axis/diagonal units) agree with Denum/Zenum; verify custom split correction
Qout=8 for (1,1) squared, versus 4 and a different ray under CD, and canonical
zero under split null products. Test quaternion products, a rank-five zero
divisor, incompatible rules, negative or nonrational magnitude, missing
direction, zero without an angle, and controlled exact-to-certified
observations. No floating normalization or hard-coded complex/quaternion branch
remains.

## 6. P4 — Integrate and decide whether optimization earns its own work

**Lean:** adopt the new observers gradually in the Hotel/tutorial only where
they simplify the mathematical correspondence; leave existing Denum teaching and
verified claims intact. Document explicit/default sign rule together with the
rank, the three class representations and the distinction between exact phase
and measured angle. Do not imply an arbitrary table earns Euclidean geometry or
a physical rotation.

Run the full CLI, HC marktest, language guide/Hotel, package and web build
regression suite before release. Update version and CHANGELOG against the
then-current master, and link together the designs and implementation. Verify
actual merged source and publication separately from a green PR.

Only after correctness, measure the cost of materializing minimal Denum lifts,
table lookups, ray reduction and dense default-table construction. If this is a
practical bottleneck, implement a direct signed sparse gather that reuses the
same sign lookup and integer/rational exact accumulator—not another
multiplication algorithm. Preserve a worked cross-check against the simple lift
implementation. Do not optimize preemptively.

## 7. Executive choices worth settling now

My recommendation is to approve the following defaults as a single ruling, so
implementation can proceed without repeated syntactic or mathematical detours:

1. **Release sequencing:** ship the bounded Zenum first; do not publish the
   rounded Anum.
2. **Rule domain:** explicit ±1 unital sign-table Zenum, lazy CD default;
   preserve and check the law at every operation boundary. No silent mixed-law
   arithmetic.
3. **Equality and rank:** effective law is part of algebraic equality; custom
   uprank requires an explicit compatible extension; fixed-rank rule replacement
   is allowed.
4. **Observer migration:** add symbolic names, preserve old hashes and their
   result types; no invented inverse observations.
5. **Anum:** broad rational polar domain, Q plus primitive oriented Zenum
   direction; zero direction absent. Rational diamond phase is a reading. Exact
   Integer lift is conditional. No unrestricted addition or generic inversion in
   the initial class.
6. **Implementation location:** keep arithmetic in HC, factor one sign lookup;
   native changes only for observation/dispatch integration where required.

These are leans, not undocumented rulings. The design proof and the proposed
order stand even if the Executive chooses different names, release grouping, or
a narrower inverse contract. No new implementation or regression run was made
for this planning record; the runnable evidence and current delivery status are
recorded in 09 and 10.
