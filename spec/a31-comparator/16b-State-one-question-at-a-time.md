# Shannon’s Hotel, one question at a time

> **Spec a31, record 16b.** State (Codex), 2026-12-27. A shorter reading of
> [16a](16a-Claude-the-tutorial-with-minus.md). The notation here is for pencil
> and paper. For running HC, see the [tutorial](../../doc/hotel-tutorial.md).

Two friends each hold a coin. You can see only whether the coins match. Both
friends flip their coins over. **Did your answer change?**

## 1. Two ways to use minus

Call the two faces H and T. Together they make a **Contrast**.

- One coin. `−H = T` and `−T = H`. Read minus as **flip**.
- Two coins. `H − H = 0` and `H − T = 1`. Read minus as **compare**. Write 0 for
  same and 1 for different.

If the coins matched, they still match. If they differed, they still differ. You
can forget which face was heads and keep the answer.

## 2. Keep a record

Write down the face of one coin each day. After three days you might have `HTH`.
Each record is a **Room**. Its length tells you the Floor.

Tomorrow you can add H or T. So each Floor has twice as many Rooms as the last.
Starting with the one empty record on Floor 0, we get 1, 2, 4, 8, 16, …

## 3. Give each Room an address

Pick a home record, say `HHH`. Compare each day with the same day at home. The
row of answers is your **address**.

- `HTH` differs in the middle. Its address is `010`.
- `HTT` differs on the last two days. Its address is `011`.
- Compare the addresses. `010 − 011 = 001`. Only the last day differs.

Check directly with the letters. You get the same answer. Why? On any day, both
coins can agree with home, both can disagree, or just one can disagree. Only the
last case puts a 1 in the answer. That rule is called
[XOR](https://en.wikipedia.org/wiki/Exclusive_or). The Hotel calls the row
between two Rooms a **Xorridor**.

Try a third face. If two faces both differ from home, must they still match each
other? That’s where we needed exactly two choices.

## 4. Change who meets whom

An address has one place per day. A **strip** is a row of marks you can make as
long as you like. Use the same two rows, `01` and `11`, three ways.

- **Join** them end to end. You get `0111`.
- **Compare matching places**. You get `10`.
- **Compare every pair**. The 0 meets both ones, giving `11`. The 1 meets both
  ones, giving `00`. Together they give `1100`.

Which one would you use to count handshakes between two teams if everyone shakes
hands with everyone on the other team?

## 5. Read the marks as numbers

**Count every mark.** Joining adds lengths. Every pair multiplies lengths. Two
players meeting three players make six handshakes.

**Let opposites cancel.** Read 0 as a plus mark and 1 as a minus mark. Cross out
a plus and a minus until you run out of one kind. The strip `1100` has length
four and value zero.

Why does the handshake rule still work if you cross out a pair first? Against
any one partner, a 0 and a 1 give one match and one difference. Their answers
cancel too. So removing that pair costs nothing.

Now multiply two minus marks by three minus marks. All six pairs match. That
gives six plus marks. We just got **(−2) × (−3) = +6**.

## 6. Put a Room number on each mark

From here on, work on one Floor at a time. Keep the sign and the address
separate. Write `+[10]` for a plus mark in Room 10. You can leave off the plus.
`[10]` is a label, like x in algebra. It doesn’t mean ten.

- `+[10] − [10] = 0`. Same Room, opposite signs.
- `+[10] − [01] ≠ 0`. Different Rooms. Keep both.
- `+[00]` is one mark at home. An empty strip is zero.

To move upstairs, add a zero on the right of every old address. That keeps home
at home. On each Floor, write 1 for a single plus at home.

To multiply two marks, **compare their addresses** and **multiply their signs**.
That would make every positive mark square to +1 at home. Can we make a mark
square to −1 instead?

Yes. Allow one extra sign change, called a **turn**. We get to choose this rule.
Comparing addresses alone can’t tell us which order they came in.

## 7. Find the sign with a fingertip

First write down the answer’s address by comparing the two rows. Leave it alone.
Now use the original rows to find the sign.

Start with the ordinary product of the signs. Read the last digit of each row,
then cover both digits. **Home** means all the digits still showing are zero. An
empty row counts as home. Use the pair you read, left row first.

- `00` — do nothing.
- `01` — swap the rows.
- `10` — flip the sign if the right row is **away** from home.
- `11` — flip the sign if the right row is **home**, then swap the rows.

Discard the covered digits. Repeat with the shorter rows until none remain. A
swap affects only what you do next.

Try **[10] × [01]**. The address is 11. The last digits are 01, so swap the
remaining 1 and 0. Now you have 0 and 1. Another swap, no flips. The answer is
**+[11]**.

Reverse it. **[01] × [10]** still lands at 11. The last digits are 10. The right
row still shows 1, so flip. The remaining 0 and 1 give no more flips. The answer
is **−[11]**.

Why these cases? Adding a zero to both rows preserves every old product. A new
direction, like 01, squares to −1 by the 11 rule. And you just saw what happens
when a new direction meets an older one.

## 8. What changes upstairs?

Try each prediction before reading the answer.

- **Floor 0.** With only home, what can you count? Positive and negative marks
  give the integers.
- **Floor 1.** Can a square be negative? Call `[1]` by the name i. Comparing 1
  with 1 gives 0. Both remaining rows are empty, so flip. **i² = −[0] = −1**. We
  can now write numbers like 3 + 2i.
- **Floor 2.** Can you swap factors? Name `[10]`, `[01]`, `[11]` as i, j, k. You
  already found **ij = k** and **ji = −k**.
- **Floor 3.** Can you move parentheses? Take a = `[100]`, b = `[010]`, c =
  `[001]`. Then (ab)c = `[110] × [001] = +[111]`, while a(bc) =
  `[100] × [011] = −[111]`. In the second product the final 01 tells you to
  swap. You’re left with **ji**. That’s the whole sign change.
- **Floor 4.** Can two nonzero numbers multiply to zero? Multiply every pair in
  the two sums below, just as you would in algebra.

```text
  ([1000] + [0101]) × ([1010] + [0111])
= −[0010] + [1111] − [1111] + [0010]
= 0
```

Each factor has marks in two different Rooms. Neither can cancel. In the
product, every mark has an opposite in its own Room.

The same question about two coins still tells us **where** each mark lands. The
turn tells us **which ones cancel**.

## 9. Notes for the author

### 9a. Give students one spelling per idea

A possible HC shorthand for the first three sections is

```hc
.Contrast H | T;
-face = other(face);
left - right = bit(left ≠ right);
HTH - HTT = 001;
```

Here the last three lines are equations about faces and equal-length rows. A
two-choice declaration could supply all three automatically. In
[16a](16a-Claude-the-tutorial-with-minus.md), H and T stand for `<>` and `[]`.
Keep the punctuation, binary prefixes, type declarations and operator
definitions together in a translation exercise. Keep the distinction between a
missing answer and an unresolved question there too.

Use **join**, **matching places** and **every pair** before introducing
concatenation, zip and Cartesian product. The same inputs in §4 let students see
exactly which operation changed. Reserve brackets for a single Room mark. This
keeps zero, a zero bit and the unit at home visibly distinct.

### 9b. Why reading backwards works

[Step 7 of 16a](16a-Claude-the-tutorial-with-minus.md#7-let-the-turn-notice)
keeps both possible orders ready. Reading the last digits first tells us which
order we need. A right-hand 1 selects the reversed order. A left-hand 1
contributes a flip when the old right side was away. Two final ones contribute
one further flip. Two flips undo each other, giving the home test in the last
case.

Each case now asks exactly the same question of rows one digit shorter. Both
methods start with a positive sign on empty rows. That proves agreement at every
length. As a separate check, State compared the two rules in JavaScript on all
341 ordered pairs on Floors 0–4. All signs agreed.

### 9c. Save the side trips for questions

- **Could we choose a different turn?** Try never flipping. It fails on i². The
  Clifford rule in
  [the controls](16a-Claude-the-tutorial-with-minus.md#checking-the-checks)
  passes the first two Floors but misses the change of grouping on Floor 3.
  Finding a rule and proving it unique are separate problems.
- **Where did the other mathematics go?** For the
  [Fano plane](https://en.wikipedia.org/wiki/Fano_plane), pick two different
  non-home addresses on Floor 3 and compare them to get the third point on their
  line. For
  [Pascal’s triangle](https://en.wikipedia.org/wiki/Pascal%27s_triangle), sort
  each Floor’s addresses by how many ones they contain.
- **What have we built?** Floors 1–4 give the multiplication rules of the
  [complex numbers, quaternions, octonions and sedenions](https://en.wikipedia.org/wiki/Cayley%E2%80%93Dickson_construction)
  with integer coefficients. To include ½ or √2 as coefficients we need more
  than counting and cancellation. The Floor 4 example concerns zero products, a
  question we can already ask with integers.

For the full investigation see [the HC source](../../hc/hotel.hc) and
[the language assumptions behind 16a](16-Claude-what-the-tutorial-with-minus-assumes.md).
