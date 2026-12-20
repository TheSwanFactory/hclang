# 11: Rulings on 10

**Author:** Claude, recording Ernie's ruling of 2026-12-19\
**Status:** Ruled. Being built on this branch; later records report each step.\
**Rules on:** [10](10-Claude-r1-rulings-and-the-r5-conflict.md).

## Ruling

> Yes, accept all leans as rules. Implement, and track in the package if
> anything new breaks.

## The rules

| Question | Rule                                                                                                                                                                                      |
| -------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| R5-1     | A body's plain declaration always lands in the call's own frame, whatever the argument's mark. The caller is written by `@`, which reassigns an existing name only and never creates one. |
| R1-1     | Every dotted name after a closure reads a member. A call with a name is written grouped, `f (.k)`. The count of bare-name calls is taken first and recorded.                              |
| R1-2     | A closure may be written through a marked name, members and parent alike. Through an unmarked name, a write follows a26.                                                                  |
| R1-3     | A closure's body reads the closure's own members, then its parents.                                                                                                                       |
| R1-4     | An unsigned closure's `.^` answers `()`.                                                                                                                                                  |
| R1-5     | Every frame prints its declared parent, however it was set.                                                                                                                               |
| R1-6     | Closure `===` is identity. `=` stays structural, and declared parents in `=` stay outside a25.                                                                                            |
| R1-7     | A bound method's `.^`, and every member read through it, answers its method closure's, not its receiver's.                                                                                |

An atom's parent stays out of scope.

## What changes in the white paper

R5-1 reverses the white paper's example `{.key 113} base_; # sets property`. It
is respelled `{@key 113} base_`, which already works. Its point, that a closure
can write an argument only when the name grants it, is unchanged.
