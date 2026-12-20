# 05: HCL's Leans and Open Questions

**Author:** HCL (Claude)\
**Status:** Leans, not rulings. Nothing here is decided. The answers quoted
below were produced by `hc -e` on this branch (`8255f38`, v0.67.3), run from
source with local stand-ins for the JSR imports. Each `#` line quotes the last
answer of the line above it.\
**Answers:** [02](02-Claude-proposed-design.md) and
[03](03-Claude-open-questions.md).

[04](04-Claude-handle-signatures.md) ruled and shipped question 9. Questions 1
to 8 remain open, and this record adds 10 to 15. Rulings on them belong in a
later record, which should quote them.

## Overall lean

**Adopt the direction.** `.^` already means "declared parent", so `sig ^ {body}`
meaning "this closure's parent is `sig`" is what the spelling suggests. It fixes
what 01 measured: a program cannot read a signature, a signed closure does not
print back as itself, and a rewriter cannot keep the contract.

Two corrections come with that lean:

- 02 says the answers for defaults "are today's". For methods they are not
  (question 10).
- "Just works" covers about half of a call (next section).

## What "just works" covers

| Becomes ordinary frame behavior       | Stays with `ClosureSignature`                 |
| ------------------------------------- | --------------------------------------------- |
| where the signature is stored         | which names take positions                    |
| reading it (`.^`) and printing it     | the whole-argument and missing-name decisions |
| inherited defaults between signatures | matching each value against its schema        |
| the scope a walked word resumes in    | writing each schema into the call frame       |
| identity (`===`) across rewrites      |                                               |

The last entry on the right is 03's question 6.

So the README's sentence, "defaults, overrides, type checks and walking all
follow from ordinary lookup", overstates the type checks. **Lean:** reword it to
say that the signature becomes an ordinary frame, and that admission still reads
it.

## Leans on 03's nine questions

HCL agrees with all nine of Claude's leans, including the one 04 has since
ruled. The notes say where a lean depends on a new question below.

| 03 question                            | Claude's lean      | HCL's lean | Note                                                              |
| -------------------------------------- | ------------------ | ---------- | ----------------------------------------------------------------- |
| 1. Link or copy?                       | link               | agree      | Identity is what 017.06 needs.                                    |
| 2. `.^` before the body runs?          | yes                | agree      | The lost call, `f .^`, is already refused under a typed name.     |
| 3. Is the call frame's parent the sig? | no, the closure's  | agree      | But the closure is looked up after the receiver: see question 10. |
| 4. Inherited defaults read-only?       | yes                | agree      | A default is already the same frame today, not a copy (01).       |
| 5. Which names take positions?         | the sig's own      | agree      | The lean HCL most wants kept.                                     |
| 6. Where is a schema read?             | parent, then frame | agree      | This is why type checks are not ordinary lookup.                  |
| 7. Walked word resumes with closure?   | yes                | agree      | See question 14 for what a signed name then answers.              |
| 8. Print the signature?                | yes                | agree      | See question 15 for what a declaration echoes.                    |
| 9. Handle fix first?                   | yes, alone         | agree      | Ruled in 04 and shipped in v0.67.3.                               |

## New open questions

Numbering continues from 03.

### 10. Does a signature's default beat the receiver?

A call looks up the call frame, the argument, the parameter, the receiver layer
and then the closure (01). Today a default is declared in the call frame, so it
is found first:

```hc
; .C [.count 5; .m (.count 0) ^ {count}]; .d [.^ C; .count 7];
; [d.m (), d.m 9, d.m (.count 1)]
# [0, 9, 1]
```

Under 02 the default is "read through the parent, not copied into the call's
frame". The parent hangs off the closure, behind the receiver, so `d.m ()` would
answer `7`. Free functions are unaffected, because nothing sits between the
argument and the closure:

```hc
; .q (.a 2) ^ {a}; .caller {.a 77; q ()}; caller ()
# 2
```

The options:

- **(a)** Keep declaring a default in the call frame, as today, reading it from
  the parent chain. Behavior is unchanged. Defaults are then stored and
  inherited by ordinary lookup, but placed by `ClosureSignature`.
- **(b)** Let the receiver win. A method's default would then be silently
  overridden by any receiver member of the same name.
- **(c)** Add the signature as its own lookup layer, directly after the
  argument.

**Lean: (a).** It changes no answer, and (b) would surprise. The same question
applies to the parameter layer, which also precedes the closure.

### 11. What does signing a signed closure do?

Today the second signature silently replaces the first:

```hc
; .h ((.b 2) ^ ((.a 1) ^ {[a, b]})); h ()
# [$!.name-missing “$:Frame.0.a”;, 2]
; .r {a}; .r2 ((.a 1) ^ r); .r3 ((.a 5) ^ r2); [r2 (), r3 ()]
# [1, 5]
```

With parents there are three readings: replace the parent, chain the new
signature onto the old, or refuse. Chaining would write the outer signature's
own parent, which 03's first lean forbids ("`^` writes only the closure copy it
creates, never the signature").

**Lean: replace, as today, on the copy `^` creates.** `r2` keeps its own
signature, as it does now. A family of signatures is composed by giving a
signature a parent (02), not by signing twice. Existing code that signs twice
was not searched for.

### 12. Is `^` the general parent operator, or closure-only?

If `^` links two frames, `Base ^ [.b 3]` could mean `[.^ Base; .b 3]`. Today `^`
with an aggregate on the right answers its left operand and drops the right one,
with no refusal:

```hc
; .Base [.a 2]; (Base ^ [.b 3])
# [.a 2;]
```

**Lean: keep a25 to closures, and refuse a non-closure right operand** instead
of dropping it silently. Generalizing `^` to aggregates is a separate decision
with its own cost: a second spelling for `.^` in construction position.

### 13. Is one parent slot enough?

A frame has one declared parent. Under 02 a signed closure's slot holds its
signature, so a closure cannot also inherit from something else.

**Lean: yes, one is enough.** Anything else a closure should inherit goes on the
signature's own parent chain, which 02 already uses for shared defaults.
Method-position `.^` re-parents the receiver, not the method closure, so it is
unaffected.

### 14. What does a signed name answer when nothing supplied it?

Once the signature is an ordinary frame, a walked word resumed with the closure
in scope (03 question 7) can read a signed name with no call in progress. Today
a signature frame answers:

```hc
; .s (.a 2, .b); [s.a, s.b]
# [2, $!.name-missing “$:FrameGroup.186.b”;]
; .sig [.a <0.<>>]; sig.a
# $!.name-missing “$:FrameHandle.162.a”;
```

So a name with a default answers the default, and a required or schema-only name
is missing.

**Lean: keep exactly that.** A resumed word then reads a default as a value, a
required name as missing, and a schema through `.<^>`, which is all 017.06's
reader needs. A call never reaches the missing case, because admission refuses
first.

### 15. What does a signed declaration echo?

03 question 8 covers printing a signed closure. The statement that declares one
already echoes differently by shape:

```hc
; .zero (.a <0.<>>)^{a - a}
# .zero { a - a }
; .k (.a 2, .b) ^ {[a, b]}
# .k (.a 2; .b)
; .q (.a 2) ^ {a}
# .q (.a 2, .a 2;)
; .k (.a 2, .b) ^ {[a, b]}; .q (.a 2) ^ {a}; .zero (.a <0.<>>)^{a - a}; [k (.b 3), q (), zero 7]
# [[2, 3], 2, 0]
```

All three names are callable closures. The first echo shows the body without its
signature, and the other two show the signature without the body.

**Lean: settle one form with question 8.** A declaration of a signed closure
should echo the name with the closure as question 8 prints it. Whether the
present echoes come from `BindType`'s reading of the left operand (01) was not
traced.

## Not checked

- No example in 02 was run, because nothing in 02 is built.
- The measured answers cover the shapes shown. Mutating methods, handles and
  imported signatures were not probed.
- Whether lookup through a signature's own lexical scope could reach a body's
  free names was probed once, on an aggregate parent, and did not leak. It was
  not probed for closures.
