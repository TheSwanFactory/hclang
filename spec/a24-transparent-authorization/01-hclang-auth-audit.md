# 01 — HC authorization audit and edit

**Status:** Preliminary source audit; implementation verification pending.

## Question

Does HC require authentication credentials or authority selection in its
language semantics, and how is its resource designation related to the authority
that actually permits effects?

## Initial evidence

Reviewed master at `1c7da28a6c98c89ce5dd7dc19f602ffc1d45ae5c`.

- [Transparent Authorization of Implicit I/O](../4-ai-security/05-transparent-authorization.md)
  calls the constructed Resource Frame a capability closure. Authority is
  explicit as reachability, while construction, credentials and evidence are
  enclosure responsibilities. This is compatible with object capabilities; do
  not claim that HC eliminates authority-bearing references.
- [HC and AI Security](../4-ai-security/README.md) distinguishes a theoretical
  architecture from enforced guarantees. Its August status must be reconciled
  with later REST implementation evidence rather than silently promoted.
- [REST Grants](../../doc/extra/rest-resource.md) documents URL designation
  independent of credential material, longest matching installed grant,
  harness-owned configuration and attenuation, and rejection of duplicate
  installed bases. Programs can select a URL and thereby indirectly select a
  grant; they cannot provide or choose an authentication credential for that
  grant. A harness may install a different grant for the same designation on a
  subsequent run.
- [REST worker](../../cli/rest/rest-worker.ts) describes worker-held
  credentials, injection/signing, OAuth renewal, cookies and response-header
  filtering. The documentation explicitly excludes protection against secrets
  echoed in response bodies by a trusted API. Provider-side effects and
  query-controlled destinations are separate risks.

## Audit and edit deliverable

Trace the complete path from URI literal and Resource Frame to lookup,
authorization, worker transport, result and evidence. Inspect environment
permissions, file and process access, native callbacks, serialization, dynamic
references, denial behavior, delegation and all other resource families.
Classify each statement as language design, implemented REST guarantee, tested
guarantee, assumption or gap. Cite commit-pinned source and tests. Do not claim
general isolation from the REST example alone.

Use synthetic secrets and local fixtures; never real credentials. Test
byte-identical programs under different grants, unbound and denied designations,
overlapping bases, attenuation and attempted escalation, credential/handle
inspection, reserved header/query injection, redirect containment, error and
evidence leakage, reflected secrets and bypasses through other host interfaces.
Record skipped tests and trust assumptions.

Propose narrowly scoped documentation edits wherever the actual contract differs
from the current prose, including the 4-ai-security status if warranted. No
implementation edit is required merely to make the design sound stronger.

## Acceptance

A reproducible source-and-test ledger; a precise distinction among designation,
authority and credential; explicit limits and falsifiers; proposed documentation
changes backed by evidence. No global security certification without complete
mediation evidence.
