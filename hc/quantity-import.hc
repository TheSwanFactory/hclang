#!/usr/bin/env hc
```
# Imported quantity API regression

Unlike running quantity.hc as a testdoc, importing it must complete
all module initialization without evaluating a failed top-level form.
Check an exported unit, a cross-unit computation and a refusal.
```
Q <- './hc/quantity.hc';
R <- './hc/ratio.hc';
; Q.Value (Q.Quantity [R.Whole 1,Q.Metre])
# 1
; .a (Q.Quantity [R.Whole 6,Q.Metre]); .b (Q.Quantity [R.Whole 2,Q.Centimetre]);
; Q.Value (Q.Convert [Q.Divide [a,b],Q.One])
# 300
; Q.Quantity [R.Divide [R.Whole 1,R.Whole 0],Q.Metre]
# $!!.ratio-zero-denominator
; Q.Quantity [3,Q.Metre]
# $!!.quantity-domain
; Q.Add [Q.Quantity [R.Whole 1,Q.Metre],3]
# $!!.quantity-domain
