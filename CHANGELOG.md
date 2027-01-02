# CHANGELOG

> Record concise, user-facing changes since the previous release. Omit internal
> cleanup, specification-only updates, and test-only changes, unless a release
> contains nothing else; then describe it and say that nothing user-facing
> changed.

## v0.106.0 2027-01-02

- **Typed zeroes `0n`, `0z`, `0f`, `0q`, `0r`** (#746, #747). Each scalar rung
  now has a bare first-class typed zero acting as a converter: `0n` (Count),
  `0z` (Int), `0f` (Decimal), `0q` (Rational), and `0r` (inexact Number),
  alongside the BCD typed zero `0d`.
  - Applied to a numeric value, each scalar typed zero delegates to the rung's
    a34 cast with exact result type identity (`0z 27` is an Int, `0q 2` is
    `2/1`) and refuses unrepresentable exact casts with `$!.cast-domain`.
  - Applied to Bits, all five share one numerical decoding (tens for `0d`,
    unsigned bits for every other base, so `0n 0d27` is `27` and `0n 0x27` is
    `39`) composed with the target cast.
  - Bare sigils only: attached digits, letters, or underscores (such as `0n1` or
    `0q1`) are refused with `$!.lex-typed-zero-form`.
  - **Breaking change (`0d` rationalized with `0n`):** the BCD typed zero `0d`
    is now a pure binary-coded decimal receiver rather than a Count decoder
    (`0d 0x1b` now answers `0d27`, `0d 0d27` answers `0d27`, and `0d 0x` answers
    `0d`, replacing the #727 empty-`0d` reading). Use `0n` to read Bits as a
    Count (`0n 0x1b` → `27`, `0n 0d27` → `27`). `0d 27` → `0d27` and `0x 0d27` →
    `0x27` are unchanged.

## v0.104.0 2027-01-01

- **Three new readings answer numbers with a rank.** `.#+` answers a Denum,
  `.#-` a Zenum and `.#=` an Anum: `0c0113.#-` is `Zenum [.*% 2; 1, 1]`. They
  need no import. `.###` and `.####` are unchanged.
- **A Denum's sign rule can be supplied.** `.*-` answers the rule that `*` uses,
  and `.with-rule` replaces it. Without one, a product is what it was. Two
  values under different rules do not combine.
- **`hc/zenum.hc` adds the Zenum**, a Denum with its balanced pairs cancelled:
  one Integer for each axis. `Zenum [.*% 2; 3, -4]` is the complex number 3 -
  4i. It has `+`, `-`, `*`, `.negate`, `.conjugate` and `.uprank`, and
  `.denum ()` answers the smallest Denum that reads as it. `Zenum d` holds what
  `d.####` answers, and its `.#+` answers `d`.
- **`hc/anum.hc` adds the Anum**, the square of a length and an exact direction.
  `Anum [.*% 2; 3, -4]` has `.squared` 25 and the children 9/25 and -16/25. It
  multiplies without rounding, at any rank and under any sign rule.
- **`+` refuses a Zenum or an Anum on its right** unless the left is a Zenum
  too: `1 + z` is `$!.denum-rank-domain`, as it is for a Denum of a positive
  rank.
- **A value that was written over is checked before it is used.** A child or a
  rank that the class does not take answers `$!!.invalid-denum`,
  `$!!.invalid-zenum` or `$!!.invalid-anum`, and a rule that is none answers the
  rule's own error. None is rounded or carried on. A declared `.#+`, `.#-` or
  `.#=` is read by its class, so it answers a value of that class or an error.

## v0.103.0 2027-01-01

- **`?~` asks the prover written in HC first.** Where `settle` of `hc/prover.hc`
  answers `<>` or `()`, that is the answer, and other claims are judged as they
  were. So a claim whose types list all their values is settled when each of
  them answers, whatever operators it uses: `{(n + 1) = (1 + n)} ?~ (.n <0, 1>)`
  was `$!.unsettled` and is `<>`. A claim about rows of Bits may take a second
  or two longer.
- **`settle` refuses a large claim** with `$!.unsettled`: one of more than 1024
  cases, or of more than 8 folds. `mini` and `rows` may still be asked, and
  `rows` now refuses one of more than 64 folds.
- **The prover in HC is quicker.** `mini` runs each case once and not three
  times, and `rows` no longer takes the same step twice.
- **Four wrong answers of `hc/prover.hc` are fixed.** `rows` could answer `<>`
  or `()` wrongly for a claim with a closure that counts its calls, in two ways,
  and now refuses it. `mini` gave `_` a wrong value in a claim about nil.
  `listed` took a closure that answers itself, as `.f {f}` does, for a value. It
  now takes only plain data: a Contrast, a number, bits, text, nil, and lists of
  those.

## v0.102.0 2027-01-01

- **A prover written in HC** (#738). Import it with
  `Prover <- './hc/prover.hc'`. It runs the claim itself and has no rules for
  particular operations.
  - `mini [claim, names, types]` asks a claim of every value that the types
    list.
  - `rows [claim, names, types]` steps through one or two rows of single bits of
    any length, and answers `$!.unsettled` where it cannot follow the claim or
    reaches more than 64 states, as with a fold that counts. It does not follow
    a claim that writes with `@`, or a zip of two rows with bits put on the end
    of one.
  - `settle [claim, names, types]` chooses between them.
  - All three answer `$!.unsettled` for a claim that answers something other
    than true or false.
  - `stepped [closure, value, watcher]` calls a closure one step at a time and
    shows each step to the watcher before making it.
- **A walked word's type is its kind.** The `.<>` of a word that `&` hands out
  from a closure now distinguishes names (`.a`), lookups (`a`), operators (`+`)
  and ends (`;`, `,`). `=` still compares spellings; `==` now holds only within
  a kind. A fold resumes each word by the kind recorded from the source.
- **A curry walks as what it holds.** `(1 +) & {_}` was `[(1 +)]` and is
  `[1, +]`; folding those pieces into `()` gives the curry again. A curry is
  still one value when counted or joined. `(1 +) | {_}` was `(1 +)` and is now
  `$!.repetition-domain`.
- **A closure is walked under its signature's defaults.** A piece of
  `(.r 5) ^ {r + 1}` now reads `r` as 5, so folding the pieces of a closure
  whose names all have values answers what calling it answers.
- **A name in hand declares in a fold.** At the head of a statement, a name such
  as those from `(f.^) && {_ .1}`, followed by a value and `;`, now declares
  that value within the fold, so it can supply arguments to the closure that
  follows. Before, the name was applied as a value. After a receiver, a name
  still selects a member.
- **`{}` groups walked pieces.** Given a list that holds walked code, `{}` now
  answers one group, which walks back to those pieces and runs only when folded:
  `{} ({10 + x} & {_})` is `(10 + x)`. Edited pieces can thus be put back as one
  term. A list of plain values is codified as before.
- **`+` makes a type from values.** A type on the left of `+` now lists what is
  on the right as members, where it used to cast them: `<> + [1, 2, 3]` is
  `<1, 2, 3>`, and `<0> + [1, 2]` is `<0, 1, 2>`. Since `<>` is also true,
  `(1 = 1) + [2]` was `<>` and is `<2>`, and some claims of `?~` that relied on
  the old answer are now `$!.unsettled`. Adding to a bit layout now gives
  `$!.unsupported-schema-match`. `<>` applied directly to a value is still `<>`.
  On the right of `+`, `<>` is one value, as it is where a type is written:
  `<1> + <>` is `<1, <>>`, the type of 1 and of true.

## v0.101.0 2026-12-31

- **`c ? {x} : {y}` runs one branch.** When `x` answered nil, or ended in `;`,
  `y` ran as well. Now `?` answers `[]` for a branch that answers nil, so `:`
  runs only when `c` is a no: `5 ? {()} : {1}` was `1`, and is `[]`.
- **`??` is what `?` was.** It answers exactly what its branch answers, and a
  nil goes on to `:`. Write it between two tests, where the answer should be
  that of the second: `5 ?? {1 = 2}` is `()`, and `5 ? {1 = 2}` is now `[]`.
  Both are a no to `?`, `??` and `|&`, but they are not `=`.

## v0.100.0 2026-12-31

- **`+^` contrasts any two values** (#733). It is `0b0` when they are equal and
  `0b1` when they are not, so `<> +^ []` is `0b1` and `3 +^ 3` is `0b0`. Two
  lists are contrasted by member and two texts by character, over the part that
  both have: `“abc” +^ “abd”` is `0b001`. Lists of lists keep their shape, and a
  text or Bits in a list is one value. A type may declare its own `.+^`.
- **`-` is for numbers only.** Between two states or two bits it used to answer
  their difference, and now it is refused: `<> - []` is `$!.flop-domain -`.
  Write `<> +^ []`. A type may still declare its own `.-`.
- **`+^` of Bits fills the shorter with zeros on the left**, and answers in the
  base of the left side, or in `0x` if that is `0d`. `0b101 +^ 0b1` was `0b010`,
  one bit applied to every place, and is now `0b100`. Write `x.!` to turn every
  bit, and `ys & {x +^ _} | 0b` to apply one bit `x` to each. Two widths used to
  be refused. `+&` and `+|` are unchanged.
- `() +^ []` is `0b1`, since the two are not equal, where `() - []` was `0b0`.
  To compare two answers, either of which may be a no, compare their opposites:
  `x.! = y.!`.
- A claim about `+^` of two rows of Bits is settled when they are known to be as
  wide, as `xs` and `xs.!` are, and is otherwise `$!.unsettled`.

## v0.99.0 2026-12-31

- **A type of Bits answers its grain as `.*%`** (#730). `(0x.<>).*%` is `4` and
  `(0s.<>).*%` is `6`, for an empty row as for any other. It is the rank at
  which `Denum` reads a row of that type. A row itself, and a type that is not
  of Bits, still answer `$!.name-missing`.

## v0.98.1 2026-12-31

- **HC settles long claims about integers.** A claim that multiplied many
  integers of any size together was `$!.unsettled`, or did not finish. HC now
  holds each as one difference, and not as two counts, so those claims take
  about a second.
- **No one move is two boosts.** `doc/two-boosts.md` cited a Python script for
  its last step. HC now settles it, for every two boosts along two axes and
  every two multipliers.

## v0.98.0 2026-12-31

- **Bits applied to Bits convert them to the receiver's type** (#717).
  `0c 0b0011` is `0c03` and `0x 0c03` is `0x3`, as `“”` makes a string of what
  it is applied to. Before, the answer had the greatest common divisor of the
  two grains, so it could only get finer. Zeros on the left fill a last piece:
  `0c 0b011` is `0c03`. Bytes do the same, so **a fold that gathers bits of
  several grains must start from `0b`, where `\0\` used to do**. A cast such as
  `0b011 (0c.<>)` still refuses to fill.
- **`0s` spells Bits of grain 6, in the digits of base 64** (#717). `0sQUJD` is
  `\3\ABC`, and `0s \3\ABC` is `0sQUJD`. It fills on the right, as base 64 does,
  and bytes drop that fill when they read it back: `\0\ 0sQQ` is `\1\A`. Its
  digits are the URL-safe ones, with `-` and `_`, since `+`, `/` and `=` are
  operators.
- **`0d` reads Bits as a number** (#727). `0d 0xf` is `15`. With digits it is
  binary-coded decimal, so `0d 15` is `0d15`, which has the bits of `0x15`.
- **A Count applied to Bits is written in as many digits as it needs** (#727).
  `0x 27` is `0x1b` and `0b 3` is `0b11`. Both were `$!.bit-domain`, unless the
  Count fitted in one digit. A Count applied to `\0\` is a byte, and was one
  bit.

## v0.97.5 2026-12-30

- **The Hotel settles the four-square and eight-square identities.** Section 9.5
  of `hc/hotel.hc` cited them as known results and counted them on samples. It
  now asks them with `?~`, of every two numbers of ranks 3 and 4, and HC answers
  `<>`.
- **Geometry from one box.** `doc/one-box.md` is a short page that gets the
  plane and 3+1 from XOR and one rule about signs.
- **Two boosts.** `doc/two-boosts.md` goes on to space and time. It asks when
  two Lorentz boosts are one move: always in a Clifford algebra, and never in
  the split octonions.

## v0.97.4 2026-12-30

- **The Hotel asks its arithmetic of rows of any length.** Steps 5 and 6 of
  `hc/hotel.hc` and `doc/hotel-tutorial.md` counted their claims on rows of up
  to 3 bits. They now ask them with `?~`: that counts, Denums and integers add
  and multiply, that a product may be taken in either order and grouped either
  way, and that it distributes over a sum. Claims about `settle` are still
  counted, and so are the checks of Rooms and of the diagonal in step 5.

## v0.97.3 2026-12-30

- **`?~` settles a claim that counts a row of Bits, or a list.** `.#` of a list
  with no length, and of what `|&` keeps of it, is worked out as a sum of
  products. So `{(xs + ys).# = (xs.# + (ys.#))} ?~ (.xs <0b0.<>>, .ys <0b0.<>>)`
  is `<>`, and so is the claim that the Denum of a product does not depend on
  the order of its rows. Both were `$!.unsettled`.
- **`?~` settles more about `xs &|& (ys + zs)`.** Its type, its opposite and its
  counts are settled, though the order of its pairs is not known.

## v0.97.2 2026-12-30

- **The Hotel is told in ten steps, with pictures.** `hc/hotel.hc` and
  `doc/hotel-tutorial.md` build addition and multiplication from rows of bits,
  and derive the sign rule, the Denum, the conjugate, magnitude and angle.
  `hc/hotel.md` is a copy of the file to read, and `hc/hotel/` holds its
  pictures.
- **`?~` settles a claim that joins two rows of Bits, or two lists.** The pieces
  of `xs + ys` are those of `xs` and then those of `ys`, so
  `{(xs + ys).! = (xs.! + ys.!)} ?~ (.xs <0b0.<>>, .ys <0b0.<>>)` is `<>`. It
  was `$!.unsettled`. What is done to each piece, `&|&` with a joined row on its
  left, rows gathered into one row, and a row folded into an object are settled
  too. Counting with `.#` still is not.

## v0.97.1 2026-12-30

- **The Hotel is written on rows of Bits.** `hc/hotel.hc` and
  `doc/hotel-tutorial.md` no longer have a `Strip`, a history or `pack`. A
  Xorridor is a row of bits, as `0b010`. A number is a row whose digits are its
  entries, in `0b`, `0c`, `0o`, `0x` and `0v` for ranks 1 to 5, so `i * i = -1`
  is `times [cayley, 0c1, 0c1]` and answers `0c2`. `Denum` takes the same rows.
- **The Hotel tutorial uses `<>` and `[]` as its two states.**
  `doc/hotel-tutorial.md` no longer builds a `Contrast` class with `heads` and
  `tails`. A Contrast is `<<>, []>`, with HC's own `.!` and `-`, as in
  `hc/hotel.hc`.
- **`?~` settles a fold over rows of Bits sooner.** It now tries what it guesses
  about a fold on short rows first, as it did on short lists. One claim of the
  Hotel's takes 2.4 seconds and took 24. No answer changes.
- **`?~` knows that the difference of two sides is a bit.** So a claim about a
  row gathered from differences settles, such as
  `{((p |&| q) & (.s, .t)^{s - t} | 0b) ~ <0b0.<>>} ?~ (.p <[<<>, []>]>, .q <[<<>, []>]>)`,
  which is `<>`. It was `$!.unsettled`.
- **`?~` no longer reads a type of wider digits as one digit.** `<0c0, 0c1>`
  allows whatever is `=` to one of its members, so it allows `0b01`, which is
  two digits of `0b`. A claim that gathered such values into `0c` was `<>` where
  a call answered `()`, and is now `$!.unsettled`. Types that list `0b0` and
  `0b1` are settled as before.

## v0.97.0 2026-12-30

- **`0v` spells Bits of grain 5** (#715). Each digit is 5 bits, `0` to `9` and
  then `a` to `v`, so `0v012345` is a row of six pieces and `0vv` is `0b11111`
  cut as one. It was `$!.lex-blob-base 0v`. It follows the rules of the other
  bases: `0v` alone is the empty row, `0v8 0v5` is `0v85`, and
  `0b0100000101 (0v.<>)` is `0v85` too. Digits may be upper case and print in
  lower case, and `0V` stays an error. `Denum 0v85` has rank 5, and `?~` settles
  claims about rows of grain 5.
- **`?~` looks further before it gives up.** It tries up to 40 values of a type,
  where it tried 24, and may take about twice as many cases. A claim that was
  `$!.unsettled` may now be settled, or be `$!.sometimes` with two examples.

## v0.96.1 2026-12-29

- **`?~` no longer answers `<>` where a list keeps an operator's error** (#714).
  An operator in a claim may error for some values, or for all. Where the error
  is the claim's own, the claim is not about those values. Where a list or `&`
  keeps it, the claim still answers for them, and that was not looked at. So
  `{[((n +| <>) = n) ? 0b0 : 0b0] = [0b0]} ?~ (.n <0b0, 0b1>)` was `<>`, though
  every call answers `()`. It is now `$!.unsettled`, and the same claim made
  with `&` is `$!.sometimes`. A claim is settled as before where its operators
  answer for every value, as `n +^ 0b1` does for an `n` of `<0b0, 0b1>`. Some
  claims were `<>` or `()` rightly and are now `$!.unsettled`: an operator in
  them may error, and it is not shown that the claim holds then too.

## v0.96.0 2026-12-29

- **Breaking: `[]` is a no, and the opposite of `<>`.** `<>.!` is now `[]`,
  where it was `()`; `[].!` is `<>`, where it was `$!.name-missing .!`; and
  `().!` is still `<>`. `?` and `|&` read `[]` as a no, as they read nil, so
  `[] ? 1 : 2` is `2` and `xs |& {[]}` keeps nothing. `:` still runs for nil
  alone, so a branch may answer an empty list: `<> ? {[]} : {7}` is `[]`. `-`
  between `<>` and `[]` is their difference, `0b1`. A list holds `[]` where it
  can drop `()`, so `<>` and `[]` are two states that need no class.
- **Breaking: a test in a schema that answers `[]` refuses the value.** So a
  negated test still refuses what it refused: `2 ~ <{(_ = 2).!}>` is `()`. The
  laws `.?+` and `.?-` read a test the same way.
- **Breaking: a test and a negated test are not `=` when both say no.**
  `(1 = 2)` is `()` and `(1 = 1).!` is `[]`, and no list is nil. Compare two
  answers with `-`, which is `0b0` when both are yes or both are a no:
  `((1 = 2) - (1 = 1).!) = 0b0`. Nil is also no longer a value of a type whose
  law is `_ = _.!.!`, because `().!.!` is `[]`.
- **Breaking: a claim about a list that may be empty may turn on it.**
  `{(xs ? {1} : {2}) = 1}` was `<>` and is now `$!.sometimes`, because `?` reads
  an empty list as a no.
- **A claim that answers `[]` has said no.** It was a `$!.type-error`.
- **The Hotel's Contrast is a type and not a class.** `hc/hotel.hc` says
  `.Contrast <<>, []>`, and `.!` and `-` are HC's own. The names `heads` and
  `tails` are gone from it.

## v0.95.1 2026-12-29

- **`?~` settles a claim about a row of Bits.** A name whose schema is a type of
  Bits, as `<0b0.<>>` is, now stands for a row with no length, each piece one of
  the pieces of its grain (grains 1 to 4). A claim about a row's pieces, its
  opposite, or `+^`, `+&` or `+|` of it was `$!.unsettled`, where the same claim
  about a list of bits was settled. Now `{xs.!.! = xs} ?~ (.xs <0b0.<>>)` is
  `<>`, and so are `(xs +^ ys) = (ys +^ xs)` and `((xs & {_}) | 0b) = xs`.
  `(xs & {_}) = xs` is `()`, since a row is not the list of its pieces, and
  `xs.! = xs` is `$!.sometimes`, with the empty row as the example for which it
  is so. The examples of a type of Bits are rows, the shortest first. Two rows
  of two widths error, and where a list or `$!` keeps that error the claim
  answers for them too: `[xs +^ ys] = [ys +^ xs]` is `$!.sometimes`. `xs + ys`,
  `xs.#` and rows of bytes still have no rule. No claim that was settled answers
  another way.

## v0.95.0 2026-12-29

- **Breaking: a ranked Denum of zero has the Size 0.** `.##` of a Denum of
  positive rank is the total of its loads, which is its Natural reading, the
  number of entries. It was floored at one, so `(Denum 0b).##` was `1`, and so
  was the `.##` of any product with zero. Both are now `0`. The rule reads the
  rank and not the class: any frame that states a positive rank, `.*%`, may
  declare a Size of zero, so `[.*% 1; .## 0].##` is `0`. Size adds, so a list of
  such children has Size 0 too: `[Denum 0c].##` is `0`. A frame with no positive
  rank keeps the floor: `(Denum []).##`, `[.## 0].##` and `[].##` are still `1`.
- **Breaking: a Denum applied to a type is cast to it.** It is answered when it
  has that type, and any other type answers `$!.cast-domain`:
  `(Denum 0b0111) (0c.<>)` appended a load of 1 and said nothing. The same holds
  of every aggregate that declares its own application. A Denum also has the
  type of a list, so `d ([].<>)` answers `d` as it is. A list that collects
  still holds a type as it holds anything else.
- **The Hotel names the Denum.** `doc/hotel-tutorial.md` and `hc/hotel.hc` now
  say Denum for the unresolved counts of a strip, and natural reading and
  diaphoric reading for the two ways to read it; they said "diaphoric number",
  "count" and "value". The tutorial reads an integer at rank 2, lists the four
  ways it made a strip with what each does to the Denum and to its readings, and
  names the requirements on the law: Identity, Conjugation, Independence and
  Heredity. It shows HC's own `Denum` once, at the end of the ladder.
  `hc/hotel.hc` counts HC's Denum against its own strips, the empty one
  included, in 13 new claims.

## v0.94.0 2026-12-29

- **`Denum` reads Bits at their grain.** The rank is the grain, and each load
  counts the pieces that spell its address: `Denum 0c0113` is
  `Denum [.*% 2; 1, 2, 0, 1]`, and `Denum 0b0010` is `Denum [.*% 1; 3, 1]`.
  Before, Bits answered `$!!.invalid-denum`.
- **Breaking: two Denums of different positive ranks combine at the higher
  rank.** `+` and `*` uprank the lower one first, where they answered
  `$!!.denum-rank-domain`. `.uprank s` does that alone, moving each load to its
  address at rank `s` and filling the rest with zeroes:
  `(Denum [.*% 1; 3, 1]).uprank 2` is `Denum [.*% 2; 3, 0, 1, 0]`. A lower rank
  refuses, and rank zero still refuses a ranked Denum.
- **Breaking: a ranked Denum has a conjugate.** `.conjugate ()` exchanges the
  two ends of every axis but the first, where it answered
  `$!!.denum-rank-domain`. `(Denum [.*% 2; 3, 4, 0, 0]).conjugate ()` is
  `Denum [.*% 2; 3, 0, 0, 4]`, and their product reads `[25, 0]` with `.####`.
  At rank zero it still refuses.

## v0.93.0 2026-12-29

- **A value applied to a type is cast to it.** The answer is the value of that
  type that equals the one given: `2 (0.0.<>)` is the decimal `2.0`,
  `2.0 (0.<>)` is the count `2`, and `0b0111 (0c0.<>)` is `0c13`, the same bits
  at grain 2. When no value of the type equals it, the answer is
  `$!.cast-domain`, naming the value and the type: `2.5 (0.<>)` and
  `0b111 (0c0.<>)` are refused. Numbers cast to numeric types and Bits to types
  of Bits. Before, these applications were refused, with an error that depended
  on the value.
- **Breaking: a base sigil with no digit spells the empty Bits of its grain.**
  `0b`, `0c`, `0o` and `0x` are values, beside `\0\` for bytes, where each was
  `$!.lex-blob-digit`. They are equal under `=` and distinct under `==`. A Count
  applied to one is a piece at its grain, so `0c 3` is `0c3`. Zero of Bits is
  now the empty Bits of their grain: `0 0b101` is `0b`, where it was `\0\`.

## v0.92.2 2026-12-29

- **A value prints in full after a print that exhausted the host stack.** The
  printer marks each value it is inside, so that a value that contains itself
  prints as an id. A print that ran out of stack could leave one value marked.
  The next print of it then showed a host id such as `$:FrameArray.301466` in
  its place, though nothing cycled. Now nothing is left marked (#708).

## v0.92.1 2026-12-29

- **`hc/hotel.hc` earns each Floor with a distinct Contrast.** Floor `k` has `k`
  Contrasts, a Room takes one side of each, and Root is the one Room of Floor 0.
  A Xorridor has a label of `k` bits, and a Room has none. So no Room is called
  home, and what the file called a Room from step 4 on is a Xorridor, with the
  Identity where home was. Returning to one Contrast is Re-Entry, and earns no
  Floor.
- **`hc/hotel.hc` tells a Floor from a rank.** A rank is a kind of number: how
  many bits each entry of a number has. Rank 0 is the whole numbers, rank 1 the
  integers and rank 2 the complex numbers, which the file used to head "Floor 0"
  and "Floor 1". The shortest strip for zero is the empty one, at every rank. No
  list is renamed, and nothing a program imports has changed.
- **`hc/hotel.hc` multiplies in three stages:** pair, compose and flatten. The
  product of two Xorridors is a Xorridor, and their Floors multiply.
- **`hc/hotel.hc` names the diaphoric number:** the counts of a strip before
  anything cancels, which is `p - m` at rank 1 and `A + Bi - C - Di` at rank 2,
  with no subtraction carried out. The count and the value are two readings of
  it. A strip writes a number, and its length belongs to the strip.
- **`hc/hotel.hc` finds a plane at rank 2.** Meeting one step north is a quarter
  turn. Which of two entries is `i` is a choice of orientation, and the
  conjugate makes the opposite choice. One reading that does not depend on the
  choice is the sum of two squares. Two walks are at right angles when one meets
  the conjugate of the other and leaves nothing at the Identity, and then the
  squares of their lengths add, which is Pythagoras' theorem. It is the plane of
  whole-number points.
- **`doc/hotel-tutorial.md` is rewritten.** It opens on what the question "same
  or different?" builds, and on the question of an absolute shtuka. It states
  each definition and result directly, with the usual mathematical names and no
  analogies. Each sign is explained where it first appears, and the reference is
  in appendices.

## v0.92.0 2026-12-29

- **Breaking: `0c` spells Bits of grain 2**, with the digits `0` to `3`. It is
  quaternary, so `0c13 = 0b0111` holds, and `0c13 & {_}` hands out `0c1` and
  `0c3`. Joins and bitwise operators whose common grain is 2 now print this way:
  `0x5 0c3` is `0c113`. Before, `0c13` was zero times the name `c13`. Write
  `0 c13` for that product (#705).
- **Breaking: any other letter right after a leading `0` is a lexical error**,
  so `0q1` is `$!.lex-blob-base 0q` and `0X5` is `$!.lex-blob-base 0X`. Before,
  each was zero times a name, so a mistyped base could answer `0`. Write `0 q1`
  for the product. `5q1` and `05q1` are unchanged (#705).

## v0.91.0 2026-12-28

- **Breaking: a malformed schema is never created.** It answers an error
  instead, so `<nope>` and `<.?- nope; 0, 1>` are each `$!.name-missing .nope`.
  Before, the error stayed in the schema: `5 ~ <nope>` was `()`, and a type with
  a misspelled law or parent admitted what that law refused. A schema can still
  list error notes, as in `<$!.name-missing>` (#697).
- **Breaking: a law in a list may be a list of laws**, so `.?- [[1, 2]]` is now
  two laws. Write `.?- <[1, 2]>` for "never the list `[1, 2]`". A child can now
  add to its parent's laws, however many those are, with
  `.?- [(Parent.?-), {…}]` (#697).

## v0.90.0 2026-12-28

- **An object can say what its opposite is**, by declaring `.!`. `x.!` runs it
  with no argument, and it is inherited along `.^`. Before, `[.! {7}; 3]`
  dropped the declaration without a word.
- **`.!` is the opposite, and minus is for numbers.** `0b01.!` is `0b10`, and
  `()` and `<>` are still each other's. It answered `$!.name-missing .!` on
  Bits. A lone `.!` is now that name, where it was `<>`.
- **Breaking: minus in front of Bits, `()` or `<>`** is
  `$!.operator-operand-missing -`. Write `x.!` where a program wrote `-x`.
- **`{claim} ?~ (.s T)` asks whether a claim always holds** of names with those
  schemas. It answers `<>` for always and `()` for never. When the claim holds
  of some values only, it answers `$!.sometimes` and shows one of each, as in
  `$!.sometimes { x = 0b0 } <> (.x 0b0) () (.x 0b1)`. When HC cannot tell, it
  answers `$!.unsettled`. A claim that answers neither `<>` nor `()` is
  `$!.type-error <<>, ()>`.
- **Breaking: `?:` is gone**, with the type `<?:>` and `?:.?+`. It is now
  `$!.name-missing .?:`. Write `{claim} ?~ (.a T)` for `.a T; {claim} ?:`, and
  say what you meant for `x ?:`, as in `bit = 0b1`.
- **`<^C>` is the schema of what has `C` as its immediate parent**, so a
  constructor that writes `.^ C` in its body can be asked for by name. It tests
  the parent, and says nothing about behaviour. When `C` is an error, as a
  misspelled name is, so is the schema.
- **`<[T]>` is the schema of a list of any length** whose every element `T`
  admits. A list with members or a parent of its own is not one. Before, it
  admitted only Bits, and only where `T` was a bit layout.
- **`hc/hotel.hc` and `hc/contrast.hc` build Contrast as a constructor**, from
  the marks `<>` and `[]`. No law about it is written down: every claim rests on
  what the constructor does.
- **`doc/hotel-tutorial.md`** follows them, and flips with `.!`.

## v0.89.1 2026-12-26

- **`hc/hotel.hc` counts failures as a pipeline.** A count reads left to right,
  as `xs |& failing{test} .#`: `failing` turns a test round, `|&` keeps what
  does not pass, and `.#` counts it. No answer changes.
- **Removed:** `fails` in `hc/hotel.hc`. Where a program wrote
  `fails [xs, test]`, write `xs |& failing{test} .#`.
- **`doc/hotel-tutorial.md` is new.** It walks the eight steps of `hc/hotel.hc`
  for a reader with school algebra, and its examples run under `test:doc`.

## v0.89.0 2026-12-26

- **If a test errors, `|&` answers that error** (#655), where it answered a list
  with the error in place of the element. So a broken test is never counted as
  one that passed: `([1, 2] |& {nosuch _}).#` is `$!.name-missing .nosuch`,
  where it was `2`. The checks in `linear.hc`, `ratio.hc`, `denum.hc` and
  `statistics.hc` now answer an error their test meets, where they passed.

## v0.88.3 2026-12-26

- **Shannon's Hotel** now uses a tree of reference choices to explain why the
  noticing turn is unique. Two bit-clearing identities replace the seven proof
  moves in `hc/hotel.hc`. The multiplication law is unchanged.

## v0.88.2 2026-12-26

- **A testdoc claim can take several lines** (#688). It goes on until its
  brackets and text close, and its report shows all of it. Before, one whose
  first line ended in `;` was skipped, and the run still passed. A wrong claim
  written that way now fails, and one that never closes is named. Importing a
  testdoc skips the whole claim.
- **A stack overflow while compiling a regular expression answers
  `$!.recursion-limit`** (#684), and no longer the host's error text.

## v0.88.1 2026-12-26

- **The bundled `hc/` files filter with `|&`** (#655). "Keep unless" is written
  with a minus, and a count of matches is the size of what was kept. No answer
  changes.

## v0.88.0 2026-12-26

- **The Hotel asks where it counted, and names no side.** `hc/hotel.hc` is
  rebuilt from a name with no value: no side is ever written, and claims about
  the turn are asked of every Floor, the four cases of the Cayley-Dickson
  doubling among them. `hc/ladder.hc` is folded into it and removed.

## v0.87.1 2026-12-26

- **`..` goes on looking for a size too.** A frame that holds its own `.#` or
  `.##` can reach the one that would have answered without it, the next frame's
  or HC's own: `.C [.# {(.. .#) + 1}; 1, 2]; C.#` is `3`, where it was
  `$!.name-missing ..`. A size that reads itself, `_^ .#`, is still
  `$!.cyclic-observation`.
- **`.. ?:` is `$!.name-missing ..`**, where it was `<>`, since `..` by itself
  names nothing.

## v0.87.0 2026-12-26

A bare operator is the dotted name with the dot left out (#674). `xs & f` and
`xs .& f` now answer the same on every left operand. A program that holds
anything under an operator's name other than a closure under `+ - * /` answers
differently, and a Denum's rank is written `.*%`.

- **A Denum's rank is `.*%`, where it was `.~`.** Write `Denum [.*% 1; 3, 1]`
  and read `d .*%`. `~` asks membership, and a Denum asks it of itself, so its
  rank could not stay under that name. `.*%` is no operator's name. A Denum
  still written `[.~ 1; 3, 1]` has rank zero, with no error, since `.~` is now a
  field like any other.
- **A Denum's rank must be a Count.** `Denum [.*% “x”; 3, 1]` is
  `$!!.invalid-denum`, as a child that is not a Count is. The rank was dropped
  and a rank-zero Denum answered. An array that states no rank still has rank
  zero.
- **A value a frame holds under an operator's name answers the bare operator
  too.** It is read, as the dotted name reads it. With `.Held [.~ 2; 1]`,
  `Held ~ 5` is `10`, as `Held .~ 5` is, where it was nil.
- **A closure a frame holds under any operator's name answers the bare
  operator.** Only `.+ .- .* ./` did. With `.Thing [.~ {999}; 1]`, `Thing ~ 5`
  is `999`, where it was nil. One found along `.^` answers too.
- **A closure that writes its own operator on `_^` now finds itself.**
  `.o [.~ {_^ ~ _}; 1]; o ~ 1` is `$!.recursion-limit`, as it always was for
  `+`. Write `.. .~ _` to reach HC's own operator (v0.85.0).
- **A dotted operator after `<>`, a closure or a waiting operator is the
  operator.** `<> .= 2` is nil, where it was `<>`. `(1 +) .& 2` is the error
  `(1 +) & 2` is, where it was `[0]`. `(-) .- 1` is `1` again.
- **A dotted operator takes what touches its right side, as the bare one does.**
  With `.xs [1, 2, 3]`, `xs .&{_ + 1}` is `[2, 3, 4]`, where it was
  `[1, 2, 3, { _ + 1 }]`, and `5 .-3` is `2`, where it was `15`. `(2 *) .-3+2`
  is `-2`, as `(2 *) -3+2` is, where it was `10`. With no value on its left the
  name still declares: `.+{…}`.
- **The comparator has a dotted spelling.** `5 .?:` is `<>`, as `5 ?:` is, where
  it was `$!.name-missing`.
- **A claim reads both spellings.** After `.a <?:>`, `{(a .= a)} ?:` is `<>`,
  where it was `$!.unsettled`.
- **Not changed.** After a name that waits, a dotted name is still a name:
  `.o_ .~ {…}` is a path and `@same .=` holds the name. `.^` still reads the
  frame that `^` writes.

## v0.86.0 2026-12-26

- **`xs |& f` keeps the elements that pass a test.** `[1, 2, 3, 4] |& {_ .> 2}`
  is `[3, 4]`. An element that is a list or Bits stays whole, where
  `xs &| {(test) ? {_}}` takes it apart. `xs |& {-(test)}` keeps the others, and
  `(xs |& {test}).#` counts. Only nil is false, as it is to `?`, and an error
  from a test takes the element's place. `|&` was `$!.name-missing`.

## v0.85.0 2026-12-26

- **`..` goes on looking.** Inside a closure that a name found, `.. .x` looks
  for `x` from the next place along, and what it finds runs with the same `_^`.
  The walk is the one every dotted name takes: the frame that is asked, then
  along its `.^`, then HC's own table. So a frame that holds its own `.+` or
  `.&` can reach the one that would have answered without it:
  `.C [.+ {.. .+ _}; 1]; (C + 5) & {_}` is `[1, 5]`, where `_^ + _` asks the
  frame itself and is `$!.recursion-limit`. In a chain each `..` goes on from
  where its own closure was found, so it only moves forward. An operator may
  drop its dot, `.. + _`.
- **`..` reads and calls, and binds nothing.** `.. .x 5` applies what `.. .x`
  reads. It reaches a `_name` further along, as a bare name does, and never a
  `__name`. A marked closure reached through `..` has the authority the running
  call was given, and no more. By itself, or in a closure no name found in a
  frame, `..` names nothing and is `$!.name-missing ..`, as before; `...` and
  longer runs are still `$!.name-missing`.
- **A run of dots no longer reads a call parameter.** No operator has supplied
  one since v0.15.0, so no program could reach that reading. Only a host that
  built a call with a parameter by hand sees a change: `.` there is now
  `$!.name-missing .`.

## v0.84.0 2026-12-25

- **A choice of bit layouts rebuilds what a later, wider option parsed.** With
  `.A <[.a <4@Bit>;]>` and `.B <[.a <4@Bit>; .b <4@Bit>;]>`, `<A, B> 0x12` is
  parsed by `B`, and `<A, B> | (<A, B> 0x12)` was `[0b0001]`: `A` has every
  field of that object, was asked first, and passed over `.b`. It is now
  `[0b0001, 0b0010]`. A choice now builds by its first option that passes over
  no field the object holds, at any depth. An object written by hand is built
  the same way, so `<A, B> | [.a 0x1; .b 0x2;]` is `[0x1, 0x2]` where it was
  `[0x1]`. When every option passes over something, the choice builds as it did,
  by its first option that has every field.

## v0.83.4 2026-12-25

- **A dotted operator works on a named list.** With `.xs [3, 4]`,
  `xs .& {_ + 1}` answered `[]` where `xs & {_ + 1}` is `[4, 5]`, because the
  operator ran on the scope `xs` was written in and not on `xs`. So
  `xs .= [3, 4]` was nil, and `xs .| f`, `xs .~ T` and the rest were wrong with
  no error. A closure's argument had the same fault.
- **`.%%` and `.**` that a frame holds are used**, as its `.<` or `.~` already
  was: `.o [.%% {99}; 1]; o .%% 5` is `99`.
- **`(-) .- 1` is an error**, where it was `1`. `(-) - 1` is still `1`.

## v0.83.3 2026-12-25

The REST transport (spec a32/02, step 7). Nothing an HC program reads from a
trusted API changes; each item changes what a misbehaving server, a failed
credential or a faulty config answers.

- **A released header redacts a credential as it is sent.** A server that echoed
  `Authorization` into an allowlisted header showed a `basic` credential in
  base64, and one that echoed `Cookie` showed each cookie it had set. Both are
  `[redacted]`: a `basic` credential in base64 as well as written, and each
  cookie the jar holds as its `name=value` pair. That covers a cookie the same
  response replaces or clears, and a secret that starts with another is redacted
  whole. A cookie's value echoed without its name is still released, and so is a
  cookie's pair in `location`, `content-location` and `link`, where it reads as
  a query's pair does and a program follows the address.
- **A request refused before it is sent spends no request.** A grant of three
  requests whose token could not be renewed was spent by three refusals, and
  answered `$!.resource-budget requests` from then on. A request is now counted
  when it is sent, as a redirect hop already was, so a refused renewal, a spent
  deadline or a malformed effect spends none.
- **A live root sends only what its worker decided.** `LiveTransport.send`, the
  request a caller built itself, answers `resource-unbound` on every worker; it
  sent on one started without options. `RestAuthority.prepare` no longer counts
  a request, and `prepareHop` is `spend`, which counts a first request too.
- **A worker whose definitions name a missing parent fails at once,** with "REST
  worker startup failed", and not after ten seconds.
- **A child grant's `path` that is not text is refused by name,**
  `REST attenuation path is invalid`, and not by a host `TypeError`.
- **Evidence inside the root binding leaves nothing behind.** It was refused
  after its directory had been made there. An evidence file that is a link to a
  file the root holds is refused too; it was accepted. So is a link to a place
  in the root where nothing is yet, which a write that makes the file would
  follow, and one that leads there only once a missing directory is made: the
  path is resolved one step at a time, as a host finds a file.

## v0.83.1 2026-12-25

Claims (spec a32/02, step 7). Each item turns `$!.unsettled` into an answer, and
no claim that was settled changes.

- **A name is of the type it was declared with.** After `.s Sized`,
  `{s ~ Sized} ?:` was `$!.unsettled` whenever a law of `Sized` was one a claim
  cannot read, though a signature that takes a `Sized` admitted `s`. It is `<>`.
  A signature and `~` now ask one question, so a signature is also settled for a
  list of names where `~` was: with `.g (.x Pairs)^{<>}`, `{g [a, a]} ?:` is
  `<>`.
- **No list is nil.** What `&`, `|&|` or `&|&` answers is a list, whatever its
  source holds, so a claim knows it is not nil: with `L` for `xs & {_}`,
  `{(L ? {1} : {2}) = 1} ?:` is `<>` and `{L = ()} ?:` is `()`. A list may be
  appended as an element for the same reason.
- **A list with nothing appended is the list.** `{(L + []) = L} ?:` is `<>`.

## v0.83.0 2026-12-25

Bit schemas (spec a32/02, step 6). A bit layout has one whole match, and a
layout applied alone, an option of a choice and a field being built all ask it.
**This release breaks programs.** A layout that cannot be is refused where it is
written, so its name is never bound and a membership test against it answers the
refusal. Three error reasons of a build change, and a built literal answers a
new spelling. The other items turn a refusal into an answer.

- **A layout that cannot be is refused where it is written.** A capture named
  twice, a remainder that is not last, a field that is no layout and a width
  that is no whole number each bound a schema that admitted nothing, and gave
  the reason only when applied. Each now answers its reason at the schema:
  `.S <[.x <1@Bit>; .x <1@Bit>;]>` is `$!.duplicate-capture-name .x` and binds
  no `S`. A membership test against such a layout was nil and is the refusal:
  `0x11 ~ <[.a <4@Bit>; .b <5>;]>` is `$!.invalid-bit-capture .b`. A field that
  lists a literal of no bits is refused the same way, and so is a choice that
  holds one: `<[.a <<\0\>, <0xa>>; .b <4@Bit>;]>` was a layout whose first
  option never matched, and is `$!.bit-width 0`. A deferred capture is still
  refused when it answers, since only a call knows what it answers.
- **A bad width is always `$!.bit-width`, with the width.** `<1.5@Bit>`,
  `<(0 - 1)@Bit>` and `<“a”@Bit>` were `$!.unsupported-schema-match` when
  applied. They are `$!.bit-width 1.5`, `$!.bit-width -1` and `$!.bit-width “a”`
  where written. A width is what the terms before the unit come to, so a path is
  one: `.h [.n 4;]; <h.n@Bit> 0xa` is `0xa`.
- **A choice written in place is a choice.** `<<8@Bit>, <16@Bit>> 0x1234` was
  `$!.unsupported-schema-match` and is `0x1234`, as the choice of two named
  widths is. A choice of layouts now reads back from how it prints.
- **A width in a choice answers as the width does alone.** With `.B <8@Bit>`,
  `<B> 0x12` was `0b00010010` and is `0x12`; `<B> 5` was
  `$!.bit-input-invalid 5` and is `0b00000101`; and a blob that is short names
  the width, `$!.insufficient-bits <8@Bit> 0`.
- **A field is built as it is parsed.** Reducing a layout into an object matches
  each field's blob whole against the field's layout. A literal field answers
  the blob as declared: `X | [.op 0b1010; .w 0b0011;]` was `[0b1010, 0b0011]`
  and is `[0xa, 0b0011]`. A nested choice or repetition is built from its blob,
  where it was `$!.unsupported-bit-construct`: with
  `.P <[.a <4@Bit>; .b <[<0xa, 0xb>]>;]>`, `P | [.a 0x1; .b 0xab;]` is
  `[0x1, [0xa, 0xb]]`. A width of the wrong size was `$!.bit-width 4`, and is
  the width's own refusal with the field's name: `$!.insufficient-bits .w 0`
  when short and `$!.unconsumed-bits .w 1` when long.
- **A build answers bits alone, and a field takes what its layout parsed.** A
  nested sequence is built into the list of its bits, so the whole joins back
  into the blob: with `.H <[.h <0x1>; .t <X>;]>`, `H | [.h 0x1; .t 0xa3;]` is
  `[0x1, [0xa, 0b0011]]`. A field takes the list or the object its layout
  parsed, so `H | (H 0x1a3)` builds, where a nested field was
  `$!.unsupported-bit-construct`. A layout with no choice in it rebuilds every
  blob it parses: `(S | (S v)) | \0\` has the bits of `v`. A choice builds by
  its first option that has every field, as it did, so it rebuilds a blob when
  that option is the one that parsed it. An option that names no fields, such as
  a repetition, takes only a blob. A repetition takes a list's elements and
  passes over a named member, as Bits do.
- **A width or a remainder refuses a build.** `<8@Bit> | [.a 0x12;]` joined the
  schema's own terms to the object and answered `[.a 0x12; (8 @Bit)]`. It is
  `$!.unsupported-bit-construct <8@Bit>`, as a repetition on its own already
  was.
- **A deferred capture may answer any layout.** A closure could answer only a
  width or the remainder. It may answer a literal, a choice, a repetition or a
  sequence, so `<[.a <4@Bit>; .b {<[<4@Bit>]>};]> 0x2f` is
  `[.a 0b0010; .b [0b1111];]`, and a field can be made to repeat an earlier one:
  `<[.t <4@Bit>; .v {<t>};]> 0xaa` is `[.t 0b1010; .v 0b1010;]`.

## v0.82.0 2026-12-25

Counts, nil as a receiver, names spelled with slashes, and how an integer prints
(spec a32/02, step 5). Most rows turn a refusal into an answer. Four change an
answer a program could rely on: a dotted operator applied to nil, a name spelled
with slashes, the print of an integer written with a sign or a leading zero, and
one error reason.

- **Where an operator wants a count, any integer is one.** Repetition took any
  integer, and the deal of `/`, a key's offset and a declared size took only a
  number written as a count, so `xs / (n - 1)` never dealt, whatever `n` was.
  Each now takes any integer that is not negative, whichever operation answered
  it: `[1, 2, 3, 4] / (3 - 1)` deals into two channels, `.0 + (3 - 1)` is `.2`,
  and `[.# {3 - 1}; 1].#` is `2`. A fraction, a negative number and a decimal
  are refused as before, a whole decimal included: `2.0 “ab”` is still
  `$!.repetition-domain 2.0`, since a decimal is not cast to a count. The Count
  type is unchanged: `(3 - 1) ~ <2 .<>>` is still nil.
- **A refusal names a better reason.** `[1, 2] / (1 - 1)` was
  `$!.division-domain /` and is `$!.division-by-zero /`, as `[1, 2] / 0` is.
- **A dotted operator applied to nil is the operator.** `() .+ 1` bound a name
  `+` to `1` in the enclosing scope and answered `1`. It answers `1` and binds
  nothing, as `() + 1` does. So `() .- 1` is `$!.flop-domain -`, `() .& {_}` is
  `[()]`, `() .= ()` is `<>`, and `() .< 1`, which was true, is
  `$!.numeric-domain < () 1`. `() .^` is nil, since nil has no parent; it
  answered the name `.^`. Any other name applied to nil is still the name
  (`() .x` is `.x`), and a name that opens a statement still declares, so a
  class's `.+ {…}` is unchanged.
- **A name spelled with slashes is a name.** A binding named `/expression/`
  answered for every unbound name the expression matched: after `./|/ 5`, every
  unbound name in that scope answered `5`. Such a name now answers only for
  itself, and the unbound name is `$!.name-missing`.
- **An integer prints its value.** `[0123, +5, -0]` printed as written. It
  prints `[123, 5, 0]`, and `+ 5` prints `5`. Equality is unchanged, since
  `0123 = 123` was already true. A decimal, a rational and a sequence keep what
  they were written with: `+1.5`, `007.5`, `-0.5` and `01.02.03` print as
  before, so a sign shows on `+1.5` and not on `+5`. An integer a host hands in
  as digits of another script prints in ASCII digits. Text joins what an integer
  prints, so `“a” 0123` was `“a0123”` and is `“a123”`, and `[007] | “”` was
  `“007”` and is `“7”`: a program that builds text from padded numbers changes
  with no error. A term a closure holds is not yet a value and prints as it was
  written, as before: `{0123}` prints `{ 0123 }`, and `{01.2.3}` is not
  `{1.2.3}`. Two closures compare as they are written, so `{007.5} = {7.5}` is
  still `()`, though `007.5 = 7.5` is `<>`.

## v0.81.0 2026-12-25

Bits, repetition, and the limit on the size of an answer (#663, and spec a32/02,
step 4). **This release breaks programs.** Four answers that a program could
rely on change: `0 “ab”`, `0x5 1`, `0xf 0` and `\1\a 1`, in the first two items.
Five error reasons become one, in the last but one. The other items replace an
answer in which an operand was dropped without an error.

- **Zero of a text is the empty text.** `0 “ab”` answered nil. It answers `“”`,
  as `0 [1]` answers `[]`, and `0 0b101` answers the empty Bits, `\0\`. Neither
  is nil, so `(0 “ab”) ? {1} : {2}` is now `1`, and `(0 “ab”) = ()` is now nil.
- **A Count applied to Bits is one piece at their grain.** `0x5 1` answered
  `0b01011`: one bit was appended, and the grain was lost. It answers `0x51`.
  `0xf 0` is `0xf0` (it was `0b11110`), and `\1\a 1` is two bytes, `a` and the
  byte 1 (it was the nine bits `0b011000011`). The Count has to fit in a piece,
  so `0xf 10` is `0xfa` and `0xf 16` is `$!.bit-domain 0xf 16`. Empty Bits have
  no grain, so `\0\ 1` is `0b1`. `0b101 1` is `0b1011` as it was, and Bits
  applied to Bits join as they did.
- **Bits take in what has bits, and refuse the rest.** Bits applied to anything
  but Bits, `0`, `1` or nil answered the argument, and the Bits were dropped:
  `0b101 “a”` was `“a”` and `0b101 3` was `3`. Text is now one byte for each
  character, so `0b101 “a”` is `0b10101100001` and `\1\a “bc”` is `\3\abc`. A
  list is each of its elements in turn, so `0b101 [1, 0]` is `0b10110`. Anything
  else is `$!.bit-domain`, naming the Bits and the argument: `0b101 3`,
  `0b101 1.5`, `0b101 <>`, `0b101 {_}`, and `0b101 “€”`, whose character does
  not fit in a byte.
- **An integer repeats Bits.** `3 0b101` answered `0b101`, and the count was
  dropped. It answers `0b101101101`, and `3 \1\a` is `\3\aaa`. So `0b101 & 2` is
  `[0b11, 0b00, 0b11]`, `0b101 | 2` is `0b1101`, and `0b101 &| 2` is
  `[0b1, 0b1, 0b0, 0b0, 0b1, 0b1]`.
- **An integer applied to what it cannot repeat is refused.** `3 {_ + 1}`
  answered the closure, `3 <>` answered `<>`, and `3 'x.txt'` the resource, each
  with the count dropped. Each is `$!.repetition-domain`, naming the count and
  the value: `$!.repetition-domain 3 { _ + 1 }`. An object that declares `apply`
  is applied that many times, as it was.
- **Bits order.** `0b01 .< 0b10` answered `$!.numeric-domain < 0b01 0b10`. It
  answers `<>`. Bits order as text does, place by place from the first bit and a
  proper prefix first, so `0b1 .< 0b10`. The grain does not count, as it does
  not for `=`: `0x1 .< 0b0010`. Bits against anything else are
  `$!.numeric-domain`, as they were.
- **One limit on the size of an answer, and one error.** No operation answers
  more than 1,000,000 elements. One that would answers `$!.size-budget`, which
  names the operator, or the count of a repetition: `1000001 “a”` is
  `$!.size-budget 1000001`, and a `&|&` of 1,001 by 1,000 is
  `$!.size-budget &|&`. Five reasons are gone: `repetition-limit`,
  `repetition-size`, `cart-product-budget`, `joint-product-budget` and
  `weighted-path-budget`. A handler that matched one of them has to match
  `<$!.size-budget>`. Three lower limits rise to the one. A count above 65,536
  was refused for text and for an object that declares `apply`, so `70000 “a”`
  now answers. `&|&` stopped at 262,144 pairs, and a weighted walk (`&&&`,
  `|||`) at 262,144 nodes. The joint product of `*` keeps 262,144, because each
  of its records is far larger than an element, and answers the new error. A
  weighted walk deeper than 128 was `weighted-path-budget` too, and is
  `$!.branch-depth`, beside `$!.branch-width`: its size may be one element. A
  count too long to read is shortened in the error, as an operand is.
- **`&|` has the limit.** It had none. `.x (3000 “a”); x &| {x}` gathered
  9,000,000 elements in 3.4 GB, and 4,000 by 4,000 ended the host with
  `Fatal JavaScript out of memory`. It answers `$!.size-budget &|` when it has
  gathered more than 1,000,000 elements, and more than its source holds. So a
  filter is never refused, however long the list it filters.

## v0.80.0 2026-12-25

The texts of errors change (spec a32/02, step 3). A handler matches an error's
reason, and every reason stays but one, the last item below. A program or a test
that compares the whole text of an error has to be updated, and one comparison
answers differently, the item before it.

- **An error names its operands as they print.** `2 .< “a”` answered
  `$!.numeric-domain < FrameCount FrameString`, which names two classes of the
  host, and the playground, whose build renames classes, printed
  `$!.numeric-domain < n n`. Both answer `$!.numeric-domain < 2 “a”`. Every
  error that named a class does the same: `1.5 “c”` is
  `$!.repetition-domain 1.5` and `0x5 +& 1` is `$!.bit-domain +& 0x5 1`. Two
  equal numbers no longer give two unequal errors, as `1 +^ 1` and
  `(-(-1)) +^ (-(-1))` did.
- **A long operand is shortened.** An operand that prints in more than 80
  characters is named by its beginning, its end and its Count: `(300 [7]) %% 2`
  answers
  `$!.numeric-domain %% ([7, 7, 7, 7, 7, 7, 7, 7, 7, 7, 7, 7, 7, 7, 7, 7, 7, 7, 7…7, 7, 7] .# 300) 2`.
  The schema of a `$!.type-error` is shortened the same way.
- **A bracket error names the brackets.** `(1 ]` answered
  `$!.parse-mismatched-structure FrameArray FrameGroup`. It answers
  `$!.parse-mismatched-structure ] (`, the closer that was met and then the
  opener that is open, and `)` answers `$!.parse-unmatched-structure )`.
- **A missing name is the name.** `nosuch` answered
  `$!.name-missing “$:FrameArray.288.nosuch”;`, with the class of the frame that
  was asked and a number that changed from run to run. It answers
  `$!.name-missing .nosuch`, in every host and on every run. `5 .x` is
  `$!.name-missing .x` and `@nowhere 5` is `$!.name-missing @nowhere`.
- **Every error begins with `$!`.** What the lexer refuses has a reason under
  `lex-`, followed by the source it was met in: `$c` is `$!.lex-dollar-form $c`
  (it was `invalid dollar form: $c`), text or a resource with no end is
  `$!.lex-unterminated 'unterminated`, `0b` is `$!.lex-blob-digit 0b`, `0t1` is
  `$!.lex-blob-base 0t` and `''` is `$!.lex-resource ''`. Binding a constant
  again answered `$error{$is-constant .Pi}`, whose reason a handler could not
  read. It answers `$!.is-constant .Pi`, and `$#.#` in a handler is
  `“is-constant”`.
- **An operator that waits for its right operand prints as it is written.**
  `1 +` printed `$:FrameCurry.939.+`, another class and counter. It prints
  `(1 +)`, which reads back as what it is; `2 .<` prints `(2 .<)` and `7 %%`
  prints `(7 .%%)`. Two values are equal when they print alike, so this changes
  one answer: `(1 +) = (1 +)` is now `<>`, as `{_ + 1} = {_ + 1}` is. It was
  `()`, and so was `.f (1 +); f = f`.
- **A field that is no layout is refused under one name.** A bit layout whose
  field is written as a schema that is no layout, as one that declares an
  Invariant is, answered `$!.unsupported-schema-match`. The same schema answered
  by a deferred capture was `$!.invalid-bit-capture .b`. Both are
  `$!.invalid-bit-capture .b`, which names the field:
  `<[.a <4@Bit>; .b <5>;]> 0x12` answers it. A handler that matched
  `unsupported-schema-match` for such a field has to match
  `invalid-bit-capture`.

## v0.79.4 2026-12-25

Five faults, none of which needed a ruling (spec a32/02, step 2).

- **A bit layout builds from an object a name holds.** `X | o` answered
  `$!.property-missing` for the first field, whatever `o` held, and so did
  building from what the layout itself had parsed, `.r (X 0xa3); X | r`. Both
  now build as the object written in place does.
- **A claim applies an object a name holds.** With `.K [.apply {5};]`,
  `{(K a) = 5} ?:` was `$!.unsettled` where `{([.apply {5};] a) = 5} ?:` was
  `<>`. Both are `<>`.
- **A deferred capture does not pass over an Invariant.** A layout that declares
  one is not used as a field (spec a31/06). A capture whose closure answered
  such a layout used it anyway, and captured what the layout refuses: with
  `.W_ <4@Bit>; .W_.?- 0xa;`, `<[.a <4@Bit>; .b {W_};]> 0x1a` answered
  `[.a 0b0001; .b 0b1010;]`. It is now `$!.invalid-bit-capture .b`, when parsing
  and when building. The layout is refused whole, so a value it admits is
  refused too: `<[.a <4@Bit>; .b {W_};]> 0x12` answered
  `[.a 0b0001; .b 0b0010;]`, and is now the same error.
- **A literal of no bits in a bit layout is refused, not a host error.**
  `<[.a <\0\>; .b <4@Bit>;]> 0xa` threw a `RangeError`. It answers
  `$!.bit-width 0`, as a width of zero does, and the layout admits nothing.
- **CR LF ends a line as LF does.** `1 + 1` followed by CR LF answered
  `$!.name-missing` for a name that was the carriage return, from the library
  and from piped input alike. A carriage return before a newline or at the end
  of the input is now dropped. Inside a string or a comment it is kept.

## v0.79.3 2026-12-25

One fault in claims, and the refusal around it (spec a32/01, 9.1 and 9.2).

- **A claim about a longer list folded into a marked name is `$!.unsettled`.**
  It was settled, and could be wrong. With `Or` joining each element into its
  `.n`, `{.o_ (Or ()); ((xs & {_}) + [0b1]) | o_; (o_ .n) = 0b0} ?:` answered
  `<>`, and it is false of every list: the claim read `o_` as it was before the
  fold. A fold into a marked name was already unsettled for a list with nothing
  appended, and now is for every list. That holds by every road to the name: the
  same claim was `<>` when the fold was made inside a closure, `.f {_ | o_}`,
  inside a map, `[…] & {_ | o_}`, or into a marked name of the scope around the
  claim, and each is `$!.unsettled`.
- **A claim may fold through an unmarked name.** Such a fold writes nothing and
  answers another object, so it is settled as a fold into the object is:
  `{.o (Or ()); (((xs & {_}) | o).n) ~ Two} ?:` is `<>`, and so is a claim that
  `o` holds what it held. These were `$!.unsettled`.

## v0.79.2 2026-12-25

Nothing user-facing changed: this release reorganizes three parts of the
implementation that had grown since the last code-quality audit (spec a19). The
bit layouts are split from the compiler that chooses them, the long functions of
the REST transport are split into named steps, and a claim asks a stand-in what
it is where it used to test its class. Every program answers as it did.

## v0.79.1 2026-12-24

Faults found by a review of the whole codebase.

- **A name JavaScript objects also have is an ordinary name.** `constructor`,
  `toString`, `valueOf`, `hasOwnProperty` and `__proto__` failed with a host
  error. Unbound, each now answers `$!.name-missing`, and each can be bound.
- **Piped input longer than one read is evaluated line by line.** A line that
  fell across two reads was evaluated as two fragments, which gave wrong answers
  with no error.
- **A line `hc` cannot read no longer silences the rest of the session.** The
  reason is printed at once and later lines are evaluated. The exit status is
  still 1.
- **Lines starting with `#` or `;` and a space add nothing to what `execute`,
  `evaluate` and `HCLang` answer.** They were bound as `.#` and `.;` and
  printed.
- **A name spelled with slashes is a pattern only when the whole name is
  `/expression/`.** `.// 5` made every unbound name answer 5, and `./*/ 5`
  failed every later lookup.
- **An instant whose offset carries it past the supported years is refused**
  with `$!.time-range`. It printed a year that did not read back.
- **A schema whose first term is a minus sign prints as `< - 5>`,** which reads
  back. `<- 5>` read as the import arrow.
- **Arithmetic on large integers no longer renders every intermediate result.**
  The factorial of 8000 takes a tenth of a second, down from six.

## v0.79.0 2026-12-24

- **A claim about a fold is settled by induction** (spec a31/09). A name may
  stand for a list with no length, and `{…} ?:` can now follow that list being
  folded into an object. The claim is `<>` when it holds of the empty list and
  passes to one more element. These were all `$!.unsettled`. Write the fold as
  `(xs & {_}) | (Tally ())`, and a known last element as `(xs & {_}) + [x]`.
- **`hc/ladder.hc` settles that the Cayley-Dickson turn notices the newest step
  on every Floor:** by itself, with one older Room, and with two. Clifford's
  turn does not pass. That it is the only such turn is still marked as not
  reached.
- **A name whose type lists its values is one of them.** With
  `.Bit <0b0, 0b1>; .a Bit; .b Bit;`, `{((a +^ b) = 0b0) = (a = b)} ?:` is `<>`
  with no law stated.
- **`?` and `:` can be used in a claim on a name with no value.** They ask
  whether it is nil, which its type may say.

## v0.78.0 2026-12-23

- **A bare name in a closure called with a decimal is that name.** It was read
  as a unit of the decimal, with no error, so with `.k 3` these answers change:

  | Expression        | v0.77.2              | Now     |
  | ----------------- | -------------------- | ------- |
  | `{k} 2.5`         | `2.5.k`              | `3`     |
  | `{_ * k} 2.5`     | `$!.numeric-domain`  | `7.5`   |
  | `[2.5] & {_ * k}` | an error in the list | `[7.5]` |

  A unit is still selected with a dot: `9.8.m`, `{_ .pt} 2.5`.
- **Any object can declare Invariants, with `.?+` and `.?-`** (spec a31/06).
  `.?+` holds what is always so of everything it admits, and `.?-` what is never
  so. They are checked whenever the object is used as a schema: `<.?- {_ = 0};>`
  admits anything but zero.
- **A claim about a name with no value can be asked, with `{…} ?:`** (spec
  a31/08). After `.a <?:>;`, `{a = -(-a)} ?:` is `<>`, always so, and
  `{a = -a} ?:` is `()`, never so. HC settles it from the Invariants of the
  types in it and tries no values. What they do not settle is `$!.unsettled`
  with the claim. A name may also stand for a list with no length, so a claim
  can cover every list. A closure as a contrast was always `<>` before.
- **A law can be about several values,** `.?+ (.a, .b)^{(a - b) = (b - a)}`, and
  can name its own type, `.?+ {-_ ~ Side}`, which used to refuse everything.
- **Minus between two sides is their difference, a bit.** For two single bits,
  or two of `<>` and `()`, `a - b` is `0b0` when they are the same and `0b1`
  when they differ. These were errors. Numbers still subtract.
- **`hc/ladder.hc` is a ladder of claims about names with no value.** It settles
  that two Rooms and their opposites have the same Xorridor, for every Room. The
  last rung, about every Floor, is marked as not reached. `hc/hotel.hc` asks two
  such claims, one in place of a count.
- **What is declared inside `<…>` belongs to that type,** as inside `[…]`, so
  after `.T <.k 5; 7>;`, `T.k` is `5`. It was `$!.name-missing`.
- **`<?:>` is the type of a Contrast** (spec a31): whatever has an opposite that
  is not itself, and whose opposite's opposite is itself. `.a <?:>;` declares
  one with no import. Those are its two Invariants, so `?:.?+` and `?:.?-` read
  them. They are written in `hc/contrast.hc`. `<?:>` used to be a list of one
  symbol.
- **A type written as a test now tests names too.** `.# ~ <{_ .> 5}>` was `<>`
  whatever the test said, because `.#` read the closure's own Count. `.<>` did
  the same.
- **`x ?:` is `x` as a contrast:** `()` for nil, zero, an empty value and Bits
  with none set, and `<>` for anything else. So `0b0 ?:` is `()` and `0b1 ?:` is
  `<>` (spec a31/07). `?` and `:` still treat only nil as false. `?:` may come
  first, so `.x ?: 7` binds `<>`.
- **Minus answers the opposite of Bits, `<>` and `()`** (spec a31/03). `-0b0110`
  is `0b1001`, with width and grain kept, `-<>` is `()` and `-()` is `<>`. The
  first two were errors, and `-()` answered the operator. So `<?:>` matches
  `<>`, `()` and Bits that hold something.
- **A name declared with a type and given no value answers `$!.name-unset`.** It
  was `$!.name-missing`, which now means that nothing declared the name. A
  handler that matches `<$!.name-missing>` for such a name needs the new reason.
- **`.<^>` finds a name declared with no value from a fold,** as it does
  written: after `.a Bit;`, `{a .<^>} | ()` answers the type. It was
  `$!.name-missing`.
- **`.<^>` may be followed by an operator anywhere.** `[f.^.a.<^> & g]` was an
  error when it came first in the bracket.
- **`hc/hotel.hc` is rewritten as eight steps, from one state to the integral
  Cayley–Dickson ladder.** Begin with a state, return and keep, compare, collect
  into strips, read them two ways, give each state its Room, let the turn
  notice, and climb. It now holds everything `hc/core.hc` checked. New checks
  show that comparing does not depend on which side is called "same", that only
  2 of the 16 ways to combine two states let opposites cancel, and that without
  a turn neither order nor grouping ever matters.
- **The Hotel opens with `; .a <?:>;`** and reads what a Contrast is from `a`,
  before `a` has a value. From step 2 on it is built on bits, whose type has the
  same Invariants, so `begin` can occur as `a`.
- **The Hotel writes the opposite with minus, and noticing as a type.** `-x`
  replaces `x +^ 0b1`, and `-(test)` replaces `(test) = ()`. `Hotel.Notices` is
  a type whose one Invariant is that a turn never misses a divergence:
  `cayley ~ Hotel.Notices` is `<>`, and every other turn in the file is refused.
- **The Floors are built by returning, so their order changed.** `Hotel.floor2`
  is now `[0b00, 0b01, 0b11, 0b10]`. The Rooms are the same, and so is every
  count.
- **Removed:** `hc/core.hc`. Import `'./hc/hotel.hc'` instead, or pin v0.77.2.
  Some names in `hc/hotel.hc` changed with the rewrite: `next` now returns to a
  Room, `strips` and `cases` hold one-bit states, `orders` takes a law, and
  `product` is `counted`.

## v0.77.2 2026-12-23

- **`hc/core.hc` checks that Cayley–Dickson notices on every Floor without
  symbols.** The Hotel's turn is a fold that keeps four bits of any two Rooms,
  and past Floor 2 no pair of Rooms leaves it anything new. So the questions
  asked on Floor 3 are all there are. This replaces the ten symbolic cases, and
  the induction they needed. Symbols remain for the proof that it is the only
  such turn. The interpreter is unchanged.

## v0.77.1 2026-12-22

- **`hc/core.hc` goes from Core to the Hotel and the integers.** This new
  testdoc returns to one bit, keeps every orientation, and gets the same Rooms
  as `hc/hotel.hc` through Floor 3. It reads the integers by pairing off
  opposite returns, without counting, and agrees with HC's own on 225 pairs of
  strips. It then checks that Cayley–Dickson is the only turn that notices
  exactly when Rooms diverge, up to exchanging the sides of a Room: by trying
  all 512 turns on Floor 2, and by symbols for every Floor. That the symbols
  stand for any Rooms, and the induction from Floor to Floor, are read and not
  run. The interpreter is unchanged.

## v0.77.0 2026-12-22

- **`hc/hotel.hc` replaces the seven `hc/hotel-*.hc` files.** One testdoc builds
  the Rooms, the Fano plane, Re-Entry, the integers and the Cayley–Dickson
  ladder from native operators, with a Room as one value of `FrameBits`. It
  checks the ladder against a doubling on ordinary integers and against the
  ranked Denum through Floor 4, compares it with the Clifford reading of the
  same Rooms, and carries the argument for every Floor.
- **Removed:** `hotel-constructors.hc`, `hotel-fano.hc`,
  `hotel-opposed-histories.hc`, `hotel-pull.hc`, `hotel-scalar-quotient.hc`,
  `hotel-symbolic-xorridor.hc` and `hotel-xorridor-arithmetic.hc`. A session
  that imports one, such as `'./hc/hotel-constructors.hc'`, must pin v0.76.0 or
  be rewritten for `'./hc/hotel.hc'`, which is not a drop-in replacement. Most
  names are gone, and the few that remain may take different arguments. Typed
  bindings, their refusals, and the record of which histories met are not
  carried over.

## v0.76.0 2026-12-22

- **`+&`, `+|` and `+^` are "and", "or" and "exclusive or" on bits** (spec a30).
  `0b0011 +^ 0b0101` is `0b0110`. The widths must match, or the answer is
  `$!.bit-width` with both. A single bit applies to every bit of the other side,
  so `0x5 +^ 0b1` is `0xa`. Anything but bits is `$!.bit-domain`. These
  spellings used to be operators with no meaning.
- **An operator with nothing on its left is an error, not dropped** (a30/05).
  `--5` and `!x` answered `5` and `x`; they are now
  `$!.operator-operand-missing` with the operator. `+` and `-` still work in
  front of a number and are refused in front of anything else. A closure that
  starts with an operator still folds, `{* 2} | 5`, but calling it is an error,
  so `xs & {* 2}` is refused: write `xs & {_ * 2}`.
- **An operator takes the value on its left, however it is spaced** (a30/07). A
  space before it and none after used to join it to the next value. Some of
  these answers change without an error:

  | Expression             | v0.75.0        | Now                |
  | ---------------------- | -------------- | ------------------ |
  | `1 -7`                 | `-7`           | `-6`               |
  | `-1 -2`                | `2`            | `-3`               |
  | `.k 3; k -1`           | `-3`           | `2`                |
  | `7 =7`                 | `49`           | `<>`               |
  | `5 -3+2`               | `-5`           | `4`                |
  | `5 *3+2`               | `25`           | `17`               |
  | `[1, 2] +1`            | `[1, 2, +1]`   | `[1, 2, 1]`        |
  | `[1, 2] -1`, or `f -7` | appends, calls | `$!.flop-domain -` |

  To pass or append a negative number, group it: `f (-7)`, `xs (-1)`. After a
  value, terms that touch go on from it, so `5 -3+2` is `5 - 3 + 2`; after a
  name or an operator they are its value, as before, so `.y -3+2` binds `-1`
  (a30/07g).
- **A sign applies to the whole path or call that touches it** (a30/07d).
  `-o.n`, `-a.0` and `-f(3)` are negative, where the sign was dropped. `-5.##`
  is `-5`, where it was the size of `-5`; write `(-5).##` for that.
- **Writing to a computed element needs parentheses** (a30/07c):
  `.xs_ (.0 + i) 5`. Without them, `.xs_ .0 + i 5` wrote 5 to element `i`, and
  now writes `+i` to element 0, with no error. `.xs_.3 -1` still writes `-1`,
  and so does `.xs_.3 - 1`.
- **A sign is unary while its left side waits for a value,** at the start of an
  expression, after an operator, and after a name: `5 - -3`, `2 ** -1` and
  `.x -7` answer as before. So now do `5 - - 3`, `2 ** - 1` and `.x - 7`, which
  were errors. `.x + 7` binds `+7`, where it bound `7`.
- **A branch may start with a sign.** `(x .< 0) ? {-x} : {x}` answers the
  absolute value, where `{-x}` was `$!.flop-domain -`.

## v0.75.0 2026-12-22

Applying a file appends to it and answers the file, so a fold can write one
(#651). These answers change:

- **`'./f' “abc”` appends, and answers `'./f'`.** It replaced the contents and
  answered 3. A program that rewrites a file by applying to it now needs `.<`,
  and one that used the count can ask for `“abc”.#`.
- **`'./f' .< “abc”` replaces,** and answers `'./f'`. It was
  `$!.numeric-domain`. If the right side is an error, that error is the answer
  and the old content stays. Because this writes, ordering resources with `.<`,
  as a generic sort would, overwrites them.
- **A fold into a file writes every element.** `“abc” | './f'` leaves `abc`,
  where it left `a` and answered `“bc”`. `&` appends each element too, where the
  last one won. An empty source writes nothing. To replace a file with a whole
  source, join it first: `'./f' .< (xs | “”)`.
- **Bits are stored as raw bytes.** `'./f' \3\abc` stores the three bytes `abc`,
  where it stored the spelling `\3\abc`; `'./f' 0x5f` stores one byte. Bits that
  end inside a byte, such as `0xabc`, answer `$!.resource-partial-byte`. So does
  `0x5f | './f'`, which hands over half a byte at a time.
- **A file that is not UTF-8 reads as one value of bytes,** so
  `'./a.png' | './b.png'` copies it exactly. Its bytes used to be replaced with
  U+FFFD.
- **TypeScript:** `ResourceStore` and `SchemeHandler` each require an `append`
  beside `write`. Both take a `StoreContent`, a string or a `Uint8Array`, and a
  store's read may answer either.

A refused write still answers its refusal, and REST resources are unchanged.

## v0.74.0 2026-12-22

Binary data is one type, `FrameBits`: bits indexed by grain (spec a29). It
replaces `FrameBlob` and `FrameBytes`, in HC and in the TypeScript exports.
These answers change:

- **Bits hand out bits, not Counts.** The base a value is written in is its
  grain, the width of one piece, and each piece has the grain of the whole.
  `0b101 & {_}` is `[0b1, 0b0, 0b1]` where it was `[1, 0, 1]`, `0x5f & {_}` is
  `[0x5, 0xf]` where it was eight Counts, and `\2\Hi & {_}` is `[\1\H, \1\i]`
  where it was the whole. Indexing, `|`, `&|`, `&|&`, `|&|`, `[] + bits` and `~`
  follow, so `1 ~ 0b101` is now nil and `0b1 ~ 0b101` holds. A fold that needs
  numbers says what a bit is worth: `(_ = 0b1) ? {1} : {0}`.
- **`.#` counts pieces and `.##` counts bits.** `0x5f.#` is 2, not 8, and
  `\5\Hello.##` is 40, not 5. The loads of `.###` are the widths of the pieces:
  `0x5f.###` holds `[4, 4]`.
- **`=` compares bits and width, not the print.** `0x5 = 0b0101` holds and
  `(0x5 0b1) = 0x0b` does not; both were the other way around. `==`, `~~` and a
  type such as `(0x5).<>` also require the same grain. The enumeration `<0xa>`
  admits `0b1010`.
- **A join takes the greatest common divisor of the grains.** `0x5 0b1` is
  `0b01011`, not `0x0b`, and `0o7 0xf` is `0b1111111`, not `0o177`.
- **Byte strings concatenate.** `\1\H \1\i` is `\2\Hi`, where the right one
  replaced the left, and a bit schema such as `<8@Bit>` accepts one.
- **Text `+` bits joins the pieces as they print.** `“x” + 0b10` is `“x0b10b0”`,
  not `“x10”`. `“x” 0b10` is still `“x0b10”`.
- **Bits folded into a Count are joined, not multiplied.** `1 + 0b101` is
  `0b101`, not 0.
- **`\3\abc | './file'` writes only the first byte, with no error.** A fold into
  a local file writes only its first element, as text already did; bytes used to
  be one element. To write them all, apply the file: `'./file' \3\abc`. As
  before, that writes the HC spelling `\3\abc`, not three raw bytes. REST
  resources still take the whole value. Issue #651 tracks a fix.
- **A byte payload refuses a character above one byte.** `\1\€` is a lexical
  error; it used to keep the low eight bits.

## v0.73.2 2026-12-22

- **`hc/hotel-scalar-quotient.hc`: typed Stay/Return histories checked against
  native integers.** A new testdoc labels nine scalar histories by hand. For all
  81 ordered pairs it checks that concatenation adds, Cart multiplies and
  balance equality matches `=` on those labels. It also checks that balance
  ignores histories away from home, and includes controls for a mislabeled
  Return and a dropped balanced pair. Stress 010.05 motivated it. Links to
  Protology now use app.quilt.bio. No user-facing behavior changes.

## v0.73.1 2026-12-21

- **Shared symbolic Hotel constructors.** Import
  `Hotel <- './hc/hotel-constructors.hc'` for typed Xorridor comparisons,
  ordered Re-Entry Twist, action transport, history Cart and destination-wise
  balance. The arithmetic, Fano and opposed-history testdocs share this
  construction. Independent binary Refinements and the specified faithful
  continuation give the integer-coordinate Cayley–Dickson ladder at every finite
  Floor (Sym 017.11–13). No interpreter syntax or primitive changes.

## v0.73.0 2026-12-21

What a primitive does in one position, it does in every position (spec a28).

- **A conditional's branch reads `_` as the code around it does.** `?` and `:`
  fold a closure branch from nil rather than calling it with nil, so `_`, `__`
  and the carets mean in a branch what they mean around it:
  `.sole {(_.# = 1) ? {_ .0} : {$!!.not-unique}}; sole [4]` is `4`, not `.0`.
  This breaks code that wrote `__` or an extra caret inside a branch: write `_`
  and one caret fewer. A named closure folds where it was written, as `f | ()`
  does; write `c ? {f ()}` to call it. A plain value, an aggregate included,
  answers itself as before.
- **A folded closure is not a caret level.** A closure called inside a branch
  counts its carets from the scope the branch was written in.
- **An index key selects from any value with elements.** `{a - b} .1` is the
  word `-`, `(7, 8, 9) .1` is `8` and `“abc” .1` is `“b”`: each answers what `&`
  hands out at that position, with the key `&&` gives. A binding under the key
  comes first.
- **A read past the end misses, for every value.** `[7, 8, 9] .3` is
  `$!.name-missing`, as an unbound key is, no longer `$!.bounds-exceeded`; a
  handler that matched `<$!.bounds-exceeded>` for a read should match
  `<$!.name-missing>`. A declared parent passes on its names, not its elements:
  with `.q [.^ [7, 8]; 9]`, `q .1` misses rather than reading the parent's `8`,
  and a number as a parent composes no key for its child (`3 .1` is still
  `3.1`). A key moved below `.0` and a write more than one past the end still
  refuse with `$!.bounds-exceeded`.
- **`~`, `~~` and `~~~` find a member among the elements `&` hands out, for
  every value.** `“b” ~ “abc”` and `1 ~ 0b101` hold, and so does `“a” ~ “a”`,
  which was nil. Nil, `<>` and a schema on the right still test a type. An
  element that is an error answers when no element matches: `“a” ~ [1 / 0]` is
  `$!.division-by-zero /`, not nil.
- **A text's character compares, orders and joins as text** (spec a28/10c).
  `“b” == (“abc” .1)`, `“b” ~~ “abc”` and `(“abc” .1) .< “c”` hold, and
  `(“abc” .1) + “x”` is `“bx”`, no longer `“x”`. Folding a text rebuilds it:
  `“abc” | ()` is `“abc”`, no longer `“c”`, and `“abc” & {_ “!”}` is
  `[“a!”, “b!”, “c!”]`, as the same one-character texts in an array answer. A
  type read from a text admits a character too: `(“abc” .1) ~ <“”.<>>` holds,
  and a closure that declares `<“”.<>>` takes one. `===` follows `==` for a
  character, so `(“abc” .1) === “b”` holds.
- **`~` reads a resource**, as `&` does: `“a” ~ './hc/basics.hc'` holds, where
  it was nil without a read. The read goes through the store, with its grant and
  budget, and a refused read answers the refusal rather than nil.
- **A number hands out the positions it counts.** `5 & {_}` is
  `[4, 3, 2, 1, 0]`, not `[5]`, and `0 & {_}` is `[]`, so `.#` is the number of
  elements for a number too. `&&`, `|`, `|&|`, `&|&` and `~` read the same
  elements: `4 ~ 5` holds and `5 ~ 5` does not, and `5 | “”` is `“43210”`. Write
  `[5]` to pass a number as one element. A number still joins whole: `[7] + 2`
  is `[7, 2]`, and `&|` keeps a number answer. A sign or a fraction follows
  `.#`: `(0 - 2) & {_}` and `2.5 & {_}` are `[1, 0]`. Reading a number above
  1,000,000 answers `$!.repetition-size 1000000`.
- **`&|` splices a text answer into its characters.** `[1, 2] &| {“ab”}` is
  `[“a”, “b”, “a”, “b”]`; answer `[“ab”]` to keep the text whole.
- **`hc/regular-primitives.hc`** claims each reader on each kind of value, and
  states where a number, nil, `<>` and a schema differ.
- **`hc/basics.hc`** bundles `from [xs, n]`, the elements from the key `.n` on
  (`[]` past the end; members set aside), and `either [c, yes, no]`, a two-way
  choice whose then-branch may answer nil without running the else-branch, as
  `c ? {x} : {y}` does.

## v0.72.1 2026-12-21

- **`.<^>` reads a schema through a path.** `o.x.<^>` answers the schema `o`
  declares for `x`, in `o` or its declared parents, never its lexical scope. For
  a closure, `f.^.a.<^>` reads the schema its signature declares for `a`, so a
  caller reads the contract without calling it:
  `.span (.lo <0.<>>, .hi <0.<>>)^{hi - lo}; span.^.lo.<^>` is `<(0).<>>` (spec
  a25/31). The signature is the closure's parent, so `span.lo.<^>` reads it too.
- **The key of a schema read may be found at run time.** The term before `.<^>`
  is the key, written `.x` or `x`, and a fold's running answer is the holder:
  `{.x .<^>} | o` reads as `o .x .<^>`. So a rule that walks a closure asks the
  closure about its own words: with `.mark (({a .<^>} & {_}) .1)`,
  `(f & {_}) & {[_, mark] | f}` reads `f`'s schema for each word of its body.
  Nil is no holder: `() x .<^>`, and a fold from `()`, read the scope's schema
  for `x`, as `x.<^>` does (spec a25/31a, #642).

## v0.72.0 2026-12-20

Binding shares a value, and a write never shows through another binding (spec
a25, records 24–30). Several answers change; each is a claim in the suite.

- **A write through one name never changes another.** After
  `.x_ [.v 1;]; .y x_; .x_.v 2`, `y.v` is still `1`: the writer gets a copy, put
  in the exact slot it wrote through. Until then both names hold one value, so
  `x_ === y` is `<>` before the write. The same holds for an element, `.s [x_]`,
  and for a value held twice in one aggregate:
  `.x [.v 1;]; .s_ [x, x]; .s_.0.v 5` changes the first element only.
- **An inherited write lands in the writer's own parent.** With
  `.a_ [.^ P;]; .b [.^ P;]`, `a_.set_ 9` no longer changes `b.n` or `P.n`.
- **A functional update writes only its receiver.** A method called through an
  unmarked name answers an updated copy, and a write it makes through another
  marked name lands there: `$!.copy-on-write-boundary` is gone.
- **An answer carries no authority.** `(x_).set_ 5` and a stored method,
  `.m x_.set_; m 9`, answer an updated copy and leave `x_` as it was.
  `x_.set_ 5` still writes, and so does a closure given `base_`:
  `{@key 113} base_` sets `base_.key`.
- **Every frame has members.** `.n_ 3; .n_.x 1` writes `x`, and
  `$!.not-an-aggregate` is gone. A path through `@c .owner_` follows the held
  name, with its marker: `c.set_ 9` writes `owner_`.
- **The effect arrow `->` is removed** until it is redesigned (spec a25/30).
  `x_ -> {…}` answers `$!.name-missing`, and `hc/effect-arrow.hc` is gone.
- **A declaration answers its value.** `(.a 1)` is `(.a 1; 1)` and
  `[.re 1; .im 2]` holds the element `2`. A literal meant to hold only
  properties ends each declaration with `;`: `[.re 1; .im 2;]`.
- **Only the tight signature names a closure.** Write `.f (.a, .b)^{a + b}`;
  loose, `.f (.a, .b) ^ {…}` binds `f` to the group.
- **A signature's positions are its bare names.** A name given a default is a
  member, given by name, so `(.b, .c 0)` has one position: `f [1, 7]` refuses
  the `7`, and `f (.b 1, .c 7;)` is `8`. To give a default and a position, write
  both: `(.c 0; .b, .c)`. An argument meant to give names only terminates its
  declarations, `(.middle “Q”;)`.
- **`|` folds a closure from its operand and never calls it.** `{+ 1} | 5` is
  `6`, and `_` in the body reads what it reads where the body was written.
- **A schema predicate is checked by its own words.** `.p {bump _}` builds, and
  its match is refused when `bump` writes.
- **`$$.dispatch` and `hc/art-dispatch-vact.hc` are removed,** with the
  footprint walker. `hc/composition.hc` holds the design's golden paths.

## v0.71.1 2026-12-20

Nothing user-facing changed: this release speeds up the project's own tests.

- **The testdocs run in parallel.** Each runs in a worker of its own, up to one
  per CPU, and the log still prints each one whole, in sorted order. The step
  took 3m39s in CI and now takes about 1m20s.
- **A change to `spec/` or a `CLAUDE.md` alone skips the full suite,** on
  pre-push and in CI, since nothing executes those files. Formatting is still
  checked.

## v0.71.0 2026-12-20

- **`;` answers nothing.** A statement runs for its effect, and its value is no
  longer a closure's result, an element, or an operand. `{1; 2;} ()` was `2` and
  is now nothing; `{1; 2} ()` is still `2`. `(1; 2)` is `2` rather than
  `((1); 2)`, and `[1; 2]` is `[2]`. A failed statement still answers its
  failure, and a terminated declaration still declares: `(.a 1;) .a` is `1`.
- **A group left with one term answers it.** `(1; 1 / 0;) $!{0}` catches the
  failure, as `(1 / 0;) $!{0}` does, and `{2, 3;} ()` is `2`, as `(2, 3;)` is.
- **A testdoc's `;` is found past a trailing comment,** so
  `; {@k 113} b_; # sets` is a statement and needs no expectation.

## v0.70.0 2026-12-19

- **A group of one declaration is a group.** `(.a 1)` printed as
  `(.a 1, .a 1;)`, counted one element, and answered the declaration's echo with
  the group's member copied onto it. It now answers the group: it prints
  `(.a 1;)`, `.#` is 0, and `.g (.a <0.<>>)` binds `g`. A group whose one term
  declares nothing is unchanged: `(x)` is `x`, and `(1 + 2)` is `3` (spec a27).
- **A group of names in a signature declares its names.** `[(.a 1), .b] ^ {…}`
  reads `a` with its default from the inner group. A call given `(.m 5)` gets
  `m` by name, while an array such as `[.name “x”]` is still taken whole by a
  one-name signature.

## v0.69.0 2026-12-19

- **A closure's signature is its parent.** `p ^ f` sets `f`'s declared parent to
  `p`, so `f.^` answers the signature and `.f_.^ (.a 1, .b)` signs `f_`. A call
  reads the signature as it is at that moment. A name left open takes the value
  lookup finds: the closure's own member, `.f_.a 3`, before the signature's
  `.a 1`; the argument beats both. The name is the call's own, so `@a` in the
  body reassigns it for that call only. A required name is still refused before
  the body runs.
- **`^` sets the parent of any frame.** `Base ^ [.b 3]` is `[.b 3; .^ Base;]`.
  An aggregate reached through a marked name, or written in place, is changed in
  place; one reached through a plain name is copied, and the copy answered.
- **A frame prints the parent a program gave it.** A signed closure prints as
  `((.a 1, .b) ^ { a + b })` and an aggregate as `[.b 3; .^ [.t 1;];]`, both of
  which read back. A Denum's class, which the runtime attaches, does not print.
- **Writing a closure's member is a certified write.** A footprint-dispatched
  event may write `.c_.a 9` on a signed closure, and conflicts with an event
  that calls it.

## v0.68.0 2026-12-19

- **A closure body's declarations are its own.** A plain declaration in a body
  no longer lands in an argument the caller passed by a marked name:
  `.Y_ [.a 1]; .plain {.a 9; a}; plain Y_` leaves `Y_.a` at `1`, and `.p _` no
  longer writes the argument into itself. A body writes its caller by
  reassigning, `{@key 113} base_`. `@` through an argument passed by a plain
  name now answers `$!.not-mutable @key` instead of writing it (spec a25/11).
- **A name applied to a closure reads the closure.** `f.k` is the closure's
  member `k`, and `f.^` its parent, `()` when it has none; neither runs the
  body, and the read never reaches the scope the closure was written in. A
  closure therefore receives a name only inside an aggregate: `ks & {o (_ .0)}`
  over `[[.x], [.y]]`, not `ks & {o _}` over `[.x, .y]`.
- **A closure can be written through a marked name.** `.f_.k 3` and `.f_.^ sig`
  write its member and its parent, which its body then reads before the scope it
  was written in. Through an unmarked name the write is refused.
- **Closure `===` is identity.** Two closures written alike are `=` but not
  `===`; `.g f` makes `g === f`. `C.m === C.m` holds for one method on one
  receiver.

## v0.67.3 2026-12-19

- **A signature held under a name is a signature.** `.counted [.a <0.<>>]`
  followed by `counted ^ {a - a}` gave a closure with no signature, so its names
  were unbound and its schemas unchecked, with no error. `^` now reads the
  signature through the name, so `(counted ^ {0}) “x”` answers
  `$!invalid-argument-list ($!.type-error .a <(0).<>> “x”;)` (spec a25/04).

## v0.67.2 2026-12-19

- **A `^` signature checks the schemas it declares.** A name written with a
  schema, as in `(.lo <0.<>>, .hi <0.<>>) ^ {hi - lo}`, accepted any value, and
  a mismatch surfaced only when the body failed, or never. The call now refuses
  before the body runs, listing each mismatch in `$!invalid-argument-list`:
  `span [2, “x”]` answers
  `$!invalid-argument-list ($!.type-error .hi <(0).<>> “x”;)`. The check applies
  to values given by position and by name, and to an empty body `{}`. Inside the
  call, `name.<^>` answers the signature's schema whether the value came by
  position or by name.
- **A lone declaration written tight is a one-name signature.**
  `.f (.n 1)^{n + n}` bound `f` to the group `(.n 1)` and declared no signature,
  because `^` took the declaration's answer for a declaration of the closure's
  name. It now answers the closure, with `n` defaulting to 1, as the loose
  `.f (.n 1) ^ {n + n}` already did.

## v0.67.1 2026-12-17

- **`.###` keeps the children of an array whose Count is zero.** An array that
  declared or inherited an application method, and had a Count of zero, answered
  the empty `Denum []` and dropped its children, while its `.##` still counted
  them. It now answers each child's Size, as every other array does:
  `[.^ A; .# 0; 3, 1].###` is `Denum [3, 1]` for a class `A` with an `apply`.
  The scalar zero and the empty array still answer `Denum []` (#625).

## v0.67.0 2026-12-17

This release changes how a Denum is written and what its Count means. Programs
that construct Denums with the positional forms need the migration below (#623,
spec a21/23).

- **A Denum is a child of its class.** `Denum [3, 1]` is the Denum whose
  children are the loads 3 and 1, and `Denum [.~ 1; 3, 1]` states rank 1. The
  class supplies rank zero and the methods. Migrate `Denum [C, loads]` to
  `Denum loads` and `Denum [C, r, loads]` to `Denum [.~ r; loads…]`, or to
  `Denum (loads | [.~ r])` for a computed list.
- **A Denum stores no Count.** Its Count is its number of children, so
  `[3, 1].###` has Count 2 and `5.###` is `Denum [5]` of Count 1. A Count
  declared on the source is not carried.
- **Cyclic addresses.** A ranked Denum's child at position i adds to address i
  mod 2^r, so any number of children is valid and its phase is its Count mod
  2^r, where its next Apply lands. Rank zero declares no cycle: Apply appends a
  load, and `/` answers one load per channel.
- **Ranked results carry no phase.** Ranked `+`, `*` and `opposite` answer one
  load per address, so their phase is zero whatever the operands'; the 002.11
  phase laws are retired. Read an occurrence count as the load total.
- **Any type-correct Denum is accepted.** Every child must be a Count; any Count
  rank is accepted, with no cap, and a child of the class keeps whatever members
  it adds or overrides. `“” (Denum [.~ 1; 3, 1])` is `“Denum [.~ 1; 3, 1]”`, the
  constructor form.
- **Routers.** A router observes as the Denum of its routed children's Sizes, in
  routing order, ranked when it has 2, 4, 8… channels and rank zero otherwise,
  so `.###` commutes with routing.

## v0.66.1 2026-12-15

- **Shannon's Hotel executable white paper.** The bundled
  `hc/hotel-xorridor-arithmetic.hc` constructs Natural and Diaphoric arithmetic
  from Xorridors, recovers integers as a quotient of Diaphoric Pairs, and
  exhibits the inverted pyramid, Fano plane and diagonal cube. It includes
  executable checks of the four Cartesian encounter blocks, 961 mixed-Floor
  operand pairs and 225 rank-one Denum comparisons (#620, #621). No interpreter
  semantics changed.

## v0.66.0 2026-12-13

This release changes what Size and Denum arithmetic mean; programs that used
`.##` as an integer cast, or Denum `+` and `*` for signed arithmetic, need the
migrations below (Shtuka 002.11, #619).

- **Fixed-rank Denums.** `Denum [C, r, loads]` builds a Denum of rank 1–5 with
  exactly 2^r loads and phase below that width; the empty phase-zero seed
  normalizes to the zero vector. Ranked `+` merges loads and adds phases, `*`
  uses the BSP-routed product and multiplies phases, and Apply deposits at the
  phase and advances it modulo the width. `.####` reads a ranked Denum's signed
  antipodal vector. Mixed ranks refuse, and subtraction, conjugation and
  division refuse on ranked Denums. `Denum [C, loads]` is rank 0, and raw Denums
  now print their `.rank`.

- **Count zero has Size 1.** Every present Frame has Size at least 1: `0.##`,
  `[].##` and an empty Denum's `.##` are 1, and `[0, 0].##` is 2. `.#` keeps the
  truncated magnitude, so `0.#` is 0 and `(1 / 3).#` is 0. Use `.#`, not `.##`,
  to turn an integer into a Count; a countdown such as `(n - 1).##` no longer
  reaches zero. Dealing zeros with `./` adds 1 per child to a channel.

- **Denum `+` and `*` are natural arithmetic.** On rank-zero Denums `+`
  concatenates loads and `*` forms their left-major tensor; Denums whose Count
  differs from their load count refuse. Rank-zero `-` between Denums and
  `.conjugate` refuse with `$!!.occurrence-denum-domain`.

- **The `kd_*` helpers are retired; signed arithmetic is ranked.** `kd_add`,
  `kd_star`, `kd_subtract`, `kd_orientation` and their padding helpers are gone,
  so no second signed arithmetic accepts any rank. A signed number is a rank-one
  Denum `[p, n]` and a plane is a rank-two Denum `[x+, y+, x−, y−]`, combined
  with ranked `+` and `*`. The new `opposite` exchanges a ranked Denum's
  antipodal halves, so `a + (opposite b)` subtracts. The bundled ratio,
  rotation, refinement, constructive, Hotel, CD elevator and curriculum modules
  now use ranked Denums.

- **Native `*` constructs joint encounters.** `x * y` on two ordinary arrays
  answers one record per pair of immediate children, retaining both participants
  and their paths; Count terminals keep compact ordinal ranges. A record is an
  observation, not an operand: Star refuses an operand that declares Size or
  carries encounter provenance with `$!.joint-product-domain`, so repeated Star
  over its own output, and forged records, refuse. Weighted Foliation is
  retired: `[1, 2] * 2` and `0b101 * 0b11` now refuse with
  `$!.occurrence-product-domain`.

- **`hc/hotel-opposed-histories.hc` counts opposed Hotel histories** and checks
  that fixed-rank `+` and `*` agree with the counted occurrences (Explore
  024.38).

## v0.65.6 2026-12-11

- **`hc/hotel-pull.hc` tests Shannon's Hotel Pull as a reversible HC
  construction on ordered comparison labels.** It records newest occupied
  Refinements and remainders, replays each pair, and reads Merge, Cliff and CD
  from the same trace. Exhaustive Floor 1–4 comparison tests, the shipped Denum
  product check, and the Floor-5 forgotten-provenance witness establish the
  scope (Explore 024.31, #618). This bundled example adds no runtime primitive.

- **`hc/bsp-select.hc` shows what selects the Cayley–Dickson sign law.** On
  every Floor the Denum reaches, the sign law of the shipped Denum `*` is the
  only one, up to a change of reference, with four properties: every nonzero
  Room squares to -1, no dependent triple carries Contrast, every newly
  independent triple does, and each Floor keeps the law of the Floor below. One
  pass of forced deduction rebuilds all 214 free cells of the sedenion law, and
  for each property a flipped law that keeps the other three shows it is needed
  (Explore 024.34, #618).

## v0.65.5 2026-12-05

- **Recount is available as an optional release archive.** Download
  `recount-0.65.5.tar.gz` with its SHA-256 checksum. The archive contains
  executable curriculum witnesses and a manifest pinning the HC version and
  source commit. No repository checkout is needed.
- Recount witnesses now use retained polynomials, dimensional quantities, and
  precision-directed observations, with stronger constructions across
  arithmetic, algebra, geometry, calculus, and probability (#616).

## v0.65.4 2026-12-04

- **`hc/quantity.hc` retains dimensions and exact unit scales.** Convert
  compatible quantities, compose compound units through multiplication and
  division, and refuse incompatible dimensions or zero divisors. Convert a
  dimensionless quotient to `One` for its canonical numerical magnitude.
- **`hc/refinable.hc` composes constructive observations.** Retain expressions
  over exact ratios, counted roots, pi and e; propagate a requested rational
  enclosure width through addition, subtraction, multiplication and division.
  Division requires a sign-separated denominator. Deep expressions may repeat
  leaf observations exponentially; the underlying mathematical premises and
  resource limits still apply (#615).

## v0.65.3 2026-12-04

- **Retained polynomial states in `hc/polynomial.hc`.** Construct exact Ratio
  coefficient arrays, products, compositions, derivatives, antiderivatives and
  linear-factor quotients with coefficient reconstruction.
- **Precision-directed planar observations.** `rotation.AngleTo` and
  `OrientedAngleTo` derive their doubling budget from the requested tolerance,
  refusing requests outside the stated resource envelope. Recount geometry also
  uses counted pi enclosures for circumference and sectors.
- Recount testdocs correct signed means, nonintegral scaling, triangle closure
  and congruence, reflex gaps and quadratic-root reporting, and verify
  polynomial antiderivatives by coefficient identity (#614).

## v0.65.2 2026-12-03

- **`hc/cd-elevator.hc` runs the Cayley–Dickson Space Elevator on the Denum
  product.** It reads the basis sign law off the shipped Denum `*`, checks its
  curvature successor, first positive square and a two-term zero divisor, then
  disguises the completed curvature relation by a permutation and reconstructs,
  from it alone, the zero, core, tail atoms, floors, addition and shell moduli
  by one repeated rung, checking each through the permutation.

## v0.65.1 2026-12-02

- **Seven mathematical modules are bundled with HC.** Import `./hc/ratio.hc` for
  exact signed ratios, `./hc/rotation.hc` for planar KD composition and
  certified angle observations, `./hc/refinement.hc` for rational enclosures,
  `./hc/analysis.hc` for finite numerical analysis, `./hc/linear.hc` for
  rational vectors and matrices, `./hc/statistics.hc` for finite probability and
  statistics, and `./hc/constructive.hc` for counted e and pi enclosures. The
  modules compose existing Denum operations; no interpreter operator changes are
  required. The constructive observations retain stated domains, analytic
  premises, and precision or resource limits (#610).

- **A testdoc run checks that every claim ran.** `hc --testdoc` fails, naming
  the counts, when fewer claims run than are written outside backtick prose,
  such as a statement ending in `;` followed by an expectation.

## v0.65.0 2026-12-02

- **MAML is a bundled HC module.** Import `MAML <- './hc/maml.hc'` and use
  `MAML.render` to render an element tree or `MAML.doc [title, body-children]`
  to build an HTML5 page. An array's `.tag` names the element, its visible
  metadata supplies attributes, and its ordered elements supply children. Inline
  SVG uses the same representation. Apply a writable resource to the rendered
  text to publish it (#607).
- **Markup escaping runs in HC.** `MAML.escape` maps Unicode character symbols
  and folds their escaped text. The renderer escapes both text and attribute
  values and refuses malformed names, raw-text elements and children of HTML
  void elements. It is a serializer for trusted markup structure, not a
  sanitizer (#607).
- **The former TypeScript MAML subpath is removed.** The bundled module replaces
  `@swanfactory/hclang/maml`; there is no compatibility alias for its old `maml`
  or `tag` exports (#607).

## v0.64.2 2026-12-02

- **Strings enumerate characters, just as text resources do.** Ordinary
  iteration now visits inert character symbols, one per Unicode code point:
  `“abc” & {_}` answers `[“a”, “b”, “c”]`, and `“abc” | “”` rejoins them. Empty
  strings contribute no elements. This changes maps, folds, Cart and Zip that
  previously treated a string as a single element; to preserve the whole string
  as one element, wrap it in an array. Characters never resolve names or execute
  operators merely because they are iterated (#608).
- **Text write counts agree with character iteration.** Writing `“é😀”` to a
  file now answers `2`, not the UTF-16 length `3`, matching its Size and
  readback. Binary write counts remain byte counts (#608).
- **Testdoc expectations are opaque text.** Embedded `#` characters, such as
  those in HTML numeric entities or quoted character results, no longer
  terminate a pending expectation and accidentally execute its suffix as HC
  source (#608).

## v0.64.1 2026-12-02

- **Runaway recursion is an HC error.** A recursion that exhausts the host's
  stack answers the system error `$!.recursion-limit`, which a `$!` handler can
  catch. It used to escape as a host exception, "Maximum call stack size
  exceeded", which lost the whole submission's results. Comparing two values, or
  evaluating an array, group, or schema, nested deeper than that stack answers
  the same error. Displaying such a value renders the error in place of the
  value instead of crashing. The bound is the host stack, not a fixed depth.

## v0.64.0 2026-12-02

Full Native (spec a23, #604): structural operators on Frames, signed arithmetic
on Denums.

- On Frames, `*` is weighted Foliation, `&|&` is Cart and `|&|` is Zip. Leaf map
  `&&&` and leaf reduce `|||` visit the weighted terminals that `.##` counts.
- Two Denums add, subtract and multiply as signed loads, at most 32 slots wide
  (`$!!.denum-width`). `D.conjugate ()` conjugates one.
- A Denum plus another value deposits each element's Size into a fresh Denum; a
  Denum times another value multiplies its loads by Foliation.
- `value.^` reads a value's declared parent, or nil.
- The weighted walk refuses a branch wider than 65,536 with `$!.branch-width`.

## v0.63.1 2026-11-29

- **Markdown runs only its `hc` fences.** When the CLI runs a `.md` file, only
  fences tagged `hc` are code. Prose, other fences, indented blocks and
  backticks inside prose stay prose, where a fence's language used to be
  evaluated as a name and a long backtick run in prose could fail the file. In
  `--testdoc` mode an error answered outside a claim fails a Markdown file
  (#600).
- **The language guides are checked.** `deno task test:doc` runs every Markdown
  file directly in `doc/`, and fails one that has no claim in an `hc` fence or a
  claim outside one. `doc/LANGUAGE.md` was rewritten against the current
  language and `doc/GRAMMAR.md`'s examples became claims. The iteration tutorial
  moved to `doc/apply-tutorial.md`, and unchecked design notes moved to
  `doc/extra/` (#600).
- **The checked docs are published.** Each release renders them as HTML beside
  the playground, at <https://theswanfactory.github.io/hclang/docs/> (#600).
- **A blob literal that cannot be built is a lexical error.** `0sAB` and `0t1`
  (base-64 and base-32, which were never implemented) and a base sigil with no
  digit, such as `0x`, used to crash the interpreter with an uncaught
  `SyntaxError`. They now fail as lexical errors, `blob base not implemented`
  and `blob literal needs a digit` (#603).

## v0.63.0 2026-11-29

- **A name can be bound to nil.** `.x ()` and `@x ()` bind `x` to nil, where
  they used to leave the declaration unfinished. A test result can be named,
  `.ok (a = b); ok ? {…}`, and a closure that names its argument, `{.a _; a}`,
  answers nil for a nil or false argument instead of reading an outer `a`. A
  field bound to nil prints as `.x ();`, adds no element, and streams as
  `[.x, ()]`. A schema judges nil like any value: `.x <()> ()` binds and
  `.x <1> ()` is a type error.
- **An element key has a position.** `.0 + n` is the key of position `n`, so a
  computed position reads an element, `xs (.0 + n)`, and a tuple map can change
  one. `.2 - .0` is `2`, so `xs && {(_ .0) - .0}` answers the positions as
  numbers, and keys order with `.<`, `.<=`, `.>` and `.>=`. A key is still not
  its number: `.1 = 1` is nil. These were errors before. A key moves only by a
  Count, so `.1 + .2` and `.0 + (0 - 1)` are `$!.key-offset`.
- **A signature's names can be filled by position.** A closure takes one
  argument, and its `^` signature says how that argument supplies the names.
  With one name the argument is bound whole: `.double .n^{n + n}` answers `10`
  for `double 5`. With several names the elements of a group or an array fill,
  in written order, the names not given by name: `.spread (.s, .ways) ^ {…}`
  takes `spread [10, 3]` and `spread (.ways 3, 10)`. A default takes a position
  like any other name. These calls were refused before. A signature that
  declares a name twice, `(.a, .a)^{…}`, is `$!.duplicate-argument-name .a`.
- **A signature no longer copies the argument.** The names it supplies are
  declared in the call's own frame, so `_` in the body is exactly what the
  caller passed: it no longer shows the defaults, and a write through `_`
  reaches a mutable argument.
- **`^` records every signature it is given.** It kept only a parenthesised
  group of two or more names. An array, `[.a, .b] ^ {…}`, and a single name were
  silently dropped, so nothing was required of the caller.
- **A signature reads an argument held under a name.**
  `.args [.s 10; .ways 3];
  spread args` reported both names missing, because
  the signature did not look through the handle a name answers.
- **A declaration through a path writes a member.** `.shelf_.1 5` replaces
  element 1 of what `shelf_` holds, `.shelf_.label “b”` replaces a property, and
  `shelf_` stays bound as it was. A member that is not there yet is declared,
  and the position one past the last element appends. The first name of the path
  carries the trailing underscore: `.fixed.1 5` is `$!.not-mutable .fixed`.
  Inside a functional update it lands on the copy. Spacing does not matter, so
  `.shelf_ .1 5` is the same write. A path may go through a computed name,
  `.shelf_ (.0 + i) 5`, because parentheses only group.
- **Breaking: the first name of a path sets its authority.** Each name used to
  be graded by its own underscore, so the last one decided. Now
  `h_.inner.set_ 9` and `.h_.inner.n 9` write in place through an unmarked
  `inner`, and `h.inner_.set_ 9` is a functional update, with `.h.inner_.n 9`
  refused as `$!.not-mutable .h`. A handle stored as an element keeps the
  authority it was stored with.
- **A size member may hold a value.** `[.# 2; 10, 20, 30].#` answers `2`, and
  `.##` likewise. Only a method under that name was honoured before; a value was
  ignored. A method can advance a held Count in place: `. .# ((_^ .#) + 1)`.
- **A path may end in the parent.** `.d_.^ Base` declares `Base` as the parent
  of what `d_` holds. A constructor can now collect elements as plain data and
  name its class afterwards, so the class's Apply does not take them.
- **Breaking: a Denum is an array of its loads.** A Denum is now
  `[.^ denum-class; .# C; w0, w1, …]`: its loads are its elements, its Count is
  the member `#`, and the class in `hc/denum.hc` is its declared parent. It no
  longer has `count` and `loads` fields, so `d.count` is `d.#` and `d.loads` is
  `d & {_}`. Its printed form through `“”`, and every operator and observer,
  answer as before. Applying to a mutable Denum still advances it in place.
- **`- d` through a name negates a Denum.** A named Denum answered `.- d`
  unevaluated, because the unary operator did not look through the name.
- **In a method, `.` begins a path through the receiver.** `. .x 5` binds the
  receiver's member, `. .0 5` its element, and a position one past the end
  appends, in place or on the copy a functional update answers. A method that is
  not mutating answers `$!.method-not-mutating .`. Outside a method `.` still
  names nothing (#601).
- **An alias can hold a name.** `@plus .+` makes `plus` hold the name `+`, so
  `2 plus 3` answers `5`, and `.o [.x 5]; @k .x; o k` answers `5`. Applied to a
  name, an alias may define itself, since nothing else can hold a name. Applied
  to a value it still sets the name defined earlier and never defines one:
  `@x 5`, and `@nowhere 5` is `$!.name-missing`.
- **A signature binds to the closure.** `.double .n^{n + n}` groups as
  `.double (.n ^ {n + n})`: `^` answers the closure with that argument name, and
  `double` is bound to it. `.small .x^{x}^^<1, 2, 3>` adds a return contract the
  same way. The spaced form `.f (.a, .b) ^ {…}` works as before.
- **Breaking: a name applied to a name is a path, not a binding.** `.k .x` used
  to bind `k` to the name `.x` (#566). It is now member `x` of `k`, and
  parentheses only group, so `.k (.x)` is too. Write `@k .x`, `@plus .+`. A
  computed name is a name as well: `.at (.0 + i)` is a path, and `@at (.0 + i)`
  holds it.
- **Breaking: a single-name signature is written tight.** `.f (.x) ^ {…}` is
  `.f .x ^ {…}`, and `.f .x` is a path. Write `.f .x^{…}`.
- **Migration:** `.x ()` no longer leaves `x` unbound, so an inner `.x ()` now
  hides an outer `x`, and `.x 1; .x ()` leaves `x` nil. Nothing removes a name.
- **Migration:** a call that names every argument and also passes an element,
  `f (.a 1, .b 2, 7)`, is now `$!invalid-argument-list` with
  `$!unexpected-argument 7;`. A closure written with one name or
  `[.a, .b] ^ {…}` now requires its names, where it used to accept any argument.
- **The conditional docs are corrected.** `doc/LANGUAGE.md` showed `1 : {2 + 2}`
  answering nil; it answers `1`, because `:` is "or else". The tutorial gains a
  Conditionals section, and `doc/GRAMMAR.md` says why a branch may be a plain
  value: `?` and `:` apply their right operand to nil.
- **`doc/GRAMMAR.md` no longer documents the dot parameter.** Iteration stopped
  supplying `.` in v0.15.0, so no program can read it; a key arrives as `_ .0`
  of a `&&` or `||` tuple. Its map and reduce examples, which predated that
  swap, are corrected.
- **`hc/denum.hc` is rewritten for readability.** Its helper `redistribution` is
  now `spread`, and its helpers declare their arguments with signatures.
- **Breaking: the Denum class loses five members nothing used.** `scale_`,
  `deposit_`, `size-ratio` and `residual-ratio` are gone, and so is the one-item
  constructor `Denum [loads]`; write `Denum [1, loads]`. `Denum [C, loads]`,
  Apply, `/`, the observers and the native operators are unchanged.

## v0.62.7 2026-11-28

- **A REST write fold sends bytestrings and blobs as bytes (#589).** In
  `Writer | resource`, a `\nn\` bytestring contributes its bytes, a `0x…` or
  `0b…` blob its bits as bytes, padded with zero bits at the end to a whole byte
  (`0xabc` sends `ab c0`), and text is encoded as UTF-8 and joined with them in
  source order. A binary body answers its byte count. A blob writer is written
  as the one blob it is, so `0x00ff | resource` sends `00 ff`.

## v0.62.6 2026-11-28

- **Folding into a REST resource sends one POST (#589).**
  `“a note” | 'https://…/notes'` accumulates the whole source and sends it once
  as a text body, and `[.a “1”] || 'https://…/notes'` sends named properties as
  a form; an indexed member, an error or an aggregate value is refused and
  nothing is sent. The grant must allow `POST`, and it sets the content type
  (`textType`, `formType`). A 2xx answers the characters sent, a 404
  `$!.resource-absent`, any other status `$!.resource-status <code>`, decided
  from the status without waiting for the body. No redirect is followed and
  nothing is retried. Maps and plain application never write.
- **Migration:** a `|` or `||` into a REST resource used to apply it to each
  element, answering `$!.resource-request-shape`; it now writes.

## v0.62.5 2026-11-28

- **REST credentials support AWS Signature Version 4 (#588).** A `sigv4`
  credential takes `ACCESS_KEY_ID:SECRET_ACCESS_KEY[:SESSION_TOKEN]` and
  declares a `region` and `service`. The worker signs each request it sends,
  every redirect hop included, over the final method, path, query, headers and
  body hash. Keys never reach HC or evidence.

## v0.62.4 2026-11-28

- **REST credentials support OAuth (#588).** An `oauth` credential takes a
  refresh token, and the worker exchanges it at `tokenUrl` for access tokens it
  renews before they expire, sending `Authorization: Bearer`. Tokens never reach
  HC or evidence. A refused refresh answers `$!.resource-credential-refused`
  without sending the request. `hc --rest <file> --oauth-login <id>` acquires
  the refresh token once, before any run, with the device grant (RFC 8628). With
  `"keychain": true` the refresh token lives in the macOS or Linux keychain,
  which the worker updates when the provider rotates it, so rotation survives
  restarts.

## v0.62.3 2026-11-28

- **REST credentials support Basic, a named header, a query parameter and
  cookies (#588).** A root's `credential.scheme` can now be `basic` (a
  `user:password` value), `header` or `query` (with a `name`), or `cookie`,
  besides `bearer` and `x-api-key`. The worker holds each one; HC never sees it,
  and evidence records URLs before it is added. A `query` credential's name is
  reserved: a request that sends it answers `$!.resource-query-forbidden`, and a
  redirect that echoes it has it stripped. A `cookie` credential seeds a
  worker-held jar that keeps `set-cookie` responses for the run, scoped by
  Domain, Path, expiry and Secure as RFC 6265 scopes them.

## v0.62.2 2026-11-28

- **A REST read follows redirects inside its grant (#588).** A `301`, `302`,
  `303`, `307` or `308` response to `'https://…' | “”` is followed with a `GET`,
  up to five hops. Each hop is checked against the grant and its ancestors
  before it is sent, spends a request, and shares the first request's timeout. A
  hop that leaves the grant answers `$!.resource-escaped-root` and sends nothing
  to its target; a redirect with no usable `location`, or a sixth, answers
  `$!.resource-status <code>`. Each hop is recorded in evidence. Applying a
  request record still never follows a redirect.
- **Migration:** a read that met a redirect used to answer
  `$!.resource-status <code>` and now follows it.

## v0.62.1 2026-11-28

- **A REST read answers text as characters and anything else as a bytestring
  (#588).** A body whose `content-type` is `text/*` or a JSON type, or declares
  any charset the Encoding Standard can decode (`utf-8`, `iso-8859-1`,
  `shift_jis`, …), is translated from that charset to characters; bytes it
  cannot decode, or non-ASCII bytes under `us-ascii`, answer
  `$!.resource-text-invalid` instead of replacement characters. Any other body,
  including one with no `content-type` or an unknown charset, is read as one
  `\nn\` bytestring. A gzip or other `content-encoding` is decoded first. An
  empty body is an empty read.
- **Migration:** a read of a body with no `content-type`, or with an unknown
  charset, used to answer characters and now answers a bytestring; a declared
  non-UTF-8 charset is now decoded rather than read as UTF-8. Simulator fixtures
  can give a binary body as `bytes`, a list of byte values.

## v0.62.0 2026-11-28

- **A REST read sends the URL its literal names (#588).**
  `'https://…/base/issues/277?state=open' | “”` is a `GET` of that path and
  query, sent as written, where only a grant's exact base used to read. The read
  goes through the installed grant with the longest base containing the URL, so
  that grant's budgets apply. A fragment is stripped, and host case or an
  explicit `:443` names the same origin. A dot segment, an encoded `.`, `/` or
  `\`, a malformed escape or userinfo in the literal is refused before anything
  is sent. Applying a request record still needs the exact base literal.
- **Migration:** reading a grant's base literal now sends the base with its
  trailing slash (`GET /base/`), not without it. A read of a sub-path, or of a
  host-case or `:443` spelling, used to answer `$!.resource-unbound` and now
  reads; a read of a spelling with a dot segment now answers
  `$!.resource-parent-escape`.

## v0.61.3 2026-11-28

- **Constructing a bit-layout choice names the right missing field.** When every
  layout lacks a field, the error now names the field missing from the first
  layout whose literal fields, such as an opcode, the object matches. An `addi`
  encoding without `.rd` reduced into `RISC-V` answered
  `$!.property-missing .funct7`, a field of the `Register` format; it now
  answers `$!.property-missing .rd` (#585).

## v0.61.2 2026-11-28

- **A schema of bit layouts parses and constructs as their choice (#312).**
  Applied on its own, `<X, Y>` tries each layout against the whole blob and
  answers the first match's captures, where it used to answer the blob
  unchanged. Reducing an object into it answers the capture list of the first
  layout that has every field, where it used to fall back to ordinary reduction.
  Membership, binding validation and `.#` are unchanged, and schemas of blobs
  stay enumerations. The tutorial's RISC-V example now constructs an `addi`
  instruction, parses it into named fields and generates its bits.
- **Migration:** code that applied a schema of layouts to check a blob and use
  it, such as `C 0xa3`, now gets the parsed captures; test membership with
  `0xa3 ~ C` instead.

## v0.61.1 2026-11-27

- **BitScheme parses command streams (#311).** Inside a bit layout, a capture of
  blobs is a literal field: `<[.op <0xa>; .w <4@Bit>;]> 0xa3` answers
  `[.op 0xa; .w 0b0011;]`, comparing bits, so `0b1010` also matches. A schema of
  layouts is an ordered choice, and `<[command]>` repeats a layout to the end of
  the input, answering each element's captures; `<[<8@Bit>]> 0x1234` is
  `[0b00010010, 0b00110100]`. Deferred captures see every earlier capture of the
  same parse, so a data command can size its payload from width and height
  commands before it; a payload that comes first answers
  `$!.capture-missing .fb-data width`. No binding outside the parse is written.
  Reducing an object into a choice or repetition answers
  `$!.unsupported-bit-construct`. These forms used to answer
  `$!.unsupported-schema-match` or `$!.type-error`. The tutorial's framebuffer
  example now parses and symbolicates.
- **`&&` and `||` stream property values through a name or an argument (#311).**
  `.n [.a 4; .b 2;]; n && {_}` was `[[.a, ()], [.b, ()]]` and is now
  `[[.a, 4], [.b, 2]]`; a closure's argument streams the same way.

## v0.61.0 2026-11-27

- **BitScheme constructs blobs and resolves deferred captures.** `<8@Bit> 5` now
  answers `0b00000101` instead of `$!.bit-input-invalid 5`; computed nonnegative
  integers work too, including `<8@Bit> (5 - 3)`. `<[@Bit]>` uses the minimum
  width (one bit for zero). Overflow and zero-width captures report
  `$!.bit-width`. Binding and membership still require blobs. A deterministic
  bit layout reduces an object to its validated capture list in layout order,
  ignoring extra fields. Deferred captures use earlier capture values as widths.
  `@Byte` defaults to eight bits and honors an explicit exact `Byte` schema.
  Width evaluation and deferred calls refuse writes to shared state. Parsing
  consumes the entire input; declare a terminal remainder to keep trailing data
  (#310).
- **Blobs stream Count bits to every element consumer.** `0b101 | []` was
  `[0b101]` and is now `[1, 0, 1]`; leading zeros are preserved. Map `&`, Zip
  `|&|`, and Cartesian product `*` operate on bits; `0b101 |&| [7, 8, 9]` is
  `[[1, 7], [0, 8], [1, 9]]`. `[] + 0b101` collects `[1, 0, 1]`, `“a” + 0b101`
  is `“a101”`, and `1 + 0b101` and `0b101 | 0` answer `0`. Applying an integer
  bit appends it (`0b101 1` is `0b1011`), so blob `+` still concatenates.
  `.###.loads` now observes `[1, 0, 1]` instead of `[3]`, and `0b101.####` is
  `[0, 0]` instead of `[3]` (#310).

## v0.60.0 2026-11-26

- **REST grants support credentials, writes and attenuation (#570).** A harness
  can install only selected children while keeping ancestors private. Live Deno
  workers hold bearer tokens or API keys and enforce shared budgets; HC cannot
  choose or read credentials. `--grants` explains setup and `hc:rest-auth` runs
  the shipped scoped config. Writes record intent and completion and report
  uncertain outcomes without automatic retries. Existing public-read config
  files still load; direct live launches now require `--unstable-worker-options`
  and `--no-prompt`, including public grants. Shipped tasks supply both flags.
  Existing private key names such as `FATHOM_API_KEY` are supported, and
  `test:rest-fathom` checks a caller-selected recording without printing
  content.

## v0.59.0 2026-11-26

- **`%%` works on every exact rung (#536).** Decimals and rationals now take a
  remainder: `3.14 %% 1` is `0.14`, `(7 / 2) %% 1` is `1/2`, and
  `3.5 %% (1 / 3)` is `1/6`. Mixed operands promote like `+`, and the remainder
  takes the divisor's sign on every rung (`(0 - 3.14) %% 1` is `0.86`), so
  `x - (x %% 1)` is the floor of `x`. An inexact number is still refused:
  `(1 / 3.0) %% 1` answers `$!.numeric-domain %% FrameNumber FrameCount`.
  `3.0 %% 2` now answers `1.0` where it answered
  `$!.numeric-domain %% FrameDecimal FrameCount`.
- **A closure in a schema is a predicate (#536).** The schema calls the closure
  with the value and admits it unless the answer is nil or an error:
  `5 ~ <{_.< 10}>` is `<>`, `.small <{_.< 10}> 5` binds 5 and a later
  `@small 50` is refused with `$!.type-error`. Predicates join unions
  (`<0, {_.> 100}>` admits 0 and 101), a predicate's error is the refusal reason
  (`<{$!!.too-big}> 5` answers `$!!.too-big`), and binding never converts the
  value. A schema whose predicate may write is refused when built with
  `$!.schema-predicate-effect`. A write that analysis cannot see, such as a
  predicate calling the matched value, is refused before it lands and fails the
  match with the same error, so matching never writes shared state. Comparisons
  inside a schema take the dot (`{_.> 100}`), since a bare `>` closes the
  schema. `.s {_.< 10}; .z <s> 5` now binds 5 where it answered `$!.type-error`.
- **HLIR primitive types are an HC module (#536).** `HLIR <- './hc/hlir.hc'`
  provides `i8` `i16` `i32` `i64` `u8` `u16` `u32` `u64` `index` `f64`, the
  width generators `int w` and `uint w`, the conversions `floor`, `trunc` and
  `round` (half away from zero), and `record [.re f64; .im f64]` and
  `tensor [[2, 3], f64]`. The widths, records and tensors are predicate schemas:
  `.top <i32> 2147483647` binds, `2147483648 ~ <i32>` is nil, and text or `3.14`
  is refused. Truncation is explicit: `<i32>` refuses 3.14 while
  `.whole <i32> (trunc 3.14)` binds 3. The conversions take exact values only:
  `floor (1 / 3.0)` answers `$!.numeric-domain %% FrameNumber FrameCount`. `f32`
  and encode/decode against bit layouts are not included. The testdoc's HLIR
  claims now pass.

## v0.58.0 2026-11-26

- **The KD sign and multiply kernel is written in HC (#576).**
  `KD <- './hc/kd.hc'` imports `half`, `xor`, `width`, `bit`, `low`,
  `cd_sign [u, v]` and `kd_multiply [left, right]`, using only Counts, recursion
  and `%%`. `kd_multiply` answers the same loads as `&|&`, including lazy
  completion, halfwise embedding and one-load unsigned scalars, and above
  262,144 nonzero pairs it answers `$!.denum-product-budget &|&` as `&|&` does.
  The module is the executable specification of `&|&`; a differential test
  checks it against the native kernel, which is unchanged.

## v0.57.2 2026-11-26

- **`^` and `^^` no longer change other names holding the closure (#485).** Both
  refine a copy of the closure and bind it only to the name being declared.
  After `.f (.x) ^ {x}; .g f; .h f ^^ <1, 2, 3>`, `f (.x 9)` and `g (.x 9)`
  answer `9` and only `h (.x 9)` answers `$!.type-error <1, 2, 3> 9`; before,
  all three were refused. Likewise `.h (.x, .y) ^ f` no longer makes `f` and its
  aliases demand `.y`. `.f f ^^ <…>` now binds the contract to `f` (it used to
  bind nothing), and a name that held `f` before keeps the old behavior. A
  closure under a `_` key is unaffected: `.set_ {…}` still declares a method
  that may write its receiver.

## v0.57.1 2026-11-26

- **The AsciiDoc docs are now Markdown (#319).** The BitScheme tutorial,
  Goldiware, honc, nasm and the two Zoasophy notes moved from `.adoc` to `.md`
  with GFM headings, links, footnotes and code blocks, and the prose in
  `hc/BitScheme.hc` is GFM too. The playground's "Homoiconic C Tutorial" link
  now points at `doc/BitScheme.md`; the old `.adoc` link no longer resolves.

## v0.57.0 2026-11-25

- **A REST resource reads public resources (#277).** The CLI's new
  `--rest <file>` flag installs REST grants, each with a base URI, budgets and
  an evidence file. A program reaches a grant by writing its base as a resource
  literal, `.api 'https://api.github.com/repos/TheSwanFactory/hclang/'`, and
  applying it to a request record sends one `GET`:
  `api [.path “issues/277”, .query [.state “open”]]` answers
  `[.status 200; .headers […]; .body “…”]`. Only `.path`, `.query` and
  `.headers` are accepted. A literal that names no grant answers
  `$!.resource-unbound`, and a path that leaves the base, a forbidden header
  (`authorization`, `cookie`, `host`, …) and an exhausted budget are refused by
  name. Redirects are never followed. Every application, sent or refused, writes
  one JSON line of evidence outside the program's root. `deno task hc:rest` runs
  the CLI against the public GitHub API with network access to `api.github.com`
  only, and `--rest` refuses to start when net permission is broader than its
  grants. `hc/rest.hc` documents the protocol and runs unchanged against
  simulated and live grants. The browser playground has no live REST.

## v0.56.0 2026-11-25

- **A numeric type admits values from lower rungs (#410).** On the ladder count,
  int, decimal, rational, number, a runtime type from `.<>` now admits a value
  from its own rung or any lower one, through `~` and through a schema:
  `5 ~ (0 - 1).<>` is `<>`, and `.d <1.5.<>> 2` binds `2` where it answered
  `$!.type-error`. The value is bound unchanged, so `.d <1.5.<>> 3` then `1 / d`
  answers the exact `1/3`. Narrowing is still refused whatever the value: the
  count type rejects `5 - 3`, and the int type rejects `4.0`. `==` stays an
  exact type test, and other types, including sequences and typed numbers, still
  match only their own class.
- **Migration: a numeric schema no longer rejects lower rungs (#410).** A schema
  that used an int, decimal, rational or number type to refuse a count, for
  example to require a value computed by subtraction, now binds it. No bundled
  module relied on that refusal.

## v0.55.34 2026-11-25

- **Numeric-only operators refuse other operands with an error (#361).** `%%`,
  `**` and the ordering operators `.<`, `.<=`, `.>` and `.>=` answered nil when
  an operand was not a number; they now answer
  `$!.numeric-domain <op> <LeftClass> <RightClass>`, so `2 %% “a”` is
  `$!.numeric-domain %% FrameCount FrameString`. Scalar `/` with such an
  operand, such as `1 / “text”` or `“abcd” / 2`, answers `$!.division-domain /`.
  Nil is not a number either, so `() %% 2` is
  `$!.numeric-domain %% Frame FrameCount`. An operand that is already an error
  is still answered first. `+`, `-`, `*`, list division and the equalities are
  unchanged.
- **Migration: `:` no longer catches these cases (#361).** Before, the nil let
  `:` run its fallback: `(2 %% “a”) : {“else”}` answered `“else”`. Now the
  answer is the error and neither `?` nor `:` runs a branch. Recover with the
  catch operator instead: `(2 %% “a”) $! {“else”}` answers `“else”`.
- **Ordering compares two strings (#568).** `“a”.< “b”` is `<>` and `“b”.< “a”`
  is nil, comparing by Unicode code point, character by character, with a proper
  prefix first (`“ab”.< “abc”` is `<>`). Code-point order is not UTF-16 order,
  so `“｡”.< “😀”` is `<>`. A string against a non-string is the error above.

## v0.55.33 2026-11-25

- **A declaration keeps a dotted operator (#566).** `.k .+` now binds `k` to
  `.+`, as `.k .x` binds `k` to `.x`, so `2 k 3` answers `5`. The same holds for
  every dotted operator, among them `.*`, `.%%`, `.<`, `.>` and `.#`. Before,
  the operator was applied to `.k` and `k` was never bound: `.k .+; k` answered
  `$!.name-missing`.

## v0.55.32 2026-11-25

- **Fewer duplicated array, schema, resource and clock tests (#526).** The
  TypeScript tests for arrays, counts, schemas, closures, resources, the clock
  and text conversion no longer repeat the examples `hc/apply.hc`,
  `hc/numerics.hc`, `hc/BitScheme.hc`, `hc/resources.hc`, `hc/time.hc`,
  `hc/class-support.hc`, `hc/testdoc.hc` and `hc/white-paper.hc` already check;
  those examples remain the tests for those answers. Nothing user-facing
  changed.

## v0.55.31 2026-11-25

- **Fewer duplicated FOIST and figures tests (#526).** The TypeScript tests for
  Cart, Flop and the fourth hash no longer repeat the examples
  `hc/foist-19a.hc`, `hc/figures.hc`, `hc/constructed-state.hc` and
  `hc/native-cart-zip.hc` already check; those examples remain the tests for
  those answers. Nothing user-facing changed.

## v0.55.30 2026-11-25

- **Fewer duplicated time tests (#526).** The TypeScript tests for datetimes and
  durations no longer repeat the examples `hc/time.hc` already checks; those
  examples remain the tests for those answers. Nothing user-facing changed.

## v0.55.29 2026-11-25

- **A branch-coverage floor in CI (#543).** `deno task coverage:check` now
  checks each package's branch coverage as well as its lines, with floors set
  from the branches measured after #524's tests landed: lib 96%, cli 97%,
  lib/maml 66%, scripts 87%, web 94%, and experiment 007 88%. Nothing
  user-facing changed.

## v0.55.28 2026-11-25

- **Tests for the remaining refusals (#524).** New tests show what HC answers
  for a declared Count that observes itself or nests too deep, a dispatch given
  something other than a list of events, a tight catcher that opens an
  expression, a schema declared under `.^`, `$#` followed by a word character,
  an instant divided, the ratio to a zero duration, a remainder bit schema
  applied to a number, an import whose last form a held `;` completes, a quoted
  file left open or parsing to two closures, and subtracting a Denum too wide to
  negate. Host-side tests cover the class loader's failure and reentry,
  malformed lexer actions and spellings, and list division before the evaluator
  installs its router. Nothing user-facing changed.

## v0.55.27 2026-11-25

- **Tests for the command line's rare paths (#524).** New CLI tests show what
  `hc` answers for `--verbose`, a `DEBUG_ENV` environment, a file named after an
  incomplete `-e` source, a numeric file argument, and `--testdoc` with no
  source; what the file store answers for a file it may not read, a write under
  a path that is a file, and a root the host cannot resolve; that a CRLF file
  runs without its carriage returns; and that the testdoc runner counts a
  testdoc whose run throws as failed. Nothing user-facing changed.

## v0.55.26 2026-11-25

- **Tests for how a name reads and declares in its rare cases (#524).** New
  library tests show what a symbol answers for a control-flow operator read by
  name in a method body, a schema read that meets a private binding or no
  binding, a declaration of a handle or over a binding that holds an error, a
  constant's schema redefined, an address compared with a walked word, an
  operator when the globals have no operation table, and an operator followed by
  a schema bracket. Nothing user-facing changed.

## v0.55.25 2026-11-24

- **Tests for how the footprint walk resolves names (#524).** New library tests
  show what an event's potential footprint answers for an alias to a local, an
  alias inside a functional update, an alias a class member inherits from its
  declared parent, an alias whose binding holds an error or that only the
  globals bind, a closure a method finds outside its receiver, a name bound to a
  bound method, a member read through an argument handle or a group, an index
  past the argument's end, and a missing argument. Nothing user-facing changed.

## v0.55.24 2026-11-24

- **Tests for the footprint walk's rare paths (#524).** New library tests show
  what an event's potential footprint answers for a tuple or a one-term group, a
  marked local handed on whole, an unknown value bound to a name, a refused path
  carried through an operator, a group or a tight expression, an alias that
  names no binding, the parameter ladder, `.^` off method position, `_^` in a
  method, a call refused at the copy-on-write boundary, a walked closure handed
  in as the argument, a body holding a walk's atom, an empty statement, and an
  alias write that an import's read-only view refuses. Nothing user-facing
  changed.

## v0.55.23 2026-11-24

- **A group of statements collects a failure like an aggregate (#555).** The
  grammar now says that `$!` answers a group of two or more statements unchanged
  when one of them failed, so `(1 / 0; 2) $!{0}` is the group and `2` still
  runs, while a one-term group such as `(1 / 0;)` answers its term and is
  caught. New library tests pin these cases. This documents today's behavior, so
  nothing user-facing changed.

## v0.55.22 2026-11-24

- **Tests for the raw Denum's and the router's refusals (#524).** New testdoc
  claims show that a record which only stores a Denum's `count` and `loads`, or
  a router's `channels`, takes the derived `.###`, and that `.###` and `&|&`
  answer a declared Count that is not a Count. New library tests cover a Denum
  observation with no constructor installed, a constructor that builds no Denum,
  Sizes that are not Counts, and a router class file that is missing or binds a
  failed constructor. Nothing user-facing changed.

## v0.55.21 2026-11-24

- **A caught failed statement keeps its error kind (#550).** When a statement
  ending in `;` fails, a handler now sees the failure's kind: `(1 / 0;) $!{$#}`
  answers `$#.division-by-zero` instead of `$#.`, `$#.#` answers
  `“division-by-zero”` instead of `“”`, and a kind pattern such as
  `$# ~ <$!.division-by-zero>` matches.

## v0.55.20 2026-11-24

- **Applying a term a walk holds no longer rewrites the closure (#549).** An
  aggregate taken from a closure's walk collected the argument into the
  closure's own body, so after `.f {[1]}; ((f & {_}) .0) 2` the closure was
  `{[1, 2]}` and `f ()` answered `[1, 2]`. The term now applies read-only, as a
  name does: the call still answers `[1, 2]`, and `f ()` stays `[1]`.

## v0.55.19 2026-11-24

- **Tests for the remaining rare paths in the frames (#523).** New library tests
  finish a file whose last line ends in a dollar form, with no newline, check
  that calling an error answers the error, that an operator spelling outside the
  global table such as `++` answers `$!.name-missing`, and that a catch handler
  sees an observation called with a value, a host error with no kind, and a
  handler that is itself an error. Nothing user-facing changed.

## v0.55.18 2026-11-24

- **Tests for walking expressions and held terms (#523).** New library tests
  walk an expression codified with `{} [...]` and a source aggregate reached by
  indexing a walk, which keep their statements' `;` and `,` as words, and check
  that a term a walk holds with its closure's scope compares by value, answers
  whether it is a plain expression, and has its term's data plane. Nothing
  user-facing changed.

## v0.55.17 2026-11-24

- **Tests for evaluating and printing rare values (#523).** New library tests
  evaluate a dispatch policy, an observation `$#` and the catch operator `$!` a
  second time, which answers the value itself, and read the data plane of an
  aggregate that holds an observation, a schema, a type or a note. Nothing
  user-facing changed.

## v0.55.16 2026-11-24

- **Tests for the REPL and the untested numeric paths (#521, #522).** A `cli`
  test drives `hc`'s REPL through piped stdin, one line per prompt, and checks
  the banner, the `;` and `# #` prompts and the `#` results; two `hc --evaluate`
  runs cover `DEBUG` logging and uncoloured output. 18 testdoc claims in
  `hc/numerics.hc`, `hc/time.hc` and `hc/units.hc` pin unary `+` and `-`,
  inexact quotients, non-integral exponents, `.<=` on durations and the refusal
  to scale a duration by a sequence or typed number. Nothing user-facing
  changed.

## v0.55.15 2026-11-24

- **The playground answers as the CLI does (#513).** The minified playground
  bundle renames classes, so checks that recognized a class by its name never
  matched there. In the playground, `$!!.zero $! 7` answered `$!!.zero` instead
  of `7`, so no `$!` handler ran; `().!` and `<>.!` did not negate; a class's
  declared `+`, `apply` or `toText` was ignored; `.v (<.x>)` did not declare a
  schema; and `$$.dispatch.footprint` misread events' footprints. These checks
  now use a class tag that survives minification. Error messages that name an
  internal class, such as `$!.numeric-domain + FrameDecimal FrameCount`, still
  show the minified name in the playground.

## v0.55.14 2026-11-24

- **Declaring a one-term closure or array of a schema binds that value (#428).**
  `.s {<_, 1>}` used to define `s` as the schema inside the braces, so
  `[s 1, s 2]` answered a type error; it now binds the closure and answers
  `[<1, 1>, <2, 1>]`. Likewise `.u [<.x>]; [u, u.#]` answers `[[<.x>], 1]`
  instead of `[<.x>, 1]`, and `.c {<.x>}; c` prints `{ <.x> }`. A schema in a
  group, as in `.v (<.x>)`, still defines one.

## v0.55.13 2026-11-23

- **A Denum is recognized once per observation (#530).** `.####` and `&|&` no
  longer rebuild a Denum a second time to recognize the reconstruction that
  `.###` just made; they reuse the Count and loads it was built from. The
  slowest library test drops from a median of 4.9 s to 3.3 s. No answers change,
  and nothing user-facing changed.

## v0.55.12 2026-11-23

- **Smaller compiled `hc` binary (#517).** `deno task build:cli` no longer
  embeds the workspace `node_modules/` or `dist/npm/node_modules/` in
  `scripts/hc`, which imports no npm package. The binary shrinks from 181.5 MB
  to 69.7 MB, and its embedded files from 107.63 MB to 1.86 MB.

## v0.55.11 2026-11-23

- **One copy of the cd-bit-kernel error witnesses (#528).**
  `hc/cd-bit-kernel.hc` asserted the same three `cd_byte_index` error-contract
  claims twice; it now asserts them once, under one introduction, and its pinned
  testdoc total drops from 117 to 114. Nothing user-facing changed.

## v0.55.10 2026-11-23

- **Hook documentation (#539).** `CLAUDE.md` and `deno-hooks.yml` say that the
  pre-commit hook checks the files on disk, not the staged copies, so stage what
  you fix, and `CLAUDE.md` names the `.worktrees/` exclude. Nothing user-facing
  changed.

## v0.55.9 2026-11-23

- **The git hooks run on deno-hooks 0.3.1 (#515).** `deno task setup` used to
  install a yanked 0.2.1 pre-release; it now pins
  `jsr:@theswanfactory/deno-hooks@0.3.1`, which also installs from a worktree.
  The pre-commit hook now checks rather than formats: it runs `deno fmt --check`
  and `deno lint` over the working tree and refuses the commit on a failure
  without changing any file. It used to check only the staged files and format
  the ones that failed. Run `deno task fix` to format. The pre-push hook still
  runs `deno task test:all`. `.agents/` and `.worktrees/` join the root
  `deno.json` exclude, so untracked agent notes and linked worktrees kept inside
  the checkout never fail fmt, lint or check. Rerun `deno task setup` to pick up
  the new hooks.

## v0.55.8 2026-11-23

- **MAML is published as `jsr:@swanfactory/hclang/maml` (#519).** The MAML
  renderer now ships inside the hclang package as the `./maml` export, rather
  than as a separate `@swanfactory/maml` package that was never published.
  `import { maml, tag } from "@swanfactory/hclang/maml"` gives `maml`, which
  renders a frame as an HTML document with its public metadata in `<head>` and
  its contents in `<body>`, and `tag`, which wraps contents in a named element.
  The sources moved from `maml/` to `lib/maml/`, and `maml/` is no longer a
  workspace member. No HC answers change.

## v0.55.7 2026-11-23

- **The four skipped schema suites now run (#516).** No HC answer changes.
  - `doc/LANGUAGE.md` "Nil (False)" now shows what `.nil ()` does: applying nil
    to a declaration leaves it unchanged, so it answers `.nil` and binds
    nothing. The page used to show `nil` reading back `()`.
  - `hc/testdoc.hc` records the HLIR schema aspirations that the skipped suites
    held as `$!.unimplemented` claims: `index`, `f32` and `f64`, nested tensors,
    explicit conversion, numeric widening, and function signatures. Its summary
    moves from 77 claims with 2 unimplemented to 84 claims with 9 unimplemented.
    #536 tracks implementing them.

## v0.55.6 2026-11-22

- **Every committed mutation notifies effect subscribers (#529).** All seven
  mutation commit sites in `lib/frames` now close through one helper that
  records the write and notifies the frame's subscribers. Before, only
  `MetaFrame.set` and `Frame.replaceMember` notified. Declaring an arrow still
  fires nothing. A write that changes nothing is not a commit: re-setting the
  parent a frame already has, or a pattern lookup that finds the bound name's
  source already rewritten, neither notifies nor advances the version. Only
  `MetaFrame.set` reaches a subscribed value from HC today, and it already
  notified, so nothing user-facing changed: no HC answer or testdoc summary
  changes.

## v0.55.5 2026-11-22

- **Dispatch certificates follow lookup (#527).** The walk that certifies an
  event under `$$.dispatch.footprint` and `certified-sequential` now reads each
  name through lookup's own traversal, so the certificate lists exactly the
  frames lookup consults. These answers change:
  - A method whose declared parent is a namespace imported inside a call, and a
    namespace function that reads a name bound by the call that imported it,
    answered `$!.uncertified-read`. They now answer the value, `7` in the
    witness, as under `sequential`.
  - An event whose argument is a closure made in another call answered
    `$!.uncertified-read`. It now answers `1`, as under `sequential`.
  - A closure event that calls a method of a namespace imported inside a call,
    where the method is a closure made elsewhere and the importing call binds
    the name it reads, answered `$!.uncertified-read`. The certificate listed
    the importing call's frame, which a method call never reads. It now answers
    the value, as under `sequential`.
  - An event that calls a `__` method of its parent no longer certifies that
    method's writes, which lookup refuses to reach, so a reader of `x_` no
    longer waits for it: `.waited [[], []]`, was `[[], [0]]`.
  - Events that resolve a name through an imported namespace are certified
    rather than opaque, so they are no longer serialized against every other
    event. Their results are unchanged.

  Witness W19 in `hc/art-dispatch-vact.hc` pins these, with
  `lib/frames/access-footprint.lookup.test.ts` for the namespace-function and
  namespace-method cases, which need a module that is not bundled. No other
  testdoc answer changes.

## v0.55.4 2026-11-22

- **Breaking: bundled examples removed (#525).** `hc/gerbil.hc` and
  `hc/led_blink.hc` are no longer bundled, so `'./hc/gerbil.hc'` and
  `'./hc/led_blink.hc'` no longer import in `hc`, the library or hcweb. Neither
  ran: `gerbil.hc` failed with `$!.parse-unmatched-structure` and `led_blink.hc`
  with `$!.resource-import-source-type`. `hc/hcsv.hc` stays. This ships as a
  patch by the owner's decision; since neither file imported, no import that
  worked before stops working, but a `^0.55` caller gets the removal without
  opting in.
- **Smaller JSR package (#532).** `@swanfactory/hclang` no longer ships its
  `*.test.ts` files or `CLAUDE.md`; `bundle/hc-sources.ts` is still included.
- **Dependency updates (#532).** `@swanfactory/hcweb` imports `@preact/signals`
  2.11.4, up from 2.11.0. The npm package is built with `@deno/dnt` 0.44.0; its
  emitted ESM is unchanged.
- **Code-quality cleanup record (#532).** `spec/a19-code-quality/03-cleanup.md`
  records spec a19's cleanup: docs, records and experiments brought up to date,
  tooling fixes, a per-package line-coverage floor that CI checks, and the
  re-baseline against v0.55.1. Apart from the removed examples, no runtime,
  language, or public API change.

## v0.55.3 2026-11-22

- **Breaking: unused TypeScript API removed (#514).** Spec a19's refactor
  (`spec/a19-code-quality/02-refactor.md`) removes `contextEqual`, which only
  tests used and which logged every key it compared; the static
  `MetaFrame.isAlphabetic`, which nothing called; and the static `Frame.signed`
  hook, which nothing read. None has a replacement. This ships as a patch by the
  owner's decision (decision 5 of `spec/a19-code-quality/README.md`): nothing in
  this repository used the removed symbols except `contextEqual`'s own tests,
  and callers on a `^0.55` range receive the removal without opting in.
- **Type exports (#514).** `@swanfactory/hclang` exports `FrameArray`, the type
  `evaluate` returns, its base class `FrameList`, and `EvaluationInput`, which
  `Frame.in` takes, as types only. No run-time export is added.
- **API docs (#514).** `deno doc` and JSR's docs now document `FrameArray`,
  `FrameList`, `Frame.in` and `VERSION`. Members that name interpreter-internal
  types carry `@ignore`, so the docs no longer list them: `Frame.call`, `scan`,
  `finishInput`, `atSite`, `isName`, `isSymbol`, `isSchema`, `isClosure`,
  `applicationMethod`, `reduce` and the static `reduceInto`;
  `MetaFrame.receiverState`, `resolve_here`, `resolve` and `resolve_graph_on`;
  `FrameArray.applicationMethod` and `declaredOperator`; and the
  `EvaluationScope` class. They still exist and still type-check.
- **`DEBUG_ENV` printing moves to the CLI (#514).** `make_context` and `HCLang`
  no longer print the context when it holds `DEBUG_ENV`. The `hc` CLI and its
  testdoc runner still do.
- **Playground size observers fixed (#514).** In the hcweb playground, `<>.#`
  and `<>.##` answer `0` and `1`, as `hc` and the library always did, instead of
  `<>`. `$!` handlers still never run in the playground; #513 tracks that.
- **No remote imports in `lib/` (#514).** No non-test `lib/` module imports a
  remote package: the logger and its `chalk` import moved to the CLI, and the
  unused `script-spec.ts`, which imported `@std/expect`, is deleted. The
  package's JSR dependency list stays empty.
- **Worktree pre-push fix (#514).** The `ci-format` integration test clears
  git's repository variables before it runs git, so the pre-push hook no longer
  sets `core.bare=true` on the repository when it runs from a linked worktree.
  Refs #511.

## v0.55.2 2026-11-22

- **Code-quality audit record (#512).** `spec/a19-code-quality/01-audit.md`
  measures the code at v0.55.1, covering coverage, size, dead code, duplication,
  boundaries, tests, docs and tooling, and gives each of its 123 findings an
  approved disposition for the refactor and cleanup that follow. No runtime,
  language, or public API change.

## v0.55.1 2026-11-20

- **Kaylee–Dixon Step Ladder regression coverage (#509).** The executable
  `hc/cd-bit-kernel.hc` testdoc checks counting-first opposition and XOR
  routing, independently fixed Cayley–Dickson basis/vector fixtures, mixed
  quaternion gauge equivalence, the nonempty 32-slot sedenion zero divisor whose
  signed observation vanishes, and halfwise rank embedding. No `cd_sign` change
  or new runtime, parser, language, or public API behavior.

## v0.55.0 2026-11-20

- **Breaking TypeScript API cleanup (#507).** Remove the retired `Frame.kBIND`,
  `Frame.bindCount`, `Frame.observeGeometry`, `Frame.GEOMETRY_SUFFIXES`, and
  `Frame.GEOMETRIC_OBSERVERS` members and their obsolete Count-binding and
  geometry implementation. HC's `#%` observer spellings were already unbound in
  0.54.0; the historical experiment retains its independent modulo-Count
  binding.
- **Breaking removal of legacy aliases and Star helpers (#507).** Remove
  `Frame.kRESIDUAL`, `Frame.kDENUM`, `FrameArray.star`, and
  `FrameArray.starCount` without compatibility aliases. Use `Frame.kRAW_DENUM`
  for `.###`, `Frame.kKD_COORDINATES` for `.####`, and HC structural Cart for
  `*`. The minor bump separates this incompatible TypeScript API change from the
  0.54.x release line.

## v0.54.0 2026-11-20

- **Breaking: FOIST 19a Denum and KD observers (#506).** `.###` now constructs a
  raw Denum, while `.####` reads its lazy power-of-two KD coordinates; unary
  Denum `-` half-rotates loads. The `#%`-suffixed observer family is retired.
- **Breaking: structural Cart and signed-XOR product (#506).** Frame `+` Flops,
  aggregate `*` constructs ordered Cartesian pairs, and `&|&` multiplies KD
  loads by signed-XOR routing into a new Denum. Scalar arithmetic retains its
  existing meaning; the result Denum Count is the product of its operands'
  construction Counts.
- **Breaking operator examples:** `[1, 2] * 2` now pairs to `[[1, 2], [2, 2]]`
  rather than scaling to `[2, 4]`; `2 * [1, 2]` pairs to `[[2, 1], [2, 2]]`
  rather than repeating. `“ab” * 2` now pairs as `[[“ab”, 2]]` rather than
  refusing Star's domain. `[1, 2] &|& [3, 4]` now gives `Denum(4,[11, 10])`
  instead of four Cartesian pairs (Cart moved to `*`).
- **Breaking observer and Flop examples:** `3.###` now answers `Denum(3,[3])`
  rather than residual `1`, and `3.####` observes `[3]`. Mixed scalar/aggregate
  `+` uses structural Flop: `3 + [2, 5] = 30` (formerly nil);
  `5 - ([3,1].###) = 15`. Non-Denum binary subtraction refuses
  `$!.flop-domain -`. The retired `.#%` and geometric suffixes are unbound names
  (normally `$!.name-missing`, not the former Count-binding error).

## v0.53.1 2026-11-20

- **Flat Cayley–Dickson counting-number witness (#504).** The executable
  `hc/cd-bit-kernel.hc` testdoc now treats one CD value as a flat sequence of
  nonnegative counting magnitudes with positive/negative orientation halves;
  negation is the half-rotation of that sequence. It witnesses gauge equivalence
  and cancellation, value-preserving halfwise padding between CD rungs,
  complex/quaternion products and multiplicative embedding; unequal-width
  equality comparisons return false. Documentation/tests only: the existing
  `cd_sign` rule, interpreter, parser, and public operators are unchanged.

## v0.53.0 2026-11-15

- **Observer suffix order corrected (007.46).** One `%` is SSL, two `%%` are
  KPSL (cross-polytope, `2r` slots) and three `%%%` are KDSL (Cayley–Dickson
  signed basis, `2^r` slots). **Breaking:** `.##%%`/`.###%%` and
  `.##%%%`/`.###%%%` swap meaning against v0.52.0, which shipped them reversed.
  The answers agree only at ranks 1 and 2. Count as rank, zero-padding,
  wrap-add, the 65536 capacity and the signed-basis formulas are unchanged, and
  so is SSL's `r+1`; native `*`, `.##`, `.###`, `.####` and `./1` are unchanged.
- **Cayley–Dickson product reference.** `lib/frames/cayley-dickson.ts` states
  the doubling law `(a,b)(c,d) = (ac − conj(d)b, da + b conj(c))` as executable
  code with `i² = −1`, `ij = k`, `ji = −k` and octonion nonassociativity tests.
  It is a TypeScript oracle, not a Figure or HC operation; no observer or
  operator exposes it and native `*` is unchanged. `.##%%%` is a squared norm,
  not a product. A rank-r KDSL value is read as 2^(r−1) signed coefficients
  (length 2ʳ loads, one rung below), the oracle's target; SSL keeps `r+1` slots
  by owner decision for this release.

## v0.52.0 2026-11-10

- **KDSL observer corrected to the signed basis (007.43h).** `d.###%%` is now
  the signed-basis residual `vᵢ − v(i+2^(r−1))` including the real coordinate,
  and `d.##%%` its sum of squares, replacing the Helmert pure-imaginary reading.
  `[2, 4, 2, 4]` at rank 2 is `[0, 0]` and Size 0, not 16/3. **Breaking:**
  `.###%%` and `.##%%` change meaning.
- **Count is the rank for the geometric observers (007.43i).** SSL wants `r+1`
  slots, KPSL `2r` and KDSL `2^r`; the stored loads are zero-padded when short
  and wrapped by index modulo when long, so every Count, zero included, has a
  defined reading under every observer. **Breaking:** the observers no longer
  apply `.#%` and no longer answer `$!.denum-cd-count`, `$!.denum-cross-count`
  or `$!.denum-binding-zero-count`; a wanted length above 65536 is
  `$!.denum-binding-capacity`. `.#%` and the native `*`, `.##`, `.###`, `.####`
  and `./1` are unchanged.

## v0.51.0 2026-11-09

- **Experiment 007.41: simplex and Cayley–Dickson observer algebras.**
  `experiments/007-observer-algebras/` holds isolated, test-only observer code
  that reads a Count-bound Denum (`d.#%`) through a centered cyclic simplex
  quotient and, at C = 2ⁿ, a recursive Cayley–Dickson algebra. It changes no
  Denum, Frame, grammar or operator. Run it with
  `deno task experiment:observer-algebras` (#492).
- **Geometric observers of a Denum (007.41b, 007.41c).** `d.##%` and `d.###%`
  (centered simplex), `d.##%%` and `d.###%%` (Cayley–Dickson, C a power of two)
  and `d.##%%%` and `d.###%%%` (cross-polytope, C even) read the loads of
  `d.#%`: `##` answers an exact squared magnitude, `###` a list of signed
  coordinates. Refusals are `.#%`'s, `$!.denum-cd-count` and
  `$!.denum-cross-count`. Simplex coordinates are centered vertex coefficients,
  so `.##% = C/(C−1)·Σzᵢ²`; `.##%%` stays exact where an irrational `.###%%`
  coordinate is a double or refuses as `$!.numeric-range .###%%` (#492).
- **A name is never split.** Inside a name `#` is an operator character, like
  `%`, so `.#…` names follow the one rule for operator names: the whole run is
  one name, and a spelling nothing binds, such as `.#%%`, `.##%%%%` or `.#####`,
  is `$!.name-missing` like any unbound name. **Breaking:** `.#%%` is no longer
  a lexical error; a fifth hash continues the name instead of opening a comment;
  `.#+1` is `.#+` before `1` (write `.# + 1`); and `.##%%` and `.###%%` without
  a space are observers, so write `.## %%` for the modulo. The VS Code extension
  0.2.8 highlights these names the same way (#492).

## v0.50.0 2026-11-09

- **One Denum class and one RotorRouter class for every arity.** The separate
  two-channel builders are gone: a Denum of two loads and a router of two
  channels are the same class as any other arity, storing only `count` and
  `loads`, or `channels`, and routing to `C mod k`. **Breaking:** two loads now
  print like any other arity, `Denum(2,[5, 3])` and `RotorRouter([[5], [3]])`;
  the two-channel `phase`, `left` and `right` fields and readings are removed
  (read `d.loads .0`, `r.channels .1`, `d.# %% 2`). A router's fourth hash now
  reads each channel's Size once (#493).
- **Breaking: `Denum [C, L, R]` is removed.** Write `Denum [C, [L, R]]`; the
  three-argument form is `$!!.invalid-denum`. The TypeScript bridge
  `constructDenum(count, loads)` takes a list of loads (#493).
- **Breaking: `deposit-left_` and `deposit-right_` are replaced by the indexed
  `d.deposit_ [i, k]`**, which adds the Count k to load i of any arity; an index
  past the loads is `$!!.invalid-arity` (#493).

## v0.49.0 2026-11-09

- **Breaking: `Demi` is renamed `Denum` (occurrence/figure 007.40).** The HC
  class, its file (`hc/demi.hc` → `hc/denum.hc`), the error `$!!.invalid-demi` →
  `$!!.invalid-denum`, the `$!.demi-*` fourth-hash errors → `$!.denum-*`, its
  text `Denum(C,…)`, the TypeScript bridge (`constructDenum`,
  `installDenumConstructor`, `denum-prologue.ts`) and `doc/FRAME-DENUM.md`. No
  `Demi` alias is kept. Behavior is otherwise unchanged: Count and ordered loads
  of any arity, application, `+ − *`, `./ n` redistribution, ratios, `.####` and
  RotorRouter. This is not the withdrawn v0.45–v0.47 Denum: no CD view, rank or
  coordinate algebra (#491).
- **`Denum [loads]` defaults the Count to 1.** `Denum [[2, 5]]` is
  `Denum [1, [2, 5]]`; an explicit Count, zero included, is kept (#491).
- **Count binding `d.#%` (007.39a).** For a Denum `(C; [a0, …])` with C > 0,
  `d.#%` answers the new Denum `(C; [b0, …, b(C−1)])` with `bj` the sum of the
  loads at indices ≡ j mod C (`(3;[2,5,3,7,4]).#%` is `(3;[9,9,3])`). Count zero
  is `$!.denum-binding-zero-count`, a non-Denum receiver
  `$!.denum-binding-receiver`, and a Count above 65536
  `$!.denum-binding-capacity`. `.#%` is a new lexical observer token; `.#%%` is
  now a lexical error (write `.# %%`) (#491).
- **A Denum stores only its Count and loads.** The binary Denum's `phase`,
  `left` and `right` are no longer stored fields but readings applied to nil,
  `d.phase ()`, `d.left ()` and `d.right ()`, derived from the Count's parity
  and `loads`, so they cannot disagree with the state. Application routes by the
  Count's parity. **Breaking:** `d.phase`, `d.left` and `d.right` without `()`
  no longer answer a value (#491).

## v0.48.0 2026-11-08

- **Restore the pre-Denum tree (occurrence/figure 007.37c, 007.37d).**
  **Breaking, intentional rollback:** the whole tracked tree returns to the
  v0.44.1 baseline (`49b3f68`), withdrawing the Denum feature set shipped in
  v0.45.0–v0.47.0 from the live API. Removed: the `Denum` constructor and its
  native engine, the `d.cd ()` Cayley–Dickson view and its coordinate algebra
  (signed `()` and unsigned `<>` modes), derived rank and schema, and the ranked
  hash `x.#n`, along with `hc/denum.hc` and the Denum docs. Frame and Demi
  behavior (Size-mediated `*`, application, `+ −`, residual and arbitrary-arity
  redistribution), native Inlay and RotorRouter are exactly those of v0.44.1.
  The v0.45.0–v0.47.0 Git tags and GitHub releases remain available, and the
  already-published JSR and npm package versions remain available independently
  in their registries; no historical artifact was unpublished or rewritten. A
  corrected Denum design is separate, future work.

## v0.47.0 2026-11-07

- **One Denum constructor, an explicit derived CD view, and a Denum-returning
  ranked hash (occurrence/figure 007.35, 007.36, 007.34c).** This correction
  supersedes the separate-`CD`-constructor narrative of the earlier draft of
  this entry (007.35b), still unreleased. **Breaking:** the only public
  constructor of retained state is `Denum [count, loads]`, for any positive
  arity, replacing `Denum [rank, count, loads]` (the three-field form is
  `$!!.invalid-denum`). Nothing stores a rank: `d.rank ()` is `⌊log₂ A⌋` of the
  arity (integer arithmetic, never the Count), `d.schema ()` is always
  `Arity[A]`, and `d.rank` and `d.schema` are now calls (any other argument is
  `$!!.unary-observation`). A Denum has the observers and equal-arity
  componentwise `+` (Counts add, nothing cancels; a different arity is
  `$!.denum-arity-mismatch`), and refuses `-`, `*`, `opp`, `conj`, `promote`,
  `coordinates`, `observe`, `signatures` and `d.###` with `$!.denum-not-cd`,
  whatever its arity. `d.cd ()` is the sole request for the Cayley–Dickson
  interpretation: a unary, pure view of that Denum for the arities 1, 2, 4, 8,
  16 and 32 (any other is `$!.denum-unsupported-arity`). The view reads its
  Count and loads from the Denum and keeps all D0–D5 behavior (`+`, `-`, `*`,
  `opp`, `conj`, `promote`, `coordinates`, `signatures`, `d.###`, schema
  `CD[n]`, text `CD[n](C=.., W=[..])`); its operations answer views of newly
  derived Denums, and `v.denum ()` recovers the Denum. There is no
  `CD [count, loads]` constructor and no conversion constructor. A Denum and a
  view never combine (`$!.denum-mixed`), and a lookalike with the same fields is
  neither (`$!!.invalid-denum`). `x.#n` answers a **Denum**, never a view: a
  host is built as before, a Denum of a binary arity is promoted by the
  load-preserving embedding (other arities are `$!.denum-unsupported-arity`),
  and a view is not a source (`$!.denum-view-source`). The `denum-engine` CD
  operations take native view frames only, which only the `view` op makes from a
  native Denum state, so a raw `[count, loads]` payload is `$!.denum-not-view`.
  In TypeScript `installDenumConstructor` becomes
  `installDenumConstructors({denum, view})`, `denum.cdViewOf()` replaces any raw
  view constructor, and `denum.addDenum()` and `denum.promoteDenum()` are new.
  The exported `CD` class has no `CD.of`, and `new CD(...)` refuses with
  `$!.denum-view-forged` without a module-private token, so a view comes only
  from a validated Denum. No `#D` or runtime `dim` is added.

## v0.46.0 2026-11-07

- **Denum `coordinates`: signed and unsigned (occurrence/figure 007.32i,
  007.32j, 007.33).** `d.coordinates ()` is the signed coordinate list `W₊ − W₋`
  and `d.coordinates <>` is the unsigned direction-load list `W₊ + W₋`, one
  integer per direction (width 1 at D0, 2ⁿ⁻¹ at Dn; both are `[W_ε]` at D0).
  Only nil `()` and true `<>` are accepted; any other argument is
  `$!!.unary-observation`. Neither mode changes the Denum or returns its Count.
  `d.observe ()` is kept as a **deprecated** compatibility alias with exactly
  the signed result; it takes no unsigned argument. The typed reference gains
  `coordinates(source, unsigned = false)` (`observe` is a deprecated wrapper),
  and `denum-engine` opcode 7 takes the mode. There is no Fano primitive: the
  seven lines are tested as a quotient derived from the CD[4] product.

## v0.45.0 2026-11-06

- **The ranked hash `x.#n` answers a Denum (occurrence/figure 007.32d,
  007.32b).** `x.#0` … `x.#5` answer the Denum of Cayley–Dickson rung n: one
  unsigned D0 channel, then 2, 4, 8, 16 and 32 signed signature channels, each
  with a nonnegative load, and a retained application Count kept apart from the
  loads. A Denum is an HC class (`hc/denum.hc`), and its `+`, `-` and `*` take
  another Denum only (a lookalike aggregate is `$!!.invalid-denum`), promote the
  lower rank by `±e_b ↦ ±e_(0b)`, and compute the signed product from the
  Cayley–Dickson recurrence with no hand-written table; `opp`, `conj`,
  `promote k`, `observe ()` and `signatures ()` are methods, and the algebraic
  value is the observation, not the Denum. It is additive: bare `x.#` is still
  the Count, `.##`, `.###` and `.####` and every Demi operator are unchanged,
  there is no `#n=`, and for an ordinary or binary host `x.#1` carries the
  Demi's Count and left and right loads (a `RotorRouter` of more than two
  channels keeps its channel Demi under `.####`, while `.#n` is the projection
  of its three observers). The only break is tokenization: `x.#2` used to lex as
  `.#` followed by `2` and now is one name. A host builds its Denum from Count,
  Size and residual (higher ranks use the two real channels); an unrouted
  application carries no higher signature. Count follows candidate laws for
  Denum arithmetic only and is not derived from the loads or the phase. The
  global name `denum-engine` is the one native seam under the class.

- **Footprint dispatch repaired after the PR #484 review (occurrence/figure
  015.24l).** `footprint` is now held to a new `certified-sequential` policy,
  the events alone in program order each stopping at its first refused access
  with its certified prefix kept, rather than to the serial run of the completed
  events, which a refused event's committed prefix made false. An arrow
  registration `x -> cb` is a write of `x`, guarded and inferred, so it can no
  longer change unseen which callbacks another event's write fires; a keyed
  lookup that misses is a guarded read, and a pattern match that rewrites the
  bound value's source a guarded write; a refusal inside an arrow callback stops
  delivery at once; a refusal carries the record that refused, so a nested
  dispatcher no longer absorbs an outer event's refusal; and events start in
  program order, so a later event can no longer overtake an earlier waiting one
  and swap their results. `$$.dispatch` is also installed in every `HCLang`
  session (and so the playground). The soundness claim in spec a12 is now a
  conditional theorem, with the native paths that bypass the seams listed and a
  boundary witness.
- **The footprint certificate is enforced (occurrence/figure 015.24j).** Under
  the `footprint` policy an event's admitted footprint is now its certificate:
  every keyed or indexed read and every commit of shared state is checked
  against it before it happens, and an access outside it is refused where it
  would have occurred, with nothing read or written, ending the event with
  `$!.uncertified-read` or `$!.uncertified-write` (`EventOutcome.refused`).
  Before, such an access committed and was reported afterwards as an escape, so
  a walk that under-inferred, as it does for a closure reached only through data
  (`fns & {_ ()}`), could admit a lost update. The walk also follows the
  callbacks an arrow `x -> callback` registered on any identity the event may
  write. `$$.dispatch.sequential`, `.interleave` and `.footprint` are bound in
  the CLI's host namespace so HC source can hand its own closures to the
  dispatcher; `hc/art-dispatch-vact.hc` is the executable witness and
  `lib/frames/event-dispatch.vact.test.ts` re-runs its construction from the
  host side. The guard costs one length check per read or commit when no record
  is active.
- **Automated Reference Tracking and effect-aware dispatch (occurrence/figure
  015.23a, 015.24f).** The runtime now keeps an inverse index from an aggregate
  to the bindings that hold it, graded by the effect marker (`holdersOf`), a
  per-identity state version advanced at every commit point (`versionOf`), and
  the actual reads and writes of an active `AccessRecord`. A new
  `potentialFootprint` reads an event's possible reads and writes off its body
  before it runs, and `dispatch` steps events one statement at a time
  (`FrameLazy.steps`, `BoundMethod.steps`, `FrameExpr.stepBody`), letting events
  with disjoint footprints interleave while conflicting ones run in program
  order. Library API only; HC source syntax and semantics are unchanged, and
  ordinary evaluation pays one length check per read and one `WeakMap` update
  per write. Holdings cover all three planes a frame holds a value in, named
  members, indexed elements and the declared-parent edge (`Holding.kind`).
  Admission under `footprint` rests only on the footprint inferred from the
  event's code when it starts; a caller's `declared` footprint can widen it and
  is checked against the event's writes (`undeclared`), never narrow it. A
  closure passed as the argument is walked; a write or read of any shared state,
  a plain scope included, outside the inferred footprint is reported (`escapes`,
  `readEscapes`).

## v0.44.0 2026-11-04

- **Literal division `./ n` (occurrence/figure 007.27, 007.27c).** `./` and `/`
  are one operator; numbers keep exact division. An array or group divided by a
  positive Count n deals its elements, whole and in order, into n channels,
  element i to channel i mod n, and answers the `RotorRouter` of those channels:
  `([A, B, C, D, E, F, G] ./ 3).channels` is `[[A, D, G], [B, E], [C, F]]`.
  Because the answer keeps its channels, dividing it again re-deals the same
  elements breadth-first, so `(X ./ n) ./ m` is `X ./ m`. A divisor of zero is
  `$!.division-by-zero /`; anything but a Count is `$!.division-domain /`.
  Before, `[1, 2] / 2` answered nil (#482).
- **Channel Demi.** `Demi [C, loads]` takes a nonempty list of loads; two are
  the binary `Demi [C, L, R]`. A k-load Demi deposits into channel `C mod k`,
  observes its Size as the sum of its loads and its residual as their
  alternating sum, and prints as `Demi(C,[…])`. `D ./ n` keeps `C` and the Size
  and deals the Size units round-robin into n loads (`Demi(3,[5,2]) ./ 3` is
  `Demi(3,[3,2,2])`). Every Demi now stores `.loads`, so its printed form
  changes. `-` deposits on load 0 and `+` on load 1, the first even and odd
  loads, as left and right do for two (#482).
- **Channel RotorRouter.** `RotorRouter [ch0, …, chk−1]` takes k ≥ 1 channels
  and routes to channel `C mod k` by direct append; only round-robin histories
  are admitted. `r ./ n` re-deals the routed Frames, in routed order, into n
  channels, keeping the Count. A router of other than two channels answers its
  channel Demi, `Demi [C, loads]`, as its fourth hash, so
  `(r y).#### = r.#### y` holds for every arity. Every router now stores
  `.channels`, so its printed form changes; `RotorRouter [[]]` and
  `RotorRouter [[], [], []]`, refused before, are routers of one and three
  channels (#482).
- **Fix: dotted operators on named values.** `xs .* 2`, `xs ./ 3` and the other
  dotted arithmetic spellings now dispatch as the bare operator. With `xs` a
  name they used to answer for the scope the name was read in (#482).

## v0.43.0 2026-11-04

- **Breaking: `Demi` keeps the full application Count (occurrence/figure
  007.25c).** `Demi [C, L, R]` replaces the phase-only `Demi [phase, L, R]`.
  `d.#` and `d.count` are `C`; `d.phase` is derived (2 when `C` is even, 1 when
  odd). `d x` adds one to `C`; `+ - * scale_` keep it; equality includes it, so
  `Demi [2, 5, 1]` and `Demi [4, 5, 1]` differ. `x.####` now keeps `x.#` instead
  of its parity. Text is `Demi(C,L,R)`. A Demi of Count zero is present: the
  fourth hash recognizes an instance of `Demi` intrinsically, while `[].####`
  stays nil. No conversion exists, because the old state never recorded its
  Count: the old neutral start `Demi [2, 0, 0]` is now `Demi [0, 0, 0]`, and any
  other old state needs a Count chosen of the parity its phase stood for.
- **Exact ratios.** `d.size-ratio ()` is `S/C` and `d.residual-ratio ()` is
  `Δ/C`, exact (FrameInt when whole, FrameRational otherwise) and nil at
  `C = 0`. Neither takes a divisor.
- **Breaking: `RotorRouter [left, right]` (007.25e).** The router's state is its
  two channels; `RotorRouter [phase, left, right]` is removed with no alias. Its
  `.#` is `left.# + right.#` and its phase is that Count's parity, so routing,
  Count and `router.####` agree. Only left-first alternating pairs
  (`left.# = right.#` or `left.# = right.# + 1`) are admitted; others are
  `$!!.invalid-router`. `(r y).#### = r.#### y` whenever `r.####` exists; the
  initial router has Count zero and, like `[]`, no Demi.
- **`.####` is not declarable.** Only `#`, `##` and `###` may be declared; a
  `.####` method is ignored by the fourth hash. A constructed `Demi` is
  recognized intrinsically by typed equality with its own reconstruction.
- **Fix: `Demi + x` and `Demi - x` on decimals.** `(Demi [0, 0, 0]) + 2.5` is
  `Demi(0,0,2)` and `- 1.5` is `Demi(0,1,0)`, deposited by Size as documented,
  instead of `$!.repetition-domain`: the methods no longer name the `Demi`
  constructor, which a unit-taggable argument shadowed. New load-only updates
  `deposit-right_` and `deposit-left_` back them.

## v0.42.0 2026-11-02

- **Constructive Demi arithmetic.** `Demi` declares three constructive
  operators, each reading its operand through the one Size observer `x.##`:
  `D + x` is the tally, depositing `x.##` on the right; `D - x` is the
  alternator, depositing on the left; and `D * x` is the inlay, scaling both
  loads by `x.##` as `scale_` does. The `+`/`-` deposits are fixed-channel load
  transformations consistent with a `RotorRouter`'s channel loads
  (`hc/rotor-router.hc`), and `*` is the Star shadow `scale_`; the Router itself
  declares only `apply_`, `.#`, `.##` and `.###`, not named `+`/`-`/`*` methods.
  Any sized Frame is an operand — a Demi contributes `L + R`, an aggregate its
  element count, a decimal its truncated Size (`D * 2.5` scales by `2`) — and a
  sizeless operand propagates its own failure. `D * 3` and the `+`/`-` deposits
  are unchanged; phase, immutability, load integrality and the `scale_`/Star
  shadow are preserved, with `D * x` equal to `D.scale_ (x.##)`.

## v0.41.1 2026-11-02

- **Class-declared arithmetic operators.** An HC class answers `+`, `-`, `*` or
  `/` on its own instances by declaring a method under the operator's name,
  found on the left operand and its declared parents, the way it declares
  `apply`, `#` or `toText`. An operator resolves against its operand and the
  global table only, never the lexical scope the operand was read from, so an
  operator written inside a method body keeps its global meaning. A plain
  aggregate is unchanged: `+`/`-` stay nil, `*` stays Star, `/` stays numeric,
  and `2 .+ 2` is untouched (occurrence/figure 015).
- **Demi arithmetic.** `Demi` declares the four operators: `D + x` deposits
  `x.##` on the right and `D - x` on the left, both keeping the phase; `D * k`
  scales both loads by a Count as `scale_` does; and `D / n` observes Spin,
  `(L − R) / n`, with Spin's strictly positive Count divisor. Each answers a
  fresh value and leaves `D` unchanged, and none flips the phase, so they differ
  from sequential application `D x` (occurrence/figure 015).

## v0.41.0 2026-11-02

- **Closure return contracts with `^^`.** `.f (.x) ^ {…} ^^ <schema>` refuses a
  result outside its declared schema with `$!.type-error`, the output complement
  of `^`. A closure without `^^` is unchanged, and a body that already failed
  answers its own failure (#475).
- **Effect boundaries with `A -> B`.** The arrow registers B on the value A
  manages; each later committed mutation of that value, by any actor through any
  alias, invokes B anew. Refused writes and writes to a copy do not fire. A
  commit made during delivery is delivered as a later round, bounded by
  `$!.effect-delivery-limit`, and a failing callback stops neither its siblings
  nor the commit (#475).
- **Checked schemas and typed elements.** A checked schema refines a value's
  type without copying it, and a declared element schema is re-checked on every
  write through any alias (#475).
- A bounded partition check rejects a cross-partition mutable dependency unless
  the observer itself is registered by an arrow (#475).
- The VS Code extension highlights `->` as one operator (#475).

## v0.40.0 2026-11-02

- **Breaking: two error namespaces.** Errors the interpreter makes are system
  errors, `$!.reason`, and errors HC code raises are user errors, `$!!.reason`.
  Source can write `$!.reason` but raises the user error with that reason; a
  schema holding it names the system kind. The bundled refusals are now
  `$!!.invalid-demi`, `$!!.invalid-scale`, `$!!.unsupported-figure` and
  `$!!.invalid-router` (#360).
- **Breaking: bounds errors render as `$!.bounds-exceeded`,** so every error
  begins with `$!`. The unused `type-mismatch` note is removed, and the
  `$!word;`, `$>…;` and `$<>…;` note forms no longer lex. The testdoc report
  notes `$+ $- $~ $=` are unchanged (#360).
- **Catch errors with `$!`.** `E $! H` guards its whole expression and `x $!{H}`
  guards the term before it. The handler is called only on failure, with an
  observation of the error; its answer replaces the error, nil included, and a
  handler's own failure wins. Handlers chain left to right (#360).
- **`$#` is the current handler's observation.** `$#.!` is the original error,
  so answering it declines; `$#.#` is the reason as text; and
  `$# ~ <$!.division-by-zero>` matches error kinds by namespace and reason.
  Outside a handler `$#` answers `$!.observation-missing` (#360).
- The VS Code extension highlights `$!`, `$#` and `$!!.reason`, and flags the
  removed note forms (#360).

## v0.39.0 2026-11-02

- **Breaking: diagnostic failures propagate consistently.** Missing names, type
  mismatches, bounds errors and failed-test notes carry the error flag.
  Comparisons, conditionals, closure sequences and imports preserve these
  failures instead of treating them as nil or success. Aggregate construction
  still collects failures, and the aggregate stays readable: `[E, 7] .1` is `7`
  and `[E] .0` answers `E`. `:` remains a fallback only for nil (#467).
- **Named error literals.** `$!.reason` is an error value, completed by a token
  boundary or EOF; a following `;` terminates the statement. Every `$!.label`
  prefix is the literal, so a printed `$!.name-missing “x”;` reads back as the
  error `$!.name-missing` without its subject. Figure, Demi and RotorRouter
  refusals now use `$!.unsupported-figure`, `$!.invalid-demi`,
  `$!.invalid-scale` and `$!.invalid-router`, independent of ordinary bindings
  (#467).
- `hc/testdoc.hc` imports again: its section headings are documents rather than
  code that evaluated their words as names (#467).
- Tests pin how nil, `[]`, `0`, `<>` and `[0]` answer `.#`, `.##`, `.###` and
  `.####`; nil has no Count, residual or Demi and one Size (#462).
- The VS Code extension highlights the new literals without consuming the
  surrounding closure (#467).

## v0.38.2 2026-11-01

- **Restore the online playground on GitHub Pages.** Publish the tested release
  artifact to <https://theswanfactory.github.io/hclang/>, verify the deployed
  version and HC evaluation, and check availability daily so hosting failures
  appear in GitHub Actions (#463).

## v0.38.1 2026-11-01

- **RotorRouter is an HC class.** `Routers <- './hc/rotor-router.hc'` binds
  `RotorRouter [phase, left, right]`, a two-channel router that keeps what it
  routes: `router x` appends x itself to the active channel and flips the phase,
  without evaluating or measuring it. It declares `#`, `##` and `###` (phase,
  L+R, L−R over the channels' summed child Sizes, an empty channel counting 0),
  so `router.####` is its Demi. The testdoc is the specification, including the
  commuting law `(X | router).#### = X.####` (#469).
- **An element is data, not a method.** A closure read by index from a named
  aggregate answers as itself, as it already did from a literal or by iteration,
  so `.xs [C]; xs.0 === C` holds and `xs.0 4` calls `C` with no receiver. Only a
  closure read by field name is bound to the aggregate as a method (#471).

## v0.38.0 2026-11-01

- **Demi is an HC class.** `.####` answers an instance of `Demi`, defined and
  specified in the testdoc `hc/demi.hc`, rather than a native value: fields
  `phase` (2 even, 1 odd), `left` and `right`, application `d x` that deposits
  `x.##` into the active load and flips the phase (functional through a name),
  `scale_ k`, and text `Demi(<>,12,3)`. It works in a bare `evaluate` with no
  root. A Demi prints as HC that reads back as an equal Demi; equal Demis are
  `=` but not `===`. `Demi + Count` and `Demi * Count` are retired: `+` and `*`
  are ordinary on a Demi, so scale with `d.scale_ k` and deposit with `d x`.
  **Breaking (library API):** the native `FrameDemi` class, `DemiEncoding` and
  `encode`/`decode` are removed; `observeDemi`, `installDemiConstructor` and
  `DemiConstructor` are added.
- **Classes can declare observation.** An aggregate that declares a method named
  `#`, `##` or `###` answers it for that size operator, and nested, its declared
  Size; `.####` derives from them. Unlike built-in observation this runs the
  class's code, on every observation: it cannot write its receiver but may act
  on other state it reaches. Wrong kinds are `$!.declared-observation`,
  recursion through the same receivers `$!.cyclic-observation`, and nesting past
  32 `$!.observation-depth`.
- **Arithmetic propagates errors.** `+`, `-`, `*`, `/`, `%%` and `**` answer an
  error operand, such as `$!.name-missing`, instead of nil, so a failed read can
  no longer vanish into a write that ignores nil. This does not unify errors: a
  diagnostic note such as `$!.name-missing` is still true under `?`, still nil
  on the right of ordering or `=`, and still passes import and statement
  boundaries that a flagged error such as `$!.division-by-zero` stops (#467).
- **Mutating methods return their errors.** A method like `apply_` that answers
  a diagnostic error such as `$!.name-missing` now answers it rather than its
  receiver.
- **Residual defaults to Count parity.** Every Frame with a Count and no
  residual rule of its own answers `.###` as FrameInt `.# mod 2` instead of nil,
  including present zero, so Counts, other numeric rungs, text, blobs, bytes,
  opaque atoms and runtime types observe alike by quantity: `(10 - 5).####`
  equals `5.####`. Figures Gap/Spin accept all of them; schemas keep nil
  residual. Unknown native Count observation keys no longer return Count
  accidentally.
- **Universal fourth hash.** `.####` derives Demi loads from Count, Size and
  residual; zero Count or nil residual yields nil, while observation failures
  and incoherent loads return errors. A fifth hash now opens a comment: prior
  `.###` immediately followed by a hash comment changes tokenization.
- **Consistent observation defaults.** Missing Count falls back to Size for
  numbers, text, blobs, bytes and other sized atoms. Explicit list, schema and
  all Counts take precedence; `().#` is nil because nil has no Count, and `<>`
  observes as `[]`. All non-schema lists, including stored source/closure words,
  have alternating residuals without execution. Schemas keep nil residual and
  their existing Size. Child Size contributes regardless of child residual.
  Cycle/nonquantifiable residuals and stored errors now propagate failures
  instead of nil or opaque Size 1.

## v0.37.3 2026-10-31

- **Reject malformed grouping consistently.** Evaluation and CLI commands report
  unmatched, mismatched, and unclosed brackets as parse errors, including across
  multiple input lines.
- **Fail CLI commands on runtime errors.** Missing names and arithmetic errors
  now return a nonzero status; executable documentation still accepts errors
  that match its expectations.
- **Make direct core imports reliable.** Metadata, list, and expression modules
  load independently without import-order workarounds.
- **Separate verification from source fixes.** Tests check formatting and lint
  without autofixing sources, and bundle checks report stale HC files without
  regenerating them; use `deno task fix` or `deno task bundle:embed` explicitly.

## v0.37.1 2026-10-30

- **Clarify Figure's working definition.** A figure is a projection of HC frames
  through which we observe invariants that embody mathematical relations;
  distinguish the nested-array examples from each native operation's domain.

- **Figures uses native observations and incidence.** Remove `pure`, `need` and
  `withness`: branch on `x.###` (including valid zero), use the observed frame
  directly, and replace collective membership with ordinary iteration over
  `~~~`. This deliberately removes the three bundled module exports.
- **Gap and Spin remain derived mathematical abbreviations.** Preserve FrameInt
  Gap, signed Spin, host refusal and positive Count divisor checks;
  construction, Size, residual, identity incidence and Star use native HC.
- **Fix MAML metadata rendering.** Render public metadata as joined head tags
  without iterator argument errors or duplicate body content; run the MAML suite
  in the required local and CI test gate.

## v0.37.0 2026-10-30

- **Native Size covers represented quantities.** `.##` now returns exact
  truncated numeric magnitude, Unicode code-point string/document length, blob
  bit width, byte payload length, enumeration alternative count, or one opaque
  occurrence for other atoms and type descriptions. Nonfinite numeric values
  refuse Size; temporal and unit-bearing atoms acquire no implicit measurement
  unit.
- **Changed aggregate weighting:** recursive `.##` uses each child's native
  Size: `[5, “hello”].##` changes from 6 to 10 and `[<1, 2>, 3].##` from 6 to 5.
  Empty aggregates retain Size 1; sharing counts per occurrence, metadata stays
  excluded, and true containment cycles refuse. Cyclic handle/scope reference
  chains refuse with `$!.cyclic-reference` before Size traversal starts.
- **Signed residual accepts mixed arrays and evaluated groups.** `.###`
  alternates complete immediate child Sizes as a FrameInt: `[5, “hello”].###` is
  0 and `(5, 3).###` is 2. Existing pure-array results remain. Atoms, schemas,
  expressions and closures have no residual; cyclic/nonquantifiable walks yield
  nil. Figures helpers remain available and follow this native domain.

## v0.36.1 2026-10-30

- **Restore JSR publication.** Explicitly type the count syntax metadata so
  public declarations resolve correctly. CI now validates the library package
  before release. Includes the v0.36.0 membership and type-accessor changes.

## v0.36.0 2026-10-30

- **Immediate membership on ordinary element hosts mirrors equality.** `f ~ P`,
  `f ~~ P` and `f ~~~ P` use `=`, `==` and `===` over P's immediate elements,
  returning native truth or nil. On schema/runtime matcher hosts, `~` retains
  rich matcher acceptance. Properties, parents and descendants are excluded;
  `point ~~~ line` expresses incidence. `Figures.withness` derives collective
  membership through ordinary iteration and retains vacuous truth.
- **Breaking: runtime type extraction is `F.<>`.** Replace `~~F` with `F.<>`,
  e.g. `~~1` → `1.<>` and `<~~1>` → `<1.<>>`. Named values extract the
  referent's runtime class; closure access does not execute the body. Binary
  `~~` now means typed membership.
- **Breaking: binding schema retrieval is `name.<^>`.** Replace `name.<>` with
  `name.<^>` to read its declared schema; `name.<>` consistently reads the
  value's runtime type. Stored schema metadata and assignment validation are
  unchanged. Existing `value ~ schema` (including nested structural and bit
  matchers) retains rich matching; `value ~ [elements]` now tests membership.

## v0.35.0 2026-10-30

- **Star composes frames through `*`.** Nested-array hosts replace each empty
  terminal with the right operand, sharing its identity and preserving nesting
  and nonterminal metadata. Use native `*` directly; the named `Figures.inlay`
  wrapper is removed. Terminals carrying metadata or statements are refused to
  avoid discarding them.
- **Counts construct occurrences.** `2 * [[]]` is `[[[]], [[]]]`; `0 * [[]]`
  remains count `0` with Size 0. Numeric pairs retain existing multiplication.
  Nested count leaves use the same rule, so `([[], []] * 3) * [[]]` can compose
  again.
- **Breaking: nested counts contribute their Size to `.##`.** `[3, 3].##` is now
  6, so `([[], []] * 3).##` is 6. This applies to all aggregate kinds, including
  groups, schemas, closures and mixed trees: `{4 + 5}.##` is now 10. Other atoms
  and `[]` still contribute one; `.#` and `.###` are unchanged.

## v0.34.0 2026-10-30

- **`.###` is a Figure's signed residual.** On a nested array it answers
  `x₁.## − x₂.## + x₃.## − …` over the immediate elements, always as a FrameInt:
  `[].###` is `0`, `[[]].###` is `1` and `[[], [[], []]].###` is `-1`.
  Properties and declared parents are ignored at every level. Atoms, strings,
  mixed trees, groups, schemas, closures and cycles answer nil; `.####` is
  `.###` before a comment (#455).
- **Figure observations ignore metadata.** `pure x` is now the native `.###`
  check, so an array with properties or a declared parent is a Figure;
  `gap`/`spin` measure only elements. `inlay` preserves nonterminal properties
  and parents. `gap x` is `|x.###|` and `spin x N` is `x.### / N`; `gap []` is
  now the FrameInt `0`, like every other Gap (#455).

## v0.33.0 2026-10-30

- **Breaking: `.##` counts structural terminals.** Empty aggregates now count as
  one, including nested empty frames, empty closures and property-only
  aggregates; `[].##` is `1` and `[1, [2, []]].##` is `3`; `.#` is unchanged
  (#454).
- **Breaking: Figures use native operations directly.** `Figure`, `form`,
  `count`, `size`, `cells`, `many`, `mul`, `sameform`, `sameness`,
  `size_equivalent` and the `A`/`B`/`Z`/`U` aliases are removed; use brackets,
  `.##`, `.#`, native repetition (`x.## [[]]` gives terminal-shaped output), `=`
  and `===`. Gap and Spin read `.##` directly (#454).
- **Breaking: Withness returns a native boolean.** Immediate containment by
  identity now answers `<>` or `()`, replacing `[[]]` or `[]` (#454).
- **The bundled `hc/modules.hc` tutorial is removed.** Import documentation
  lives in `doc/LANGUAGE.md`; reading `'./hc/modules.hc'` now answers
  `$!.resource-absent` (#454).

## v0.32.1 2026-10-28

- **Spin's N is typed as a count.** `x.spin N` now binds N as `.n <~~1>`, the
  count type, so a non-count N — a fraction `1/2`, a float `2.5`, a negative
  `-1`, a string `“3”` — is refused with a native `$!.type-error` instead of
  being hidden behind a division-by-zero. A count N=0 still passes the type and
  is the native `$!.division-by-zero`, and `(5,2).spin 3` is `1` (#449, #447).

## v0.32.0 2026-10-28

- **A Figure has a Spin.** `x.spin N` answers the signed alternating sum of the
  Sizes of x's immediate children, `Size(F₁) − Size(F₂) + Size(F₃) − …`, divided
  by a positive resolution N, as an exact FrameRational in revolutions. It folds
  the same readings Gap does and keeps the sign Gap drops, so `(2,5)` reads
  `−3/4` and `(5,2)` reads `3/4` at N=4, and Gap stays `|Spin × N|`. A
  non-positive N is the native `$!.division-by-zero`. A zero Spin is an
  observation, not a claim that a Walk is closed (#447).

## v0.31.0 2026-10-28

- **A Figure has a Gap.** `x.gap()` answers the absolute value of the
  alternating sum of the Sizes of x's immediate children,
  `|Size(F₁) − Size(F₂) + Size(F₃) − …|`, as a FrameCount. The empty Figure has
  Gap `0`, and children of Sizes 2, 5 and 3 have Gap `0`. A zero Gap is an
  observation, not a claim that a Walk is closed (#445).

## v0.30.0 2026-10-26

- **A comma in a closure body collects, as everywhere else.** Terms separated by
  `,`, or by a newline, are one expression whose value is the group of their
  values, so `{3, 4} ()` is `(3, 4)`, as `3, 4` is at top level. It was `12`,
  the terms juxtaposed. Likewise `[1, 2] & {_, 0}` is `[(1, 0), (2, 0)]`. `;`
  still sequences, and the group's declarations land in the call's frame, so
  `{.a 1, .b 2; a + b} ()` is still `3` (#443, `spec/a16`).
- **A file can be read as a closure, without running it.** `'./f.hc' | {}`
  answers the file's source as an unevaluated closure. Nothing in it runs, and
  no import in it is read, until it is called. Walking it shows its syntax
  exactly as the same text written in braces would show it, and calling it
  answers the group of its lines' values (#443, `spec/a18`).

## v0.29.1 2026-10-26

- **A named import's alias of a caller binding is refused.** The module reads
  its caller through a read-only view, and `@a 5` aimed at the caller's `a`
  answered `5` while writing nothing anywhere. It now answers
  `$!.read-only-scope @a`, so the import fails visibly. A local import,
  `. <- …`, still writes the caller's binding (#441).

## v0.29.0 2026-10-25

- **A fold resumes a walk where its closure was bound.** A walk is evaluation
  stopped before each term's last step, so each atom now holds the scope its
  closure was bound in, and `|` finishes the evaluation there:
  `({f o.x} & {_}) | ()` finds `f` and `o` as `{f o.x} | ()` does. The receiver
  still comes first, declarations land in a fresh frame, and atoms walked from
  two closures each resume in their own scope, never the fold's. A resumed alias
  that would write the closure's scope is refused, `$!.resumed-write`
  (`spec/a17`).
- **A walk discloses what its closure names, read-only.** Resuming a word reads
  the value its name is bound to, even one the closure never returns:
  `.s 42; .f {.k s; 0}; [((f & {_}) .1)] | ()` is `42` (`spec/a17` §4).

## v0.28.0 2026-10-25

- **A source aggregate walks and prints as a body.** A group or array written in
  a closure body walked to its values' positions only, dropping its `;`
  statements, and printed each statement in parentheses. It now walks as the
  closure does, with `;` and `,` kept and its names bound, and prints as
  written: `.f {.a 1; (.a 2; a)}` walks its group to `[.a, 2, ;, a]` and prints
  `{ .a 1; (.a 2; a) }` (`spec/a16`). An evaluated aggregate is unchanged.

## v0.27.0 2026-10-25

- **The Concrete Semantics Graph.** The parser no longer emits its `FrameBind`
  and one-term `FrameExpr` wrappers, which did nothing at evaluation but printed
  as `((+))` and doubled the depth of every walk. Terms that abut, as `o.x` in
  `f o.x`, stay one tight expression, since they bind before `f` applies
  (`spec/a16`).
- **An aggregate literal's own declarations are searched first.** A name a group
  or array literal declared read the enclosing binding when one existed:
  `.gb 1; (.gb 2; gb)` was `(.gb 2; 1)` and is now `(.gb 2; 2)`, as spec 7 §2
  orders. A named import evaluated during a construction keeps seeing the file
  first (#391).
- **A walk keeps every distinction.** `,` between terms is an atom, as `;` is; a
  tight expression is one atom that walks in turn; and a name inside a group or
  array written in a body keeps its binding for `===`. So
  `{.a 1; a + 2, b} & {“” _}` is `[“.a”, “1”, “;”, “a”, “+”, “2”, “,”, “b”]` and
  re-reads by a fold as written.
- **A closure prints as it was written.** `“” {.a 1; a + 2, b}` is
  `“{ .a 1; a + 2, b }”`, with `;` and `,` kept and a tight expression in
  parentheses, `“{ f (o .x) }”`, so printed closures read back.

## v0.26.2 2026-10-25

- **A declaration's echo renders when printed, not when declared.** Building a
  Figure of 16,384 children spelled out every child at declaration, methods
  included, which was most of its 1.7 s. It now takes 6 ms, and so does any
  program declaring large values inside closures (#435).
- **Figures count, and never compute.** Cells answers the children themselves
  when every child is a cell, and Multiplication counts the cells and constructs
  `n [y]`. Every observer answers as before; Size of a 16,384-unit row drops
  from 5.8 s to 8 ms (#435).

## v0.26.1 2026-10-25

- **A method walks as its closure.** `(E.size) & {“” _}` is
  `[“_^”, “.mul”, “U”]`, and `|` over a method calls it against its receiver
  (#429).
- **Figures: Size is Multiplication by the unit** and Tally multiplication is
  Multiplication of a Manyness, so Multiplication holds the module's only zero
  guard; Withness filters with `&|`.

## v0.26.0 2026-10-25

- **A key can be kept in a variable.** `.o [.x 5]; .k .x; o k` is `5`; it was
  `$!.name-missing x`, because the pending declaration was the receiver `.x`
  read from. `“” .x` is `“.x”` (#429).
- **`=` compares names and `===` compares bindings.** A walked `x`, a walked
  `.x` and a written `.x` are `=`; two walked names are `===` when they resolve
  to the same declaration, so `{.a 1; {.a 2; a}}` keeps its inner and outer `a`
  apart (#429).

## v0.25.0 2026-10-25

- **A closure walks as its atoms.** `{4 + 5} & {_}` is `[4, +, 5]`, unevaluated,
  with declarations and `;` kept, and `{4 + 5}.#` is `3` rather than calling the
  closure. A walked symbol is a word that never resolves, however it is carried
  (#429, `spec/a15`).
- **Folding a walk runs it.** `|` over a closure calls it with the receiver, and
  `|` over a stream holding walked words re-reads it as a closure, so
  `{x * y} | (.x 6, .y 7)` is `42` and `{…} | (args)` is `{…} (args)` (#429).

## v0.24.3 2026-10-24

- **A file run frees its call scopes.** A declaration's echo held its scope
  through a `WeakRef`, which the host keeps alive until its job ends, so every
  closure call's scope lived until the program exited, about 1.4 KB per call. A
  200,000-call program that ran out of a 1 GB heap now peaks at 185 MB (#426).

## v0.24.2 2026-10-24

- **A closure evaluates a group body on every call.** A parenthesised group in a
  closure or block body was evaluated in place by the first call, so every later
  call answered that first value and the closure printed it as its body.
  `.f {(.a _; .b (a + 1);)}; [f 1, f 2]` is now
  `[(.a 1; .b 2;), (.a 2; .b 3;)]`, as the bracket form already was, and
  `[1, 2] & {(_, _)}` is `[(1, 1), (2, 2)]` (#404).

## v0.24.1 2026-10-24

- **A closure keeps its scope wherever it is read.** Reading a bound closure
  through a name re-parented it to the read site, so a closure handed to another
  closure resolved its free names in the reader's call, and a closure factory
  nested one level too many with no error. With
  `.Mk {.lower _; {[“level”, lower _]}}; .L0 {“base”};`, `(Mk (Mk L0)) 7` is now
  `[“level”, [“level”, “base”]]` rather than three levels deep (#424).

## v0.24.0 2026-10-23

- **Splice operator `&|`.** `xs &| f` applies each element as `&` does and
  splices the answers into one fresh array: each answer contributes its
  elements, in order and shared, anything that is not an aggregate is one
  element, and nil contributes nothing. So `[[1], [2, 3]] &| {_}` is
  `[1, 2, 3]`, and `[1, 2, 3, 4] &| {(_ = 2) ? {__}}` filters to `[2]` (#422).
- **Breaking: Figures construct and never count.** `x.cells()` answers the cells
  of x themselves, spliced into one array, rather than a bracket tree of `1`s,
  so `(x.cells()).#` replaces `(x.cells()).##`. `x.size()` is
  `Figure (x.cells() & {U})`, `x.mul y` is `Figure (x.cells() & {y})`,
  `x.size_mul y` sizes a constructed Figure, and `x.size_equivalent y` compares
  two Sizes. The Size of a Figure with no cells is a new Figure equal to `Z`
  rather than `Z` itself, and no observer has a size limit. Sizes are as fast as
  counting was (#422).

## v0.23.2 2026-10-23

- **An argument is never written in place.** `_` reads an aggregate as a name
  does, and repetition applies through its operand, so a map block applying its
  element collects onto a copy: with `.xs [[1], [2]]`, `xs & {_ 9}` leaves `xs`
  as `[[1], [2]]`. A class that declares `apply_` repeats on a copy, so `3 a` no
  longer writes `a`. Only a fresh literal or a reduce's own accumulator is
  written in place (#420).
- **Figure application is a functional update.** `x y` is the mutating method
  `apply_`, so it still answers a new Figure and leaves x alone, but a join
  `ys | x` copies x once and appends in place after that: 512 units join in 0.15
  s rather than 17 s (#420).

## v0.23.1 2026-10-23

- **A map keeps its answers apart when its receiver is a literal aggregate.**
  `&` and `&&` apply each element to a fresh copy of the receiver, as through an
  immutable name, so `[1, 2] & [0]` is `[[0, 1], [0, 2]]` rather than one array
  `[0, 1, 2]` answered twice, and `[1, 2, 3] & []` is `[[1], [2], [3]]`. A
  reduce still writes its fresh accumulator in place (#418).

## v0.23.0 2026-10-23

- **Breaking: in a method, `_^` is the receiver.** The caret count is still
  lexical, but the level that reaches the aggregate a method was written in now
  reads the receiver the call is bound to: `_^` from the method body, `_^^` from
  a block one level in. An inherited method reads the descendant, and a
  functional copy's methods read the copy, so chained updates such as
  `((Q.push_ 1).push_ 2)` keep every write. Unlike a bare name, `_^` still skips
  an argument that has the same field. The receiver keeps the authority the call
  was granted: a non-mutating method's `_^.bump_ ()` is a functional update, and
  a mutating method reached through an immutable name writes only its own copy,
  where both used to write the original. A closure written outside an aggregate
  and stored as its method now reaches that aggregate through `_^`; bind an
  outer value where the closure is written to read it instead (#416).
- **A method read by dot from a value no name holds is bound to it.**
  `[.^ Base; .x 2].get()` and `(Q.push_ 1).push_ 2` bind their method to that
  value immutably, as a name would, instead of running it unbound (#416).

## v0.22.0 2026-10-23

- **Breaking: repeating an aggregate concatenates its elements.** `n x` for an
  array, group or schema answers a fresh aggregate of the same kind holding x's
  properties once and its elements n times (every term, for a schema), shared
  rather than copied: `3 [1, 2]` is `[1, 2, 1, 2, 1, 2]`, `0 [1, 2]` is `[]` and
  `0 (1, 2)` is nil. It used to apply x to itself, so `3 [1]` held its own array
  twice and `3 xs` wrote the array named `xs`. The answer holds at most
  1,000,000 elements, refused with `$!.repetition-size 1000000` as repeated text
  is, instead of the 65,536-application bound. Text, closures, and a class that
  declares `apply`, a Figure among them, repeat as before (#414).
- **Size, `mul` and `size_mul` build from a native count.** Each counts cells
  with `x.cells()` and `.##` and builds its Figure by repetition,
  `Figure (n [U])`, or `Figure (n [y])` for `mul`, so every answer and every
  identity is as before, and building and sizing a 256-cell Figure takes about
  0.7 s rather than 12 s. A count above 1,000,000 answers
  `$!.repetition-size 1000000` (#414).
- **Breaking: `Figures.Tally` is removed.** Nothing in the class uses it. Two
  tallies add as the Size of a Figure holding both, `(Figure [x, y]).size()`,
  and a list of them as `(xs | (Figure [Z, Z])).size()`, which is also right for
  an empty list and a lone `Z`. `(Figure [Z]).size()` alone is one cell, because
  `Figure [Z]` has the form of `U` (#414).

## v0.21.2 2026-10-21

- **`x.size_mul Z` is `Z` for every Figure.** A Figure with exactly one child,
  `U` among them, answered a one-cell tally, because one row of nothing,
  `Figure [Z]`, has the form of `U` and counts as a cell. `x.size_mul y` now
  answers `Z` when y is `Z`, as `x.mul y` already did, so Size takes `mul` to
  `size_mul` at a zero factor too (#413).
- **`x.cells()` reads a Figure's Size as a natural number.** It answers the
  bracket tree of x with `1` in place of each cell, so its leaf count `.##` is
  the Size as a `FrameCount`: `(Figure [U, Figure [U, U]]).cells()` is
  `[1, [1, 1]]`, whose `.##` is `3`. Like `x.form()`, it answers a plain bracket
  tree rather than a Figure, and every Figure's full spelling now includes it
  (#413).
- **`size_equivalent` counts instead of joining tallies.** `x.size_equivalent y`
  now compares `(x.cells()).##` with `(y.cells()).##` rather than the two Sizes,
  so it gives the same answers 3 to 5 times faster on the module's example
  Figures (#413).

## v0.21.1 2026-10-19

- **Size operators `.#` and `.##`.** `.#` answers an aggregate's element count
  and `.##` its leaves at any depth, each a `FrameCount`: `[[a, b], [c]]` is `2`
  and `3`. Neither counts a property, a count is its own size, any other value
  answers nil, and `.##` on an aggregate that contains itself is
  `$!.cyclic-aggregate .##`. `#` still begins a comment everywhere else (#411).

## v0.21.0 2026-10-19

- **Breaking: nonnegative integer literals are `FrameCount`.** `0`, `1234567890`
  and `+5` are counts, the new root of the ladder
  `FrameCount → FrameInt → FrameDecimal → FrameRational → FrameNumber`; `+`,
  `*`, `%%` and nonnegative `**` keep a count, while `-`, unary `-` and negative
  literals give `FrameInt` and `/` gives a ratio (or `FrameInt` when whole).
  Values print the same and `2 = (5 - 3)` holds, but `==`, `===` and `~~`
  compare exact types, so `2 == (5 - 3)` is now nil (#407).

## v0.20.3 2026-10-19

- **Breaking: the package ships `hc/`.** Every `.hc` file in the top-level `hc/`
  folder, the testdocs and Figures alike, is bundled with the package and served
  read-only at the same path, so a session includes one with `<-`:
  `Figures <- './hc/figures.hc'`. `'./modules/figures.hc'` is gone, with no
  alias. The testdocs moved there from `cli/hc/` (#405).
- **Breaking: importing a testdoc skips its examples.** `<-` drops every line
  that begins with a semicolon and a space outside prose, an example line, so a
  testdoc imports its code alone: an example that fails on purpose no longer
  fails the import, and an example's names are no longer bound. Figures now
  declares `A`, `B`, `Z` and `U` in code; its example family (`C` through `G`)
  is no longer importable (#405).

## v0.20.2 2026-10-17

- **Breaking: Figures is a class.** `Figure [c, …]` answers a fresh object
  holding its `children` and declaring Manyness, Size, `mul`, `size_mul`,
  `size_equivalent`, `sameform`, `sameness` and Withness as methods, each
  answering a Figure (#395): `many x` → `x.many()`, `size x` → `x.size()`,
  `figure_add [x, y]` → `Figure [x, y]`, `cat [x, y]` → `y.children | x`,
  `figure_mul [x, y]` → `x.mul y`, `withness [.parent P; .figs [f…];]` →
  `P.withness [f…]`, `xs | Tally` → `xs | (Tally Z)`, `x .0` → `x.children .0`.
  A Figure prints with its methods and equals other Figures, not the bracket of
  its children; `x.form()` answers that bracket tree, and `“” x` spells it, so a
  Figure interpolates as `[[], [[]]]` (#398). Applying a Figure appends a child,
  so `xs | (Figure [])` constructs. `Figure (x)` with a Figure x answers an
  empty Figure: write `Figure [x]`. `absent`, `cat`, `figure_add` and
  `figure_mul` are removed, with no aliases. Programs written against v0.20.1's
  Figures, including explore 017.09's, run unchanged on hclang 0.20.1; port them
  with the mapping above.
- **Breaking: a method's free names are lexical.** A method reads and writes
  free names where it was written, never through the path its receiver was
  reached by, so a scope that rebinds one of them no longer captures it (#400,
  #382 H11). `left.shared.read()` now reads the `lexical` visible where `read`
  was written, not `left`'s, and `o.k` misses when `o` has no `k` instead of
  finding a `k` beside `o`. This overrides #347's contextual lookup.
- **`.N` indexes elements.** A declared property no longer shifts an index:
  `[.k 1; 4, 5] .0` is `4`, not the `.k` declaration.
- **Multi-line aggregates read alike everywhere.** A line break inside an open
  bracket ends a term, as LANGUAGE.md says, in the CLI and testdoc as it already
  did on import. `[.k 1;` / `.m 2;` / `4]` was `[.k 1; [.m 2;], [4]]` there.
- **A closure reads only its argument's own properties.** Names now reach an
  argument's own and inherited properties but never the scope that built it
  (spec 7), and a block inside a method reads the method's locals ahead of the
  caller's bindings. Each had let a caller's names leak into a method (#382
  H11).
- **A functional update copies only what it writes.** A mutating method reached
  through an immutable handle copied every aggregate its receiver held; it now
  copies the receiver and then the path down to each write, so anything the call
  never writes keeps its identity in the result (#401). The original is still
  untouched at any depth. The result shares its unwritten members with the
  original, so an in-place write through a mutable name reaches both.
- **A class can declare how text spells its instances.** Text that receives an
  aggregate declaring `toText` contributes that method's answer, so
  `“at ” (Pair [3, 5])` can read `“at (3, 5)”` instead of spelling every field
  and method. Without one, text contributes the spelling as before, and the
  printer always shows the spelling (#398).
- **Experiment: the classical Cayley–Dickson lane runs in HC.**
  `experiments/017-classical-cd/` builds the sign tables of the 1-, 2-, 4-, 8-
  and 16-dimensional algebras from w₀ = 0 with the literal Dickson/Schafer
  doubling, checks each floor's lawful domain and K∘CD = S∘K on every triple,
  and searches the sedenion floor for positive-holonomy squares and two-term
  zero divisors, with an independent dense-arithmetic oracle, mutation and
  causal controls, and a fail-closed driver. Research code: not shipped and not
  part of `test:all`. No runtime change was needed.

## v0.20.1 2026-10-13

- **Figures is a standard module in every host.** The corpus moved to
  `lib/modules/figures.hc`, and `Figures <- './modules/figures.hc'` imports it
  in the CLI, the compiled binary, the npm package, `HCLang`, and the offline
  web playground, including after `reset()`. The module is served read-only
  through a `ResourceMapStore` overlay compiled into the program, so writing it
  is refused and no other path, scheme, or permission widens.
  `cli/hc/modules.hc` is the importing testdoc.
- **Named imports curry operators with their own operand.** On v0.20.0,
  `.n 1; [n = 1, n = n]` inside a named import answered `[(), ()]`, and
  importing Figures by name overflowed the stack.

## v0.20.0 2026-10-12

- **Resources can supply HC source directly.** `. <- 'resource'` evaluates fresh
  source in the exact current scope and retains completed local forms before a
  failure. `name <- 'resource'` evaluates in a fresh child with complete
  ordered, live read-only caller value and schema lookup, then replaces `name`
  only after full success; any read, parse, evaluation, or setter failure
  preserves its prior binding or absence. Imported arrays and closures may span
  logical lines, malformed physical EOF still fails, and recursive self or
  mutual imports return `$!.resource-import-cycle` instead of overflowing.

## v0.19.0 2026-10-11

- **Breaking: an empty reduce answers the receiver it started from.** `[] | []`
  is `[]`, `[] | “”` is `“”`, `[] | 1` is `1`, and an empty resource read
  answers empty text or an empty array instead of nil, as every seeded fold
  does. This keeps a reduce compositional, so `(xs ++ ys) | s` is
  `ys | (xs | s)` even when `xs` is empty. Code that tested for nil to detect an
  empty source should compare with the seed instead.
- **Withness answers correctly at its empty edges.** No Figure is with an empty
  parent, and asking about no Figures answers yes; both were inverted while an
  empty collect answered nil.
- **Manyness counts as a tally**, one mark per immediate child in the same units
  as Size, and the Figure corpus no longer needs `rest` or a fallback for an
  empty Figure.

## v0.18.0 2026-10-11

- **A class can declare how applying it accumulates.** An aggregate with a
  method named `apply`, or `apply_` when it writes, is applied by calling that
  method, so `([1, 2, 4] | (Summer 0)) .total` sums with an ordinary class. An
  immutable name updates a copy, a mutable one fills in place, a step answering
  nil keeps the receiver, and a top-level `apply` never changes how the
  interpreter collects its output (#375).
- **A copy of an aggregate holds its own declarations.** A functional update,
  such as `p.set_ 2` through an immutable name, and a collect through a name no
  longer print the original's declarations a second time or iterate them as
  elements, so the copy equals the same value written out.
- **The Figure corpus now plays in tally form.** Size answers a row of units,
  computed as one fold over the children, so it is idempotent. The Fano
  incidence checks are generated 7×7 tables, and their equality is the plane's
  self-duality.

## v0.17.1 2026-10-11

- **A name bound to an array now applies like the array.** `xs 3` collects into
  a fresh copy of `xs` instead of answering `3`, and a named array seed starts a
  reduce as its literal does instead of being skipped, so `[3, 4] | xs`
  concatenates. The name itself is never written, and the elements keep their
  identity (#386).

- **The executable Figure model now derives recursive Size without host
  numbers.** Its empty Figure is zero, a Figure shaped like `[[]]` is one, and
  every other Figure sums its children's Figure-valued Sizes, so nested cell
  complexes compose, including two Size-4 children producing Size 8. Size reads
  only form, so equal-looking Figures always have equal Size.
- **Size-equivalence classes of finite Figures now have executable commutative
  semiring witnesses.** Figure-valued addition and recursive row multiplication
  preserve Size, including a 2×3 rectangle, with both identities, both
  associativities, both commutativities, both distributive laws, and zero
  annihilation checked in HC.
- **The same Figure constructor now hosts an executable Fano incidence
  arrangement carried by reuse alone.** Seven originals of identical form make
  seven triples of identical form, and identity-based Withness recovers the
  pattern, with all 21 original pairs, all 21 triple pairs, and all four
  no-three subsets checked exhaustively.

## v0.17.0 2026-10-11

- **Equality is a ladder, each rung strictly stronger than the last.** `=` asks
  for the same value, `==` for the same value and the same type at every node,
  and `===` for the same frame. An aggregate compares its visible properties and
  elements, so `[3] = [3.0]` holds while `[3] == [3.0]` does not, and spelling
  no longer matters: `0123 == 123` holds. `===` compares aggregates by identity
  through any handle, so a reused Figure and an equal-looking construction are
  finally distinguishable; an atom owns no identity, so for numbers and text
  `===` is `==`. The old planes are gone: `===` no longer compares metadata
  alone, so `3 === 4` is nil (#358, #382).
- **`:` answers its left operand when it is not nil.** `“value” : {“else”}`
  answers `“value”`, and only nil calls the fallback, so `c ? t : e` now answers
  `t` instead of nil. A taken branch that itself answers nil still falls through
  to `e`; box such a branch as `c ? {[t]} : {[e]}` and take `.0`. Programs that
  used `x : {…}` to drop truthy values must now box instead (#382).
- **A closure no longer writes onto an argument passed by a plain name.**
  `{.key 113} base` binds `key` in the call's own frame and leaves `base` alone,
  exactly as it already did for a literal argument. Writing through requires a
  name declared mutable, `.base_ […]`, as the effect marker says. This also
  stops a map from writing onto reused children (#382).

## v0.16.0 2026-09-12

- **Only declared environment variables reach `$$`.** A curated dictionary of
  standard UNIX and open-source variables replaces the wholesale
  `Deno.env.toObject()`, and the harness now reads one declared name at a time.
  A variable outside the dictionary is absent rather than refused, so
  `$$.SECRET` answers exactly what a typo answers and there is nothing to probe
  a host with. The dictionary is the bound, not the `--allow-env` flag (#366).
- **A resource scheme is dispatched through a handler table, and a scheme with
  no entry is an empty slot.** `'https://…'` still refuses, now because nothing
  is bound to `https` rather than because schemes are unimplemented, and the
  refusal is decided by a table read with no host call. Presence of a scheme is
  the whole discriminator: a colon inside a path stays an ordinary path
  character (#367).
- A handler is a harness value with no HC spelling that installs, replaces, or
  enumerates one, and table composition only ever narrows — a nested harness's
  schemes are a subset of its parent's by construction. Swapping live for
  simulated, or for a deterministic fixture, is swapping one entry, with the
  program byte-identical across all three (#367).
- **`%…%` ships as instants and durations.** An instant is offset-bearing and a
  bare date is the start of that UTC day; a civil time with no offset is
  refused, because it cannot become an instant without tzdata. A duration is
  fixed-length, so `%P1Y%` and `%P1M%` are refused rather than given a calendar
  meaning. Both render canonically, so `%2026-08-21T08:30:00-07:00%` answers
  `%2026-08-21T15:30:00Z%` and output re-reads as the same value (#369).
- The algebra between them is enforced from one dimensional table rather than
  per operator: instant minus instant is a duration, instant plus duration is an
  instant, duration times a number is a duration from either side, duration over
  duration is a plain number, and instant plus instant is a type error. Values
  are exact nanoseconds, so a scaling that would not land on a whole nanosecond
  answers `$!.time-inexact` instead of rounding, and arithmetic leaving the year
  range a literal accepts answers `$!.time-range` rather than a spelling that
  would not read back (#369).
- **`%%` keeps its meaning as Modulo, and there is no empty time literal.** The
  doubled delimiter belongs to an operator that already had behavior, unlike the
  unused `"""` spelling a03 claimed, and a literal with no body would name
  nothing (#369).
- **`now` is a grant, spelled `'clock:now'`, with no ambient name.** Reading it
  answers one instant and writing it is refused. Real, frozen, and scripted
  clocks are three table entries rather than three modes, so a pinned clock
  makes `%2026-08-21T00:00:00Z%` a legitimate expectation, and a time budget is
  a duration plus a clock whose exhaustion is the clock refusing (#370).
- **The CLI no longer runs with `-A`.** The `hc` and `build` tasks take only the
  read, write, and env authority the harness needs, with `--deny-run` and
  `--deny-ffi` as a hard floor, since either one would void every path scope the
  root binding enforces. Those flags are a derived artifact of one harness and
  never the security model, which `cli/CLAUDE.md` now records (#371).
- Library API: `FrameDateTime`, `FrameDuration`, `ResourceHandlers`,
  `StoreHandler`, `dimensionalResult`, and the `Clock` family are exported;
  `FrameResource.root` takes an optional handler table; and `FrameNumeric` gains
  `exactRatio`, so a value outside the promotion ladder can scale exactly (#367,
  #369, #370).

## v0.15.1 2026-09-11

- Restore the current `hclang` CLI to npm: `npx hclang@latest` now runs the
  Node.js 22+ build without Deno, for both the interactive REPL and HC files.
  Every release builds, packs, and exercises that exact artifact through `npx`
  before publishing it under the existing version gate (#364).
- Run every successful CLI and doctest baseline through the same evaluator
  factory users receive, including isolated file scopes, host bindings, and the
  resource root; captured output is now the harness's only deliberate difference
  (#373).

## v0.15.0 2026-09-11

- **Breaking: `|` and `&` have swapped roles.** `|` now reduces and `&` now
  maps, where v0.14.x had `|` map and `&` reduce. Existing iteration expressions
  keep parsing and mean something else, so they must be re-read rather than
  trusted. `cli/hc/apply-tutorial.md` teaches the model and `cli/hc/apply.hc`
  pins each decision to an executable expectation (#368).
- A reduce threads: each element is applied to the value the last step answered,
  so what you start from is the combining rule and no operator carries one. Text
  joins, an aggregate collects, a numeric multiplies, and any receiver that
  answers itself accumulates. `[1, 2, 3] | “”` is `“123”`, `| []` is
  `[1, 2, 3]`, and `| 1` is `6`. A closure threads too, and is spent after one
  element rather than refused (#368).
- A map applies each element on its own and keeps the answers apart, with no
  index in the dot parameter. Use a doubled operator when you need the address
  (#368).
- Bind `||`, and give both doubled operators one stream: every visible property
  in declaration order, then every element by index, each arriving as a
  `[key, value]` tuple whose key is the symbol that addresses the member.
  Project with `_ .0` and `_ .1`. The tuple is an iteration argument only; no
  pair is stored, and folding tuples back does not rebuild the value they came
  from (#368).
- An empty source reduces to nil whatever it started from, and maps to an empty
  array (#368).
- **Reading a resource is a reduce over characters**, replacing v0.14.0's single
  whole-content element. Nothing about the reading is a property of the source:
  `'./out.txt' | “”` answers the whole content, `| []` answers the characters
  apart, and `&& {_}` answers indexed characters. A resource's URI components
  stay readable by name and never appear in the stream, because they describe
  the reference the value is rather than contents it holds (#368).
- Reading an empty location answers nil, which stays distinguishable from an
  absent one: absent is a refusal, empty is not a failure (#368).
- A refusal reaching a receiver mid-stream is collected by an aggregate and
  consumed by nothing else, so a read that fails cannot answer as though it
  succeeded (#368).
- Properties are not elements. A declaration is not iterated, so
  `[.meta 1; 2, 3] & {_}` answers `[2, 3]` and a value whose contents are all
  properties has nothing to iterate. Anything which is not an aggregate is a
  single element, so text still does not enumerate its characters (#368).
- A symbol in value position now prints its dot, so canonical output re-reads as
  the same symbol rather than as a name lookup: `.literal` answers `.literal`,
  and a tuple key prints `.meta`. A symbol still awaiting lookup prints as
  written, so `{a + b}` is unchanged (#368).
- **Canonical rendering puts properties first, then elements** — the same order
  the doubled operators iterate — and a declaration prints once, from the
  property plane it wrote, instead of also as a data-plane echo. `[.a 1; a, 2]`
  now renders `[.a 1; 1, 2]` rather than `[(.a 1); 1, 2, .a 1;]`, so canonical
  output re-reads as the same value instead of declaring `.a` twice. A
  declaration into an enclosing scope still prints its echo, because there the
  echo is the only record of it (#368).
- Declaring a numeric property is refused as `$!.numeric-key`, because `.0`
  already addresses the first element, and the literal answers that refusal
  rather than holding it as a failed statement: a key that collides with the
  aggregate's own addressing leaves nothing well-formed to hand back. A refused
  _write_ — a schema mismatch, a constant, a visibility grade — is unchanged,
  and still leaves a value you can inspect with that one write undone (#368).
- Library API: `Frame.elements` is the enumerable protocol and `Frame.reduce`
  folds it into a supplied receiver; `Frame.asArray` keeps structural access to
  an aggregate's own terms and no longer performs a resource read.
  `FrameString.reduce` is renamed `FrameString.scanInto`, which is what it
  always was — the sigilizer fold (#368).

## v0.14.0 2026-09-09

- Make `'…'` the resource. When a root binding is reachable in the invocation
  context, a resource identifier evaluates to a resource frame extending it:
  applying it writes, and `|` and `&` read. There is no new I/O primitive and no
  separate resolver frame, and path extension is attenuation because a longer
  reference names a location inside the root by construction. With no root
  binding reachable, `'…'` still evaluates to itself and stays powerless (#348).
- A write answers with the count of characters written rather than with the
  receiver, so a refusal cannot hide inside a successful-looking result. A write
  replaces. A read yields one string holding the whole content; typing the
  element is still to come (#348).
- Refuse anything that could leave the root, deterministically and before any
  host call: `..` in any position, `\`, control characters, malformed
  percent-escapes, escapes decoding to `.`, `/`, or `\`, a query, a fragment, an
  authority, and any scheme. Each is a `$!.resource-…` value that flows back
  through ordinary evaluation rather than an exception. `./`, `/`, and a bare
  path name the same location, since there is no ambient working directory
  (#348).
- Re-verify containment against the resolved location, so a symlink inside the
  root cannot serve bytes from outside it. A write to a symlinked ancestor is
  refused before any directory is created (#348).
- Give the Deno CLI a root binding at a fresh temp directory, created on first
  use, and give an `HCLang` session an in-memory one that `reset()` replaces.
  Both are reachable from HC source as `$$.root`, which prints as `'.'` and
  never as the host location behind it (#348).

## v0.13.0 2026-09-07

- Add typed numbers: an alphabetic property on an exact decimal is now an inert
  quantity carrying that magnitude and an opaque unit spelling, so `9.8.m` and
  `0.10.USD` render as written and compare structurally against the same unit at
  the same value. Nothing composes arithmetically, so every operator is a domain
  error even when both operands share a unit. Only decimals receive the segment,
  so a count is written `100.0.kg` and a decimal can no longer carry a named
  method (#362).
- Spell composite units by extending the segment: a segment is letters plus an
  optional integer exponent signed with a hyphen, and further segments absorb,
  so `9.8.m2` is an area and `9.8.kg.m.s-2` is a force. Nothing is validated or
  canonicalized, so `9.8.m.s-1`, `9.8.s-1.m`, and `9.8.m2` are three distinct
  quantities, the same concession the language already makes by holding
  `1000.0.m = 1.0.km` false. `9.8.m.5`, `9.8.m.2s`, and `9.8.m.s_1` remain
  missing names (#362).
- **Breaking:** Stop resolving a name through the numeric receiver a dotted
  numeric value was read from, so `9.8.5.name` and `9.8.m.name` report
  `$!.name-missing` instead of reaching the receiver or the enclosing scope.
  Built-in operators are unaffected (#362).

## v0.12.0 2026-09-06

- **Breaking:** Replace host-number arithmetic with an exact numeric tower of
  arbitrary-precision integers, scaled decimals, reduced rationals, and inexact
  numbers. Integer and rational divisors preserve exact results, decimal
  divisors produce inexact numbers, `%%` accepts integers only and now floors,
  and `=` compares numeric value across every rung (#355).
- **Breaking:** Make dotted chains such as `1.408.055.1212` inert
  spelling-preserving sequences: they now compare equal to themselves instead of
  through `NaN`, and reject arithmetic, ordering, signs, and repetition with
  stable domain errors (#355).
- Bound integer repetition counts and repeated text output, plus exact
  exponentiation, with stable domain, zero, and range errors instead of host
  exceptions or unbounded allocation (#355).
- Read host and CLI values as exact integers when every character is a decimal
  digit and as text otherwise, so `$$` names no longer arrive as `NaN`-backed
  numbers (#355).
- **Breaking:** Parse `0` and zero-led decimal chains such as `0.5` as numeric
  values rather than blobs; explicit `0b`, `0o`, and `0x` literals remain blobs.
  Leading zeros are preserved, so `0123 = 123` holds while `0123 == 123` does
  not (#356).
- Add unary `-` for numeric values, including normalized double negation, while
  a signed sequence reports a stable domain error (#357).

## v0.11.2 2026-08-21

- **Breaking:** Define `$` as the current file/module namespace and `$$` as a
  host namespace whose bindings cannot be replaced by HC source. Host values
  passed to `evaluate`/`execute`, including CLI environment variables, must now
  be read explicitly as `$$.name`; bare names no longer depend on ambient host
  state. Anchored reads preserve ordinary private and protected visibility
  (#349).
- Give each CLI input file an isolated `$` namespace while retaining the same
  host-selected `$$` namespace across files (#349).
- Reject unsupported forms such as `$word`, `$<`, and `$$$` as lexical errors
  instead of consuming or restarting the expression (#349).
- Reserve `$` wherever the preceding character continues an identifier, so an
  anchor abutting a symbol, number, blob, alias, name, argument, or hyphen is a
  lexical error: `name$`, `1$`, `0b101$`, `@ctl$`, `.set$`, `_$`, and `-$` all
  fail alike. Every other operator and sigil ends a token without continuing an
  identifier, so `+$`, `<=$`, `@$`, `.$`, `.+$`, and `_^$` stay legal (#349).
- Update the bundled VS Code grammar to distinguish `$` file anchors from `$$`
  host anchors and to mark every rejected dollar spelling as invalid, released
  as extension v0.2.1 (#349).

## v0.11.1 2026-08-21

- Stop symbol lookup from rewriting shared values' `up` links. Immutable values
  now use per-read lexical projections, while aggregates retain identity through
  contextual handles, so interleaved reads keep independent live contexts
  (#341).
- **Breaking:** Add a call-parameter ladder: `.` reads the current iterator
  parameter, `..` the enclosing call's parameter, and so on. A missing level now
  reports `$!.name-missing` instead of silently becoming an empty-name setter;
  bare `.` has no separate `this` meaning (#345).
- Run `cli/hc/format.hc` as an executable rendering corpus, with the stale `_^`
  expectation corrected and authoritative totals enforced by the CLI suite
  (#344).

## v0.11.0 2026-08-20

- **Breaking:** A mutating method is declared and called with a trailing
  underscore instead of a trailing colon: `.set_ {@value _;}` called as
  `counter_.set_ 2`. One marker now spells the whole effect axis, matching the
  mutable name it acts on. Rename every `method:` declaration and call site to
  `method_`. Unmigrated code fails at its call sites rather than misbehaving:
  `.set: {…}` declares nothing, because the statement applies if-else to a name
  the aggregate never binds, so `owner.set` reports `$!.name-missing` (#328).
- **Breaking:** A trailing underscore on a block-valued field now declares a
  mutating method, so a field that already carried one changes meaning even
  though its spelling did not. `.o [.f_ {41 + 1}; .g {f_()}]; o.g()` returned
  `42` and now returns the receiver, because a mutating method returns the frame
  it ran against. Such a field also gains receiver-write authority: a `@name`
  write that previously reported `$!.method-not-mutating` now lands on a
  discarded instance copy and is dropped without a diagnostic. Rename any
  block-valued field that is not meant to mutate its receiver (#328).
- **Breaking:** `:` is only the if-else operator, so a name ends at a colon with
  or without a space before it. `.mutator:x` used to lex as `.mutator:` followed
  by `x`, and now lexes as `.mutator`, `:`, `x` (#328).
- A mutating method reached through an immutable handle is still a functional
  update against an instance copy; only its spelling changed.
- `deno task bump --minor` reaches the bump script, and the script no longer
  assumes `deno` is on `PATH`, so a pinned or absolute-path toolchain cannot
  leave the tree bumped, uncommitted, and holding a stale lockfile.

## v0.10.5 2026-08-20

- **Breaking:** `_^` no longer reads the call's parameter. It now always means
  one enclosing lexical scope per caret, independent of how the closure was
  invoked, which also makes the enclosing scope reachable from an iterator block
  for the first time. Code using `_^` to read an iterator's index, key, or
  accumulator must use the bare name `.` instead, as in `[1, 2, 3] & { . + _ }`
  (#340).

## v0.10.4 2026-08-20

- Return direct errors and aggregates with immediate error elements from
  mutating methods, and stop sequenced bodies at the same shallow boundary while
  preserving nested errors as data (#338).

## v0.10.3 2026-08-20

- Give every evaluation named argument, parameter, receiver, and write-target
  roles, so repeated or interleaved closure calls preserve their captured scope
  without re-parenting shared closures or body items (#327, #329).
- Declare into a frame belonging to the call instead of into the argument, so
  `{.x _; x}` names its argument and a callee's declarations no longer appear on
  the caller's value.
- Return the last statement from a closure body, and end the sequence at the
  first statement that fails (#323).
- Build objects by returning an aggregate, as in `{[.X _; .getX {X}]}`: a
  closure's own declarations belong to that call and are not reachable through
  its result. `doc/GRAMMAR.md` covers the idiom.
- Print any frame reachable from itself as an identity instead of overflowing
  the host stack, so no source input can reach a `RangeError` while a value is
  being displayed (#337).
- Resolve `_^^` and deeper against enclosing lexical scopes rather than
  positions in a context list, which had no meaning past `_^`.
- Refuse `.^` inside a closure nested in a mutating method, reporting
  `$!.parent-not-declarable .^` where the re-parenting was previously dropped in
  silence.

## v0.10.2 2026-08-19

- Make `.^` the only parent-declaration spelling; old `._^` input follows
  ordinary name/operator tokenization with no compatibility alias or pointed
  diagnostic.
- Keep schema evaluation from leaking its context into later sibling lookups.
- Terminate cyclic scope and handle lookup while retaining global operator
  fallback.
- Let mutable derived methods update inherited declarations, while refusing a
  functional update that would write through a shared declared parent.
- Treat only decimal-digit array properties as positions, so metadata named
  `Infinity`, `1e3`, `0x10`, or the empty string remains accessible.
- Re-parent existing receivers with `.^ base` only from mutating methods,
  updating mutable receivers in place and immutable receivers as functional
  copies while preserving cycle rejection.
- Refuse receiver-targeted `@name` writes from non-mutating methods, while
  preserving in-place mutation through mutable handles and functional updates
  through immutable handles.
- Preserve receiver effects through built-in control-flow blocks evaluated in
  the active method and through bare sibling calls, while excluding unrelated
  named helpers, caller arguments, and shared inherited state from write
  authority.

## v0.10.1 2026-08-18

- Refuse a protected member reached through containment rather than inheritance,
  so a nested aggregate's method reading an enclosing frame's `_secret` reports
  `$!.is-protected` instead of returning the value.
- Declare an aggregate's parent as `.^ base`, which now inherits the parent's
  bindings; the parent is declarable only on the aggregate under construction.
- Report `$!.parent-not-declarable .^` for a parent declaration outside
  construction, such as in a method body, instead of exhausting the stack.

## v0.10.0 2026-08-17

- Read a document's characters without its fences through `.body`, as in
  `` `prose`.body `` returning `“prose”`. A document still evaluates to itself
  and still prints its fences verbatim.

## v0.9.4 2026-08-17

- Build the release artifact from the version the release job just published, so
  a version bump reaches its GitHub release with the `hcweb.html` asset instead
  of failing seconds after publishing. Deno's 24-hour dependency cooldown was
  rejecting our own new release, which is why both v0.9.2 and v0.9.3 reached JSR
  without producing a release.

## v0.9.3 2026-08-13

- Nest curly-quoted strings without an escape character, keeping balanced
  interior quotes as data and reporting an unmatched quote instead of silently
  truncating the string.
- Preserve blank logical lines inside every multi-line literal, so a string
  spelled `"""…"""` has the same value as the same body in `“ ”`.
- Accept `"` as the ASCII input spelling of a canonical string, where run length
  selects nesting depth: `""` is the empty string and `"""…"""` keeps interior
  `"` runs as content.
- Validate string schemas such as `<"red","green">`, which the ASCII quote makes
  expressible.
- Name external resources with inert `'…'` URI references that expose `scheme`,
  `authority`, `path`, `query`, and `fragment` while performing no network,
  filesystem, or registry access, and reject non-URI content as a lexical error.
- Treat prose inside a document fence as GFM, and keep `.adoc` support only as a
  compatibility shim.
- Highlight the new delimiters in the VS Code extension.

## v0.9.2 2026-08-13

- Ship the HC playground as a single self-contained `hcweb.html` release asset
  that runs offline from a local file with no server, install, or network
  access.
- Re-publish hcweb as an island package that loads hclang transitively from JSR
  without consumer-side dependency configuration, with a new `mount` entry.
- Restore accessible submit, history, reset, and recoverable error behavior,
  replacing the obsolete static fallback.

## v0.9.1 2026-08-13

- Resolve previously evaluated integer bindings as dynamic byte-string lengths
  while preserving exact payload boundaries, canonical numeric rendering, and
  recoverable diagnostics.
- Treat schemas and first-class runtime types as composable, evidence-producing
  matchers shared by binding validation, membership, and application, including
  direct-property and deterministic bit-capture matchers that preserve
  leading-zero widths.

## v0.9.0 2026-08-13

- Restore the BitScheme tutorial as a fully traversable executable specification
  with current conditional, map, reduce, and schema syntax.
- Re-baseline advanced capture, framebuffer, and RISC-V behavior as explicitly
  tracked aspirational examples instead of stale failing assertions.

## v0.8.9 2026-08-13

- Negate the `()` and `<>` boolean singletons with `.!`.
- Test membership in all, nil, enumerated schemas, and runtime types extracted
  with `~~`.
- Bind closure argument signatures with `^`, applying defaults, allowing extra
  properties, and reporting omitted required properties.
- Promote all nine boolean and type-operation white-paper examples to passing
  doctests.

## v0.8.8 2026-08-13

- Preserve live closure parent relationships so argument lookup, explicit parent
  lookup, and empty-argument fallback observe the current enclosing scope
  without granting implicit mutation authority.

## v0.8.7 2026-08-13

- Return the assigned value when reassigning variables and preserve it in the
  surrounding expression.
- Reject reassignment of uppercase constant names without changing their
  original value.
- Enforce protected and private visibility for owner, child, parent, and peer
  property reads and writes.
- Support shared mutable handles and trailing-colon mutating methods, including
  copy-on-write through immutable handles, implicit receiver returns, and
  propagated mutation errors.
- Construct singleton and class frames with ordinary aggregates and closures,
  including repeatable construction, source-level parent lookup, and cycle-safe
  inherited frame relationships.
- Keep environment-dependent module loading explicitly aspirational with a
  focused follow-up issue.

## v0.8.6 2026-08-12

- Compare frames independently across their whole value, data plane (`==`), and
  metadata plane (`===`).
- Map enumerable values with `|` and reduce them with `&`, including documented
  element and accumulator closure contexts.
- Promote the supported core frame-operator examples from unimplemented markers
  to passing white-paper doctests.

## v0.8.5 2026-08-12

- Compose numeric properties into decimal and phone-shaped values while
  preserving exact segment spelling and leading zeroes.
- Support leading unary `+` on numeric-property chains without changing binary
  addition.
- Evaluate dotted numeric comparisons `.<`, `.>`, `.<=`, and `.>=`, including
  `<>`/`()` truth results, while preserving raw schema delimiters.
- Make binary `?` and `:` call the selected right operand with `()`, with
  chained conditionals following ordinary left-to-right evaluation.
- Execute the four original HCSV/HCSON phone examples in the full white-paper
  doctest.

## v0.8.4 2026-08-12

- Route symbol-to-token recognition through a stateless Sigilizer and shared
  Frame-level Scan protocol (`scan()`/`finishInput()`), replacing lexer-specific
  boundary workarounds.
- Lex dot-led comparison names such as `.<`, `.>`, `.<=`, and `.>=` while
  preserving raw `<` and `>` as structural type delimiters.
- Restore fixed-length byte strings such as `\5\Hello`, including incremental
  input and exact payload boundaries.
- Report lexical failures for unterminated smart strings, invalid byte lengths,
  and byte payloads that end before their declared length.
- Validate blob continuation against the selected base instead of accepting
  base-64 digits in every blob literal.

## v0.8.3 2026-08-12

- Support document strings opened by any odd backtick run and closed by an equal
  run, preserving their fence length when rendered.
- Treat top-level even backtick runs as empty documents, preserve shorter runs
  inside documents, and reject interior runs longer than the opening fence.
- Preserve document fences across incremental input chunks and validate pending
  runs at EOF.
- Make doctest marker detection and UTF-8 file decoding chunk-independent, and
  suppress test summaries after lexical failure.
- Keep punctuation inside comments inert and allow void doctest statements
  without expected-output lines.
- Traverse the complete white paper as a deterministic doctest with
  non-executable examples retained as native AsciiDoc source blocks.

## v0.8.2 2026-08-10

- Account for every HCTest testdoc source/result pair, including malformed and
  unexpected EOF cases.
- Return a nonzero CLI status when HCTest testdocs fail.
- Support `$!.unimplemented` expectations and report complete HCTest fixture and
  assertion totals.

## v0.8.1 2026-08-10

- Support hyphens in identifiers.
- Support property access on array literals.

## v0.8.0 2026-08-09

- Upgrade development and CI to Deno 2.9.5.

## v0.7.6 2025-12-21

- **Type/Schema Tests**: Added comprehensive test coverage for schema validation
  - 33 total schema tests (was 2): 9 passing, 24 skipped as aspirational
  - ✅ Numeric schemas work: enumerations `<1,2,3>`, constants `<42>`
  - 📝 String schemas documented but not yet implemented (tests skipped with
    `.skip()`)
  - 📝 HLIR advanced types documented: `<i32>`, `<tensor<2x3xf32>>`, function
    signatures
  - Updated `testdoc.hc` with working schema examples
  - Added `spec/2-type-tests/` documenting findings and implementation
    recommendations

## v0.7.5 2025-12-14

- **Closure Improvements**: Significant improvements to closure semantics and
  evaluation
  - ✅ Fixed anonymous parameter `_` and multi-level `___` evaluation outside
    closures
  - ✅ Fixed parameter `^` access in closures and iterators
  - ✅ Closures now properly capture context and stay lazy until called
  - ✅ Fixed closure stringification: `{1}` → `{ 1 }`, `{_}` → `{ _ }` (with
    interior spacing)
  - ✅ Closure application works correctly: `{_} 42` → `[42]`, `{_ * _} 3` →
    `[9]`
  - ⚠️ **BREAKING**: MAML (Markup as Metalanguage) temporarily broken due to
    fundamental conflict with new closure semantics
    - MAML tests skipped in CI (not run in `test:all`)
    - Will be fixed in v0.7.6 with proper symbol lookup in closure contexts
    - See
      [spec/1-fix-closures/12-final-diagnosis.md](spec/1-fix-closures/12-final-diagnosis.md)
      for details
- **Format Specifications**: Added canonical formatting and pretty-printing
  specs for hcfmt
  - Defined canonical format rules for consistent code formatting
  - Added pretty-printing specification for enhanced readability
  - Included smoke tests for format validation
- **Documentation**: Added comprehensive CLAUDE.md guide files
  - Project-wide [CLAUDE.md](CLAUDE.md) developer guide
  - Package-specific guides for [cli](cli/CLAUDE.md),
    [lib/execute](lib/execute/CLAUDE.md), [lib/frames](lib/frames/CLAUDE.md),
    [lib/ops](lib/ops/CLAUDE.md), and [web](web/CLAUDE.md)
  - Detailed architecture and development workflow documentation
  - Added
    [test failures analysis](spec/1-fix-closures/06-test-failures-analysis.md)

## v0.7.4 2025-12-13

- **Deno 2 Compatibility**: Full support for Deno 2.x
  - Fixed `@preact/hooks` import path (hooks is a submodule of preact)
  - Removed deprecated `permissions` field from `cli/deno.json`
  - Added version specifiers to all JSR imports
  - All tests pass with Deno 2
- **VS Code Extension**: Added comprehensive syntax highlighting
  - Full language configuration with bracket matching and auto-closing
  - Complete syntax highlighting for all HC language features
  - Packaged and ready for VS Code Marketplace
  - Published under TheSwanFactory namespace
  - Replaces deprecated standalone language-hclang repository
- **Documentation Enhancements**:
  - Added comprehensive [GRAMMAR.md](doc/GRAMMAR.md) reference
  - Significantly improved [README.md](README.md) with detailed usage examples
  - Added VS Code extension documentation
  - Applied formatting lint to all documentation files
- Top-level `deno task hc` and `test:doc` commands
- Properly returns Frame.all for '<>'

## v0.7.3 2025-02-23

- Reformat hcweb

## v0.7.2 2025-02-22

- Initial working hcweb

## v0.7.1 2025-02-22

- Automate Publishing

## v0.7.0 2025-02-17

- Workspace (monorepo) support
- Seperate packages for CLI, library, and MAML

## v0.6.10 2025-02-17

- Configure `hc` CLI
- Trim Deno dependencies from library

## v0.6.9 2025-02-17

- Move version back to `deno.json`
- Add scripts/bump-version

## v0.6.8 2025-02-17

- Move version into `version.ts`

## v0.6.7 2025-02-16

- Flatten Frames into nodes compatible with
  [react-accessible-treeview](https://dgreene1.github.io/react-accessible-treeview/docs/api)
- move isNumeric and isAlphabetic into MetaFrame
- add Frame, Context, and MetaFrame to exports (with jsdoc)

## v0.6.6 2025-02-16

- Split out Context type
- Add tests for Context
- Expose `make_context` method for use in tests
- Add `equals` and `isEqualTo` methods in Frame

NOTE: Cannot export `Context` without exporing all of `Frame`

## v0.6.5 2025-02-16

- Refactor main module to fix parsing
- Add exports for main, getEval, getOptions, and runfile
- Add tests
- Add return types

## v0.6.4 2025-02-15

- Use `mod.ts`
- Change `evaluate` to accept a context
- Add methods to compare and print contexts

## v0.6.3 2025-02-15

- Tweak release script

## v0.6.2 2025-02-15

- First auto-generated release

## v0.6.1 2025-02-15

- Fix auto-publish
- Get version from deno.json

## v0.6.0 2025-02-15

- Migrated to Deno
- Dropped support for
  [FrameBytes](https://github.com/TheSwanFactory/hclang/issues/220)

## v0.5.14 2023-11-02

- Document auto-publish

## v0.5.12 2023-11-02

- Support naked operators

## v0.5.11 2023-10-09

- Past simple doctests

## v0.5.0 2023-09-30

- Pass CLI tests
- Pass BLOB tests
- npm audit fix --force

## v0.4.0 2023-09-19

- Start keeping Changelog
- First ECMAScrtipt Version
- Pending BLOB and CLI tests
