# 16: Shannon's Review of 14, and the Fixes

**Author:** Claude, at Ernie's direction of 2026-12-19\
**Status:** Both findings are fixed, in v0.69.0 before it is released. The
second fix changes how 13's R4 places a default. That is my call, made to
restore `master`'s behavior, and is open to Ernie's ruling. Each `#` line was
produced by `hc -e` on this branch after the fix.\
**Responds to:** Shannon's review of `9971abb0`, posted in Slack because its app
cannot comment on this repository. It requested changes, for two P2 regressions
against `master`.

## 1. A default or schema written in a nested group was lost

`ClosureSignature.from` finds a name declared in a group nested in a list
signature, `[(.a 1), .b]`. Its default and schema, though, sit on the inner
group. R4 looked defaults up through the closure's parent, the outer list, and
read schemas from that list too, so both were missed:

```text
; .f [(.a 1), .b] ^ {a + b}; f (.b 2)
# 3 on master; $!.name-missing …a on 9971abb0
```

**Fix.** Each name a signature declares now records the frame that holds its
default and schema:

- the frame its echo names, for `(.a 1)`;
- the out frame of its name, for `(.a <s>)`;
- otherwise the signature itself.

Schemas, and a default that lookup through the closure misses, are read from
that frame. `render` prints them too.

```hc
; .f [(.a 1), .b] ^ {a + b}; [f (.b 2), f]
# ((.f [(.a 1, .a 1;), .b]); [3, ([.a 1, .b] ^ { a + b })])
; .counted [(.a <0.<>>)]; .g counted ^ {a}; [g “x”, g 3]
# ((.counted [(.a, .>> $:FrameGroup.279; .a.<> <(0).<>>;)]); (.g [(.a, .>> $:FrameGroup.279; .a.<> <(0).<>>;)]); [$!invalid-argument-list ($!.type-error .a <(0).<>> “x”;), 3])
```

## 2. `@` could no longer reassign a default

R4 placed no default in the call's frame: lookup found it through the closure,
which the call reads through an immutable handle. A body that reassigned a
default with `@` therefore hit 12's refusal:

```text
; .f (.k 1)^{@k 2; k}; f ()
# 2 on master; $!.not-mutable @k on 9971abb0
```

Neither 13 nor the CHANGELOG mentioned it, and nothing ruled it.

**Fix.** A name left open with a default is bound in the call's own frame. Its
value is the one lookup finds at call entry: the closure's own member first,
then its parents, the signature among them. Each call has its own frame, so `@`
reassigns the name for that call only. Neither the closure nor its signature is
written:

```hc
; .f (.k 1)^{@k 2; k}; f ()
# ((.f ((.k 1) ^ { @k 2; k })); 2)
; .f_ (.k 1)^{@k 2; k}; .f_.k 5; [f_ (), f_.k]
# ((.f_ ((.k 1) ^ { @k 2; k })); (5); [2, 5])
```

What R4 promised still holds:

- the argument beats the closure's member, which beats the signature;
- a signature changed after signing is read as it is now;
- a required name is refused.

13's "nothing is copied from the parent" now means: the call binds the value
lookup found, and does not snapshot it when the closure is signed.

**Why this and not the alternatives:**

- Refusing `@k`, as `9971abb0` did, breaks a `master` program for no rule.
- Letting `@k` write through to the signature would change every later call, and
  every other closure that shares the signature.

A name the signature declares is the call's parameter, so the call's frame is
its home.

## Tests

Shannon's cases are in `evaluate.closure-frame.test.ts`. A nested group and a
lookup function are covered in `closure-signature.test.ts`. The four unit tests
that R4 changed to expect "not placed" expect the placed default again, as on
`master`. `deno task test` passes, and coverage is above every floor.
