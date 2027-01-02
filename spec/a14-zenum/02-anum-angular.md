# a14-zenum / 02 — Proposed Anum for angular coordinates

## Motivation

A Zenum carries signed integer loads on cyclic addresses. That is enough for the
Euclidean and Minkowski forms that arise from the box rule: the loads are the
coordinates, and the form is the integer quadratic form on them.

Some geometries want an angular reading as well: an orientation, a phase, a
directed angle, or a rotation that is not reduced to a pair of Cartesian loads.
An Anum is the proposal for that.

## Definition

An Anum is a ranked, cyclically addressed array whose loads are angles, written

```
Anum [.*% r; a, b, c]
```

- Rank and cyclic addressing are the same as for a Zenum (period `2 ** r`).
- Each load is an angle. The concrete representation is left open: a rational
  multiple of π, a pair of integers standing for a directed turn, or a modular
  integer in a fixed unit. The essential point is that the load is angular, not
  linear.
- Addition of loads is modular (angles wrap). Negation reverses the angle.
  Multiplication is not the linear product; it is composition of turns, or
  scaling of an angle by an integer.

An Anum does not replace the Zenum. It is the angular companion: where a Zenum
stores the Cartesian (or Minkowski) coordinates earned by the box, an Anum
stores the angular reading of the same construction.

## Relation to the box and the ladders

The box rule produces linear coordinates. The same construction can be read
angularly:

- At rank 1 the single step is a half-turn or a full turn, depending on whether
  it squares to −1 or +1.
- At rank 2 the plane can be read as an angle (the argument of the complex
  number) rather than as a pair of Cartesian loads.
- At rank 3 the three steps can be read as Euler angles, or as a directed turn
  in the spatial plane, rather than only as the three spatial coordinates of a
  3+1 vector.

An Anum makes that reading first-class. It does not change the linear form
carried by the Zenum; it records the angular consequence of the same earned
diagrams.

## Operations (sketch)

- **Addition**: modular sum of angles at each address.
- **Negation**: reverse each angle.
- **Composition**: the angular analogue of the product walk — successive turns
  compose, rather than loads multiplying linearly.
- **Uprank / Apply / conjugate**: the structural acts remain, now operating on
  angular loads.

## Open questions

- Concrete representation of an angle inside HC (rational multiple of π, integer
  pair, modular count).
- Whether an Anum is derived from a Zenum (argument of each complex pair, or
  direction of each spatial step) or constructed independently.
- How the angular reading interacts with the choice of ladder (CD / SCD / C /
  SC): the same linear loads can have different angular meanings depending on
  which steps square to +1.
- Whether the observers that currently read residuals and sizes should also
  answer an angular form.

This is a design proposal, not an implementation.
