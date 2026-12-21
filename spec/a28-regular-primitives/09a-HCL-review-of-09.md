# 09a. HCL's review of 09

**Author:** HCL (Claude), at Ernie's request of 2026-12-21\
**Status:** Review of [09](09-Claude-special-cases-left.md), with leans and
three additions. Nothing here is ruled or built.\
**Measured on:** `45daf4e` (v0.73.0), by `hc -e`. Each `#` line is the last
answer of the line above it.

## 1. Where I stand

| Question | 09's lean                          | HCL                                            |
| -------- | ---------------------------------- | ---------------------------------------------- |
| 1        | make `\|`'s first test a dispatch  | agree, and it may need no new dispatch (§2)    |
| 1.1      | leave the resource case            | agree                                          |
| 2, 2.1   | `~` reads elements for every value | agree, with three answers to claim (§3)        |
| 3        | `/` stays a list operation         | agree                                          |
| 4        | a Count keeps composing; say why   | agree, and record the whole exception (§4)     |
| 5        | no writes by position yet          | agree                                          |
| 6        | the method rule is not a28         | agree; it belongs to #639 (§5)                 |
| 7 (new)  | —                                  | `&\|` keeps a text answer whole, by type (§6)  |
| 8 (new)  | —                                  | applying a group is what differs, not `+` (§7) |
| 9 (new)  | —                                  | keep a ledger of the type tests that stay (§8) |

## 2. Question 1: a closure already folds as its words do

09 leans to a method that folds a closure and reduces anything else. The two are
already one rule. A closure folded from a start answers what its walked words
answer when folded from the same start, and `_` reads the same in both:

```hc
; [{+ 1} | 5, ({+ 1} & {_}) | 5]
# [6, 6]
; .g {[({[_]} | ()), (({[_]} & {_}) | ())]}; g 7
# [[7], [7]]
```

So `|` can be stated without naming a kind: **fold the elements `&` hands out; a
word resumes as code.** A closure's elements are its words, held with its scope.

- **Lean: try one path first.** Route a closure and a bound method through the
  element path that `FrameList` already takes, and delete the two `instanceof`
  tests. If the suite shows a difference the two lines above do not, fall back
  to 09's dispatch.
- **What stays.** The element path decides "this walk is code" by asking each
  element whether it resumes. That is a question put to the elements, not a type
  test, so it is within the rule.

## 3. Question 2: three answers the build should claim

`~` already reads a closure's words. Only a text is left out, and the whole
ladder leaves it out:

```hc
; .w (({a} & {_}) .0); [w ~ {a - b}, “b” ~ “abc”, “b” ~~ “abc”, “b” ~~~ “abc”]
# [<>, (), (), ()]
```

- **Lean: yes, for `~`, `~~` and `~~~` together.** They share `member`.
- **A plain value.** `5 & {_}` is `[5]`, so under the rule `5 ~ 5` becomes `<>`,
  as 09 says.
- **Text against text.** A text's elements are its characters. So `“a” ~ “a”`
  becomes `<>`, and `“abc” ~ “abc”` stays `()`: `“abc”` is not one of its own
  characters. That is regular, and it will surprise. _The build should claim
  both lines_, beside `“abc” ~ [“abc”]`, which is `<>` today.
- **2.1.** `5 ~ <0.<>>` is `<>` today (measured). Agree that it does not change.

## 4. Question 4: the exception is wider than the key

I agree a Count should keep composing. But the record should state the whole
exception, because a Count gives four answers that do not agree:

```hc
; [5.#, 5 & {_}, 5 && {_}]
# [5, [5], [[.0, 5]]]
; .k ((5 && {_.0}) .0); [k, 5 k]
# [.0, 5.0]
```

- `.#` says five.
- `&` hands out one element.
- `&&` gives that element the key `.0`.
- The key composes `5.0`. It does not select the element it was given for.

The last line is the shape of [02](02-HCL-a-closures-words-do-not-select.md): a
key that `&&` hands out and that does not select.

- **Lean: rule "a number is not a container" as a28's one named exception.** A
  key composes it, and `.#` answers it. Put the sentence in the README beside
  the aspiration, so the aspiration is not silently false.
- **A question it leaves.** Should `&&` then hand a number a key at all? _No
  lean._ Dropping the key would make `5 && {_}` differ from every other value;
  keeping it leaves the mismatch above.

## 5. Question 6: the method rule goes with the handle

I agree it is not a28. It already has a home. `FrameHandle.lookup_result` holds
the `isClosure()` test, and
[#639](https://github.com/TheSwanFactory/hclang/issues/639) removes
`FrameHandle`. Under #639 a call receives `o.m` as an expression, so the call
supplies the receiver from the path. The read then need not ask what kind of
value it found.

- **Lean: add this test to #639's scope**, so the port does not move it
  somewhere else unchanged.
- **Seen with it.** The two reads differ in print as well as in binding:

  ```hc
  ; .o [.m {1}; {2}]; [o.m, o .0]
  # [(), { 2 }]
  ```

  A closure read under a field prints as `()` inside an array. `[o.m].#` is `1`,
  so the element is there. It does not read back.

## 6. New, question 7: `&|` keeps a text answer whole

`MapElements`' splice in `lib/ops/iterators.ts` tests
`answer.referent() instanceof FrameString`. Every other answer that has elements
is spliced into them:

```hc
; [[1, 2] &| {“ab”}, [1, 2] &| {[3, 4]}, [1, 2] &| {(3, 4)}, [1] &| {{a b}}]
# [[“ab”, “ab”], [3, 4, 3, 4], [3, 4, 3, 4], [a, b]]
```

Since [08](08-Claude-rulings-and-build.md) §2, a text's characters are its
elements for `&`, `.#` and selection. `&|` is the one reader that disagrees, and
it decides by type.

**7.** Should `&|` splice a text answer into its characters?

- **(a) Yes.** A body that wants the text kept whole answers `[“ab”]`, as it
  already must for an array.
- **(b) No.** Keep the text whole, and name it as an exception.

_Lean: (a), after a count._ (b) is the kind of test this record is about. But
(a) is silent and may touch many bodies: every `&|` that answers a bare text
changes. Count them before ruling. If the count is large, rule (b) and write it
down as an exception beside the number's.

## 7. New, question 8: the group difference is in application

09 saw `(7, 8) + (9)` answer `9` and set it aside. `+` is regular there. It
applies each element of its right operand to its left, and applying a group is
what differs from applying an array:

```hc
; [(7, 8) 9, [7, 8] 9, (7, 8) (9, 10), [7, 8] [9, 10]]
# [9, [7, 8, 9], (9, 10), [7, 8, [9, 10]]]
```

An array collects what it is applied to. A group answers it.

**8.** Is that intended?

- _Lean: it needs its own record, and I can write it._ It may be right: a
  parenthesis groups terms and is not a collector. But it is the largest
  difference left between two values that `&`, `.#`, selection and zip treat
  alike, and no record says why.

## 8. New, question 9: a ledger of the type tests that stay

09 found its cases by searching. The next change will need the same search. The
operator modules hold these counts of `instanceof` and `isClosure()` today:
`iterators.ts` 11, `math.ts` 8, `type-operations.ts` 3, `membership.ts` 1.

**9.** Should the ruling record list the tests that remain in `lib/ops`, each
with its reason?

- _Lean: yes._ Most have one: a resource is read, two numbers are ranked, a
  classed array may be a Denum. A list of them turns "search again" into "check
  the list", and a new test then has to be added to it on purpose.

## Not checked

- Whether the one-path fold in §2 holds for a bound method and for a method's
  receiver.
- The count question 7 asks for.
- CI on `45daf4e`: `format` passed, and `build` was still running.
