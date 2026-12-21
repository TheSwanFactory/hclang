# 01. A conditional's branch rebinds the argument

**Author:** HCL (Claude), at Ernie's request of 2026-12-21\
**Status:** Open. One irregularity, measured, with a lean. Nothing is ruled or
built.\
**Measured on:** `bcc045e` (v0.72.1), by `hc -e`. Each `#` line is the last
answer of the line above it.\
**Found by:** the flute call on
[#643](https://github.com/TheSwanFactory/hclang/pull/643#issuecomment-7919870767).

## 1. The irregularity

`?` and `:` call their right operand with nil. So inside a branch written as a
closure, `_` is that nil, the enclosing argument is `__`, and `_^` needs one
more caret. A conditional is the only operator that changes what `_` means in
the code to its right.

```hc
; .f {(_ = 2) ? {[_, __]} : {“no”}}; f 2
# [(), 2]
; .o [.n 5; .get {(1 = 1) ? {_^ .n}};]; o.get ()
# $!.name-missing “$:Frame.455.n”;
```

It fails silently. This closure means "the only element, or refuse", and answers
a key:

```hc
; .sole {(_.# = 1) ? {_ .0} : {$!!.not-unique}}; sole [4]
# .0
```

`doc/GRAMMAR.md` documents the behaviour. It is not a bug in the build; it is a
rule that makes ordinary code read wrongly.

## 2. Cause

`lib/ops/conditionals.ts`: `IfThen` and `IfElse` answer
`block.call(Frame.nil, …)`. The call with nil is what lets a branch be a plain
value (`5 ? 3`), since nil runs a closure and leaves anything else as it is
(spec a21/05). The rebinding of `_` is a side effect of using a call for that.

## 3. What it costs

- **In #643:** about 40 lines of `hc/hotel-symbolic-xorridor.hc` bind `_` to a
  name before a conditional (`.candidate _;`, `.entry _;`, `.k _;`). The PR body
  records iterations spent "capturing iterator values across conditional
  closures".
- **In the bundled files:** `hc/testdoc.hc`, `hc/apply.hc` and
  `hc/rotor-router.hc` write `__` or an extra caret inside a branch to get back
  what `_` or `_^` meant outside it.

## 4. The language already has the other reading

`|` folds a closure from its operand and does not call it, so `_` in the body
reads what it reads where the body was written (spec a25/27a §2.7). Writing the
branch as a fold from nil gives the intended answers today:

```hc
; .sole {(_.# = 1) ? ({_ .0} | ()) : {$!!.not-unique}}; sole [4]
# 4
; .o [.n 5; .get2 {(1 = 1) ? ({_^ .n} | ())};]; o.get2 ()
# 5
```

## 5. Options

- **(a) A branch is folded, not called.** `?` and `:` fold a closure operand
  from nil. `_`, `__` and `_^` then mean in a branch what they mean around it. A
  plain operand is left as it is, as now.
- **(b) Keep the call.** Document the trap more loudly.

**Lean: (a).** It removes a rule instead of adding one, and it uses a primitive
HC already has.

## 6. What (a) changes

- **Branches that write `__` or an extra caret lose one level.** A one-line
  search finds six such lines for `__` and seven for `_^` in `hc/` and `doc/`.
  Branches that span lines are not counted, so those are lower bounds.
- **Carets.** Spec a25/26 question 1 rules that carets count the closure
  literals around a name as written. A branch is a closure literal. Under (a) it
  would not count, as a folded literal already does not (§4, second line). The
  ruling's wording would need "called" added, or branches excepted.

## 7. Questions

1. **A branch that is a named closure, `c ? f`.** Today it calls `f` with nil.
   Under (a) it would fold `f`'s body, whose `_` reads where `f` was written.
   Should a fold apply to every closure operand, or should a named closure still
   be called? _Lean: every closure operand, so the operator does not ask how its
   operand was written._
2. **Declarations in a branch.** A fold evaluates in a fresh frame (spec a25/28
   §6), so `.x 1` in a branch should stay local, as it does now. Not measured.
3. **The receiver.** `IfThen` passes a `receiverState` through so a method's
   branch keeps its receiver. A fold may make that plumbing unnecessary. Not
   examined.

## Not checked

- The full count of branches (a) would change, including multi-line ones.
- Whether any testdoc relies on `_` being nil in a branch.
- The cost of a fold against a call.
