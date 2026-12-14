# 03 — What HC contributes, and what HC can learn

**Disposition:** Comparative synthesis completed, 2026-12-13. This is a research
analysis and proposed development agenda, not an adopted specification or a new
security certification.

## 1. Executive judgment

HC's opportunity is not to invent credentials that programs cannot see. It is to
make consequential computation ordinary computation, while keeping the authority
to cause consequences outside the program's representation.

The [source audit](01-hclang-auth-audit.md) and
[comparative survey](02-language-survey.md) establish complementary facts:

- HC has a concrete scoped REST implementation that separates inert URI
  designation, contextual capability binding, and worker-held authentication.
- Other systems already demonstrate each of those mechanisms, often with more
  mature operational controls or stronger static guarantees.
- HC's distinctive design proposition is their integration into its ordinary
  Frame model: naming, applying, reading, writing, composing and representing
  values are not separate tool-oriented languages.
- Its most valuable lessons concern the enclosure, not more syntax: explicit
  principal provenance, attenuation at trust boundaries, operation-level
  semantic authorization, independent isolation, and evidence that is as
  composable as the computation.

This synthesis emphasizes contribution and reciprocal learning rather than
priority. The comparison is bounded by the sources in 01 and 02; absence of a
matching system in that survey is not evidence of firstness.

## 2. A — What HC contributes

### A.1 The resource is part of the value algebra

The most interesting step in HC is to treat a resource as a participant in
ordinary evaluation, not merely as the destination of a special I/O instruction
or a tool invocation.

The
[transparent authorization design](../4-ai-security/05-transparent-authorization.md)
describes uniform Frame application, and the
[REST implementation guide](../../doc/extra/rest-resource.md) gives concrete
examples:

```hc
'https://api.example.com/issues/123?fields=title' | “”
“a note” | 'https://api.example.com/notes'
```

The first enumerates a resource's contents into a reader. The second completes a
fold into a resource that supports writing. The same syntactic forms are used in
ordinary value processing. The provider-specific interpretation, including
credential injection, lives below the expression.

This is not simply a terse HTTP client. A developer can work in terms of a
source, a transformation and a receiver. Those roles are ordinary HC
participants, whether implemented in memory, backed by a fixture, or connected
to a service. The actual
[FrameResource implementation](../../lib/frames/frame-resource.ts) contains
protocol-specific behavior for application, enumeration and completed folds;
uniformity of the _surface algebra_ is not uniformity of the underlying effects.

**Contribution to Pkl:** extend the idea of evaluator-owned URI interpretation
from module/resource reads to consequential producers and consumers.

**Contribution to Apex and Power Query M:** bring a similar credential boundary
to a more uniform compositional value model, rather than treating authenticated
callouts or data-source functions as the primary abstraction.

**Contribution to effect systems:** make effect substitution a property of the
supplied resource's ordinary behavior. Unison and Koka already provide semantic
substitution through handlers; HC explores a different ergonomics, without a
separate mandatory effect declaration at each use site. That does not make HC's
effect reasoning stronger.

### A.2 A name can travel without carrying the right to act

HC distinguishes three things that are too often collapsed in APIs:

- **Designation D:** what the expression names.
- **Authorization A:** what a particular enclosure permits with that name.
- **Authentication C:** the credential or mechanism used to exercise that
  permission at a provider.

A useful abstract model is:

```text
d = designation(source)
r = bind(enclosure, d)
q = operation(r, argument)
decision = authorize(enclosure, q, current grant state)
result = dispatch(decision, worker-held authentication)
```

This is explanatory notation, not an HC API. The distinction between binding and
per-effect authorization is essential: a Resource Frame can exist before a REST
grant is selected or a request is approved. Reads and completed write folds
select the longest containing installed base; request-record application selects
an exact installed base. Revocation, budgets and the actual operation must still
be checked at exercise time.

A printable URI is not a transferable grant. A bound in-memory Frame, however,
is a capability closure and can carry authority within its execution. Rendering
its spelling and reparsing it in another invocation resolves against that
invocation's root; this is not automatic transfer of the original handle.

The useful difference is therefore not HC versus object capabilities. It is
**designation independently representable from capability realization**. E's
bearer references are a useful contrasting case, although E also supports
ordinary powerless names. Pkl, Nix and Power Query show that independent names
and contextual resolution are established patterns. HC makes that combination
part of its resource algebra.

For program exchange, this suggests a valuable discipline: share code and
resource descriptions without automatically sharing operational authority. A
recipient can inspect, simulate, refuse or authorize the same artifact under its
own context. This is a design opportunity, not a proof that arbitrary HC
serialization is safe or that every URI is non-secret.

### A.3 Separate the act of composing from the power to execute

An agent can express an operation without receiving the authentication material
that makes it effective. A human or orchestration system can choose the grant,
limits and credential outside the program.

This reduces what must be trusted about program generation. An agent may reason
incorrectly, create unexpected code, or attempt an operation that the enclosure
refuses. The security boundary is the actual resource authority, not whether a
model recognizes a sensitive string or agrees that its proposed operation is
appropriate.

IronClaw, WASI and Secretless Broker already establish the architectural
principle. HC's contribution is to explore how it can be made native to the
artifact the agent generates: a compact, inspectable expression using ordinary
Frame operations instead of a separate credential-bearing tool protocol.

There is still a trust decision in giving the agent a root. HC's standard root
is reachable as `$$.root`; naming a URL selects among installed grants, and an
installed identity may be selected indirectly through that choice. The enclosure
must therefore grant no more than the intended task needs. Credential blindness
is not permission blindness, intent verification or protection against malicious
use of allowed authority.

### A.4 Make the consequence perimeter concrete

HC already has useful operational machinery beyond opaque credentials:

- harness-selected installation distinct from private ancestor definitions;
- method, origin/path, header, count, size and lifetime limits;
- attenuation with shared counters and revocation;
- worker-side enforcement rather than trusting evaluator assertions;
- write-intent/completion evidence and explicit uncertain outcomes.

These are implementation facts documented in 01, not newly executed test
results. The conditional architecture in
[HC and AI Security](../4-ai-security/README.md) adds a larger proposition: if
every effect is mediated by a bounded resource, every composition preserves
authority, and evidence is unavoidable, then arbitrary source need not be
trusted to respect the consequence perimeter.

A careful version of that proposition is:

```text
Permitted(context, state) = union of permitted effects of reachable authority

Admitted(resource, operation, state) implies
    operation is within Permitted(context, state)

For each actual effect e of an execution:
    e is within the applicable grant at the point of dispatch
```

The state matters: count, expiry and revocation are not static sets. The
proposition is conditional on complete mediation, non-amplification, faithful
adapters and the trust model; it is not a theorem established by uniform
application alone. If an authorized HTTP GET triggers downstream actions, the
local HTTP envelope is not a proof that those actions are inside a domain-level
policy.

### A.5 A small, falsifiable demonstration of the integrated contribution

Use the actual checked-in [credentialed REST testdoc](../../hc/rest-auth.hc),
which already documents fixture/live substitution and ordinary request-record
application, as a starting artifact. For a neutral synthetic experiment:

```hc
'https://api.example.com/issues/123' | “”
```

Run these byte-identical bytes in four enclosures against a controlled fixture
or local loopback equivalent (choose a loopback URL once, then hold it fixed for
all four runs):

1. A simulated resource supplying a known response.
2. A live read-only grant with synthetic principal A.
3. A live read-only grant for the same URL with synthetic principal B.
4. No installed grant for the URL.

Expected observations: the first returns fixture values, the next two return
values allowed by the selected provider identity, and the fourth refuses.
Provider observations must establish which principal was exercised, without the
guest receiving either synthetic credential through the ordinary API. A separate
write test exercises completed folds, denial before dispatch, shared budgets and
uncertain completion.

Require the same source hash, a pinned evaluator and normalized grant manifest,
independent provider-side observations, and joined effect evidence. Do not
require equal live results under different principals: the point is
substitutability of representation and protocol, not observational equivalence
of different authorities.

This experiment would demonstrate an integrated, transferable programming
artifact. It would not by itself distinguish HC from every Pkl/Apex/WASI
composition; the comparative distinction is its ordinary value operations and
read/write coverage. It has not been run as part of 03.

### A.6 Contribution claim ladder

**Established by the reviewed sources:** the scoped REST architecture,
credential-independent URI use, supported grant selection, worker-side
credential handling, resource operations and REST evidence mechanisms.

**Defensible architectural contribution:** integrating contextual designation,
capability realization, credential-oblivious invocation, read/write and
simulation into the ordinary Frame model. The integration is meaningful even if
all constituent techniques have prior art.

**Research proposition:** transferable executable data can become a common
interchange format for consequential human and agent computation, with authority
supplied separately and effects attributable to measured adapters.

**Not established:** firstness, universal credential noninterference, complete
mediation of all HC hosts, superior developer productivity, or a secure
end-to-end federated/hardware realization. Demonstrating any of these requires
additional evidence.

## 3. B — Where HC can learn

The highest-value improvements preserve the resource algebra while making its
authority boundary stronger, smaller or more intelligible. These are
recommendations, not automatic requirements to copy another language.

### B.1 Pkl and the capability languages: distinguish scope from trust

Pkl's [evaluator security model](https://pkl-lang.org/threat-model.html) makes
module/resource access policy an explicit responsibility of the evaluation
environment. E, Pony, Austral and the confined-language family in
[02 §4](02-language-survey.md) show the value of supplying only the authority a
component needs.

HC's resource root provides contextual designation, but its ordinary lexical
scopes and resource imports are not automatically security boundaries. Imported
code may use the importing context's root, and a closure may retain a bound
resource. Merely changing the lexical namespace or passing a narrower argument
does not remove wider reachable authority.

**Learn:** make a trusted sub-evaluation/enclosure operation available that
constructs an attenuated root and has an explicit policy for which pre-bound
Frames, captured closures, mutable references and host values cross it.
Distinguish dependency/source access from data/effect access. A component
imported for pure computation should not need the caller's REST authority merely
because it shares its source context.

Do not globally narrow ordinary HC imports without a compatibility decision.
Prefer a distinct host-level isolation operation, not a new permission keyword
in every function.

**Acceptance:** a child allowed to read one endpoint cannot recover its parent's
wider authority via a captured reference, alias, import, URI reparse or root
lookup. Siblings share applicable ancestral budgets. Document exactly when
sharing a live capability is intentional.

### B.2 Apex and Power Query: separate principal, connection and adapter

Apex
[Named Credentials](https://developer.salesforce.com/docs/platform/named-credentials/references/named-credentials-reference/nc-glossary.html)
separate endpoint designation, external credential configuration and
per-user/named principals. Power Query
[connector authentication](https://learn.microsoft.com/en-us/power-query/handling-authentication)
separates ordinary queries from privileged connector authors.

HC's current REST roots attach a credential configuration to a resource grant.
That is simple and appropriate for the first implementation. A multi-user or
multi-tenant enclosure will need to distinguish resource identity,
provider/account principal, authorization grant, credential lifecycle and
adapter identity. Those are not the same entity.

**Learn:** design a harness-owned binding registry that keeps these identities
distinct, without exposing authentication data to HC. Support different
installations for different invocation principals, explicit consent/revocation,
rotation and renewal, and non-secret provenance for reviewers. Preserve the
current refusal of ambiguous duplicate installed bases unless a later design
explicitly resolves the ambiguity.

Do not add a guest-side `credential` selector or a Power Query
`CurrentCredential` equivalent to ordinary HC. Connector-authoring authority
belongs in the trusted adapter environment. Do not store secrets in manifest
metadata, diagnostics or evidence.

**Acceptance:** two principals can execute the same program against the same
designation in separate enclosures; the verifier can distinguish the non-secret
binding provenance, revoke one without silently widening the other, and confirm
the guest cannot independently retrieve or replace the credential.
Identity-specific outcomes remain ordinary results.

### B.3 Daml: authorize meaning, not just transport

[Daml's parties and authority model](https://docs.digitalasset.com/build/3.5/tutorials/smart-contracts/parties.html)
shows that authentication can be external while domain-level authorization
remains explicit and meaningful. Authorization is not merely permission to
submit bytes to an endpoint.

HC's REST envelope controls origin/path, method and budgets, but an allowed
request can cause unacceptable consequences through its query, payload or
provider-side logic. The confused-deputy problem remains even when every
credential is concealed.

**Learn:** provide narrow semantic adapters for consequential resources.
Validate the operation, arguments, target, principal and admissible state
transition below the guest interface. Use HC's executable predicates where
appropriate, but run authorization predicates under a bounded, trusted,
fail-closed interpretation. A validated operation can still be ordinary Frame
application; its security rule need not be ordinary guest code.

For example, a proposed issue-triage adapter might allow adding a bounded
comment to an assigned issue while disallowing arbitrary changes to repository
settings. A generic POST grant is not equivalent to that policy. The provider
must enforce compatible permissions; if it does not, the adapter must constrain
the semantic action or state the residual risk.

**Acceptance:** authorized domain actions succeed and disallowed ones are
refused before dispatch even when the HTTP method, URL and request size alone
would have passed. Policy cannot be modified by the program, and decision/effect
evidence explains the semantic scope without leaking secrets.

### B.4 WASI, IronClaw and Secretless: strengthen the substrate

The
[WASI capability model](https://github.com/WebAssembly/WASI/blob/main/docs/Capabilities.md)
and [IronClaw sandbox](https://docs.ironclaw.com/capabilities/sandboxed-tools)
make host/guest isolation and narrow interfaces explicit. Secretless Broker
demonstrates that a separate credential holder can be useful across several
languages and protocols.

HC's Deno worker boundary is a real implementation mechanism, but it is not a
proof against a malicious embedder, compromised native dependencies, or every
host bypass. The worker is not a general process-isolation certification.

**Learn:** make the trusted computing base explicit and small. Inventory every
effect-bearing host interface (including clocks, files, output, imports, auth
endpoints, native dispatch, debug/error channels), pin the adapter/runtime
identity and test permissions on each supported launch. Consider an
independently isolated worker/process or WASI realization if the threat model
includes hostile native extensions; measure rather than assume the benefit.
Retain the same HC program and grant semantics across substrates.

Treat the provider as a separate trust boundary. Arbitrary response data can
contain reflected or transformed secrets; no generic string filter can prove
confidentiality against an adversarial provider. Prefer trusted provider
endpoints, structured response contracts, narrowly scoped credentials and
release policy for high-risk adapters. Do not equate concealment with
noninterference.

**Acceptance:** a reviewed host-interface inventory and adversarial tests show
that the chosen supported enclosure has no unmediated route to raw credentials
or effects outside its documented perimeter. All excluded channels and trusted
dependencies are named.

### B.5 Unison, Koka and Austral: make effects legible without burdening code

Typed effect systems give callers and reviewers useful information before
execution. Austral's linear capabilities add static accounting of
authority-bearing values. HC's transparent surface should not make the
consequence envelope opaque to the person authorizing a run.

**Learn:** attach a reviewable resource contract to the enclosure: admissible
operations, result/argument predicates, potential consequence classes, lifetime,
consumption budget and evidence obligations. Compute or conservatively summarize
effect bounds from supplied grants and known adapter contracts; dynamic
designation may make an exact static summary impossible. If finer-grained
capability transfer or linear usage is needed, investigate it locally instead of
imposing linearity on all Frames.

Distinguish a predicted effect trace from an authorization ceiling and from an
actual recorded trace. A simulator supplies one possible trace, not a proof of
all future behavior. Transparent authorization means transparent _to ordinary
use_, not invisible _to the authorizer_.

**Acceptance:** a human or programmatic verifier can review a conservative
consequence envelope before executing unknown HC without trusting an LLM's
description of the program. Actual effects can be reconciled with that envelope
afterwards. Unknown dynamic behavior is represented as unknown or bounded, never
silently certified.

### B.6 Nix and workflow runtimes: make replay and evidence first-class

Nix distinguishes reproducible input identity from the credentials needed to
obtain it. Workflow engines make execution identity and lifecycle separate from
definitions. HC already proposes executable package identity and records REST
intent and completion, giving it a useful starting point.

**Learn:** bind the program/package revision, dependency closure,
evaluator/adapter identity, non-secret grant revision and execution identifier
to evidence. Pin the simulation fixture or recorded read inputs for replay. Keep
credential rotation separate from semantic identity. Link each effect to its
authorization decision and distinguish definite refusal, admitted intent,
completion, and uncertain outcome.

Never replay a live write merely because a simulation or previous trace
contained it. A timeout after dispatch may mean an effect occurred;
reconciliation and idempotency require a provider contract or explicit workflow
decision. The existing REST implementation correctly does not automatically
retry such writes. Extend that discipline across other resource adapters before
claiming universal evidence.

**Acceptance:** a verifier can reproduce a simulation from pinned inputs,
compare it with a live evidence stream and identify divergence without
possessing credentials. A lost reply cannot be relabeled as a failed or
successful effect without evidence.

## 4. Threat model and limits

This analysis distinguishes arbitrary untrusted HC code (including LLM-generated
programs), the trusted evaluator/worker/adapter and its configuration, the
credential issuer, and the provider. The default claim is a scoped local
enforcement claim, not a malicious-host or malicious-provider security
guarantee.

The following are separate obligations:

- **Authority soundness:** actual admitted operations respect reachable grants,
  including composition, aliases and revocation.
- **Credential confinement:** backing material is not provided through guest
  interfaces under the declared trusted-provider assumptions.
- **Semantic safety:** authorized operations have only allowed domain
  consequences; HTTP policy alone is insufficient.
- **Information flow:** legitimate result data, output, timing, errors and side
  channels do not disclose information outside policy.
- **Availability and evidence:** termination/resource bounds and reliable
  recording must be established independently of credential confidentiality.

A guest can legitimately see private resource data without seeing a credential.
Different authorized identities can legitimately return different data. The
desired credential property is not equality of all outputs across credentials;
it is absence of unauthorized credential disclosure within the stated
observation boundary.

## 5. Recommended development sequence

These are proposed follow-up tasks, not additional changes in this PR. See
[03a — Prioritized recommendations](03a-prioritized-recommendations.md) for the
compact actionable checklist and acceptance criteria.

### P0 — Make the current promise demonstrable

1. Run the existing library/CLI/loopback suites from 01. Add the four-context
   substitution experiment in A.5, including provider-observed synthetic
   principal A/B, no grant and denial-before-dispatch.
2. Publish a compact authority/credential threat model and a standard enclosure
   manifest/evidence description. Enumerate and explicitly exclude unsupported
   host and provider channels.
3. Reconcile the architecture's construction-time language with actual
   per-effect authorization. Use the two-stage distinction in A.2: binding
   identifies available capability; exercise decides admissibility in current
   state. No guest-side authorization syntax is needed.

### P1 — Extend the model where consequential composition needs it

4. Prototype restricted sub-evaluations for imported/generated code (B.1), with
   adversarial capture and transfer tests.
5. Implement one semantic adapter for a genuinely consequential operation (B.3),
   using the existing Frame interface rather than a special instruction
   language.
6. Add non-secret principal/binding provenance and a portable execution evidence
   contract (B.2 and B.6). Demonstrate review, replay in simulation and live
   reconciliation without credential access.

### P2 — Evaluate alternative substrates and assurance techniques

7. Compare the Deno worker realization with a stronger independent isolation
   boundary (B.4), using the same corpus and threat model.
8. Explore conservative effect envelopes, bounded executable predicates, and
   selective linear/capability-transfer checks (B.5). Keep the uniform resource
   algebra unless evidence shows it prevents assurance.

Each task should have an observable acceptance test, a pinned implementation
revision and explicit assumptions. Prioritize observed gaps over feature parity
with the surveyed systems. Do not equate adopting a precedent's terminology with
solving its engineering problem.

## 6. Terminology and conclusion

Retain HC's existing term **Transparent Authorization**. Use
**credential-independent designation** for the separation of names from backing
authentication, and **effect-parametric computation** for the ability to
interpret the same operation under different resources.

"Authority-externalized programming" may be useful descriptively, but it is not
needed as a new category: the surveyed literature already contains substantial
precedents. Nor should it suggest that bound Resource Frames carry no authority.

The strongest contribution is an integrated computational model:

> Programs represent what to do; enclosures determine what they are authorized
> to do; resources realize the effects; verifiers receive evidence of what
> happened.

HC can learn from the other systems by improving the precision, provenance,
isolation and domain semantics of those boundaries, while resisting the
temptation to pull credential plumbing and policy decisions back into the
ordinary language.

The research question has a constructive answer: the design is worth developing
because the separation fits HC's core algebra, not because no one else has
attempted it.

**Limits of completion:** 01 is a source audit with existing test assertions, 02
is a bounded documentation survey, and 03 is a comparative synthesis by the same
assistant. No new runtime, conformance experiment, independent review, or proof
of general isolation was executed in this task. The proposed work remains
unimplemented and requires project adjudication.
