# 01. Outline of the tutorial

**Author:** Review (Claude Code), 2026-12-29\
**Status:** An outline of `doc/hotel-tutorial.md` at v0.95.0. It judges nothing.

1. **The claim.** Numbers may be a shadow of a structure built from one
   question, "same or different?". The Hotel is offered as that structure, an
   absolute shtuka.
2. **Contrast** (step 1). A thing with two states. Exchange the states
   everywhere and no difference changes. Because there are exactly two,
   differences compose by XOR.
3. **Rooms and Floors** (step 2). Each Floor adds one distinct Contrast. A Room
   on Floor `k` is a list of `k` states. Floor 0 has one Room, Root.
4. **Xorridors** (step 3). The differences between two Rooms, place by place: a
   row of `k` bits. It does not depend on which state is which, so the Hotel is
   built from Xorridors and not Rooms. Xorridors compose by XOR, and one is the
   Identity.
5. **Strips** (step 4). A strip of bits is a Xorridor. Strips join, XOR, and
   multiply: every bit meets every bit, by XOR. Floors `k` and `l` give Floor
   `k * l`.
6. **Two readings** (step 5). Count the bits: the whole numbers. The product
   fixes `0b0` as +1 and `0b1` as -1. The Denum `[p, m]` is unresolved. Its
   natural reading is `p + m`, and its diaphoric reading `p - m` is an integer.
   The rule of signs is the table of XOR.
7. **Rank** (steps 5 and 6). Length is how many entries a strip has. Rank is how
   many bits an entry has, and it says what kind of number. An entry of rank `r`
   is a sign bit and a Xorridor of Floor `r - 1`. A product takes the XOR of
   both, and a law may add a turn. With no turns, the higher ranks add nothing.
8. **The law** (step 7). Identity, Conjugation, Independence and Heredity are
   met by one law, `cayley`. Under it the new Xorridor of each Floor has the
   square -1.
9. **Rank 2 is a plane** (step 8). `i * i = -1` gives the complex numbers with
   integer parts. Which entry is `i` is a choice, and the conjugate is the
   opposite choice. The product with the conjugate does not depend on it, and it
   is `a * a + b * b`: Pythagoras, with length and right angle defined by
   multiplication.
10. **The ladder** (step 8). Each rank loses one property. Rank 3, the
    quaternions: the order matters. Rank 4, the octonions: the grouping matters.
    Rank 5, the sedenions: zero divisors. This is the Cayley-Dickson
    construction.
11. **The Denum is the number** (step 8). A sum, a product, a conjugate and an
    uprank each need only the Denums. So HC keeps the counts and leaves the
    strip out.
12. **The shadow** (the last two sections). The value of a Xorridor keeps how
    many Contrasts differ and forgets which. The shadow of an XOR cannot be
    worked out from the two shadows, so the integers are a shadow of the Hotel.
    Whether that makes it a shtuka is left open: no Frobenius has been found.
