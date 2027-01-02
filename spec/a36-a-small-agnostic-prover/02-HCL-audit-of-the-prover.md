# 02. An audit of the prover

**Author:** HCL (Claude, Fable 5.2), 2026-12-31\
**Status:** What was counted and run, against the ruling in
[01](01-Executive-the-prover-is-small-and-agnostic.md). Counts are at master
`14bbac6` (v0.99.0) and at `81b94c6`, the head of #736. Line counts by kind are
rough: they group methods and classes by their names.

## 1. The design was written, and then left

`doc/extra/ARCHITECTURE.md`, under Claims, says:

> There is no second evaluator: the ordinary one runs the body, on stand-ins […]
> Definitions unfold because they are called.

That is the ruling of 01, and it holds for anything written in HC. It fails for
an operator of the global table, which is TypeScript and has no definition to
unfold. The same section goes on: "An operator given a stand-in builds a term",
and a stand-in "throws `Unsettled` for what has no rule". So each such operator
needs a rule in the prover, and a rule is a second account of the operator.

Nothing says how many rules there may be, or what may have one.

## 2. How it grew

The files `lib/frames/claim*.ts`, without tests:

| Date       | Commit    | Lines |
| ---------- | --------- | ----- |
| 2026-12-24 | `a6184be` | 1,421 |
| 2026-12-30 | `dfc7025` | 4,015 |
| 2026-12-31 | `14bbac6` | 4,966 |

Three and a half times in one week. The week is the one in which the Hotel was
moved onto rows of Bits (#712, #719, #722), and each claim that did not settle
was met with a rule.

## 3. What the prover knows by name

Read from the one place where the prover takes an operator, `operated` in
`lib/frames/claim.ts`, at `81b94c6`. It names 15 operators.

| Kind   | Operators                                     | Held by the prover                       |
| ------ | --------------------------------------------- | ---------------------------------------- |
| Kernel | `=` `?` `:` `&` `\|` `\|&` `\|&\|` `&\|&` `~` | How to ask of a stand-in                 |
| Copy   | `+^` `+&` `+\|`                               | Rows of Bits, piece by piece: ~410 lines |
| Copy   | `+` `-` `*` of counts                         | ~110 lines, and `claim-count.ts`, 196    |
| Copy   | `+` of two rows or lists                      | ~70 lines                                |

About 600 of the 2,963 lines of `claim.ts` are a second account of an operation,
and two thirds of that is Bits. The other 2,300 lines, and the other
`claim-*.ts` files, are stand-ins, terms, the solver, induction and examples.

`-` is still among the operators taken to answer for any two values. After #736
it is refused for all but numbers.

## 4. One operator, written twice

In #736 the fill of `+^` is three lines of `FrameBits.contrast`:

```ts
const width = Math.ceil(Math.max(this.width, right.width) / grain) * grain;
return new FrameBits(this.value ^ right.value, width, grain);
```

In the prover the same fill is `filledPairsOf` and `filledPiece` in `claim.ts`,
and `fill` and `filled` in `claim-term.ts`: about 90 lines, in other words.
Nothing but a test keeps the two alike.

## 5. What the sweeps are

A random sweep asks hundreds of generated claims and calls each settled one on
real values. It is the check that the second account agrees with the first.

- The sweeps took a build from about 9 minutes to 16 in two days, and were moved
  to release builds only (#734).
- On #736, a change to what one operator means stopped over 40 of 900 claims of
  the sweep from settling, by Code's count.

With one account there is nothing for a sweep to compare.

## 6. A test: the kernel is enough for rows of single bits

The three operators, with nothing but zip, map, fold, `=` and choice:

```hc
.B (0b0.<>);
.X (.p, .q)^{(p |&| q) & (.a, .b)^{(a = b) ? {0b0} : {0b1}} | 0b};
.A (.p, .q)^{(p |&| q) & (.a, .b)^{(a = 0b1) ? {b} : {0b0}} | 0b};
.O (.p, .q)^{(p |&| q) & (.a, .b)^{(a = 0b1) ? {0b1} : {b}} | 0b};
; [X [0b0011, 0b0101], A [0b0011, 0b0101], O [0b0011, 0b0101]]
# [0b0110, 0b0001, 0b0111]
```

18 laws were asked as `{law} ?~ (.xs <B>, .ys <B>, .zs <B>)`, so of rows of any
length: with the built-in operators, with these definitions over the built-in
operator on one piece, and with these definitions as written. Each was run on
both commits, 108 runs in all.

**All 18 settle in every run, and none is `$!.unsettled`.**

| Laws                                                                                 | Built in, master | Built in, #736 | From the kernel |
| ------------------------------------------------------------------------------------ | ---------------- | -------------- | --------------- |
| The three commute and regroup; `A`, `O`, `X` with self; `A` over `O`; De Morgan (11) | `<>`             | `<>`           | `<>`            |
| `X` of two opposites; the opposite of `X`; `X` from `A` and `O` (3)                  | `<>`             | sometimes      | `<>`            |
| `X` twice; the triangle; absorption; one false law (4)                               | sometimes        | sometimes      | sometimes       |

The three that differ on #736 are the fill, and are right to differ. Where the
kernel answers "sometimes", the case it shows is real.

So the prover's rules for the three operators settle nothing here that the
kernel does not. The `xorridor` of `hc/hotel.hc` is written this way already.

## 7. Limits of this audit

- The test is of rows of single bits. With `0c` or `0x` a piece is more than one
  bit, and that was not tried.
- The 18 laws are mine, and are not the claims of the test files.
- Each of the three ways has its own rule for two widths: zip stops at the
  shorter, master refuses, #736 fills. The fill was not written from the kernel.
- That a settled answer is right was checked on a few values, and by no sweep.
- The line counts by kind are by the names of methods, and not by reading each.
- I did not look for the intent in the specs of a31, where `?~` was designed.

The record of the test is State 002.19i in the package `math/state`.
