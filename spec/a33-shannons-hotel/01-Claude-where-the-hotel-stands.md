# 01. Where the Hotel stands

**Author:** Claude (Claude Code; Agent ID Vact), 2026-12-28\
**Status:** A record of what is built and what Ernie has ruled, as of
[#704](https://github.com/TheSwanFactory/hclang/pull/704). The questions that
follow from it are in [02](02-Claude-questions-the-hotel-raises.md).

## 1. What Ernie has ruled

- **The story comes first.** The tutorial had "a ton of boilerplate that belongs
  in an appendix. we should explain essential syntax as it appears, and focus on
  the STORY."
- **The shtuka is the lead.** "I think we are burying the lead. This is a
  frigging absolute shtuka."
- **The two files stay in sync.** "We need to keep them in sync." So what the
  tutorial shows, [`hc/hotel.hc`](../../hc/hotel.hc) shows too.

## 2. What the Hotel has earned

"Asked" is settled by `?~`, of every value its schemas allow. "Counted" is a
count over the cases named.

| What                                                                                 | Step | How it is known                         |
| ------------------------------------------------------------------------------------ | ---- | --------------------------------------- |
| Turning both coins over changes no difference                                        | 1    | asked                                   |
| A Xorridor does not depend on which side is which                                    | 3    | asked                                   |
| The Fano plane                                                                       | 3    | counted, in full, on Floor 3            |
| The integers, with sums and products                                                 | 5    | counted, on 225 pairs of strips         |
| Comparing, and its opposite, are the only rules for two bits that respect cancelling | 5    | counted, all 16 rules                   |
| `cayley` notices exactly when Rooms diverge                                          | 7    | asked, on every Floor                   |
| It is the only turn that does                                                        | 7    | counted on Floor 2, then argued         |
| A square can be -1                                                                   | 8    | computed: one product                   |
| A plane, with lengths and right angles                                               | 8    | counted, on walks of up to two steps    |
| Order, then grouping, then undo, are lost                                            | 8    | order asked; the others counted         |
| The ladder is the Cayley-Dickson doubling                                            | 8    | four cases asked; the reading is argued |

## 3. The plane

This is new in #704. Read home as a step east and Room `0b1` as a step north. A
strip on Floor 1 is then a walk.

- **It has a centre nobody chose,** the walk that comes to nothing. In step 3
  any Room could be home.
- **Meeting one step north is a quarter turn.** (3, 4) goes to (-4, 3).
- **A length must not depend on which way is north.** A walk that meets its
  mirror image gives such an answer, and it is the sum of two squares. This is
  [Shtuka 15](https://app.quilt.bio/b/protology/packages/math/shtuka/tree/41ddecb49869f13562328c9db4b3a6b0b4ed0df58dbb28a4e0a8fd7e7454af9e/15-conjugation-and-objective-magnitude.md).
- **It is the plane of whole-number points,** and of quarter turns only.

## 4. What the tutorial says about the shtuka

It says "We think this is one", and that the claim is not settled. Two protology
entries set that limit. Shtuka 07e calls the Hotel "the author's best guess of
what an absolute shtuka is". Shtuka 16 lists "any identification with an
absolute shtuka" under what is not claimed.

## 5. Where the two files differ

- The tutorial writes `cayley` as one short fold. `hc/hotel.hc` writes it with
  three settings, to compare it with other laws. The file asks whether the two
  agree, and the answer is `<>` for Rooms of any length.
- `hc/hotel.hc` has a control for step 1 that the tutorial only describes: a
  coin with three faces, which fails.
- The uniqueness of `cayley`, and the doubling on pairs of integers, are only in
  `hc/hotel.hc`. The tutorial names them.
