# 14: Building 13 — What Landed, and What Broke

**Author:** Claude, at Ernie's direction of 2026-12-19\
**Status:** R4 and every gap 13 ruled are built (v0.69.0). One gap found on the
way predates a25 and is recorded below, not built. Each `#` line was produced by
`hc -e` on this branch after the change.\
**Builds:** [13](13-Claude-ruling-r4-and-the-remaining-gaps.md).

As in [12](12-Claude-building-11.md), every break is listed under the rule that
caused it, with what was done about it.

## R4: a closure's signature is its parent

`withSignature` no longer stores a signature in a private field. It sets the
declared parent of a copy of the closure, and a call reads `ClosureSignature`
from that parent each time. `EvaluationScope.call` puts the closure itself,
through a handle that reaches only its members and declared parents, after the
argument and before the receiver. The signature therefore places no defaults: a
name left open is found by lookup.

```hc
; .f (.a 1, .b) ^ {a + b}; [f (.b 2), f [5, 6], f.^, f (.a 3, .b 4)]
# ((.f (.a 1; .b)); [3, 11, (.a 1; .b), 7])
; .f_ (.a 1) ^ {a}; .f_.a 3; [f_ (), f_ (.a 4), f_.a]
# ((.f_ (.a 1, .a 1;)); (3); [3, 4, 3])
; .s_ [.a 1]; .f s_ ^ {a}; .s_.a 5; [f ()]
# ((.s_ [.a 5;]); (.f [.a 5;]); (5); [5])
; .f_ {a + b}; .f_.^ (.a 1, .b); [f_ (.b 6), f_ [1, 7]]
# ((.f_ ((.a 1, .b) ^ { a + b })); ((.a 1; .b)); [7, 8])
```

The closure's own member beats the signature's default, and the argument beats
both. A signature changed after signing is read as it is now. Writing `.f_.^`
signs a closure.

**C3, a required name**, is still refused before the body runs:

```hc
; .f (.a 1, .b) ^ {a + b}; f (.a 2)
# ((.f (.a 1; .b)); $!invalid-argument-list (.a 2, $!missing-required-argument .b;))
```

A schema check reads the default the same way, from the signature as it is now.

**C4, `BindType`'s guess,** is unchanged: `.f (.a, .b) ^ {…}` names `f`.

**Broke, as expected:** four `ClosureSignature` unit tests. They asserted that a
default was placed in the call frame. They now assert that it is not.

## F8: `^` with a frame on the right

`BindType` used to ignore a right operand that was not a closure. It now sets
that frame's parent, following 13's reading of R2:

```hc
; .B [.t 1]; [B ^ [.b 3], (B ^ [.b 3]).t]
# ((.B [.t 1;]); [[.b 3; .^ [.t 1;];], 1])
; .B [.t 1]; .x_ [.b 3]; B ^ x_; [x_.t]
# ((.B [.t 1;]); (.x_ [.b 3; .^ [.t 1;];]); ([.b 3; .^ [.t 1;];]); [1])
; .B [.t 1]; .x [.b 3]; .y (B ^ x); [y.t, x.^]
# ((.B [.t 1;]); (.x [.b 3;]); (.y [.b 3; .^ [.t 1;];]); [1, ()])
; .B [.t 1]; [B ^ 5, (B ^ 5).t]
# ((.B [.t 1;]); [5, 1])
```

A literal and a marked name are changed in place. A plain name gets a copy, and
`x` keeps no parent. An atom has no identity to share, so its copy takes the
parent. A cycle is refused, `$!.cyclic-parent .^`, as `setParent` refuses it.

Nothing broke.

## R1-5a and R1-5b: printing a parent

The parked `a25/r1-5-parent-printing` patch was applied, with the changes below.

**R1-5a.** `loadClassNames` marks every name the class file declares as a
runtime class (`runtime-class.ts`), and a parent so marked does not print. That
covers the Denum class every Denum names. In 12 its print filled every Denum
print with the whole class.

```hc
; [5.###]
# [[5]]
```

**R1-5b.** A closure with a declared parent prints as `(P ^ { body })`. Its own
members do not print:

```hc
; .f_ (.b, .c 0) ^ {b}; .f_.k 3; [f_, f_.k]
# ((.f_ (.c 0; .b)); (3); [((.b, .c 0) ^ { b }), 3])
; .z (.a <0.<>> 2)^{a}; .y (.n 1)^{n}; [z, y]
# ((.z ((.a <(0).<>> 2) ^ { a })); (.y ((.n 1) ^ { n })); [((.a <(0).<>> 2) ^ { a }), ((.n 1) ^ { n })])
```

**Broke, as 12 predicted:** two places printed an echo whose name was later
given a parent, and the echo now shows that parent. One is a claim in the
recursion-limit section of `GRAMMAR.md`
(`(.recur-box_ [.^ [.+ { _^ + _ };]; 1, 2])`), the other a lib test of the same
program. A third test printed a `^`-signed closure as `{ x }` and now reads
`(.x ^ { x })`. All three expectations were updated: a parent the program set
prints (R1-5a(b)).

**Broke, not predicted: the parked spelling did not read back.** The patch
printed a parent as `(.^ P);`. A group scopes the declaration inside it, so that
text sets the group's parent, not the frame's:

```hc
; .y [.b 3; (.^ [.t 1;]);]; [y.t]
# ((.y [.b 3;]); [$!.name-missing “$:FrameHandle.218.t”;])
```

A parent now prints bare, `.^ P;`, which reads back:

```hc
; .y [.b 3; .^ [.t 1;];]; [y.t, y]
# ((.y [.b 3; .^ [.t 1;];]); [1, [.b 3; .^ [.t 1;];]])
```

**Broke, not predicted: a group prints its members before its elements.** A
signature such as `(.b, .c 0)` keeps `.c 0` as a member and `.b` as an element,
so it printed as `(.c 0; .b)`. Read back, that text binds the first position to
`c`. Print order is iteration order by design (`FrameList.toStringArray`), so
the printer was left alone. Instead, `ClosureSignature.render` prints a parent
that holds only names, each with its schema and default, in written order:

```hc
; .f (.b, .c 0) ^ {b + c}; [f]
# ((.f (.c 0; .b)); [((.b, .c 0) ^ { b + c })])
; .f ((.b, .c 0) ^ { b + c }); [f [1, 7], f (.b 2)]
# ((.f ((.b, .c 0) ^ { b + c })); [8, 2])
```

A parent that holds anything but names prints as any frame does. That includes
an element that declares no name, a member no term declares, or a parent of its
own. A group of one declaration answers what the declaration answered: the echo
of `(.n 1)`, or the name `.a` of `(.a <s>)`. `render` follows either back to the
group.

## The footprint walk

The walk read `.c_.a 9` as a call to `c_`. Closures were also never state
(`isState`), so a write to one was neither predicted nor checked. Now:

- The head of a member write, and each name before the member, is read as the
  holder of the next name. A closure in that place is the frame written, not
  code to walk.
- A closure that holds members or a signature is state. A call to it reads it,
  so a write to its member conflicts with a call.
- A closure that holds nothing is still code, so a footprint walked before a
  write that gives it its first member could not have counted the readers of it.
  Such a write makes its event opaque, which serializes it.

The third point is my call, not a ruling. It is the conservative choice: the
alternative, counting every closure as state, made every method read a state
read and broke ten footprint tests that pin exact read sets.

Nothing broke.

## Found, not built

**A group of one declaration prints it twice.** On `master` too:

```hc
; [(.a 1)]
# [(.a 1, .a 1;)]
```

`(.a 1)` answers the echo of `.a 1`, which carries the group's member. It still
works as a signature: `(.a 1)` signs a closure with one name and a default, and
`render` prints it as `(.a 1)`. **Lean:** a group of one declaration prints as
`(.a 1)`. That is a question about what a one-term group answers, not about
signatures, so it is left for a ruling outside a25.

**A test of rendering deep values failed once in about ten runs**:
`recursion-limit.test.ts`, "displaying a value nested past the host stack". It
searches for the depth at which rendering overflows the host stack and then
renders again at that depth, so the result depends on the JIT. The test was not
changed and passed in every later run.

## Still open

09's F4: signing through a marked name leaves that name unsigned, because a
closure is read as itself and not as a handle. It waits on a26's R2, with C1 and
C2.
