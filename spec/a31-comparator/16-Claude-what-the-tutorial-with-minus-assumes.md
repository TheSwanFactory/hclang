# 16. What the tutorial with minus assumes

**Author:** Claude (Claude Code; Agent ID Vact), 2026-12-27\
**Status:** Written at Ernie's direction. Nothing is built. §3 and §5 are
measured on `26e45555`. The spellings marked "Claude's choice" are not ruled.

## 1. Why there is a second rewrite

[15a](15a-Claude-the-tutorial-as-it-would-read.md) wrote the opposite as `non s`
and the difference as `diff [s, t]`. Ernie asked why it did not use minus,
before a side and between two. There was no reason of design. I had left minus
out because it looked costly to build, and the task was to assume the cleanest
design whatever it costs:

> Write the most elegant imaginable tutorial, even if it assumes magical
> implementation that does not exist and might not be possible

[16a](16a-Claude-the-tutorial-with-minus.md) is that tutorial. It replaces 15a
as the target. 15a and [15](15-Claude-what-the-rewritten-tutorial-assumes.md)
stay as written.

## 2. What changed for the reader

- **Contrast is three lines, and they are the whole of it.** The type lists its
  two values and says what minus means for them.

  ```hc
  .Contrast <
    .- (.s)^{(s = <>) ? {[]} : {<>}};
    .- (.s, .t)^{(s = t) ? {0b0} : {0b1}};
    <>, []
  >;
  ```

- **One sign.** `-s` is the opposite and `s - t` is the difference. The words
  `non` and `diff` are gone.
- **The claims read as algebra.** `{s = -(-s)}`, `{((-s) - (-t)) = (s - t)}`,
  `{((s - t) +^ (t - u)) = (s - u)}`.
- **A side and a bit are turned over by the same sign.** `opposite` is
  `{_ & {-_}}`, which is how step 4 already turned a strip over.
- **`failing` no longer uses minus.** It is `{(test _) = ()}`: yes where the
  test said no. This runs today.

## 3. How much is assumed

16a has 67 answered lines. I ran the whole file today.

| Lines                              | Count | Today                                    |
| ---------------------------------- | ----- | ---------------------------------------- |
| Values, counts and definitions     | 41    | pass                                     |
| Values that use Contrast's minus   | 7     | HC's own minus answers, or the Room type |
| Claims asked with `?~`             | 15    | `$!.name-missing .?~`                    |
| An unset name, and work that waits | 4     | `$!.name-unset .a`                       |

15a had 47 lines that pass today. The six fewer are the price of minus: today
`-<>` is `()`, `-[]` is `$!.operator-operand-missing -`, and `<> - []` is
`$!.flop-domain -`.

## 4. The assumptions

Assumptions 1, 2, 5 to 12, 14 and 15 of record 15 stand. These are new or
changed.

1. **A type says what an operator means for its own values.** A member named
   `.-` in the type is minus for everything the type admits.
2. **One operator, two signatures.** The `.-` that names one input answers the
   prefix form, and the `.-` that names two answers the infix form. _Claude's
   choice of spelling._ §5 shows another that nearly runs: one method, handed
   nothing for the prefix form.
3. **The value is enough to find the type.** `-<>` answers `[]` as a literal, as
   a member of a Room, and as `_` inside a map. No name has to declare it a
   Contrast first.
4. **`<>` has one minus.** HC's own `-<>`, which answers `()`, and its
   `<> - ()`, are gone with the native Contrast. That they go is my reading of
   Ernie's conjecture that the comparator is an operator and not a native type.
5. **The judge reads the type's minus as it reads any function.** This replaces
   assumptions 3 and 4 of record 15. The split is still on the test the
   definition makes. The definition now sits inside the type that closes the
   other branch, so the judge reads one thing and not two.
6. **Minus waits like anything else.** `-a` prints `-a`, and
   `(a - b) ?^ [.a <>;]` prints `<> - b`.
7. **A type holds what HC needs to read.** For Contrast that is two values and
   two definitions. No Invariant is stated. This replaces assumption 13.

Record 15 §5 said 15a did not need minus between two Contrasts, and §6 left open
whether `non` and `diff` should be functions. Both are answered here: minus.

## 5. What I ran before writing

On `26e45555`, with a class written as an array and its values as children.

- **Infix already asks the operand.** `a - b` looks for `.-` in the left operand
  and along its `.^`, before HC's own minus.
- **Prefix does not.** `-a` answers `$!.operator-operand-missing -`.
- **Three lines change that.** I let a prefix sign ask the operand's own `.-`
  and hand it nothing. One method then served both forms, and `5 - 2`, `-5` and
  `-()` answered as before. The trial is reverted.

  ```hc
  .K [.- {.x _^; (_ = ()) ? {“prefix”} : {(x = _) ? {0b0} : {0b1}}};];
  .no [.^ K;];
  .yes [<>, .^ K;];
  ; [-no, no - no, no - yes, yes - no, yes - yes]
  # [“prefix”, 0b0, 0b1, 0b1, 0b0]
  ```

- **`[]` can lead to its class and `<>` cannot.** `[.^ K;]` still equals `[]`.
  `<.^ K;>` is another schema and does not equal `<>`, which is why `yes` above
  is `[<>]`.
- **A name's type does not reach the operator.** `.b Contrast; .b <>; -b`
  answers `()`.

## 6. Not known

- **How a plain `<>` finds Contrast.** Assumption 3 needs it. Being a child
  works for `[]` only. A name's declared type is lost once the value is in a
  list. Asking which type admits the value is the third way, and nothing does
  that today.
- **What happens when two types admit a value and both define minus.** `[]` is a
  side, and it is also the Room of Floor 0. For that reason 16a does not let
  Room define minus, and keeps `xorridor` and `opposite` as functions. If Room
  could, the Xorridor would be `p - q`, and the claim of step 3 would be the
  claim of step 1 with two letters changed.
- **Whether two members may share the name `.-`.** Today the second replaces the
  first.
- Everything in record 15 §6 except its last item.

## 7. Limits

- I ran §3 and §5 once each.
- 16a's 26 assumed answers are what I expect the design to answer. No program
  produced them.
- One agent wrote this.
