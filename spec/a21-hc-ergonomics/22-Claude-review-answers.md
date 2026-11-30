# Answers to the Review of PR #599

**Author:** Claude, on Ernie's instruction of 2026-11-29 to resolve the PR's
review comments\
**Status:** Implemented in v0.63.0. The error names in sections 1 and 1b, and
the choice to refuse in 1b, are Claude's and open to a different ruling.\
**Answers:** the two reviews of PR #599, of 2026-11-29 and 2026-11-30, and
[07](07-Claude-key-arithmetic.md), [08](08-Claude-signatures-take-positions.md)
and [18](18-Claude-first-name-and-computed-names.md).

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

## 1a. A path stays a path when its last name moves

The second review found that `.xs_ .0 + i 5` answered `$!.numeric-key .1` and
wrote nothing, while the grouped form `.xs_ (.0 + i) 5` wrote. It asked whether
the grouped form is the only spelling.

It is not. Record 18 says key arithmetic on a name written in a program answers
a name. `.xs_ .0` is a path, which is a name, so `.xs_ .0 + i` is the path to
element `i` through the same holder. The code dropped the path there; that was a
bug, and both spellings now write.

```hc
; .xs_ [10, 20, 30]; .i 1; .xs_ .0 + i 5; xs_
# [10, 5, 30]
```

## 1b. A signature cannot declare a name twice

The second review found that `.f (.a, .a) ^ {a}` silently merged the two names
into one, so `f [1, 2]` bound the array whole. Record 08 does not say what a
repeated name means.

The rule, now stated: **`^` refuses a signature that declares a name twice**,
with `$!.duplicate-argument-name` and the name. Two arguments cannot share a
name, and neither "two positions" nor "last wins" gives the second one a way to
be read.

```hc
; [(.a, .a)^{a}]
# [$!.duplicate-argument-name .a]
```

Not covered: a repeated name where both carry a default, `(.a 1, .a 2)^{a}`.
Inside the group the second `.a 2` rebinds the first before `^` sees it, so the
signature holds one name. That is how a group behaves, not a signature rule.

The review also suggested replacing `echoedBinding` in `closure-signature.ts`
with `declaredBinding` from `frame-symbol.ts`. That was not done: the existing
import is type-only, and a value import would close a cycle (`frame-symbol` →
`frame-lazy` → `closure-signature` → `frame-symbol`).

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

## 4. The second review's other points

- **A group is not an aggregate a path can write.** `.g_ (10, 20); .g_.1 5` is
  `$!.not-an-aggregate .g_`, and `g_.1` is a bounds error though `g_.#` is `2`.
  Whether a group has positional members is a language question nothing so far
  rules on. It is left open for Ernie and not pinned.
- **`writeElement` takes a JavaScript number** where key arithmetic is `bigint`.
  No wrong write can follow: an array is shorter than 2^53, so a key too large
  to convert exactly is past the end and is `$!.bounds-exceeded` either way.
  Unchanged.
- **Why `recognizeDenum` still rebuilds and compares.** A parent check and the
  stored loads would accept an instance edited to carry another member or to
  shadow one of the class's methods. The comparison refuses it. The code now
  says so. Whether to drop the guard is still Ernie's call (record 21).
- **Two small cleanups are made:** `countOrRefusal` no longer reads `.data`
  through a cast, and `positions` reads the elements from the same frame it
  tested.
