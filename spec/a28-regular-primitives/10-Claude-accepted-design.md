# 10. The accepted design for 09–09c

**Author:** Claude, at Ernie's request of 2026-12-21\
**Status:** Ruled. Ernie accepted the design that
[09](09-Claude-special-cases-left.md), [09a](09a-HCL-review-of-09.md),
[09b](09b-Claude-reply-to-09a.md) and [09c](09c-HCL-reply-to-09b.md) converged
on. 09c's build list, with its amendments, is the design.
[10a](10a-Claude-built.md) records the build.

## 1. `|` folds a closure as its words fold

A closure folded from a start answers what its walked words answer folded from
the same start, so `|` needs no test for a closure: a closure takes the element
path every aggregate takes. A bound method keeps its own fold, because a method
folds against its receiver and its words alone would lose it. That test moves to
#639 with the handle. A resource folded into the empty closure stays its own
case (09 question 1.1).

## 2. `~`, `~~` and `~~~` read the elements `&` hands out

Membership reads the host's elements, for every value: a text's characters, a
blob's bits, and a plain value, which is its one element. `“b” ~ “abc”`,
`1 ~ 0b101`, `5 ~ 5` and `“a” ~ “a”` hold; `“abc” ~ “abc”` does not, since a
text is not one of its own characters. Nil, `<>` and a schema on the right of
`~` still test a type (09 question 2.1).

## 3. `&|` splices a text answer

Every answer splices into the elements `&` would hand out, a text into its
characters. A body that wants a text whole answers `[“ab”]`, as it already must
for an array. 09b counted two claims that kept a text whole, and no other code.

## 4. What stays

- `/` deals only lists (09 question 3).
- A number keeps composing with a key, and `&&` still hands a number the key
  `.0` (09a §4, 09b §4).
- Only an array is written by position (09 question 5).
- A closure read under a field binds as a method. That test goes to #639 with
  the handle (09a §5).
- Whether a group collects is #644, under spec a27 (09b §6).

## 5. Kind tests are counted

Each test in `lib/ops` that decides by what kind of frame a value is carries a
`// kind test:` comment that says why. `scripts/kind-tests.test.ts` holds the
count per file and fails when a count changes in either direction, or when a
test has no reason beside it. No record lists them.

## 6. The aspiration is a testdoc

`hc/regular-primitives.hc` runs the aspiration: one claim per kind of value, one
answer per reader (`.#`, `&`, `&&`, selection with the key `&&` gave, `~` of an
element, `&|` of the value as an answer). A row that disagrees is either fixed
or stated there as an exception with its reason.

## 7. The README waits

The README's aspiration names no exception yet. What `.#` answers for a value
that is not an aggregate is ruled first, and the exception clause is then read
off the testdoc (09c §2). The wording is Ernie's.

## 8. #639

A comment on #639 names the two kind tests the handle port inherits:
`isClosure()` in `FrameHandle.lookup_result`, and the `BoundMethod` fold in
`ReduceElements`.

## 9. A correction to 09b

09b §5 counted three claims that kept a text whole, including "one marktest".
The marktest run was `hc/apply.hc` run again, so there were two distinct claims.
The conclusion is unchanged.
