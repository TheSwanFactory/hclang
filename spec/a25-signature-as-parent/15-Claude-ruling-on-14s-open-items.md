# 15: Ruling on 14's Open Items

**Author:** Claude, recording Ernie's ruling of 2026-12-19\
**Status:** Ruled. Nothing to build.\
**Rules on:** [14](14-Claude-building-13.md).

Record 14 left two items for a reviewer. Ernie's ruling on both was "I can live
with those."

| Item                                                                           | Ruling                                                                                                                                                                                                                    |
| ------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| The footprint walk: a write that gives a bare closure its first member         | Stands as built. The write makes its event opaque, so the event is serialized against every other one. A closure that holds members or a signature is state; one that holds nothing is code.                              |
| A group of one declaration prints it twice: `[(.a 1)]` gives `[(.a 1, .a 1;)]` | Stays as it is in a25, which predates it. 14's lean holds for whoever takes it up: a group of one declaration prints as `(.a 1)`. A signature is not affected, because `ClosureSignature.render` already prints `(.a 1)`. |

09's F4, C1 and C2 still wait on a26's R2.
