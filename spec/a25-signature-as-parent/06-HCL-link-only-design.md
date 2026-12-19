# 06: A Competing Design: Link the Parent, Leave the Call Alone

**Author:** HCL (Claude), from Ernie's direction of 2026-12-19\
**Status:** Proposed, as an alternative to [02](02-Claude-proposed-design.md).
Nothing here is built. A closure cannot take a parent yet, so every measured
answer below is on an aggregate or on today's `^`, produced by `hc -e` on this
branch (`798695b`, v0.67.3). Each `#` line quotes the last answer of the line
above it.\
**Answers:** [02](02-Claude-proposed-design.md),
[03](03-Claude-open-questions.md) and [05](05-HCL-leans-and-open-questions.md).

## The direction

Ernie, on whether a design that only exposed the signature was the simplest:

> Would not set parent simplify further?

> I think this is really a competing design to propose as 06

## The rule

**`sig ^ {body}` answers a copy of the closure whose declared parent is `sig`. A
call does exactly what it does today.**

The first sentence is 02's rule. The second is the difference: 02 also moves
defaults out of the call frame, and 06 does not.

## 06 against 02

| Part of the design                | 02                                      | 06                                 |
| --------------------------------- | --------------------------------------- | ---------------------------------- |
| Where the signature is stored     | the closure's declared parent           | the same                           |
| `.^`, printing, identity          | from the parent link                    | the same                           |
| How `ClosureSignature` gets names | reads the parent                        | the same                           |
| Where a default is found          | on the parent, by lookup                | in the call frame, placed as today |
| Answers that change               | a method's default against its receiver | none, for a signature's own names  |
| Where a walked word resumes       | with the closure in scope               | as today, unless ruled separately  |

So 06 is 02 without one rule: "The default is read through the parent, not
copied into the call's frame."

## Why drop that rule

- **It is the only part of 02 that changes an answer.** 05's question 10
  measured `d.m ()` as `0` today, and 02's lookup order would make it `7`.
- **Nothing else needs it.** Reading, printing, identity and the rewrite in
  017.06 all come from the link.
- **The link costs one line.** `^` already makes a copy of the closure
  (`withSignature`). Calling `setParent` on that copy stores the signature where
  every other frame keeps its parent, and a copy carries the link.

What 06 gives up is the claim that defaults follow from ordinary lookup. A
default is stored and inherited as an ordinary frame member, and
`ClosureSignature` still places it.

## What each part becomes

1. **`^` links.** `withSignature` calls `setParent` on the copy. The private
   `signature` field goes, or stays as a cache (question 19).
2. **A call is unchanged.** `ClosureSignature` supplies the call's frame from
   the parent: positions, whole arguments, defaults, missing names and schemas,
   with #630's refusals.
3. **A closure answers `.^` before its body runs**, by the parent read every
   other frame uses (03 question 2).
4. **A signed closure prints its signature** (03 question 8).

## What the link changes even so

Two things were measured on aggregates, which use the same lookup.

**A parent's defining scope does not leak.** A child cannot see a name that
exists only where its parent was built:

```hc
; .mk {.onlyhere 111; [.a 2]}; .Base (mk ()); .g {[.^ Base; onlyhere]}; g ()
# [(.^ [.a 2;]); $!.name-missing “$:Frame.0.onlyhere”;]
```

The same held for a `Base` imported from another file whose top level declared
the name: the child read the importing file's own value, or was missing without
one.

**Inherited members shadow lexical names:**

```hc
; .Top [.helper 9; .a 1]; .Base [.^ Top; .b 2]; .helper 222; .g {[.^ Base; helper]}; g ()
# [(.^ [.b 2; (.^ [.helper 9; .a 1;]);]); 9]
```

For a signature that is the intended meaning: every name on its chain is a
parameter of the closure. Today those inherited names are invisible to a body:

```hc
; .Counted [.n 4]; .withDefault [.^ Counted; .a 2]; .g (withDefault ^ {[a, n]}); g ()
# [2, $!.name-missing “$:Frame.0.n”;]
```

Under 06 the body would find `n` through the link. That is a change in answer,
from a miss to a value, and it is question 18.

## Findings that bear on both designs

02's examples of a signature family and of walking assume that a schema can be
read through a parent. Today that works only in part.

**A schema-only name is missing through a parent,** though the same declaration
reads in its own frame:

```hc
; [.a <0.<>>; a.<^>]
# [.a <(0).<>>; .a.<> <(0).<>>; <(0).<>>]
; .sig [.a <0.<>>]; [.^ sig; a.<^>]
# [(.^ [.a.<> <(0).<>>; .a]); $!.name-missing “$:Frame.30.a”;]
; .sig [.a <0.<>> 2]; .inSig {[.^ sig; a.<^>]}; inSig ()
# [(.^ [.a.<> <(0).<>>; .a 2;]); <(0).<>>]
```

**A child that overrides a value loses the parent's schema,** and a signature
built on that child does not enforce it:

```hc
; .Counted [.a <0.<>> 5]; .kid [.^ Counted; .a 2]; [.^ kid; a.<^>]
# [(.^ [.a 2; (.^ [.a.<> <(0).<>>; .a 5;]);]); $!.schema-missing .a]
; .Counted [.a <0.<>>]; .withDefault [.^ Counted; .a 2]; .g (withDefault ^ {a + 1}); [g (), g 10, g “x”]
# [3, 11, “x1”]
```

The last line is 02's own family example. 02 expects `g “x”` to be refused.
Today it answers `“x1”`.

**A walked word cannot be resumed against a chosen frame.** Handing the 017.06
reader a signature to read from does not work:

```hc
; .sig [.a <0.<>> 2]; .schemaMark (({a .<^>} & {_}) .1); .w ((sig ^ {a - a}) & {_}); .rd {.p _; [.^ (p .0); ([(p .1), schemaMark] | ())]}; rd [sig, (w .0)]
# [(.^ [.a.<> <(0).<>>; .a 2;]); $!.name-missing “$:Frame.0.a”;]
```

## What 017.06 needs under 06

The rebuild is the same as 02's and needs only the link: `(original.^) ^ {0}`.

Reading the Count schema needs more than the link, under either design:

- 017.06's own example is schema-only, `(.a <0.<>>)^{a - a}`, so it needs
  question 16.
- Its reader takes a walked word, so it needs 03's question 7 as well. That
  question is independent of where defaults live, and 06 can adopt it unchanged.

## How the earlier questions stand under 06

| Question                           | Under 06                                          |
| ---------------------------------- | ------------------------------------------------- |
| 03-1: link or copy                 | link; the design depends on it                    |
| 03-2: `.^` before the body         | yes                                               |
| 03-3: the call frame's parent      | not the signature; the call frame is as today     |
| 03-4: inherited defaults read-only | as today: a default is already the same frame     |
| 03-5: which names take positions   | the signature's own                               |
| 03-6: where a schema is read       | as today, with questions 16 and 17                |
| 03-7: walked word and the closure  | optional; needed by #628                          |
| 03-8: print the signature          | yes                                               |
| 05-10: default against receiver    | no change for own names; question 18 for the rest |
| 05-11: signing a signed closure    | `setParent` on the new copy replaces, as today    |
| 05-12 to 05-15                     | unchanged by the choice between 02 and 06         |

## New open questions

Numbering continues from 05.

### 16. Is a schema-only name readable through a parent?

Today it is missing through a parent and readable in its own frame.

**Lean: make it readable.** Both designs need it, and the present difference
between own and inherited looks unintended.

### 17. Does a parent's schema survive a child's override of the value?

Today it does not: `$!.schema-missing`, and no enforcement in a call.

**Lean: a schema is inherited until a child declares its own.** A family of
signatures is not a family if a default can remove the contract. This changes
aggregates generally, not only signatures, so it needs a ruling of its own.

### 18. How does a call supply an inherited name?

Today an inherited name is invisible to the body. With the link, lookup finds
it, behind the receiver. A signature's own default is placed in the call frame,
ahead of the receiver.

**Lean: `ClosureSignature` places inherited defaults too,** so every default has
one precedence. Inherited names still take no positions (03 question 5).

### 19. Is the signature read at `^`, or at each call?

A linked signature is shared, and a mutable handle could change it after `^`.
Today the names and defaults are read once, at `^`.

**Lean: at each call.** The link then tells the truth: `f.^` shows the frame
that a call will use. Reading once is an optimization that needs an invalidation
rule.

## Build order

1. `^` calls `setParent`; `ClosureSignature` reads the parent. No answer should
   change for a signature without a parent of its own.
2. A closure answers `.^`, and prints its signature.
3. Question 16, then question 17 if ruled.
4. 03's question 7, if ruled.
5. Move #628 onto the result.

## Not checked

- What else assumes a closure has no declared parent: method binding, equality,
  `Frame.copy()` callers and the cycle guard.
- Whether a group signature, `(.a 2)`, behaves as the aggregate signatures
  probed here.
- Question 19 was not probed: no example mutates a signature after `^`.
- No part of 06 is implemented.
