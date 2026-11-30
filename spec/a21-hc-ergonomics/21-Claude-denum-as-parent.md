# A Denum Is an Array of Its Loads, With the Class as Its Parent

**Author:** Claude, recording Ernie's direction of 2026-11-29\
**Status:** Implemented in v0.62.8.\
**Answers:** [12](12-Claude-denum-as-parent.md), which measured this layout as
an experiment and reverted it, and its gaps G2, G3, G4 and G5.

## Direction

Record 12 quotes what Ernie intended: "Denum is a constructor that becomes the
parent of that data structure." It ran that layout once, uncommitted, and listed
what blocked it. Records 18 to 20 closed the gaps about a Count. Told that the
layout existed only in that record and a scratch patch, and that building an
instance from loads still needed a workaround, Ernie:

> CAN YOU PLEASE IMPLEMENT BOTH OF THOSE FOR REAL?

Claude read "both" as the layout, and building an instance from loads.

## 1. A path may end in the parent (G2)

The gap: `loads | [.^ denum-class; .# C]` runs the class's Apply on every load,
so it deposits them and does not collect them. The experiment collected under a
second parent with no Apply and then re-parented.

No new rule is needed. `.^` is a name, and a name applied to a name is a path
(record 17), so `.d_.^ base` is the name of the parent of what `d_` holds, and a
value applied to it declares that parent. It answered
`$!.parent-not-declarable .^`, because `.^` failed as soon as it was evaluated,
before the path could form. That was the bug.

```hc
; .Base [.apply {7}; .kind “base”];
; .make {.d_ (_ | [.# 9]); .d_.^ Base; d_};
; .x (make [3, 1]);
; [x.#, x & {_}, x 5]
# [9, [3, 1], 7]
```

The elements are collected as plain data, and the class is named afterwards.

- The first name sets the authority, as for any path: `.d.^ Base` is
  `$!.not-mutable .d`.
- A cycle is refused as any parent declaration is.
- `.^ base` with no path is unchanged. A value applied to it where no aggregate
  is being built is still `$!.parent-not-declarable .^`, and in a method that
  may not write its receiver, `$!.method-not-mutating .^`. The refusal now comes
  when the value arrives, not when the name is evaluated.

## 2. The Denum class

```hc
.denum-class [
    .apply_ {.s (_.##); .count (_^ .#); .loads (_^ & {_}); .k (loads.#);
      (is-count s) ? {
        .i ((k = 0) ? 0 : {count %% k});
        . (.0 + i) (((k = 0) ? 0 : {loads (.0 + i)}) + s);
        . .# (count + 1);
      } : {s}};
    ./ {…};
    .toText {“Denum(” (_^ .#) “,” (_^ & {_}) “)”}
  ];
.Denum {…  .d_ ((args .1) | [.# (args .0)]); .d_.^ denum-class; d_  …};
```

A Denum is `[.^ denum-class; .# C; w0, w1, …]`. It holds its Count and its loads
and nothing else, where it held seven entries. The methods are on the class,
once.

Each line of `apply_` is a rule from an earlier record: `. (.0 + i) v` is a path
through the receiver and a computed name (records 18 and 19), which also appends
the first load to an empty Denum; `. .# v` binds the Count (record 20).

**Apply depends on the handle (G3).** This was the part of Ernie's note record
12 called "not yet defined". It is now what any mutating method does:

```hc
; .d_ (Denum [2, [3, 1]]); d_ 5; “” d_
# “Denum(3,[8, 1])”
; .f (Denum [2, [3, 1]]); .g (f 5); [“” f, “” g]
# [“Denum(2,[3, 1])”, “Denum(3,[8, 1])”]
```

**Breaking.** A Denum has no `count` and `loads` fields. Read it as any Frame:
`d.#` for the Count and `d & {_}` for the loads. Without `“”` it prints as
`[.# 2; 3, 1]`, where it printed its fields and all its methods. `hc/kd.hc`, the
tests and the 007 bridge read the fields and now read the Frame. The printed
form through `“”` and every operator and observer answer as before: all 30
claims of `hc/denum.hc` pass unchanged.

## 3. What changed natively, and what did not

Ernie's standing condition is to hear before native Denum code is deleted. One
function's reads were replaced, and nothing else was removed.

- **`recognizeDenum` reads different state.** It read the `count` field and the
  `loads` field. It now reads the stored Count under `#` and the array's own
  elements. That is the whole of what the layout forces.
- **The rebuild-and-compare guard is kept**, with one addition. Typed equality
  compares members and elements and does not reach the declared parent, so the
  guard now also requires the source's parent to be `==` to the rebuilt Denum's.
  Without that, any `[.^ K; .# 2; 3, 1]` would have been negated as a Denum.
- **`.###` no longer needs recognition** to rebuild a Denum, since the derived
  path reads the same Count and loads. It is still recognized first, and that
  code is not removed.
- **A unary `-` now looks through a name.** `- d` answered `.- d` unevaluated
  when `d` was a handle. The constructor used to answer a literal and now
  answers what a name holds, which exposed it.

Record 12 listed native code that "becomes unnecessary" under this layout: the
rebuild-and-compare recognition and the forgery guard. **None of it is
deleted.** Whether to delete it is Ernie's call.

## 4. The other gaps of record 12

- **G4, a re-parented aggregate prints its old parent.** It no longer arises:
  the Denum is given one parent, once.
- **G5, the class loaded twice.** The guard compares parents by typed equality,
  not identity, so a Denum built by a program that imported `hc/denum.hc` and
  one built by `.###` are both recognized, and are `==`.

## Still open

1. Whether to delete the native recognition that the layout makes redundant
   (section 3).
2. A parent declared through a path is not printed: a constructed Denum shows
   `[.# 2; 3, 1]`, while a parent declared in a literal is shown. Whether the
   printed form should show it is undecided.
3. `_^` inside a branch closure does not answer the method's receiver, which is
   why `apply_` reads the loads before its branch. This is older behaviour and
   was not looked into.
4. `hc/rotor-router.hc` still uses the field layout.
5. `..`, and `.` outside a method (record 19, #601).
