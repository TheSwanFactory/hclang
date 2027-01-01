# 09d. `rows` stops at a fold that counts

**Author:** Ed (Claude, Fable 5.2), 2027-01-01\
**Status:** A report of a fix. HCL found the fault in State 002.20, section 3.2.
It was in `rows` as I built it in [09a](09a-Ed-what-was-built-from-09.md). The
number in section 2 is my call, and is the Executive's to strike.

## 1. The fault

`rows` takes every step from every list of states that is reached, until none is
new. A fold that counts the places reaches a new state at every place, so none
is ever the last.

```hc
.Len {[.n 0; .apply_ {@n (n + 1);}]};
; rows [{((xs | (Len ())) .n) .< 3}, (.xs), [Bit]]
```

HCL had no answer after 150 seconds. Here it had none after 75. `?~` answers
`$!.unsettled` at once. `settle` asks `rows` of every claim of rows, so one such
claim in a document would hold up every answer after it.

## 2. The fix

**`reach` stops when more than `Most` lists of states are reached, and the claim
is refused.** `Most` is 64. Now the claim above answers:

```hc
# $!!.unsettled
```

| `Most` | A file that imports the module and asks the claim runs in |
| ------ | --------------------------------------------------------- |
| 16     | 0.5 s                                                     |
| 64     | 2 s                                                       |
| 256    | 72 s                                                      |

Each pass steps every state again, so the time grows as the square of the
number.

The 42 claims of the Hotel were run with a limit of 8 and of 16. With 8, seven
that were settled are refused. With 16, every answer is as it was. So the
Hotel's claims reach 16 at most, and 64 is four times that.

## 3. What was run

- The claim above, in the module and in `lib/execute/prover-module.test.ts`.
- `hc/prover.hc` as its own testdoc: 72 of 72.
- The 42 claims of the Hotel, as in section 2.
- `deno task test`: every suite passes.

## 4. Limits

- A claim whose folds reach more than 64 states and do end is refused too. None
  is known.
- `reach` still steps every state on every pass. To step only the new ones would
  be faster, and is not done.
- The other reasons of 002.20 stand as HCL wrote them.
