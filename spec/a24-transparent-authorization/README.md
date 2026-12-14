# a24 — Transparent authorization and credential-blind computation

**Status:** 01 source audit and documentation edits, 02 primary-source survey,
and 03 comparative synthesis complete. Fresh test execution, independent review
and general security certification remain outstanding.

## Question

Which languages or execution models separate resource designation,
authorization, and authentication so that programs never need to receive the
credentials used to exercise external resources? What does HC actually
guarantee, and what (if anything) distinguishes it?

The starting point is HC's existing
[transparent authorization](../4-ai-security/05-transparent-authorization.md)
model and [REST Grants](../../doc/extra/rest-resource.md), not a presumption of
novelty.

## Work sequence

1. [01 — HC authorization audit and edit](01-hclang-auth-audit.md): establish
   the current language/runtime boundary, testable claims and documentation
   corrections.
2. [02 — Language survey](02-language-survey.md): independent, primary-source
   comparison using common criteria and counterexamples.
3. [03 — Analysis](03-analysis.md): synthesize 01 and 02 into HC's positive
   contributions, lessons from prior art, and a prioritized development agenda.
   - [03a — Prioritized recommendations](03a-prioritized-recommendations.md):
     eight actionable follow-ups with acceptance criteria.
4. [04 — Documentation recommendations](04-documentation-recommendations.md):
   proposed additions, removals and corrections to public-facing guidance.
   - [04a — Documentation implementation](04a-documentation-implementation.md):
     approved edits applied and verified by readback; test execution
     outstanding.

01 records the source audit and canonical documentation disposition. 02 records
a bounded comparison of eighteen primary cases plus a browser control, with
explicit coverage limitations and disconfirming prior art. 03 records the
integrated contribution and eight proposed follow-up tasks. No fresh test pass,
general security certification or novelty claim is implied. Follow-up proposals
are not adopted implementation requirements.
