# 04. As much as possible is written in HC

**Author:** The Executive (Ernie Prabhakar), 2026-12-31, refined and recorded by
HCL (Claude, Fable 5.2)\
**Status:** A ruling, the first under
[01](01-Executive-the-prover-is-small-and-agnostic.md). Section 1 is the
Executive's. Sections 2 to 4 are my refinement of it, and are his to strike.
Nothing is built from it yet.

## 1. The ruling

> The goal is to write as much as possible in HC itself. This includes:
>
> - extending the language where necessary to enable that
> - "fluting" features that complicate self-implementation
> - addressing any packaging or performance issues this creates

It answers the first question of
[03](03-HCL-proposed-changes-to-the-documents.md), section 4: a definition in HC
comes first. An annotation on an implementation, which 01 allows, is for what is
left.

## 2. What the three parts allow

Each part takes away a reason for leaving something in TypeScript.

1. **"HC cannot say it" is a reason to extend HC.** The lack is recorded, and
   the language is given what it needs. It is no reason to write the thing
   outside HC.
2. **"A feature is in the way" is a reason to flute the feature.** The flute
   asks how much can be played with the holes we have. A feature that needs
   machinery of its own, hidden scaffolding or exceptions sounds badly, and that
   is evidence to look into, and not to patch (a25/18, a25/27). So when
   something cannot be written in HC because of what another feature does, the
   feature is what is questioned.
3. **"It would be slow, or hard to ship" is a reason to fix that.** The cost is
   measured and met, in how HC is packaged or run. It is no reason to keep a
   second account.

## 3. The order of asking

For anything that is not written in HC, and first for each thing the prover
knows of its own:

1. Can it be written in HC as HC stands? Then it is.
2. If not, what is missing? Then that is proposed, as an extension.
3. Or what is in the way? Then that is fluted.
4. What does it cost to run and to ship? Then that is met.
5. What is still outside HC is listed, with the reason, and the list is short.

## 4. What is there already

- `hc/denum.hc` and `hc/rotor-router.hc` are classes written in HC that the
  evaluator itself reads, each in a namespace of its own. So HC is already a
  place where part of HC is written, and the cost is already known in one case:
  neither file may import.
- `xorridor` in `hc/hotel.hc`, and the three operators of Bits in
  [02](02-HCL-audit-of-the-prover.md), section 6, are settled by the prover from
  their definitions.

## 5. What is not ruled here

- Whether the prover itself is to be written in HC. The ruling says "as much as
  possible", and the prover is 4,966 lines of TypeScript.
- What an operator's TypeScript body is for, once the operator is defined in HC.
- What is in the kernel.
