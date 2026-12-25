# 06. Corrections to 01, found by building the REST half of step 7

**Author:** Claude (Fable 5.2), 2026-12-25\
**Follows:** [01](01-Claude-candidate-changes.md),
[02](02-HCL-rulings-and-sequence.md),
[05](05-Claude-corrections-from-step-7-claims.md)\
**Status:** The REST half of step 7 is built: 10.1, 10.2, 10.3, the first row of
10.4 and the first two rows of 10.5. One is built otherwise than 01 wrote it
(§1). Three reach further than 01's rows (§2, §4, §5), and this record says how
far. Each answer below was measured against a loopback server, on the branch of
the claims half for "before" and of this step for "now", unless it says it was
read.

## 1. 10.1: a cookie is redacted as the pair it is sent in

01: "redact each credential in the form the worker sends it, and each value its
jar holds."

A server that echoes the credential it was sent into `etag`:

| Root's scheme                                             | Before                                         | Now                                    |
| --------------------------------------------------------- | ---------------------------------------------- | -------------------------------------- |
| `basic`                                                   | `"Basic dXNlcjpww6Rzc3dvcmQ="`                 | `"Basic [redacted]"`                   |
| cookie: one configured, two learned, `fresh=…` and `v=1`  | `"[redacted]; fresh=fake-learned-cookie; v=1"` | `"[redacted]; [redacted]; [redacted]"` |
| cookie, then a body sent as `charset=iso-8859-1`, as text | `“hé”`                                         | same                                   |

The first form is as 01 wrote it. The second is not. A cookie is redacted as the
`name=value` pair a request carries, the configured ones and the learned ones
alike, and not as its value alone.

The value alone was built first and measured. A server chooses the values of the
cookies it sets, and many are one character. With `v=1` in the jar, every `1` in
a released header was redacted, `charset=iso-8859-1` among them. The charset is
read from the released `content-type`, so the read of the third row answered one
bytestring where it had answered `“hé”`. The pair is the form the worker sends,
so 01's reason for the change still holds: nothing is guessed.

What this leaves: a cookie's value echoed without its name is released. The
configured cookie had the same gap before, since it was redacted as written,
which is also a pair.

## 2. 10.2: the count left the decision

01: "a request is counted when it is about to be sent, as a hop is. Code that
goes: one of the two sequences, a first send's and a hop's, which differ only in
this order."

| Five reads of a grant of three requests, each `resource-credential-refused` | Before                                                     | Now |
| --------------------------------------------------------------------------- | ---------------------------------------------------------- | --- |
| Requests spent                                                              | 3, and the fourth and fifth are `resource-budget requests` | 0   |

How it is built, and what else it moves:

- **The authority decides, and counts apart.** `prepare` counts nothing.
  `spend`, which was `prepareHop`, counts a first request and a hop alike. Both
  transports call the two in that order. Nothing lies between them in the
  simulator, so its counts are as they were.
- **What is written once is three checks,** the time left, the token and the
  time left again. The two sequences still differ before them, a decision for
  one and a ceiling and a target for the other, and after them, where an effect
  must have its request id.
- **The count checks again** what a wait may have changed: revocation, lifetime,
  each grant's base and the budget. So one answer other than a count changes,
  read and not measured: a first request whose token renewal outlasts its
  grant's lifetime is refused `resource-budget lifetime`. It was sent. A hop was
  already refused so.
- **A grant with no request left** is still refused at the decision, before a
  token is renewed.
- **One refusal still follows the count:** an effect whose intent record cannot
  be appended answers `resource-evidence` and has spent a request. The count
  comes first there so that no intent is recorded for a request the chain then
  refuses.

## 3. 10.3: as 01 wrote it

`send` answers `resource-unbound` on every worker, and the refusal is recorded
with the caller's stub. The message carries only that stub now. A worker started
with no options still registers one grant under its base, which `authorize`
reaches, and the tests that drove `send` use it so. One of their rows had no
counterpart: a stub whose URL is not the request's. A path that escapes the base
stands in its place.

## 4. 10.4, first row: the reason, and how much is refused

A definition that names a parent not yet registered:

| Message                        | Before                                  | Now                                   |
| ------------------------------ | --------------------------------------- | ------------------------------------- |
| `ready`                        | 10 s, then "REST worker startup failed" | "REST worker startup failed", at once |
| `authorize`, for any id        | `resource-transport closed`             | `resource-unbound`, recorded          |
| the requests a grant has spent | 0                                       | same                                  |

01 gave no reason. It is `resource-unbound`, since no grant of that worker is
bound: the definitions before the faulty one are not installed either. `ready`
refuses, which is what the startup check of `loadRestConfig` reads.

## 5. 10.5, first two rows

| Config                                             | Before                                          | Now                                        |
| -------------------------------------------------- | ----------------------------------------------- | ------------------------------------------ |
| A child with `path: 5`, or a list                  | `TypeError: written.endsWith is not a function` | `REST attenuation path is invalid: <base>` |
| A child with `path: null`                          | read as no path                                 | the same refusal                           |
| Evidence `made/x.jsonl` inside the root            | refused, and `made` is left in the root         | refused, and nothing is made               |
| Evidence through a link to a directory in the root | refused                                         | same, and nothing is made                  |
| Evidence that is a link to a file the root holds   | accepted, and written inside the root           | refused                                    |

The first row is refused where a child's other fields are, when its policy is
derived. The second follows: `null` is no more a path than `5` is.

01: "The directory is made first because a path's symlinks are resolved from a
parent that exists." They are now resolved from the nearest step that exists,
the path itself when it does, and nothing below that step can be a link. That is
what the last row follows from. No row of 01 has it; it is the fault the rule
was written against, reached another way.

An evidence file that is a link to a file not yet made is accepted, and every
append to it fails, so each request answers `resource-evidence` and nothing is
written in the root. That is as before.
