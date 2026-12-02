# Criss-Cross Design Record

**Branch:** `criss-cross`, from `master` at `eb11ad11` (v0.63.0).

## Question

How should HC pair the elements of two values: Cart, which crosses every element
of one with every element of the other, and Zip, which matches them by position?

HC answers this twice today, with derived patterns built from `&`, `&|` and `&&`
(`hc/cart-zip.hc`, #498), and with the native `*` and `|&|`
(`hc/native-cart-zip.hc`, #502). Both pair only immediate elements. Zip's rule
for inputs of unequal length is still undecided (#498). This folder rethinks
both answers.

## Records

Records are numbered in order, and each states its author, status and the
records it answers. Continue with the next number and the author's name, such as
`nn-Ernie-...` or `nn-Kiro-...`. Rulings belong in the records, and the design
they settle moves to `doc/` when it ships.

## Current disposition

[15 — Denum Native Arithmetic](15-FOIST-Denum-native-arithmetic.md) records the
final revised design rulings for Full Native. Implementation and verification
are pending. [14b](14b-FOIST-count-and-structural-pairing.md) documents the
previous implementation; earlier records remain historical design evidence.

[15a — Full Native: One HC Implementation](15a-FOIST-Full-Native-one-HC-implementation.md)
refines 15's implementation placement and verification: Frame constructions in
the runtime, Denum arithmetic in HC, no duplicate executable KD kernel or
oracle. Read 15 and 15a together as the final design.

[15b — Questions Before One Implementation](15b-Claude-one-implementation-questions.md)
asks what 15a needs settled before implementation starts, and
[15c](15c-Claude-answers-to-15b.md) records the answers.
[15d](15d-Claude-constructor-and-padding.md) closes the two it left open.

[16 — Full Native Implementation Handoff](16-FOIST-Full-Native-implementation-handoff.md)
is the coding-agent entry point, consolidating the final rulings of 15–15d,
required migration order, deletion scope and acceptance tests.

[16a — Stage A Review](16a-Claude-stage-a-review.md) checks the branch against
16: three one-line defects keep Stage A from passing, and Stages B and C remain.

[16b — Final Review](16b-Claude-final-review.md) finds 16 implemented and
verified, with small follow-ups and three open departures.

[16c](16c-Claude-answers-to-16b.md) records the answers to 16b: no public
negation, conjugation as an ordinary method, and `value.^` as a language
feature.

[16d — Foist Final Full Native Review](16d-FOIST-Final-Full-Native-review.md)
accepts the revised source architecture; final execution verification remains
required before merge or release.
