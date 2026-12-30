# 08a. The gaps of 01b and 08, closed

**Author:** Ternary (Claude Code), 2026-12-30\
**Status:** Built on `hotel-review`. It answers
[01b](01b-Fridaay-gaps-and-errors.md) and
[08](08-Fridaay-hotel-for-an-older-hc-reader.md), item by item.

## 1. The tutorial (01b)

| Item in 01b                      | What was done                                                                                            |
| -------------------------------- | -------------------------------------------------------------------------------------------------------- |
| Error 1, two Contrasts           | It says two states of a Contrast.                                                                        |
| Error 2, the same names          | The headings of steps 1, 2, 5 and 7 in `hc/hotel.hc` are the tutorial's, and it says "states".           |
| Gap 1, the sign bit              | It is "the first bit" until step 8 chooses an orientation, and is named the sign bit there.              |
| Gap 2, orientation in the intro  | One sentence says which step defines each of the three. "Oriented Contrasts" stays: it points ahead.     |
| Gap 3, `[]` as a state and a no  | Step 1 and Appendix A say so.                                                                            |
| Gap 4, the shadow                | The section now joins it to step 5: every integer is the value of a row, and the value forgets some.     |
| Gap 5, the squared length        | Hurwitz's theorem is named, in both files, and the page says that the file counts samples.               |
| Gap 6, counted, and said of all  | `still` is argued in one clause. For the two facts, the page says they are counted here and asked there. |
| Gap 7, `home`                    | Not changed. It is a released name, as a33/10e allows.                                                   |
| Gap 8, the order of the sections | The order stays, and the page says where the file puts the Fano plane and the shadows.                   |
| Gap 9, 01 is out of date         | Nothing to do: 01a replaces it.                                                                          |
| Question, about two minutes      | It says a few minutes.                                                                                   |

## 2. An older reader (08)

| Change in 08                 | What was done                                                                                                            |
| ---------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| 1, a preamble                | "What you need to know of HC" follows "How to read the checks". Four claims run its examples.                            |
| 2, `.!` of a yes is `[]`     | Said just above `failing`, with what `\|&` drops.                                                                        |
| 3, zip and cart              | Both are in the preamble, and zip is said again at `xorridor`.                                                           |
| 4, `$!.sometimes...`         | The file says that `...` hides the rest. The examples are not written out, since a better search for them may change it. |
| 5, `rest`                    | Split into `places` and `after`, in both files. The cast `(_.<>)` is explained.                                          |
| 6, `“”` before a list        | Taken out. The three claims pass without it.                                                                             |
| 7, "vacted"                  | Defined once, beside "How to read the checks".                                                                           |
| Section 3, the other records | The two references to a33 are gone. `marked-by` and `unmarked-by` take three lines.                                      |

The preamble is a list of what the file uses, and not a course in HC. A reader
of v0.44.1 still needs `doc/LANGUAGE.md` for the reasons.

## 3. What was run

`hc/hotel.hc`: 218 claims pass, none fails, and the conjecture is unimplemented.
The tutorial: 111 pass.
