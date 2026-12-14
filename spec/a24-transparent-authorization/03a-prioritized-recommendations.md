# 03a — Prioritized recommendations

**Status:** Proposed follow-up work, extracted from [03](03-analysis.md), §5,
with acceptance criteria from §2–4. Priority and sequence are preserved. No
implementation or new requirement is adopted by this record.

## P0 — Demonstrate the existing promise

- [ ] **R1 — Execute the authorization tests and substitution experiment.** Run
      the existing library, CLI and loopback suites; run identical HC source
      against a fixture, live synthetic principals A and B, and no grant. Also
      test writes, shared budgets and uncertain completion. **Done when:**
      provider observations confirm identity and denial before dispatch; source
      and evaluator are pinned; guest output and evidence do not disclose the
      synthetic backing credentials under the stated assumptions.
      [01](01-hclang-auth-audit.md), [03 §A.5](03-analysis.md).

- [ ] **R2 — Publish the threat model and enclosure contract.** Describe the
      authority/credential boundary, standard manifest and evidence; inventory
      host and provider channels and explicitly name unsupported ones. **Done
      when:** trusted components, assumptions, exclusions and consequence limits
      are reviewable independently of guest code or an LLM's explanation.
      [03 §4, B.4–B.5](03-analysis.md).

- [x] **R3 — Distinguish binding from per-effect authorization.** Reconcile
      construction-time architecture prose with actual runtime grant selection,
      revocation, budget and operation checks. **Done when:** canonical
      documentation distinguishes available capability from admissibility in
      current state, without adding guest authorization syntax.
      [03 §A.2](03-analysis.md). Completed documentation portion in
      [04a](04a-documentation-implementation.md); no runtime change.

## P1 — Extend consequential composition

- [ ] **R4 — Prototype attenuated sub-evaluations.** Provide a host-level
      restricted enclosure for imported/generated code; distinguish source
      access from effect access and govern captured closures, pre-bound Frames,
      aliases and mutable references crossing the boundary. **Done when:** a
      restricted child cannot recover parent authority through captures,
      imports, URI reparse or root lookup; siblings share applicable ancestor
      budgets. Document intentional capability sharing.
      [03 §B.1 — Pkl and object capabilities](03-analysis.md).

- [ ] **R5 — Implement one semantic resource adapter.** Authorize a
      consequential domain operation, its arguments, target, principal and state
      transition using bounded, trusted, fail-closed predicates and the existing
      Frame interface. **Done when:** allowed domain actions succeed and
      disallowed actions refuse before dispatch even if their HTTP envelope
      would pass; evidence records the semantic scope without secrets.
      [03 §B.3 — Daml](03-analysis.md).

- [ ] **R6 — Add principal provenance and portable execution evidence.**
      Separate resource, principal, grant, credential lifecycle and adapter
      identity in the harness. Bind program/package and dependency revisions,
      evaluator/adapter, grant revision, execution ID and pinned fixture/read
      inputs to evidence. Keep credential values outside it. **Done when:**
      reviewers distinguish principals and revoke one without widening the
      other; a verifier can replay simulation and reconcile live evidence
      without credentials. Distinguish refusal, intent, completion and
      uncertainty; never automatically replay uncertain live writes.
      [03 §B.2, B.6 — Apex, Power Query, Nix and workflows](03-analysis.md).

## P2 — Strengthen assurance

- [ ] **R7 — Compare isolation substrates.** Compare the Deno worker with an
      independent process/worker or WASI realization using the same corpus,
      threat model and HC grant semantics. **Done when:** reviewed
      host-interface inventories and adversarial tests establish the documented
      perimeter of the selected supported enclosure; trusted dependencies and
      excluded channels are explicit. Measure the benefit rather than assuming a
      stronger substrate.
      [03 §B.4 — WASI, IronClaw and Secretless](03-analysis.md).

- [ ] **R8 — Explore reviewable effect bounds and authority accounting.**
      Evaluate conservative effect envelopes, bounded executable predicates and
      selective linear/capability-transfer checks; avoid imposing linearity on
      all Frames. **Done when:** an authorizer can review a conservative
      consequence envelope without trusting a model's description, distinguish
      it from a predicted trace, and reconcile actual evidence; unknown behavior
      is explicitly bounded or marked unknown.
      [03 §B.5 — Unison, Koka and Austral](03-analysis.md).

## Execution rule

Pin the implementation revision, assumptions and observable acceptance test for
each task. Improve the enclosure before adding guest syntax; preserve the
ordinary Frame algebra unless evidence shows it prevents assurance. Prioritize
observed gaps over feature parity. R3's documentation reconciliation is complete; the other seven tasks remain
proposals, not completed work.
