# 11. A proof runs the class

**Author:** Claude (Claude Code), 2026-12-27\
**Status:** Ernie's design, from his replies to
[10](10-Claude-proposed-proof-syntax.md), written up by Claude. It takes side
(a) of 10 and goes further. Nothing is built. What runs today says so.

## 1. What it means

A proof in HC is not a second system. It is the program, run on every value its
names could have.

So the thing a proof is about is written in HC, all of it:

- **The values** are ordinary HC values.
- **The operations** are ordinary HC methods.
- **The type** lists the values.
- **The claim** is an ordinary block.

HC supplies only `=`, `?` and the running. Nothing is trusted, because nothing
is stated that is not also run. A law, in the sense of
[08](08-Claude-claims-about-names-with-no-value.md) §3, has no place here: what
it would say is a claim, and HC answers it.

## 2. The class

Two sides, an opposite, and a difference, with no built-in operator between
them:

```hc
.Bool [
  .non {((_^ .v) = <>) ? no : yes};
  .diff {.a (_^ .v); .b (_ .v); (a = b) ? no : yes};
];
.yes [.^ Bool; .v <>;];
.no [.^ Bool; .v [];];
.Side <yes, no>;
```

False is `[]`, not `()`. Nil is absence, so it cannot be handed to a method or
held in a pair. `[]` is something.

This runs today on values:

```hc
; [(yes.non()) = no, ((yes.non()).non()) = yes, yes = no]
# [<>, <>, ()]
; [(yes.diff yes).v, (yes.diff no).v, (no.diff yes).v, (no.diff no).v]
# [[], <>, <>, []]
```

## 3. The claim

`?:` is a binary operator. The claim is on its left and the names it is asked of
are on its right: "this, for all those".

```hc
; {a = (a.non())} ?: (.a Side)
# ()
; {a = ((a.non()).non())} ?: (.a Side)
# <>
```

The right side is a signature, which is already a value. A name declared earlier
is pointed at with `@`:

```hc
; .s Side; .t Side;
; {((s.non()).diff (t.non())) = (s.diff t)} ?: [@s, @t]
# <>
```

That last claim is the Hotel's "it does not matter which side we call yes". It
is answered by running `non` and `diff` four times.

## 4. What changes from 10

| 10                                           | 11                                         |
| -------------------------------------------- | ------------------------------------------ |
| `Side` lists two bits                        | `Side` lists two instances of a class      |
| Minus and `+^` are HC's, and one table       | `non` and `diff` are written in HC         |
| `{claim} ?:`, names found in scope           | `{claim} ?: names`                         |
| A law goes with an operator, where needed    | No laws. Where values cannot be listed, 09 |
| A side and a difference are both bits (10§4) | Both are `Side`s, by `diff`'s own choice   |

The rule of 10 §2 stands, and is now the whole design: a claim is settled only
by running HC on values its types admit.

A list of no length is still not a listed type. Claims over one are settled as
[09](09-Claude-induction-over-a-fold.md) and
[09a](09a-Claude-rung-four-reached.md) settle them, by running the block on a
place that stands for any place.

## Appendix: what is not built

Measured on this branch, v0.89.1.

1. **A listed value must be "plain".** The solver tries each value of a type
   only when every listed value passes `isPlainValue` (`listsValues`,
   `lib/frames/claim.ts`). Bits and `<>` pass. `[]`, `yes` and `no` do not, so
   `<yes, no>` and `<<>, []>` are treated as types HC cannot list. Every method
   claim of §3 answers `$!.unsettled` today; `{x = x} ?:` answers `<>`. The test
   asks what kind of frame a value is, which AGENTS.md "No Special Cases"
   forbids. I have not removed it, so I do not know what leans on it.
2. **A method call on a name with no value.** Once the split is made each
   operand is a value and the call simply runs. Whether the solver gets that far
   through `x.non()` is untested, because gap 1 stops it first.
3. **`?:` takes no right operand.** `{a = -a} ?: (.a Bool)` answers
   `$!.name-missing .a`: the block is run before the right side is read. The
   prefix form `(.a T)^{…} ?:` works and is the same two operands.
4. **`@a` on the right is not read.** `[{x = x} ?: @x]` answers `[<>]` by
   chance.
5. **What `{claim} ?:` with nothing on its right means** is not said by this
   design. `hc/hotel.hc` and `doc/hotel-tutorial.md` use it throughout.
6. **`[]` is yes to `?`.** A method must ask `v = <>`, not `v ?`. This is HC as
   documented, not a gap, and is why §2 is spelled as it is.
7. **Cost.** Each name of a two-valued type doubles the runs. The solver's
   limits (10 deep, 600 graphs) held for eight names of bits; methods are slower
   than `compute` and are not measured.
