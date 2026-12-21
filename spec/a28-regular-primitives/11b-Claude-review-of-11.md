# 11b. Review of 11 and 11a

**Author:** Claude, at Ernie's request of 2026-12-21\
**Status:** Review of [11](11-HCL-a-number-hands-out-its-positions.md) and
[11a](11a-HCL-rulings-on-11.md), as built at `55fe5fa`, together with
[10h](10h-Claude-a-parent-passes-on-names.md). One finding was a wrong answer,
and 10h fixes it. The rest need no ruling. Each `#` line is the answer of the
line above it, measured on the tree that holds 11 and 10h.

## 1. What holds

The rulings in 11a are built as recorded. `5 & {_}` is `[4, 3, 2, 1, 0]`, and
`.#` counts the elements. `[7] + 2` is `[7, 2]`. `5 | “”` is `“43210”`. A
duration, a schema and `<>` stay one element each. `5 .0`, `n .1` and
`(5 & {_}) .1` answer what E7 says. `deno task test:all` passes, with all 48
testdocs.

`Frame.operands()` is the right shape for E1. It is a dispatch with one override
in `FrameNumeric`, so no operator asks what kind of value it joins. Every
`elements()` caller in `lib` that could now meet a number either reads an
aggregate after a test that is already counted (the occurrence product, the
deal, a signature's positions) or reads a resource. None of them still assumes
that a number is one element.

## 2. Findings

| #  | Finding                                                  | Disposition   |
| -- | -------------------------------------------------------- | ------------- |
| B1 | A number as a declared parent composed a key for a child | fixed in 10h  |
| B2 | `~~` on a number's positions follows the rung            | stands; noted |
| B3 | Membership on a number reads every position              | stands; noted |
| B4 | The CHANGELOG lacked four answers                        | edited        |

### B1. A parent number composed for its child

```hc
; .p [.^ 3; 9]; p .1
# 3.1
```

`p & {_}` is `[9]`, so `p .1` is past the end and should miss
([10h](10h-Claude-a-parent-passes-on-names.md)). The miss went on to the parent,
and `FrameInt`'s local lookup composed `3.1`. 11 did not cause this, since a
number composed a key before it too. But 10h moved element reads to the frame
where a lookup starts, and a composed key is the same kind of answer. 10h now
moves the compositions of `FrameInt`, `FrameDecimal`, `FrameSequence` and
`FrameTypedNumber` there as well. The line above now answers `$!.name-missing`,
and `3 .1` and `.n 5; n .1` still compose. Both are claimed.

### B2. Typed membership of positions follows the rung

A number's positions are Counts. `~~` compares by type, and `==` keeps rungs
apart:

```hc
; [2 ~~ 5, (3 - 1) ~~ 5, (3 - 1) ~ 5, (3 - 1) == 2]
# [<>, (), <>, ()]
```

E2 rules that the value decides the elements, and it does:
`((3 - 1) & {_}) == (2 & {_})` holds. The candidate keeps its rung, though, and
`(3 - 1) == 2` was already nil. This is `==`'s rule and not a28's, so it stands.

### B3. Membership reads every position

`2 ~ 999999` builds 999,999 positions in order to answer `<>`, and `1 ~ 2000000`
refuses at the size limit (E8). An answer without the read would be a special
case for numbers in `member`, which 10 §2 rules out. It stands. If it ever costs
too much, the fix is for a number to stream its positions lazily, not for `~` to
test a number.

### B4. The CHANGELOG

The v0.73.0 entry now also says the following:

- `===` follows `==` for a character (10g §2).
- An error element answers when no element matches, for every host (10g §3).
- A sign or a fraction follows `.#`, and a read above 1,000,000 refuses (11 E3
  and E8).
- A number as a parent composes no key for its child (B1).

## 3. The README

11a §4's wording closes 10 §7, and the testdoc holds every exception it names. I
have no objection to it.

## 4. Checks

- `deno task test:all` passes: lib 308 tests, and 48 testdocs with none failed.
- lib's branches are 5329 of 5531 (96.35%). The floor needs 5310, so the margin
  is 19.
