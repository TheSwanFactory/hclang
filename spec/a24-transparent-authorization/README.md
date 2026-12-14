# a24 — Transparent authorization and credential-blind computation

**Status:** 01 source audit and documentation edits and 02 primary-source survey
complete. Fresh test execution and general security certification remain
outstanding. 03 comparative synthesis remains open.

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
3. [03 — Analysis](03-analysis.md): synthesize only after 01 and 02; identify
   the smallest defensible distinction and its security implications.

01 records the source audit and canonical documentation disposition. 02 records
a bounded comparison of eighteen primary cases plus a browser control, with
explicit coverage limitations and disconfirming prior art. 03 remains a research
brief, not a synthesis. No fresh test pass, general security certification or
novelty claim is implied.
