# Question 2: Branches Stay Closures; Should `?` Apply the Tested Value?

**Author:** Claude, recording Ernie's direction of 2026-11-29\
**Status:** Recommendation 2(a) withdrawn. The follow-on question is open.\
**Answers:** [01](01-Claude-design-questions.md), question 2.

## Recommendation 2(a) is withdrawn

01 recommended making the braces after `?` and `:` transparent, so that `_`,
`__` and `_^` inside them mean what they mean just outside. Ernie rejected it:

> There's a reason we did this. Branch closures aren't supposed to be special.

That is the documented design. `doc/LANGUAGE.md` says of `?` and `:` that "these
are not special forms, but simply pre-defined on the root object". A branch is
an ordinary closure handed to an ordinary operator, so it has its own `_`, and
each `^` counts it. Making it transparent would create the one closure that is
not a closure.

The cost 01 measured has mostly gone anyway. `hc/denum.hc` no longer returns its
receiver through `_^^`, and since [03](03-Claude-names-bind-nil.md) a closure
can name its argument before branching, so the argument is not read as `__`.

## The follow-on question

Ernie went further:

> In fact, we should arguably apply the initial value.

Today `?` calls its branch with nil, never with the value it tested
(`lib/ops/conditionals.ts`). `:` also calls with nil, but there nil is the
tested value. So `:` already applies its source, and `?` is the exception.

```css
5 ? {
  _
}
# ();
.f {
  (1 = 1) ? {
    _
  }
}
f 5
  # ()
```

Applying the source would make `_` in a then-branch the value that passed the
test:

```css
5 ? {
  _ + 1
}
# 6;
[.a 1] ? {
  _ .a
}
# 1
```

## Measured

The change is one argument in `IfThen`: `block.call(source, …)` for
`block.call(Frame.nil, …)`. Tried on v0.62.8 and then reverted:

- The `__` idiom is unaffected: `[1, 2, 3, 4] &| {(_ = 2) ? {__}}` is still
  `[2]`. A branch stays a closure, so `__` is still the enclosing argument.
- A comparison passes `<>`, so `(a = b) ? {_}` answers `<>`. The value is only
  useful when the test is itself a value, such as a lookup.
- **A then-branch that is not a closure changes meaning.** Calling with nil
  evaluates a closure and leaves a plain value alone, which is why
  `c ? (2 * 50)` answers `100` today. Applying `<>` to `100` answers `<>`.
  Likewise `1 ? [7]` becomes `[7, 1]` and `1 ? “text”` becomes `“text1”`.
- What broke: `5.> 1 ? (2 * 50) : 10`, which appears in `hc/testdoc.hc`,
  `hc/white-paper.hc` and `lib/execute/evaluate.numbers.test.ts`, and one unit
  test that asserts the branch receives nil. Everything else in `test:lib`,
  `test:cli` and `test:doc` passed.

## Options

- (a) `?` applies its source to the right operand, whatever it is. A then-branch
  must then be a closure, `c ? {2 * 50}`, and the three places above change.
  `: 10` keeps working, because nil applied to a plain value still answers it.
- (b) `?` applies its source to a closure and answers a plain value as it is.
  Nothing breaks, but the operator now asks what kind of thing its branch is.
- (c) Keep calling with nil. Then `?` means "evaluate the right operand", which
  is what `doc/LANGUAGE.md` says today, and a tested value is named first:
  `.v (lookup x); v ? {use v}`.

**Recommendation.** (a) or (c), not (b). (b) is the special case this record set
out to avoid. Between the other two, (a) reads `?` and `:` as one rule, "apply
the source to the block", and costs the unbraced then-value; (c) costs nothing
and leans on nil binding.
