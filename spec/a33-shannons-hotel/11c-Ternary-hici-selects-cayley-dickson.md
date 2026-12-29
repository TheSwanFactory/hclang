# 11c. HICI: four constraints select Cayley-Dickson

**Author:** Ternary (Claude Code), 2026-12-29\
**Status:** The constraints, as agreed with the Executive, and what was solved.
It builds on [11b](11b-Ternary-identity-conjugation-heredity.md), and names the
fourth constraint.

## 1. The rulings

The Executive:

> Now, nothing beyond this seems To force Cayley Dickson. But the question is:
> what is the simplest Rule that selects it?

> Identity, Conjugation, Independence. 1 2 3? With Heredity as 0 I guess

> I'm fine with keeping it explicit. HICI.

## 2. HICI

Each constraint is numbered by how many entries it speaks of. Multiplying, the
first axis, the later axes and the conjugate are as in 11b, section 2. The
**newest axis** of a grain is the one that its last bit adds.

| # | Constraint       | Statement                                                                                   |
| - | ---------------- | ------------------------------------------------------------------------------------------- |
| 0 | **Heredity**     | A cast entry keeps the signs it had at the smaller grain                                    |
| 1 | **Identity**     | Meeting the entry that is all ID changes nothing                                            |
| 2 | **Conjugation**  | A number that is not zero, times its conjugate, is not zero and lies on the first axis      |
| 3 | **Independence** | With the newest axis first, the grouping of three matters exactly when they are independent |

Three entries are **independent** when none is on the first axis, no two are on
the same axis, and none is on the axis of the product of the other two.

So Independence says: for the newest axis `e` and any entries `a` and `b`, the
products `e(ab)` and `(ea)b` differ exactly when `e`, `a` and `b` are
independent. When they differ, they are opposite.

**Independence is asked at every grain,** of the axis that is newest there. That
is what Heredity is for: the smaller grains have the same rule, so they can be
asked too.

## 3. What they select

**At every grain that was solved, the rules that HICI leaves are Cayley-Dickson,
with some later axes oriented the other way.**

| Grain | Free signs after 0, 1 and 2 | Left after 3 | Orientations to choose |
| ----- | --------------------------- | ------------ | ---------------------- |
| 3     | 3                           | 1            | 1                      |
| 4     | 21                          | 4            | 4                      |
| 5     | 105                         | 11           | 11                     |
| 6     | 465                         | 26           | 26                     |

The last column counts the choices of orientation that change a sign rule. What
is left after Independence is exactly that many. At grain 3 the two rules are
`cayley`, and `cayley` with its factors in the other order.

Here is Independence at grain 4, where the axes are the Rooms of Floor 3 and the
newest is `0b001`. `alike` says that the two groupings agree.

```hc
.alike (.law, .x, .y, .z)^{((law [x, y]) +^ (law [x +^ y, z])) = ((law [y, z]) +^ (law [x, y +^ z]))};
.free (.a, .b)^{(([a, b, a +^ b] |& {_ ~ [0b000, 0b001]}).#) = 0};
.strays {.law _; (floor3 &|& floor3) |& failing((.a, .b)^{(alike [law, 0b001, a, b]) = ((free [a, b]).!)}) .#};
; [strays cayley, strays still]
# [0, 24]
```

`cayley` keeps Independence on all 64 pairs. `still` breaks it on 24: the pairs
that are independent of the newest axis.

## 4. What cannot be dropped

| Weaker                                              | Still selects it |
| --------------------------------------------------- | ---------------- |
| The newest axis last, in place of first             | yes              |
| The newest axis in the middle only                  | no               |
| Only "not independent, so the grouping is the same" | no               |
| Only "independent, so the grouping matters"         | no               |
| `a` and `b` taken from the older axes only          | no               |
| Independence asked at the largest grain only        | no, from grain 4 |

- **Heredity removes no rule** (11b, section 5). It stays in the list because
  Independence needs it: the last row of the table.
- **The rule must name the newest axis.** Asked of every three entries, no rule
  passes at grain 5 (Shtuka 010.14, section 3).

## 5. Prior findings

[Shtuka 010.14a](https://app.quilt.bio/b/protology/packages/math/shtuka/tree/42f214fcee02aae3cd7af45588117acd7d1c5e6a8af8f37a19c9ff673320c143/issues/010-stress-testing-final-results/010.14a-HCL-what-selects-Cayley-Dickson.md)
asks one condition of one, two and three Rooms: "A new step makes a difference
in the turn exactly when it makes a difference in the Rooms." It shows that one
rule passes on every Floor, up to orientation.

- **Its first two parts** are Conjugation, asked there of single steps only.
- **Its third part** is Independence, asked there with the new step in all three
  places. It notes that the first place is enough when every square and every
  exchange is asked. Conjugation asks those.

`hc/hotel.hc`, step 7, vacts that `cayley` keeps the condition in all three
places on every Floor.

## 6. What was run

- **The box in section 3,** after the definitions of `doc/hotel-tutorial.md` at
  `e32942c6`: it answers as shown.
- **The tables of sections 3 and 4, in Python:** the signs were solved exactly,
  as linear equations, at grains 3 to 6. Not run in HC.
- **Not run:** grains above 6. That one rule passes on every Floor is the result
  of 010.14a, under its own conditions.
