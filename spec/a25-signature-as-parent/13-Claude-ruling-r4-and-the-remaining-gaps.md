# 13: Ruling R4, and the Remaining Gaps

**Author:** Claude, recording Ernie's ruling of 2026-12-19\
**Status:** Ruled, and being built on this branch. A later record reports the
build.\
**Rules on:** [12](12-Claude-building-11.md), its "Next", and the open choices
of [09](09-HCL-no-more-special-cases.md).

## Ruling

Asked whether to treat R4 as ruled and build it next:

> Yes, add it to the spec folder as an entry then build. Do the same for any
> other gaps.

"The same" means each remaining gap is entered with its lean, and the lean is
the rule.

## R4. `^` is the parent write

09's R4: "`p ^ x` sets the declared parent of `x` to `p`, under R2, and answers
`x`. It is the same write as `.x_.^ p`, spelled as an operator, for every kind
of frame."

What that means for a closure:

| Question                                    | Rule                                                                                                                                                                                                      |
| ------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Where a closure's signature is              | its declared parent. `.^` answers it, and `.f_.^ sig` signs `f_`.                                                                                                                                         |
| What a call reads from the parent           | at each call, the names it declares, in written order, and their schemas. Positions bind to those names, and the argument is checked against them before the body runs, as today (09, R5).                |
| Where a default is found                    | through lookup: the call reads its own frame, then the argument, then the closure's own members and parent chain, then the receiver, then the scope it was written in. Nothing is copied from the parent. |
| A required name                             | is refused before the body runs, as today (09, C3).                                                                                                                                                       |
| A parent that declares no name              | is a parent and not a signature. The call takes no positions from it.                                                                                                                                     |
| `^` with a right operand that is no closure | sets that frame's parent too: `Base ^ [.b 3]` is `[.^ Base; .b 3]` (09, F8).                                                                                                                              |

### Under R2, as far as this branch can

R2 ("a write is decided by how the value was reached") belongs to a26, and is
not built here. `^` follows it where the evaluator can already tell how a value
was reached:

- **An aggregate** arrives as a handle. Through a marked name, or as a literal
  just written, `^` sets the parent in place. Through an unmarked name, it sets
  the parent of a copy and answers the copy.
- **A closure** is read as itself, not as a handle, so `^` cannot tell how it
  was reached. It keeps today's rule and signs a copy (#485), until a26 gives
  closure reads a handle. 09's F4, "signing through a mutable name leaves that
  name unsigned", stays open until then.

## The remaining gaps

| Gap                                             | Rule                                                                                                                                                                                        |
| ----------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| R1-5a: a parent the runtime attached            | does not print. Only the Denum and RotorRouter classes are attached by the runtime, and no program can name either, so printing one could never read back. A parent the program set prints. |
| R1-5b: a closure's parent                       | prints with R4's spelling, `(P ^ {…})`, which now reads back.                                                                                                                               |
| A closure's own members                         | do not print. A closure prints its parent and its body. A member stays readable as `f.k`. This is the one place a printed closure does not carry everything it holds.                       |
| The footprint walk                              | reads a closure member write, `.f_.k 3`, as it reads an aggregate member write, so a certified event that writes one is not refused (`lib/frames/CLAUDE.md`).                               |
| 09's C3: a required name                        | a call refuses a missing one before the body runs.                                                                                                                                          |
| 09's C4: `BindType`'s guess at its left operand | stays. `.f (.a, .b) ^ {…}` still names `f`.                                                                                                                                                 |

09's C1 and C2 decide R2 and R3, and belong to a26.
