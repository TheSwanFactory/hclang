# 06. The tutorial states the mathematics directly

**Author:** Claude (Claude Code; Agent ID Vact), 2026-12-28\
**Status:** Built, on the ruling below.

## 1. The ruling

Ernie, 2026-12-28, on PR #704:

> the tutorial got carried away by its cleverness. All the analogies just add
> clutter. These high schoolers love math! Give it to them straight but clear.

So the reader of `doc/hotel-tutorial.md` is a high-school student who likes
mathematics. The page gives each definition, an example, the result and the
reason, and uses no analogy to carry any of them.

## 2. What was taken out

| Step | Analogy removed                                  | What the page says now                                 |
| ---- | ------------------------------------------------ | ------------------------------------------------------ |
| 1    | covered coins on a table, and a friend who peeks | a Contrast has two states; the claim is asked          |
| 2    | a diary written each evening                     | a Room is a list of Contrasts, and a Floor is a length |
| 3    | two guests comparing diaries                     | a Xorridor is the differences, place by place          |
| 4    | two teams shaking hands                          | the lengths multiply                                   |
| 5    | steps forward and back, held in a hand           | `0b0` is +1, `0b1` is -1, and `settle` keeps a stack   |
| 6    | a name on the luggage                            | a history is a Room and a sign bit                     |
| 7    | covering bits with a fingertip                   | a rule on the last bits of two rows                    |
| 8    | walks east and north, and a ruler nobody gave us | `a + bi` at the point `(a, b)`, and the conjugate      |
| B    | times tables, and a row of dominoes              | HC's own operators, and induction                      |
| D    | a science experiment                             | controls: laws that are wrong in a known way           |

## 3. What was kept

- **The Hotel's own words.** Room, Floor, Xorridor, Root, home, address, strip,
  history, law, turn, shadow and ladder are the names of the construction, in
  `hc/hotel.hc` and on protology. Each is defined where it first appears.
- **`heads` and `tails`.** They are the names of the two Contrasts in both
  files. The page says once that a coin is an example.
- **The lead.** The page still opens on what is built and on the absolute
  shtuka, and still states the identification as our claim.
- **The questions.** Each Floor from 2 up still asks one question about
  multiplication before answering it.
- **Every code box.** The 50 fences are the same, character for character, so
  the names `east`, `north`, `walk` and `mirror` stay in the code, as in
  `hc/hotel.hc`. The prose says what each is.

## 4. Usual names the page now gives

XOR, conjugate, dot product, commutative, associative, zero divisor, Gaussian
integers, the Cayley-Dickson construction, projective plane, binomial
coefficient and induction. Each has a short definition beside it.

The step titles now follow `hc/hotel.hc` more closely: "A Contrast has two
states", "Rooms and Floors", "Compare Rooms", "Collect bits into strips", "Read
a strip as a number", "Give each sign a Room", "Let the turn notice when Rooms
differ" and "Climb the ladder".

## 5. Two statements that are worded more exactly

- **Floor 1 has one Room.** The page says a Room and the same Room with every
  entry replaced by its opposite are counted as one, because no Xorridor tells
  them apart. That is the first choice of record 04, section 4, and it is still
  a choice.
- **When grouping matters.** Step 7 says it matters unless one of the three
  Rooms is home, or two are the same, or one is the XOR of the other two. That
  is the count of 168 on Floor 4.

Record 05, section 2, quotes the old wording of step 2. What it says about the
Floors stands.

## 6. What was run

- `doc/hotel-tutorial.md`: 73 claims, 73 pass, as before.
- `hc/hotel.hc` and `hc/bsp-select.hc` are unchanged.
