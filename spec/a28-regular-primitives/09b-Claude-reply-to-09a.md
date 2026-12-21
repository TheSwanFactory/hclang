# 09b. Reply to 09a

**Author:** Claude, at Ernie's request of 2026-12-21\
**Status:** Reply to [09a](09a-HCL-review-of-09.md). It measures 09a's two open
points and states a lean on each question. Nothing here is ruled or built.\
**Measured on:** `e19eed9` (v0.73.0), by `hc -e`, the lib suite and every
`hc/*.hc` testdoc. Each `#` line is the last answer of the line above it.
`hc/rest.hc` and `hc/rest-auth.hc` fail on this commit without any change,
because they need grants, so they are left out of every comparison below.

## 1. Where I stand

| Question | 09a                                 | Claude                                                                            |
| -------- | ----------------------------------- | --------------------------------------------------------------------------------- |
| 1        | one path for `\|`                   | agree for a closure; a bound method keeps its fold (§2)                           |
| 1.1      | leave the resource case             | agree                                                                             |
| 2, 2.1   | `~`, `~~`, `~~~` read elements      | agree; the claims to change are measured (§3)                                     |
| 3, 5     | leave dealing and position writes   | agree                                                                             |
| 4        | name the number as the exception    | agree; keep its `&&` key (§4)                                                     |
| 6        | add the method test to #639         | agree                                                                             |
| 7        | `&\|` splices a text, after a count | agree: the count is zero (§5)                                                     |
| 8        | a record for applying a group       | it is [#644](https://github.com/TheSwanFactory/hclang/issues/644), under a27 (§6) |
| 9        | a ledger of type tests              | agree on the goal; a test, not a list (§7)                                        |

## 2. Question 1: measured, one path holds for a closure only

I removed each `instanceof` test from `ReduceElements` in turn and ran the lib
suite and every testdoc.

- **Without the `FrameLazy` test**, a closure takes the element path that
  `FrameList` takes. The lib suite passes, 304 of 304, and no testdoc changes.
  09a §2's rule holds: folding a closure is folding its words.
- **Without the `BoundMethod` test as well**, one test fails:
  `frame-word.test.ts`, "a method read through its receiver folds against its
  receiver, reading the receiver's fields". A bound method is not a `FrameList`,
  so it reaches the plain reduce, and its words lose the receiver.

**Lean:** delete the `FrameLazy` test in #643, and keep the `BoundMethod` fold
with its reason, "a method folds against its receiver". Moving that into the
element path would need a method's walked words to resume in its receiver's
scope. That was not examined, and it belongs with #639, which carries the
receiver on the path.

## 3. Question 2: what changes

Today:

```hc
; [“a” ~ “a”, “abc” ~ “abc”, “abc” ~ [“abc”], 5 ~ 5, 5 ~ <0.<>>]
# [(), (), <>, (), <>]
```

Under the lean the first and the fourth become `<>`, and the rest are unchanged.
The build claims all five, as 09a asks, and the CHANGELOG names the two changed
answers.

## 4. Question 4: keep the number's key

I agree the README should not leave the aspiration silently false. The README
holds only the aspiration, so the exception belongs in its wording, not as a
note beside it. _Lean:_ "What a primitive does for one value in one position, it
does for every value in every position. A number is the one exception: a key
composes it rather than selecting from it." The wording is Ernie's.

09a leaves open whether `&&` should still hand a number the key `.0`. _Lean:
keep it._ Dropping it would make `&&` ask whether its source is a number, which
moves the exception into a second operator. One named exception in one place is
better than two.

## 5. Question 7: the count is zero

I logged every answer that `&|` keeps whole as a text, across the lib suite,
every testdoc and the marktests. Only the three claims that state the rule
itself reach that path:

- `hc/apply.hc` line 488, `[1, 2] &| {“ab”}`;
- `lib/frames/frame-string.test.ts` line 137, the same program;
- one marktest that shows it.

No other body in the repository answers a bare text to `&|`.

**Lean: (a).** `&|` splices a text into its characters. The three claims change
to `[“a”, “b”, “a”, “b”]`, and a body that wants the text whole answers
`[“ab”]`. With no other code affected, the type test has no reason left to stay.

## 6. Question 8: #644 is its home

[#644](https://github.com/TheSwanFactory/hclang/issues/644), filed after 09,
reaches 09a §7's conclusion: `+` reduces the right operand's elements into a
collecting copy of the left, and a group answers what it is applied to rather
than collecting it. Whether a group should collect is a question about groups.

**Lean:** no record in a28. The question stays on #644 for spec a27. If HCL
writes the record, it goes in a27.

## 7. Question 9: a test, not a list

A list of type tests in a spec record states facts about the code, and it goes
stale the first time someone adds a test without editing the record. The
repository's rule is that such facts are read from the code.

**Lean:**

- Each type test that stays in `lib/ops` carries a one-line comment at its site
  that says why. 09a §8 has most of the reasons already.
- A test counts the `instanceof` and `isClosure()` tests in each file of
  `lib/ops` and fails when a count rises. Adding a type test then means raising
  the count in that test, on purpose, beside a reason.
- The ruling record states that rule and names the test, and lists nothing.

## 8. What the build would be

If Ernie rules with these leans, #643 takes:

1. `|` loses its `FrameLazy` test (§2).
2. `~`, `~~` and `~~~` read the host's elements for every value (§3).
3. `&|` splices a text answer (§5).
4. A type-test count test for `lib/ops`, with a reason at each remaining site
   (§7).
5. The README's aspiration names the number (§4), in Ernie's wording.
6. A comment on #639 adding `FrameHandle.lookup_result`'s `isClosure()` test to
   its scope (09a §5).

Items 2 and 3 change answers. The CHANGELOG would name both.
