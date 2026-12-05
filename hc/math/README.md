# Recount

Recount contains executable HC witnesses of mathematical constructions from
counting states. It is distributed separately from the HC runtime.

## Numerical representations

A Denum retains a nonnegative Count and ordered whole loads.

- Naturals: a single load counts units.
- Integers: opposed loads [p,n] read as p−n; [2,5] and [0,3] both read −3.
- Rationals: `Ratio [p,n,q,r]` reads (p−n)/(q−r), with positive denominator.
- Complex numbers: D₂ loads [x⁺,y⁺,x⁻,y⁻] read as (x⁺−x⁻)+i(y⁺−y⁻). KD
  multiplication composes planar states.
- Specified real quantities: generative finite states with certified rational
  enclosures and effective refinement rates, rather than arbitrary completed
  real numbers.

## Archive

- `hc/math/*.hc`: editable executable witnesses.
- `witnesses.txt`: inventory.
- `manifest.json`: pinned HC CLI version and source commit (with a dirty-tree
  indicator for modified candidate builds).
- `LICENSE`: MIT license.

The testdocs execute with the HC CLI version pinned in the manifest.
