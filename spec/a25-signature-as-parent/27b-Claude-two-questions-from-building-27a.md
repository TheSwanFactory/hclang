# 27b. Two questions from building 27a

**Author:** Claude, 2026-12-20\
**Status:** Questions for Ernie. Everything else in 27a is built (25c §7, §8).

Building [27a](27a-Claude-rulings-on-26a-and-27.md) found two places where its
wording meets another ruling that it did not mention. Each question gives the
conflict, the options, and a lean.

## 1. Does a call's argument carry the caller's authority?

27a §2.3 rules that a method bound to a name carries no write authority, so
`.m x_.set_; m 9` leaves `x_` alone. That is built. It adds: "The same holds for
`_` and a returned argument." A returned argument already carries none, since a
call's answer has left the names that reached it.

`_` is the open part. The white paper (`hc/white-paper.hc`, "Names") and
`doc/GRAMMAR.md` both teach that a body writes its caller through the argument
when the caller passed a marked name:

```hc
.base_ [.key 42;];
{@key 113} base_;
; base_.key
# 113
```

If `_` carries no authority, `{@key 113} base_` answers `$!.not-mutable @key`,
and `{_.set_ 9} y_` answers an updated copy and leaves `y_`. Both were built and
pass every test once the claims change; the white paper's core example is one of
them.

- **(a) The argument is a value.** A call never writes its caller. The white
  paper and GRAMMAR teach writing a caller's value with a path or a mutating
  method instead: `.base_.key 113`, `base_.set_ 113`.
- **(b) The argument is read through the caller's place.** As a receiver is: a
  call given a marked name may write what it names, and a call given anything
  else may not. What turns a place into a value is storing it: a method bound to
  a name or an element, `_` bound to a name, a call's answer. The white paper
  stands.

**Lean: (b).** It is the rule 25c §7 already uses to count bindings: a call's
argument and its receiver are read through the caller's place, which is why
neither is counted. It keeps one rule for receivers and arguments. It also
matches 27a §1, "an `@` alias holds a place, and a call's receiver is one",
without making the argument the one exception.

## 2. What gives a signature its positions without the declaration record?

27a §2.8 removes the declaration record (25c §3.1): named binding reads members,
positional binding reads elements, a member-supplied name wins, and elements
fill the names left over. For a call's argument this works. `f (.b 2, .a 1)`
binds `a` 1 and `b` 2, and an argument meant to give names only terminates its
declarations, `f (.m 5;)`, as 26a §3.5 says.

The record also gives a signature its names' written order. In
`(.b, .c 0) ^ {b + c}`, `.b` is an element and `.c 0` is a member whose
declaration answered the element `0`. Without the record nothing ties that `0`
to `c` except guessing by identity. Today `f [1, 7]` is `8`: `b` is 1 and `c`
is 7. R1-5b's claim is that names print and read back in written order.

- **(a) Positions are the signature's bare names; a name with a default is given
  by name only.** `(.b, .c 0)` has one position, `b`, so `f [1, 7]` refuses `7`,
  and `f (.b 1, .c 7)` gives both. This is 26a's "a bare name in a signature
  supplies its own behavior". Signatures in `hc/` that take a defaulted name by
  position would be rewritten.
- **(b) A signature's positions are its members in written order, then its bare
  names.** Member order is insertion order, so `(.c 0, .b)` keeps its order, but
  `(.b, .c 0)` reads as `(.c 0, .b)`. Mixed signatures would be reordered.
- **(c) A signature keeps its written order.** The record stays, for a closure's
  parent only, and an argument is read as 27a §2.8 says. The record then tells a
  signature its own names and nothing else.

**Lean: (a).** It is the rule 27a states, applied to signatures as to arguments,
so no record remains. A default is what a name has when no one gives it, so
giving it by name is the natural spelling. It is also the smallest change in
meaning: a signature with no defaults, which most are, keeps its positions.

Meanwhile the branch keeps (1b) and (2c): `_` keeps the caller's authority, and
the record stays. With it, every answer 27a §2.8 names for an argument already
holds, `f (.b 2, .a 1)` included.
