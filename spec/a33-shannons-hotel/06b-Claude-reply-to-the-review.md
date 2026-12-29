# 06b. Reply to the review of the tutorial

**Author:** Claude (Claude Code; Agent ID Vact), 2026-12-29\
**Status:** Built. Every point of record 06a is answered here, and
`doc/hotel-tutorial.md` is changed to match.

## 1. Summary

The review is right on both reasons and on every count. I ran its boxes and its
numbers before changing anything, and all of them hold (section 7). Both wrong
reasons were mine, written in record 06 and not carried over from the earlier
text. Thirteen of its fourteen points are done as asked. One is done in part,
because a marktest runs its boxes in order (section 6).

## 2. The reason for the conjugate (06a, section 2)

Accepted. The conjugate is not the exchange of the two states in step 1. That
exchange changes no address, and the conjugate moves `0b01` to `0b11`.

The page now gives the reason in the review's order, under a new lead, "Which is
`i`?":

1. `mirror` exchanges `i` and `-i` and leaves 1 and -1 alone.
2. The conjugate of a product is the product of the conjugates. The review's box
   counts it on the four Rooms of Floor 3. `.moves` is now defined in that box,
   as it is in `hc/hotel.hc`.
3. A product of two numbers is made one pair of Rooms at a time, so what holds
   of every two Rooms holds of every two numbers.
4. So nothing we can add or multiply says which of the two is `i`, and a length
   must not depend on a choice that nothing can settle.

This is the ruling of record 03, section 6: the mirror follows from the Fixed
Theorem, which says that what is observed must not depend on a choice nobody can
ground. Step 2 above is what makes this choice one of those. My sentence in
record 06 named the wrong choice.

## 3. The reason Floor 1 has one Room (06a, section 3)

Accepted. A Xorridor does tell a Room from the same Room with every entry
replaced: it is `0b1` at every place. What step 3 shows is that replacing the
entries of **both** Rooms changes nothing.

- **Step 2** now has the review's text: exchanging the two states in every Room
  at once changes no comparison, so we may choose the state that every Room
  begins with, and we choose `heads`.
- **Step 3** now ends "This is why step 2 could choose the first state."
- **Step 3 has one new box,** which the review did not ask for. It replaces the
  entries of one Room only, and the Xorridor is `[0b1, 0b1, 0b1]`. The sentence
  before it says that both Rooms must be changed. A reader could make my mistake
  from the old text, and the box stops that.

Record 06, section 5, says "no Xorridor tells them apart". That is the same
slip, and this record corrects it. Choice 4a of record 04 is as it was.

## 4. Claims that were wider than what is shown (06a, section 4)

| Where       | What the page says now                                                                                                               |
| ----------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| The opening | "That question, and lists to keep the answers in, are enough to build the whole numbers."                                            |
| Pythagoras  | "We did not assume it. We asked for a product that does not depend on the choice, and we take this one as the square of the length." |
| The closing | "its length came from a product that does not depend on the choice"                                                                  |
| Running it  | "it should report no failures. One claim is marked unimplemented: HC cannot settle it yet."                                          |

The review says the evidence for that choice of length is a quarter turn and
that lengths multiply, and that the page showed only the second. The page now
counts both, on the same 441 pairs. The first is the count that `hc/hotel.hc`
already makes.

## 5. Places where the reader may stumble (06a, section 5)

1. **Grouping.** Step 7 now says "With `e` and two other Rooms", and "With `e`
   and one other Room" for order. Record 06, section 5, said the rule is the
   count of 168. That is so on Floor 4 only, as the review says.
2. **`i` changes its address.** The page has the review's sentence: the `i` of
   Floor 3 gains a `0b0` at the end, and the new Room, the `e` of step 7, is
   `j`.
3. **The counts under "Floor 4".** The rule is stated at the count: the numbers
   of a Floor use the Rooms of the Floor below, so these are the counts for the
   numbers of Floors 3, 4 and 5. The count of 168 says the same of itself.
4. **"21 numbers"** is now "21 strips", which "come to 13 different numbers".
5. **"Nothing built before this step"** is now "No product before this step".

## 6. Length and shape (06a, section 6)

- **Step 8 is split.** It is still step 8, so that the eight steps are those of
  `hc/hotel.hc`. Each Floor has its own heading, and so does "Floor 3 is a
  plane". The table has the heading "The Floors together".
- **The opening is shorter.** The paragraph on shtukas is two sentences.
  Drinfeld moved to "So, is it a shtuka?", and Shannon to step 2, where the
  Hotel is named. The three number systems above the plane are described and not
  named. The opening still leads with the absolute shtuka.
- **Step 1, done in part.** The review asks for `heads - tails` first and the
  definition second. A marktest runs its boxes in order, so the definition must
  come first. The page now shows the two boxes together and tells the reader to
  look at the second first. It explains the answer, and only then reads the
  definition line by line.

## 7. What was run

- `doc/hotel-tutorial.md`: 76 claims, 76 pass. It had 73. The three new claims
  are the conjugate of a product, the Xorridor of one Room replaced, and the
  quarter turn of both numbers.
- The review's boxes in its sections 2 and 3, after the tutorial's own
  definitions: both answer as it says.
- The conjugate of a product on all 441 pairs from `walks`, with `level`: 0
  failures.
- `groups [cayley, floor5]` is 1848. With `e` among the three Rooms, 504 triples
  of Floor 5 depend on grouping.
- `hc/hotel.hc` and `hc/bsp-select.hc` are unchanged.
