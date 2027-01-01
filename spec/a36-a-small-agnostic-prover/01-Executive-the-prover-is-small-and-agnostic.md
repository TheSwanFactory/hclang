# 01. The prover is small and agnostic

**Author:** The Executive (Ernie Prabhakar), 2026-12-31, recorded by HCL
(Claude, Fable 5.2)\
**Status:** A ruling. Nothing is built from it yet. The words in quotation marks
are the Executive's, with case and spelling tidied, and the rest is only their
order.

## 1. The ruling

Said in review of #736, which taught the prover how `+^` fills the shorter of
two rows:

> This is broken. We're putting logic into the prover rather than the
> operations. It's just a bunch of special cases.

And then:

> This went very wrong. The whole point was that vacting should be derived from
> the actual definitions, or precise annotations on the implementation. The
> prover was supposed to be small and agnostic.

## 2. What it rules

1. **Logic belongs in the operations.** What an operation means is said once,
   where the operation is.
2. **A claim is settled from the actual definitions**, or from precise
   annotations on the implementation.
3. **The prover is small.**
4. **The prover is agnostic.** It holds no account of its own of any operation.

## 3. Earlier words that this rests on

- "The truth is the code we vact. Words are a shadow."
- "We shouldn't be inventing anything at all."

## 4. What is not ruled here

Which of the two ways is the first choice, a definition or an annotation. What
an annotation is, and where it is written. What the prover may know with no
definition at all. These are asked in
[03](03-HCL-proposed-changes-to-the-documents.md), section 4.
