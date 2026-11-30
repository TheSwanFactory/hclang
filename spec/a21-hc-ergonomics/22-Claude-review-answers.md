# Answers to the Review of PR #599

**Author:** Claude, on Ernie's instruction of 2026-11-29 to resolve the PR's
review comments\
**Status:** Implemented in v0.63.0. The error name in section 1 is Claude's
choice and open to a different ruling.\
**Answers:** the review of PR #599 submitted 2026-11-29, and
[07](07-Claude-key-arithmetic.md).

## 1. A key moves only by a Count

Record 07 defined a key plus a Count and left the other cases unstated. The
review measured them: `.1 + .2` answered
`$!.name-missing “$:FrameSymbol.<id>.2”`, because it fell through to the Flop
that a non-numeric `+` means elsewhere, and `.0 + (0 - 1)` answered
`$!.numeric-key .0`.

The rule, now stated: **only a Count is an offset.** A key on the left of `+` or
`-` with anything else on the right is `$!.key-offset`, naming the key and the
operator.

```hc
; [.1 + .2, .0 + (0 - 1), .0 + “a”, .1 - “a”]
# [$!.key-offset .1 +, $!.key-offset .0 +, $!.key-offset .0 +, $!.key-offset .1 -]
```

- **Key plus key is refused.** Adding two positions has no meaning. Their
  distance is `key - key`, which is unchanged.
- **A negative Integer is not an offset**, even one that would stay in range.
  Moving back is `key - Count`, which refuses below `.0` with
  `$!.bounds-exceeded`, as before. There is one spelling for each direction.
- **A failed operand is answered as it is**, so `.1 + (1 / 0)` is still the
  division error.
- `n + .0` is still not key arithmetic: the key is the left operand.

`.0 + “a”` and `.1 + 1.5` used to answer `$!.numeric-key`, and `.1 - “a”`
answered `$!.flop-domain -`. They are `$!.key-offset` now, so one name covers
the one rule.

## 2. Tests the review asked for

- `.x 1; .x (); [x]` answers `[()]`: a later `.x` is a declaration and not a
  read of the bound value. Pinned in `evaluate.closures.test.ts`, in the array
  form the review pointed out is needed to see a nil.
- `f (.a 1, .b 2, 7)` is refused with `$!unexpected-argument 7;` at the evaluate
  level, beside the existing unit test.

## 3. Stale pointers

The review listed three. Records are append-only, so the first and third are
corrected here and left as written.

- **Record 03** describes ratio methods and a `denum-args` helper in
  `hc/denum.hc`. Record 11 removed them, and record 21 replaced the layout.
- **The PR description** named `denum-args`. It has been rewritten for the final
  state.
- **`spec/a19-code-quality`** lists `scale_`, `deposit_` and the ratio methods
  as retained by design. They were removed in this PR (record 11); nothing
  called them.
