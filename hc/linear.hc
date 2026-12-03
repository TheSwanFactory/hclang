#!/usr/bin/env hc
```
# Finite linear geometry over Ratio states

A vector is an ordered array of valid Ratio states. A matrix is an array of
equal-length vector rows. Shapes are checked at entry: dimension 1..4.
The vector and matrix operations preserve component Ratio states. Neither
component readout nor a host matrix solver participates in arithmetic.
Determinant and inverse are scoped to square matrices of order 2 or 3.
The coordinate geometry admits the Euclidean dot product.
```
R <- './hc/ratio.hc';
F <- './hc/refinement.hc';
.Ratio R.Ratio;
.Whole R.Whole;
.Add R.Add;
.Subtract R.Subtract;
.Multiply R.Multiply;
.Divide R.Divide;
.Negate R.Negate;
.Equal R.Equal;
.Less R.Less;
.Value R.Value;
.is-array {_ ~ ([].<>)};
.VectorOK {.v _; (is-array v) ? {((v.# .> 0) ? {(v.# .<= 4)})} : {()}};
.PairOK {.a _; .x (a .0); .y (a .1);
  ((VectorOK x) ? {VectorOK y}) ? {x.# = y.#}};
.Vector {_ & Whole};
.Read {_ & Value};
.ZipAdd {.a _; .x (a .0); .y (a .1);
  (PairOK a) ? {(x |&| y) & Add} : {$!!.vector-shape}};
.ZipSubtract {.a _; .x (a .0); .y (a .1);
  (PairOK a) ? {(x |&| y) & Subtract} : {$!!.vector-shape}};
.Scale {.a _; .s (a .0); .v (a .1);
  (VectorOK v) ? {v & {.x _; Multiply [s, x]}} : {$!!.vector-shape}};
.dot-from {.a _; .x (a .0); .y (a .1); .i (a .2); .acc (a .3);
  (i = x.#) ? {acc} : {
    dot-from [x, y, i + 1, Add [acc, Multiply [x (.0 + i), y (.0 + i)]]]
  }};
.Dot {.a _; (PairOK a) ? {dot-from [a .0, a .1, 0, Whole 0]} : {$!!.vector-shape}};
.Norm2 {.v _; Dot [v, v]};
.Cross {.a _; .x (a .0); .y (a .1);
  ((PairOK a) ? {(x.# = 3)}) ? {
    [Subtract [Multiply [x .1, y .2], Multiply [x .2, y .1]],
     Subtract [Multiply [x .2, y .0], Multiply [x .0, y .2]],
     Subtract [Multiply [x .0, y .1], Multiply [x .1, y .0]]]
  } : {$!!.cross-shape}};
.NormBounds {.a _; .v (a .0); .tol (a .1); .n (a .2);
  .target (Norm2 v);
  (Equal [target, Whole 0]) ? {[“converged”, F.Interval [Whole 0, Whole 0], n]} : {
    F.Refine [F.Interval [Whole 0, Add [target, Whole 1]], tol, n, F.SqrtStep, target]
  }};
```
## E39 and M12: vector arithmetic, metric and affine geometry
```
.LinePoint {.a _; ZipAdd [a .0, Scale [a .2, a .1]]};
.PlanePoint {.a _; ZipAdd [a .0, ZipAdd [Scale [a .3, a .1], Scale [a .4, a .2]]]};
.PlaneContains {.a _; .normal (Cross [a .1, a .2]);
  (Equal [Norm2 normal, Whole 0]) ? {$!!.degenerate-plane} : {
    Equal [Dot [normal, ZipSubtract [a .3, a .0]], Whole 0]
  }};
; .x (Vector [2, 1, 0]); .y (Vector [1, 0, 1]); .n (Cross [x, y]);
; [Read n, Value (Dot [x, n]), Value (Dot [y, n]), Read (ZipAdd [x, y]), Read (Scale [Ratio [1, 0, 2, 0], x])]
# [[1, -2, -1], 0, 0, [3, 1, 1], [1, 1/2, 0]]
; .o (Vector [1, 2, 3]); .u (Vector [1, 0, 0]); .v (Vector [0, 1, 0]);
; .p (PlanePoint [o, u, v, Whole 4, Negate (Whole 2)]);
; [Read p, PlaneContains [o, u, v, p], PlaneContains [o, u, v, Vector [5, 0, 4]], Read (LinePoint [o, u, Whole 2])]
# [[5, 0, 3], <>, (), [3, 2, 3]]
; .v (Vector [1, 1, 1]); .r (NormBounds [v, Ratio [1, 0, 4, 0], 8]);
; [r .0, F.SqrtEncloses [Norm2 v, r .1], F.Within [r .1, Ratio [1, 0, 4, 0]]]
# [“converged”, <>, <>]
; Dot [Vector [1, 2], Vector [3]]
# $!!.vector-shape
; PlaneContains [Vector [0, 0, 0], Vector [1, 0, 0], Vector [2, 0, 0], Vector [0, 1, 0]]
# $!!.degenerate-plane

```
## M7: matrix transformations, composition, determinant and inverse
```
.MatrixOK {.m _; (VectorOK m) ? {
  (VectorOK (m .0)) ? {
    .width ((m .0).#);
    (((m &| {.row _; ((VectorOK row) ? {(row.# = width)}) ? {[1]} : {[]}}).#) = m.#)
  }
}};
.Matrix {_ & Vector};
.ReadMatrix {_ & Read};
.Apply {.a _; .m (a .0); .v (a .1);
  ((MatrixOK m) ? {VectorOK v}) ? {
    (((m .0).#) = v.#) ? {m & {.row _; Dot [row, v]}} : {$!!.matrix-shape}
  } : {$!!.matrix-shape}};
.columns-from {.a _; .m (a .0); .i (a .1);
  (i = ((m .0).#)) ? {[]} : {
    [m & {.row _; row (.0 + i)}] + (columns-from [m, i + 1])
  }};
.Transpose {.m _; (MatrixOK m) ? {columns-from [m, 0]} : {$!!.matrix-shape}};
.Compose {.a _; .x (a .0); .y (a .1);
  ((MatrixOK x) ? {MatrixOK y}) ? {
    (((x .0).#) = y.#) ? {
      .cols (Transpose y); x & {.row _; cols & {.col _; Dot [row, col]}}
    } : {$!!.matrix-shape}
  } : {$!!.matrix-shape}};
.det2 {.m _; .a (m .0); .b (m .1);
  Subtract [Multiply [a .0, b .1], Multiply [a .1, b .0]]};
.det3 {.m _; Dot [m .0, Cross [m .1, m .2]]};
.Determinant {.m _; (MatrixOK m) ? {
  (m.# = ((m .0).#)) ? {
    (m.# = 2) ? {det2 m} : {(m.# = 3) ? {det3 m} : {$!!.determinant-order}}
  } : {$!!.matrix-shape}
} : {$!!.matrix-shape}};
.adj2 {.m _; .a (m .0); .b (m .1);
  [[b .1, Negate (a .1)], [Negate (b .0), a .0]]};
.adj3 {.m _; Transpose [Cross [m .1, m .2], Cross [m .2, m .0], Cross [m .0, m .1]]};
.Inverse {.m _; .d (Determinant m);
  (Equal [d, Whole 0]) ? {$!!.singular-matrix} : {
    .adj ((m.# = 2) ? {adj2 m} : {adj3 m});
    .factor (R.Reciprocal d);
    adj & {.row _; Scale [factor, row]}
  }};
; .m (Matrix [[2, 1], [1, 3]]); .v (Vector [4, 3]); .inv (Inverse m);
; [Value (Determinant m), Read (Apply [m, v]), ReadMatrix inv, Read (Apply [inv, Apply [m, v]]), ReadMatrix (Compose [inv, m])]
# [5, [11, 13], [[3/5, -1/5], [-1/5, 2/5]], [4, 3], [[1, 0], [0, 1]]]
; .m (Matrix [[1, 2, 0], [0, 1, 1], [2, 0, 1]]); .v (Vector [2, 1, 3]); .inv (Inverse m);
; [Value (Determinant m), Read (Apply [m, v]), Read (Apply [inv, Apply [m, v]]), ReadMatrix (Compose [m, inv])]
# [5, [4, 4, 7], [2, 1, 3], [[1, 0, 0], [0, 1, 0], [0, 0, 1]]]
; ReadMatrix (Compose [Matrix [[1, 2, 3], [4, 5, 6]], Matrix [[1, 0], [0, 1], [1, 1]]])
# [[4, 5], [10, 11]]
; Inverse (Matrix [[1, 2], [2, 4]])
# $!!.singular-matrix
; Apply [Matrix [[1, 2], [3]], Vector [1, 2]]
# $!!.matrix-shape

```
## M16: rational conic parameterizations

A rational parameter t constructs a point on the ellipse or hyperbola
from its axis scales. For the hyperbola refuse t=±1. These operations
construct points and verify the defining equation; they do not claim
to cover the projective point omitted by the rational parametrization.
```
.ConicPoint {.a _; .axis1 (a .0); .axis2 (a .1); .t (a .2); .hyper (a .3);
  .tt (Multiply [t, t]); .plus (Add [Whole 1, tt]); .minus (Subtract [Whole 1, tt]);
  .den ((hyper = 1) ? {minus} : {plus}); .num ((hyper = 1) ? {plus} : {minus});
  (Equal [den, Whole 0]) ? {$!!.conic-pole} : {
    [Divide [Multiply [axis1, num], den], Divide [Multiply [axis2, Multiply [Whole 2, t]], den]]
  }};
.ConicValue {.a _; .x (Divide [(a .2) .0, a .0]); .y (Divide [(a .2) .1, a .1]);
  .xx (Multiply [x, x]); .yy (Multiply [y, y]);
  (a .3 = 1) ? {Subtract [xx, yy]} : {Add [xx, yy]}};
; .a (Whole 5); .b (Whole 3); .t (Ratio [1, 0, 2, 0]); .p (ConicPoint [a, b, t, 0]);
; [Read p, Value (ConicValue [a, b, p, 0])]
# [[3, 12/5], 1]
; .a (Whole 3); .b (Whole 4); .t (Ratio [1, 0, 2, 0]); .p (ConicPoint [a, b, t, 1]);
; [Read p, Value (ConicValue [a, b, p, 1])]
# [[5, 16/3], 1]
; ConicPoint [Whole 3, Whole 4, Whole 1, 1]
# $!!.conic-pole
