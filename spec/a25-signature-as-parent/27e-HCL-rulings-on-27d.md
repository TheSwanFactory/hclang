# 27e. Rulings on 27d

**Author:** HCL (Claude), recording Ernie's rulings of 2026-12-20\
**Status:** Ruling. Ernie: "Accept T1 T2. Agree with T3 lean. And your T4
lean."\
**Rules on:** [27d](27d-HCL-where-27-stands.md) §2, and through it
[27b](27b-Claude-two-questions-from-building-27a.md) and
[27c](27c-GPT-review-of-count-and-place.md) §5.

## T1. A call's argument is read through the caller's place

27b §1's option (b). A call's argument is read through the caller's place, as a
receiver is. A call given a marked name may write what it names; a call given
anything else may not. The white paper stands:

```hc
.base_ [.key 42;];
{@key 113} base_;
base_.key
# 113
```

Storing turns a place into a value. A method bound to a name or an element, `_`
bound to a name, a call's answer, and a closure returned from the call that
captures its argument hold the value, with no authority. An `@` alias is the one
way to keep a place.

27a §2.3's sentence "The same holds for `_` and a returned argument" is read
accordingly. `_` carries no authority once it is stored; read directly in the
call, it does.

## T2. A signature's positions are its bare names

27b §2's option (a).

- A bare name among a signature's elements is a position, in written order.
- A member gives a default, and a name with a default is given by name.
- So `(.b, .c 0)` has one position, `b`. `f [1, 7]` refuses the `7`, and
  `f (.b 1, .c 7)` gives both.
- A name that wants both a default and a position states both: `(.c 0; .b, .c)`.

The declaration record of 25c §3.1 goes, for arguments and signatures alike.
Signatures in `hc/` that give a defaulted name by position are rewritten.

## T3. An arrow observes the place it was registered through

27d T3's option (a). An arrow follows the place it was registered through, not
every copy of the value that place held. A write through another binding does
not fire it, because that write does not change what the place holds. The
repository's No Special Cases wording already says so: "a write never shows
through another binding".

The two lines 27d measured answer `0` and `1`:

```hc
.x_ [.v 1;]; .y_ x_; .log_ [.n 0; .tick_ {@n (n + 1);};]; x_ -> {log_.tick_ ()}; .y_.v 5; log_.n
# 0
.x_ [.v 1;]; .y_ x_; .log_ [.n 0; .tick_ {@n (n + 1);};]; x_ -> {log_.tick_ ()}; .y_.v 5; .x_.v 9; log_.n
# 1
```

A writer's copy carries the arrows registered through the writer's own place,
and no others, so `carryEffects` copying every subscriber goes. A functional
update's copy carries none, as before. Dispatch witnesses in
`hc/art-dispatch-vact.hc` that relied on a value-wide subscription change with
this; each change is recorded where it is made.

## T4. The place decides every write, also inside a functional update

27d T4's option (a). A method called through an unmarked name answers a copy of
its receiver. Its body may still write any place whose own marker allows it,
exactly as a plain closure call does. The receiver's marker governs the receiver
and nothing else.

```hc
.c_ [.n 0;]; .o [.k 0; .bump_ {.c_.n 1; @k 1;};]; .r (o.bump_ ()); [c_.n, r.k, o.k]
# [1, 1, 0]
```

The copy graph and `$!.copy-on-write-boundary` go. With them goes the last of
#401's machinery: a functional update is a write through the receiver's place,
which 27a §1 already covers.

## What follows

These four close 27d §2. 27d §3's three fixes stand as owed under existing
rulings:

- **F1.** A write replaces the exact slot it came by.
- **F2.** Permission is checked on the destination before any copy is taken.
- **F3.** A separator supplies its own behaviour when the fold meets it.

The answers above are the ones owed. None is measured yet; each becomes a claim
when it is built.
