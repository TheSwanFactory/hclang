# 07: A Converged Proposal

**Author:** Claude, from Ernie's direction of 2026-12-19\
**Status:** Proposed. Nothing here is ruled or built. The answers under
"Question 4 needs no special rule" were produced by `hc -e` on this branch
(`cb6c8ff`, v0.67.3); every other answer is cited from the record that measured
it. Each `#` line quotes the last answer of the line above it.\
**Answers:** [02](02-Claude-proposed-design.md) to
[06b](06b-HCL-equality-and-the-live-schema.md).

## The direction

Ernie, after 06b:

> Correct me if I'm wrong, but it feels like we are converging on a common
> design once we stipulate a few key assumptions

> Write that as an 07 proposal

## The proposal

**Rule five stipulations. Every open question then has a single answer, and the
design those answers describe is the one to build.**

The design is 06, which is 02 amended by 05's question 10. The signature is an
ordinary frame, linked as the closure's declared parent. A call places and
checks the arguments as it does today, reading the signature afresh each time.

## The five stipulations

### S1. A signature is an ordinary frame, under no special rule

| Settles             | Answer                                                     |
| ------------------- | ---------------------------------------------------------- |
| 03-1: link or copy  | link; `^` sets the parent of the closure copy it creates   |
| 03-2: `.^`          | a closure answers `.^` with its parent, before its body    |
| 03-4: defaults      | ordinary mutability decides, measured below                |
| 03-8, 05-15: print  | a signed closure prints and echoes with its signature      |
| 05-13: parent slots | one; anything more goes on the signature's own chain       |
| 06b-21: changes     | an ordinary handle may change it                           |
| 06-19: when read    | at each call, so a call uses the frame `.^` shows (06b §1) |

06b measured why question 19 cannot wait. Today a default is read at `^` and a
schema at each call, so a schema changed after `^` can refuse the signature's
own default, and `h ()` cannot succeed.

### S2. A call keeps today's answers

`ClosureSignature` places every name in the call frame, its own and inherited,
from the signature it reads through the link.

| Settles                        | Answer                                                    |
| ------------------------------ | --------------------------------------------------------- |
| 02 against 06, 05-10           | 06: a default is placed, not found by lookup              |
| 03-3: call frame's parent      | none; the call frame is as today                          |
| 03-5: positions                | the signature frame's own names, in written order         |
| 06-18: inherited names         | placed like own names; an inherited required name refuses |
| 05-11: signing a signed one    | replaces, on the new copy, as today                       |
| 05-14: a name nothing supplied | its default, or missing; a call refuses before the body   |

This is what keeps a method's default ahead of its receiver, which 05 measured:

```hc
; .C [.count 5; .m (.count 0) ^ {count}]; .d [.^ C; .count 7]; [d.m (), d.m 9, d.m (.count 1)]
# [0, 9, 1]
```

### S3. Readers agree with writes

Assignment already checks a child's declaration against its parent's schema
(06a). The two readers that do not, `.<^>` and admission, read a schema through
the parent chain until a frame declares its own.

| Settles                                  | Answer                                                                       |
| ---------------------------------------- | ---------------------------------------------------------------------------- |
| 06-16: schema-only name through parent   | readable                                                                     |
| 06-17: parent's schema under an override | inherited until a child declares its own                                     |
| 03-6: where a call reads a schema        | through the signature's chain, then written into the call frame as #630 does |

### S4. A walk is evaluation stopped

This is spec a17, already ruled. Evaluation would find a signed name through the
closure's parent, so a walked word resumes with the closure in scope.

| Settles                       | Answer |
| ----------------------------- | ------ |
| 03-7: walked word and closure | yes    |

### S5. What behaves differently is not equal

A signature changes what a closure answers (06b), so equality sees it, and
equality agrees with what printing shows.

| Settles          | Answer                                                 |
| ---------------- | ------------------------------------------------------ |
| 06b-20: equality | `=` compares the signature's value, `===` its identity |

## Question 4 needs no special rule

03's lean made inherited defaults read-only in the body. Under S1 that would be
a special rule, and it sat oddly beside question 21, which lets any other handle
change the same frame. Measured today, the ordinary effect-marker rule already
decides it:

```hc
; .f (.xs [1, 2]) ^ {.xs.0 9; xs}; [f (), f ()]
# [$!.not-mutable .xs, $!.not-mutable .xs]
; .f (.xs_ [1, 2]) ^ {.xs_.0 9; xs_}; [f (), f ()]
# [[9, 2], [9, 2]]
; .d_ [1, 2]; .f (.xs_ d_) ^ {.xs_.0 9; xs_}; [f (), d_]
# [[9, 2], [9, 2]]
```

A default under a plain name cannot be written through. A default under a
mutable name is written, and the write lands in the shared frame: the signature
itself, and the value `d_` it was taken from. Every later call sees it.

So S1 answers question 4 by the rule that already holds. The cost should be
ruled knowingly. A mutable default is shared state across calls, the pitfall
Python's mutable default arguments are known for. The alternative, a fresh copy
of a mutable default for each call, would be the one exception to S1.

**Lean: keep the ordinary rule.** A trailing underscore on a signature name
declares that the body writes a shared frame. That is what it declares
everywhere else.

## The remaining question

One question is not settled by S1 to S5:

- **05-12: is `^` for closures only?** Today `Base ^ [.b 3]` answers `Base` and
  drops the right operand (05). **Lean: closures only, and refuse anything else
  instead of dropping it.** Making `^` a second spelling of `.^` for aggregates
  is a separate decision.

03-9 is already ruled and shipped (04).

## The design, stated once

1. `sig ^ {body}` answers a copy of the closure whose declared parent is `sig`,
   read through a handle, by `setParent`.
2. A closure answers `.^` with that parent before its body runs, and a signed
   closure prints and echoes with its signature.
3. A call asks `ClosureSignature` for its frame. It reads the signature through
   the link at that call. Own names take positions in written order. Every name,
   own or inherited, is placed by position, by name or by default, or refuses as
   missing. Each value is checked against the schema found through the
   signature's chain, before the body runs.
4. A walked word resumes with the closure, and so its signature, in scope.
5. `=` compares a signed closure's body and signature by value, `===` by
   identity.
6. `^` with a right operand that is not a closure refuses.

## What 017.06 becomes

The rewriter reads the Count schema from the word it walks (S3, S4), and builds
the reduced closure on the same signature (S1):

```hc
((readSchema (w .0)) = CountSchema) ? {(original.^) ^ {0}} : {original}
```

The reduced closure refuses wherever the original does, and
`(reduced.^) ===
(original.^)` states that it keeps the contract. This line is
proposed, not measured.

## Build order

1. Rule question 19 and build it alone: read the whole signature at each call.
   This fixes 06b's self-contradicting signature with no link.
2. S3: read a schema through the parent chain in `.<^>` and in admission.
3. S1: `^` links by `setParent`; a closure answers `.^`; a signed closure prints
   and echoes its signature. `^` refuses a non-closure.
4. S2: `ClosureSignature` places inherited names, and an inherited required name
   refuses.
5. S5: equality sees the signature.
6. S4: a walked word resumes with the closure in scope.
7. Move #628 onto the result.

Steps 1 and 2 change behavior on their own and could ship first, as 04 did.

## What a ruling on 07 needs to say

- Whether S1 to S5 are accepted, each or together.
- Whether question 4 follows S1, mutable default and all.
- Question 05-12.

## Not checked

- Group signatures, `(.a 2)`, under S3 and S5.
- What else assumes a closure has no declared parent: method binding,
  `Frame.copy()` callers and the cycle guard (06).
- The existing rules for closure equality, which S5 changes (06b).
- None of the design is built.
