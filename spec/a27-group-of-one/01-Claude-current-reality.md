# 01: Current Reality

**Author:** Claude\
**Status:** Measured on `c79fc6b` (v0.69.0). Each `#` line was produced by
`hc -e` on that commit.\
**Comes from:** a25's [14](../a25-signature-as-parent/14-Claude-building-13.md)
and [15](../a25-signature-as-parent/15-Claude-ruling-on-14s-open-items.md),
which recorded the duplicate print and left it out of a25.

## The symptom

A group holding one declaration prints that declaration twice:

```hc
; [(.a 1)]
# [(.a 1, .a 1;)]
; [(.a 1, .b 2)]
# [(.a 1; .b 2;)]
```

Two declarations print once each. Only a group of one misbehaves.

## The cause

`FrameGroup.in` sends a group of one term to `eval_one`. Its comment reads: "A
group of one answers its term, carrying the group's properties." It evaluates
the term in a fresh copy of the group, then copies every property that copy
gained onto whatever the term answered:

```ts
target.meta_pairs().forEach(([key, value]) => {
  result.set(key, value);
});
return result;
```

That is right for `(x)` and `(1 + 2)`, which declare nothing, so nothing is
copied and grouping is only precedence:

```hc
; .x [5]; [(x), (1 + 2)]
# ((.x [5]); [[5], 3])
```

It goes wrong when the one term is a declaration. What the declaration answered
then receives the declared property:

- **`(.a 1)`** answers the echo of `.a 1`, a `FrameLiteral` atom. The echo gains
  a member `a`, so it prints its own text, `.a 1`, and then its member, `.a 1;`.
- **`(.a <s>)`** answers the name `.a`, a `FrameSymbol`. The name gains `a.<>`,
  and it already holds `>>`, its out frame. It prints that link as a member:

```hc
; [(.a <0.<>>)]
# [(.a, .>> $:FrameGroup.128; .a.<> <(0).<>>;)]
```

`lib/frames/CLAUDE.md` says: "Write only what the operation created. What an
operation is handed is read-only (#419)." The group did not create its term's
answer, but it writes the group's properties onto it. No leak was found, because
each evaluation answers a fresh echo or a fresh name. That holds because of what
the terms answer today, not because of any rule.

## What else it breaks

The answer is an atom carrying members, not a group, so it does not behave as a
group:

```hc
; .g (.a 1); [g.a, g.#, g.^]
# ((.g (.a 1, .a 1;)); [1, 1, ()])
; [(.a 1).#, (.a 1, .b 2).#]
# [1, 0]
; .k (.a 1); .k.a 9; [k]
# ((.k (.a 1, .a 1;)); ($!.not-an-aggregate .k); [(.a 1, .a 1;)])
; .g (.a <0.<>>); [g.a]
# (($!.name-missing “$:Frame.31.g”;); [$!.name-missing “$:Frame.31.g”;])
; [“” (.a 1)]
# [“(.a 1, .a 1;)”]
```

- `(.a 1)` counts one element, and `(.a 1, .b 2)` counts none.
- Neither aggregate path, a member write nor `.^`, reaches what `.k` holds.
- `.g (.a <0.<>>)` declares nothing. Its value is the name `.a`, so the
  statement reads as `.g .a`, a member path.
- The string form repeats the duplicate.

A closure body inherits all of it:

```hc
; .f {(.k 1)}; [f ()]
# ((.f { (.k 1) }); [(.k 1, .k 1;)])
```

## What depends on the current shape

Three places read a lone declaration as its echo or its name, and would change
with it:

- `BindType` (`lib/ops/type-operations.ts`) reads `(.n 1)^{…}` as a signature of
  one name with a default: "a lone declaration whose value declares no name is
  itself the signature".
- `ClosureSignature.wholeArgument` (`lib/frames/closure-signature.ts`) treats an
  argument that is an echo as "an argument given by name". So `f (.m 5)` binds
  `m` and does not take `(.m 5)` as the whole argument:

  ```hc
  ; .f (.m 1)^{m}; [f (.m 5), f ()]
  # ((.f ((.m 1) ^ { m })); [5, 1])
  ```

- `ClosureSignature.render` and `declaredName` follow an echo's binding, or a
  name's `>>`, back to the group it came from (a25/16). They exist only because
  of this shape.

`access-footprint.ts`'s `pathAtom` also looks through a group of one term. That
is the precedence case, `.y_ (.n) 9`, and does not change.
