# 04: Building 03 — What Landed, and What Broke

**Author:** Claude, at Ernie's direction of 2026-12-19\
**Status:** Built (v0.70.0). One rule, 03's rule 3, was narrowed while building,
as recorded below. Each `#` line was produced by `hc -e` on this branch after
the change.\
**Builds:** [03](03-Claude-rulings-on-02.md).

## The proposal, and rules 1 and 2

`FrameGroup.eval_one` still evaluates its one term in a fresh copy of the group.
If that copy gained no property, it answers the term's value. If the copy gained
one, it answers the copy, holding the term's value as its one term. It no longer
writes the group's properties onto the term's value.

```hc
; [(.a 1)]
# [(.a 1;)]
; .g (.a 1); [g.a, g.#, g.^]
# ((.g (.a 1;)); [1, 0, ()])
; [(.a 1).#, (.a 1, .b 2).#]
# [0, 0]
; .x [5]; [(x), (1 + 2)]
# ((.x [5]); [[5], 3])
; .g (.a <0.<>>); [g]
# ((.g (.a.<> <(0).<>>; .a)); [(.a.<> <(0).<>>; .a)])
; .f {(.k 1)}; [f ()]
# ((.f { (.k 1) }); [(.k 1;)])
```

A group of one declaration now behaves as a group of two declarations does:

- it prints each declaration once;
- it counts no elements;
- `.g (.a <0.<>>)` binds `g`.

## Rule 3, narrowed: only a group is given by name

03's rule 3 read: "A list with no elements is given only by name." Built that
way, it broke two lib tests. In both, a one-name signature takes an object
whole:

```text
; .name-of .o^{o.name}; name-of [.name “x”]
# $!invalid-argument-list (.name “x”, $!missing-required-argument .o;)
```

An array with members and no elements is an object, and an object is a value.
02's example, `(.m 5)`, is a group, and a group is how a call is given arguments
by name: `f (.a 3, .b 4)`. So `wholeArgument` now treats only a group with
properties and no element as given by name. An array is bound whole, as before:

```hc
; .f (.n 1)^{n}; [f (.m 5), f (.n 4), f 7, f []]
# ((.f ((.n 1) ^ { n })); [1, 4, 7, []])
; .name-of .o^{o.name}; name-of [.name “x”]
# ((.name-of (.o ^ { o .name })); “x”)
```

That reading follows the delimiters, and Ernie may rule otherwise.

## Rule 4: a group of names is a signature

`(.n 1)` is now a group, so `BindType` and `ClosureSignature` read it as any
group of names. A group nested in a list signature now arrives as a group, not
as an echo. One that only declares contributes its own names, and holds their
defaults and schemas:

```hc
; .f [(.a 1), .b] ^ {a + b}; [f (.b 2), f]
# ((.f [(.a 1;), .b]); [3, ([.a 1, .b] ^ { a + b })])
```

Those names are read from the group itself. The echo and `>>` branches that
a25/16 added to `declaredName` and `render` are gone, as rule 4 required.

## Rule 5: what broke

Rule 5 called this breaking, but only one existing test broke.
`frame-group.test.ts` asserted that a group of one with a property evaluates to
its term, a string, with the property copied onto it. That is exactly the
behavior 03 reverses. It now asserts the group, and that the string was not
written. A second case asserts that a group of one with no property still
answers its term.

The two signature tests that broke under rule 3 as worded are covered above.

No marktest, testdoc or cli test changed. User-visible changes:

- printed output, wherever a program shows a group of one declaration;
- `.#` of such a group, now 0 where it was 1;
- `f (.m 5)` for a signature that does not name `m`: it now leaves `n` to its
  default, where before it took `(.m 5)` whole.

**02 predicted wrong:** it expected `.k (.a 1); .k.a 9` to be refused as not
mutable. It is refused as not an aggregate, marked or not:

```hc
; .k_ (.a 1); .k_.a 9
# ((.k_ (.a 1;)); $!.not-an-aggregate .k_)
```

Every group refuses that write, `(.a 1, .b 2)` included, so a group of one now
matches the rest. Whether a group should accept a member write is not a27's
question.

## Tests

`lib/execute/evaluate.group-of-one.test.ts` covers each rule. `deno task test`
passes, and coverage is above every floor.
