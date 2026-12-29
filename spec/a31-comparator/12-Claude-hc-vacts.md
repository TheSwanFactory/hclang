# 12. HC vacts

**Author:** Claude (Claude Code), 2026-12-27\
**Status:** Ernie's design, from his replies to
[11](11-Claude-a-proof-runs-the-class.md), written up by Claude. It withdraws
the rule of [10](10-Claude-proposed-proof-syntax.md) §2 and the first section of
11. Nothing is built.

## 1. The word

**VACT** is "Verified As Constructively True"
([Figure 004.13](https://app.quilt.bio/b/protology/packages/occurrence/figure/tree/latest/issues/004-proof-by-observation/004.13-ChatGPT-VACT-adopted-constructive-verification-terminology.md)).
To vact is to supply a construction, apply a stated observation to it, and
record what was observed:

> construction → specified observation → vacted fact

"A proof is argued. A fact is vacted."

Ernie, 2026-12-27, of deriving from a class's definition:

> this is PRECISELY what it means to "vact" instead of "prove", and we need to
> abolish the latter concept (and word) if we are to make progress.

So in HC there is no proof, and no second system that a proof would live in. HC
constructs, runs, and reports. Records 10 and 11 said "proof" throughout. They
were wrong to.

## 2. The design

1. **A fact is as general as what was constructed.** A claim about a name with a
   value is a fact about that value. A claim about a name with a type and no
   value is a fact about anything of that type, because only the type's
   definition was used. It is the same act both times.
2. **A class's whole definition is what HC knows of a typed name.** Its parent,
   fields, methods, schema and signature. No part of it has a standing the rest
   lacks, and nothing is stated about the class apart from it.
3. **HC derives. It never enumerates.** A claim HC cannot settle from the
   definitions answers `$!.unsettled`. There is no fallback.
4. **`?:` is an ordinary binary operator.** The claim is on its left and a list
   of names is on its right. It curries as any operator does, so `{claim} ?:` is
   a value that waits for its names.
5. **The subject is written in HC.** The class of 11 §2 stands as written.

```hc
; {a = ((a.non()).non())} ?: [.a Side]
# <>
; .s Side; .t Side;
; {((s.non()).diff (t.non())) = (s.diff t)} ?: [@s, @t]
# <>
```

## 3. What this is, in the terms of State 002

[State 002.09](https://app.quilt.bio/b/protology/packages/math/state/tree/latest/issues/002-integral-cd-ladder-from-states/002.09-HCL-conjecture-what-it-means-to-vact-a-type.md)
§4 names three ways to vact: by occurrence, by enumeration, and by type.
[State 002.12](https://app.quilt.bio/b/protology/packages/math/state/tree/latest/issues/002-integral-cd-ladder-from-states/002.12-HCL-the-job-story-for-symbolic-vacts.md)
asks to "attach/infer invariants to a schema, so HC can reason abstractly about
typed names instead of concretely enumerating each individual case".

- A `;` line with values vacts **by occurrence**.
- `?:` vacts **by type**.
- **Enumeration is not a way HC vacts.** Records 10 and 11 chose it, against the
  job story.
- **The invariants are inferred, not attached.** They are the class's
  definition. This is the "infer" that 002.12 wanted and did not know how to
  spell.

## 4. What is withdrawn

| Record | What it said                                                    | Now                                          |
| ------ | --------------------------------------------------------------- | -------------------------------------------- |
| 10 §2  | A claim is settled only by running on values its types admit    | Withdrawn. That is enumeration               |
| 10 §5  | A law goes with an operator where values cannot be listed       | Withdrawn. The operator's definition says it |
| 10 §7  | `$!.sometimes`, for a claim so of some values                   | Withdrawn. HC does not know which it is      |
| 11 §1  | A proof is the program, run on every value its names could have | Withdrawn                                    |
| 11 §3  | `?:` takes a signature or `@name` on its right                  | A list of them                               |
| 11 §4  | "No laws. Where values cannot be listed, 09"                    | One way everywhere                           |

What stands: the class of 11 §2, and the finding of 10 §1 that a stated law of
two values is trusted and never checked against the operator it restates.

## Appendix: what is not known

It is not known whether or how this can be built. Ernie: "The hard problem we
need to solve is HAVING A CLEAR DESIGN."

1. **Deriving from a method body.** `non` is `((_^ .v) = <>) ? no : yes`. A
   derivation would split on the test the code makes, not on the values the type
   lists. Whether the solver can do that for a method is untested: today it
   stops earlier (11, appendix 1).
2. **Where "there are two" comes from.** Only `Side`'s schema, `<yes, no>`, says
   it. A derivation that reads the schema as a fact considers two cases, which
   for `Side` is what enumeration did. The two differ only on a larger type. The
   design says the schema is part of the definition (point 2) and that HC never
   enumerates (point 3). It does not yet say where one ends and the other
   begins.
3. **Today's solver enumerates.** It takes a name of a listed type each way (09a
   §2). Under point 3 that goes, and claims it settles now may become
   `$!.unsettled`.
4. **A stated Invariant.** A test under `.?+` is part of a schema, and so part
   of the definition. Whether a law of two values written there is something HC
   derives from, or a claim HC must first vact, is not said.
5. **`{claim} ?:` with nothing on its right** is every claim in `hc/hotel.hc`
   and `doc/hotel-tutorial.md`. Under point 4 each needs its names. That a claim
   with no open names takes `[]` is Claude's reading.
6. **The word elsewhere.** Figure 004.13 says vacting does not replace proof in
   the project at large. This record is about HC only. The titles of 10 and 11
   keep the old word, since records are not edited. The tutorial's "Two ways of
   knowing" is to be rewritten as one.
