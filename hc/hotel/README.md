# Pictures for Shannon's Hotel

These pictures accompany [hotel.hc](../hotel.hc) and the
[tutorial](../../doc/hotel-tutorial.md), in the section order of `hotel.hc`,
with at most one picture for each of its sections. The caption says what the
picture must show. Use the section's own examples, so that a reader can check
the picture against the claims beside it.

The models are the figures of the
[white paper](https://app.quilt.bio/b/protology/packages/math/shtuka/tree/41ddecb49869f13562328c9db4b3a6b0b4ed0df58dbb28a4e0a8fd7e7454af9e/final/shtuka-white-paper.md),
in its
[figures folder](https://app.quilt.bio/b/protology/packages/math/shtuka/tree/41ddecb49869f13562328c9db4b3a6b0b4ed0df58dbb28a4e0a8fd7e7454af9e/final/figures/).
Where one comes close, it is named after the caption. These model names refer to
that external folder, not to files required here. The others are new.

## Style

The white paper's figures were made at different times and do not all match.
Follow the newest ones, whose names begin with `011.10b`:

- **Background:** white, with dark blue text and one short line under the
  drawing.
- **States of a Contrast:** yellow for `<>` and blue for `[]`. A letter says
  which Contrast it is: A, B, C. A bar over the letter marks the blue state.
- **Rooms:** a dark border around the whole Room, and a thin white line between
  its states, so that a Room is seen as one thing.
- **Bits of a Xorridor:** a black circle on white for `0b0`, the same. A white
  square on green for `0b1`, different.
- **A Xorridor beside Rooms:** stack its bits as the Rooms stack their states,
  one bit on each level, between the two states it compares. Never lay it flat
  beside a standing Room. Where Rooms lie on their sides, as in 5.1, it lies
  between them.
- **The two readings:** the natural reading is grey, since it does not ask which
  bit is which. The diaphoric reading is in colour, and links and fades the bits
  that cancel, but keeps them.
- **Order:** the oldest Contrast is on the left of a row, and at the bottom of a
  column.
- **Directions:** name entries `1`, `-1`, `i` and `-i`, and never by the
  compass.
- **Multiplication:** write `*`, as the text does. A cross looks like the entry
  `x`.
- **Entries (step 7 on):** an entry is one whole Xorridor. Draw its bits
  together in one box, with no gap after the first.

Some words differ from the paper's. Write "same" and "different" for the two
bits, since a Contrast here is the thing with two states. Write "Denum" for the
paper's "Diaphoric Pair". Do not number the Rooms or put one first.

Save each picture in this folder as an SVG, under the file name given, and a
matching PNG with the same base name, 1920 pixels wide. Both documents show the
PNG. Keep the SVG editable and regenerate the PNG after changing it. Give each
SVG a title and description for accessibility. A picture keeps its file name
when its section is renumbered.

## Still to draw

Two pictures are listed below and do not exist yet. Neither document shows them,
so add each to its section when it is drawn:

- `needs-a-turn.svg`, for 7.7
- `kept.svg`, for 10.2

## To touch up

The mathematics of these is right, and the text is crowded:

- `forty-nine.svg`: the line under the title runs into the title.
- `pythagoras.svg`: the 8 on the vertical axis touches the title, and the label
  `(−1, 7)` crosses the axis.
- `uprank.svg`: the vertical axis runs into the line under the drawing.
- `grouping.svg`: say which points are x, y and z, since the signs on the right
  depend on their order. Leave a space between `(xy)z` and `x(yz)`.
- `order.svg`, `grouping.svg`, `zero-divisors.svg` and `uprank.svg`: close the
  gap after the first bit of each entry, and put each entry in one box.
- `order.svg`: say "axes" for "Xorridors" in the line under the drawing, and
  "the Identity's axis" for "the Identity".

## Step 1: Start with Contrast

- **1. Start with Contrast** (`contrast.svg`)\
  One thing, two states. Neither comes first.\
  Model: the left panel of `011.10b-Prod-core.svg`
- **1.1 Contrast precedes orientation** (`exchange-states.svg`)\
  Exchange the two states everywhere, and same stays same, different stays
  different.\
  Model: `011.10b-Prod-floor-one-comparisons.svg`

## Step 2: Rooms and Floors

- **2. Rooms and Floors** (`re-entry.svg`)\
  Return to one Contrast as often as you like: it is only ever in two states.\
  Model: the right panel of `011.10b-Prod-core.svg`
- **2.1 A distinct Contrast earns each Floor** (`floors.svg`)\
  Each Floor keeps the Contrasts below it and adds one of its own.
- **2.2 A Room takes one state of each Contrast of its Floor** (`room.svg`)\
  A Room is the whole column, not its top box.\
  Model: one column of `011.02c-Prod-room-full-histories.svg`
- **2.3 Every Room has two above it** (`room-tower.svg`)\
  From Root up, every Floor has twice as many Rooms as the one below.\
  Model: `011.02b-Prod-room-tower-distinct-refinements.svg`

## Step 3: Compare Rooms via Xorridors

- **3. Compare Rooms via Xorridors** (`xorridor.svg`)\
  Lay two Rooms side by side. The Xorridor says where they differ.
- **3.1 `xorridor` does not depend on which state is which** (`opposite.svg`)\
  Replace both Rooms by their opposites, and the Xorridor is unchanged. Replace
  only one, and every bit of it turns.
- **3.2 The Identity** (`identity.svg`)\
  One Xorridor joins many pairs of Rooms. The Identity joins every Room to
  itself: draw the Room twice, with the Identity between, and not a loop.\
  Model: `011.10b-Prod-two-tubes.svg`
- **3.3 From here on the Hotel is its Xorridors** (`xorridor-tower.svg`)\
  The second tower: every row of bits, on every Floor.\
  Model: `011.03a-Prod-xorridor-full-histories.svg`

## Step 4: Xorridor algebra

- **4. Xorridor algebra** (`walk.svg`)\
  From a Room, a Xorridor leads to one Room: keep the state where it says same,
  and take the opposite where it says different.\
  Model: `011.10b-Prod-walk-there-and-back.svg`
- **4.1 Composition is defined by Rooms** (`compose.svg`)\
  Four Rooms at the corners of a square. Set out upward and turn left three
  times: the three Xorridors compose to the one on the right. Three lefts make a
  right.
- **4.2 The rule is XOR** (`xor-table.svg`)\
  The truth table, as three Xorridors: `0b0011`, then `0b0101`, is `0b0110`.
  Read down a column for each case.
- **4A. Interlude: The Fano plane** (`fano.svg`)\
  Seven points, seven lines, three points to a line. Nobody put it there. The
  Identity stands apart in a dashed box, on no line: a teaser for step 9.\
  Model: `swp-004.svg`

## Step 5: Xorridor construction

- **5. Xorridor construction** (`two-hotels.svg`)\
  Two Rooms from each of two Hotels, with different Contrasts, and the Xorridor
  between each pair.
- **5.1 Concatenation** (`concatenate.svg`)\
  Join the Rooms, and their Xorridors join.\
  Model: `swp-005.svg`
- **5.2 The cartesian product** (`multiply.svg`)\
  Pair, compose, flatten: every bit of one row meets every bit of the other. Use
  the smallest case, `0b1` with `0b110`. Draw a table of one row: `0b1` at the
  side, `0b110` across the top, and each cell the pair of its side bit and top
  bit, side by side. Never stack a pair, since a stack is one Xorridor. Each
  pair flows straight down to its composed bit, and that to its digit in
  `0b001`.\
  Model: `swp-006.svg`
- **5.2.2 It comes from Rooms** (`cartesian.svg`)\
  Three tables with what is multiplied along the edges: a Room of each Hotel,
  the other Room of each, and the two Xorridors. Each bit compares the two cells
  at its place.\
  Model: `swp-005.svg`
- **5.2.3 Turn one row about** (`turn-both.svg`)\
  Turn one row about, and the product is turned about. Turn both, and it is as
  it was.

## Step 6: Xorridor arithmetic

- **6.1 Addition is concatenation** (`natural.svg`)\
  Join two rows in grey, and count: 2 + 3 = 5. These are the whole numbers.\
  Model: `swp-005.svg`
- **6.2 The Denum** (`denum.svg`)\
  Sort the bits by kind and count each. The order is forgotten, and nothing
  else.
- **6.2.1 Resolving a Denum gives the diaphoric reading** (`resolve.svg`)\
  Pair off opposites. What is left is the integer, and the pairs are still
  there.
- **6.2.2 One Denum, two readings** (`two-readings.svg`)\
  Read three rows both ways, side by side: `0b00`, `0b0001` and `0b0111`. The
  first two share a diaphoric reading, and the last two a natural one.\
  Model: `swp-008.svg` and `swp-010.svg`
- **6.3 Multiplication is the cartesian product** (`copies.svg`)\
  Each bit of the first row adds a line: the second row for `0b0`, and its
  opposite for `0b1`. Show `0b00 * 0b001` as two copies, `0b001001` (value 2),
  beside `0b01 * 0b001` as a copy and its opposite, `0b001110` (value 0).
- **6.4 The sign rule is composition** (`sign.svg`)\
  Same times same is all same. Different times different is all same too. So
  `0b0` is the positive one.\
  Model: `swp-007.svg`
- **6.5 The laws of arithmetic hold of Denums** (`four-blocks.svg`)\
  Four blocks of encounters: two land on same, and two on different.\
  Model: `swp-009.svg`
- **6A. Interlude: The inverted pyramid of integers** (`pyramid.svg`)\
  One row for each Denum, Floors 0 to 4, Floor 0 at the bottom. The natural
  reading is the height, in grey, and the diaphoric reading is the place across,
  in green. The bits that cancel are faded, so each column keeps the same bits.
  `shadows.svg` in step 10 counts the Xorridors at each place.\
  Model: `swp-011.svg`

## Step 7: More than one axis

- **7. More than one axis** (`entries.svg`)\
  The same bits, cut into entries of one, two, three, four or five.
- **7.1 Length and rank** (`length-and-rank.svg`)\
  Length is how many entries. Rank is how many bits in each.
- **7.2 Entries come in opposite pairs** (`entry.svg`)\
  An axis is a line with an entry at one end and its opposite at the other. Rank
  1 has one, rank 2 has two and rank 3 has four. The label is on the line.
- **7.3 Length generates the pyramid** (`multiplicity.svg`)\
  Each longer row is one step to either side. The number in a place is how many
  rows reach it, and it is the sum of the two below.
- **7.4 One sign rule** (`meet.svg`)\
  Compose the two entries, and that gives the axis. The law decides at which
  end.
- **7.7 Without a turn, a product can be zero when neither factor is**
  (`needs-a-turn.svg`)\
  Two numbers of rank 2, `1 + i` and `1 - i`, meet with no turn. The four
  encounters are `1`, `-i`, `i` and `-1`. They cancel in pairs, and nothing is
  left. Draw it like `zero-divisors.svg`, which asks the same at rank 5.

## Step 8: Let the turn notice when Xorridors differ

- **8. Let the turn notice when Xorridors differ** (`noticing.svg`)\
  Three ways to notice the newest step: by itself, with one other Xorridor, and
  with two.
- **8.1 A turn that follows the Xorridors** (`turn-fold.svg`)\
  Two Xorridors go in a pair of bits at a time. One turn comes out.

## Step 9: Climb the ladder

- **9. Climb the ladder** (`ladder.svg`)\
  Five rungs above counting: integers, complex numbers, quaternions, octonions,
  sedenions. Each shows one new thing, and the last takes one away.
- **9.1 Rank 1: the integers** (`two-steps.svg`)\
  One axis, and all four multiplications, in a panel for each multiplier. Times
  1 stays, and times -1 goes to the other end. The entries are boxes. Whatever
  is an operation, arrow or text, is in purple, here and in `four-steps.svg`.
- **9.2 Rank 2: can a square be negative?** (`four-steps.svg`)\
  Two axes, and all sixteen multiplications, in a panel for each multiplier: 1
  and -1 first, as at rank 1, and then `i` and `-i`. Say that which way `i`
  turns is our choice.
- **9.2.1 The conjugate swaps the names `i` and `-i`** (`conjugate.svg`)\ The
  same four boxes twice, in the same places. Only the names `i` and `-i` are
  swapped, so `3 + 4i` becomes `3 - 4i`.
- **9.2.2 Two ways to multiply** (`two-ways.svg`)\
  Two tables of sixteen, ordinary and conjugate. The diagonals stand out: 1, 1,
  -1, -1 in the first, and 1 four times in the second.
- **9.2.3 The Denum of rank 2** (`detour.svg`)\
  Add `i` and `-i` on the way. The Denum changes, and the point does not.
- **9.2.4 Conjugate multiplication gives the magnitude** (`forty-nine.svg`)\
  A square of 49 encounters. The two blocks of 12 cancel, and 9 + 16 is left.
- **9.2.5 Conjugate multiplication gives the angle** (`angle.svg`)\
  `2 + i` and `1 + 3i` on the left, and their conjugate product `5 + 5i` on the
  right. The angle between the two is the angle from 1 to the product.
- **9.2.6 Times `i` is a quarter turn** (`plane.svg`)\
  Three steps of 1 and four of `i`. Times `i`, the walk makes a quarter turn.
- **9.2.7 The sign rule at rank 2** (`sign-rule.svg`)\
  `i * i` is on the axis of 1 and -1. The law says at which end.
- **9A. Interlude: Pythagoras' theorem** (`pythagoras.svg`)\
  A walk, its quarter turn, and the two joined: 25 + 25 = 50.
- **9.3 Rank 3: does the order matter?** (`order.svg`)\
  Round the triangle one way, two steps meet in the third. The other way, they
  meet in it turned about.
- **9.3.3 Which opposite choices leave the turn as written** (`eight-ways.svg`)\
  Eight ways to choose are the corners of a cube. Every other corner leaves the
  turn as written.
- **9.4 Rank 4: does the grouping matter?** (`grouping.svg`)\
  On the Fano plane, grouping matters for three points exactly when they are not
  on one line.\
  Model: `swp-004.svg`
- **9.5 Rank 5: can a product be zero when neither factor is?**
  (`zero-divisors.svg`)\
  Two numbers, neither zero. Their four encounters cancel in pairs, and nothing
  is left.
- **9.7.3 The four cases are the four terms** (`doubling.svg`)\
  Cut each number in two, and the four blocks are the four terms of the
  Cayley-Dickson product.

## Step 10: The numbers are a shadow of the Hotel

- **10. The numbers are a shadow of the Hotel** (`shadows.svg`)\
  Drop each Xorridor onto the number line, and the Floors stack up as Pascal's
  triangle.\
  Model: `swp-011.svg`
- **10.1 Floor 3 is a cube** (`cube.svg`)\
  Eight Xorridors are the corners of a cube. Stood on one corner, each edge
  changes the shadow by two.\
  Model: `swp-013.svg`
- **10.2 The reading respects construction** (`kept.svg`)\
  Two rows, `0b00` and `0b001`, and their shadows, 2 and 1. Concatenate them,
  and the shadows add to 3. Take the cartesian product, and they multiply to 2.
  Draw it to stand beside `forgotten.svg`, where the same reading fails.
- **10.3 The reading does not respect composition** (`forgotten.svg`)\
  Two Xorridors with one shadow. Compare each with the same third, and the
  shadows part.\
  Model: `swp-012.svg`

## The appendices

- **A.4 A tree of reference choices** (`reference-tree.svg`)\
  Clear the newest set bit to find the parent. Every Xorridor of Floor 3 hangs
  from the Identity.

- **B.1 Clifford** (`two-laws.svg`)\
  Two laws on Floor 3, side by side. They differ in 16 of the 64 squares.
- **C.5 Two ranks add at the higher** (`uprank.svg`)\
  The integers are the axis of 1 and -1 in the plane, so an integer can join a
  walk.

## Sections with no picture

The sections not listed argue in words or symbols, or repeat a picture that is
already here. If one of them turns out to need a picture, add it above. If a
section turns out to need two, split the section in `hotel.hc` first.
