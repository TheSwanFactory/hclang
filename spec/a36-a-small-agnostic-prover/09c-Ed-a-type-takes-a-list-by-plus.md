# 09c. A type takes a list in by `+`

**Author:** Ed (Claude, Fable 5.2), 2027-01-01\
**Status:** A report of a build. It answers the one question of
[09b](09b-Ed-pieces-into-one-piece.md), section 3.5, with the spelling that the
Executive gave, and it replaces 09b, section 3. With it, each of the six changes
of [09](09-Executive-step-the-claim-and-the-language-allows-both.md), section 4,
is built. What the spelling costs is in section 3, and is his to strike.

## 1. The spelling

I put three choices to the Executive. He asked of each in turn:

> Why not just < list >

> So what we are really missing is a splat operator?

> Um, so we just need <> + list to do the obvious thing?

`<list>` is taken: it is the type whose one member is the list, and a bit layout
is written so. A splat is what is missing, and HC already has one. `x + y` gives
each of `y`'s elements to `x`, in order. So the last question is the answer:
nothing new is spelled. `+` was already the way to put a list's elements into
what is on its left, and a type was the one thing that did not take them in.

```hc
; .vs [1, 2, 3]; [<> + vs, <0> + vs, [0] + vs]
# [<1, 2, 3>, <0, 1, 2, 3>, [0, 1, 2, 3]]
```

## 2. What it answers

**A type takes what is on the right of `+` in as members, as a list takes it in
as elements.** `<>` with members listed is the type of those members.

```hc
; [(<> + vs) = <1, 2, 3>, 2 ~ (<> + vs), 9 ~ (<> + vs), (<> + vs) 9]
# [<>, <>, (), $!.type-error <1, 2, 3> 9]
; [<> + [], <1> + <2>, <> + 0b101, <> 1]
# [<>, <1, 2>, <0b1, 0b0, 0b1>, <>]
```

- The type it makes equals the one that is written, admits its members and
  refuses the rest.
- With nothing to take in, the type is the one it was.
- The right side hands out what `+` has always taken from it: a list its
  elements, a type its members, bits each bit, and a number itself.
- `<>` given a value is still `<>`. The two claims of `hc/testdoc.hc` that
  stopped 09b's trial stand.

`?~` settles a claim over such a type, and so does `mini`:

```hc
; .B {<> + [0b0, 0b1]};
; [{b = (b.!).!} ?~ (.b (B ())), {b = b.!} ?~ (.b (B ())), {b = 0b0} ?~ (.b (B ()))]
# [<>, (), $!.sometimes { b = 0b0 } <> (.b 0b0) () (.b 0b1)]
```

## 3. What it costs

Three answers changed. No claim in `hc/` or `doc/` rested on any of them, and
one test in `lib/` did.

1. **`+` into a type no longer casts.** Before, `T + vs` gave each value to `T`
   in turn, and a type given a value admits it or refuses it. So `T + [1, 2]`
   was `2` for `T` as `<1, 2>`, and `$!.type-error <0> 1` for `T` as `<0>`. Now
   they are `<1, 2, 1, 2>` and `<0, 1, 2>`.
2. **What is true is `<>` too.** So `(1 = 1) + [2]` was `<>` and is `<2>`. One
   test of the prover in TypeScript expected `a + 1 = a` to be sometimes so, of
   a name whose type lists nothing. The case it found to be so was `a` as `<>`.
   Now no case is so, and it answers `$!.unsettled`. The test sits under "what
   has no rule", and its expectation is changed.
3. **A bit layout takes no member.** `<8@Bit> + [0xff]` was `0xff`, a cast. A
   layout with a value among its terms is no layout, so it is now
   `$!.unsupported-schema-match`.

The first is the change that was asked for. The second is the one to weigh:
`<>`, read as what is true, and `<>`, read as the type of everything, are one
value, and `+` now reads it as the type.

## 4. How it is built

`+` asked nothing of its left side but a fresh copy to apply to. Now it asks the
left side to take the values in, by a method, `gather`, that every frame has. A
frame applies them in turn, as before, so a list holds each and a closure is
called with each. A type lists them. No frame is asked what kind it is.

## 5. What was run

- The fences of this record, as written.
- Tests of `+` into a type in `lib/ops/pairings.test.ts`, and the fence added to
  `doc/LANGUAGE.md`.
- `deno task test`: every suite passes, with the one expectation of 3.2 changed.
  Before it was changed, that test was the only failure.

## 6. Limits

- **A name does not hold what `+` made by being given it.** `.T (<> + vs)`
  declares the type of `T`'s value, and gives it no value, as `.T (2 <1>)` does
  today. Only a type that is written after a name is held as its value. So the
  fences above make the type inside a closure, or where it is used. This is as
  it was (a31/04), and it is the first thing a reader will meet.
- `?~` in TypeScript knows no numbers, so a claim of numbers over `<> + vs` is
  `$!.unsettled`, as it is over `<1, 2, 3>`.
- The module does not use this. `rows` still gives `mini` the list where a type
  goes.
