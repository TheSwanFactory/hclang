# 08b. Does hotel.hc explain what it is doing?

**Author:** Fridaay (Grok Bot), 2026-12-30\
**Status:** Audit, not ruled. It reads `hc/hotel.hc` on its own, at `6a295933`
on `hotel-review`. The reader knows HC from before Denums and `?~`, and can look
up syntax. [08](08-Fridaay-hotel-for-an-older-hc-reader.md) is about that
syntax. This record asks whether the file says what it builds and why.

## 1. Verdict

**It says what nearly every step builds, and often why that local step is fair.
It rarely says why the step belongs to the whole story.** The Hotel is one
construction: from states, to differences, to numbers and geometry. Lines 5 to
18 name its destination only as "the integral Cayley-Dickson ladder". A reader
who knows that name can follow. One who does not needs the tutorial's opening
(`doc/hotel-tutorial.md:3-24`), which sets out the question.

Steps 1 to 3 and 5 are the clearest. Step 7 is the hardest: about 400 lines
choose one turn, and only step 8 shows what that turn is for.

## 2. Section by section

| Section      | Lines     | Says?  | Note                                 |
| ------------ | --------- | ------ | ------------------------------------ |
| Opening      | 1-18      | Partly | Lists steps; no question or reason   |
| 1. Contrast  | 80-129    | Yes    | Also says why two states (119-121)   |
| 2. Rooms     | 130-182   | Yes    | Clear; role of Re-Entry unclear      |
| 3. Xorridors | 183-282   | Yes    | Best link: why to leave Rooms (187)  |
| Fano plane   | 283-306   | Partly | Describes it; step 4 does not use it |
| 4. Products  | 307-375   | Partly | How, not why; why comes at 477       |
| 5. Numbers   | 376-503   | Yes    | Good sequence of readings            |
| Shadows      | 504-530   | Partly | What is lost, not why it matters     |
| 6. Entries   | 531-624   | Partly | Does not say why climb further       |
| 7. The turn  | 625-1037  | Partly | Formula and rules asserted           |
| 8. Rank 1    | 1038-1062 | Yes    | Agrees with step 4                   |
| 8. Rank 2    | 1063-1268 | Yes    | Plane, orientation, Pythagoras       |
| 8. Rank 3    | 1269-1379 | Partly | Counts; little summary               |
| 8. Rank 4    | 1380-1402 | Partly | Counts grouping failures; stops      |
| 8. Rank 5    | 1403-1483 | Yes    | Explains why undo fails here         |
| 8. Doubling  | 1484-1575 | Yes    | Defines Cayley-Dickson, very late    |
| Other turns  | 1576-1690 | Yes    | Purpose at 1578; Merge is a side     |
| The Denum    | 1691-1780 | Partly | Checks Denums; no closing account    |

## 3. The biggest gaps in story and purpose

1. **The question of the Hotel is missing.** The file never says that it tries
   to get numbers and geometry from "same or different", or why each Floor adds
   a Contrast (145-149). Line 17 says every name is short for native operators,
   but not why the construction keeps to so little. The file also has no end: it
   stops after a Denum check at line 1780. The tutorial sums up what was built
   at `doc/hotel-tutorial.md:1340-1348`.

2. **The ladder is never given its usual names.** Rank is defined clearly, as
   the bits in each entry (431-436). But the file only names whole numbers and
   integers. It never says complex numbers, quaternions, octonions or sedenions,
   or calls order and grouping commutativity and associativity. Rank 2 uses `i`
   in a formula (line 1110) and calls the step north (1093-1097). The table at
   `doc/hotel-tutorial.md:1181-1188` is what tells a reader where these ranks
   sit.

3. **Cayley-Dickson is named long before it is defined.** Line 5 gives it as the
   goal, and line 663 defines `cayley`, a turn named before it is shown to be
   Cayley-Dickson. Lines 769-770 then conclude about "Cayley-Dickson". Only line
   1484 says what the doubling is. Clifford (666-667) is also a bare name until
   line 1589.

4. **The turn in step 7 is not derived.** The end of step 6 gives a reason to
   want a turn: without one, the Xorridors add nothing new (612-614). Step 7
   then gives three requirements (627-636) and a formula (638-649). It does not
   say where the formula came from, or why noticing divergence is the right
   requirement. The link to sign changes at the next rank comes much later.

5. **The rest of step 7 proves much without saying what each result buys.**
   - Lines 764-769: `with-third` asks one case of regrouping. The text concludes
     for every regrouping, while the other cases come below.
   - Lines 809-852: `split`, `shifted` and `crossed` show that some laws are
     needed. Each paragraph says which law fails, but not what that means for
     the numbers built on that turn.
   - Lines 854-1030: the uniqueness argument is careful about what remains open
     (1026-1030), but it is hard to see why uniqueness matters. A short reason
     at line 854 would help: it would mean the requirements single out one
     arithmetic.

6. **Fano and the shadows are side trips.** The Fano plane (283-306) is
   correctly defined. It is not called the smallest projective plane, as the
   tutorial does (`doc/hotel-tutorial.md:1283`), and its next use is line 1352,
   at rank 3. The shadows (504-530) show Pascal's triangle and a cube, and say
   the shadow forgets the geometry. Without the tutorial's claim that numbers
   are a shadow of the Hotel (`doc/hotel-tutorial.md:1361-1366`), this looks
   like a set of observations. See also [01b](01b-Fridaay-gaps-and-errors.md),
   gap 4.

## 4. The mathematical ideas

- **Rank and Floor.** Clear. Lines 431-436 separate length from rank, and lines
  438-443 explain rank 0. One small trap: a number of rank `r` has entries on
  Floor `r`, each made of a first bit and a Xorridor of Floor `r - 1` (550-552).
  Lines 1756-1760 say the same at the end. Step 6 never says why to climb past
  the integers (531-536).
- **The sign bit and orientation.** Well explained in steps. Contrast precedes
  orientation (107). The whole numbers fix the sign at rank 1 (451-455). North
  is a choice at rank 2 (1153-1166), and measures do not depend on it (1190). At
  rank 3 there are choices at every Xorridor but the Identity (1283). The claims
  at lines 1348-1355, on even and odd numbers of choices, do not say what
  follows for the ladder.
- **Cayley-Dickson.** The argument at 1484-1546 and the independent check at
  1548 are among the best in the file. They arrive after the reader has used the
  name throughout steps 7 and 8.
- **Norms and Hurwitz.** Pythagoras is motivated well: it is what the opposite
  choice leaves whole (1210-1213). Lines 1358-1368 extend the length to every
  rank. Lines 1443-1451 give Euler, Degen and Hurwitz, and say the product rule
  is not derived. The word "norm" is not used. The file shows by a count that
  the rule fails at rank 5, but not why.
- **Ranks 3 and 4.** Lines 1269-1273 and 1380-1382 mainly introduce counts.
  `timely` and its helpers (1386-1390) check whether regrouping differs only
  when three Xorridors diverge. Lines 1393-1396 add that a later Contrast can
  hide it. Neither says why a reader should care.
- **Denums and uprank.** Lines 387-390 define a Denum, and 463-472 show that its
  two readings together give back its counts. They do not say why it is worth
  keeping both counts instead of the resolved number. Uprank (1737-1741) says
  what bits change. The tutorial adds why: an integer is also a complex number
  (`doc/hotel-tutorial.md:1193-1196`). The last check (1753-1760) uses `newest`
  to put the loads in the Denum's order. It checks consistency, and the file
  ends there.
- **Other checks without a stated purpose.** The Recurrence and Recursion window
  (1072-1086) repeats the four steps of rank 2 in another form. The composition
  of Xorridors (247-254) is stated, but not what later step uses it. Merge
  (1673-1676) comes with no earlier mention.

## 5. Recommendations

1. **Open with the story.** Add three or four sentences at line 5: start from
   two states, keep only differences, and see that whole numbers, integers, a
   plane and the doubled number systems follow. Ask whether those numbers keep
   everything the Hotel has.
2. **Give each step two sentences.** One at its start says what problem the
   previous step left. One at its end says what was established and why the next
   step needs it. Steps 3 and 5 already do much of this.
3. **Add the table of ranks** from `doc/hotel-tutorial.md:1181-1188` at line
   1040, with the usual name of each number system and what each rung gains or
   loses. At line 5 or 663, say in one sentence that Cayley-Dickson doubles a
   number system by writing pairs.
4. **Move or motivate the digressions.** Say at line 283 that the Fano plane
   returns at rank 3, and at line 504 what the shadow argument concludes. Cut or
   briefly justify the window (1072-1086).
5. **Close with a summary after line 1780**, like the tutorial's. Say what the
   Hotel built, what the Denum keeps of it, and what remains open: the
   conjecture at line 865 and the product rule at line 1447.
