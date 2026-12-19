# a25: A Signature Is Its Closure's Parent

A closure's `^` signature is its declared parent, so defaults, overrides, type
checks and walking all follow from ordinary lookup.

## Records

1. [01: Current reality](01-Claude-current-reality.md): what `^` does on
   v0.67.2, measured.
2. [02: Proposed design](02-Claude-proposed-design.md): the signature as the
   closure's parent, and what each part of a call becomes.
3. [03: Open questions](03-Claude-open-questions.md): the decisions 02 needs,
   each with Claude's lean.
4. [04: A signature held under a name](04-Claude-handle-signatures.md): the
   ruling on question 9, and the fix that makes `counted ^ {…}` keep its
   signature.
5. [05: HCL's leans and open questions](05-HCL-leans-and-open-questions.md):
   HCL's leans on 03's questions, and six further questions, 10 to 15.
6. [06: A competing design](06-HCL-link-only-design.md): link the parent and
   leave the call alone, with what both designs still need.
   - [06a: Review of 06](06a-Claude-review-of-06.md): 06 is 02 amended by 05's
     question 10, plus corrections and two new findings, on 17 and 19.
   - [06b: Equality, and the live schema](06b-HCL-equality-and-the-live-schema.md):
     question 19 measured, and questions 20 and 21.
