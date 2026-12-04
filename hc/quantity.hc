#!/usr/bin/env hc
```
# Dimensional quantities as counted ratios

A quantity retains [magnitude, unit]; a unit retains [dimension, scale].
The dimension is an ordered vector of five exact integer Ratio states:
length, mass, duration, sterling currency, temperature difference.
Scale is a positive Ratio relative to the corresponding canonical
unit (metre, kilogram, second, pound sterling, kelvin difference).
Multiplication adds dimension exponents and multiplies scales;
division subtracts exponents and divides scales. Conversion retains
the dimension and canonical magnitude. Addition and subtraction
first require equal dimensions and convert to the left operand's unit.
No quantity silently adds incompatible dimensions.

Unit definitions supply conversion conventions, not mathematical
conclusions. The constructors below compose these conventions.
Absolute temperatures are affine points, not linear temperature
differences; this module does not convert Celsius/Fahrenheit points.
Currency is sterling only, not an exchange-rate oracle.
Use the provided unit constructors and Ratio values. Extract errors before
constructing pairs; an error stored in an array is otherwise ordinary data.
One is the canonical dimensionless unit. Value reads the magnitude in the
stored unit; convert to One to read an unscaled dimensionless number.
The input pair is a collecting aggregate. Extract each component at
a catch boundary before passing it to an operation. Distinguish caught
failures from accidental bare Counts, which are refused. A reserved
string marker is outside the supported Ratio, dimension, unit and
quantity input domains. This is not arbitrary malformed-state validation.
```
R <- './hc/ratio.hc';
.Whole R.Whole;
.Dimensions {_ & Whole};
.Dimensionless (Dimensions [0,0,0,0,0]);
.Length (Dimensions [1,0,0,0,0]);
.Mass (Dimensions [0,1,0,0,0]);
.Duration (Dimensions [0,0,1,0,0]);
.Currency (Dimensions [0,0,0,1,0]);
.TemperatureDifference (Dimensions [0,0,0,0,1]);
.SameDimension {.a _; .x (a .0); .y (a .1);
  ((x.# = 5) ? {(y.# = 5)}) ? {
    (((x |&| y) &| {.p _; (R.Equal p) ? {[]} : {[1]}}).#) = 0
  }};
.failed-at {.a _; .p (a .0); .i (a .1);
  (((p (.0 + i)) $!{“$failed”}) = “$failed”) ? {0} : {1}};
.with-pair {.a _; .p (a .0); .f (a .1);
  ((failed-at [p,0]) = 0) ? {p .0} : {
    ((failed-at [p,1]) = 0) ? {p .1} : {
      ((p .0) ~ (0.<>)) ? {$!!.quantity-domain} : {
        ((p .1) ~ (0.<>)) ? {$!!.quantity-domain} : {f p}
      }
    }
  }};
.unit-checked {.a _; .d (a .0); .s (a .1);
  ((d.# = 5) ? {R.Less [Whole 0,s]}) ? {[d,s]} : {$!!.unit-domain}};
.Unit {.a _; with-pair [a,unit-checked]};
.One (Unit [Dimensionless,Whole 1]);
.Metre (Unit [Length,Whole 1]);
.Centimetre (Unit [Length,R.Ratio [1,0,100,0]]);
.Kilometre (Unit [Length,Whole 1000]);
.Kilogram (Unit [Mass,Whole 1]);
.Gram (Unit [Mass,R.Ratio [1,0,1000,0]]);
.Second (Unit [Duration,Whole 1]);
.Minute (Unit [Duration,Whole 60]);
.Hour (Unit [Duration,Whole 3600]);
.Day (Unit [Duration,Whole 86400]);
.Pound (Unit [Currency,Whole 1]);
.Penny (Unit [Currency,R.Ratio [1,0,100,0]]);
.KelvinDifference (Unit [TemperatureDifference,Whole 1]);
.UnitProduct {.a _; .u (a .0); .v (a .1);
  Unit [((u .0) |&| (v .0)) & R.Add,R.Multiply [u .1,v .1]]};
.UnitQuotient {.a _; .u (a .0); .v (a .1);
  Unit [((u .0) |&| (v .0)) & R.Subtract,R.Divide [u .1,v .1]]};
.CubicMetre (UnitProduct [UnitProduct [Metre,Metre],Metre]);
.Litre (Unit [CubicMetre .0,R.Ratio [1,0,1000,0]]);
.Millilitre (Unit [Litre .0,R.Ratio [1,0,1000000,0]]);
.MetresPerSecond (UnitQuotient [Metre,Second]);
.KilometresPerHour (UnitQuotient [Kilometre,Hour]);
.quantity-checked {.a _; with-pair [[a .0,Unit (a .1)],{_}]};
.Quantity {.a _; with-pair [a,quantity-checked]};
.Magnitude {_ .0};
.Canonical {.q _; R.Multiply [q .0,(q .1) .1]};
.Compatible {.a _; SameDimension [((a .0) .1) .0,((a .1) .1) .0]};
.convert-valid-unit {.a _; .q (a .0); .u (a .1);
  (SameDimension [(q .1) .0,u .0]) ? {
    Quantity [R.Divide [Canonical q,u .1],u]
  } : {$!!.dimension-mismatch}};
.convert-checked {.a _; with-pair [[a .0,Unit (a .1)],convert-valid-unit]};
.Convert {.a _; with-pair [a,convert-checked]};
.add-checked {.a _; .q (a .0); .p (a .1);
  (Compatible a) ? {
    .r (Convert [p,q .1]); Quantity [R.Add [q .0,r .0],q .1]
  } : {$!!.dimension-mismatch}};
.Add {.a _; with-pair [a,add-checked]};
.subtract-checked {.a _; .q (a .0); .p (a .1);
  (Compatible a) ? {
    .r (Convert [p,q .1]); Quantity [R.Subtract [q .0,r .0],q .1]
  } : {$!!.dimension-mismatch}};
.Subtract {.a _; with-pair [a,subtract-checked]};
.multiply-checked {.a _; .q (a .0); .p (a .1);
  Quantity [R.Multiply [q .0,p .0],UnitProduct [q .1,p .1]]};
.Multiply {.a _; with-pair [a,multiply-checked]};
.divide-checked {.a _; .q (a .0); .p (a .1);
  (R.Equal [p .0,Whole 0]) ? {$!!.ratio-zero-denominator} : {
    Quantity [R.Divide [q .0,p .0],UnitQuotient [q .1,p .1]]
  }};
.Divide {.a _; with-pair [a,divide-checked]};
.equal-checked {.a _; (Compatible a) ? {R.Equal [Canonical (a .0),Canonical (a .1)]}};
.Equal {.a _; with-pair [a,equal-checked]};
.Value {.q _; R.Value (q .0)};
.Read {.q _; [Value q,((q .1) .0) & R.Value,R.Value ((q .1) .1)]};
```
## Exact conversion and unit composition

```
; .a (Quantity [Whole 2,Metre]); .b (Quantity [Whole 35,Centimetre]);
; [Value (Add [a,b]),Value (Add [b,a]),Equal [a,Quantity [Whole 200,Centimetre]]]
# [47/20, 235, <>]
; .a (Quantity [Whole 3,Litre]); .b (Quantity [Whole 250,Millilitre]);
; [Value (Add [a,b]),Value (Convert [a,CubicMetre]),Value (Convert [b,Litre])]
# [13/4, 3/1000, 1/4]
; .a (Quantity [Whole 150,Metre]); .b (Quantity [Whole 30,Second]); .v (Divide [a,b]);
; [Read v,Value (Convert [v,KilometresPerHour]),Equal [Multiply [v,b],a]]
# [[5, [1, 0, -1, 0, 0], 1], 18, <>]
; .a (Quantity [Whole 3,Metre]); .b (Quantity [Whole 2,Metre]); .c (Multiply [a,b]);
; [Read c,Read (Divide [c,b]),Equal [Divide [c,b],a]]
# [[6, [2, 0, 0, 0, 0], 1], [3, [1, 0, 0, 0, 0], 1], <>]
; .a (Quantity [Whole 5,Pound]); .b (Quantity [Whole 415,Penny]);
; [Value (Convert [Subtract [a,b],Penny]),Value (Subtract [b,a])]
# [85, -85]
; Add [Quantity [Whole 1,Metre],Quantity [Whole 2,Kilogram]]
# $!!.dimension-mismatch
; Convert [Quantity [Whole 1,Second],Metre]
# $!!.dimension-mismatch
; Unit [Length,Whole 0]
# $!!.unit-domain
; Divide [Quantity [Whole 1,Metre],Quantity [Whole 0,Second]]
# $!!.ratio-zero-denominator
; Divide [Quantity [Whole 1,Metre],Quantity [R.Ratio [3,3,2,0],Second]]
# $!!.ratio-zero-denominator
; .q (Divide [Quantity [Whole 6,Metre],Quantity [Whole 2,Centimetre]]);
; [Value q,Value (Convert [q,One])]
# [3, 300]
; Quantity [R.Divide [Whole 1,Whole 0],Metre]
# $!!.ratio-zero-denominator
; Quantity [Whole 1,[Length,Whole 0]]
# $!!.unit-domain
; Add [Quantity [R.Divide [Whole 1,Whole 0],Metre],Quantity [Whole 1,Metre]]
# $!!.ratio-zero-denominator
; Multiply [Quantity [Whole 1,Metre],Divide [Quantity [Whole 1,Metre],Quantity [Whole 0,Second]]]
# $!!.ratio-zero-denominator
; Convert [Quantity [Whole 1,Metre],[Length,Whole 0]]
# $!!.unit-domain
; Quantity [3,Metre]
# $!!.quantity-domain
; Unit [Length,2]
# $!!.quantity-domain
; Add [Quantity [Whole 1,Metre],3]
# $!!.quantity-domain
; Subtract [3,Quantity [Whole 1,Metre]]
# $!!.quantity-domain
