# Composable Denum library checks

The libraries are bundled HC resources. Their executable checks live here so the
normal Markdown test suite runs them without inventing recorded HC testdoc
summaries. All expectations must be verified by execution.

## ratio

```hc
R <- './hc/ratio.hc';
.Ratio R.Ratio;
.Whole R.Whole;
.Negate R.Negate;
.Add R.Add;
.Subtract R.Subtract;
.Multiply R.Multiply;
.Reciprocal R.Reciprocal;
.Divide R.Divide;
.Equal R.Equal;
.Less R.Less;
.Value R.Value;
; .a (Ratio [1, 0, 3, 0]);
; .b (Ratio [1, 0, 6, 0]);
; [Value (Add [a, b]), Value (Subtract [b, a]), Value (Multiply [a, b]), Value (Divide [a, b])]
# [1/2, -1/6, 1/18, 2]
; .a (Ratio [2, 0, 0, 4]);
; .b (Ratio [0, 3, 0, 9]);
; [Value a, Value b, Value (Reciprocal a), Value (Multiply [a, b])]
# [-1/2, 1/3, -2, -1/6]
; .a (Ratio [4, 2, 6, 2]);
; .b (Ratio [1, 0, 2, 0]);
; [Equal [a, b], Less [a, b], Less [Negate a, b], Equal [Subtract [a, b], Whole 0]]
# [<>, (), <>, <>]
; Ratio [1, 0, 2, 2]
# $!!.ratio-zero-denominator
; Reciprocal (Whole 0)
# $!!.ratio-zero-denominator
; Divide [Whole 2, Ratio [5, 5, 1, 0]]
# $!!.ratio-zero-denominator
; Ratio [1, 2, 3]
# $!!.invalid-ratio
```

## rotation

```hc
Denums <- './hc/denum.hc';
.Denum Denums.Denum;
G <- './hc/rotation.hc';
.Plane G.Plane;
.Signed G.Signed;
.Coordinates G.Coordinates;
.QuarterTurn G.QuarterTurn;
.Conjugate G.Conjugate;
.Cross G.Cross;
.Norm2 G.Norm2;
.Zero G.Zero;
.IsRight G.IsRight;
.ScaledRotation G.ScaledRotation;
.RotateScaled G.RotateScaled;
; .a (Plane [3, 4, 0, 0]);
; .b (QuarterTurn a);
; .c (QuarterTurn b);
; .d (QuarterTurn c);
; .closed (((a + b) + c) + d);
; [[a, b, c, d] & Coordinates, Coordinates (QuarterTurn d), Coordinates closed, [a, b, c, d] & {.v _; Signed (Norm2 v)}, [IsRight [a, b], IsRight [b, c], IsRight [c, d], IsRight [d, a]]]
# [[[3, 4], [-4, 3], [-3, -4], [4, -3]], [3, 4], [0, 0], [25, 25, 25, 25], [<>, <>, <>, <>]]
; .a (Plane [0, 7, 2, 0]);
; .b (QuarterTurn a);
; [Coordinates b, Coordinates (Conjugate a), Signed (Cross [a, b]), IsRight [a, b], IsRight [a, a], IsRight [a, Plane [0, 0, 0, 0]]]
# [[-7, -2], [-2, -7], 53, <>, (), ()]



; .u (Plane [3, 4, 0, 0]);
; .v (Plane [2, 1, 0, 0]);
; .r (ScaledRotation [u, 5]);
; .out (RotateScaled [v, r]);
; .s (Denum [0, [out .1, 0]]);
; [Coordinates (out .0), out .1, Zero ((Norm2 (out .0)) - ((Norm2 v) * (s * s)))]
# [[2, 11], 5, <>]
; ScaledRotation [Plane [1, 1, 0, 0], 2]
# $!!.not-unit-rotation
; ScaledRotation [Plane [0, 0, 0, 0], 0]
# $!!.not-unit-rotation
```

## refinement

```hc
F <- './hc/refinement.hc';
.Interval F.Interval;
.Width F.Width;
.Bounds F.Bounds;
.Nested F.Nested;
.Within F.Within;
.Refine F.Refine;
.Sqrt F.Sqrt;
.SqrtStep F.SqrtStep;
.SqrtEncloses F.SqrtEncloses;
; .a (Interval [Whole 0, Whole 2]);
; .b (Interval [Ratio [1, 0, 2, 0], Whole 1]);
; [Bounds b, Value (Width b), Nested [a, b], Nested [b, a], Within [b, Ratio [1, 0, 2, 0]]]
# [[1/2, 1], 1/2, <>, (), <>]
; .a (Interval [Whole 0, Whole 2]);
; .result (Refine [a, Ratio [1, 0, 4, 0], 3, {_ .1}, 0]);
; [result .0, Bounds (result .1), result .2]
# [“invalid-step”, [0, 2], 3]
; .a (Interval [Whole 0, Whole 2]);
; .result (Refine [a, Ratio [1, 0, 4, 0], 3, {Interval [Whole 1, Whole 3]}, 0]);
; [result .0, Bounds (result .1), result .2]
# [“invalid-step”, [0, 2], 3]
; Interval [Whole 2, Whole 1]
# $!!.invalid-interval
; Refine [Interval [Whole 0, Whole 1], Whole 0, 2, {_ .1}, 0]
# $!!.invalid-tolerance



; .tol (Ratio [1, 0, 4, 0]);
; .r (Sqrt [2, tol, 8]);
; .i (r .1);
; [r .0, Bounds i, r .2, SqrtEncloses [Whole 2, i], Within [i, tol]]
# [“converged”, [21/16, 3/2], 4, <>, <>]
; .tol (Ratio [1, 0, 100, 0]);
; .r (Sqrt [2, tol, 1]);
; [r .0, Bounds (r .1), r .2, SqrtEncloses [Whole 2, r .1]]
# [“exhausted”, [0, 3/2], 0, <>]
; .i (SqrtStep [Whole 4, Interval [Whole 0, Whole 4]]);
; [Bounds i, SqrtEncloses [Whole 4, i], Equal [Width i, Whole 0]]
# [[2, 2], <>, <>]
; Sqrt [Ratio [1, 0, 2, 0], Whole 1, 2]
# $!!.invalid-root-target
```
