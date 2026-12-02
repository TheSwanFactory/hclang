# Historical record — superseded by a23/16

The executable experiment and its task were removed after the Full Native
checkpoint passed. The following documents the earlier experiment, not the
current language or executable commands. See Git history for its sources.

# a23 — path readings and weighted Foliation

Research code for spec [a23](../../spec/a23-criss-cross/README.md), records 11,
12a and 13. It is not part of the shipped runtime and changes nothing under
`lib/`; it imports the KD kernel `lib/frames/kd-signed-xor.ts` only to compare
against it.

```sh
deno task test:path-readings        # 8 tests, also part of test:all
deno task experiment:path-readings  # prints the grouping table
```

`expected-output.txt` is the committed output of the second command. The table
is drawn from a fixed seed, so it is the same on every run, and the test suite
fails if it changes.

## What it models

A tree is a counting-number leaf or an ordered list of trees. Record 11's path
reading deposits each leaf's weight at the load named by its path: each index is
read as a load of a Denum the length of its own list, embedded into the common
width by padding each half separately, and the path's indices are composed by a
left fold. The two address laws are record 10's:

- untwisted, `.##*`: `i ⋆ j = i ⊕ j`;
- twisted, `.##^`: `i ⋆ j = (u ⊕ v) + (s ⊕ t ⊕ θ(u, v))·d`, as `kdMultiplyLoads`
  routes slot pairs.

Weighted Foliation is record 12a's: a copy of `b`, scaled by each leaf's weight,
replaces every leaf of `a`.

## The grouping table

Each row draws 1000 pairs of random trees, nested at most to the stated depth
and with no list longer than the stated length, and compares two things at their
common width:

- **Agree:** the twisted reading of their Foliation against `kdMultiplyLoads` of
  their own twisted readings. Pairs are split into nested and flat operands.
- **Untwisted failures:** the untwisted reading of their Foliation against the
  XOR convolution of their own untwisted readings.

Record 13 reads the result: the left fold agrees with the binary product for
every pair below width 16, and for flat operands at every width tested, up to
32.

| File                    | Role                                                                                                       |
| ----------------------- | ---------------------------------------------------------------------------------------------------------- |
| `path-readings.ts`      | Trees, index embedding, the two address laws, the path reading, weighted Foliation and a seeded generator. |
| `report.ts`             | The grouping table and its Markdown rendering.                                                             |
| `path-readings.test.ts` | Record 12a's examples and witness, agreement with `kdEmbedLoads` and `kdMultiplyLoads`, and the table.     |
| `expected-output.txt`   | The committed table.                                                                                       |
