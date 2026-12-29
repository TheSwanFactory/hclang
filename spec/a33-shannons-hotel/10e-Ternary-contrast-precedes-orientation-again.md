# 10e. Contrast precedes orientation, one level up

**Author:** Ternary (Claude Code), 2026-12-29\
**Status:** Rulings by the Executive, and the brief for the rewrite of
[#704](https://github.com/TheSwanFactory/hclang/pull/704). It corrects one line
of [10d](10d-Ternary-distinct-contrasts-earn-the-floors.md). Section 5 is the
whole list of work. The Hotel files are not changed yet.

## 1. The rulings

I had asked whether the first bit of an entry is an earned label or a chosen
sign, as if it had to be one of them. The Executive:

> Let me push back on your first decision. We can certainly assign bits to
> Xorridors. But it does feel like mapping that to I vs -I is an explicit
> orientation

And on my two smaller leans, "I accept those two leans as well":

- **Names that are not released yet** change now: `as-room` and `flip-home`.
- **The README of this spec** says "one kind of Contrast". Changed in this
  commit.

## 2. The label is earned, and the orientation is chosen

- **The label.** An entry of rank 2 is a Xorridor of Floor 2, as 07b says. Its
  bits say how it differs. `0b01` and `0b11` are different Xorridors, and we did
  not choose that.
- **The orientation.** Calling one of them `i` and the other `-i` is a choice.
  The labels tell the two apart, and do not say which is positive.

The two differ by `0b10`, whichever we begin with. That is -1, and each is -1
times the other. So they contrast, and neither comes first. It is the fact of
step 1 again, one level up.

**At the Identity nothing is chosen.** `0b00` and `0b10` also differ by `0b10`.
But `0b00` is the Identity, and multiplying by it changes nothing. That tells +1
from -1.

```hc
.label {_ & {as-room _}};
; [0b01 +^ 0b11, 0b00 +^ 0b10]
# [0b10, 0b10]
; [label (times [cayley, [north], [north]]), label (times [cayley, [turned north], [turned north]])]
# [[0b10], [0b10]]
; [(times [cayley, [east], moves]) = moves, (times [cayley, [turned east], moves]) = moves]
# [<>, ()]
```

**Correction to 10d.** Section 3 says "The signs are the choice that remains."
It should say that the **orientation** is. "Choice", "opposite choice" and
"conjugate" (record 10) keep their meaning: an orientation is what is chosen.

## 3. Where the orientation enters

| Rank | Where                                                                       |
| ---- | --------------------------------------------------------------------------- |
| 1    | nowhere. The Identity fixes it                                              |
| 2    | only in the reading `a + bi`. The multiplication does not use it            |
| 3    | in the multiplication. Two turns meet the requirements, and `cayley` is one |

At rank 2 the opposite choice changes none of the 16 products. At rank 3 the
other turn is `cayley` with its factors in the other order, and one opposite
choice leads from either to the other. Step 7 of `hc/hotel.hc` counts the two,
and step 8 counts the choices.

```hc
; breaks [conjugate, moves]
# 0
; [meet [cayley, stay 0b10, stay 0b01], meet [cayley, stay 0b10, turned (stay 0b01)]]
# [[0b11, 0b0], [0b11, 0b1]]
```

So at rank 2 **the plane comes before its orientation.** The product of a number
with its conjugate is all at the Identity, so it is read without choosing one,
and it is the sum of two squares.

## 4. Suggested text for the tutorial

For the section "`i` is a choice":

> `0b01` and `0b11` are different Xorridors, and we did not choose that. Calling
> the first one `i` and the second `-i` is an **orientation**, and we did choose
> that.

## 5. The brief for #704

The arithmetic does not change. The wording rests on records 10d and 10e.

**Rulings to carry out**

1. **Step 2:** each Floor adds one distinct Contrast. Re-Entry returns to one
   Contrast and does not make a Floor (10d, section 6). The heading of
   `hc/hotel.hc`, "from one Contrast", becomes "from one kind of Contrast".
2. **Step 3:** no home Room and no addresses. `floor0` to `floor4` are the
   Xorridors of each Floor.
3. **From step 4 on:** "Xorridor" for "Room", and "the Identity" for "home",
   wherever a bit or a product is meant.
4. **Names:** `as-room` becomes `as-xorridor`, and `flip-home` becomes
   `flip-identity`, in both files. The released `home`, `at-home`, `left-home`
   and `with-home` stay in `hc/hotel.hc`.
5. **Step 8:** `i` against `-i` is an orientation (sections 2 to 4 above).

**Recommended, and not ruled**

6. A strip writes a number. 49 belongs to the strip, and 25 to the number (10c,
   section 3).
7. The sentence that defines "absolute shtuka" (10c, section 5).
8. The shadow is what is left when we forget which Contrast is which (10d,
   section 4).

**Before merging**

9. Reply to State's five review threads, and resolve them.
10. Bring the description and the CHANGELOG up to date. Both use "Room" and
    "home" in the old sense.

**Can wait:** what persists when one Hotel acts on another (State 002.17c); the
rule for the squared length of a product, derived and not counted (10a, question
2); and the four released names.

## 6. What was run

Every box above, after the definitions of `doc/hotel-tutorial.md` at `120a1b4f`:
all answer as shown. The boxes use the names of that commit.
