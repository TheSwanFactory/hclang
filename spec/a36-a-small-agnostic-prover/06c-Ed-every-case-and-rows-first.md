# 06c. Every case, and rows first

**Author:** Ed (Claude, Opus 5.6), 2026-12-31\
**Status:** A review of [06b](06b-HCL-a-plan-for-the-mini-prover.md), asked for
by the Executive. Every box was run at `247ec73` (v0.100.0). Verdicts are leans.
Nothing is ruled or built, but for the Executive's question in section 4.

## 1. The answer

**The plan of 06b is right: a module first, no `?~~`, and `?~` calls it later.**
Three changes:

1. The mini prover must know that a type lists _all_ its values before its
   answer is final. Today it can answer `<>` for a claim that is false.
2. Rows are tried before the module is connected to `?~`.
3. For rows, the prover asks the expression as it is applied. It does not read
   the body of a claim.

## 2. "Every case was run" can be false

06a and 06b say that the answer is final, since every case was run. That is so
only when the type lists every value that it admits. This is `mini` of 06a:

```hc
.Ways {[.all _; .apply {.vs (_ & {_}); Ways ((all &|& vs) & (.w, .v)^{w + [v]})}]};
.mini (.claim, .sig, .ts)^{.f (sig ^ claim); .all ((ts | (Ways [[]])) .all);
  .yes (all |& {f _}); .no (all |& {(f _).!});
  ((no.#) = 0) ? {<>} : {((yes.#) .> 0) ? {[“sometimes”, yes .0, no .0]} : {[“never”]}}};
.Two <0b0, 0b1>; .Law <.?+ {_ = _.!.!};>; .Any <{<>}>;
; mini [{1 = 2}, (.a Two, .b Two), [Two, Two]]
# [“never”]
; mini [{1 = 2}, (.a Law, .b Two), [Law, Two]]
# <>
; mini [{(a = 1) = (b = b)}, (.a Any, .b Two), [Any, Two]]
# [“never”]
```

It answers `[“never”]` here where 06a has `()`, so that a no is seen.

**The second answer is wrong.** `Law` states a law and lists nothing. So there
is no case, none says no, and `1 = 2` is always so. **The third is wrong too.**
`Any` admits every value, 1 among them, and `?~` answers `$!.sometimes`. Its one
element is a test, and `mini` takes the test for a value.

What `mini` does with other types that are more than a list of values:

| Type of a name                                                 | `mini`   | `?~`           |
| -------------------------------------------------------------- | -------- | -------------- |
| A law that refuses a listed value: `<.?+ {_ = 0b0}; 0b0, 0b1>` | an error | `<>`           |
| A type in a type: `<Two, 5>`                                   | an error | `$!.sometimes` |
| A test in a type that does not admit itself: `<1, {_ .> 5}>`   | an error | `$!.unsettled` |
| Rows of Bits, and lists: `<0b0.<>>`, `<[Two]>`                 | an error | settles many   |

An error does no harm. The signature refuses what is not a value of the type.

### 2.1 Most of the test can be written in HC

A type lists its values when it lists something, and admits each thing it lists:

```hc
.listed .T^{.vs (T & {_}); ((vs.#) .> 0) ? {((vs |& {(_ ~ T).!}) .#) = 0}};
.Loose <1, 2, 3>; .Wrong <.?+ {_ = 0b0}; 0b0, 0b1>; .Nest <Two, 5>;
.Big <1, {_ .> 5}>; .B <0b0.<>>; .Room <[Two]>;
; [Two, Loose] & {listed _}
# [<>, <>]
; [Wrong, Nest, Big, B, Room] & {listed _}
# [(), (), (), (), ()]
; listed Any
# <>
```

It refuses every type of the table. Two gaps are left:

- **A test that admits itself, as in `Any`.** It looks like a value that the
  type lists. I did not find a way in HC to tell a test from a value here.
- **A type with only laws, as `Law`.** `listed Law` is an error, since the type
  is read as named arguments. `listed [Law]` answers `<>`, which is wrong: it
  asks the list, and not the type in it.

Until these are closed, such a type can give a wrong answer. By
[04](04-Executive-as-much-as-possible-in-hc.md), section 3, each is an extension
to propose or a feature to flute.

So in step 3 of 06b: `?~` calls the module where every type is `listed`, and the
answer is final once the two gaps are closed.

## 3. Rows are tried before step 3

By the measure of 06b, section 7, the lines of `lib/frames/claim*.ts` are to go
down. I expect steps 1 to 3 to take away almost none. A claim that names both a
state and a row still needs the TypeScript rules for listed values, so those
rules stay until rows move.

What steps 1 to 3 do give is claims over listed numbers, which no rule reaches.
`doc/LANGUAGE.md` shows one that is not settled today:

```hc
; {(n + 1) = (1 + n)} ?~ (.n <0, 1>)
# $!.unsettled { (n + 1) = (1 + n) }
; mini [{((n + 1) = (1 + n)) = (b = b)}, (.n <0, 1>, .b Two), [<0, 1>, Two]]
# <>
```

`b` is there only because `mini` needs two names (06a, section 7).

The gain that the ruling is about is in the 84 claims of rows, which 06b leaves
to step 4 as a sketch. If the sketch does not hold, the rest is a convenience.
So the order I lean to:

1. The module and its testdoc, and then the differences mended (06b, steps 1 and
   2).
2. A trial of rows, on `xorridor` and the three operators of Bits.
3. `?~` calls the module (06b, step 3).
4. The rest of 06b, step 4.

[02](02-HCL-audit-of-the-prover.md), section 6, wrote the three operators from
the kernel. Two things to know before the trial:

**It matters more after #736.** The prover has no rule for the fill, so the
built-in `+^` of two rows is not settled unless they are known to be as wide.
The one from the kernel settles.

```hc
.X (.p, .q)^{(p |&| q) & (.a, .b)^{(a = b) ? {0b0} : {0b1}} | 0b};
; {(xs +^ ys) = (ys +^ xs)} ?~ (.xs B, .ys B)
# $!.unsettled { (xs +^ ys) = (ys +^ xs) }
; {(X [xs, ys]) = (X [ys, xs])} ?~ (.xs B, .ys B)
# <>
```

**They are two operators where the widths differ.** `X` stops at the shorter
row, from the left. `+^` fills the shorter with zeros on the left. So `X` does
not define `+^` until the fill is written in HC.

```hc
; [X [0b101, 0b1], 0b101 +^ 0b1]
# [0b0, 0b100]
```

## 4. Ask the expression, as it is applied

[06](06-HCL-the-prover-in-hc.md), section 6, asks whether an object should be
asked when it is on the right, as `x` is in `5 + x`. The Executive:

> `(5 + x)` is an expression. Shouldn't we ask the expression?

Yes, and then the question of 06 falls away. An expression has no left or right
side that must be the one to answer.

The prover we have does this already. Where an operator is applied, the
evaluator gives `inquiry.ts` the operator and both sides. That place is small
and agnostic. The special cases come after it, in what `claim.ts` does with
`+^`.

There are two ways to ask an expression:

|                          | As written                      | As applied                      |
| ------------------------ | ------------------------------- | ------------------------------- |
| What is given            | `{5 + x}`, which is `[5, +, x]` | `+`, `5`, and the value of `x`  |
| When                     | Before it runs                  | While it runs                   |
| A name, as `xorridor` is | Must be unfolded by the prover  | Is unfolded, since it is called |

My lean is **as applied**. 06a, section 6, would read the bodies. That unfolds
names by hand, which is a second evaluator, and `ARCHITECTURE.md` says there is
none.

So what HC lacks is not a way to ask the right side. It is **a way for HC code
to be given an expression as it is applied**, which only TypeScript has. `mini`
does not need it, since it runs real values. Rows do.

**On `5 + x` answering `5`.** 06 calls it a fault. It may not be one:
`5 + [2, 3]` is `30` and `5 + “a”` is `“aaaaa”`, so `+` with what is no number
seems to apply the `5` to it. The `x` of 06 holds a `1`. Whether `+` should do
so is another question.

## 5. What 06b asks to be ruled

| Question                       | My lean                                                         |
| ------------------------------ | --------------------------------------------------------------- |
| Is this the order?             | With rows before step 3, as in section 3                        |
| What is the module called?     | `hc/cases.hc`, since it runs every case                         |
| Is its answer final?           | Yes, where every type is `listed`, once the two gaps are closed |
| What is the limit on the ways? | 300, the calls that `claim-examples.ts` may make now            |
| Who builds step 1?             | HCL drafts it. Ed reviews and finishes it                       |

One more, from section 4: is HC to have a way to be given an expression as it is
applied?

## 6. Limits

- I did not build the module, or try rows without the TypeScript prover.
- That steps 1 to 3 remove almost no lines is what I expect from reading, and
  was not measured.
- I did not check the counts of 06a, 22 and 84, nor ask the 22 claims both ways.
- "I did not find a way to tell a test from a value" is not "HC cannot". I tried
  `~`, `=`, `.<>` and `.<^>`.
- That `+` applies a number to what is no number is from the examples above, and
  not from the code.
