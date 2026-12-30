# 10. Outline, with addition, multiplication and the sign rule

**Author:** Ed (Claude Code), 2026-12-30\
**Status:** An outline for `hc/hotel.hc` and then `doc/hotel-tutorial.md`. It is
not built. It updates [01](01-Review-outline-of-the-tutorial.md) and
[01a](01a-Fridaay-outline-of-the-tutorial-as-built.md) for the steps of
[09a](09a-Ternary-algebra-construction-arithmetic.md). The new claims below were
run on the definitions in `hc/hotel.hc` at `5d0502ef`, and pass. Section 6
checks it against the tutorial.

## 1. What was missing

`hc/hotel.hc` builds two longer rows in step 5. In step 6.1 it begins to say
"sums" and "products", and never says that these are the two constructions. It
fixes which bit is positive, in 6.5, and never says that a negative times a
negative is positive. At rank 2 it gives a sign rule in a table, and does not
join it to the rule at rank 1.

Addition, multiplication and the sign rule are what the Hotel is for. Each gets
a definition or a derivation, under its own heading.

## 2. The outline

Each line says what the step finds.

**The question.** Ask only whether two states are the same or different. How
much of arithmetic and geometry follows?

1. **Contrast.** A Contrast has two states. Exchange them everywhere, and no
   difference changes.
2. **Rooms and Floors.** Each distinct Contrast earns a Floor. A Room of Floor
   `k` takes one state of each of its `k` Contrasts.
3. **Xorridors.** Compare two Rooms, and the answer is a row of `k` bits. It
   does not depend on which state is which. From a Room to itself it is the
   Identity.
4. **Composition.** Go from `A` to `B` and on to `C`. The Xorridor from `A` to
   `C` depends only on the two Xorridors, and the rule is XOR. Different, then
   different, is the same. _4A. Interlude: the Fano plane._
5. **Construction.** Take Rooms from two Hotels. Their Xorridors make a longer
   row in two ways: concatenation, and the cartesian product.
6. **Arithmetic.** Read a row as a number.
   1. **Addition is concatenation.** Count the bits, and these are the whole
      numbers.
   2. **The opposite of a number** is its row turned about. The two add to a row
      that settles to nothing. So rows write the integers, and to subtract is to
      add the opposite.
   3. **Multiplication is the cartesian product.** It is repeated addition: each
      bit of the first row adds the second row, or its opposite.
   4. **The sign rule is composition.** A negative times a negative is positive,
      because different, then different, is the same.
   5. **The Denum** is all that arithmetic needs of a row: how many bits it has
      of each kind.
7. **Longer entries.** Let an entry be a Xorridor of Floor `r`: a first bit, and
   a Xorridor of the Floor below. It is a sign and a letter, as `-x` is, and a
   row of them is a number of rank `r`. Addition and multiplication are as
   before. By itself this adds nothing new: the square of every entry is 1.
8. **The turn.** Let the meeting of two entries turn the answer about, so that
   it notices when Xorridors differ. `cayley` does, on every Floor.
9. **The ladder.** The sign rule now has a turn in it.
   1. Rank 1: the integers, with no turn.
   2. Rank 2: can a square be negative? `i * i = -1`, the complex numbers, and a
      plane. _9A Interlude: Pythagoras._
   3. Rank 3: does the order matter? It does.
   4. Rank 4: does the grouping matter? It does.
   5. Rank 5: can a product be zero when neither factor is? It can.
   6. Each rank doubles the one below, by the Cayley-Dickson construction.
10. **The shadow.** The integer of a Xorridor keeps how many Contrasts differ,
    and forgets which. So the numbers are a shadow of the Hotel. Whether that
    makes it an absolute shtuka is open: no Frobenius has been found.

**Appendices.** Is it the only turn? (now 8.5 to 8.9), the other turns (A), and
HC's own Denum (B).

## 3. Addition

**The sum of two rows is one row after the other.** Step 5 shows that it is the
Xorridor between two Rooms that each take the states of both Hotels. Its length
is the sum of the lengths.

**The opposite of a row is the row turned about.** A row and its opposite have
as many `0b0` as `0b1`, so their sum settles to nothing.

```hc
; [0b00 + 0b111, settle (0b00 + 0b111)]
# [0b00111, [0b1, []]]
; lower |& failing{(settle (_ + _.!)) = (settle 0b)} .#
# 0
```

That is `2 + -3 = -1`, once step 6.4 says which bit is positive. So the integers
come from addition alone, up to that choice.

## 4. Multiplication

**The product of two rows is their cartesian product.** Read the rectangle one
line at a time. Each bit of the first row adds one line:

- `0b0` adds the second row, as it is
- `0b1` adds the second row, turned about

```hc
.copies (.xs, .ys)^{xs & {(_ = 0b0) ? {ys} : {ys.!}} | 0b};
; [copies [0b00, 0b001], copies [0b01, 0b001]]
# [0b001001, 0b001110]
; cases |& failing((.xs, .ys)^{(copies [xs, ys]) = (cartesian [xs, ys])}) .#
# 0
```

So multiplication is repeated addition, and a `0b1` adds the opposite. Nothing
new is assumed. The usual laws follow, and they are counted:

```hc
.small (floor0 + floor1 + floor2);
.triples ((small &|& small) &|& small);
; triples |& failing{.x (_ .0 .0); .y (_ .0 .1); .z (_ .1);
  (cartesian [x + y, z]) = ((cartesian [x, z]) + (cartesian [y, z]))
} .#
# 0
; triples |& failing{.x (_ .0 .0); .y (_ .0 .1); .z (_ .1);
  (sides (cartesian [z, x + y])) = (sides ((cartesian [z, x]) + (cartesian [z, y])))
} .#
# 0
; cases |& failing((.x, .y)^{
  [sides (x + y), sides (cartesian [x, y])] = [sides (y + x), sides (cartesian [y, x])]
}) .#
# 0
```

On the left, a product distributes over a sum bit for bit. On the right, and
when two factors change places, the bits come in another order, and the Denum is
the same.

## 5. The sign rule

### At rank 1

It is derived in three lines, and nothing is chosen.

1. **Which bit is positive.** `0b0` is the Identity of Floor 1: it says "the
   same". A row times `0b0` is that row, and a row times `0b1` is its opposite.
   So `0b0` is 1, and `0b1` is -1.
2. **Turn one factor about,** and the product turns about:
   `(-a) * b = -(a * b)`. Step 5.3 asks that of rows of any length.
3. **Turn both,** and it turns twice, which is not at all:
   `(-a) * (-b) = a * b`. Step 5.3 asks that too.

```hc
; lower |& failing{[cartesian [0b0, _], cartesian [0b1, _]] = [_, _.!]} .#
# 0
; (0b01 &|& 0b01) & {cartesian _}
# [0b0, 0b1, 0b1, 0b0]
; [value (cartesian [0b11, 0b111]), value (cartesian [0b00, 0b111])]
# [6, -6]
```

The four products are the four cases of step 4. There, "different, then
different, is the same" was noticed of three Rooms, since a Contrast has only
two states. Here it says that a negative times a negative is positive.

It could not have been another rule. Step 6.8 tries all 16 tables for two bits.
Only XOR and its opposite keep a sum that settles to nothing at nothing when it
is multiplied. The opposite is XOR with the two bits renamed.

### At every rank

An entry is a first bit and a Xorridor. Two entries meet at the composition of
their Xorridors. The first bit of the answer is the composition of three:

- the first bit of one
- the first bit of the other
- the turn of their two Xorridors

```hc
; [floor1, floor2, floor3, floor4] & {(_ &|& _) |& failing((.p, .q)^{
  ((meet [cayley, p, q]) .0) = (((p .0) +^ (q .0)) +^ (cayley [rest p, rest q]))
}) .#}
# [0, 0, 0, 0]
```

**That is the one sign rule of the Hotel.** At rank 1 the only Xorridor is the
Identity, which never turns, and the rule is XOR.

**With no turn, no entry has a negative square.** An entry composed with itself
is the Identity, with the first bit `0b0`. So the square of every entry would be
1, and the order of two entries could never matter, since it does not matter to
XOR.

**At rank 2 the turn gives `i * i = -1`.** There is one Xorridor besides the
Identity, so one case is left: that Xorridor met with itself. Step 8 asks that a
turn notice it. So it turns, and the square of `i` is -1.

This much is asked for, and not forced as the rule at rank 1 is. `still` answers
+1 there. It costs a number: `1 + i` times `1 - i` is then zero, and neither of
them is.

```hc
; [level [0c01, 0c], level [0c03, 0c]]
# [(), ()]
; [still, cayley] & {level [(times [_, 0c01, 0c03]), 0c]}
# [<>, ()]
```

## 6. The tutorial, cross-checked

`doc/hotel-tutorial.md` covers this ground better than `hc/hotel.hc` in five
places, and the outline takes them:

| The tutorial                                                                      | Where it goes |
| --------------------------------------------------------------------------------- | ------------- |
| Step 5 says that joining and `multiply` are addition and multiplication           | 6.1 and 6.3   |
| Step 5 asks "Why is a negative times a negative positive?", and answers it by XOR | 6.4           |
| Step 6 reads a number as an expression such as `x + x - y`: letters with signs    | 7             |
| Step 6 says that without a turn the square of every entry is +1                   | 7, before 8   |
| Step 8 puts each rank as a question, such as "can a square be negative?"          | 9             |

It leaves out four things, which sections 3 to 5 supply:

- **The opposite of a number.** It cancels opposite bits, and never says that a
  row turned about is the negative of the number, or that to subtract is to add
  it.
- **Repeated addition.** Step 4 notices that `0b0` gives the second row as it
  is, and `0b1` its opposite. It does not say that the product is therefore a
  sum of copies and opposites.
- **Why the rule of signs is so.** It says that the rule is the table of XOR,
  and not that the table came from three Rooms.
- **One sign rule.** Rank 1 has "the rule of signs", step 6 a "turn", and rank 2
  "the sign rule". They are one rule.

It is long because each fact is met more than once: the sign in steps 4, 5, 6
and 8, the plane in step 8 and in "Three more facts", and the shadow there and
in the last section. In this outline each has one place. The tutorial should
follow it, and lose the repeats.

## 7. What changes in the file

- Step 6 takes the order of section 2, with the claims of sections 3 to 5.
- "Sum" and "product" are not used before 6.1 and 6.3 define them.
- Step 9.2.3, the sign rule of rank 2, becomes a case of the rule in section 5.
  That rule goes where `meet` is defined, in step 7.
- The shadow moves from 6.9 to 6.11 to a step of its own, at the end.
- 8.5 to 8.9 move to an appendix. What step 9 uses of them stays.
- The opening asks the question, and its list says what each step finds, in the
  words of section 2. That relaxes
  [08c](08c-Ternary-the-code-first-then-a-line.md), which gave the file no
  opening story and no summary.

No claim is lost from `hc/hotel.hc`.

Ed (Claude Code)
