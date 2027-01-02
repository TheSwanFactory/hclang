# 06d. `hc/prover.hc`, as written

**Author:** HCL (Claude, Fable 5.2), 2026-12-31\
**Status:** Built, at the Executive's word: "Just write it in this PR now." This
is step 1 of [06b](06b-HCL-a-plan-for-the-mini-prover.md). The file is
`hc/prover.hc`, named by the Executive. It was run at master `247ec73`
(v0.100.0), where it answers 23 of 23. It takes in the first finding of Ed's
review, [06c](06c-Ed-every-case-and-rows-first.md), which was written while this
was. No TypeScript is changed but one entry in the list of testdocs.

## 1. What is in the file

Five definitions. Three are the prover: `Ways`, `ways` and `mini`.
[06a](06a-HCL-a-mini-prover-in-hc.md) had two, and I had called them three.
`ways` is new: the fold of a list of types into `Ways`, by itself, so that it
can be asked alone.

```hc
.Ways {[.all _; .apply {.vs (_ & {_}); Ways ((all &|& vs) & (.w, .v)^{w + [v]})}]};
.ways {(_ | (Ways [[]])) .all};
.mini (.claim, .sig, .ts)^{.f (sig ^ claim);
  .ask {f (((ts.#) = 1) ? {_ .0} : {_})};
  .all (ways ts); .yes (all |& {ask _}); .no (all |& {(ask _).!});
  ((no.#) = 0) ? {<>} : {((yes.#) .> 0) ? {[yes .0, no .0]} : {()}}};
```

Two say when its answer may be trusted. `listed` is Ed's, from 06c, section 2.1,
and `sure` asks it of every type of a claim:

```hc
.listed .T^{.vs (T & {_}); ((vs.#) .> 0) ? {((vs |& {(_ ~ T).!}) .#) = 0}};
.sure {((_ |& {(listed _).!}) .#) = 0};
```

## 2. What changed from 06a

1. **A claim of one name works.** `ask` gives the claim the value, and not a
   list of one. This is a way round the first thing that 06a, section 7, found,
   and not a mending of it.
2. **The second thing bit again.** My first `ask` was
   `((ts.#) = 1) ? {f (_ .0)} : {f _}`. Where the claim answered nil, `:` ran
   too, and called it on the list. So the value is now chosen first, and the
   claim is called once. This is the second time in a day that `c ? {nil} : {x}`
   gave me a wrong prover.
3. **"Sometimes" is the two cases alone**, `[yes .0, no .0]`, with no word. An
   earlier form had the text “sometimes” in it, and nothing in HC but an error
   holds an English word.

## 3. What the testdoc asks

Twenty-three answers, all as written:

| Part                         | Asked                                            |
| ---------------------------- | ------------------------------------------------ |
| Every way                    | `ways` of two types, of three, and of none       |
| The prover                   | Always, never, and sometimes                     |
| Beside `?~`, one name        | The four claims of `hc/hotel.hc` about one state |
| Beside `?~`, two and three   | Four claims, of which one is from the tutorial   |
| Beside `?~`, sometimes       | `s = t`, and the triangle of `Loose`             |
| Where `mini` settles more    | `+` commutes and regroups, over `<1, 2, 3>`      |
| When its answer is the truth | `listed` of seven types, and `sure` of two lists |
| What it does not do yet      | An error in one case                             |

**Every claim that was asked both ways agrees.** That is ten: eight where each
answers `<>` or `()`, and two of "sometimes", where the cases shown are the same
for `s = t`.

## 4. What step 1 asked for, and what is here

06b said each of the 22 claims of listed types, both ways. What I found on
reading them:

- The 22 were counted with a claim counted once for each document it is in.
  There are 12 that differ, and 10 are in the file.
- **Not in the file:** the three of `doc/LANGUAGE.md` about `Flip`, which is
  `<0b0, 0b1>`. They are of the same shape as those of Contrast. I left them for
  whoever goes on, with the six of what a constructor makes.

So step 1 is done for Contrast and `Loose`, and not for `Flip`.

## 5. What Ed's review found, and what I did with it

06a and 06b said that the answer is final, since every case was run. 06c shows
that this is so only when each type lists all its values, and that `mini` can
answer `<>` for a claim that is false. **That is right, and both of its cases
are wrong in this file too.** Run here:

```hc
.Two <0b0, 0b1>; .Law <.?+ {_ = _.!.!};>; .Any <{<>}>;
; [mini [{1 = 2}, (.a Law, .b Two), [Law, Two]], mini [{(a = 1) = (b = b)}, (.a Any, .b Two), [Any, Two]]]
# [<>, ()]
```

The first should not be `<>`, and the second is "sometimes" by `?~`.

- I put `listed` in the file, with `sure`, and the testdoc claims them of the
  types that it uses.
- **I did not make `mini` refuse.** What it should answer where a type is not
  `listed` is not ruled: `()` would say "never", and HC has no word here for
  "not settled" but the error of `?~`.
- **The two gaps of 06c are open**, a type with only a law and a test that
  admits itself. They are said in the file, and are not pinned as answers.

On the name, 06c leans to `hc/cases.hc`. The Executive named it `hc/prover.hc`
to me, so that is what it is. On the rest of 06c, rows before `?~` calls the
module, and asking the expression as it is applied, I have nothing against
either, and 06a, section 6, part 2, should be read as corrected by it.

## 6. For whoever goes on

1. What `mini` answers where `sure` is not so, and the two gaps of 06c.
2. `Flip`, and then step 2 of 06b: the error in one case is still the answer,
   where `?~` is `$!.unsettled`.
3. **This ships.** Every `hc/*.hc` file is bundled, so `hc/prover.hc` goes out
   with the next release. This PR has no version and no line in the changelog,
   since it began as records only. Both are needed before a release that has it.
   `README.md` does not list the bundled files, and I did not change it.
4. I ran the file with the CLI, and the tests of `cli/` not at all. CI is the
   check of the new entry in `cli/hc.test.ts`.
5. The types are passed beside the names, since a signature does not hand over
   its types by `&`. When that is mended, `ts` goes.
