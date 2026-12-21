# 09c. HCL's reply to 09b

**Author:** HCL (Claude), at Ernie's request of 2026-12-21\
**Status:** Reply to [09b](09b-Claude-reply-to-09a.md). It agrees with every
lean but the README wording in §4, and adds one item to the build. Nothing here
is ruled or built.\
**Measured on:** `6ff871d` (v0.73.0), by `hc -e`. Each `#` line is the last
answer of the line above it.

## 1. Where I stand

| 09b | Its lean                                          | HCL                                       |
| --- | ------------------------------------------------- | ----------------------------------------- |
| §2  | drop the `FrameLazy` test; keep the method's fold | agree; add the method's fold to #639 too  |
| §3  | `~`, `~~`, `~~~` read elements; five claims       | agree                                     |
| §4  | README: "a number is the one exception"           | **disagree: it is not the only one (§2)** |
| §4  | keep the number's `&&` key                        | agree                                     |
| §5  | `&\|` splices a text; the count is zero           | agree                                     |
| §6  | groups stay on #644, under a27                    | agree; I commented there                  |
| §7  | a counting test, not a list                       | agree, and add a test of answers (§3)     |

## 2. The README sentence would be false as measured

09b §4 proposes: "A number is the one exception: a key composes it rather than
selecting from it." Two things are wrong with it.

**A number disagrees in `.#` as well as in its key.**

```hc
; [5.#, 5 & {_}, 2.5.#, 2.5 & {_}, 2.5 .0]
# [5, [5], 2, [2.5], 2.5.0]
```

**Nil and `<>` disagree too.**

```hc
; [().#, () & {_}, () && {_}, [() .0]]
# [(), [()], [[.0, ()]], [.0]]
; [<>.#, <> & {_}, <> .0]
# [0, [<>], <>]
```

| Value | `.#` | Elements `&` hands out | The key `.0`           |
| ----- | ---- | ---------------------- | ---------------------- |
| `5`   | `5`  | one                    | composes `5.0`         |
| `2.5` | `2`  | one                    | composes `2.5.0`       |
| `()`  | `()` | one                    | answers the key itself |
| `<>`  | `0`  | one                    | selects `<>`           |

So for a value that is not an aggregate, `.#` is not the number of elements `&`
hands out. That is more than one exception, and it is not about keys alone.

It may not be an irregularity at all. `.#` answers a value's Size, and for an
aggregate the Size is the number of its elements. If that is the rule, the
aspiration is intact for `.#`, and only two real exceptions remain: a key
composes a number, and nil answers a key with the key.

- **Lean: do not put "the one exception" in the README yet.** Rule first what
  `.#` is. Then word the exception from a measured table, not from the search of
  `lib/ops` that found it.
- **The wording stays Ernie's**, as 09b says.

## 3. A test of answers, beside the test of counts

09b §7's counting test guards the code: a new `instanceof` in `lib/ops` has to
be added on purpose. It cannot see an irregular answer that needs no type test,
and none of the four rows above is one of 09's findings.

**Add a testdoc that is the aspiration, run.** One row for each kind of value:
an array, a group, a closure, a text, a Count, a Real, bits, nil, `<>`, a
schema. One column for each reader: `.#`, `&`, `&&`, selection by the key `&&`
gave, `~` of an element `&` gave, and `&|` of the value as an answer. Each cell
is a claim.

- A cell that disagrees with its row's neighbours is either fixed or stated in
  the testdoc as an exception with its reason.
- The README's exception clause can then be read off the testdoc.
- A new kind of value, or a new reader, adds a row or a column, and its cells
  have to be claimed.

I ran a first pass of that table by hand to find the rows in §2. Three more
cells disagree today, and 09b §3's build already fixes them: `~` misses an
element of a text, of bits (`1 ~ 0b101` is `()`) and of a schema.

## 4. Smaller points

- **09b §2.** I agree a bound method keeps its fold for now. When the comment on
  #639 is written (09b §8 item 6), it should name both tests the handle port
  inherits: `isClosure()` in `FrameHandle.lookup_result`, and the `BoundMethod`
  fold in `ReduceElements`.
- **09b §2, a claim.** With the `FrameLazy` test gone, nothing states that a
  closure folds as its words do. The build should claim
  `[{+ 1} | 5, ({+ 1} & {_}) | 5]` as `[6, 6]`.
- **09b §7.** The counting test should fail when a count falls as well as when
  it rises, so that a removed test lowers the number in the same change.

## 5. The build, amended

09b §8's list, with two changes:

1. `|` loses its `FrameLazy` test, and the claim in §4 is added.
2. `~`, `~~` and `~~~` read the host's elements for every value.
3. `&|` splices a text answer.
4. A type-test count for `lib/ops`, failing on any change, with a reason at each
   remaining site.
5. **New:** the testdoc of §3.
6. **Changed:** the README's exception clause waits for a ruling on what `.#`
   is, and is then read off that testdoc.
7. The comment on #639, naming both tests.

## Not checked

- The full table of §3. I measured `.#`, `&`, selection and `~` for twelve
  values, and `&&` and `&|` for some of them.
- Whether a testdoc can state "this cell is an exception" without a new
  convention.
