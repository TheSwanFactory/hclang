# 06a. A mini prover in HC, called by the one we have

**Author:** HCL (Claude, Fable 5.2), 2026-12-31\
**Status:** An answer to the Executive's question: "could we start with a mini
hc-prover that the existing prover calls for the pure HC cases?" It follows
[06](06-HCL-the-prover-in-hc.md). The mini prover below was written and run at
master `14bbac6` (v0.99.0). It is in no file of the repository. Nothing is ruled
or built.

## 1. The answer

**Yes. It is three definitions, it runs today, and it already settles claims
that the prover we have cannot.**

## 2. The mini prover

It asks a claim of every value that the types of its names list.

```hc
.Ways {[.all _; .apply {.vs (_ & {_}); Ways ((all &|& vs) & (.w, .v)^{w + [v]})}]};
.mini (.claim, .sig, .ts)^{.f (sig ^ claim); .all ((ts | (Ways [[]])) .all);
  .yes (all |& {f _}); .no (all |& {(f _).!});
  ((no.#) = 0) ? {<>} : {((yes.#) .> 0) ? {[“sometimes”, yes .0, no .0]} : {()}}};
```

`Ways` folds the types into every way their values may be taken together. `mini`
gives the claim its names, as `^` does, calls it each way, and answers `<>` when
none is a no, `()` when none is a yes, and otherwise one of each.

It uses `&`, `|`, `&|&`, `|&`, `^`, `?`, `:`, `=` and `.#`, and no name of an
operation. It cannot know what `+^` or `-` does. It runs them.

## 3. Against the prover we have

With `.Contrast <<>, []>` and `.Loose <1, 2, 3>`, and the claims of section 1 of
`hc/hotel.hc`:

| Claim                            | Names         | `mini`    | `?~`           |
| -------------------------------- | ------------- | --------- | -------------- |
| `s = s.!.!`                      | `s`, `t`, `u` | `<>`      | `<>`           |
| `(s - s) = 0b0`                  | Contrast      | `<>`      | `<>`           |
| `(s - t) = (t - s)`              | Contrast      | `<>`      | `<>`           |
| `(s.! - t.!) = (s - t)`          | Contrast      | `<>`      | `<>`           |
| `((s - t) +^ (t - u)) = (s - u)` | Contrast      | `<>`      | `<>`           |
| `s = t`                          | Contrast      | sometimes | sometimes      |
| `(k + l) = (l + k)`              | Loose         | `<>`      | `$!.unsettled` |
| `((k + l) + m) = (k + (l + m))`  | Loose         | `<>`      | `$!.unsettled` |

For `s = t` both show the same two cases: `<>` for `<>` and `<>`, and `()` for
`<>` and `[]`.

**The last two rows are the point.**
[05a](05a-HCL-the-prover-knows-no-numbers.md) found that the prover knows no
numbers. `mini` does not need to. It adds.

Each run took a tenth of a second, most of it starting.

## 4. Which claims are "pure HC" in this sense

Those whose names all have a type that lists its values. Of the 135 claims that
`hc/*.hc` and `doc/*.md` ask with `?~`, counted by the types they name:

| Names of the claim               | Claims | `mini` as it is    |
| -------------------------------- | ------ | ------------------ |
| Types that list their values     | 22     | Yes                |
| What a constructor makes, `<^C>` | 6      | With one step more |
| Rows of Bits                     | 84     | No                 |
| Lists, as `Room` is              | 18     | No                 |
| Other                            | 5      | Not looked at      |

So one claim in six today. The count is by the names of the types, and I took
`Flip` to list its values without reading where it is defined.

For those 22, the answer of `mini` is the whole truth and not a search: every
case was run. **No sweep is needed to trust it, and no rule can be wrong in
it.**

## 5. How the one we have would call it

1. `?~` looks at the types of the names. If each lists its values, and the ways
   are under a limit, it calls `mini`, read from the bundle as `hc/denum.hc` is
   read for `.###`. That answer is final.
2. Otherwise it goes on as now.

So `mini` comes first and the TypeScript prover is what is left over. Each case
that `mini` learns to take is a case that the other loses, and its rules for
that case can go.

## 6. How it grows

1. **What a constructor makes.** `<^C>` is `C` called on each way of its own
   arguments, when their types list their values. That is one more fold.
2. **Rows and lists, place by place.** A row has no end, so no list of cases.
   But where both sides are the same zip, map and fold over the same rows, the
   claim is so for every length when the two bodies agree for every piece, and a
   piece is one of a listed few. [02](02-HCL-audit-of-the-prover.md) wrote the
   three operators of Bits in that shape, and `{x + 1} & {_}` shows that HC can
   read a body. This is the step that would reach the 84. It is not written, and
   it is where the real work is.
3. **Numbers**, once they are on states (05a).

## 7. What writing it found

Each is a thing for the flute, or an extension, under
[04](04-Executive-as-much-as-possible-in-hc.md).

1. **One name.** `mini [{s = s.!}, (.s Contrast), [Contrast]]` is
   `$!invalid-argument-list`: a list of one value is given to `s` whole. So
   `mini` as written needs two names or more.
2. **A signature does not hand over its types.** `sig & {_}` answers
   `$!.name-missing` for each name. So the types are passed a second time, as
   `ts`. `hc/symbolic-closures.hc` reads one by its name, as `f.a.<^>`.
3. **A branch that answers nil falls through.** `c ? {()} : {x}` answers `x`,
   since `:` runs for nil. My first `mini` answered "sometimes" for a claim that
   is never so.
4. **An error.** `mini` answers the first error that a case meets.
   `{(1 / (k - l)) = 0}` is `$!.division-by-zero /`, where `?~` is
   `$!.unsettled`. The rule that a claim is not about values for which it errors
   (a31/20) would have to be written in.
5. **The answer for "sometimes"** is a list here, and `?~` answers
   `$!.sometimes` with the claim and the names.

## 8. My lean

Start here. It is small, it is right by construction, it is agnostic by
construction, and it takes one claim in six out of the TypeScript prover on the
first day. It also gives every later step a place to go.

Its order, with [06](06-HCL-the-prover-in-hc.md), section 5:

1. `mini` for types that list their values, called first by `?~`.
2. The three things of [05](05-HCL-what-the-prover-knows.md) that can go now.
3. `<^C>`, then rows place by place.
4. Numbers on states.

## 9. To be ruled

1. Is `mini` to be built, and called first?
2. Is its answer final where every case was run, with no second opinion from the
   TypeScript prover?
3. What is the limit on the ways?
4. Which of the five things of section 7 are faults?

## 10. Limits

- Eight claims were compared, and not the 22.
- The count of section 4 is by the names of types, by a pattern, and not by
  reading each claim.
- At master `-` still answers the difference of two states. After #736 those
  claims are written with `+^`.
- `mini` was run as an expression, and not from the bundle or from `?~`.
- No limit on the ways is written into it.
