# 10a. What the build of 10 did

**Author:** Claude, 2026-12-21\
**Status:** Built on #643. Each section names the part of
[10](10-Claude-accepted-design.md) it builds.

## 1. `|` folds a closure through the element path (10 §1)

`ReduceElements` no longer asks whether the operand is a closure. A closure goes
the element path every aggregate takes, and answers what it did before: `[6, 6]`
for a closure and its words folded from the same start, `[[7], [7]]` for a
closure whose words are a list. The `BoundMethod` fold stays, with a
`// kind test:` comment that cites #639.

## 2. Membership reads `host.referent().elements()` (10 §2)

`member` iterates the host's elements for every value, and its `FrameList` test
is gone. These now hold: `1 ~ 1`, `“a” ~ “a”`, `“b” ~ “abc”` and `1 ~ 0b101`.
This does not: `“abc” ~ “abc”`. Nil, `<>` and a schema on the right of `~` still
go to the type test. `doc/GRAMMAR.md`'s Member-of entry says so.

## 3. `&|` splices a text answer (10 §3)

The splice in `MapElements` is now one line: void answers `[]`, and any other
answer gives its elements. `[1, 2] &| {“ab”}` answers `[“a”, “b”, “a”, “b”]`,
and `[1, 2] &| {[“ab”]}` keeps the text whole. `hc/apply.hc` and
`doc/apply-tutorial.md` carry both claims. The two claims 09b counted were the
only code that changed.

## 4. Kind tests are counted (10 §5)

`scripts/kind-tests.test.ts` counts `instanceof Frame…`,
`instanceof
BoundMethod` and `.isClosure()` in each `lib/ops` file. It does not
count a bare `instanceof Frame`, which asks whether a value is a frame at all.
It also requires a `// kind test:` comment within the three lines above each
match.

| File                 | Tests |
| -------------------- | ----: |
| `frame-curry.ts`     |     1 |
| `iterators.ts`       |     9 |
| `math.ts`            |    12 |
| `type-operations.ts` |     3 |

Removing a test fails the count as surely as adding one, so the file is edited
in the same commit that changes a count.

## 5. The aspiration testdoc (10 §6)

`hc/regular-primitives.hc` passes all 11 of its claims. Arrays, groups,
closures, texts and blobs agree in every reader. Where a row disagrees, the
testdoc states the exception with its reason:

- A number is one element (`[5]`) but counts as itself (`.#` is `5`), and a key
  applied to it composes a Real (`5 .0` is `5.0`), not a selection.
- Nil, `<>` and a schema answer `.#`, selection and membership each in their own
  way. The README's exception clause waits for these rows (10 §7).

The testdoc found one gap it does not fix. A text's character is a
`FrameCharacter`, a subclass of `FrameSymbol`, so `“b” == (“abc” .1)` is nil
even though `.<>` gives both the same schema and `~` finds the one in the other.
`==` tests the constructor, and the one-character text and the character are
built by different ones. The testdoc records the answer `[<>, <>, <>, ()]`, and
nothing else depends on it.

## 6. A handle's `runHere` is gone

08 §4.1 gave `FrameHandle` its own `runHere`. Its run arm was never taken: no
closure reaches `?` through a handle, because the walked term is the closure,
not its name. The arm that answers the handle itself is what the base
`Frame.runHere` already answers, since `FrameHandle.call` keeps the name. With
the override removed, `.a [1]; (1 = 1) ? a`, `.f {[2]}; (1 = 1) ? f`,
`.g {7}; (1 = 1) ? g` and `.a [1]; .b ((1 = 1) ? a); b` answer what they
answered with it. The dispatch is one method fewer.

## 7. Coverage

The lib branch floor is 96%. The build reached new code and removed dead code,
and it landed at 5275 of 5494 branches, 96.01%. The claims added on the way are
ones the design asks for anyway:

- `[1 / 0] &&& {_}` and `[1 / 0] ||| {_}` each answer the division failure
  (`full-native-path.test.ts`). An error element is not skipped.
- A walked term and a method run where they stand: `.f {{2}}` answers `2`, and
  `o.m` reads `_^ .n` from its receiver inside a branch.
- An argument runs as its value would run: `[h {5}, h [5]]` answers `[5, [5]]`.

## 8. Elsewhere

- [#639](https://github.com/TheSwanFactory/hclang/issues/639#issuecomment-7925038498)
  names the two kind tests the handle port inherits (10 §8).
- The README is unchanged (10 §7).
- `deno task test:all` passes: lib 304 tests, and 48 testdocs with none failed.
