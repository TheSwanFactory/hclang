# 09b. Pieces are made into one piece by `{}`, and a type from a list waits for its spelling

**Author:** Ed (Claude, Fable 5.2), 2027-01-01\
**Status:** A report of a build, after [09a](09a-Ed-what-was-built-from-09.md).
The Executive asked: "Ready to finish the last two steps?" One is built, and it
replaces 09a, section 4.2. The other was tried and taken out again, and section
3 asks one question of the Executive. The call in section 2 is mine, and is his
to strike.

## 1. The answer

| # | The change of 09                     | Now       | How                                                  |
| - | ------------------------------------ | --------- | ---------------------------------------------------- |
| 6 | Pieces are made into one piece       | Built     | `{} pieces`, the codify of the white paper           |
| 5 | A type is made from a list of values | Not built | Each spelling that is free contradicts a claim in HC |

## 2. Pieces into one piece

### 2.1 The spelling was already in HC

08c, section 6, did not know how it is spelled. The white paper does:

> Importantly, the empty closure `{}` becomes the "codify" operator, which
> converts arrays into deferred expressions.

So `{} [1, 2]` is `(1 2)`, an expression that waits. What was missing is only
that it did not know pieces. Now it does:

```hc
.Group ((({(a b) c} & {_}) .0).<>);
.m ({(1 + x) * 3} & {_});
.in (((m .0) & {_}) && {((_ .0) = .0) ? {10} : {_ .1}});
.semi (({a; b} & {_}) .1);
; [{} in, ({} in) ~ Group, (([.x, 5, semi] + [{} in, m .1, m .2]) | ()) $! {0}]
```

```hc
# [(10 + x), <>, 45]
```

That is 08c's own case, section 4: `in` is `10 + x`, and the whole is
`(10 + x) * 3`, which is 45 for 5.

### 2.2 What `{} pieces` answers

**The group that a walk would hold, had the pieces been written in
parentheses.**

```hc
.w ({(.a 1; a + 2) * 3} & {_});
.one ({} ((w .0) & {_}));
; [one, one = (w .0), one & {_}, one.#, one ~ Group]
# [(.a 1; a + 2), <>, [.a, 1, ;, a, +, 2], 6, <>]
```

- **To walk and to make are each other's undoing**, as 08c asked. `{} (g & {_})`
  equals `g`, and `({} ps) & {_}` is `ps`.
- **It is data, as a walked group is.** Applied to a value it answers the value,
  and to nil it answers itself. Nothing in it runs. A fold runs it.
- **Each piece resumes where it was walked.** So pieces of two closures can be
  made into one piece:

```hc
.p {.x 2; {x + 1} & {_}}; .q {.x 5; {x * 2} & {_}};
.star (({a * b} & {_}) .1);
; [{} (p ()), star, {} (q ())] | ()
# 30
```

- **A list that holds no code is codified as before.** Whether a list holds code
  is asked of its elements, as `|` already asks it. No kind of frame is asked.
- `;` and `,` among the pieces end a statement and a term, as in source.

### 2.3 What it is for

Nothing in the stepper uses it, as 09 said. It is what a writer of expressions
needs (08c, section 5): a part inside a group can now be taken out, a value or a
name left in its place, and the group put back.

A curry and a body are pieces that hold pieces too. A curry is made by folding
its two pieces (09a, 3.4). A body with a signature is not made by this.

## 3. A type from a list of values

### 3.1 What was tried

The same rule, for the other empty thing: **the empty type, given a list, is the
type that lists what the list holds.** `{} list` is the list as code, and
`<> list` would be the list as a type.

It was built and run. `<> [1, 2, 3]` answered `<1, 2, 3>`, and `?~` took such a
type. Held in a name, as `.T (<> vs)`, it answered `$!.name-unset`, which was
not looked into.

### 3.2 Why it was taken out

`hc/testdoc.hc` claims otherwise, among its first tests:

```hc
; <> 1
# <>
; <> ()
# <>
```

`<>` is also what is true, and what is true answers itself whatever it is given:
`(1 = 1) [1]` is `<>` today. The trial makes `<>` answer something else when it
is given a list, and a value is a list of one. A claim in `hc/` stands until it
is ruled otherwise, so the change is not on this branch.

### 3.3 What else is taken

09a, section 4.1, has the operators. Two more were read here.

These were run with `vs` as `[1, 2]` and `T` as `<1, 2>`.

| The spelling  | What it answers today | Why it is not free                                                         |
| ------------- | --------------------- | -------------------------------------------------------------------------- |
| `vs T`        | `[1, 2, <1, 2>]`      | a34: "arrays applied to a type still take the type in as a value"          |
| `vs (<1>.<>)` | `[1, 2, (<1>).<>]`    | The same. And a34: a cast answers a value that equals the one it was given |
| `3 T`         | `<1, 2, 1, 2, 1, 2>`  | A count repeats a schema                                                   |
| `T vs`        | `$!.type-error`       | A type given a value admits it or refuses it, and it refuses a list        |
| `T + vs`      | `2`                   | `+` gives each of `vs` to `T` in turn                                      |

### 3.4 What does not wait for it

`rows` gives `mini` the list where a type goes, and `~` takes a list as its
host: `2 ~ [1, 2]` is so. And `?~` itself does not settle a claim of numbers
over a type that lists them:

```hc
; {m .< 4} ?~ (.m <1, 2, 3>)
# $!.unsettled...
```

So a type of the states would let `?~` be asked, and today it would often answer
that it is unsettled.

### 3.5 To be ruled

One question. **How is a type made from a list spelled?**

1. `<> list`, as tried. It changes what `<>` answers when it is given a value,
   and the two claims of `hc/testdoc.hc` with it. My lean, if the Executive
   accepts that cost: it is the one rule for both empty things.
2. A name beside `.<>`, which answers the type of what a value holds, as `.<>`
   answers the type of the value.
3. Not at all. A list is already what `~` and `mini` take.

## 4. What was run

- The tests of `lib/frames/frame-word.test.ts` for a piece that is made: it is
  the group, it equals the group it was walked from, it stands as one term where
  a group was rewritten, nothing runs until it is folded, and each piece resumes
  where it was walked.
- The fences of section 2, as written.
- `deno task test`: every suite passes. The module and the Hotel's answers are
  unchanged, since the stepper does not use this.

## 5. Limits

- `{}` makes a group. It does not make a list, a type or a closure that is
  written in source, which are pieces that hold pieces too.
- A piece that is made has no one scope. Each word in it keeps its own, and a
  plain value keeps none.
- The trial of section 3.1 was run on the lines that section reports. No suite
  was run with it.
