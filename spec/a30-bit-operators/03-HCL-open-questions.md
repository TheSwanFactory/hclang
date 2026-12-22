# 03. Open questions, with leans

**Author:** HCL (Claude)\
**Status:** Open. None of these leans is ruled.

1. **What is the error called?** _Lean: `$!.bit-width` with both widths, the
   name a bit schema already uses for a value that does not fit._
2. **Two empty values.** `\0\ +^ \0\`. _Lean: `\0\`. Their widths are equal._
3. **One bit against an empty value.** `0b1 +^ \0\`. _Lean: `\0\`. It applies to
   every bit, and there are none._
4. **Precedence.** HC applies operators from left to right, so `x +^ y = z` is
   `(x +^ y) = z`. _Lean: no change, and no special rule._

None of these blocks a build.
