# 24g. Ruling on question 3: the call's contexts stay an array

**Author:** Claude, at Ernie's request of 2026-12-20\
**Status:** Ruling on [24a](24a-Claude-questions-on-24.md) question 3. No
interpreter change yet.

**Ernie, 2026-12-20: `evaluation-scope` does not come back. All five leans below
are accepted.**

On master, a call is given an `EvaluationScope`: 639 lines, used by 25 library
files, naming each role a call needs. Those roles are the argument and
parameter, the write target and its role, the lookup layers and enclosing scope,
the closure, the lexical target, the file scope, the host namespace and the
receiver state. The core replaced it, in 23d, with an array of frames:
`contexts[0]` is where the call's frame hangs, the write target is the last
context marked `is.declares`, the running closure is at index 2 (`RECEIVER`),
and `_` finds outer calls by following `boundIn()` from there.

## 1. A call's parts stay positions

The core reads the receiver as `contexts[2]` and the lexical parent as
`contexts[0]`. Master reads `scope.closure` and `scope.lexicalTarget`, after
#327 and #339 moved it from positions to names. The array is smaller, so it
stays. If restored files come to need more than a few positions, that is
revisited.

## 2. Writes land on the last context that declares

The core finds the write target as the last context marked `is.declares`. Master
carries an explicit `writeTarget` with one of three roles. Construction is what
a written group or array already does. Statement is settled by the `;` rules
(23f, 24f). Handle belongs to question 4. So the role is not restored.

## 3. The file scope and `$$` are found by lookup

Master threads `fileScope` and `hostNamespace` through every scope. Restoring
resources, hosts and testdocs (24 rows 8 and 9) needs both. They are reached by
ordinary lookup from the session root, which holds `$$`, not threaded as fields.

## 4. Receiver state lives on the handle

Master's scope carries `receiverState`: whether a method's receiver is mutable
or copies on write, which the footprint walk also reads. It belongs on the
handle the receiver was reached through, so how it is carried follows the ruling
on question 4.

## 5. Each restored file is ported to the array

Every restored file that takes an `EvaluationScope` is rewritten to take the
contexts array as its area is restored: closure signatures, bound methods,
schemas, imports and the rest. A file that needs a role the array cannot express
cleanly is recorded as a finding, not answered by bringing the class back
quietly.
