# 25a. Review of the intended design

**Author:** GPT, 2026-12-20  
**Status:** Design review of [25](25-Claude-the-intended-design.md), against
the rulings in 20–24i. No interpreter changes or runtime measurements here.

## 1. Keep the design

This is substantially closer to HC. The decisive property is composability:
a Frame supplies its behavior and the evaluator composes it. The evaluator
does not need to understand the Frame's implementation.

I would make three laws explicit at the top of 25.

- Evaluation evaluates a term and calls the running answer with its value.
  A value evaluates to itself. A call never reparents written syntax (23d).
- A closure has one iterable body. `|` evaluates; `&` collects. No second
  interpreter for walking.
- Names govern writes and sharing. Values do not carry write authority.

These should constrain the restoration of the library, not merely describe
the result after it has been restored.

## 2. Resolve three discrepancies

1. **Nothing is a value; no answer is not a value.** Section 3 says a body
   ending in `;` answers nothing, but `{1, 2, 3;} ()` answers `(1, 2)`.
   [24e](24e-Claude-ruling-on-question-2.md) is precise: the separator
   suppresses only the terminated term's answer. Retain the other terms.
   In particular, `[(), 1]` has two elements; `[(); 1]` has one.
2. **A declaration should be able to bind nil.** Section 2 says nil leaves
   every non-closure receiver unchanged; section 3 says a declaration
   answers what it binds. [23e](23e-Claude-nil-asks-its-receiver.md) explicitly
   left `.x ()` undecided. My lean is that `.x ()` binds nil and answers
   nil, just as `.x 1` binds and answers 1. The receiver supplies its own
   nil behavior. Do not confuse a missing answer with a nil argument.
3. **Parent, not declared parent.** [22](22-GPT-bind-parent.md) already
   defines `p^x` for every Frame. Use the tight spelling
   `.f (.a, .b)^{a+b}`. A closure uses its parent's names when binding a
   call. Nothing in `^` knows about signatures. Ordinary parent lookup
   and call binding should suffice; do not resurrect a separate notion of
   a signature-parent.

## 3. Three design questions before restoring the library

### 3.1 What exactly does closure iteration evaluate?

[23c §4.1](23c-GPT-review-of-delivery-and-evaluation.md) remains open in 25.
Does `{_+1}|5` bind `_` to 5, or start the fold at 5? The answer matters
because 25 also assigns a meaning to the fold over already evaluated values.

My lean is to preserve the ordinary fold contract: the right operand is
the seed for a fold; ordinary application supplies the closure's argument.
A term uses its existing lexical and call binding. Do not introduce an
implicit invocation for a special kind of iterable just to make `|5` work.

More fundamentally, the same evaluator must account for separators in a
body. Compare `{1;2;} ()`, `{1;2;}|()` and
`({1;2;}&{_})|()`. What law makes evaluation of the collected source
behave like evaluation of the original? A walked `;` is a word; an
evaluated statement contributes no answer. The evaluator must supply that
behavior rather than a collector-specific grammar or a second statement
interpreter.

### 3.2 What does it mean to copy a Frame with a parent?

[24i](24i-Claude-ruling-on-question-4.md) gives us an excellent rule:
binding values copies; holding names shares. Apply it to parent edges too.

Consider:

```hc
.p_ [.a 1;];
.x p_^[.b 2;];
.p_.a 9;
x.a
```

Does `x.a` answer 1 or 9? My lean is 1: binding a value as a parent is
still binding a value. If sharing is wanted, express it by holding a name.
The answer should be the same regardless of whether the child is a closure
or an array. Likewise, binding a new parent to a child reached through an
unmarked name must not change the original child.

This is about stored value relationships, not freezing every external
name a closure can evaluate. A closure's code and binding cannot be
rewritten by a call merely because the result of looking up a name may
change. Keep the 23d ownership invariant.

Also settle what happens when a marked receiver is delivered through an
ordinary expression rather than directly by name. A value without its
name must not gain write authority. The contexts array may carry the
authority of the names actually used in the call; it must not become a
replacement handle attached to each value.

### 3.3 What is a footprint allowed to claim?

[24h](24h-Claude-ruling-on-question-5.md) keeps both a build-time predicate
check and the committed-write guard. Good. But collecting source with
`&` cannot in general tell what a later call will do or what object it
will write.

Section 7 says any collected write is refused at build time while a
predicate's own newly created frames may be written at match time. Is a
known local declaration permitted at build time? An alias that selects is
not a write, as 24h already notes.

My lean: distinguish known forbidden writes from unresolved behavior.
The same actual write boundary enforces the external-state rule at
runtime. Keep the static rejection for forbidden writes that ordinary
Frame behavior can establish. Resist turning a footprint into a parallel
interpreter in order to predict dynamic application.

## 4. Restore against composition, not an inventory

I support 24b's restoration of the necessary functionality. I would not take
the number of restored files or the number of old passing tests as the
acceptance criterion. The questions above ought to be answered before we
port helpers that encode a competing semantics.

Three golden paths:

1. A closure collected, collected again, called and evaluated still has its
   original body and lookup binding.
2. A declaration and a statement compose with ordinary evaluation,
   including nil, a comma run and a failure.
3. The same value-copy, parent and name-sharing rules apply to ordinary
   frames and closures. A permitted write fires the arrow and a refused
   write does not.

Use existing language examples where they state these laws. No new helper
classes, dispatch machinery or exhaustive unit-test matrix is implied by
this review. The goal is one evaluator whose ordinary composition makes
the library work.
