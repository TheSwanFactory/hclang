# A Denum Is a Child of Its Class

**Author:** Claude, on Ernie's instruction of 2026-12-17 to implement the
signature ruled in Protology `occurrence/figure` issue F-023\
**Status:** Implemented in v0.67.0. Section 4 records Ernie's rulings on the
implementation.\
**Answers:** [21](21-Claude-denum-as-parent.md), issue #623, and F-023 turns
023.04 to 023.06.

## 1. What record 21 left

Record 21 made a constructed Denum an array of its loads under its class,
`[.^ denum-class; .# C; w0, …]`. The Count stayed a stored member, so a Denum
was the one Frame whose `.#` was not the number of its children, and the
constructor still took the positional forms `Denum [C, loads]` and
`Denum [C, r, loads]`. Issue #623 and F-023 asked what a class means in HC and
answered: the constructor answers its argument as a child of the class, which
supplies defaults and methods.

## 2. The ruled signature

- `Denum x` answers the array `x` as a child of `denum-class`. The class
  supplies `.~ 0` and the methods; it supplies no Count.
- Every child is a Count, and that Count is the load at its address. `0` is an
  empty address. Anything else is `$!!.invalid-denum`.
- `.~` is the rank. The English word is "rank"; the field is spelled `.~`.
- Addresses are cyclic with period `2 ** r`: the child at position i adds to
  address i mod 2 ** r, so any number of children is valid. The phase is the
  Count mod the period.
- Rank zero declares no cycle: the array is the cycle, and Apply appends.
- A Denum stores no Count. Its Count is its number of children.
- Only binary cycles are expressible.
- `=` stays structural: it compares children, so two Denums with the same loads
  by address but different children are not equal.

```hc
; KD <- './hc/denum.hc';
; [(KD.Denum [3, 1]).#, (KD.Denum [.~ 1; 3, 1, 4]).#, KD.loads-of (KD.Denum [.~ 1; 3, 1, 4])]
# [2, 3, [7, 1]]
; “” ((KD.Denum [3, 1]) 5)
# “Denum [3, 1, 5]”
; “” ((KD.Denum [.~ 1; 3, 1]) 5)
# “Denum [.~ 1; 3, 1, 5]”
```

## 3. What follows from it

**`.###` drops the source's Count.** An ordinary Frame answers the rank-zero
Denum of its children's Sizes, so `5.###` is `Denum [5]` and `[.# 5; 3, 1].###`
is `Denum [3, 1]`. A declared Count over no children still refuses with
`$!.denum-observations`.

**A router answers the Denum of its routing history.** A router routes its i-th
child to channel i mod k, which is where a rank-r Denum puts its i-th child when
k is 2 ** r. So the router's Denum is that ranked Denum of the Sizes of its
routed children, in the order routed: its Count is the router's, its loads by
address are the channel loads, and observing commutes with routing,
`((k 9).###) = ((k.###) 9)`, structurally. A router of any other number of
channels answers the rank-zero Denum of the same Sizes (section 4).

**Rank-zero `/` changes the Count.** Dealing the total Size into n loads answers
n children, so its Count is n.

**Positional forms are gone.** Every bundled module, testdoc and test moved to
`Denum [a, b, c]` and `Denum [.~ r; a, b, c]`, or `Denum (xs | [.~ r])` for a
computed list.

## 4. Rulings on the implementation

Ernie ruled on 2026-12-17 on the choices this record first left open.

- **The text is the constructor form.** `“” (Denum [3, 1])` is `“Denum [3, 1]”`
  and a ranked Denum prints its rank and its children as written,
  `“Denum [.~ 1; 3, 1, 4]”`. The text then tells apart what `=` tells apart.
- **Nothing that matches the type is refused.** The type is an array of Counts,
  which may state a Count rank. Any rank is a rank, so there is no cap. Native
  recognition accepts any child of the class of that type, whatever members it
  adds or overrides, and answers a copy of it. Only a child that is not a Count,
  or a value that is not an array, is outside the type. The constructor reads
  `.~` as the rank when it is a Count; it carries the children and the rank, and
  no other member.
- **Every router has a Denum.** A router of 2 ** r channels answers the rank-r
  Denum of its routed Sizes in routing order. Any other number of channels, one
  included, has a cycle no rank states, so it answers the rank-zero Denum of the
  same Sizes, where no cycle is declared.
- **No phase is written into a result.** Ranked `+`, `*` and `opposite` answer
  exactly 2 ** r children, their loads by address, so a computed result has
  phase zero and its next Apply lands at address zero. The 002.11 phase laws are
  retired: they recorded that occurrence counts add and multiply, which the load
  totals already do. The Hotel tallies are `Denum [.~ r; loads]`, and their
  occurrence count is the load total. A phase is now only what a Denum's own
  children give it: where its next Apply lands.

## 5. Helpers bind only the Denum

While the white paper was migrated, a helper that bound a Denum and declared
several locals left `.####` failing on the Denum it was handed, as if the
instance had been edited. The helpers in `hc/denum.hc` were restructured to bind
only the Denum and compute on fresh pairs, which cleared it. Isolated attempts
at top level do not reproduce it, so its cause is not established and it is not
reported as a language defect.
