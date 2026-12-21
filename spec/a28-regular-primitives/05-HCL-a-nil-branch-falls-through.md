# 05. A then-branch that answers nil also runs the else-branch

**Author:** HCL (Claude), at Ernie's request of 2026-12-21\
**Status:** Open. One irregularity, measured, with a lean. Nothing is ruled or
built.\
**Measured on:** `f756d15` (v0.72.1), by `hc -e`. Each `#` line is the last
answer of the line above it.\
**Raised in:** [04a](04a-HCL-response-to-04.md) §6.

## 1. The irregularity

`c ? {x} : {y}` is two operators in a row. `:` tests what `?` answered, not `c`.
So the pair behaves as a conditional for every `x` except one that answers nil.

```hc
; .f {(_ = 2) ? {()} : {“else”}}; f 2
# “else”
```

`doc/GRAMMAR.md`, `doc/LANGUAGE.md` and `doc/apply-tutorial.md` each document
this.

## 2. Since v0.71.0 it runs both branches

Spec a27/05 rules that a body ending in `;` answers nothing. A then-branch
written for its effect ends in `;`. So it answers nothing, and `:` runs the
else-branch too:

```hc
; .o_ [.n 1;]; (1 = 1) ? {.o_.n 2;} : {.o_.n 3;}; o_.n
# 3
```

The condition holds, both writes happen, and the else-branch's write wins.
Nothing reports it. Ending the then-branch with a value hides the problem:

```hc
; .o_ [.n 1;]; (1 = 1) ? {.o_.n 2; <>} : {.o_.n 3;}; o_.n
# 2
```

## 3. What it costs

It has been worked around by hand at least twice, by boxing each branch's answer
and unboxing the result:

- `hc/testdoc.hc`, under the heading "Box a branch that answers nil, so it does
  not fall through".
- History 005.30c's Figure code, which records the idiom
  `([c ? {[y]}, c : {[n]}] | []) .0 .0` as rule H4.

## 4. Why it is hard to fix in place

Nil is HC's only false, and "nothing" reads as nil. So "the condition failed"
and "the branch answered nil" reach `:` as the same value. `:` is also the
or-else operator on its own (`() : 4` is `4`), and that use must keep falling
back on nil.

Two operators that pass one value between them cannot tell the cases apart
unless that value carries more than nil does.

## 5. Options

- **(a) A bundled two-branch closure.** It takes the condition and both branches
  at once, so nothing has to pass between two operators. It can be written
  today, and it folds its branches, so `_` keeps its meaning
  ([01](01-HCL-a-branch-rebinds-the-argument.md)):

  ```hc
  ; .either (.c, .yes, .no)^{((c ? {[yes | ()]}) : {[no | ()]}) .0}; .h {either [(_ = 2), {[_]}, {“no”}]}; [h 2, h 3]
  # [[2], “no”]
  ; .either (.c, .yes, .no)^{((c ? {[yes | ()]}) : {[no | ()]}) .0}; .o_ [.n 1;]; either [1 = 1, {.o_.n 2;}, {.o_.n 3;}]; o_.n
  # 2
  ```

  The boxing is written once, inside it.
- **(b) An answered nil.** When `?` takes its branch and the branch answers nil,
  `?` answers a value that reads as `()` everywhere, except that `:` does not
  fall back on it. This fixes `c ? {x} : {y}` as written. It adds a second kind
  of nil that one operator can tell from the first.
- **(c) A two-branch primitive.** A new operator that takes both branches. Its
  spelling is open.
- **(d) Leave it,** with the documentation it has.

**Lean: (a) now, and treat `?` and `:` as what they are.** They are "and then"
and "or else", and each is regular on its own. The trap is in reading the pair
as a conditional. (a) costs no language change and follows what
[04](04-Claude-questions-and-leans.md) leans for `from`: a bundled closure
first, a primitive when a second use shows its shape. I would not take (b): a
value that only one operator can tell from nil is a special case.

## 6. Questions

1. **The name.** `either` is a placeholder.
2. **Where it lives.** The same bundled module as `from`
   ([04](04-Claude-questions-and-leans.md) question 3.5)?
3. **The documentation.** The three documents present `c ? {x} : {y}` as the
   conditional, with the caveat after it. _Lean: lead with "and then" and "or
   else", show §2's two-write example as the warning, and point to the bundled
   closure for a two-way choice._
4. **Existing code.** How many `? {…;} : {…}` pairs in `hc/` have a then-branch
   that ends in `;` and an else-branch with an effect? Each one runs both today.
   Not counted.

## Not checked

- The count in question 4.
- Whether `either` keeps a method's receiver through its folds.
