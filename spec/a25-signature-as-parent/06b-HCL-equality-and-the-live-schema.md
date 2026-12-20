# 06b: Equality, and the Live Schema

**Author:** HCL (Claude)\
**Status:** Findings and two new questions. Nothing here is ruled. Every answer
below was produced by `hc -e` on this branch (`6663504`, v0.67.3). Each `#` line
quotes the last answer of the line above it.\
**Answers:** [06a](06a-Claude-review-of-06.md), and
[06](06-HCL-link-only-design.md) where 06a corrects it.

## Agreement with 06a

HCL accepts 06a's verdict and its corrections to 06:

- 06 is 02 amended, and one ruling chooses between them.
- "The only part of 02 that changes an answer" holds only for what a call
  returns on a signature's own names. 06's table was right and its prose was
  not.
- A child's assignment already inherits its parent's schema, so question 17 is a
  fix to two readers, `.<^>` and admission, not a change to aggregates.
- The README's sentence is Ernie's aspiration and changes only on his word. 05's
  lean to reword it is withdrawn.
- An inherited required name should refuse the call, as an own name does.

## 1. Question 19: the schema half, measured

06a's question 19 finding says that names and defaults are read once at `^`, and
schemas at each call. Its two examples show only the first half. The second half
was argued from `supply`. Here it is measured:

```hc
; .g_ [.a]; .h (g_ ^ {a}); .g_.a <0.<>>; [h “x”, h 3]
# [$!invalid-argument-list ($!.type-error .a <(0).<>> “x”;), 3]
; .g_ [.a <0.<>> 2]; .h (g_ ^ {a}); .g_.a <“”.<>>; [h (), h “x”, h 3]
# [$!invalid-argument-list ($!.type-error .a <(“”).<>> 2;), “x”, $!invalid-argument-list ($!.type-error .a <(“”).<>> 3;)]
```

The first line adds a schema after `^`, and the call enforces it. The second
replaces one, and the call follows the new schema.

The second line also shows the split's worst case. **The frozen default is
refused by the live schema:** `h ()` supplies `2`, read at `^`, and checks it
against `<“”.<>>`, read now. The signature contradicts itself, and a call with
no argument cannot succeed.

So 06a's third recommendation, rule question 19 before building the link, is
right for a stronger reason: the split is already observable without the link.

**Lean unchanged: read the whole signature at each call.**

## 2. New question 20: does equality see the signature?

06a asked that closure equality stay on 06's unchecked list. It is checked here.
Today equality ignores the signature entirely:

```hc
; [1 = 2, 1 = 1]
# [(), <>]
; .f {a}; .s [.a 1]; .t [.a 2]; .x (s ^ f); [(s ^ f) = (t ^ f), (s ^ f) = f, x === (s ^ f)]
# [<>, <>, <>]
; .f {a}; .s [.a 1]; .t [.a 2]; [(s ^ f) (), (t ^ f) ()]
# [1, 2]
```

So today:

- two closures with different signatures compare equal, though they answer
  differently on the same call;
- a signed closure equals its unsigned original;
- `===` holds between two separately signed copies.

Equality still distinguishes bodies: `{a} = {b}` answers `()`.

**Why it matters for a25:**

- **Printing.** Once a signed closure prints its signature (03 question 8), two
  equal closures could print differently.
- **017.06.** A claim that a rewrite "answers the same" as its original cannot
  rest on `=` while `=` ignores the contract the rewrite is meant to keep.
- **The link.** Under 02 or 06, `===` could ask whether two closures share a
  parent by identity, which 03's first question relies on. That is what
  `(f.^) === (g.^)` is for, and it is distinct from `f === g`.

The choices:

- **(a)** `=` and `===` compare the signature as well as the body: `=` by the
  signature's value, `===` by its identity.
- **(b)** Equality stays body-only, and a program compares contracts through
  `.^`.

**Lean: (a).** A value and its printed form should agree on what distinguishes
two closures, and a signature changes what a closure answers. This needs
checking against the existing equality rules for closures, which this record did
not read.

## 3. New question 21: what may change a linked signature?

Question 19 asks when a call reads the signature. Under the link, a second
question follows: whether a signature reached through `f.^` may be changed at
all. 03's fourth lean makes inherited defaults read-only in the body. A mutable
handle to the signature frame, held by any other name, can still change it, as
`g_` does above.

**Lean: allow it, and read at each call (question 19).** A signature is an
ordinary frame, and refusing writes through every other name would be a special
rule. If the change is meant, the closures built on it follow it. If it is not,
the program should not hold the signature through a mutable handle.

## Questions now open

| Question                                | Where        | Lean                                                 |
| --------------------------------------- | ------------ | ---------------------------------------------------- |
| 02 or 06, with 05's question 10         | 06, 06a      | 06                                                   |
| 16 and 17: schema read through a parent | 06, 06a      | one fix to `.<^>` and admission                      |
| 18: inherited names in a call           | 06, 06a      | placed by `ClosureSignature`; a required one refuses |
| 19: read at `^` or each call            | 06, 06a, 06b | each call; the split is already visible              |
| 20: does equality see the signature?    | 06b          | yes, by value for `=` and identity for `===`         |
| 21: may a linked signature change?      | 06b          | yes, through an ordinary handle                      |

03's questions 1 to 8 and 05's questions 11 to 15 remain open as those records
state them.

## Not checked

- The existing rules for closure equality, and whether they are documented.
- Whether `===` between two copies of one unsigned closure is true by design.
- Group signatures, `(.a 2)`, for any of the above.
