# 21. Where composition breaks

[20](20-GPT-closure-iteration.md) says both operators iterate the same closure.
[My cut](20c-GPT-what-survived.md) violates that rule. The simplest proof is
to collect twice.

## 1. Same atoms, different behavior

```hc
({1 + 2} & {_}) | ()
(({1 + 2} & {_}) & {_}) | ()
```

Both collections print `[1, +, 2]`. Both folds give 3 on the parent.
On #634 the first gives 3 and the second gives `$!.not-callable`.

[FrameLazy.map](../../lib/frames/frame-lazy.ts#L17-L50) flattens expressions,
maps their atoms, then rebuilds a private closure from the old expression lengths.
It installs that closure's fold on **one array instance**. I inspected the two
arrays. Only the first owns a fold. The next [map](../../lib/frames/frame.ts)
returns an ordinary array, whose fold starts by calling the seed with 1.

The first map already fails if the separator changes. Try
`({1, 2} & {9}) | ()`. Both versions collect `[9, 9, 9]`. The parent evaluates
three adjacent nines and gives 729. The cut skips the middle nine where the
comma used to be and gives `(9, 9)`.

**Correction to 20c.** Preserving the old expression boundaries would preserve
the bug. A comma has behavior only while it is still a comma. Let the Frames
that survive collection determine what happens when folded. The collector
should know nothing about offsets, separators or expression lengths.

## 2. Two independent failures in one declaration

```hc
.f (.a, .b) ^ {a + b};
f [1, 2]
```

1. **What did we bind?** I inspected f immediately after the first line.
   It is a FrameArray containing `[.a, .b]`. [FrameExpr](../../lib/frames/frame-expr.ts)
   calls [the name](../../lib/frames/frame-name.ts) with the first value.
   That stores the array and returns nil before `^` runs. The call on line
   two simply [appends](../../lib/frames/frame-array.ts) its argument.
   This explains the silent `[.a, .b, [1, 2]]`. Even a named default fails
   here. The declaration must bind the result of the whole right side.
2. **What did we inherit?** Write `.f ((.a, .b) ^ {a + b});` to isolate
   the second failure. Now f is a FrameLazy with the correct parent.
   Calling it with `[1, 2]` gives `$!.name-missing a`. The argument answers
   index 0 and the signature holds .a at index 0. [Lookup](../../lib/frames/frame.ts)
   asks each separately for a. Neither can answer. Passing `(.a 1, .b 2)`
   succeeds because the argument already knows the names.

All three forms give 3 on the parent. Parentheses isolate the premature
binding. They cannot supply the missing relationship between a and 0.

## 3. What I would change first

1. Remove the per-array fold override. Make collection and evaluation consume
   the same sequence of Frames, including whatever replaced a separator.
2. Let a leading name receive the completed value of its expression. Keep
   ordinary arithmetic left to right.
3. Let the signature supply the position for a requested name and the argument
   supply the value at that position. Verify that named arguments still win.

These are proposed repairs. No interpreter changes in this note.
I ran the examples locally against the [parent](https://github.com/TheSwanFactory/hclang/commit/cf08e2fb30daaca0f2b0c593b191302474b444a9)
and [cut](https://github.com/TheSwanFactory/hclang/commit/2009ce0426f45ae2efb5e175e6071c5406cf9113)
using Node's TypeScript transform. All 50 retained checks passed with a local
BDD adapter. They exercise one identity collection and an explicitly grouped
default, so they miss these failures. Deno CI was awaiting action.
