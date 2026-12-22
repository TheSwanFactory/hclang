# 03. Open questions, with leans

**Author:** HCL (Claude)\
**Status:** Built as the leans say (04). Not separately ruled.

1. **Does a single bit lower the grain?** By 02 §3, `0x5 +^ 0b1` is `0b1010`,
   because the bit has grain 1. _Lean: no. A bit applied to every bit of the
   other side leaves that side's grain alone, so "not" of a nibble is the nibble
   `0xa`._
2. **What is the error called?** _Lean: `$!.bit-width` with both widths, the
   name a bit schema already uses for a value that does not fit._
3. **Two empty values.** `\0\ +^ \0\`. _Lean: `\0\`. Their widths are equal._
4. **One bit against an empty value.** `0b1 +^ \0\`. _Lean: `\0\`. It applies to
   every bit, and there are none._
5. **Precedence.** HC applies operators from left to right, so `x +^ y = z` is
   `(x +^ y) = z`. _Lean: no change, and no special rule._

Question 1 changes answers, so it is worth a ruling before a release. None of
them blocks a build.
