# 09a. Rung 4 is reached

**Author:** Claude (Claude Code), 2026-12-24\
**Status:** Built. §2 to §4 are Claude's choices, where building
[09](09-Claude-induction-over-a-fold.md) needed more than it says, or less.

## 1. What is settled

The Hotel's turn notices the newest step on every Floor. HC settles this in
`hc/ladder.hc`, for older Rooms with no value and no length:

| Asked of every Floor             | `cayley` | Clifford's turn | `still`        |
| -------------------------------- | -------- | --------------- | -------------- |
| By itself, the newest step turns | `<>`     | `<>`            | `()`           |
| With one older Room              | `<>`     | `$!.unsettled`  | `$!.unsettled` |
| With two, the newest step first  | `<>`     | `$!.unsettled`  | `$!.unsettled` |
| With two, second, and third      | `<>`     | `$!.unsettled`  | `$!.unsettled` |

The two controls are unsettled because each claim is so of some Rooms and not of
others. Every answer takes about half a second or less.

**The states carry no law.** `.State <0b0, 0b1>;` is the whole type. Nothing is
stated about the turn, a Room or a Floor.

## 2. A type that lists its values

`.State <0b0, 0b1>;` admits those two values and no others. So a name of that
type is one of the two, and a claim that holds each way holds.

This is not counting cases. It is taken of one state, never of a Room, and a
Room may have any number of states. It also replaces laws that 08 §3 can only
trust between two different values, such as `(a +^ b) = (b +^ a)`.

A Contrast lists nothing, so nothing here gives a side a bit.

## 3. What is looked for

09 §2 lists what HC supposes and then proves. Two kinds had to change:

- **When two parts of the state are the same.** 09 only asked when a part leaves
  its first value. With two older Rooms, what matters is that the answer and the
  answer exchanged are the same just when one Room is home or the two are the
  same. The claim itself says that condition, so conditions are taken from what
  the claim says.
- **How the lists are related.** If `p` is home and `q` is home, then `p` is
  `q`. Each question about two lists is followed by itself, so this link is
  supposed and proved like the rest.

**A few short lists of real values are run first, only to discard.** A supposed
fact that one of them breaks is dropped, and a claim that is so of one and not
of another is unsettled at once. Nothing is ever concluded to be so from them.

## 4. Small rules

- **`x ? y` and `x : y` ask whether `x = ()`** when `x` has no value. Only nil
  is `=` to `()`. A type that refuses nil says that it is not.
- **A fold skips nil,** because an object never sees it.
- **Appending what may be nil is unsettled,** since `[1] + [()]` is `[1]`.
- **Fold `xs & {_}` and not the bare name `xs`.** `{0b1} ~ Strip` is `<>`, so a
  name may hold code, and folding code runs it.
- **Folding into a marked name is unsettled.** The fold writes what it holds.
- **A step that writes in one way of `? :` is unsettled**
  ([08a](08a-Claude-a-claim-may-not-write-by-chance.md)). Write
  `@n (c ? {x} : {y})`, which writes once.
- **A law that folds a list cannot be read,** and leaves its type's claims
  unsettled.
- **When nothing has the types, a claim is unsettled.** It would be both always
  and never so.

With one older Room, "it is home" is written `(r & {_}) = (home r)`, for the
reason that a bare `r` may be Bits.

## 5. How it is tested

`evaluate.claims.test.ts` makes random objects, folds random lists into them,
and calls each claim that is settled on short lists of its type. While this was
built, more than 25,000 such claims were made. About a third were settled, and
none disagreed with a call.

**One wrong answer was found, by reading and not by those.** None of the first
20,000 objects wrote in only one way of `? :`, and one that did was settled
wrongly. The same fault was in claims as first built, and 08a records it. The
random objects now write that way too, and with the fix taken out they find it.

One older answer changed. `((a = b) ? {-a} : {-b}) = -b` was unsettled, and is
`<>`, because of the first rule in §4.

## 6. The next rung

`hc/ladder.hc` has a rung 5: that Cayley-Dickson is the **only** turn that
notices. `Notices` is now a type whose law is the claim about every Floor, so
`turn ~ Notices` is `<>` and `still ~ Notices` is `()`. What HC has no rule for
is `f [x, y]` when `f` is a turn with no value.
