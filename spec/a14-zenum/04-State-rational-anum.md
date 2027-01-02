# a14-zenum / 04 — State: Rational Anum

**Date:** 2027-01-01\
**Builds on:** [03](03-zenum-anum-as-lossy-projections.md),
[03b](03b-anum-magnitude-source.md),
[03c](03c-angles-require-signed-residuals.md),
[03d — State review](03d-State-review-of-anum.md),
[01a — Zenum](01a-State-review-of-zenum.md).\
**Source:**
[095127fb](https://github.com/TheSwanFactory/hclang/commit/095127fbc4ee07f576cf67fbc925f7bdeb45f285).

## 1. Conjecture and result

**An Anum of one complex plane can be represented by two exact rationals:
squared magnitude and rational phase.** There is no need to store a square root,
π, sine, cosine, or a conventional angle.

A conventional circular angle is not generally rational, even when its source
coordinates are. Instead of taking the circular angle as the stored value, give
every rational oriented ray a rational address on the unit diamond |x|+|y|=1.
The circle and the diamond have the same oriented rays; the diamond's edges can
be parameterized with rational arithmetic alone.

This is an exact construction, not a rational approximation to a circular angle.
Composition is rational, although it is not ordinary addition of the diamond
addresses.

## 2. The two fields

For a nonzero resolved pair z=(x,y) with rational coordinates, define:

- Q = x²+y² (the squared Euclidean magnitude).
- p = the rational phase on the diamond, with 0 ≤ p < 4.

The diamond's four vertices have phases 0, 1, 2, 3; the four diagonals have
phases ½, 3/2, 5/2, 7/2. Advancing one unit rotates the ray by one quarter-turn.
The interval is cyclic, so 4 ≡ 0.

Let L = |x|+|y|. One explicit forward map, with boundary overlaps giving the
same phase modulo 4, is:

    quadrant I    p = y/L
    quadrant II   p = 1 − x/L
    quadrant III  p = 2 − y/L
    quadrant IV   p = 3 + x/L

Conversely, write p = k+t with k the integral part in {0,1,2,3} and 0 ≤ t < 1.
Decode its diamond ray D(p) by rotating (1−t,t) through k counterclockwise
quarter-turns:

    D(0+t) = (1−t, t)
    D(1+t) = (−t, 1−t)
    D(2+t) = (−(1−t), −t)
    D(3+t) = (t, −(1−t))

Both maps use only exact rational arithmetic. No phase is defined at (0,0);
represent the zero Anum as [0, absent], not [0,0] (phase zero is the positive
home ray).

For example, the Zenum (3,4) gives Q=25, p=4/7. In hypothetical HC constructor
notation:

```hc
Anum [25, 4/7]
```

This is rank 2 in the Denum grain convention. It retains one squared magnitude
and one oriented ray address, with no stored Cartesian pair. The phase is a
single rational number, including its quadrant; no separate orientation flag is
necessary.

## 3. A rational algebra of turns

Let P(z) denote the forward diamond phase map and D its ray decoder. The exact
phase composition law is

    p ⊙ q = P(D(p) ⋆ D(q))

where (a,b) ⋆ (c,d) = (ac−bd, ad+bc), the existing complex product of the
resolved pair. Both ray components and each operation are rational. Normalizing
to the diamond removes positive scalar factors, so the definition is independent
of the choice of representatives of the rays.

The Anum product is therefore

    (Q,p) * (R,q) = (QR, p ⊙ q).

Indeed, P(z⋆w)=P(D(P(z))⋆D(P(w))) by bilinearity, and Q(z⋆w)=Q(z)Q(w) by the
identity for the complex norm. This is the rank-two product law earned in 03d
expressed with one rational phase instead of two signed ray components.

The identity is (1,0). For nonzero Anums:

- Conjugate: (Q, −p mod 4).
- Opposite: (Q, p+2 mod 4).
- Quarter-turn: (Q, p+1 mod 4).
- Inverse: (1/Q, −p mod 4).
- Multiplication by zero: (0, absent).

Conjugate and opposite must remain distinct, as established in 03d. Composition
of general phases is _not_ addition modulo 4: only the integral quarter-turns
compose that way. For (3,4), squaring gives (−7,24), Q=625, and p=1+7/31=38/31,
not 8/7. Both the magnitude and the phase of the product remain exact rationals.

In particular the nonzero independently constructed states with Q>0 form a
commutative multiplicative group, and the zero state can be adjoined as an
absorbing value. This is a stronger closure than integer Cartesian coordinates
possess under inversion. It does not assert closure under Cartesian addition for
all independently constructed states.

## 4. Which values are lossless?

For a nonzero rational diamond ray (u,v)=D(p), write the corresponding Cartesian
pair as (s u,s v), with s positive. Then

    s² = Q/(u²+v²).

The mapping of rational Cartesian pairs into (Q,p) is injective: there is
exactly one positive s for any such input. For an Anum in the image, s² is a
rational perfect square. Its numerator and denominator in lowest terms are
perfect squares, so exact integer square-root extraction recovers rational s. No
irrational arithmetic is needed to invert those values. For the (25,4/7)
example, D(p)=(3/7,4/7), s²=49, s=7, recovering (3,4).

Consequently distinguish two useful domains:

1. **Rational Cartesian Anum.** Q≥0 and rational phase, restricted to states for
   which the scale-square test succeeds (plus canonical zero). Exactly
   equivalent to a rational Cartesian pair, closed under addition, subtraction,
   multiplication and nonzero inversion. Cartesian addition must combine the
   coordinates or an equivalent rational calculation; it is not componentwise
   addition of Q and p.
2. **Rational polar Anum.** Any positive rational Q and any rational p modulo 4,
   plus canonical zero. This includes rays with irrational Euclidean scale,
   represented without storing that irrational number. It is closed under
   multiplication and nonzero inversion, but not necessarily Cartesian addition.
   Example: (1,½) denotes the unit ray (1/√2,1/√2); the stored state is rational
   and its square is exactly Anum (Q=1,p=1), the positive imaginary unit.
   However adding it to (1,0) yields squared magnitude 2+√2, not rational. This
   disproves additive closure for the unrestricted domain.

The distinction matters for constructor admission: if Anum claims to be a
lossless coordinate change on rational numbers, require the scale-square
criterion. If the aim is scaling and composing turns, permit the broader
rational polar domain and do not claim that all Cartesian sums remain in it.

This refines, rather than replaces, 03b's two parent scale kinds. A Denum's
Natural count can be stored alongside the same phase and multiplies according to
03d, but does not determine its resolved magnitude. The construction in this
record specifically uses squared Euclidean magnitude Q; do not substitute
unresolved Count or an indefinite quadratic form and then apply the recovery
formula.

## 5. Irrationality as observation, not representation

This makes a constructive distinction between an exact internal state and its
measured geometry.

- **Euclidean magnitude** is observed as √Q, not stored as an irrational scalar.
  A non-square rational Q=m/n can be measured using the positive root
  certificates for m and n and a certified quotient (see
  [refinable.hc](https://github.com/TheSwanFactory/hclang/blob/095127fbc4ee07f576cf67fbc925f7bdeb45f285/hc/refinable.hc)).
- **Circular angle** is observed from the decoded ray, not stored as a rational
  fraction of π. Existing
  [rotation.hc](https://github.com/TheSwanFactory/hclang/blob/095127fbc4ee07f576cf67fbc925f7bdeb45f285/hc/rotation.hc#L82-L157)
  provides certified angle intervals using repeated squaring; clear the positive
  rational ray denominators to create an integer ray for the existing observer.
  The bounds, precision requests and refusal conditions remain those of that
  observer. Diamond phase p measures position on the diamond; it is not the
  circular angle in quarter-turn units.
- **Cartesian coordinates** can be reconstructed exactly in the rational
  Cartesian domain, or read using certified magnitude intervals in the broader
  domain. Irrational values are not falsely presented as exact rational
  observations.

**We can store and compose exact rational data even when the usual Euclidean
magnitude and circular angle of that data are irrational.** This does not make
every possible angle an exact rational phase: it covers the rational oriented
rays. Nor does it answer the higher-rank plane-selection or split-geometry
problems in 03d.

## 6. Executable HC witness

Executed the following marked Markdown probe against the branch's HC runtime.
All seven claims pass, including a product sweep across all 256 ordered pairs of
rank-two binary-load Denums: the projected product from the existing Denum
native product agrees exactly with independent rational magnitude/diamond-phase
composition.

The helpers are deliberately small mathematical witnesses, not fully guarded
constructors. In the real class validate exact-rational inputs (not floating
approximations), scale kind, canonical normalized phase and the zero state;
decide whether to admit the broad polar domain or require the rational Cartesian
lift.

```hc
KD <- './hc/denum.hc';
.Denum KD.Denum;
.abs {.x _; (x .< 0) ? {0 - x} : {x}};
.n2 {.v _; ((v .0) * (v .0)) + ((v .1) * (v .1))};
.phase {.v _; .x (v .0); .y (v .1); .l ((abs x) + (abs y));
  (l = 0) ? {[]} : {
    (x .>= 0) ? {(y .>= 0) ? {y / l} : {3 + (x / l)}} : {
      (y .>= 0) ? {1 + ((0 - x) / l)} : {2 + ((0 - y) / l)}}
  }};
.ray {.p (_ %% 4); .t (p %% 1); .u (1 - t);
  (p .< 1) ? {[u, t]} : {(p .< 2) ? {[0 - t, u]} : {
    (p .< 3) ? {[0 - u, 0 - t]} : {[t, 0 - u]}}}};
.cmul (.v, .w)^{[((v .0) * (w .0)) - ((v .1) * (w .1)),
  ((v .0) * (w .1)) + ((v .1) * (w .0))]};
.project {.v _; [n2 v, phase v]};
.star (.a, .b)^{.s ((a .0) * (b .0));
  (s = 0) ? {[0, []]} : {[s, phase (cmul [ray (a .1), ray (b .1)])]}};
.opposite {.a _; ((a .0) = 0) ? {a} : {[a .0, ((a .1) + 2) %% 4]}};
.conjugate {.a _; ((a .0) = 0) ? {a} : {[a .0, (0 - (a .1)) %% 4]}};
.inverse {.a _; ((a .0) = 0) ? {$!!.zero-inverse} : {[1 / (a .0), (0 - (a .1)) %% 4]}};
.scale2 {.a _; .v (ray (a .1)); (a .0) / (n2 v)};
; [[1,0], [1,1], [0,1], [-1,1], [-1,0], [-1,-1], [0,-1], [1,-1], [0,0]] & phase
# [0, 1/2, 1, 3/2, 2, 5/2, 3, 7/2, []]
; [phase [3,4], ray (4/7), project [3,4], scale2 (project [3,4]), (ray (4/7)) & {_ * 7}]
# [4/7, [3/7, 4/7], [25, 4/7], 49, [3, 4]]
; .a (project [3,4]);
; [star [a,a], (2 * (a .1)) %% 4, project (cmul [[3,4],[3,4]]), opposite a, conjugate a, star [a, inverse a]]
# [[625, 38/31], 8/7, [625, 38/31], [25, 18/7], [25, 24/7], [1, 0]]
; .a (project [1/3, 2/3]);
; [a, scale2 a, star [a,a], project (cmul [[1/3,2/3],[1/3,2/3]]), star [a, [0, []]], inverse [0, []]]
# [[5/9, 2/3], 1, [25/81, 10/7], [25/81, 10/7], [0, []], $!!.zero-inverse]
; [scale2 [1, 1/2], scale2 [2, 1/2], star [[1, 1/2], [1, 1/2]]]
# [2, 4, [1, 1]]
; .d (Denum [.*% 2; 3,4,0,0]); .e (Denum [.*% 2; 2,1,0,0]);
; [project ((d * e).####), star [project (d.####), project (e.####)]]
# [[125, 11/13], [125, 11/13]]
.bitpairs [[0,0], [0,1], [1,0], [1,1]];
.ds ((bitpairs &|& bitpairs) & {Denum (((_ .0) + (_ .1)) | [.*% 2;])});
.ps (ds &|& ds);
; [ds.#, ps.#, (ps |& (.a,.b)^{((project ((a*b).####)) = (star [project (a.####), project (b.####)])).!}).#]
# [16, 256, 0]
```

## 7. Recommendation

Implement the smallest rank-two Anum with exactly two rational fields, Q and p
(except the absent-phase sentinel for zero). Use the rational diamond map above,
exact multiplication and inverse, and separate certified readings for magnitude
and true angle. For ordinary Cartesian arithmetic, distinguish the rationally
liftable domain rather than asserting closure for every polar state.

This is an opportunity to make irrational measurement an explicit observer of an
exact rational construction. Do not introduce new native trigonometric operators
or change existing Denum/Zenum semantics merely to support this representation.

No production implementation was made and the full regression suite was not run;
the executable witness establishes the proposed arithmetic and the finite Denum
cross-check.
