# 29. Where the place rides once the handle is gone

**Author:** Claude, 2026-12-20\
**Status:** Two questions for Ernie, each with a lean. Found while starting the
port of [26](26-Claude-the-port-mapped.md) §5 as
[27](27-HCL-the-flute-on-the-port.md) §6 reorders it, on PR #632 at `709d55d1`.
No port code is written yet.

## 1. The finding

27 §6 says "the fold carries the place", and then "the handle, `heldCopy` and
the held-name machinery are deleted". [28](28-Claude-building-27e.md) left the
place on the handle, as [27d](27d-HCL-where-27-stands.md) §1 says it would be
"for now". Moving it is the next step, and the step 26 §4 warned about: "Kept,
it becomes fold state that remembers each answer's holder, which is a handle
under another name."

A read's place is a holder, a key and the marker of the path's first name. Six
things consume it today, all through `FrameHandle`:

| Consumer                                         | Example                    | Outlives the fold in      |
| ------------------------------------------------ | -------------------------- | ------------------------- |
| A member setter's path                           | `.x_.a.b 5`                | the setter's `MemberPath` |
| A method bound through a selection               | `x_.a.set_ 5`              | `BoundMethod`'s receiver  |
| A call's argument (27e T1)                       | `{@key 113} base_`         | the callee's scope        |
| An alias in the callee, through that argument    | `@key 113` inside the call | the callee's scope        |
| An arrow's observed slot (27e T3)                | `x_.b -> {…}`              | the effect registry       |
| A reparent through an unmarked name (a25/13, F8) | `p ^ x`                    | nothing: used at once     |

Each one is reached by a value passing through `called_by`, `call` or `apply`,
whose parameters are frames. The fold knows the place of its running answer, but
it never calls the consumer directly: it dispatches, and the place has to cross
that dispatch. Today it crosses as the frame itself, which is why the handle
needs its twelve transparency overrides (26 H10).

So "the fold carries the place" is not yet a design. It says where the place
starts, not how it crosses dispatch.

## 2. Questions

### 1. How does a place cross dispatch?

**Options.**

- **(a) An optional argument.** The place is plain data, not a frame. The fold
  holds it beside its running answer and passes it as an optional last argument
  to `called_by` and `call`. A consumer that outlives the fold stores it: the
  setter's `MemberPath`, the `BoundMethod`'s receiver state, the callee's
  contexts. Nothing wraps a value, so H10 goes, and so does every
  `instanceof FrameHandle` outside the handle (fifteen sites in four files). The
  cost is a parameter on the 25 definitions of `call` and `called_by`, of which
  only the forwarding ones must pass it on.
- **(b) A side channel.** The fold sets "the current place" around each
  dispatch, and a consumer reads it. No signature changes, but the place is then
  dynamic state that any nested evaluation can see or clobber, which is the
  mutable context stack `EvaluationScope` was written to remove.
- **(c) Keep a slim handle.** Strip `FrameHandle` to the place alone and keep it
  as a frame. Least work, and it is what 27 §6 rules out.

**Lean: (a).** It is the only option that deletes the handle without hiding it.
A parameter is visible at every call that forwards it, so a place that fails to
cross is a type error, not a silent read without authority. The selection `x_.a`
answers its own place from the fold's: the fold asks the applied term for the
place after the running one (a method every frame answers, `undefined` by
default), which is dispatch rather than a test of how the term was written.

### 2. Does the port ship in #632?

#632 is green at `709d55d1` and is the whole of 27e: count, place, positions,
fold. The port touches about 27 files and changes no answer (26 §5: "Everything
#632 ships today keeps its answers through the port").

**Options.**

- **(a)** #632 ships now as v0.72.0. The port is a pull request of its own, on
  top, with the same claims as its test.
- **(b)** The port lands in #632 before it ships.

**Lean: (a).** Ernie asked earlier whether design issues are caught sooner in
one pull request than in several. For the port the answer is no: it changes no
answer, so every claim #632 ships is already the port's test, and question 1 is
the one design issue it raises. Shipping first means a reviewer reads the
semantics and the refactor separately, and the port starts from a released
version rather than a moving branch.
