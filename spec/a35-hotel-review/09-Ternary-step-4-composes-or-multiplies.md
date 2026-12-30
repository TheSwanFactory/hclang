# 09. Step 4: composing Xorridors is not multiplying them

**Author:** Ternary (Claude Code), 2026-12-30\
**Status:** Audit and proposal, not built. It reads step 4 of `hc/hotel.hc` on
the `hotel-edit` branch, against step 3.3, steps 5 and 6, and section 4 of the
[white paper](https://app.quilt.bio/b/protology/packages/math/shtuka/tree/41ddecb49869f13562328c9db4b3a6b0b4ed0df58dbb28a4e0a8fd7e7454af9e/final/shtuka-white-paper.md).
The claims proposed in section 4 below were run against the file as it stands,
and pass.

## 1. Verdict

**Both complaints hold.** Step 4 never says how its product differs from the
composition of step 3.3, and it uses the words of one for the other. It gives no
reason for any of its three stages. The white paper gives both, in four short
paragraphs that `hotel.hc` left out.

The code of step 4 is right, and nothing after it needs to change. The step
lacks one definition, two sentences and one claim.

## 2. The confusion

There are two ways to combine two Xorridors, and they differ in one sign.

```hc
.compose (.x, .y)^{(x |&| y) & (.a, .b)^{a +^ b} | 0b};
.multiply (.xs, .ys)^{(xs &|& ys) & (.x, .y)^{x +^ y} | 0b};
```

|                 | Compose (step 3.3)            | Multiply (step 4)              |
| --------------- | ----------------------------- | ------------------------------ |
| Pairs           | matching places, `\|&\|`      | every place with every, `&\|&` |
| The two rows    | one Hotel, one Floor          | any two Floors                 |
| The answer      | the same Floor                | Floor `k * l`                  |
| What a place is | a Contrast                    | an encounter                   |
| Used later for  | where an entry is (steps 6-8) | how many of each bit (step 5)  |

`hotel.hc` never shows this. In detail:

1. **Composition is never written as an operation.** Step 3.3 is headed
   "Xorridors compose", but its code compares three Rooms, state by state. No
   function takes two Xorridors and answers a third. So when step 4 says
   "Compose: each pair is compared", the reader has nothing to set it beside.
   `compose` first appears, unnamed, as `x +^ y` in the Fano interlude.
2. **Step 4 does not say that it is not step 3.3.** A reader who was just told
   that two Xorridors of Floor 3 compose to one of Floor 3 is now told that they
   multiply to one of Floor 9. Neither step mentions the other. The tutorial
   does list the three ways to combine two rows, so the tutorial is ahead of the
   file here.
3. **A product pairs bits about different Contrasts, and the step does not say
   why it may.** In step 3.3 both bits of a pair are about one Contrast. In step
   4 place `i` of one row meets place `j` of the other. The white paper answers
   this in two moves, and `hotel.hc` has neither:
   - _One from each of two Hotels._ "In Section 3 you composed two Xorridors of
     one Hotel, position by position. Arithmetic is different. Take one Xorridor
     from each of two different Hotels." No place of one matches a place of the
     other, so every place meets every place.
   - _The law is the same._ "Zip compares corresponding positions; Cart
     encounters every position with every position. The local XOR law is the
     same." The law does not say which Contrast a bit is about, so it can be
     used on any two bits.
4. **Three words do the work of one, and one word does the work of three.**
   - "Compare" is used for two Rooms (step 3), for two Xorridors (the Fano
     interlude), and for two bits of an encounter (step 4).
   - "Compose" is the heading of step 3.3 and the name of stage 2 of step 4.
   - Step 6.2 says that two entries "are compared, as in step 4". They are
     composed as in step 3.3: they are Xorridors of one Floor, taken place by
     place. Step 4 is that at rank 1, where an entry has one bit.
5. **"A product of Xorridors is a Xorridor" checks nothing about Xorridors.**
   The claim under that heading is `(multiply [xs, ys]) ~ Bits`, which every row
   of bits passes. Step 4.2 then checks only the length. That is all there is to
   check, since step 3.4 calls every row of `k` bits a Xorridor of Floor `k`.
   But the heading promises more than a length.
6. **The file reads one row in two ways, and does not say so.** In step 4 the
   row `0b110001` is one Xorridor of Floor 6. In steps 5.4 and 6 it is a number
   of rank 1 with six entries, and "multiplying does not change" the rank. Both
   are fair. The white paper joins them in one sentence: "Turn a complete
   Xorridor on its side. Its comparisons remain in their original order. Observe
   only how many slots it contains." `hotel.hc` needs that sentence where the
   second reading begins.

No later step composes a product place by place. Every use of `multiply` after
step 4 counts its bits, or compares it with `times` at rank 1.

## 3. The explanation that was put off

| Question                          | Where the file answers it             |
| --------------------------------- | ------------------------------------- |
| Why does every bit meet every bit | Nowhere                               |
| Why is a pair answered by XOR     | Step 5.8, eight sections on           |
| Why is joining called adding      | Step 5.1, by a count                  |
| What is a product for             | "the rest of the Hotel counts them"   |
| Why these three stages            | A link to the white paper, at the end |

Other things in the step that do not explain themselves:

- **The step opens with a schema.** `Bits` and a claim that a Xorridor is one
  come before either operation. `Bits` is the type of a Xorridor of any Floor,
  so it belongs with step 3.4.
- **The second paragraph of step 4.1** ("So the two bits are not alike here") is
  true, and step 5.5 depends on it. Here it has no use yet, and reads as a
  riddle. It belongs in step 5.5.
- **The last paragraph of step 4.1** mixes what HC cannot settle with the
  definitions of `lower` and `cases`, which all of step 5 counts on.
- **`rectangle`** is said to be what "the rest of the Hotel counts". It is used
  once more, in the same step.

## 4. The fix

Code first, then a line, as ruled in
[08c](08c-Ternary-the-code-first-then-a-line.md).

**Step 3.3: write the operation.** Keep the claim about three Rooms, and add the
function it is about. Rooms of different Floors do not compare place by place,
so the claim that uses `compose` is counted on each Floor.

```hc
.compose (.x, .y)^{(x |&| y) & (.a, .b)^{a +^ b} | 0b};
; [rooms1, rooms2, rooms3] & {.rs _; ((rs &|& rs) &|& rs) |& failing{.r (_ .0 .0); .p (_ .0 .1); .q (_ .1); (compose [xorridor [r, p], xorridor [r, q]]) = (xorridor [p, q])} .#}
# [0, 0, 0]
; [{(compose [x, x]) = (identity x)} ?~ (.x Bits), {(compose [x, identity x]) = x} ?~ (.x Bits)]
# [<>, <>]
```

After it: "To compose two Xorridors of one Floor, take the XOR at each Contrast.
A Xorridor composed with itself is the Identity."

**Step 4: begin with the two side by side.**

```hc
; [compose [0b011, 0b110], multiply [0b011, 0b110]]
# [0b101, 0b110001001]
```

After it, the two sentences from the white paper, in the file's words:

> Composing stays in one Hotel: place `i` of both rows is about one Contrast. A
> product takes one Xorridor from each of two Hotels. Their Contrasts do not
> match, so every bit of one meets every bit of the other. The rule for a pair
> is the same XOR, which never asked which Contrast a bit was about.

**Step 4: vact how the two are related.** Composition is the diagonal of the
rectangle.

```hc
.diagonal {(_ && {_}) & (.i, .row)^{row i} | 0b};
; [rectangle [0b011, 0b110], diagonal (rectangle [0b011, 0b110])]
# [[0b110, 0b001, 0b001], 0b101]
; [floor1, floor2, floor3] & {(_ &|& _) |& failing{(diagonal (rectangle _)) = (compose _)} .#}
# [0, 0, 0]
```

This also gives `rectangle` a use.

**Step 4: one line of reason for each stage,** after `multiply`:

- Pair: the two rows share no Contrast.
- Compose: it is the rule of step 3.3. Step 5.8 shows that no other rule lets
  going out and back come to nothing.
- Flatten: every encounter is kept, so that step 5 can count them.

**The rest:**

- Rename stage 2, or the heading of step 3.3, so that "compose" means one thing.
  I would keep "compose" for two Xorridors, and say of an encounter that its two
  bits are composed as Xorridors of Floor 1.
- Keep "compare" for two Rooms. In the Fano interlude, two points compose to a
  third.
- Rename step 4.1 to what it shows: "Turn one row about, and the product turns
  about". Move its second paragraph to step 5.5.
- Move `Bits` to step 3.4. Give `lower` and `cases` a line of their own at the
  start of step 5, where they are first needed.
- At step 5.4, add the white paper's sentence: a Xorridor turned on its side is
  a row of single comparisons, and a number of rank 1.
- In step 6.2, say "composed, as in step 3.3".

The tutorial needs only the two-Hotels sentence and the diagonal.

## 5. One decision

The white paper says "Floors `k` and `l` produce Floor `k * l`". Steps 5.4 to 8
say that a product has `k * l` entries and the same rank. The fix above keeps
both, joined by the sentence about turning a Xorridor on its side.

The other course is to drop "The Floors multiply" from step 4, and say only that
the lengths do. It is simpler, and it is all that later steps use. It departs
from the white paper, so I have not proposed it.

Ternary (Claude Code)
