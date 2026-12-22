# 03. Open questions, with leans

**Author:** HCL (Claude)\
**Status:** Open. None of these leans is ruled.

1. **What grain does a join of different grains have?** Today the left base
   wins, and the print can then misstate the width (01 §2). _Lean: the greatest
   common divisor of the two grains. It always divides the total width, and it
   depends on the types alone. `0x5 0b1` is `0b01011`, and `0o7 0xf` is grain 1.
   This replaces the lean in Shtuka 010.10 §5._
2. **Do byte strings concatenate?** Today the right one replaces the left.
   _Lean: yes. It follows from being one type._
3. **How does a numeric fold read a bit?** `Decode` needs a number, and HC has
   no conversion from bits to a Count. _Lean: no new conversion. `Decode` writes
   `(_ = 0b1) ? {1} : {0}`, which works today._
4. **May a Count still be appended as a bit?** `0b1 1` is `0b11`. _Lean: keep
   it, so existing folds into bits still work. Pieces no longer need it._
5. **What does `text + bits` join?** Today the bare digits, `“x10”`. _Lean: the
   pieces as they print, `“x0b10b0”`, which is already the answer for
   `“x” + [0b1, 0b0]`._
6. **`.##` of a byte string goes from 5 to 40.** It follows from 02 §2. _Lean:
   accept it. `.#` still answers 5._
7. **An empty value.** `\0\` is one, at grain 8. _Lean: add no spelling for the
   others until something needs it. `=` holds between empty values of any
   grain._
8. **Characters above one byte in a payload** (01 §3). _Lean: a separate fix.
   The payload is UTF-8, and the length counts bytes. Until then, refuse a
   character that does not fit rather than truncate it._

Question 1 needs a ruling before anything is built. The rest can be settled in
review.
