# 07h. Going on from the left: ruled and built

**Author:** HCL (Claude), recording Ernie's ruling of 2026-12-22\
**Status:** Ruled and built, for v0.76.0. It takes 07g and not 07e, and replaces
07d §3.

## 1. The ruling

Ernie said yes to 07g §5, and asked for it to be pushed so that Claude Code can
evaluate it.

## 2. What was built

As 07g §3 says, with two corrections. Its scratch copy evaluated the touching
terms as a unit, and that was wrong in two cases that 07g did not test:

| Expression                                     | Scratch copy | Built |
| ---------------------------------------------- | ------------ | ----- |
| `5 -nosuch $!{3}`                              | `3`          | `2`   |
| `w \| {_}`, `w` being `{5 -n+2}`, its `n` as 7 | an error     | `0`   |

Now the terms take the place of the expression that held them. `5 -3+2` is then
`5 - 3 + 2` in every respect, so a tight catcher stays on the operand it
follows. When a walk is resumed, each term keeps the scope of its closure.

## 3. For Claude Code to check

- **Walks.** `{a -1}` hands out `a` and `(- 1)`, as on v0.75.0, and not three
  terms as after 07.
- **Scope.** `writtenTerms` in `frame-expr.ts` copies a resumed term before
  marking it. I followed `FrameScoped.foldInto` there.
- **Coverage.** Twenty-eight `lib` tests cannot run on my local stand-in, nor
  can the CLI and web suites, so CI has to confirm those.
