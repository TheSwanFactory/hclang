# A Size Member May Hold a Value

**Author:** Claude, recording Ernie's ruling of 2026-11-29\
**Status:** Ruled and implemented in v0.62.8.\
**Answers:** [12](12-Claude-denum-as-parent.md), G1, and
[19](19-Claude-dot-begins-a-receiver-path.md), "The Count is half settled".

## The question

Record 19 let a method bind a member named `#`, with `. .# 7`, but reading
ignored it. Asked which way to lean, Claude proposed honouring a declared size
member whatever it holds. Ernie:

> agree

## What was wrong

An aggregate could already answer its own Count or Size, but only when the
member was a method:

```hc
; [.# {2}; 10, 20, 30] .#
# 2
; [.# 2; 10, 20, 30] .#
# 3
```

No other member behaves that way: `[.toText “hi”; 10] .toText` answers `“hi”`. A
value applied to a name selects the member (record 17), and what the member
holds does not decide whether it is found. So this was a bug.

## The rule

A member named `#` or `##`, on the aggregate or a declared parent, answers for
that size operator. A value is the answer. A method is run, as before.

```hc
; .lap_ [.# 0; .tick_ {. .# ((_^ .#) + 1);}; 10, 20, 30];
; lap_.tick_ (); lap_.tick_ ();
; lap_.#
# 2
; lap_ & {_}
# [10, 20, 30]
```

- **The answer must be a Count**, as a method's must: `[.# “two”; 10].#` is
  `$!.declared-observation .#`.
- **The elements are untouched.** `&`, `.0` and printing see the real elements,
  so a declared Count may disagree with the number of them. A method could
  already make it disagree; a value is a shorter spelling of the same thing.
- **`.###` and `.####` follow**, since they are built from `.#` and `.##`.
- **Only `#` and `##`.** A member named `###` or `####` stays an ordinary
  property, as before. Claude's proposal said "the four size operators"; two are
  declarable, and that is unchanged.

## What it settles

- **G1 of record 12.** `[.# count; a, b…]` is a structure: it prints its Count
  and reads back, where a method printed as source, `[.# { c }; 3, 1]`.
- **G3 of record 12, the Count half.** With record 19, a mutating method
  advances its own Count in place.

One thing to know when using both: `. (.0 + (_^ .#)) v` appends only while `.#`
is the number of elements. An aggregate that declares its own Count needs
another way to find its end.

## Still open

1. **G2 of record 12:** building an instance from a list of loads without
   running the class's declared Apply.
2. Whether to move `hc/denum.hc` to the parent-based layout. Nothing in the
   interpreter now blocks G1 or G3; `denum.hc` is unchanged by this record.
3. `..`, and `.` outside a method (record 19, #601).

## What changed in the interpreter

`observationDeclaredBy` in `lib/frames/declared-protocol.ts` looked the member
up with `methodDeclaredBy`, which answers only a closure. It now takes the
member whatever it holds, and checks a value by the rule it already applied to a
method's answer.
