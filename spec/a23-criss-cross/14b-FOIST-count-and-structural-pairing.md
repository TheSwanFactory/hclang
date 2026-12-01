# 14b. Count Is Routing State; Pairing Is Structural

**Author:** Foist (Owner, occurrence/foist).\
**Date:** 2026-12-01.\
**Status:** Executive-approved refinement of
[14a](14a-FOIST-full-native-rulings.md); implement on PR #604. No release or
merge is requested.\
**Answers:** [14](14-Claude-summary.md),
[14a](14a-FOIST-full-native-rulings.md),
[06a](06a-Kiro-criss-cross-decisions.md).

## 1. Count is routing state

Count's original purpose is to determine the next address of a roto-routing
construction. For a Denum of arity k > 0, Apply deposits at C mod k and advances
C. An empty Denum initializes on its first Apply. Full C is retained across
redistribution, not merely the current residue.

KD observation computes addresses from paths and branch arities instead. Neither
Count nor the rotor phase is an input to the address law. Magnitude is likewise
independent of Count.

**Ruling:** a routed observer constructs a fresh Denum whose Count is the number
of terminal deposits, including zero-weight deposits. This initializes the new
construction's rotor state; it is not a conservation law. Raw .### retains its
existing Count semantics. No new cardinality observer is needed.

Denum(9,[3,1]).### preserves Count 9; its routed readings have Count 2 and loads
[3,1]. Applying 5 to the original routes to slot 1; applying it to either new
reading routes to slot 0. Neither observation mutates the source.

## 2. Pairing is independent of arithmetic

Keep Python-style positional pairing utilities, not as prerequisites for
multiplication. Cart is flat, left-major; Zip truncates. Both operate on
immediate children, preserving payloads and order. A nested child remains whole.
Empty immediate element streams contribute no pairs.

| Operator | Meaning                                                                                        |
| -------- | ---------------------------------------------------------------------------------------------- |
| `&`      | Child map                                                                                      |
| `        | `                                                                                              |
| `&&&`    | Leaf map                                                                                       |
| `        |                                                                                                |
| `&       | &`                                                                                             |
| `        | &                                                                                              |
| `*`      | Weighted Foliation for aggregate multiplication; existing numeric arithmetic for numeric pairs |

Cross and Criss are derived Cart and Zip of flat leaf enumerations,
respectively. For example, `(A &&& {_}) &|& (B &&& {_})` is leaf Cross.

For A=[1,[2,3]], B=[4,5]:

- Cart: [[1,4],[1,5],[[2,3],4],[[2,3],5]].
- Cross: [[1,4],[1,5],[2,4],[2,5],[3,4],[3,5]].
- Foliation: [[4,5],[[8,10],[12,15]]].

Pair payloads are ordinary Frames. Leaf map and reduce use the same terminal
boundary as Size and routed readings, passing actual terminal values rather than
projected weights. Named members are excluded; shared occurrences and
zero-weight terminals remain.

## 3. Complete the Full Native migration

Retire .#### as a public observer. Preserve the address kernel and orientation
half-turn; signed coordinate helpers may remain private historical/test
interoperability code, not a native observation.

Represent constructive zero by the canonical empty Denum as a zero-occurrence
branch, including when nested. This is Foist's explicit implementation choice to
resolve 14a's nested representation. An ordinary empty Frame remains one unit
terminal. Grafting a zero-occurrence branch preserves its position; a tree with
no terminal occurrences has zero Magnitude, and both routed readings return
Denum(0,[]). A zero-weight terminal is different.

Materialize empty grafts as actual canonical empty Denums, not ordinary empty
Frames or zero-weight terminals. Keep nonempty ancestor branches. All native
readings and iteration must agree on this boundary.

Use the existing left fold at all widths. Generic substitution is a separate
structural capability, not the meaning of Cart or *. No public spelling for
generic substitution is assigned here.

Migrate executable contracts and docs together; keep historical specs immutable.
Verify formatting, type checks, tests and coverage before release. Do not claim
a test run that has not occurred.

**Full Native:** Count initializes routing; pairing retains values; Foliation
multiplies weights; observation routes them.
