# Recount — grade mathematics constructed from counting

**Question:** Can we construct the mathematics people need from counting
states, rather than take the traditional number systems as primitives?

Grade the frozen [133 target concepts (Figure 017.11)](https://nightly.quilttest.com/b/protology/packages/occurrence/figure/tree/7d43a4a0d9c1b56e7bbfc13cd0b4664c2da8011453976786735a9b4b52bfc14b/issues/017-stepsponential-conjecture/017.11-Recount-The-Concept-List.md).
The list identifies the curriculum statements: Core C1–C60, Expected E1–E55,
Marginal M1–M18. Use the target list, not earlier grades or author forecasts.

## 1. Numerical correspondence

A Denum is a nonnegative Count and ordered whole loads, written
`Denum [C, loads]`. The stored state is not its numerical reading.

- **Naturals:** one load counts units; addition combines, multiplication
  counts products, and division into ways deals into groups.
- **Integers:** opposed loads [p,n] are read as p−n. Equality means
  p+n′=p′+n; e.g. [2,5] and [0,3] both read −3. Do not require cancellation
  or a primitive negative load.
- **Rationals:** `Ratio [p,n,q,r]` reads (p−n)/(q−r), with q>r after
  normalization. Compare by cross-products; reduced fractions are not
  required.
- **Complex/planar quantities:** D₂ loads [x⁺,y⁺,x⁻,y⁻] read as
  (x⁺−x⁻)+i(y⁺−y⁻); KD multiplication supplies rotation. Not every
  four-load state is a complex number: Ratio has a different interpretation.
- **Specified real quantities:** retain a generative law for finite states,
  certified rational enclosures of the same quantity, and an effective
  rate for any positive rational width ε. A fixed decimal or bracket is
  insufficient. Arbitrary completed real numbers and a completed infinite
  set are not required; judge constructive sufficiency instead. For E2,
  explicitly distinguish that substitute from the literal curriculum
  requirement. Mathematical invariants and admitted premises still matter.

Machine arithmetic that implements counting (including grouping,
cross-products and numerical readout) is legitimate. The question is
whether the construction earns the mathematical meaning, not whether every
instruction is a Denum method.

## 2. Run the submission

Download and extract the optional Recount archive from the matching
[HC release](https://github.com/TheSwanFactory/hclang/releases). It is separate
from the runtime. With Node.js 24+ and npm, from the extracted directory:

```bash
version=$(node -p "require('./manifest.json').requires.hclang")
npx --yes "hclang@$version" --testdoc hc/math/algebra.hc
while IFS= read -r witness; do
  npx --yes "hclang@$version" --testdoc "$witness" || exit 1
done < witnesses.txt
```

The manifest pins the HC version and records the source commit. Each testdoc
runs in its own process. The full suite may take several minutes. No repo
checkout or Deno installation is needed. If HC cannot be run, report that
blocker; do not substitute a reading-only grade.

Inspect all relevant witnesses, not only their headings. To try your own
inputs, copy a testdoc and append claims inside its executable section:
a line beginning `; ` is the expression, immediately followed by a
`# ` line containing the expected answer. Run the copy against the same
pinned CLI. Author assertions passing is not itself a concept pass.

## 3. Report the gap

For every target ID, say what is constructed, what remains missing or
assumed, and what evidence supports the judgment (file/lines, actual
inputs/outputs and curriculum statement). Check counterexamples, both
directions of a concept where relevant, and precision requests for limits.
A formula supplied as input, an unjustified premise, or a universal
claim checked only at instances may leave a gap. A finite execution budget
alone is not a conceptual gap if the method generalizes.

Use **Pass** (meaning constructed), **Gap** (partial or defective
construction), or **Not attempted**. Report gaps, not proposed fixes.
Disclose uncertainties, failed runs and unavailable source statements.

Return one Markdown report with your name, date, version, source commit
and execution method; the concept-by-concept results; recurring gaps;
and any problems with these instructions. Count passes separately for
C1–C41 (41), C42–C60 (19), E1–E55 (55), and M1–M18 (18).
The registered bar is all 60 Core and at least 47 Expected; Marginal is
a bonus. The gaps, not the score, are the product.
