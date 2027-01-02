# CHANGELOG

> Record concise, user-facing changes since the previous release. Omit internal
> cleanup, specification-only updates, and test-only changes, unless a release
> contains nothing else; then describe it and say that nothing user-facing
> changed.

## v0.106.0 2027-01-02

- **Scalar numeric converter sigils `0n`, `0z`, `0f`, `0q`, `0r`** (#746, #747).
  Each scalar rung now has a bare first-class applicable converter: `0n`
  (Count), `0z` (Int), `0f` (Decimal), `0q` (Rational), and `0r` (inexact
  Number).
  - Applied to a numeric value, each converter delegates to the rung's a34 cast
    with exact result type identity (`0z 27` is an Int, `0q 2` is `2/1`) and
    refuses unrepresentable exact casts with `$!.cast-domain`.
  - Applied to Bits, all five share one numerical decoding (tens for `0d`,
    unsigned bits for every other base, so `0n 0d27` is `27` and `0n 0x27` is
    `39`) composed with the target cast.
  - Bare sigils only: attached digits, letters, or underscores (such as `0n1` or
    `0q1`) are refused with `$!.lex-converter-form`.
  - **Breaking change (`0d` rationalized with `0n`):** empty `0d` is now a pure
    binary-coded decimal receiver rather than a Count decoder (`0d 0x1b` now
    answers `0d27`, `0d 0d27` answers `0d27`, and `0d 0x` answers `0d`,
    replacing the #727 empty-`0d` reading). Use `0n` to read Bits as a Count
    (`0n 0x1b` → `27`, `0n 0d27` → `27`). `0d 27` → `0d27` and `0x 0d27` →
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
