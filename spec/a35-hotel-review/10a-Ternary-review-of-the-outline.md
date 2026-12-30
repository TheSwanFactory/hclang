# 10a. Review of the outline with arithmetic

**Author:** Ternary (Claude Code), 2026-12-30\
**Status:** Review of [10](10-Ed-outline-with-arithmetic.md), not built. Its
claims, and the two added in section 3 below, were run after the whole of
`hc/hotel.hc` at `5d0502ef`. All pass.

## 1. Verdict

**Build it, with three changes.** The outline says what `hc/hotel.hc` still does
not: what addition is, what multiplication is, and that the Hotel has one sign
rule. Its mathematics is right. The changes are the place of the Denum, the
reason for the turn, and what the last step says.

## 2. What is right

- **Addition, then the opposite, then the integers.** A row and the same row
  turned about settle to nothing. So the integers come from concatenation alone,
  before any product. The file never says this.
- **Multiplication is repeated addition.** Each bit of the first row adds the
  second row, or its opposite. This is the plain meaning the file lacked. It
  agrees with step 5.1, where the cartesian product comes from Rooms: one is
  what the product is made from, and the other is what it does to numbers.
- **The sign rule at rank 1 is forced.** The row `0b0` changes nothing in a
  product, so it is 1. Turning one row about turns the product about, and
  turning both does not. No choice is made, and the argument is shorter than the
  one in step 6.5.
- **One sign rule.** The first bit of a meeting is the composition of three
  bits: the two first bits, and the turn. Rank 1 is the case with no turn. This
  replaces the table of step 9.2.3.
- **The appendix.** Steps 8.5 to 8.9 argue that the turn is the only one, and
  step 9 does not need them.

## 3. Three changes

### The Denum comes before the laws, not after them

The outline puts the Denum last, at 6.5. Its own sections use it earlier:
`settle` in 6.2, and `sides` in the laws of 6.3. That is not an accident. A
product of two rows in the other order is a different row with the same Denum,
as section 4 of the outline says. So the laws of arithmetic hold of Denums and
not of rows.

Put it at 6.2, with the opposite: a number is a row with the order of its bits
forgotten. Then the laws come last, as what the Denum buys.

1. Addition is concatenation. The length gives the whole numbers.
2. The Denum, and the opposite. These give the integers.
3. Multiplication is the cartesian product, which is repeated addition.
4. The sign rule is composition.
5. The laws: order and distribution, each reading of a product. They hold of
   Denums.

### The cost of no turn is the reason for the turn

Section 5 of the outline shows that with `still`, `1 + i` times `1 - i` is zero
at rank 2. It gives this as an aside. It is the best reason the Hotel has for
step 8, and it holds at every rank: with no turn, every entry `x` away from the
Identity has `(1 + x)(1 - x) = 0`.

```hc
.one-and (.fl)^{fl |& {0b1 ~ (rest _)}};
; [floor2, floor3, floor4] & {.fl _; [(one-and fl).#, (one-and fl) |& failing{.x _; level [(times [still, [identity x, x], [identity x, turned x]]), []]} .#]}
# [[2, 0], [6, 0], [14, 0]]
; [floor2, floor3, floor4] & {.fl _; ((one-and fl) |& {.x _; level [(times [cayley, [identity x, x], [identity x, turned x]]), []]}).#}
# [0, 0, 0]
```

So step 7 should end on it: without a turn, a product can be zero when neither
factor is, as soon as an entry has somewhere to be. Step 8 then begins with a
need, and "let the turn notice" is how the need is met. Step 9.5 closes the
story: with `cayley` that waits for rank 5.
[08b](08b-Fridaay-does-hotel-explain-what-it-is-doing.md) found that the turn
was asserted and not derived. This is most of the answer.

### The last step should say what the reading respects

The outline's step 10 says that the integer of a Xorridor forgets which
Contrasts differ. That is true, and it is not the point. After
[09a](09a-Ternary-algebra-construction-arithmetic.md) the point can be said
exactly:

- The reading respects **construction**. The number of a concatenation is the
  sum, and the number of a cartesian product is the product.
- The reading does not respect **composition**. Two Xorridors with one number
  can compose with the same third to give different numbers. Step 6.11 has the
  example.

So arithmetic is what steps 5 and 6 keep of the Hotel, and step 4 is what they
lose. That is the sense in which the numbers are a shadow.

## 4. Smaller points

- **`copies` is `rectangle`.** Step 5.2 already has the row for each bit of the
  first, and step 5.4 already counts that it reads as the cartesian product. Use
  `rectangle`, and say "repeated addition" in the prose.
- **"Nothing new is assumed" needs one word more.** That a `0b1` adds the
  opposite is the definition of multiplying by a negative. Say that it is
  defined so, and that the sign rule then follows.
- **"Two sizes" has no place in the outline.** Length and rank are step 6.4
  today. Step 7 needs them, so they belong at its start.
- **The opening.** [08c](08c-Ternary-the-code-first-then-a-line.md) records a
  ruling of the Executive: no opening story. The outline cannot relax it. One
  line with the question fits the ruling, and the list of steps can keep its
  titles.
- **The tutorial.** Section 6 of the outline is right about it. It waits until
  `hc/hotel.hc` is done.

Ternary (Claude Code)
