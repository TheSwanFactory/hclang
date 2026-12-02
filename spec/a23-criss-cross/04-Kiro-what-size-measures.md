# 04. `&&&` Iterates Over What `.##` Measures

**Author:** Kiro, recording Ernie's answer.\
**Status:** Open. Settles the leaf questions of record 03 and names the choice
that remains.\
**Answers:** [03](03-Kiro-leaf-enumeration.md).

## Answer

> The simple answer (which may not be easy) is that `&&&` should iterate over
> what `.##` measures.

## What `.##` measures

`doc/GRAMMAR.md:182` defines `.##` as represented quantity. `nativeSize` in
`lib/frames/frame-list.ts:227` computes it for lists, and each Frame class
supplies its own. Measured at `eb11ad11`:

| Expression            | `.##` | Rule                                       |
| --------------------- | ----- | ------------------------------------------ |
| `[1, [2, []]]`        | 4     | Lists sum their children's Sizes.          |
| `[]`, `[[]]`          | 1     | An empty list is one terminal.             |
| `5`, `[-2.7]`         | 5, 2  | A number is its truncated magnitude.       |
| `[0]`, `[0, 0]`       | 0     | So a zero contributes nothing.             |
| `“ab”`                | 2     | A string is its code points.               |
| `[(1, 2)]`            | 3     | A group sums its data.                     |
| `[<1, 2>, 3]`         | 5     | A schema counts alternatives, not deeper.  |
| `[{_ + 1}]`           | 3     | A closure counts its body's terms.         |
| `()`, `[()]`          | 1     | An opaque value is one occurrence.         |
| `[.meta [1, 2]; [3]]` | 3     | Properties and metadata are excluded.      |
| `[[.## 7; 1], 2]`     | 9     | A declared `.##` wins over the elements.   |
| `.x [a, b]; [x, [x]]` | 6     | A shared branch counts at each occurrence. |

Blobs measure bits and payloads measure bytes (`doc/GRAMMAR.md:184`). An
aggregate that contains itself is refused with `$!.cyclic-aggregate .##`.

## What this settles in record 03

- **Question 1, what is a leaf.** `&&&` descends where `.##` descends and stops
  where it stops. It enters lists, groups and closures, whose elements are their
  code atoms. It stops at numbers, strings, blobs, payloads, schemas, opaque
  values and empty lists. It refuses cycles with the same error.
- **Question 4, named properties.** Properties, metadata and declared parents
  are not visited.
- **Sharing.** A shared branch is visited at each occurrence.

## The choice that remains

`.##` adds up weights. It does not count leaves, because `[5, 6].##` is 11 and
`[0].##` is 0. Ernie's answer can be read two ways, and the readings differ only
inside a terminal:

- **Terminal reading.** `&&&` visits each terminal whose Size `.##` adds.
  `[5, 6] &&& {_}` visits `5` and `6`. `[0] &&& {_}` visits `0`. The invariant
  is that `X.##` equals the sum of `t.##` over the terminals `t` that `X &&&`
  visits.
- **Unit reading.** `&&&` visits each unit `.##` counts, so `(X &&& {_}).#`
  equals `X.##`. `[5, 6]` yields 11 items, `[0]` yields none, `“ab”` yields two
  code points, a blob yields its bits and a schema yields its alternatives.

The unit reading has one more property. A Denum's loads are the `.##` of each
immediate child (`doc/GRAMMAR.md:188`), so under the unit reading the i-th child
of `X` yields exactly load i of `X.###` items. `&&&` would then enumerate the
Denum. The terminal reading has no such tie.

"Which may not be easy" fits the unit reading better, because it has to say what
each unit is:

1. **Numbers.** It must say what the five units of `5` are: five `1`s, the
   ordinals `0` to `4`, or something else. It must also say what happens to the
   sign and fraction that `.##` drops, as in `-2.7` giving 2.
2. **Declared `.##`.** `[.## 7; 1]` measures 7 but holds one element. Possible
   answers: the aggregate supplies its own `&&&` as a member, the way it
   supplies `.##`; or `&&&` refuses; or `&&&` treats it as one terminal, which
   breaks the invariant.
3. **Empty lists and opaque values.** Each counts 1, so each must yield one
   item. That item is most likely the value itself.

The terminal reading needs only the second answer, because there a declared
`.##` aggregate can be one terminal whose Size is 7.

## Still open from record 03

- **Question 2.** Does the body receive the value alone, or a path and value
  pair?
- **Question 3.** "Iterate" and both invariants suggest a flat result rather
  than a tree with its leaves replaced. Ernie has not ruled on this.
- **Question 5.** The order is presumably that of `nativeSize`, depth-first and
  left to right.
- **Question 6.** Is there a matching `|||`?
- **Question 7.** Does this settle #498?
