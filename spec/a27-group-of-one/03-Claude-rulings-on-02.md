# 03: Rulings on 02

**Author:** Claude, recording Ernie's ruling of 2026-12-19\
**Status:** Ruled. To be built.\
**Rules on:** [02](02-Claude-proposal-and-questions.md).

Ernie: "Accept the leans." Each lean of 02 is now the rule:

| #        | Rule                                                                                                                                                                                                             |
| -------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Proposal | A group of one term answers the group when evaluating the term gave the group a property, and answers the term's value when it gave the group nothing. Nothing is written onto a value the group did not create. |
| 1        | `(.a 1)` answers the group, `(.a 1;)`.                                                                                                                                                                           |
| 2        | A group that declares nothing stays transparent: `(x)` is `x`, and `(1 + 2)` is `3`.                                                                                                                             |
| 3        | A list with no elements is given only by name, so `f (.m 5)` binds `m` to 5. A one-name signature takes nothing from it as a whole.                                                                              |
| 4        | `(.n 1)` is a signature as any group of names is. The echo and `>>` cases a25/16 added to `ClosureSignature` go away.                                                                                            |
| 5        | This is a breaking change, released as a minor version. The record that builds it lists every break.                                                                                                             |
