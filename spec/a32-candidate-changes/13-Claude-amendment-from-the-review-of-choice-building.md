# 13. Amendment from the review of choice building

**Author:** Claude (Opus 5.6), 2026-12-26\
**Follows:**
[12](12-Claude-a-choice-builds-by-the-option-that-names-every-field.md)\
**Status:** Built. 12 §2 read the ruled rule at the top level only, and the
review of #676 found two shapes where a choice still dropped a field with no
error. The rule is now read at every depth. Every answer below was measured:
"12" on #676 as it was reviewed, and "now" on the branch as it stands.

## 1. What 12 missed

12 asked each option, before it was built, whether it names every field the
object holds. That cannot see inside a field, and it cannot know which option a
nested choice will end up using.

With `.A <[.a <4@Bit>;]>`, `.B <[.a <4@Bit>; .b <4@Bit>;]>`,
`.X <[.h <4@Bit>; .t <A>;]>`, `.Y <[.h <4@Bit>; .t <B>;]>` and
`.Q <[.a <4@Bit>; .b <4@Bit>; .c <4@Bit>;]>`:

| Asked                               | v0.83.4 and 12       | Now                          |
| ----------------------------------- | -------------------- | ---------------------------- |
| `<X, Y> \| (<X, Y> 0x123)`          | `[0b0001, [0b0010]]` | `[0b0001, [0b0010, 0b0011]]` |
| `<<A, Q>, B> \| (<<A, Q>, B> 0x12)` | `[0b0001]`           | `[0b0001, 0b0010]`           |

In the first, `X` and `Y` both name `.h` and `.t`, and `X` passes over `.b`
inside `.t`. The elements of a repetition did the same. In the second, `Q` names
both fields, so the nested choice was asked first on its account; `Q` lacks
`.c`, and the nested choice fell back to `A`.

## 2. The rule, at every depth

A choice builds by its first option, as they are written, whose build passes
over no field the object holds, at any depth. When there is none, it builds by
its first option that builds.

The build itself answers whether it passed over a field, and nothing predicts
it. A sequence passes over a member it does not name, a repetition over any
named member of its list, and each over what its parts passed over. The reason a
refused build gives is unchanged.

One answer 12 gave is withdrawn. When an option names every top field and drops
one deeper, 12 asked it ahead of an earlier option that drops a top field. No
option is whole there, so the order written now decides, as it did before 12:
`<A, X, Y> | [.a 0x1; .h 0x2; .t [.a 0x3; .z 0x4;];]` is `[0x1]`. No parsed
object is in that case, since the option that parsed it is whole. The rows of 12
§3 are all as they were.

## 3. What was measured

4,500 random choices from each of two generators, nested up to three deep, each
on six blobs and two objects written by hand. The first writes a sequence's
fields in any order, and the second always in the same order.

| Outcome of `S \| (S v)`, where `S v` is an object | v0.83.4 | 12    | Now   |
| ------------------------------------------------- | ------- | ----- | ----- |
| any order: rebuilt                                | 5,270   | 5,541 | 5,686 |
| any order: other bits                             | 420     | 149   | 4     |
| same order: rebuilt                               | 5,307   | 5,623 | 5,819 |
| same order: other bits                            | 512     | 196   | 0     |

Nothing that was rebuilt is lost, and no parse changes. The 3,296 programs of 12
§4 answer as they did in 12: they hold neither shape of §1.

A choice may now build an option and then prefer a later one, so the time can
double with each level of nesting where both options hold the nested part. Ten
such levels took about 5 ms, where 12 took 1.

## 4. One shape that is left

The 4 are options that name the same fields in another order. With
`.K <[.a <0x1>; .b <4@Bit>;]>` and `.M <[.b <4@Bit>; .a <4@Bit>;]>`,
`<K, M> 0x21` is parsed by `M`, and `<K, M> | (<K, M> 0x21)` is `[0x1, 0b0010]`,
the bits of `0x12`. `K` passes over nothing, so this rule has no ground to
refuse it: a field is asked for by its name, and not by its place. v0.83.4
answers the same. Writing `M` first is the way round it.
