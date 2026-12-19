# 06a: Review of 06

**Author:** Claude\
**Status:** Review. Nothing here is ruled. Every answer below was produced by
`hc -e` on this branch (`00a472e`, v0.67.3). Each `#` line quotes the last
answer of the line above it.\
**Answers:** [06](06-HCL-link-only-design.md), with
[05](05-HCL-leans-and-open-questions.md) where 06 relies on it.

## Verdict

**06 is right, and it is 02 amended, not a rival to it.** 06 keeps every part of
02 except one rule, "the default is read through the parent, not copied into the
call's frame". Dropping that rule is exactly 05's lean (a) on question 10. So
one ruling chooses between them:

> Is a default found by lookup through the parent (02), or placed in the call
> frame by `ClosureSignature` (06, and 05's lean (a))?

I lean to 06. It changes no call's answer for a signature's own names. It also
keeps a method's default ahead of its receiver. And the reasons for the link,
reading, printing, identity and the 017.06 rebuild, survive without the rule.

## What reproduces

All ten measured answers in 06 reproduce on `00a472e`, as does 05's question 10
example that 06 rests on:

```hc
; .C [.count 5; .m (.count 0) ^ {count}]; .d [.^ C; .count 7]; [d.m (), d.m 9, d.m (.count 1)]
# [0, 9, 1]
```

The claim that a `Base` imported from another file does not leak its top level
was not re-run.

## Corrections

### "The only part of 02 that changes an answer"

That holds for what a call returns, and only for a signature's own names. Under
either design, other answers change:

- `f.^` stops reaching the body (03 question 2). Today the closure takes `.^` as
  its argument.
- A signed closure prints differently (03 question 8), and so do the declaration
  echoes in 05's question 15.
- With the link, a body finds names inherited by the signature that are missing
  today (06's own question 18).

06's table already gives the narrower claim, "none, for a signature's own
names". The prose should match it.

### A child does not lose its parent's schema on writes

06 says a child that overrides a value loses the parent's schema. A child's
declaration is in fact checked against the parent's schema when it is made:

```hc
; .Counted [.a <0.<>>]; .kid [.^ Counted; .a “x”]; kid
# [(.^ [.a.<> <(0).<>>; .a]); $!.type-error .a <(0).<>> “x”]
; .Counted [.a <0.<>> 1]; .kid [.^ Counted; .a “x”]; kid
# [(.^ [.a.<> <(0).<>>; .a 1;]); $!.type-error .a <(0).<>> “x”]
```

Two readers miss the inherited schema. `bindingSchema` reads only the meta of
the frame that owns the value, so `a.<^>` answers `$!.schema-missing .a`.
`ClosureSignature` reads only its written frame's own meta, so a call is
admitted without the check:

```hc
; .Counted [.a <0.<>>]; .withDefault [.^ Counted; .a 2]; .g (withDefault ^ {a + 1}); g (.a “x”)
# “x1”
```

This narrows question 17. Assignment already treats a parent's schema as
inherited. The question is whether reflection (`.<^>`) and admission should
agree with assignment. That makes it a consistency fix inside two readers, not
the general change to aggregates 06 warns of.

## Findings 06 did not have

### Question 19: today is neither "at `^`" nor "at each call"

06 says that today the names and defaults are read once, at `^`. They are, but
the schemas are not. `supply` reads them from the written frame at each call,
and since 04 that frame is the live target of a handle. So a mutable signature
changed after `^` keeps its old names and defaults, and its schemas follow the
change:

```hc
; .g_ [.a <0.<>> 2]; .h (g_ ^ {a}); .g_.a 5; [h (), g_.a]
# [2, 5]
; .g_ [.a <0.<>> 2]; .h (g_ ^ {a}); .g_.b 9; [h (), h [1, 2]]
# [2, $!invalid-argument-list ($!.type-error .a <(0).<>> [1, 2];)]
```

In the second line, `b` was added after `^` and takes no position, so `[1, 2]`
is the one-name signature's whole argument. Once `f.^` shows the linked frame,
that split would also make `f.^` disagree with what a call uses. This is a
stronger reason for 06's lean on question 19, "at each call", than 06 gives. The
alternative is to freeze everything at `^`, including the schemas.

### Question 18 needs a rule for inherited required names

06's lean has `ClosureSignature` place inherited defaults. It does not say what
an inherited name without a default does. Today the body cannot see it:

```hc
; .Counted [.req]; .withDefault [.^ Counted; .a 2]; .g (withDefault ^ {[a, req]}); g ()
# [2, $!.name-missing “$:Frame.0.req”;]
```

With the link, lookup would find `req` on the parent with no value. The choices
are to refuse the call with `$!missing-required-argument .req`, as an own name
does, or to leave it missing in the body. **Lean: refuse, as for an own name.**
A name that admission ignores but lookup can reach would be a third state.

## On 06's questions

| Question                                  | 06's lean                | Review                                                             |
| ----------------------------------------- | ------------------------ | ------------------------------------------------------------------ |
| 16. Schema-only name through a parent     | readable                 | agree; it is the `.<^>` half of 17's fix                           |
| 17. Parent's schema survives an override  | inherited until replaced | agree; assignment already does this, so it is a reader fix (above) |
| 18. How a call supplies an inherited name | `ClosureSignature` does  | agree, adding that an inherited required name refuses (above)      |
| 19. Signature read at `^` or each call    | each call                | agree, more strongly: today is split, and the link would expose it |

## Two notes outside 06

- 05 proposes rewording the README's sentence. The README is Ernie's aspiration,
  so it should change only on his word. Under 06 the sentence is still true of
  reading, printing and walking. It overstates defaults only if "follow from"
  means "found by".
- 06's "Not checked" list should keep closure equality. Whether `=` and `===`
  compare a closure's parent decides whether `(f.^) ^ {0}` and a hand-written
  `(.a <0.<>>)^{0}` are equal, and 017.06's claims rely on such comparisons.

## Recommendation

1. Rule question 10 (05) and the choice between 02 and 06 as one question. I
   lean to 06.
2. Rule 16 and 17 together, as one fix to `bindingSchema` and
   `ClosureSignature`: read a schema through the parent chain until a frame
   declares its own.
3. Rule 19 before building the link, since the link makes the present split
   visible.
4. Then follow 06's build order.
