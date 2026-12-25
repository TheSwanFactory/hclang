# 08. Claims about names with no value

**Author:** Claude (Claude Code), 2026-12-24\
**Status:** §1 is ruled by Ernie. §2 to §5 are Claude's choices, made at Ernie's
direction to use best judgement for gaps in the brief of
[State 002.12f](https://app.quilt.bio/b/protology/packages/math/state/tree/0c798dc18f90564b77e7c6ff248e33527593b98929a4c30e0137fa5e83b2d202/issues/002-integral-cd-ladder-from-states/002.12f-Judge-two-leans-accepted-and-the-brief-as-a-file.md).
Built in PR #659.

The job, in Ernie's words:

> When seeking to vact a general fact about HC behavior, I want to be able to
> attach/infer invariants to a schema, So HC can reason abstractly about typed
> names instead of concretely enumerating each individual case.

## 1. The rulings

- For two Contrasts, `-b` is the opposite, and `a - b` is the xor, which is a
  bit. Same is `0b0`, and differ is `0b1`.
- Minus between two numbers stays subtraction. Asked as a contrast, `(p - q) ?:`
  is `<>` when they differ and `()` when they are the same.
- Nothing is defined on a list. Lists are zipped and folded explicitly.

| Asked                         | Was                | Now               |
| ----------------------------- | ------------------ | ----------------- |
| `[0b1 - 0b0, 0b1 - 0b1]`      | `$!.flop-domain -` | `[0b1, 0b0]`      |
| `[<> - (), <> - <>, () - ()]` | `$!.flop-domain -` | `[0b1, 0b0, 0b0]` |
| `[1 - -1, 1 - 1]`             | `[2, 0]`           | `[2, 0]`          |

Two Bits of more than one bit, and two different kinds, are still errors.

## 2. How a claim is asked

**A claim is a closure, and `?:` asks it.** `{a = -(-a)} ?:` reads "as a
contrast", and a claim as a contrast is always so or never so. This needs no new
mark. A closure as a contrast used to answer `<>` whatever it held, which said
nothing.

| Answer                   | When                          |
| ------------------------ | ----------------------------- |
| `<>`                     | always so                     |
| `()`                     | never so                      |
| `$!.unsettled { claim }` | the Invariants do not say     |
| any other error          | the claim itself answers that |

What is not known is a name with a type and no value, a name of the claim's own
signature, or `_`. Each stands for anything of its type. Outside a claim such a
name still answers `$!.name-unset`.

A claim is about the values for which every step in it answers. `0b0 - <>` is an
error, and does not make `{(s - s) = 0b0}` false.

## 3. How a law about two Contrasts is stated

**As an Invariant with a signature.** The ruling of §1 is then one law:

```hc
.Side <.^ <?:>; .?+ [?:.?+, {-_ ~ Side}, (.a, .b)^{(a - b) = ((a = b) ? 0b0 : 0b1)}];>;
```

- **The brief's three claims follow from it.** `{(a - a) = 0b0}`,
  `{(a - -a) = 0b1}` and `{(-a - -b) = (a - b)}` are none of them written. The
  third uses `?:.?+`, that an opposite's opposite is itself.
- **`{-_ ~ Side}` says what an operator gives back.** A law may name its own
  type. Asking whether a value is a `Side` then asks it of the opposite, which
  asks it of the value. What is already being asked is not asked again.
- **One value is checked with itself.** `x ~ Side` calls the law with `x` for
  both names. So a law of several names is checked on each value and trusted
  between two. A law that is false of two different members would be believed.
- **`?:.?+` is restated,** because the nearest `.?+` is the one used (06 §3).

**This law cannot be on `<?:>` itself.** Numbers are Contrasts, and their minus
is subtraction: `1 - -1` is `2`, and `-1 - 1` is `-2`. So
`{(-a - -b) = (a - b)}` is false of `<?:>`, and HC leaves it unsettled. Asked as
a contrast it holds of numbers too, from the law `((a - b) ?:) = -(a = b)`.

## 4. How a list of Contrasts with no value is written

**As a type that says so of its elements,** with the operators there are:

```hc
.Room <.?+ {(_ & {_ ~ Side}) = (_ & {<>})};>;
.p Room;
```

It gives no length, and defines nothing on a Room. A claim about `p & f` is
settled for any one element. Since `p` may be empty, what differs in every
element is not "never so".

## 5. What is settled, and what is not

- **Rules exist for** `=`, `-`, `?:`, `+^`, `+&`, `+|`, `? :`, `~`, `&`, `|&|`,
  `&|&`, a list with a known length, and a fold into Bits. Anything else asked
  of a name with no value is `$!.unsettled`, and `$!` cannot catch it.
- **A fold is one act.** Two folds are `=` when the lists are. Nothing is known
  of what a fold of an unknown length answers, so a claim that needs induction
  is not settled.
- **A type is used only as far as its laws can be read.** One law with no rule
  leaves `~` for that type unsettled.
- **Work is bounded.** Running out is `$!.unsettled`, and never an answer.
- **A name stands for a value with no members of its own.**

## 6. How it is tested

`hc/ladder.hc` holds the brief's ladder. Rungs 1, 2 and 3 are reached. Rung 4 is
marked `$!.unimplemented`.

`evaluate.claims.test.ts` makes random claims, and calls every one that is
settled on each listed member of its types. While this was built, that found one
wrong answer: two equal answers of `&` were taken to have equal elements when
both lists could be empty.
