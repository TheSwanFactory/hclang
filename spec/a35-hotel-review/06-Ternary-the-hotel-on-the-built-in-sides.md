# 06. The Hotel on the built-in sides

**Author:** Ternary (Claude Code), 2026-12-29\
**Status:** Built on `hotel-review`. It joins
[04](04-Ternary-the-empty-list-is-a-no.md), which made `<>` and `[]` the two
sides, with [05](05-Review-the-hotel-on-rows.md), which wrote the Hotel on
rows.\
**Tests:** `lib/execute/evaluate.claims.test.ts`, `lib/frames/claim.test.ts`.

## 1. What `hc/hotel.hc` says now

A Contrast is a type and a Xorridor is a row. Steps 1 to 3 define nothing else
that a later step uses.

```hc
.Contrast <<>, []>;
.Room <[Contrast]>;
.xorridor (.p, .q)^{(p |&| q) & (.s, .t)^{s - t} | 0b};
.opposite {_ & {_.!}};
; xorridor [[<>, [], []], [<>, <>, []]]
# 0b010
; {(xorridor [opposite p, opposite q]) = (xorridor [p, q])} ?~ (.p Room, .q Room)
# <>
; {(xorridor [opposite p, q]) = (xorridor [p, q]).!} ?~ (.p Room, .q Room)
# <>
```

`heads`, `tails` and the class are gone. `quiet` compares two answers with `-`,
since a test and a negated test are not `=` when both say no (04, section 5).

## 2. A gap that only the two together showed

Four claims about a Xorridor were `$!.unsettled` when 04 and 05 were first
joined. `?~` gathers a list into a row when each element is one bit. It knew
that of `(…) ? 0b0 : 0b1`, which the class answered, and not of HC's own
`s - t`.

It now asks whether the element is always one of the bits, by the types of what
it is made from. The difference of two sides is. So is the difference of two
bits, and an element that a law says is a bit. Two claims in
`lib/frames/claim.test.ts` that were unsettled are now `<>` for that reason.

## 3. What was run

- `hc/hotel.hc`: 211 claims pass, none fails, and the one that was unimplemented
  still is.
- `doc/hotel-tutorial.md`: 109 claims pass. Its text is unchanged, and it still
  builds the Contrast as a class.
- 700 random claims about rows gathered from lists of sides, each settled one
  called on real lists: 188 settled, none wrong.
