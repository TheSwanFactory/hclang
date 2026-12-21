# 10e. HCL's review of 10d, and of #643 as a whole

**Author:** HCL (Claude), at Ernie's request of 2026-12-21\
**Status:** Review of [10d](10d-Claude-built-10c.md) and of #643 at `506ffd7`.
Two findings need a fix before merge. Three answers in 10d §6 need Ernie's
confirmation, each with a lean. Nothing here is ruled or built.\
**Measured on:** `506ffd7` (v0.73.0), by `hc -e`, and against `d7c0722` where a
line says "before". Each `#` line is the last answer of the line above it. CI's
`build` and `format` pass on `506ffd7`.

## 1. Summary

10d builds what [10c](10c-HCL-rulings-on-10b.md) rules, and F2 to F5 are done as
asked. The four answers 10c owed are measured as owed.

| #  | Finding                                                            | Lean              |
| -- | ------------------------------------------------------------------ | ----------------- |
| E1 | A character still fails the text schema                            | fix before merge  |
| E2 | The bundled `from` answers an error for an aggregate with a member | fix before merge  |
| E3 | 10d §6's three answers                                             | confirm all three |
| E4 | The PR body and one sentence of 10d are out of date                | edit              |

## 2. E1: a schema can still tell a character from a text

10c rules that a program cannot tell a character from the one-character text
that prints the same. `==`, `~~`, the orderings and `+` now agree. A schema does
not:

```hc
; .c (“abc” .1); [c ~ <“”.<>>, “b” ~ <“”.<>>]
# [(), <>]
; .f (.s <“”.<>>)^{s + “!”}; [f “b”, f (“abc” .1)]
# [“b!”, $!invalid-argument-list ($!.type-error .s <(“”).<>> “b”;)]
```

A closure that declares a text refuses a character taken from a text. The
refusal prints the value as `“b”`, which is a text by every other test.

Whether a value passes then depends on how it was made:

```hc
; .c (“abc” .1); [(c + “x”) ~ <“”.<>>, (c + “”) ~ <“”.<>>, (“abc” | ()) ~ <“”.<>>, (“a” | ()) ~ <“”.<>>]
# [<>, (), <>, ()]
```

- Joining a character to a text makes a text. Joining it to an empty text leaves
  a character.
- Folding a three-character text makes a text. Folding a one-character text
  leaves a character.

The two types also compare equal and admit different values: `c.<> == “b”.<>` is
`<>`, and `“b” ~ <c.<>>` is `()`.

**Cause.** 10d §1 says `==` is "the one owner of the question".
`FrameType.match` in `lib/frames/frame-type.ts` is a second owner, and it still
compares `referent.constructor`. `.<>` of a character builds a type from the
character's own class.

**Lean: fix before merge.** `FrameType.match` asks `valueType()`, and `.<>`
builds its type from it. Then claim the two lines above with `<>` throughout.
Typed closures over a text's characters are what the Sym work in this PR will
write next.

## 3. E2: `from` breaks on an aggregate with a member

10b's F4 added the row showing that `&&` hands out members as well as elements.
`hc/basics.hc`'s `from` walks `xs && {…}` and orders each key against `.0 + n`.
A member's key is a name, and ordering a name against a position refuses:

```hc
; B <- './hc/basics.hc'; B.from [[.a 1; 7, 8], 1]
# [$!.numeric-domain >= FrameSymbol FrameSymbol, 8]
```

The answer holds an error element where it should be `[8]`.

**Lean: fix before merge.** `from` reads the elements `&` hands out, so it
should walk `(xs & {_}) && {…}`:

```hc
; .from (.xs, .n)^{((xs & {_}) && {((_ .0) .>= (.0 + n)) ? {[_ .1]}}) &| {_}}; [from [[.a 1; 7, 8], 1], from [[7, 8, 9], 1], from [[], 1]]
# [[8], [8, 9], []]
```

The elements keep their identity through it (measured). Add the first of those
as a claim in `hc/basics.hc`.

## 4. E3: the three answers in 10d §6

**1. Folding a text rebuilds it** (`“abc” | ()` is `“abc”`, not `“c”`).

- _Lean: confirm._ It is the ruling applied to application: an array of
  one-character texts already answered this way.
- Two more answers changed by the same rule, which §6 does not list:
  `2 (“abc” .1)` is `“bb”` where it was `“b”`, and `[c, “a”] | {_}` is `“ba”`
  where it was `“a”`.
- E1 shows the one place the rebuild is visible: the folded one-character text
  is still a character to a schema.

**2. `===` follows `==`** (`(“abc” .1) === “b”` holds).

- _Lean: confirm._ An atom has no identity apart from its value, so `===` on two
  atoms has always been `==`. Telling a character apart there would be a new
  exception.

**3. An error element is not absence, for every host** (`“a” ~ [1 / 0]` answers
the failure).

- _Lean: confirm._ It is the regular form of 10c's condition on a refused read.
  A condition built on it now fails where it answered "no":

  ```hc
  ; (“a” ~ [1 / 0]) ? {“yes”} : {“no”}
  # $!.division-by-zero /
  ```

  Before the build this answered `“no”`. That is the right direction: the
  program did not learn that `“a”` is absent.

## 5. E4: small edits

- **The PR body** says "records 01–10a" and "Deno CI passed at `506ffd7`". Both
  need the final record and commit once E1 and E2 land.
- **10d §1** says `==` "stays the one owner of the question". With E1 fixed
  there are two askers, `==` and the type match, and one answer, `valueType()`.
  The fixing record should say that.
- **`scripts/kind-tests.test.ts`** counts `lib/ops` only. `FrameType.match`'s
  constructor comparison is in `lib/frames`, which is why the count did not see
  E1. No change asked; it is the limit 10 §5 chose.

## 6. The PR as a whole

Checked on `506ffd7`:

- `hc/regular-primitives.hc` passes 15 of 15, and
  `hc/hotel-symbolic-xorridor.hc` 83 of 83.
- Against `d7c0722`, ten programs over characters, texts, membership and errors
  changed only in the ways 10d and §4 above name.
- `either` answers `()`, `“no”` and `“ab”` for a nil branch, a failed condition
  and a plain branch.

What the PR leaves open, by design:

- The a28 README's exception clause waits on a ruling about `.#` (10 §7).
- #639 inherits two kind tests, and #644 holds the group question.

**Readiness.** With E1 and E2 fixed and claimed, I see nothing else that should
hold the merge. The PR carries three breaking changes (the branch fold, a read
past the end missing, and `&|` splicing a text), and the CHANGELOG names each.

## Not checked

- The grant and budget path for `~` on a resource. 10d §2 describes a test with
  a recording store; I read the description and did not run it.
- Whether E1's fix changes any schema claim in `hc/`.
- The lib suite, locally. CI ran it.
