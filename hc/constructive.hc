#!/usr/bin/env hc
```
# Counted constructive observations of e and pi

Prior art: Figure 017.07 Theorem A (equality stop) and 017.06d
Theorem A (opposition stop). Use the same rank-two factor [N,1,0,0] for
both; retain the raw perturbed product, unperturbed reference tally,
and factor counter. Absolute Denum Count is not the factor counter.
Each stage is a finite Denum construction. Neither e nor pi is input.
The observation driver in refinement.hc supplies a computed
precision-dependent stage ceiling, not a user-selected iteration cap.
The mathematical termination statements assume adequate exact-count
resources; practical costs may grow quickly.

For equality at j=N: E_N=Size(W_N)/N^N, and
E_N<=e<=2N*E_N/(2N-1). The interval width is <=3/(2N-1).
For first opposition at j=K: (K-1)/(N+1/(2N))<=pi<=K/N.
For N>=2 the width is <=1/N+5/(2N^2), with K<=5N.
The latter identification admits the ideal planar arc/metric contract
of Figures 12–13. The rate proofs are in the cited entries, not
inferred from the test examples. With N=2^(k+1), both widths are
at most 4/N=2/2^k. Intersect successive valid brackets.
```
D <- './hc/denum.hc';
R <- './hc/ratio.hc';
F <- './hc/refinement.hc';
.Denum D.Denum;
.Whole R.Whole;
.Ratio R.Ratio;
.Add R.Add;
.Subtract R.Subtract;
.Multiply R.Multiply;
.Divide R.Divide;
.Value R.Value;
.Equal R.Equal;
.Less R.Less;
.is-count {_ ~ (0.<>)};
.tally {Denum [0, 1, [_, 0]]};
.Crossed {.w _; ((w .2) .> (w .0)) ? {(w .3) .>= (w .1)}};
.product-from {.a _; .n (a .0); .mode (a .1); .j (a .2); .w (a .3); .base (a .4); .factor (a .5); .previous (a .6);
  .done ((mode = 0) ? {(j = n) ? {1} : {0}} : {(Crossed w) ? {1} : {0}});
  (done = 1) ? {[n, j, w, base, previous]} : {
    (j .>= (5 * n)) ? {$!!.opposition-not-reached} : {
      product-from [n, mode, j + 1, w * factor, base * (tally n), factor, w]
    }
  }};
.Product {.a _; .n (a .0); .mode (a .1);
  (is-count n) ? {
    (n .>= 2) ? {
      (((mode = 0) ? {1} : {(mode = 1) ? {1} : {0}}) = 1) ? {
        .unit (Denum [0, 2, [1, 0, 0, 0]]);
        product-from [n, mode, 0, unit, tally 1, Denum [0, 2, [n, 1, 0, 0]], unit]
      } : {$!!.invalid-stop}
    } : {$!!.invalid-resolution}
  } : {$!!.invalid-resolution}};
.EInterval {.a _; .s (a .1); .n (Whole (s .0)); .w (s .2); .base (s .3);
  .e (Ratio [D.load_sum (w & {_}), 0, D.load_sum (base & {_}), 0]); .twon (Add [n, n]);
  F.Interval [e, Multiply [e, Divide [twon, Subtract [twon, Whole 1]]]]};
.PiInterval {.a _; .s (a .1); .n (Whole (s .0)); .k (Whole (s .1));
  .den (Add [n, Divide [Whole 1, Add [n, n]]]);
  F.Interval [Divide [Subtract [k, Whole 1], den], Divide [k, n]]};
.advance {.a _; .mode (a .0); .s (a .1); .n (s .0);
  Product [n + n, mode]};
.ETo {.tol _; F.Observe [0, Product [2, 0], EInterval, advance, Whole 2, tol]};
.PiTo {.tol _; F.Observe [1, Product [2, 1], PiInterval, advance, Whole 2, tol]};
```
## Finite stop and observation witnesses

Check the actual first crossing (not just a literal K), and that the
equality-stop product has the expected Count-independent magnitude.
Then request varied precisions with the common rate-derived driver.
```
; .s (Product [2, 0]); .i (EInterval [0, s]);
; [s .0, s .1, (s .2) & {_}, (s .3).##, F.Bounds i]
# [2, 2, [4, 4, 1, 0], 4, [9/4, 3]]
; .s (Product [4, 1]); .i (PiInterval [1, s]);
; [s .1, Crossed (s .2), Crossed (s .4), F.Bounds i]
# [13, <>, (), [32/11, 13/4]]
; .tol (Ratio [1, 0, 4, 0]); .a (ETo tol);
; [a .0, F.Within [a .1, tol], Less [Ratio [5, 0, 2, 0], (a .1) .0], Less [(a .1) .1, Whole 3], F.Nested [(ETo (Whole 1)) .1, a .1]]
# [“converged”, <>, <>, <>, <>]
; .tol (Ratio [1, 0, 10, 0]); .a (ETo tol);
; [a .0, F.Within [a .1, tol], Less [Ratio [13, 0, 5, 0], (a .1) .0], F.Nested [(ETo (Ratio [1, 0, 4, 0])) .1, a .1]]
# [“converged”, <>, <>, <>]
; .tol (Ratio [1, 0, 2, 0]); .a (PiTo tol);
; [a .0, F.Within [a .1, tol], F.Nested [(PiTo (Whole 1)) .1, a .1], Crossed ((a .4) .2)]
# [“converged”, <>, <>, <>]
; .tol (Ratio [1, 0, 4, 0]); .a (PiTo tol);
; [a .0, F.Within [a .1, tol], Less [Whole 3, (a .1) .0], Less [(a .1) .1, Ratio [7, 0, 2, 0]], F.Nested [(PiTo (Ratio [1, 0, 2, 0])) .1, a .1]]
# [“converged”, <>, <>, <>, <>]
; Product [1, 0]
# $!!.invalid-resolution
; ETo (Whole 0)
# $!!.invalid-tolerance
