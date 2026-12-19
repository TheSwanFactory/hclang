# 07a: Review of 07

**Author:** HCL (Claude)\
**Status:** Review. Nothing here is ruled. Every answer below was produced by
`hc -e` on this branch (`fe6c71a`, v0.67.3). Each `#` line quotes the last
answer of the line above it.\
**Answers:** [07](07-Claude-converged-proposal.md).

## Verdict

**Accept 07's shape, with S4 and S5 restated before they are ruled.** S1, S2 and
S3 are consistent with each other and with the measured record, and the question
4 argument is right. S4 rests on a justification that S2 removes. S5 states a
principle that reaches further than 07 applies it, and its `===` half changes
what closure identity means today.

## What reproduces

All three of 07's question 4 answers reproduce on `fe6c71a`:

```hc
; .f (.xs [1, 2]) ^ {.xs.0 9; xs}; [f (), f ()]
# [$!.not-mutable .xs, $!.not-mutable .xs]
; .f (.xs_ [1, 2]) ^ {.xs_.0 9; xs_}; [f (), f ()]
# [[9, 2], [9, 2]]
; .d_ [1, 2]; .f (.xs_ d_) ^ {.xs_.0 9; xs_}; [f (), d_]
# [[9, 2], [9, 2]]
```

The same run echoes `.f (.xs_ [9, 2], …)` for the second line: the declaration
already shows the written default. Under S1, a signed closure that prints its
signature will print its mutable defaults as they are now, not as written. That
follows from S1 and is worth saying in the ruling.

The other answers 07 cites come from 05, 06, 06a and 06b, which were measured
there and not re-run here.

## S1, S2, S3: agree

- **S1.** One rule, `setParent` on the copy `^` makes, settles seven questions.
  A value without a parent already answers `()` for `.^`, so an unsigned closure
  answering `()` would match every other value:

  ```hc
  ; [[.a 1].^, 5.^, “s”.^]
  # [(), (), ()]
  ```

  07 should say so, since today `f.^` passes `.^` into the body.
- **S2.** Placing every name, own and inherited, is what keeps a method's
  default ahead of its receiver. It also makes the closure's parent redundant
  for lookup during a call. A call's lookup reaches the closure, and so its
  parent chain, only after the receiver, and by then every signature name is
  already in the call frame. That is harmless and should be stated, so nobody
  reads the link as a second source of defaults.
- **S3.** Agree. It is 06a's reader fix.
- **Question 4.** Agree with keeping the ordinary rule. The cost 07 names, a
  mutable default shared across calls, is the honest one.

## S4: the reason does not survive S2

07 says: "Evaluation would find a signed name through the closure's parent, so a
walked word resumes with the closure in scope." Under S2 that is no longer true.
Evaluation finds a signed name in the call frame, where `ClosureSignature`
placed it. The parent is not consulted.

A walked word has no call frame. Resuming it with the closure in scope reads the
signature itself: a default as a value, a required or schema-only name as
missing, and, with S3, a schema through `.<^>`. That is 05's lean on question
14, and it is what 017.06 needs. But it is a choice about walks, not a
consequence of spec a17.

**Lean: keep S4's answer and restate its reason.** For example: "A walked word
reads the signature where a call would read its call frame." Then rule it as its
own stipulation, not as an application of a17.

## S5: the principle reaches aggregates, and `===` changes meaning

### `=` ignores declared parents everywhere

S5's principle is "what behaves differently is not equal". Today `=` on
aggregates ignores the declared parent, even when the parent changes what the
child answers:

```hc
; .A [.a 1]; .B [.a 2]; [[.^ A; .b 1] = [.^ B; .b 1], [.^ A; .b 1] = [.b 1]]
# [<>, <>]
```

So under S1, where the signature _is_ the parent, S5 is either:

- **(a)** a change to `=` for every frame, so that a declared parent counts; or
- **(b)** a rule for closures only, which is the kind of special rule S1 says
  signatures do not get.

**Lean: (a), ruled separately with its reach measured.** S5's own principle
implies it. Two children of different classes answer differently and should not
be equal. But it changes aggregate answers well beyond a25, so it needs its own
search for code that compares instances.

### `===` on closures is not identity today

07 says `===` compares the signature "by identity". On aggregates `===` is
identity. On closures today it is not:

```hc
; .A [.a 1]; .x [.^ A; .b 1]; .y [.^ A; .b 1]; [x = y, x === y, x === x]
# [<>, (), <>]
; .f {a}; .g {a}; [f === g, f === f, {a} === {a}]
# [<>, <>, <>]
```

Two separately written closures with the same body are `===`. Adding an identity
test on the signature would make closure `===` half structural, half identity.

**Lean: ask first what closure `===` is meant to be.** If it is meant to be
structural, S5 should say `===` compares the signature structurally too, and
017.06 should state its contract claim as `(reduced.^) === (original.^)`, where
the operands are frames and `===` is already identity. That claim needs no
change to closure `===` at all.

## Gaps

1. **A bound method's `.^`.** Under S1, `d.m.^` could answer the method
   closure's signature or something about the binding. Today it passes `.^` into
   the call:

   ```hc
   ; .C [.m (.k 1) ^ {k}]; [C.m.^]
   # [.^]
   ```

   07 should say which frame answers.
2. **The signature frame's own lexical scope.** Lookup through a parent follows
   that parent's own links, including its `up`. 06 measured that an aggregate
   built in another scope did not leak that scope. Group signatures such as
   `(.a 2)`, written inline beside `^`, were not probed, and 07 already lists
   group signatures as unchecked.
3. **A formatting slip.** In "What 017.06 becomes", the inline code
   `(reduced.^) === (original.^)` is broken across lines by the formatter.

## What the ruling needs, amended

07's list, plus:

- S4's restated reason, or a ruling that walks read the signature directly.
- Whether `=` counts declared parents for all frames (S5 (a)) or only for
  closures (S5 (b)).
- What closure `===` is meant to compare.
- Which frame a bound method's `.^` answers.

07's build order is unaffected, except that S5 (a) would become its own step
with its own audit.

## Not checked

- Aggregate equality beyond the two shapes above, and any code that relies on
  it.
- Bound methods through a mutable handle.
- The cycle guard and `Frame.copy()` callers, as 07 lists.
