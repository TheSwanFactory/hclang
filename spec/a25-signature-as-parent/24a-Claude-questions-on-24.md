# 24a. Questions on 24

**Author:** Claude, at Ernie's request of 2026-12-20\
**Status:** Questions, for rulings. No interpreter change.\
**Asks about:** [24](24-Claude-unwarp-and-restore.md). Six questions replace
24's three asks: 24's second ask is split into questions 3–5, and question 6
adds measurements of what existed a week ago.

Each answer below was produced by `evaluate` on #632 at `3a6036e`, which carries
#634's core, and on master at `aabb612` (v0.71.1). "A week ago" is master at
`c869a7a` (v0.66.0, 2026-12-13).

## 1. Is "nothing as an operand" the bend?

A statement answers nothing. On the core, nothing handed to an operator answers
the operator unapplied:

| Expression       | Master | Core         |
| ---------------- | ------ | ------------ |
| `{1; 2;} () + 1` | `1`    | `[+, .+ 1;]` |
| `(1;) + 2`       | `2`    | `[+, .+ 2;]` |

23e changed nil's side of the dispatch, so that `f ()` stops answering the
closure. It never decided what an operator does when nil is its left operand.

**Lean: yes.** Fix it in the same dispatch: an operator called by nil takes nil
as its left operand, as master's does. Not in the term fold.

## 2. Are these three bends too?

| Expression      | Master      | Core         | Rule                                   |
| --------------- | ----------- | ------------ | -------------------------------------- |
| `{1, 2, 3;} ()` | `(1, 2)`    | `2`          | a comma run stays a group (a27/05b §1) |
| `{3;} & {_}`    | `[3, ;]`    | `[(3);]`     | a walk keeps `;` as a word (a16)       |
| `(.a 1; 2)`     | `(.a 1; 2)` | `(2, .a 1;)` | print in written order                 |

**Lean: yes, all three.** The first two follow existing rulings, and the third
should print in the order it was written.

## 3. Does `evaluation-scope` come back?

On master it gives a call's contexts named roles (#327, #339). 23d replaced
those roles with positions: the receiver is at index 2. Restored files use its
interface, among them closure signatures, bound methods and schemas.

**Lean: leave it out.** Keep 23d's positions, and port each restored file to
them. If porting costs more than the names save, bring it back and record why.

## 4. Does `frame-handle`, the immutable handle, come back?

The No Special Cases rule (17, in both `CLAUDE.md` files) says every frame is
mutable and only an immutable handle copies on write. The rule is written in
terms of this class.

**Lean: restore it.** Without it the rule has nothing to point to.

## 5. Does dispatch come back, and in which version?

`event-dispatch`, `dispatch-host`, `effect-registry`, `reference-tracking` and
`frame-observation` provide `$$.dispatch` and the access certificates that let
events run concurrently. The testdocs run their events through it. There are two
versions:

- Master's computes access with the standalone walker, `access-footprint.ts`.
- 959c13a replaced the walker with a collector over a closure's elements. That
  collector counts `@Bit` in `<8 @Bit>` as a write, which breaks BitScheme's
  NetString and fb-parse claims.

**Lean: restore master's version, walker included, last of all.** Not 959c13a's
collector. Dispatch is a feature programs use, not complexity to drop.

## 6. Is anything in rows 1–9 complexity we do not need?

24's rows 1–9 are failures, syntax, numbers, text and documents and time,
closures, schemas and types, operators, resources and hosts, and testdocs with
the bundled classes. That is 68 files.

67 of them existed a week ago, and together they grew only from 11,379 lines to
11,622. The one new file is `runtime-class.ts`, which keeps a runtime-attached
class, such as a Denum's, from printing as a declared parent.

Three files grew by 20 lines or more:

| File                     | A week ago | Now | Added by                                       |
| ------------------------ | ---------- | --- | ---------------------------------------------- |
| `closure-signature.ts`   | 144        | 275 | #630 (+42 −5), #631 (+117 −32), #633 (+43 −34) |
| `execute/hc-test.ts`     | 269        | 319 | #636 (+51 −1)                                  |
| `ops/type-operations.ts` | 113        | 140 | #630 (+11 −5), #631 (+26 −5), #633 (+3 −3)     |

- #630 checks a call's argument against the schema written in a `^` signature,
  and fixes one-name defaults.
- #631 is spec a25 itself: a closure's signature is its declared parent. It
  added a declared argument per term, `supply` to fill a call's names at call
  time, `render` to print `((.a 1, .b) ^ { … })`, and `runtime-class.ts`.
- #633 reworked how a signature reads a group of names, `[(.a 1), .b] ^ {…}`.
- #636 finds a testdoc statement's `;` past a trailing comment.

So the nine areas are master's features as they stood a week ago. The only
recent design in them is a25's own signature work, about 160 net lines in
`closure-signature.ts` plus `runtime-class.ts`. #634 rethought a25 in records
20–23f, and still lacks positional binding: `.f (.a, .b) ^ {a + b}; f [1, 2]`
does not answer 3 (20c §4).

**Lean: restore rows 1–9.** Port `closure-signature.ts` onto the core rather
than redesign it, since the core needs positional binding back. Treat #631's
`supply`, `render` and `runtime-class.ts` as the one part to re-examine against
20–23f as it is ported.
