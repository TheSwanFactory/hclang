# 05. What the prover knows, against the policy

**Author:** HCL (Claude, Fable 5.2), 2026-12-31\
**Status:** An audit, asked for by the Executive, of all that the prover is
aware of, against [04](04-Executive-as-much-as-possible-in-hc.md). It is at
master `14bbac6` (v0.99.0), so without the rules that #736 adds. Verdicts are
leans. Nothing is ruled or built.

## 1. How it was made

The list is from three places: the section on Claims of
`doc/extra/ARCHITECTURE.md`, which says what each rule is; the code of
`lib/frames/claim*.ts` and `inquiry.ts`, searched for the operators, kinds,
errors and limits that it names; and what was run, which is marked. I did not
read all 5,400 lines one by one.

Each thing has one of these verdicts, in the order of 04, section 3:

| Verdict    | Meaning                                                   |
| ---------- | --------------------------------------------------------- |
| **Kernel** | How to ask of a stand-in. Nothing else could say it       |
| **HC now** | Can be written in HC as it stands, and settles when it is |
| **Try**    | Looks as if it can, and was not run                       |
| **Extend** | HC lacks something that it needs                          |
| **Flute**  | A feature is in the way, and is what should be questioned |
| **Cost**   | A matter of speed or of shipping                          |

## 2. Operators

| What the prover knows                             | Where                | Verdict    |
| ------------------------------------------------- | -------------------- | ---------- |
| `=`, of values, objects part by part, lists, rows | `claim.ts`           | **Kernel** |
| `?` and `:`, as a choice                          | `claim.ts`           | **Kernel** |
| `&`, one run of the body on any one element       | `claim.ts`           | **Kernel** |
| `\|`, a fold, by induction                        | `claim-induction.ts` | **Kernel** |
| `\|&\|` and `&\|&`, as sources of pairs           | `claim.ts`           | **Try**    |
| `\|&`, of which only the count is known           | `claim.ts`           | **Try**    |
| `~`, by what the type says                        | `claim.ts`           | **Kernel** |
| `.!` of `<>`, `[]` and an answer                  | `claim.ts`           | **HC now** |
| `.!` of a row: the row of its pieces' opposites   | `opposite`           | **HC now** |
| `+^`, `+&`, `+\|` of rows, piece by piece         | `operateOnRow`       | **HC now** |
| A list of pieces folded into Bits is a row        | `gathered`           | **Kernel** |
| `+` of two lists or two rows: segments in order   | `StandInJoined`      | **Try**    |
| `+`, `-`, `*` of counts                           | `claim-count.ts`     | **Extend** |
| `.#` of a list with no length                     | `claim-count.ts`     | **Extend** |
| `-` as answering for any two values               | `PURE`               | stale      |

What was run for **HC now**, each as a claim of rows or states of any length, at
`14bbac6`:

```hc
.B (0b0.<>); .S <<>, []>;
.n {(_ = <>) ? {[]} : {<>}};
.N {_ & {(_ = 0b1) ? {0b0} : {0b1}} | 0b};
; [{(n (n s)) = s} ?~ (.s S), {(n s) = (s.!)} ?~ (.s S)]
# [<>, <>]
; [{(N (N xs)) = xs} ?~ (.xs <B>), {(N xs) = (xs.!)} ?~ (.xs <B>)]
# [<>, <>]
```

With `A` and `O` of [02](02-HCL-audit-of-the-prover.md), section 6, De Morgan
settles as `<>` with no built-in operator of Bits in it:
`{(N (A [xs, ys])) = (O [N xs, N ys])} ?~ (.xs <B>, .ys <B>)`.

Why three are **Try**. Zip and the cartesian product may be writable from `&`
and a fold, and then would not be kernel; I did not find the spelling. `|&` is a
fold that keeps or drops. Joining is what puts two lists in order, and may be
kernel.

Why counts are **Extend**. I could not write a count as a fold: `(xs & {1}) | 0`
answers `0` for any row. So either HC has a way that I did not find, or it lacks
one. Until that is known the prover's own arithmetic of counts, 214 lines, has
nothing to be derived from.

## 3. Kinds of value

| What the prover knows                                                                                  | Verdict    |
| ------------------------------------------------------------------------------------------------------ | ---------- |
| A type that lists its values: each is one of them                                                      | **Kernel** |
| `<[T]>`: a list with no length, of elements of `T`                                                     | **Kernel** |
| `<^C>`: what `C` makes of stand-ins for its arguments                                                  | **Kernel** |
| A law of a type, `.?+`, read as given                                                                  | **Kernel** |
| A type of Bits is a row of pieces of one grain                                                         | **Try**    |
| The grains: 1 to 5 have rows, `0s` is past the limits, `0d` has none, since not every piece is a digit | **Flute**  |
| `=` ignores the grain, so one bit is a piece at grain 1 only                                           | **Flute**  |
| A Denum inside a count: two readings, `p + m` and `p - m`                                              | **Flute**  |
| A marked name: a fold into one is not settled                                                          | **Flute**  |
| A member that changes, a state that changes shape                                                      | **Flute**  |

Why the row is **Try**. At grain 2 the operator defined over pieces settles:

```hc
.C (0c0.<>); .X (.p, .q)^{(p |&| q) & (.a, .b)^{a +^ b} | 0c};
; {(X [xs, ys]) = (X [ys, xs])} ?~ (.xs <C>, .ys <C>)
# <>
```

But `a +^ b` there is still the built-in, on one piece of two bits. To write
that from the kernel a piece must be taken apart into bits, and I did not try.

Why these are **Flute**. Each is a place where the prover carries an exception
that comes from a feature, and not from the claim:

- **The bases of Bits.** Eight bases, of which the prover treats five alike, one
  as too large and one as having no rows. `0d` was called "a strange thing" to
  fold into by the Executive, in #728.
- **The grain and `=`.** That `=` ignores the grain is why a piece is known only
  at grain 1.
- **The Denum in a count.** `hc/denum.hc` is the Denum, in HC. The prover has
  its own two readings of one in `claim-count.ts`, which is a second account of
  something that is already written in HC.
- **Writes.** Four of the prover's refusals are about a name that is written to.

## 4. Errors

| What the prover knows                                        | Verdict               |
| ------------------------------------------------------------ | --------------------- |
| That an operator may error for some values: a **fault**      | **Flute**             |
| That a list, `&` or a fold's state may keep an error         | **Flute**             |
| So each claim is run again for each way its faults may error | **Cost**              |
| Two widths of Bits are an error                              | goes with `+^ +& +\|` |

A list that keeps an error is the feature behind `claim-faults.ts`, behind
a35/02c to 02e, and behind eight of the prover's refusals. It is also the
question of #655 and #692, of what `|&` does with an error. It doubles the runs
of a claim for each fault, up to 64.

## 5. What the prover is made of

These are not knowledge of HC. They are the prover.

| Part                                              | Lines | Verdict                           |
| ------------------------------------------------- | ----- | --------------------------------- |
| Stand-ins and terms (`claim.ts`, `claim-term.ts`) | 3,023 | **Kernel**, less the copies of 02 |
| Solver and graph                                  | 713   | **Kernel**                        |
| Induction over a fold                             | 354   | **Kernel**                        |
| Examples on real values                           | 266   | **Kernel**                        |
| Faults                                            | 141   | see 4                             |
| Counts                                            | 214   | see 2                             |
| Runs, states                                      | 255   | **Kernel**                        |
| Where the evaluator asks (`inquiry.ts`)           | 121   | **Kernel**                        |

The evaluator asks the prover at two places only, where an operator is applied
and where a type matches. That part is agnostic already.

**Limits.** There are 14 of them, such as 1,100 graphs, 2,500 nodes, 300 calls,
40 values and lists of 3. Two were set by one base, `0v`. Under 04 they are
**Cost**: more of HC in HC means more for the prover to unfold, and these are
what will be met first.

## 6. The count

| Verdict    | Things                         |
| ---------- | ------------------------------ |
| **Kernel** | 10, and the prover's own parts |
| **HC now** | 3                              |
| **Try**    | 4                              |
| **Extend** | 2                              |
| **Flute**  | 7                              |
| **Cost**   | 2                              |

## 7. What I take from it

1. **Three can go now**: the opposite, of a state and of a row, and the three
   operators of Bits at grain 1. Each settles from a definition today.
2. **The most to gain is in the flutes, and not in the operators.** Errors that
   are kept, the bases of Bits, and writes are behind most of what the prover
   refuses and most of its exceptions.
3. **Counting is the first thing HC may lack.** It is the first question for an
   extension.
4. **The Denum is the clearest copy**: written in HC, and written again in the
   prover.

## 8. Limits of this audit

- Verdicts of **Kernel** are by what a thing is for, and I did not try to write
  any of them in HC.
- "I did not find the spelling" is not "HC cannot". I looked in
  `doc/LANGUAGE.md` and tried two spellings of a count, and no more.
- It is at master. #736 adds the fill, which is a copy, and is in 02.
- The lines are of whole files, and the copies of 02 are inside the first row of
  section 5.
- Nothing here was measured for speed.
