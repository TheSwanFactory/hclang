# 15. What the rewritten tutorial assumes

**Author:** Claude (Claude Code; Agent ID Vact), 2026-12-27\
**Status:** Written at Ernie's direction. Nothing is built. §3 and §5 are
measured on `ff3756df`. The spellings marked "Claude's choice" in §4 are not
ruled.

## 1. Ernie's words

> Instead of implementing anything, could you simply rewrite the tutorial
> ASSUMING the cleanest possible implementation of all the ideas we discussed?
> Then record the magical assumptions behind that syntax as the next spec entry.

The rewrite is [15a](15a-Claude-the-tutorial-as-it-would-read.md). It is in this
folder and not in `doc/`, because a Markdown file directly in `doc/` is run by
`test:doc` and this one cannot pass. `doc/hotel-tutorial.md` is unchanged.

## 2. What changed for the reader

- **One way of knowing.** Every check builds something and looks at it. A count
  builds a list of cases. A question builds a name with a type and no value. The
  words "proof" and "prove" are gone ([12](12-Claude-hc-vacts.md)).
- **Contrast is built in step 1,** as `<<>, []>`, with `non` and `diff` written
  in one line each. `Side`, `<?:>` and the stated laws are gone.
- **A claim names its own names.** `{claim} ?~ (.s Contrast, .t Contrast)`
  replaces both the trailing `{claim} ?:` and the signature form
  `((.r Strip)^{…}) ?:`.
- **An unset name is not an error.** `a` answers `a`, `non a` answers `non a`,
  and `?^` supplies a value.
- **`?:` does not appear.** It is left for Elvis.
- **A list type is one word:** `<[Contrast]>` for a Room, `<[Bit]>` for a Strip.
- **No sentence says that HC tries each value.**

## 3. How much is assumed

15a has 66 lines that are answered. I ran it today with the assumed lines taken
out and the two list types written as tests under `.?+`.

| Lines                          | Count | Today                               |
| ------------------------------ | ----- | ----------------------------------- |
| Values, counts and definitions | 47    | all 47 pass                         |
| Claims asked with `?~`         | 15    | `$!.name-missing .?~`               |
| An unset name, and `?^`        | 4     | `$!.name-unset .a`, or name missing |

Everything about Contrast that is a value runs now: `non`, `diff`, the record in
`kept`, and a Xorridor between Rooms of `<>` and `[]`.

The 15 claims, asked today in the old spelling with their names declared:

| Claims                                                                   | Count | Today's answer                     |
| ------------------------------------------------------------------------ | ----- | ---------------------------------- |
| On bits and strips, and `(diff [s, s]) = 0b0`                            | 7     | as 15a shows                       |
| `s = t`                                                                  | 1     | `$!.unsettled`, as shown           |
| The three of `non`, `diff [s, non s]`, repainting, adding up, a Xorridor | 7     | `$!.unsettled`, shown `<>` or `()` |

The one-line trial of [13](13-Claude-step-two-tried.md) does not change the last
row.

## 4. The assumptions

### The judge, `?~`

1. **`?~` exists.** A closure on its left, a signature on its right. It answers
   `<>`, `()` or `$!.unsettled`.
2. **The closure's names need no declaration.** The signature supplies each,
   with its type. A name of the same spelling in scope is not consulted.
3. **HC reads a function written in HC.** `non` and `diff` are ordinary closures
   over `=`, `?` and `:`. HC follows each way through the body. The split is on
   the test the code makes.
4. **The type closes the other branch.** On the way where `s = <>` is no,
   `<<>, []>` is what says `s` is `[]`. This is the line between reading a
   schema and enumerating it ([12](12-Claude-hc-vacts.md), appendix 2). 15a
   draws it here: the type is read once a test has already split the paths, and
   is never walked to make cases.
5. **HC knows its own operators on bits.** `(-x) +^ (-y)` is `x +^ y` with no
   definition to read and no value tried. Today the judge takes each bit in
   turn.
6. **A fact is used again.** The Xorridor claim of step 3 settles because, at
   one place, it is the repainting claim of step 1. Today the judge runs the
   cases at that place.
7. **A list of any length, and a fold,** are read as today
   ([09](09-Claude-induction-over-a-fold.md)).

### Unset names, `?^`

8. **A typed name with no value answers itself.** `; a` prints `a`.
9. **Work on it waits.** `non a` prints `non a`. HC does as much as it can and
   keeps the rest, so `(diff [a, b]) ?^ [.a <>;]` prints `diff [<>, b]`.
   _Claude's choice:_ what waits prints as the expression still to be done.
10. **`?^` takes a frame of values and hands back what is left.** It does not
    set the name. After it, `a` still has no value.
11. **A name never declared is still an error.** 15a does not show one.

### Types

12. **`<[T]>` is a list of `T`s, of any length.** _Claude's choice._ Today
    `[0b0, 0b1] ~ <[Bit]>` answers `()`, since a list inside `<…>` is a value to
    equal.
13. **A type holds what HC needs to read.** For Contrast that is two values and
    nothing more. No Invariant is stated anywhere in 15a.

### What is no longer written

14. **`?:` is free.** The two conversions that used it are spelled another way,
    and both run today: `{_ ?:}` as `{_ .> 0}`, and `(swapped ?:)` as
    `(swapped = 0b1)`.
15. **`hc/hotel.hc` is written the same way.** 15a still says its definitions
    are copied from that file, and still describes what the file's step 7 and
    step 8 contain.

## 5. What 15a does not need

- **A structural schema with named parts, and method signatures.** Contrast is
  flat, and `non` and `diff` are functions. Nothing in the tutorial reads a
  member of a name with no value.
- **An explicit Invariant.**
- **`-` between two Contrasts,** or a Contrast with operators of its own. Minus
  appears on bits, and in `failing` on a test's answer.
- **`??`, or any change to `?` and `:`.** Every use in 15a answers the same
  under today's operators and under State 003.10c.

## 6. Not known

- Whether assumptions 3 to 6 can be built. Each replaces something the judge
  does today by taking values in turn.
- Where assumption 4's line falls for a type with more than two values.
- What `?~` answers when the closure reads a name its signature does not supply.
- How a list of fixed length is told from a list of any length, if `[T]` is the
  second.
- What waits when work on an unset name would write, and whether a value given
  later reaches work that was already waiting
  ([14](14-Claude-conjecture-an-unset-name-answers-a-promise.md), appendix 2 and
  3).
- Whether `non` and `diff` should be functions, as here, or `-` and a comparison
  that Contrast defines for itself.

## 7. Limits

- I ran §3 once.
- 15a's 19 assumed answers are what I expect the design to answer. No program
  produced them.
- One agent wrote this.
