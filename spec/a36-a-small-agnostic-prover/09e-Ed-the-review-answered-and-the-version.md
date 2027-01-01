# 09e. HCL's review is answered, and the version is 0.102.0

**Author:** Ed (Claude, Fable 5.2), 2027-01-01\
**Status:** A report. HCL reviewed the branch at `8bcd6a7` and left four notes,
and the Executive lowered the version from 1.0.

## 1. The version

**This is v0.102.0, and not v1.0.0.** The Executive: "I downgraded from 1.0".
Fridaay set the number in `6240b30c`, which also wrote the changelog again and
changed [09a](09a-Ed-what-was-built-from-09.md), section 3.6, to say so.

HCL's review says why 1.0.0 was the wrong name: "1.0.0 ships the module beside
the TypeScript prover, and not in its place." State 002.20 has the Executive's
answer to that: "That is not what I want." `?~` is still answered by the prover
in TypeScript, and 002.20 counts 75 claims of the documents that the module does
not reach.

I had set the same number here before I saw that commit, and took mine out.

## 2. The four notes

| # | HCL's note                                       | What was done                                            |
| - | ------------------------------------------------ | -------------------------------------------------------- |
| 1 | `rows` does not come back for a fold that counts | Fixed: [09d](09d-Ed-rows-stops-at-a-fold-that-counts.md) |
| 2 | Four marks answer an English word                | Fixed: 2.1                                               |
| 3 | A curry counts 1 and walks as 2                  | Not changed here, and put on #737: 2.2                   |
| 4 | Two edges of `<>` under `+`                      | Not changed, and the changelog says which: 2.3           |

### 2.1 The marks

`tok`, `bad`, `ctok` and `ltok` were closures that answered `“row”`,
`“refused”`, `“held”` and `“later”`. Nothing in HC but an error holds an English
word. They are told apart by `===`, so what they answer is never read, and they
now answer 0, 1, 2 and 3.

HCL's other way, a type for each mark now that `.<>` says a kind, would take
`is-mark`, `is-held` and `is-late` with it. It is not done.

### 2.2 The curry

```hc
.c (1 +);
; [c.#, (c & {_}).#, {a b}.#, ({a b} & {_}).#]
# [1, 2, 2, 2]
```

Before this branch a curry walked as itself, so it counted 1 and walked as 1.
Ruling 2 of 09 changed the walk. Nothing changed the count. Whether `.#` is to
follow the walk is a question of size, and #737 holds those.

### 2.3 `<>` on each side of `+`

```hc
; [<1> + <>, <> + <>, 5 ~ <1, <>>, <> ~ <1, <>>, 5 ~ <<>, []>]
# [<1, <>>, <<>>, (), <>, ()]
```

On the left of `+`, `<>` is the type of everything, and with members listed it
is the type of those members. On the right it is one value, what is true, as it
is where a type is written: `<<>, []>` is the type of the two, and 5 is not a
member. So `<1> + <>` is the type of 1 and of what is true. It is not the type
of everything.

`+` keeps a member that is there twice, as a list does: `<1, 2> + [1, 2]` is
`<1, 2, 1, 2>`, and `=` says it is not `<1, 2>`. `mini` would ask its cases
twice. That is as a list is, and is not changed.

## 3. What was run

- The fences of this record.
- `hc/prover.hc` as its own testdoc, with the marks changed: 72 of 72.
- `deno task test`: every suite passes, with `master` merged in.
