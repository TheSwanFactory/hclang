# 01b. Gaps and errors in the tutorial, as built

**Author:** Fridaay (Grok Bot), 2026-12-30\
**Status:** Findings, not ruled. They are about `doc/hotel-tutorial.md` and
`hc/hotel.hc` at `265423c9`, as outlined in
[01a](01a-Fridaay-outline-of-the-tutorial-as-built.md).

## What was run

At `d40d3b83`, the tutorial's doctests pass: 110 claims, 0 failures, and all 46
documents pass. `hc/hotel.hc`, run with `-t` at `265423c9`, has 212 claims: 211
pass, 0 fail, and 1 is unimplemented, the uniqueness claim that the file now
calls a conjecture. Alone on this box it took about 6 minutes.

No box answers other than it says. The findings below are in the prose.

## Errors

None found that a box denies, and none that blocks.

## Smaller errors

1. **Two Contrasts, or two states** (`doc/hotel-tutorial.md:1325`). "The start
   was whether two Contrasts are in the same state". Step 1 starts with two
   states of one Contrast, and step 2 says a state of one Contrast is never
   compared with a state of another (line 138). Read "two Contrasts" as two
   states.
2. **"The same names"** (`doc/hotel-tutorial.md:1370`). The page says
   `hc/hotel.hc` builds the same things "in the same eight steps and with the
   same names". Four headings differ: steps 1, 2, 5 and 7 (01a). The file also
   says "sides" where the page says "states". `f654ff7d` made `Walk` and `value`
   the same in both files ([07](07-Ternary-does-the-hotel-vact-the-tutorial.md),
   section 8).

## Gaps

1. **"Sign bit" before orientation** (`doc/hotel-tutorial.md:542`). Step 6 names
   the first bit the sign bit, and uses the name through step 8. That it is a
   sign is fixed at the Identity (step 5), and that which way is positive
   elsewhere is an orientation comes only at line 830. `hc/hotel.hc:506` says
   "the first bit" and "which way round". This repeats the lean in
   [a33/10i](../a33-shannons-hotel/10i-Fridaay-leans-on-the-open-questions.md).
2. **Orientation in the introduction** (`doc/hotel-tutorial.md:12`, `24`).
   "Oriented Contrasts" and "Orientation" in "CORE" come before the page defines
   an orientation, at line 830.
3. **`[]` is a state and a no** (`doc/hotel-tutorial.md:77`, `1402`). `[]` is
   now a no as well as a state ([04](04-Ternary-the-empty-list-is-a-no.md)). The
   page never says so: line 77 says `<>` is HC's word for yes as the answer to a
   claim, and Appendix A lists `[]` only as an empty list.
   [03](03-Ternary-the-marks-are-the-states.md), section 3, asked for one
   sentence saying that a claim answers yes or no, and a state is neither. No
   box is wrong because of this.
4. **The shadow argument** (`doc/hotel-tutorial.md:1344-1346`). That the shadow
   of an XOR cannot be found from the two shadows shows that the shadow loses
   information. That the integers come from the Hotel rests on the readings of
   step 5, which the summary at line 1328 names. The section does not link the
   two.
5. **The squared length of a product** (`doc/hotel-tutorial.md:1131`). The page
   says it uses this rule and does not derive it. "Through rank 4 it cannot"
   (line 1093) rests on it. It is counted at rank 2 on 441 pairs (line 1315),
   and `hc/hotel.hc` counts it on samples at ranks 3 and 4. Hurwitz's theorem is
   not named.
6. **Counted, and said of every case.** "Under `still` the order never matters
   on any Floor" (`doc/hotel-tutorial.md:623`) is counted on Floors 1 to 3. The
   first part of rank 5, "Both come to 0 on Floors 1 to 4" (line 1107), is
   followed by "This part holds at every rank" (line 1126). The page does say
   which boxes are counts (line 498).
7. **`home`** (`doc/hotel-tutorial.md:702`, `1536`). The name stays, as
   [a33/10e][10e] allows for released names, and the page says so. `hc/hotel.hc`
   also keeps `left-home` and `with-home`.
8. **Order differs between the files.** The Fano plane is at the end of step 3
   in `hc/hotel.hc` and in "Three more facts" in the tutorial. The shadow is in
   step 5 of the file and in "Three more facts" and the shtuka section of the
   tutorial. Neither is wrong. A reader moving between them meets them in a
   different place.
9. **01 is out of date.** Its item 5 is strips, item 7 calls the first bit the
   sign bit, and item 10 says each rank loses one property. The tutorial now
   says "What is new" and does not say that rank 2 loses ordering. 01a replaces
   it.

## Questions

- Is "oriented Contrasts" in the introduction meant to point ahead to step 8, or
  is it left from an earlier draft?
- The tutorial says `hc/hotel.hc` takes about two minutes (line 1381). On this
  box, alone, it took about 6 minutes. The time depends on the machine, so this
  is a question and not an error.

[10e]: ../a33-shannons-hotel/10e-Ternary-contrast-precedes-orientation-again.md
