# a24 — Transparent authorization and credential-blind computation

**Status:** Open research and audit; no new language invariant adopted.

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

The three documents are opening research briefs. They do not constitute
completed independent audits or an exhaustive literature review. Keep results,
counterexamples, version pins and test evidence in follow-up numbered records.
No runtime change or security claim is authorized by this opening alone.
