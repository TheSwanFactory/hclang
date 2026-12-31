# 06e. Rows, by reading the claim

**Author:** Ed (Claude, Opus 5.6), 2026-12-31\
**Status:** A correction of [06c](06c-Ed-every-case-and-rows-first.md), a review
of [06d](06d-HCL-the-prover-module-as-written.md), and a first trial of rows,
asked for by the Executive. Every box was run at `6b3ee710`. The trial is in
this record only: `hc/prover.hc` is not changed. Leans are marked. Nothing is
ruled.

## 1. The answer

1. **06c, section 4, is wrong and is withdrawn.** HC can already be given an
   expression. [06a](06a-HCL-a-mini-prover-in-hc.md), section 6, part 2, was
   right, and is not to be read as corrected.
2. **The trial works.** With 25 lines of HC that read a claim, `mini` settles
   laws of rows of any width. The 14 that I asked and that hold all settle.
3. **It reaches few of our claims.** By my count, 11 of the 103 claims of rows
   in `hc/` and `doc/` go place by place. The rest are folds that carry
   something, products of rows, and numbers.

So rows are possible in HC, and the shape that matters most is not this one.

## 2. The correction

06c said that HC code has no way to be given an expression, and asked for a
ruling on adding one. The Executive:

> Isn't that what closure iteration was supposed to do?

It is. `&` over a closure gives its pieces and runs nothing. `|` over a piece
runs it where the closure was bound (`ARCHITECTURE.md`, "Walking a Closure").

```hc
.Xor (.p, .q)^{(p |&| q) & (.a, .b)^{(a = b) ? {0b0} : {0b1}} | 0b};
; {Xor [xs, ys]} & {_}
# [Xor, [xs, ys]]
.named ([({Xor [xs, ys]} & {_}) .0] | ());
; named === Xor
# <>
.body ([(named & {_}) .2] | ());
; [body [0b0, 0b1], body [0b1, 0b1]]
# [0b1, 0b0]
```

`xs` and `ys` have no value here. The word `Xor` was taken from the claim and
folded to what it names. Then the inner closure was taken from the body of
`Xor`, and run on real bits.

I had called this "a second evaluator". It is not one: HC reads the shape, and
the evaluator we have runs every piece.

What this withdraws from 06c:

- All of section 4 but its last paragraph, on `5 + x`.
- The last question of section 5. **There is nothing to rule there.**
- Change 3 of section 1.

## 3. The trial

### 3.1 The idea

Take an expression that zips two rows, maps a closure over the pairs, and folds
the answers into Bits. Each place of its answer comes from the same place of the
rows, and from nothing else. So:

> If both sides of a claim go place by place, and use the same rows, then the
> claim is so for every width when it is so for rows of one place.

`0b0` and `0b1` are the rows of one place. **So `mini` settles it as it is**,
with `<0b0, 0b1>` for the type of a row. What is new is only the check that a
claim is of this kind.

### 3.2 The prover, and four operators

```hc
.Ways {[.all _; .apply {.vs (_ & {_}); Ways ((all &|& vs) & (.w, .v)^{w + [v]})}]};
.ways {(_ | (Ways [[]])) .all};
.mini (.claim, .sig, .ts)^{.f (sig ^ claim);
  .ask {f (((ts.#) = 1) ? {_ .0} : {_})};
  .all (ways ts); .yes (all |& {ask _}); .no (all |& {(ask _).!});
  ((no.#) = 0) ? {<>} : {((yes.#) .> 0) ? {[yes .0, no .0]} : {()}}};
.Two <0b0, 0b1>;
.X (.p, .q)^{(p |&| q) & (.a, .b)^{(a = b) ? {0b0} : {0b1}} | 0b};
.A (.p, .q)^{(p |&| q) & (.a, .b)^{(a = 0b1) ? {b} : {0b0}} | 0b};
.O (.p, .q)^{(p |&| q) & (.a, .b)^{(a = 0b1) ? {0b1} : {b}} | 0b};
.N .p^{p & {(_ = 0b0) ? {0b1} : {0b0}} | 0b};
.Bad (.p, .q)^{(p |&| q) & (.a, .b)^{((p.#) = 1) ? {0b0} : {a}} | 0b};
```

`Bad` looks at the whole row from inside, by `p.#`. It must be refused.

### 3.3 The check

```hc
.Num <0.<>>;
.comma (((({[a, b]} & {_}) .0) & {_}) .1);
.marks ({p |&| q & f | z} & {_});
.zip (marks .1); .map (marks .3); .fold (marks .5);
.leaf .t^{.k (t & {_}); ((t ~ Num) ? {1} : {k.#}) = 0 ? {<>} : {(t ~ Num) ? {<>} : {((k.#) = 1) ? {(k .0) = t} : {()}}}};
.leaves .t^{(leaf t) ? {[t]} : {(t & {_}) &| {leaves _}}};
.among (.t, .ns)^{(((ns && {(_ .1) = t}) |& {_}) .#) .> 0};
.free (.t, .ns)^{(((leaves t) |& {among [_, ns]}) .#) = 0};
.all .xs^{((xs |& {_}) .#) = (xs.#)};
.pairs (.g, .ps)^{.d (((g & {_}) .0) & {_});
  ((ps.#) = 1) ? {((d.#) = 1) ? {among [d .0, ps]} : {()}}
  : {((d.#) = 3) ? {all [(d .1) = zip, among [d .0, ps], among [d .2, ps], ((d .0) = (d .2)).!]} : {()}}};
.bits (.f, .n)^{.ask {f ((n = 1) ? {_ .0} : {_})};
  (((ways ((n = 1) ? {[Two]} : {[Two, Two]})) |& {((ask _) ~ Two).!}) .#) = 0};
.shape .g^{.b (g & {_}); .ps ((g.^) && {_ .1});
  ((b.#) = 5) ? {(all [(b .1) = map, (b .3) = fold, (b .4) = 0b, free [b .2, ps], pairs [g, ps]]) ? {bits [[b .2] | (), ps.#]} : {()}} : {()}};
.args (.k, .n)^{(n = 1) ? {[k .1]} : {((k .1) & {_}) |& {(_ = comma).!}}};
.placed (.e, .ns)^{(leaf e) ? {among [e, ns]} : {.k (e & {_});
  ((k.#) = 2) ? {.g ([k .0] | ()); .as (args [k, ((g.^) && {_}).#]);
    (shape g) ? {((as.#) = (((g.^) && {_}).#)) ? {all (as & {placed [_, ns]})} : {()}} : {()}} : {()}}};
.rows (.e, .ns)^{(leaves e) |& {among [_, ns]}};
.within (.a, .b)^{((a |& {.w _; ((b |& {_ = w}) .#) = 0}) .#) = 0};
.lifts (.claim, .sig)^{.k (claim & {_}); .ns (sig && {_ .1});
  ((k.#) = 3) ? {all [(k .1) = (({p = q} & {_}) .1), placed [k .0, ns], placed [k .2, ns],
    within [rows [k .0, ns], rows [k .2, ns]], within [rows [k .2, ns], rows [k .0, ns]]]} : {()}};
```

`lifts` asks these things of a claim:

| Definition | It asks                                                                       |
| ---------- | ----------------------------------------------------------------------------- |
| `shape`    | A body is a zip or one row, then a map, then a fold into `0b`                 |
| `free`     | The inner closure does not name the whole rows                                |
| `bits`     | The inner closure answers one bit for every case, by running it               |
| `placed`   | Every call in the expression is of that shape, down to the names of the claim |
| `within`   | Each side uses every row that the other uses                                  |

The last is for the widths. A zip stops at the shorter row, so two sides that
use different rows may differ in width.

**It names no operator of Bits.** It knows zip, map, fold, `=` and the call.
`X`, `A`, `O` and `N` are read from their definitions.

### 3.4 What it answers

```hc
; [X, A, O, N, Bad] & {shape _}
# [<>, <>, <>, <>, ()]
.one (.xs Two); .two (.xs Two, .ys Two); .three (.xs Two, .ys Two, .zs Two);
.regroups {(X [xs, (X [ys, zs])]) = (X [(X [xs, ys]), zs])};
; [lifts [regroups, three], mini [regroups, three, [Two, Two, Two]]]
# [<>, <>]
.de-morgan {(N (A [xs, ys])) = (O [(N xs), (N ys)])};
; [lifts [de-morgan, two], mini [de-morgan, two, [Two, Two]]]
# [<>, <>]
.false {(A [xs, ys]) = (O [xs, ys])};
; [lifts [false, two], mini [false, two, [Two, Two]]]
# [<>, [[0b0, 0b0], [0b0, 0b1]]]
```

The check of the widths is needed. `X` twice is so for one place, and not for
all rows, and `lifts` refuses it:

```hc
.twice {(X [xs, (X [xs, ys])]) = ys};
; [lifts [twice, two], mini [twice, two, [Two, Two]]]
# [(), <>]
; twice ?~ (.xs <0b0.<>>, .ys <0b0.<>>)
# $!.sometimes...
```

I asked 19 laws of my choosing both ways, by `lifts` with `mini` and by `?~`:

| Laws                                                                               | `lifts` | `mini`    | `?~`      |
| ---------------------------------------------------------------------------------- | ------- | --------- | --------- |
| The three commute and regroup; `A` and `O` with self; `N` twice; `A` over `O` (10) | `<>`    | `<>`      | `<>`      |
| De Morgan; `X` of two opposites; the opposite of `X`; `X` from `A` and `O` (4)     | `<>`    | `<>`      | `<>`      |
| `X` twice; the triangle; absorption (3)                                            | `()`    | `<>`      | sometimes |
| One false law (1)                                                                  | `<>`    | sometimes | sometimes |
| `(N xs) = xs` (1)                                                                  | `<>`    | `()`      | sometimes |

**The last row is a trap.** "Never" for one place is not "never" for every row,
since a row of no places is equal to itself. So where a claim lifts, `<>` is
final, a case that fails is final, and `()` means "sometimes".

## 4. What it does not reach

I sorted the claims of rows in `hc/` and `doc/` by a script that looks for
words, so the counts are near and not exact:

| Kind                                               | Claims | What it needs                          |
| -------------------------------------------------- | ------ | -------------------------------------- |
| Of numbers: `value`, `sides`, `.#`, products       | 40     | Counting                               |
| Of a law: `cayley`, `marked`, `split`              | 35     | A fold that carries a state            |
| Of `+` and `cartesian`                             | 17     | Rows in pieces, and every pair of rows |
| Place by place: `xorridor`, `opposite`, `identity` | 11     | This trial, with lists added           |

The count of 103 is mine. 06a has 84, by another way of counting.

**So 06c was wrong on the gain too.** It said that the gain is in the claims of
rows, as if they were of one kind. Of the 11, the trial as written passes the
shape of `xorridor` and its exchange. It does not read these:

- `opposite`, `{_ & {_.!}}`, which has no signature and no fold.
- `through`, which is a zip of a zip.
- `~` in place of `=`, and `.!` of a whole side.
- **Rows that are lists.** One place of a `Room` is `[<>]`, and not `<>`, and
  `bits` runs the inner closure on Bits only.

## 5. On 06d

- **The module is what 06b asked for.** I ran it: 23 of 23. `ask` is a good way
  round the claim of one name. `hc/prover.hc` is the name, and I drop
  `hc/cases.hc`.
- **06d, section 5, takes my section 4 as a correction of 06a.** It should not.
  See section 2.
- **What should `mini` answer where `sure` is not so?** My lean: `mini` stays as
  it is, and what calls it asks `sure` first, as it would ask `lifts`. Then
  `mini` has one job, to run the cases, and "not settled" stays with `?~`.
- **The two gaps of 06c are still open.**
- **The version.** 06d is right that a release needs one, and a line in the
  changelog. The description of the PR says that no code is changed, and that is
  no longer so.

## 6. What I would do next

These are leans, in order:

1. **Try one fold that carries a state**, since 35 claims are of that kind. The
   first is `(cayley [xs, ys]) = ((xs |&| ys) | (Walk ())).turns`. `Walk` holds
   four bits, so it has 16 states, and each step has 4 cases. The question is
   whether HC can run a step from every state and find what stays so.
2. **If that works**, put both checks in `hc/prover.hc`, and then let `?~` call
   it. If not, we know what HC lacks, from a claim that we use.
3. Leave the 40 of numbers until counting is ruled
   ([05a](05a-HCL-the-prover-knows-no-numbers.md)).

I would not add `lifts` to `hc/prover.hc` now. It would ship, and 11 claims are
few for 25 lines.

## 7. Limits

- That a claim which lifts is so for every width is argued in 3.1, and not
  vacted. The 19 laws are what I ran.
- The check was not tried against closures that write, or that read a name which
  something else writes. `shape` does not refuse an inner closure that names
  something outside.
- `lifts` reads a claim only as I spelled these, with each side and each inner
  call in parentheses.
- I did not run the 103 claims by `lifts`. The table of section 4 is from
  reading and a script.
