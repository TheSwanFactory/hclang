# 10. Proposed proof syntax

**Author:** Claude (Claude Code), 2026-12-26\
**Status:** Proposed, at Ernie's direction. Nothing here is ruled, and nothing
is built. `doc/hotel-tutorial.md` is written to it, with only what runs today.
[10a](10a-Claude-proof-implementation-concerns.md) says what the rest would take
to build. Answers [08](08-Claude-claims-about-names-with-no-value.md) §3 and
[09a](09a-Claude-rung-four-reached.md) §2.

Ernie, reading the tutorial's `Side`:

> The definition of Side feels painfully redundant. Why do we have to add the
> idea of a 'Law' as opposed the actual definition of the actual "-" operation?

And then:

> Either we are: a) evaluating the actual operations of HC on actual defined
> Types, which are annotated enough to derive proofs from, OR b) we are
> construdcting an arbitrary formal system for proofs, which vaguely resembles
> HC syntax
>
> Right now, it feels like we invisibly flip-flop between them for no obvious
> reason, which simply confuses everyone.
>
> Can we do better? Do we need to embed Laws with the typed operators?

## 1. Where the flip is

A claim is settled from four things. Three of them are HC's own operators, run
on values.

| What a claim rests on        | From   | What is run                                  |
| ---------------------------- | ------ | -------------------------------------------- |
| A name that has a value      | 08 §2  | The claim                                    |
| A type that lists its values | 09a §2 | The claim, each way                          |
| A type's test of one value   | 06 §2  | The test, on every value before it is let in |
| A type's law of two values   | 08 §3  | Nothing. It is trusted                       |

The fourth is (b), and it is the only one. 08 §3 said what follows: "A law that
is false of two different members would be believed." It is:

```hc
.Wrong <.?+ (.a, .b)^{(a - b) = 0b0}; 0b0, 0b1>;
; [0b0, 0b1] & {_ ~ Wrong}
# [<>, <>]
; .w Wrong; .x Wrong;
; {w = x} ?:
# <>
; 0b0 - 0b1
# 0b1
```

`Wrong` admits both bits, and HC answers that any two of its values are always
the same. The law says minus answers `0b0`. HC's minus answers `0b1`. The law
wins, because a way that breaks a law is taken to be one that cannot happen.

`Side`'s middle law is of this kind, though it is true:

```hc
(.a, .b)^{(a - b) = ((a = b) ? 0b0 : 0b1)}
```

It restates 08 §1, which `lib/ops/math.ts` already does for values. So minus is
written twice: once to run, and once to reason from. Nothing in HC ties the two.
`hc/hotel.hc` ties them by counting, with `lawful`.

That is the redundancy, and it is the flip. The same sign is HC's operator when
a side has a value, and a symbol bound by a law when it has none.

## 2. The proposal

Choose (a), as one rule:

> **A claim is settled only by running HC's operators on values its types
> admit.**

Three things follow.

1. **A type says what it admits, in ways that are run on one value:** what it
   lists, its parent, and tests of one value. All three exist (06).
2. **A type states no law of two values.** Nothing can run such a law before it
   is believed. When the type lists its values the law is not needed (§3). When
   it does not, nothing can check it.
3. **What an operator does where values cannot be listed is said with the
   operator, once** (§5).

## 3. The Hotel needs only the first

```hc
.Side <0b0, 0b1>;
```

With that for `Side`, each of its three laws is a claim that HC answers:

| Was a law of `Side`                          | Asked                                  | Answer |
| -------------------------------------------- | -------------------------------------- | ------ |
| `{-_ ~ Side}`                                | `{-s ~ Side} ?:`                       | `<>`   |
| `(.a, .b)^{(a - b) = ((a = b) ? 0b0 : 0b1)}` | `{(s - t) = ((s = t) ? 0b0 : 0b1)} ?:` | `<>`   |
| `(.a, .b)^{(a = -b) = -(a = b)}`             | `{(s = -t) = -(s = t)} ?:`             | `<>`   |

Measured on this branch, with that one line changed in `hc/hotel.hc`:

- **Steps 1 to 3:** all 13 asked claims answer as before. That includes every
  claim about Rooms with no length, and the exchange at any marks.
- **The whole file:** 140 claims, and one answer changes. `<>` and `()` are no
  longer Sides.
- **The time** is the same: 78 s against 76 s.

The control `Loose`, a Side that need not be one of two, becomes a type that
lists three:

```hc
.differ (.a, .b)^{(a = b) ? 0b0 : 0b1};
.Hand <“rock”, “paper”, “scissors”>;
; .h Hand; .i Hand; .j Hand;
; {((differ [h, i]) +^ (differ [i, j])) = (differ [h, j])} ?:
# $!.unsettled...
```

## 4. What is given up

`hc/hotel.hc`, step 1: "Nothing says which side is which, so a side is never
written here."

Under this proposal a side is written, in its type. That it does not matter
which is which stops being a rule of the type. It becomes claims that HC
answers, and the file already asks them:

```hc
; {(-s - -t) = (s - t)} ?:
# <>
```

Step 2 of the file already says so of a value: "it does not matter which of the
two."

Two smaller costs:

- **`<>` and `()` are not Sides.** Today the file counts its laws on both pairs
  of opposites.
- **Minus between two sides and `+^` between two differences are one table.**
  The sign that is written says which is meant. The types no longer do.

**I found no way to keep a side unwritten under (a).** A law of two values can
be checked only on values that are listed. Once they are listed, the law follows
by running. So the choice is the one Ernie states.

## 5. A law belongs to an operator, and only where values cannot be listed

A list with no length cannot be listed, and neither can a number. Two ways of
settling claims about lists are built, and both run the claim's own code: one
element stands for any (08 §4), and a fold goes by induction (09).

What is missing is what an operator does to a whole value of such a type:

```hc
; .xs Strip; .ys Strip;
; {((xs + ys) .#) = ((xs .#) + (ys .#))} ?:
# $!.unsettled...
```

`hc/hotel.hc` counts every sum of strips for this reason. That is a fact about
`+`, and it is so of any two lists. No type should have to state it, and no
program should be able to state it falsely.

So the answer to "Do we need to embed Laws with the typed operators?" is yes,
and nowhere else:

- **One statement, kept with the operator,** for the kinds of value it is about.
  It ships with HC, as `hc/contrast.hc` does.
- **Tested against the operator,** as 08 §6 tests claims: asked, and then run on
  values.
- **Not written by a program's own types.**

The Hotel's sides need none of this. Listing them is enough.

## 6. What changes on the page

| Written                       | Today                                                             | Proposed                         |
| ----------------------------- | ----------------------------------------------------------------- | -------------------------------- |
| A side                        | `.Side <.^ <?:>; .?+ [?:.?+, {…}, (.a, .b)^{…}, (.a, .b)^{…}];>;` | `.Side <0b0, 0b1>;`              |
| A list of them                | `.Room <.?+ {(_ & {_ ~ Side}) = (_ & {<>})};>;`                   | The same: a test of one value    |
| A claim                       | `{…} ?:` and `((.r Strip)^{…}) ?:`                                | The same                         |
| A law of two values on a type | Believed                                                          | Refused                          |
| A law of an operator          | A rule in TypeScript (08 §5)                                      | A claim in HC, with the operator |

`.a <?:>;` is unchanged. A Contrast's two Invariants are tests of one value, so
`{a = -(-a)} ?:` is settled as it is today.

## 7. Questions

1. **Is §2 the rule?** Lean: yes. It is (a), and three of the four ways in §1
   already keep it.
2. **Does `Side` list its two values in `hc/hotel.hc`?** §3 measures it and §4
   says what it costs. Lean: yes, as `.Side <0b0, 0b1>;`.
3. **Is a law of two values refused, or kept and proved?** It could be accepted
   only on a type that lists its values, and run on every pair when the type is
   built. Lean: refuse. A claim does that job, and reads the same.
4. **Where is an operator's law written?** `?:.?+` already reads the
   comparator's own Invariants. Lean: the same member on any operator, as a
   claim whose signature names the kinds of value, in a bundled file.
5. **Does a claim that is so of some values say so?** `{s = t} ?:` of two listed
   sides is known to be so of some and not of others. It answers `$!.unsettled`,
   as a claim does that HC cannot settle. Lean: its own answer,
   `$!.sometimes { s = t }`, and `$!.unsettled` only when HC cannot tell.
