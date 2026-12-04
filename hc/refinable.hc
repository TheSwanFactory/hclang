#!/usr/bin/env hc
```
# Composable requested-precision quantities

A source is a retained finite expression. Leaves are exact Ratio,
square root of a Count, counted pi, or counted e. Nodes add, subtract,
multiply or divide. ReadTo requests finite rational enclosures, with
the error allocation determined by the operation, not by guessed
fixed precision.

Each leaf must enclose the same mathematical value at every precision;
that invariant is inherited from its construction. Sum and difference
divide the requested width between the operands. Products first read
coarse intervals of width at most one. If M and N bound their absolute
values, the output width is at most N*width(x)+M*width(y), so reading
each at min(1,tol/(1+M+N)) suffices. Intersect coarse and fine
observations so the bounds used in that estimate remain valid.
For reciprocal, a sign-separated interval with |y|>=d has reciprocal
width at most width(y)/d². Refine a coarse denominator to separate it
from zero, up to an explicit resource budget; refusal does not assert
the denominator is zero. These are enclosure operations, not a
decision procedure for equality of constructive real values.

The leaf constructions' mathematical premises and practical exact-count
resource limits still apply. Product reads each operand twice; division
can read its denominator up to eight times. Without shared observations
or memoization, leaf reads can grow exponentially in expression depth.
In particular pi retains its admitted
Euclidean metric contract.
```
R <- './hc/ratio.hc';
F <- './hc/refinement.hc';
K <- './hc/constructive.hc';
.Whole R.Whole;
.half (R.Ratio [1,0,2,0]);
.min {.a _; (R.Less a) ? {a .0} : {a .1}};
.max {.a _; (R.Less a) ? {a .1} : {a .0}};
.abs {.x _; (R.Less [x,Whole 0]) ? {R.Negate x} : {x}};
.Point {.x _; F.Interval [x,x]};
.Exact {.x _; [“exact”,x]};
.Root {.n _; [“root”,n]};
.Pi [“pi”];
.E [“e”];
.Add {.a _; [“add”,a .0,a .1]};
.Subtract {.a _; [“subtract”,a .0,a .1]};
.Multiply {.a _; [“multiply”,a .0,a .1]};
.Divide {.a _; [“divide”,a .0,a .1]};
.IntervalAdd {.a _; .x (a .0); .y (a .1);
  F.Interval [R.Add [x .0,y .0],R.Add [x .1,y .1]]};
.IntervalSubtract {.a _; .x (a .0); .y (a .1);
  F.Interval [R.Subtract [x .0,y .1],R.Subtract [x .1,y .0]]};
.IntervalMultiply {.a _; .x (a .0); .y (a .1);
  .p (R.Multiply [x .0,y .0]); .q (R.Multiply [x .0,y .1]);
  .r (R.Multiply [x .1,y .0]); .s (R.Multiply [x .1,y .1]);
  F.Interval [min [min [p,q],min [r,s]],max [max [p,q],max [r,s]]]};
.bound {.i _; max [abs (i .0),abs (i .1)]};
.separated {.i _; ((R.Less [Whole 0,i .0]) ? {1} : {(R.Less [i .1,Whole 0]) ? {1} : {0}}) = 1};
.distance {.i _; min [abs (i .0),abs (i .1)]};
.ReciprocalInterval {.i _; (separated i) ? {
  F.Interval [R.Reciprocal (i .1),R.Reciprocal (i .0)]
} : {$!!.unresolved-denominator}};
.leaf {.a _; .r (a .0); .tol (a .1);
  ((r .0) = “converged”) ? {
    (F.Within [r .1,tol]) ? {r .1} : {$!!.observation-width}
  } : {$!!.observation-not-converged}};
.product-read {.a _; .x (a .0); .y (a .1); .tol (a .2);
  .u (read [x,Whole 1]); .v (read [y,Whole 1]);
  .delta (min [Whole 1,R.Divide [tol,R.Add [Whole 1,R.Add [bound u,bound v]]]]);
  .p (F.Intersection [u,read [x,delta]]);
  .q (F.Intersection [v,read [y,delta]]);
  IntervalMultiply [p,q]};
.separate-from {.a _; .y (a .0); .tol (a .1); .n (a .2);
  .i (read [y,tol]);
  (separated i) ? {i} : {
    (n = 0) ? {$!!.unresolved-denominator} : {
      separate-from [y,R.Multiply [tol,half],((n - 1).##)]
    }
  }};
.quotient-read {.a _; .x (a .0); .y (a .1); .tol (a .2);
  .u (read [x,Whole 1]); .v (separate-from [y,Whole 1,6]);
  .d (distance v); .inv (ReciprocalInterval v);
  .delta (min [Whole 1,R.Divide [tol,R.Add [Whole 1,R.Add [bound u,bound inv]]]]);
  .p (F.Intersection [u,read [x,delta]]);
  .q (F.Intersection [v,read [y,R.Multiply [delta,R.Multiply [d,d]]]]);
  IntervalMultiply [p,ReciprocalInterval q]};
.read {.a _; .node (a .0); .tol (a .1); .kind (node .0);
  (kind = “exact”) ? {Point (node .1)} : {
    (kind = “root”) ? {leaf [F.SqrtTo [node .1,tol],tol]} : {
      (kind = “pi”) ? {leaf [K.PiTo tol,tol]} : {
        (kind = “e”) ? {leaf [K.ETo tol,tol]} : {
          (kind = “add”) ? {IntervalAdd [read [node .1,R.Multiply [tol,half]],read [node .2,R.Multiply [tol,half]]]} : {
            (kind = “subtract”) ? {IntervalSubtract [read [node .1,R.Multiply [tol,half]],read [node .2,R.Multiply [tol,half]]]} : {
              (kind = “multiply”) ? {product-read [node .1,node .2,tol]} : {
                (kind = “divide”) ? {quotient-read [node .1,node .2,tol]} : {$!!.unknown-quantity-source}
              }
            }
          }
        }
      }
    }
  }};
.ReadTo {.a _; .tol (a .1);
  (R.Less [Whole 0,tol]) ? {
    .i (read a);
    (F.Within [i,tol]) ? {[“converged”,i]} : {$!!.observation-width}
  } : {$!!.invalid-tolerance}};
```
## Composed enclosures and precision requests

```
; .i (IntervalMultiply [F.Interval [R.Negate (Whole 2),Whole 3],F.Interval [Whole 1,Whole 4]]);
; F.Bounds i
# [-8, 12]
; .i (ReciprocalInterval (F.Interval [R.Negate (Whole 4),R.Negate (Whole 2)]));
; F.Bounds i
# [-1/2, -1/4]
; .x (Add [Root 2,Exact (Whole 1)]); .a (ReadTo [x,half]); .b (ReadTo [x,R.Ratio [1,0,8,0]]);
; [a .0,b .0,F.Within [b .1,R.Ratio [1,0,8,0]],F.Nested [a .1,b .1],R.Less [Whole 2,(b .1) .0],R.Less [(b .1) .1,Whole 3]]
# [“converged”, “converged”, <>, <>, <>, <>]
; .x (Multiply [Root 2,Root 2]); .r (ReadTo [x,R.Ratio [1,0,4,0]]);
; [r .0,F.Within [r .1,R.Ratio [1,0,4,0]],F.Nested [r .1,Point (Whole 2)]]
# [“converged”, <>, <>]
; .x (Divide [Exact (Whole 1),Root 2]); .r (ReadTo [x,half]);
; [r .0,F.Within [r .1,half],R.Less [(r .1) .1,Whole 1],R.Less [Whole 0,(r .1) .0]]
# [“converged”, <>, <>, <>]
; .r (ReadTo [Multiply [Exact (R.Negate (Whole 2)),Root 2],half]);
; [r .0,R.Less [(r .1) .1,R.Negate (Whole 2)],F.Within [r .1,half]]
# [“converged”, <>, <>]
; ReadTo [Divide [Exact (Whole 1),Exact (Whole 0)],half]
# $!!.unresolved-denominator
; ReadTo [Root 2,Whole 0]
# $!!.invalid-tolerance
