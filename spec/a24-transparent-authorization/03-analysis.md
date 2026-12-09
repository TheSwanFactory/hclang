# 03 — Comparative analysis

**Status:** Pending 01 and 02; hypotheses, not conclusions.

## Question

What is the smallest meaningful architectural or language-level distinction
supported by the HC audit and comparative survey?

## Initial conceptual model

- Designation D identifies a requested resource.
- Authorization A binds permissible operations, scope and lifetime in a context.
- Authentication C establishes or exercises A at a provider; it need not be
  exposed as an HC value.

A conceptual harness operation is resolve(context, D) → bounded Resource Frame,
followed by authorized application. This is not a proposed HC syntax. A resource
designation alone must confer no authority. The resulting Frame may itself be a
capability.

## Hypotheses to test

- Credential blindness: host-issued authentication material is not exposed
  through the ordinary guest API, subject to the stated trust and mediation
  boundary.
- Authority externalization: the enclosure installs and bounds grants; program
  actions can select among reachable resources but cannot manufacture broader
  authority or independently choose the credentials backing a grant.
- Credential-independent designation: stable resource expressions need not carry
  secret material or name the identity used to authenticate.
- Effect-parametric computation: an unchanged program can operate under
  different external grants or simulated interpretations; results and permission
  outcomes need not coincide.
- Composition: ordinary Frame application, attenuation and evidence generation
  preserve the declared authority boundary.

Test these independently. An opaque capability can meet credential blindness; it
need not meet a strict designation/authority separation criterion. Credential
blindness alone does not prevent a confused deputy, credential reflection,
malicious use of authorized effects, or side channels.

## Synthesis deliverable

Reconcile the audit's supported scope with the survey's strongest matches.
Identify established terminology (including HC's existing transparent
authorization, authority-oblivious, ambientless and effect-parametric language)
before proposing a new term. If appropriate, use “authority-externalized
programming” as a working description, not an established category or novelty
assertion.

Produce a claim ladder from verified REST behavior through conditional language
architecture to any research conjecture, a threat model, a minimal
distinguishing example, and recommendations for documentation, testing or
design. If a prior language already exhibits the same properties, say so
plainly. If the distinction is only in composition or uniform homoiconic Frame
semantics, state that narrower claim.

No claim of firstness or total isolation without evidence.
