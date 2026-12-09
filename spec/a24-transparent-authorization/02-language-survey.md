# 02 — Language survey

**Status:** Research brief; candidate list, not verified survey findings.

## Question

Which existing languages explicitly make authentication or external
authorization an enclosure responsibility, rather than an operation inside the
program? Seek counterexamples to any claimed HC novelty.

## Comparison criteria

For each language, implementation and version, distinguish:

1. Designation: can a program name a resource without authority or a credential?
2. Authorization: where are operation scope, identity, lifetime and attenuation
   decided? Can code select an authorized resource or identity, delegate or
   amplify authority?
3. Authentication: can runtime-issued credentials be inspected, supplied,
   serialized or extracted by guest code? Are secrets injected outside the
   guest?
4. Coverage: language invariant, safe subset, library convention, optional
   deployment or external broker? Is complete mediation supported? What
   assumptions and bypasses exist?
5. Substitution: can the identical program and designation operate under
   differently scoped grants or pure/simulated resources without edits?

Distinguish raw credentials from opaque authority-bearing handles; distinguish
syntactically representable secret data from access to host-issued credentials.

## Candidate prior art

- [E](https://www.erights.org/),
  [Pony](https://tutorial.ponylang.io/object-capabilities/object-capabilities),
  [Austral](https://austral-lang.org/), and Joe-E / Emily / Monte: object
  capabilities, explicit authority, attenuation and confinement.
- [Unison](https://www.unison-lang.org/docs/language-reference/abilities-and-ability-handlers/)
  and [Koka](https://github.com/koka-lang/koka): effect requests versus
  externally supplied handlers.
- [Nix](https://nix.dev/manual/nix/stable/command-ref/conf-file.html),
  [PostgreSQL FDWs](https://www.postgresql.org/docs/current/postgres-fdw.html),
  and
  [Apex Named Credentials](https://developer.salesforce.com/docs/platform/named-credentials/guide/get-started.html):
  resource lookup and configured authentication.
- [WebAssembly/WASI](https://github.com/WebAssembly/WASI),
  [Secretless Broker](https://docs.secretless.io/): guest/host isolation and
  secret injection. Classify architecture separately from language.

Expand through primary literature on capability security, reference monitors,
security kernels, protected subsystems, authority separation, and agent
sandboxes. Prefer specifications, source and peer-reviewed papers; record stable
links, versions, dates, excerpts and counterexamples. Do not infer a guarantee
merely from missing syntax.

## Deliverable

A comparison organized by the five criteria, with strong matches, partial
matches, disconfirming examples and scope limitations. Identify the strongest
prior art before reading any proposed novelty conclusion as a target. No
universal negative claim from a finite survey.
