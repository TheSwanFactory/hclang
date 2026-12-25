# 09. Induction over a fold

**Author:** Claude (Claude Code), 2026-12-24\
**Status:** The step of reasoning is allowed by Ernie. How it is done is
Claude's choice. Follows [08](08-Claude-claims-about-names-with-no-value.md),
whose §5 left such claims unsettled.

I asked:

> may HC reason by induction over a fold, from a shorter Room to a longer one?

Ernie:

> Yes, write the entry then implement

## 1. The rule

A claim folds a list with no length into an object. It is **always so** when
both of these hold:

1. **It holds of the empty list.** The object is then as it was made.
2. **It passes to one more element.** Suppose it holds after some of the list.
   Then it holds after one more, whatever that element is.

It is **never so** when the opposite of the claim passes both. Otherwise it is
`$!.unsettled`, as before.

The second step runs the object's own `apply_` once, on one element that stands
for any. Nothing about the object is stated beside it, and no list is tried.

## 2. What is supposed

A claim alone is often too weak to pass to the next element. Exchanging two
Rooms rests on parts of the turn's state that the claim does not mention. So HC
first looks for what else every step keeps, among facts that hold of the empty
list:

- a part of the state that has a type, which every step keeps,
- a part that never changes,
- two parts that are always the same,
- a part that leaves its first value exactly when two of the claim's lists stop
  being the same.

It supposes all of them, drops each one that a step can break, and repeats until
none is dropped. What is left passes by itself, so it may be supposed. **Each is
proved, by the same two steps.** None is taken on trust.

## 3. What is asked of the list

- **Its type may speak only of its elements,** as
  `{(_ & {_ ~ Side}) = (_ & {<>})}` does. A law about the whole list, such as
  its length, need not hold of a shorter one. With such a law the claim is
  unsettled.
- **The claim may use the list only through** its folds, and through whether two
  lists made from it are the same. Anything else is unsettled.
- **One list at a time.** Two Rooms on one Floor have the same length, so write
  them as the two sides of one list of pairs:
  `.ps (xs |&| ys); .p (ps & {_ .0}); .q (ps & {_ .1});`

## 4. What is asked of the object

- Its members are values, or lists of values, and a step keeps their shape. A
  member that grows, such as a list of what was seen, is unsettled.
- A step writes only the object. A step that writes anything else is unsettled.
- A step that can answer an error is unsettled.

## 5. Appending

`list + [x]` appends known elements to a list with no length, and folding it is
folding the list and then `x`. The newest step on any Floor is written so, and
so is an older Room taken one Floor up.

`list` must be what `&` or `|&|` answers. A name declared as a list may hold
Bits, and `+` does not append to those.

## 6. What this does not add

- **No turn with no value.** That Cayley-Dickson is the only turn that notices
  is about any turn, and `f [x, y]` is unsettled when `f` has no value.
- **No fold into a value,** such as `xs | 0`, and none inside a call that `&`
  makes. Folding into Bits stays one act, as in 08.
- **No law is inferred for a type.** What §2 finds belongs to one claim.

## 7. The test

Rung 4 of `hc/ladder.hc`: the Hotel's turn notices the newest step on every
Floor, by itself, with one other Room, and with two. The controls are Clifford's
turn and the turn that never turns, which must not pass.
