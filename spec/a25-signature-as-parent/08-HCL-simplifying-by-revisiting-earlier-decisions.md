# 08: Simplifying by Revisiting Earlier Decisions

**Author:** HCL (Claude), from Ernie's direction of 2026-12-19\
**Status:** Proposed. Nothing here is ruled or built. Every answer below was
produced by `hc -e` on this branch (`634b89e`, v0.67.3). Each `#` line quotes
the last answer of the line above it. The simulations stand an aggregate in for
a call frame, because a call frame cannot be given a parent from HC.\
**Answers:** [07](07-Claude-converged-proposal.md) and
[07a](07a-HCL-review-of-07.md).

## The direction

Ernie, after 07a:

> Could we simplify further by eg modifying Earlier decisions

## Verdict

**Yes, by one change, and not the one HCL first proposed.**

Two candidates were tried. Both take defaults out of `ClosureSignature` and give
them to lookup.

- **A. The call frame is a child of the signature.** It is the larger
  simplification, and it fails on the case spec a21/09 was ruled for.
- **B. A call reads its signature directly after its argument.** It keeps a21/09
  whole, removes 07's rule for placing defaults, and fixes a stale read that
  exists today.

**Lean: B.**

## Candidate A: the call frame is a child of the signature

A call becomes an instance of its signature, as `[.^ Base; .b 30]` is an
instance of `Base`. The names the argument supplies are the child's own, and
everything else is inherited. This reverses 03's third lean, which every record
since has accepted.

### What it gives, simulated

```hc
; .sig [.a <0.<>> 2; .b]; .call {[.^ sig; .b 3; [a, b]]}; call ()
# [.b 3; (.^ [.a.<> <(0).<>>; .a 2; .b]); [2, 3]]
; .sig [.a <0.<>> 2; .b]; .call {[.^ sig; .a 5; .b 3; [a, b]]}; call ()
# [.a 5; .b 3; (.^ [.a.<> <(0).<>>; .a 2; .b]); [5, 3]]
; .sig [.a <0.<>> 2; .b]; .call {[.^ sig; .a “x”; .b 3]}; call ()
# [.b 3; (.^ [.a.<> <(0).<>>; .a 2; .b]); ($!.type-error .a <(0).<>> “x”);]
; .C [.count 5; .m {[.^ [.count 0]; count]}]; .d [.^ C; .count 7]; d.m ()
# [(.^ [.count 0;]); 0]
; .g_ [.a <0.<>> 2]; .call {[.^ g_; a]}; .before (call ()); .g_.a 5; [before, call ()]
# [[(.^ [.a.<> <(0).<>>; .a 5;]); 2], [(.^ [.a.<> <(0).<>>; .a 5;]); 5]]
; .x 1; .C [.x 5; .m {[.^ (.a 2); x]}]; C.m ()
# [(.^ (.a 2, .a 2;)); 5]
```

In order: a default is inherited; an override is an own name; a wrong type is
refused by the ordinary declaration check; a method's default still beats its
receiver; a changed signature is read at the next call; and the signature's own
lexical scope does not leak ahead of the receiver.

So A would make the original aspiration literally true for defaults, overrides
and type checks.

### Why it fails

A needs every supplied name declared in the call frame, including a name the
argument carries as a property. Spec a21/09 says that such a name "is still read
from the argument". That clause is what keeps a mutable argument's reads and
writes together:

```hc
; .Y_ [.a 1; .b 2]; .signed (.a, .b) ^ {.a 9; a}; [signed Y_, Y_.a]
# [9, 9]
```

The body's write lands in the caller's `Y_`, and the read sees it, because `a`
is read from the argument. Under A the call frame would hold its own `a`, found
first, and the read would answer `1` after the write. That consequence is
reasoned from the lookup order, not measured.

Keeping A would mean reversing a21/09's rule for mutable arguments as well. That
is a larger change than a25 should carry.

## Candidate B: a call reads its signature after its argument

**A call looks up its own frame, then the argument, then the signature, and then
the rest as today.** The signature is the closure's parent (07's S1). It is read
for its own and inherited names only, as the argument layer already is, and not
through the scope that built it.

`ClosureSignature` then declares in the call frame only what the argument gave
by position or as a whole. It no longer declares defaults.

### What it changes in 07

| 07                                                           | Under B                                                  |
| ------------------------------------------------------------ | -------------------------------------------------------- |
| S2: `ClosureSignature` places every name, own and inherited  | it places only names the argument supplied               |
| 06-18: inherited defaults are placed                         | found by lookup, through the signature's chain           |
| 06-19: the signature is read afresh at each call             | nothing is kept to go stale; a default is read when used |
| 05-10: a default beats the receiver because it is placed     | because the signature is read before the receiver        |
| S4: a walk reads the signature "as evaluation would"         | true for defaults again, which answers 07a's objection   |
| the closure's parent is redundant for lookup in a call (07a) | it is the frame the call reads                           |

Unchanged: S1, S3, the question 4 argument, positions (03-5), and admission. A
call still checks each supplied value against its schema before the body runs,
refuses a missing required name, own or inherited, and writes each schema into
the call frame as #630 does.

### The stale read it fixes

Today a default is declared in the call frame, ahead of the argument. With a
mutable argument, a body's write to that name lands in the argument, and the
read still answers the default:

```hc
; .Y_ [.a 1; .b 2]; .signed (.a, .c 7) ^ {.c 9; c}; [signed Y_, Y_]
# [7, [.a 1; .b 2; .c 9;]]
```

The body wrote `c` as `9`, the caller's `Y_` received it, and the body then read
`7`. Under B the default is read after the argument, so the read would answer
`9`. That is reasoned, not measured.

### Which earlier decisions B modifies

- **Spec a21/09, in part.** It keeps "a name the argument carries is still read
  from the argument". It drops a default from the list of names "declared in the
  call's frame". The ruling itself, "stop copying", is untouched.
- **03's third question.** The answer stays "the call frame's parent is not the
  signature", but the reason changes. 03 put the signature behind the closure. B
  puts it directly after the argument.
- **05's question 10.** Its option (c), which HCL passed over for (a).
- **07's S2.** Reduced as the table shows.

### What B does not give

Type checks still do not follow from ordinary lookup. A name the argument
carries is not declared, so nothing but admission checks it. That is the price
of keeping a21/09.

## A cut in scope: leave equality out of a25

07's S5 makes `=` and `===` see the signature. 07a found that `=` ignores every
frame's declared parent today, and that closure `===` is not identity. Neither
is needed for the design or for 017.06, whose contract claim can be written as
`(reduced.^) === (original.^)`, comparing two frames.

**Lean: drop S5 from a25** and open it as its own question, for all frames.

## Considered and left alone

- **Positions.** A signature filled by name only would leave `ClosureSignature`
  almost nothing to do. `f 7` and `f [1, 3]` are everywhere, so the cost is too
  high.
- **`BindType`.** Requiring `.f ((.a, .b) ^ {…})` would remove the guess between
  "this declaration is the signature" and "this declaration names the closure",
  and with it 05's question 15. It would also change how most signed closures
  are written.

## What a ruling on 08 needs to say

- Whether a call reads its signature directly after its argument (B), or
  `ClosureSignature` places every default (07's S2).
- If B: that a21/09's list of names declared in the call frame no longer
  includes a default.
- Whether S5 leaves a25.

## Not checked

- B is not built, and HC cannot simulate a lookup layer. Its two claimed
  answers, the method default and the stale read, are reasoned from
  `EvaluationScope.call`.
- Whether any code relies on today's stale read: a default that keeps answering
  after the body writes that name into a mutable argument.
- A's failure for mutable arguments is reasoned, not measured.
- Mutable arguments with inherited defaults, and bound methods.
