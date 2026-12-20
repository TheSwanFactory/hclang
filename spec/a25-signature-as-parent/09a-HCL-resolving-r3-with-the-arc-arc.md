# 09a: Resolving R3 with the ARC Arc

**Author:** HCL (Claude), from Ernie's direction of 2026-12-19\
**Status:** Research and a proposal. Nothing here is ruled or built. Answers
marked "today" were produced by `hc -e` on this branch (`e4f75f8`, v0.67.3);
each `#` line quotes the last answer of the line above it. Answers marked "under
the rule" are reasoned, not run.\
**Answers:** [09](09-HCL-no-more-special-cases.md), rule R3 and choice C1.

## The direction

Ernie, after 09:

> We had a whole ARC thread in history package for this. Research and write 09a
> about how to resolve 3

## What the History already says

The thread is History
[10E — The Handle, Not the Object](https://app.quilt.bio/b/protology/packages/occurrence/history/tree/latest/10E-the-handle-not-the-object.md)
and
[11E — The ARC Arc](https://app.quilt.bio/b/protology/packages/occurrence/history/tree/latest/11E-the-arc-arc.md).
Both are drafted from Ernie's account, and neither is yet vetted by him.

10E §3 quotes the Onward! 2017 paper for the rule HC took from BitC:

> every object is in principle mutable, but as long as it is only referenced
> from immutable handles the compiler can safely share a single instance between
> them.

10E §5 states the rule in three parts:

1. immutable handles share one instance freely;
2. mutable handles are declared aliases of each other;
3. when mutation meets an immutable handle, the value is copied, where Rust
   would refuse the program.

11E §6 records Ernie's conjecture, "ARC + linear types + BITC effect typing",
and divides the work:

| Mechanism          | Case                                                         | In 09            |
| ------------------ | ------------------------------------------------------------ | ---------------- |
| Linear types       | a value nothing else holds is written in place               | R2, row 1        |
| BitC effect typing | the marker on the name says where writes may happen          | R2, rows 2 and 3 |
| ARC                | a shared value is copied only when its count shows it shared | R3               |

So 09's R2 and R3 are the 11E conjecture. HC built the first two parts. **R3 is
the ARC part, and it was never built.** The paper's own sentence depends on it:
"only referenced from immutable handles" is something the interpreter cannot
know today.

## The rule that resolves R3

**A value is in one of two states, by who holds it.**

| State  | Held by                                                            | Writes                                 |
| ------ | ------------------------------------------------------------------ | -------------------------------------- |
| open   | mutable names only, or nothing yet                                 | in place, seen by every mutable holder |
| frozen | at least one immutable name, or an aggregate that is itself frozen | none, ever                             |

**A holder of the other kind never joins. It takes a copy.** The newcomer
copies, so the holders already there keep what they have.

This is Rust's rule, either writers or readers, enforced by copying instead of
refusal, as 10E §5 says. It keeps all three parts of 10E's rule:

- frozen values are shared freely (part 1);
- an open value's mutable holders still alias each other (part 2);
- the copy happens where the two kinds meet (part 3).

A literal starts open, and nothing else holds it. Binding it first to an
immutable name freezes it where it is, with no copy. That is 11E's linear case.

## Checked against today's answers

Seven lines, with today's answer and the answer under the rule.

```hc
; .x_ [.a 1]; .y x_; .x_.a 5; [x_.a, y.a]
# [5, 5]
; .y [.a 1]; .x_ y; .x_.a 5; [x_.a, y.a]
# [5, 5]
; .xs [[.a 1]]; .e_ (xs .0); .e_.a 5; [xs, e_]
# [[[.a 5;]], [.a 5;]]
; .x_ [.inner [.a 1]]; .y x_; .x_.inner.a 5; [x_, y]
# [[.inner [.a 5;];], [.inner [.a 5;];]]
; .x_ [.a 1]; .ys [x_]; .x_.a 5; [x_.a, ys]
# [5, [[.a 5;]]]
; .x_ [.a 1]; .z_ x_; .z_.a 5; [x_.a, z_.a]
# [5, 5]
; .o [.n 0; .set_ {@n _;}]; .r (o.set_ 9); [o.n, r.n]
# [0, 9]
```

| Line | The crossing                                 | Under the rule                  |
| ---- | -------------------------------------------- | ------------------------------- |
| 1    | immutable `y` joins open `x_`                | `y` takes a copy: `[5, 1]`      |
| 2    | mutable `x_` joins frozen `y`                | `x_` takes a copy: `[5, 1]`     |
| 3    | mutable `e_` joins an element of frozen `xs` | `xs` keeps `[[.a 1;]]`          |
| 4    | as line 1, with the write one level down     | `y` keeps `[.inner [.a 1;];]`   |
| 5    | frozen `ys` takes open `x_` as an element    | `ys` keeps `[[.a 1;]]`          |
| 6    | two mutable names                            | no crossing: `[5, 5]`, as today |
| 7    | a mutating method through an immutable name  | no change: `[0, 9]`, as today   |

Lines 1 to 5 are the leaks 09 calls F7, plus two more. Lines 6 and 7 are what
must not change.

## How much machinery it needs

### One bit, not a count

The copy at a crossing has to know which parts of a value are frozen. A frozen
part can be shared with the copy. An open part cannot, or line 4 leaks again one
level down. So the copy takes the open spine and shares everything frozen.

That needs one fact per value: open or frozen. It is a reference count kept to
one bit, an old idea: Wise and Friedman's
"[one-bit reference count](https://link.springer.com/article/10.1007/BF01932156)"
(1977) distinguishes a value known to have one reference from every other.

The bit only ever goes from open to frozen. Nothing has to notice when a holder
goes away, which a full count would need and which a garbage-collected host does
not offer.

### What a full count would add

ARC proper, as 11E §6 describes it, copies only when the count shows a value is
shared at the moment of the write. Lean 4 and Koka do this: Lean's manual says
its primitive operations
"[copy shared data but modify unshared data in-place](https://lean-lang.org/doc/reference/4.37.0-rc2/Run-Time-Code/Reference-Counting/)",
and Perceus calls the style "functional but in-place" (11E §6).

A count would save the copy in two cases the bit cannot see:

- an immutable name that joined an open value and has since gone away;
- an immutable newcomer whose value is never written afterwards.

It costs a decrement at every scope exit, and 11E's two debts come due: cycles,
and synchronization.

There is also a mismatch. Swift's rule is "copy unless uniquely referenced".
Under it, line 6 would copy, and two mutable names would stop aliasing. HC's
count would have to count frozen holders only, and the write would have to move
_them_ to a copy. That is the forward reference Ernie asked about: an open value
knowing which immutable holders watch it.

**Lean: build the bit first, and treat the count as an optimization to
measure.** The bit gives R3 exactly. The count changes only how many copies are
made.

### What exists already

| Needed                                         | Exists today                                              |
| ---------------------------------------------- | --------------------------------------------------------- |
| which kind of holder a name is                 | yes: the effect marker on the name                        |
| a copy that shares members                     | yes: `instanceCopy`                                       |
| copying only the path a write touches          | yes, for methods: `copyOnWriteTarget` and `heldBy` (#401) |
| the open or frozen bit                         | no                                                        |
| noticing a crossing when a name is bound       | no: assignment unwraps and shares                         |
| noticing a crossing when an aggregate is built | no: line 5                                                |
| the copy before a member write through a name  | no: only before a mutating method                         |

The path copy already holds at depth for a method:

```hc
; .o [.in_ [.a 1]; .poke_ {.in_.a 5;}]; .r (o.poke_ ()); [o.in_, r.in_]
# [[.a 1;], [.a 5;]]
```

So the work is the bit, and three places that consult it: binding, construction
and a member write.

## One hazard found on the way

A count, or a walk that freezes an aggregate, must survive a frame that contains
itself. Today a plain call can make one, through 09's F12:

```hc
; .x_ [.a 1]; .f {.p _; p}; f x_; x_
# [.a 1; .p [.a 1; .p $:FrameArray.217;];]
```

The body's `.p _` landed in the caller's `x_`, so `x_` now holds itself as `p`.
Under 09's R5 the declaration lands in the call's own frame and no cycle forms.
R5 should be built before, or with, the bit.

## Choices for a ruling

- **A1. The two states, and "the newcomer copies".** This is the proposal.
- **A2. Mutable names keep aliasing each other** (line 6). 10E §5 says they are
  declared aliases. A ruling should confirm it, because Swift's rule would end
  it.
- **A3. Bit before count.** Lean: yes, above.
- **A4. When a mutable newcomer copies.** At the binding, or at its first write.
  **Lean: at the first write**, which `copyOnWriteTarget` already does for
  methods. A name that only reads then never copies.
- **A5. Is a plain key in an open aggregate a frozen holder?** In line 4,
  `inner` has no marker and `x_` does. Today the write through `x_.inner` lands
  in place with either spelling. If a plain key freezes its value, that write
  becomes a copy that replaces the member. **Lean: a key's marker decides, as a
  name's does**, but this changes answers and no record has measured how many.
- **A6. Passing a mutable name to a call** lends it, as today, and is not a
  crossing. Binding the argument under an immutable name inside the body is one.

## What this does not settle

- **Cost.** No copies were counted. 11E §6 already proposes the experiment:
  count copies, count operations and in-place updates on real programs. It now
  has a concrete baseline, the bit, to compare a count against.
- **Concurrency.** 11E's second debt is untouched.
- **Closures and scopes.** A closure keeps the scope it was written in. Whether
  that scope is an open or a frozen holder of what it names was not examined.

## Not checked

- The "under the rule" column is reasoned from the rule, not run.
- A5's reach across the bundled `hc/` files.
- 10E and 11E are unvetted drafts of Ernie's account. This record relies on
  their statement of the rule, not on their history.
- The one-bit literature beyond the two sources linked.
