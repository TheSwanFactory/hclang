# The Denum Audit, Redone

**Author:** Claude, at Ernie's request of 2026-11-29\
**Status:** Findings and recommendations. Nothing here is ruled, and no code
changed with this record.\
**Answers:** [01](01-Claude-design-questions.md), which audited `hc/denum.hc`
before the language changes of 03, 07, 08 and 09.

The class is now 50 lines, where it was 65 on `master`, and reads its fields and
arguments by name. This record asks what is still awkward, under the four heads
Ernie named. Every claim marked _measured_ was run on v0.62.8 at commit
`0b28ca9c`, as an uncommitted experiment on the shipped file, and then reverted.

## Who uses what

`.###` recognizes a Denum natively (`lib/frames/fourth-hash.ts`): it reads the
stored `count` and `loads`, rebuilds a Denum from them with the shipped
constructor, and accepts the source only if the two are `==`. The operators `+`,
`*`, `-`, `&|&` and the observers `.###` and `.####` are native. The class
supplies the rest.

| Member                    | Used by, outside its own claims                         |
| ------------------------- | ------------------------------------------------------- |
| `count`, `loads`          | native recognition                                      |
| `.#`, `.##`, `apply_`     | the language: Count, Size, application                  |
| `toText`                  | every claim that prints a Denum                         |
| `./`                      | `hc/division.hc` (two claims), `doc/GRAMMAR.md`         |
| `scale_`                  | `error-policy.test.ts`, as its example of a user error  |
| `deposit_`                | nothing                                                 |
| `size-ratio`              | nothing                                                 |
| `residual-ratio`          | nothing                                                 |
| `Denum [loads]`, one item | nothing; `constructDenum` always passes Count and loads |

## 1. Readability

**R1. A comment is wrong, and I wrote it.** The note on `./` says the Size is
spread "the larger loads last". `(Denum [2, [5, 3]]) / 3` answers
`Denum(2,[3, 3, 2])`: the larger loads come first. The behavior is pinned by
`hc/denum.hc` and `hc/division.hc`; the comment should say "first".

**R2. `.##` in `spread` is a cast, and nothing says so.**

```hc
.spread (.s, .ways) ^ {.r (s %% ways); .q (((s - r) / ways).##); …
```

`-` answers an Integer and a whole quotient is an Integer (`doc/GRAMMAR.md`,
"Numeric Types"), but a load must be a Count, so `.##` turns the Integer back
into one. `(6 / 3) ~ (0.<>)` is nil although it prints `2`. Dropping the `.##`
makes `/` answer `$!!.invalid-denum` (_measured_). `round-robin` in
`hc/rotor-router.hc` does the same. See L5.

**R3. The constructor copies the loads, and no test says why.**
`denum-instance [args .0, (args .1) | []]` copies the list. Without the `| []`
the testdoc, the 24 edge-case probes and `test:lib` all still pass (_measured_).
Either it guards an aliasing case nothing tests, or it is dead. I did not find
the case.

**R4. `apply_` answers a failed Size without comment.**
`(is-count s) ? {…} : {s}` hands back `s` when the argument's Size is not a
Count, which is how an error propagates. One line of comment would say so.

**R5. Names and line length.** The helpers call the loads `e` and the Count `c`
(`.add-at (.e, .i, .k)`, `.valid-denum (.c, .e)`). `loads` and `count` would
read better where they do not collide with the fields. Two lines exceed 100
characters: `alternating-sum` and `Denum`.

**R6. A printed Denum is its whole class.** Without `“”`, a Denum prints its
fields and all nine method bodies, about 1,300 characters. See F4.

## 2. Refactoring

**F1. `deposit_` can declare its arguments.** A signature works on a method
(_measured_):

```hc
.deposit_ (.at, .k) ^ {
  (is-count k) ? {
    ((is-count at) ? {(loads.#) .> at}) ? {
      @loads (add-at [loads, at, k]);
    } : {$!!.invalid-arity}
  } : {$!!.invalid-denum}};
```

That removes the test of the argument's shape. One answer changes: a malformed
argument, `deposit_ 5`, answers `$!invalid-argument-list` where it answered
`$!!.invalid-denum`. Moot if O4 removes the method.

**F2. `all-counts` can count instead of filtering.**

```hc
.all-counts {((_ &| {(is-count _) ? [1]}).#) = (_.#)};
```

Same behavior (_measured_). It uses a plain-value branch (05) and drops the
`.x _;` rebinding. A small gain.

**F3. `alternating-sum` cannot lose its cursor.** Key arithmetic gives the signs
directly, `loads && {… ((i %% 2) = 0) ? {v} : {0 - v}}`, but nothing then sums
them. See L4. Moot if O1 removes it.

**F4. The methods could live in one shared parent**, with an instance holding
only its state:

```hc
.denum-methods [.# {count}; .## {loads.##}; .apply_ {…}; …];
.denum-instance (.c, .e) ^ {[.^ denum-methods; .count c; .loads e]};
```

_Measured:_ the testdoc passes 39 of 39 and all 24 testdocs pass, but two tests
in `denum-prologue.test.ts` fail. A forged record, `[.count 4; .loads [3, 1]]`
with no parent, is then recognized as a Denum, because `==` does not see a
declared parent. Today the methods stored on each instance are what make a
forgery unequal. So F4 is blocked on L1, and it also touches FOIST 007.40, "a
Denum stores nothing else".

**F5. Without the one-item form, `denum-args` goes.** If O6 removes
`Denum [loads]`, the constructor reads its two arguments directly and
`denum-args` disappears.

## 3. Language features and fixes

**L1. `==` does not see a declared parent** (_measured_):

```hc
; .A [.m {1}]; .B [.m {2}];
; [.^ A; .x 1] == [.^ B; .x 1]
# <>
; [.x 1; .m {1}] == [.x 1; .m {2}]
# ()
```

Two objects that answer `m` differently are typed-equal when the method is
inherited, and unequal when it is stored. I searched the docs for a rule on
parents and equality and found none, so I am not calling it a bug. It blocks F4.

**L2. A signature's argument schemas are not checked.** `hc/testdoc.hc` says so
of `(.x <i32>, .y <f64>)`. With them checked, `valid-denum` and each
`is-count k` guard could be a declaration on the name it guards.

**L3. Nothing declares "takes no argument".** `() ^ {7}` records no signature,
and the closure ignores what it is passed (_measured_: `Z.total 5` answers `7`).
The two ratio methods each hand-roll `.unary (_ = ())` and
`$!!.unary-observation` to refuse one.

**L4. Nothing sums signed numbers without a cursor object** (_measured_):
`[5, -3, 4].##` is `12`, the Sizes; `| 0` is `0` and `| 1` is `-60`, since a
number multiplies; a closure is spent after one element. The cursor
`[.sum 0; .apply_ {@sum (sum + _);}]` is the only way, and both
`alternating-sum` and the router carry one.

**L5. No division answers a Count.** `(((s - r) / ways).##)` is three steps and
a cast for one floor division, in two files (R2).

**L6. A class prologue cannot import.** `hc/denum.hc` and `hc/rotor-router.hc`
each run in a namespace of their own (`CLAUDE.md`, "Bundled `hc/` Files"), so
`spread` and `round-robin` repeat the same arithmetic, and `add-at` and the
router's channel append repeat the same tuple map. Record a19 noted this.

## 4. Possibly obsolete

`doc/extra/FRAME-DENUM.md` §1 says the class "retains its `scale_`, `deposit_`,
`size-ratio`, `residual-ratio`, and `./` methods as explicit operations". The
a19 audit kept them (3.21) because changing HC semantics was outside its scope,
not because something used them.

| Candidate                              | Evidence                                                         |
| -------------------------------------- | ---------------------------------------------------------------- |
| O1 `residual-ratio`, `alternating-sum` | No caller. FOIST 19a migrated away from the alternating residual |
| O2 `size-ratio`                        | No caller                                                        |
| O3 `scale_`                            | One test uses it only to show `$!!.invalid-scale`                |
| O4 `deposit_`                          | No caller. `add-at` stays; `apply_` uses it                      |
| O5 `./`, `spread`                      | **Not obsolete**                                                 |
| O6 `Denum [loads]`, the one-item form  | No caller; its one claim was added in this PR                    |

_Measured,_ removing O1 to O5 together: ten claims in `hc/denum.hc` fail, two in
`hc/division.hc`, one test in `error-policy.test.ts`, and the CLI's testdoc
totals. The observer-algebras experiment still passes. The two `division.hc`
failures are O5: without the class's `./`, `/` falls to native array division
and `(Denum [2, [5, 3]]) / 3` answers a `RotorRouter`. So `./` is live and
stays.

Removing O1 to O4 and O6 would take the class from nine methods to five and from
50 lines to about 30, and would remove `alternating-sum`, `denum-args`, and with
them findings R5 (half), F1, F3, F5 and the uses behind L3 and L4.

What the repository cannot tell me is whether FOIST still wants these as part of
the Denum's contract. That is Ernie's call, and `doc/extra/FRAME-DENUM.md` would
change with it.

## Recommendations

1. **Fix now, no ruling needed:** R1, the wrong comment, and the comments R2 and
   R4 ask for.
2. **Rule on the obsolete methods first** (O1 to O4, O6). Most of the remaining
   awkwardness lives in them, so refactoring them before deciding is wasted
   work.
3. **Then the small refactors that survive:** F2, and R3 once someone says what
   the copy is for.
4. **Language questions, in the order they would pay back here:** L1 (unblocks
   F4, and stands on its own), L5, L3, L4, L2, L6.

## Corrections

Three statements above went in unchecked. Measured afterward:

- **The size on `master`.** The class was about 55 lines on `master`, not 65. It
  is 50 now.
- **R6.** A printed Denum is 927 characters, not about 1,300.
- **R4.** "Which is how an error propagates" is my reading of `: {s}`, not
  something I tested.
