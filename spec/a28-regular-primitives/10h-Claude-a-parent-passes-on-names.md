# 10h. A declared parent passes on its names, not its elements

**Author:** Claude, at Ernie's request of 2026-12-21\
**Status:** Built on #643. This answers the inline review on #643 at `ea4fae6`,
which asked whether a key past the receiver's elements should miss or read the
declared parent's. The answer follows from 08a, so this records it and adds no
new rule.

## 1. The leak

[08a](08a-Claude-a-read-past-the-end-misses.md) has a key past the end miss "as
any unbound key does". A miss went on through the lookup graph, and the declared
parent's own lookup read its elements:

```hc
; .p [7, 8]; .q [.^ p; 9]; q .1
# 8
```

`q & {_}` is `[9]`, so `q .1` read an element that `&` does not hand out. A
closure as the parent leaked the same way: with `.p {.f 3}`, `q .1` answered
`3`. Lexical scope did not leak, since only the declared parent was asked for
elements. The review traced the leak from the source, and it measured as traced.
The argument layer's `getOwn` walked the declared chain with the same local
lookup, so it leaked too.

## 2. The ruling it follows from

08 §2 says that an index reads "what `&` hands out at that position". `&` hands
out the receiver's elements only, while names are inherited. So a key past the
receiver's elements misses, whatever its parent holds. A parent passes on its
names, never its elements.

## 3. The build

There is no bounds error, and no frame's kind is tested. The lookup now gives
the frame where it starts a turn of its own:

- `MetaFrame.lookup_start` is what the starting frame answers, and by default it
  is `lookup_here`. `Frame` overrides it to add its own elements under an index
  key, after its bindings, as 08 §2 has them.
- The traversal asks `lookup_start` of the frame where it starts, and
  `lookup_here` of each linked frame, so a linked frame answers only its names.
- `getOwn` asks `lookup_start` of the receiver, and `lookup_here` of each
  declared parent.

A number's own answer to a key is the same kind of answer: `3 .1` composes
`3.1`, and `9.8 .m` composes a typed number. It belongs to the frame where the
lookup starts, not to the names a parent passes on. Once
[11](11-HCL-a-number-hands-out-its-positions.md) landed, a number as a parent
composed for its child: `.p [.^ 3; 9]; p .1` answered `3.1`. So `FrameInt`,
`FrameDecimal`, `FrameSequence` and `FrameTypedNumber` compose in
`lookup_start`, not in `lookup_here`. A handle with a read context starts its
lookup at its target, through `lookup_start_on`. `n .1` still composes for
`.n 5`. A document's `.body` stays in `lookup_here`, since it is a computed name
and a child may inherit it.

A miss is still an ordinary miss. It walks every link, so a name the parent
binds is still found, and so is a character the lexer binds.

| Program                                                | Before    | Now               |
| ------------------------------------------------------ | --------- | ----------------- |
| `.p [7, 8]; .q [.^ p; 9]; q .1`                        | `8`       | `$!.name-missing` |
| `.p {.f 3}; .q [.^ p; 9]; q .1`                        | `3`       | `$!.name-missing` |
| `.p [7, 8]; .q [.^ p; 9]; {_ .1} q`                    | `8`       | `$!.name-missing` |
| `.p [.^ 3; 9]; p .1`                                   | `3.1`     | `$!.name-missing` |
| `.p [.a 1; 7, 8]; .q [.^ p; 9]; [q .0, q .a, q & {_}]` | unchanged | `[9, 1, [9]]`     |

`evaluate.element-keys.test.ts` claims the first row, the number parent and the
last row, and so does `hc/regular-primitives.hc`. `doc/extra/ARCHITECTURE.md`
and `lib/frames/CLAUDE.md` name the new hook. The CHANGELOG entry for a read
past the end says that a declared parent passes on its names, not its elements.

## 4. Checks

- `deno task test:all` passes: lib 308 tests, and 48 testdocs, none failed.
- lib's branches are 5329 of 5531 (96.35%). The floor needs 5310, so the margin
  is 19.
