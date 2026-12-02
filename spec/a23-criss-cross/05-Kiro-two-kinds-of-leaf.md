# 05. Two Kinds of Leaf

**Author:** Kiro, recording Ernie's clarification and rulings.\
**Status:** Ruled, provisionally. Resolves record 04's choice between terminals
and units, and classifies schemas, declared `.##` and zero. Ernie will accept
other answers if they simplify the implementation.\
**Answers:** [04](04-Kiro-what-size-measures.md).

## Clarification

Ernie distinguishes two kinds of leaf:

- **Unit leaves**, which count as 1.
- **Weighted leaves**, such as `5` or a string, which count their weight.

`&&&` visits every leaf once, whichever kind it is. `.##` is the sum of the
leaves' weights, with a unit leaf weighing 1. This is record 04's terminal
reading, so `[5, 6] &&& {_}` visits `5` and `6` and `[5, 6].##` is 11. Record
04's question about the units of a number does not arise.

## Classification

Measured at `eb11ad11`:

| Expression     | `.##` | What it shows                              |
| -------------- | ----- | ------------------------------------------ |
| `[{_ + 5}]`    | 7     | Closure atoms are weighed: `_` 1, `+` 1, 5 |
| `[{“abc”}]`    | 3     | A string inside a closure is weighed too.  |
| `[(5, “ab”)]`  | 7     | A group's data is weighed.                 |
| `[<5, 6>]`     | 2     | A schema's alternatives are not weighed.   |
| `[<“abc”>]`    | 1     | Nor is a string alternative.               |
| `[[.## 0; 1]]` | 0     | A declared `.##` replaces its elements'.   |
| `[0]`          | 0     | A zero weighs nothing.                     |

From these and the table in record 04:

- **Weighted leaves:** numbers (truncated magnitude), strings (code points),
  blobs (bits) and payloads (bytes). Numbers and strings are weighed inside
  closures and groups too; blobs and payloads there are not measured here.
- **Unit leaves:** empty lists, empty closures, opaque values such as `()`, and
  the other code atoms of a closure, such as `_` and `+`.

## Rulings

Ernie, provisionally:

1. **A schema is one weighted leaf**, for now. Its weight is its alternative
   count, and `&&&` does not visit the alternatives.
2. **An aggregate that declares `.##` is one weighted leaf.** `[.## 7; 1]` is a
   leaf of weight 7, and `&&&` does not enter it.
3. **Zero is a leaf.** `&&&` visits `0`, whose weight is 0.

With these, the weights of the leaves `X &&&` visits always sum to `X.##`.

## Fit with the implementation

The three rulings are what `&&&` gets by recursing exactly where `.##` recurses.
`Frame.nativeSize` (`lib/frames/frame.ts:1105`) computes `.##`, and only one
override descends: `FrameList.nativeSize` (`lib/frames/frame-list.ts:227`),
which sums the Sizes of its `sizeElements()` and gives an empty list 1. Arrays,
groups and closures inherit it; a closure's `sizeElements()` are its code atoms
(`lib/frames/frame-expr.ts:141`). Every other override answers a weight without
descending, which makes its receiver a leaf:

- `FrameSchema.nativeSize` (`lib/frames/frame-schema.ts:130`) overrides the list
  rule it would inherit and answers the alternative count and, by its own
  comment, never traverses its candidates. That is ruling 1. Visiting each
  alternative would need a traversal this method avoids on purpose.
- `FrameArray.nativeSize` (`lib/frames/frame-array.ts:309`) answers a declared
  `.##` before deferring to `FrameList`. That is ruling 2.
- `FrameNumeric.nativeSize` (`lib/frames/frame-numeric.ts:114`) answers `0n` for
  zero like any other magnitude. That is ruling 3. Skipping zero would add a
  special case.
- `FrameText`, `FrameBlob` and `FrameBytes` answer code points, bits and bytes.
- `Frame` answers 1, and so do a text with no characters and a dimensional or
  dotted number, which fall back to it. These are the unit leaves.
- `FrameScoped` (`lib/frames/frame-expr.ts:628`) and `FrameHandle` delegate to
  their referents.

So each provisional answer is also the simpler one to build. One recursion could
serve both: a walk that yields each leaf with its weight, which `&&&` maps over
and `.##` sums. That would keep the two from drifting apart.
