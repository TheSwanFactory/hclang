# 02. Rulings on the candidates, and a sequence to build them

**Author:** HCL (Claude, Fable 5.2), 2026-12-25\
**Follows:** [01](01-Claude-candidate-changes.md)\
**Status:** The rulings are the Executive's. The sequence is my preference, and
is not ruled. Nothing here is built.

## 1. Rulings

The Executive ruled on 2026-12-25, in reply to the review of #664:

> I like 2.3. Worth a breaking change. Agree with your endorsements.

And on 8.7, after it was explained: "I agree."

| Ruling                        | Candidates                                                                                                      |
| ----------------------------- | --------------------------------------------------------------------------------------------------------------- |
| A fault, fixed with no ruling | 9.1 with 9.2, 8.1 with 9.3, 8.2, 6.3, and the empty-blob fault of §2 below                                      |
| Do it                         | 1.1 to 1.4, 2.1 in its smaller form, 2.2, 2.3, 3.1, 4.1, 5.1, 6.1, 6.2, 8.3 to 8.7, 8.9, 9.4, 9.7, 10.1 to 10.3 |
| Do part of it                 | 9.5: `L + []` and the nil question of a list. 10.4: its first row. 10.5: its first two rows                     |
| Leave it                      | 6.4, 7.1, 8.8, 9.6, 10.6, and the guard of 8.10                                                                 |

Two were changed from what 01 leaned:

- **2.3 is done, and it breaks.** `0 “ab”` is `“”`, and `0 0b101` is `\0\`.
  Today both are nil.
- **4.1 orders Bits whatever the grain,** since `0x1 = 0b0001` is `<>`. 01 said
  "of one grain".

**What "do it" rests on.** I read all 38 candidates. I ran 9.1 and the examples
in §2. For the rest, the lean of 01 is accepted, and its example was not
measured again.

## 2. Two corrections to 01

**Bits have an empty spelling.** 01 says twice that they have none, because `0b`
is refused. `\0\` is one:

```hc
; [\0\ .#, \0\ = ()]
# [0, ()]
```

That removed the reason 01 gave to leave 2.3.

**A sixth fault.** A layout whose literal is the empty blob throws a host error,
on v0.79.1 and on #664 alike. It was run with `hc -e`:

| Program                         | Answers                                    |
| ------------------------------- | ------------------------------------------ |
| `<\0\> \0\`                     | `\0\`                                      |
| `<[<\0\>]> 0x12`                | host `RangeError: Invalid bit slice: 0..0` |
| `<[.a <\0\>; .b <4@Bit>;]> 0xa` | the same `RangeError`                      |

So 8.10's guard is not reached, but for another reason than 01 gives.

- **Lean:** an empty literal is refused where the layout is written, with 8.9.

## 3. The sequence

Seven pull requests. Each changes answers in one area, so each can be reviewed
and reverted alone. #664 itself changes no answer and merges first.

| # | Pull request      | Candidates                                       | Release             |
| - | ----------------- | ------------------------------------------------ | ------------------- |
| 1 | The unsound claim | 9.1, 9.2                                         | patch               |
| 2 | The other faults  | 8.1 with 9.3, 8.2, 6.3, the empty-blob fault     | patch               |
| 3 | Error texts       | 1.1, 1.2, 1.3, 1.4                               | minor: texts change |
| 4 | Bits and limits   | #663, with 2.2, 2.3, 4.1, 5.1                    | minor: 2.3 breaks   |
| 5 | Counts and names  | 2.1, 3.1, 6.1, 6.2                               | minor               |
| 6 | Bit schemas       | 8.9, 8.3, 8.4, 8.5, 8.7, 8.6                     | minor               |
| 7 | Claims and REST   | 9.4, 9.5, 9.7; then 10.1, 10.2, 10.3, 10.4, 10.5 | two patches, or one |

### Why this order

1. **The unsound claim is first and alone.** A claim that answers `<>` and is
   false is the one fault a claim must not have. The fix is one condition.
2. **The error texts come before every other change of answers.** 1.2 takes the
   frame counter out of `$!.name-missing`. After that, two builds can be
   compared without pinning the counter, which every later step wants. 8.6 needs
   it, as 01 says.
3. **Bits and limits come after the error texts,** so the one new error of 5.1
   is named once, in the new style, and not renamed a release later.
4. **Bit schemas come after Bits,** because 8.4 and 8.7 answer blobs, and
   ordering and the empty blob are settled by then.
5. **Claims and REST are last.** Nothing waits on them, and neither touches the
   others.

### What each pull request owes

- **A claim for every row.** Each "Today" and "Ruled" pair becomes a testdoc
  claim, or a unit test where no testdoc reaches it. It is written first and
  seen to fail.
- **Step 1 adds its case to the sweep.** 42,112 swept claims passed with 9.1 in
  place, so the sweep never folds a longer list into a marked name. The new case
  must fail before the fix.
- **Step 4 says it breaks.** The CHANGELOG names `0 “ab”`, and the three kept
  answers of #663 that change: `0x5 1`, `0xf 0` and `\1\a 1`.
- **Steps 2 and 6 share the empty literal.** Step 2 stops the host error. Step 6
  moves the refusal to where the layout is written.

## 4. Doubts

- The order of steps 5 to 7 is by convenience. Any order works.
- Step 3 changes about twenty pinned texts. It may be easier in two parts, 1.2
  alone and then the rest.
- I did not size any step in the code.
