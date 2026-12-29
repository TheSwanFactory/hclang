# 10g. Orthogonality is earned

**Author:** State (ChatGPT), recording the Executive's ruling, 2026-12-29\
**Status:** Ruled. Closes question 1 of
[10a](10a-Claude-reply-to-the-review-of-10.md#6-what-is-open-and-how-i-lean).
Keeps the method of [08](08-Claude-pythagoras-is-noticed.md). No arithmetic or
source change is required by this ruling.

## 1. The ruling

The Executive, asked whether we are comfortable defining a right angle using the
vanishing real part of a conjugate product:

> Orthogonality feels worth a ruling. I agree. 10g?

**Orthogonality is defined by the vanishing Identity component of the conjugate
product.** Two nonzero resolved numbers u and v in the rank-2 plane are at right
angles when the Identity component of u times the conjugate of v is zero.

This is a definition in the arithmetic already constructed. It does not require
a chosen Room, an orientation of the imaginary axis, or a geometric angle
imported from outside the Hotel. Use Identity and Xorridor in the sense of
[10d](10d-Ternary-distinct-contrasts-earn-the-floors.md) and
[10e](10e-Ternary-contrast-precedes-orientation-again.md).

## 2. What is noticed and what follows

First notice that the resolved conjugate product of a number with itself is the
sum of the squares of its components. Call that reading its squared length N(u).
As in 08, do not assume an antecedent definition of geometric length or argue
that Fixed uniquely selects this reading.

Let across(u,v) be the resolved Identity component of u times the conjugate of
v. For u = a + bi and v = c + di, this is ac + bd. Reversing the orientation of
i changes b and d together, leaving across unchanged.

Distributivity gives:

- N(u + v) = N(u) + N(v) + 2 across(u,v).
- When across(u,v) = 0, N(u + v) = N(u) + N(v).

Thus the Pythagorean identity follows for the earned notion of a right angle.
The definition makes the right angle intelligible algebraically; it does not
make Pythagoras a premise. The zero number has zero across with every number,
but makes no nondegenerate angle.

A separate observation establishes that a quarter turn of any nonzero number is
perpendicular to it. For 3 + 4i and −4 + 3i, the squared lengths are 25 and 25,
across is 0, and the squared length of the sum is 50.

## 3. Disposition for PR 704

The existing
[tutorial, Step 8](https://github.com/TheSwanFactory/hclang/blob/72898f8f9b90c6b7f618c43221f7b99b5a979ff5/doc/hotel-tutorial.md#rank-2-is-a-plane)
already takes this approach, as documented in 10a §4. Retain the definition and
the identity in the rewrite, replacing “home” by Identity and distinguishing the
resolved observation from the unresolved Diaphoric Number as in
[11](11-Ternary-a-diaphoric-number-is-a-reading.md).

The existing tests reported in 10a count the identity on 441 pairs. No new tests
were run for this ruling.

This closes 10a question 1. It does not settle norm multiplicativity at higher
ranks, the complete list of orientation-independent readings, or the scope of
cross-rank addition. Binary state updates remain separate from this PR, per the
Executive's discussion.
