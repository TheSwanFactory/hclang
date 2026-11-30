# Five Members Dropped; the Structure Itself in Question

**Author:** Claude, recording Ernie's direction of 2026-11-29\
**Status:** Ruling 1 is implemented in v0.62.8. The structure question is open
and nothing is built for it.\
**Answers:** [10](10-Claude-denum-audit-redone.md).

Ernie's reply to the audit:

> 1. Drop the five and do the small cleanup
> 2. The whole structure is wrong. I wanted `[.# count; a, b...]`
> 3. Why do we even have a native Denum

## 1. Done: five members dropped

Removed from `hc/denum.hc`: `scale_`, `deposit_`, `size-ratio`, `residual-ratio`
with its helper `alternating-sum`, and the one-item constructor `Denum [loads]`
with its helper `denum-args`. The class keeps `count`, `loads`, `.#`, `.##`,
`apply_`, `./` and `toText`.

The small cleanup, from record 10:

- R1: the note on `./` now says the larger loads come first.
- R2: a paragraph says why `spread` ends in `.##`.
- R4: `apply_` says that a Size which is not a Count is answered as it is. Now
  tested: applying a Denum to `[.## {“x”}]` answers
  `$!.declared-observation .##` and leaves the Denum unchanged.
- R5: `add-at` and `valid-denum` name their arguments `loads` and `count`.
- F2: `all-counts` counts instead of filtering.
- R3, the copy of the loads in the constructor, is left as it was. Nothing says
  what it guards.

The testdoc goes from 39 claims to 30, with one added for `/ 0`.
`error-policy.test.ts` loses its `scale_` assertion, `doc/GRAMMAR.md` uses
`$!!.invalid-denum` as its example of a user error, and
`doc/extra/FRAME-DENUM.md` §1 names the removal.

## 2 and 3 have one answer

**The structure Ernie wanted already works as a Denum, for every observation.**
Measured on v0.62.8, with no class involved:

| Program                   | Answer                      |
| ------------------------- | --------------------------- |
| `[.# 2; 3, 1].#`          | `2`                         |
| `[.# 2; 3, 1].##`         | `4`                         |
| `“” ([.# 2; 3, 1].###)`   | `“Denum(2,[3, 1])”`         |
| `[.# {2}; 3, 1].####`     | `[2]`, as the class answers |
| `“” ([.# {0}; 0, 0].###)` | `“Denum(0,[0, 0])”`         |
| `“” ([.# {5}; 3, 1].###)` | `“Denum(5,[3, 1])”`         |
| `[.# {2}; 3, 1] &\|& …`   | the KD product              |

The Count may be declared as a value or as a closure, and may differ from the
arity. The loads are the elements, so the ordinary path of `.###`, which reads a
Frame's Count and each child's Size, already reads them.

**The native Denum exists to compensate for where the class keeps its loads.**
`lib/frames/fourth-hash.ts` states the reason (007.25e):

> A constructed Denum keeps its loads in a field, not as children, so the
> derived path, which reads the source's Count and each child's Size, cannot
> rebuild it: `Denum [0, [0, 0]]` would read as `[]` does, yet it is a present
> state.

`[.# {0}; 0, 0]` is that state, and the derived path reads it. Everything native
that is specific to the class follows from the field:

| Native code                            | Why it is there                                 |
| -------------------------------------- | ----------------------------------------------- |
| `recognizeDenum`, the intrinsic path   | `.###` cannot see loads kept in a field         |
| `isShippedInstance`, the forgery guard | recognition by field names could be imitated    |
| `cartInputs` in `lib/ops/pairings.ts`  | `+` and `*` must be shown the loads as elements |
| `constructDenum`, `denum-prologue.ts`  | `.###` must build an instance of the HC class   |
| every instance stores its methods      | they are what makes a forgery unequal (10, F4)  |

The observers and the KD arithmetic (`.###`, `.####`, `&|&`) are not in
question. They apply to every Frame.

## What the plain array does not do today

| Operation    | Class instance                | `[.# {2}; 3, 1]`           |
| ------------ | ----------------------------- | -------------------------- |
| Apply, `d 5` | deposits on load C mod k      | appends: `[…; 3, 1, 5]`    |
| `d + d`      | Flop: `Denum(4,[6, 2])`       | appends: `[…; 3, 1, 3, 1]` |
| unary `- d`  | the sign half-turn            | not applied                |
| `d / 3`      | spreads the Size              | native: a `RotorRouter`    |
| printing     | `Denum(2,[3, 1])` by `toText` | `[.# { 2 }; 3, 1]`         |

## Open before any restructuring

1. **What marks a Denum?** If the structure is just an array with a declared
   Count, then either every such array deposits on Apply and negates under `-`,
   or something else says "this one is a Denum". Today `[.# 2; 3, 1] 5` appends.
2. **Where do Apply and `/` live?** As methods beside the loads,
   `[.# C; .apply_ {…}; a, b]`, or as native rules for the marked structure.
3. **How does Apply write?** It must replace one element and the declared Count.
   I have not checked whether a method can rewrite its own elements.
4. **What does `.###` answer?** If it answers the array itself, no constructor
   is needed, and the `Denum(…)` printed form goes unless something keeps it.
5. **FOIST.** 007.25e and 007.40 decided the present layout. A successor record
   in protology would have to say the loads are children.

If the answers go Ernie's way, the five rows of native code above can be
deleted, `hc/denum.hc` stops being a file the evaluator must load on its own,
and L1 and F4 of record 10 no longer matter.
