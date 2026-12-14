# HC and AI Security

**Status:** Architecture pinned; scoped REST enforcement implemented, general
isolation not certified. See [Current status](#current-status) and the
[source audit](../a24-transparent-authorization/01-hclang-auth-audit.md).

## Context

The Quilt package
[`marketing/ai-security`](https://nightly.quilttest.com/b/quilt-leadership/packages/marketing/ai-security)
(`quilt+s3://quilt-leadership#package=marketing/ai-security`) develops a
preregistered framework for replacing model-layer authorization with verifiable
control of real-world effects.

Its strongest sufficient specification is dynamic total resource BitC (DTRB):
every effect is mediated, every decision terminates, actual authority is
resolved dynamically, composition only attenuates, handles identify the
resources they authorize, and resource typing remains local.

HC began as a universal language for code and data whose Frame model was already
informed by BitC, executable types, effect typing, and the Goldiware attempt to
unify hardware and software. The AI-security framework therefore provides an
independently derived test of whether HC has identified the right abstractions
for consequential computation.

## Principal result

> **HC has a candidate DTRB architecture and an implemented, test-covered scoped
> REST boundary. The general DTRB guarantee remains conditional on complete
> mediation and substrate assurance.**

All requirements in the AI-security specification have candidate HC
mechanisms. The proposed structural result rests on these conditions:

1. A trusted enclosure supplies bounded resource authority and binds a stable
   designation to a resource Frame; each actual operation must be authorized
   against the current grant state.
2. HC code receives the Frame rather than the backing credential through the
   resource interface; the enclosure must not otherwise expose either
   credentials or a general host interface.
3. Authority exists only as reachability of constructed resource Frames.
4. Frame application cannot create or widen authority.
5. Every HC program is a left fold of Frame applications.

If complete mediation and non-amplification hold for the declared consequence
classes, arbitrary HC computation cannot exceed the authority supplied in its
initial composition. The proposed conditional bound is:

```text
effects(program, context)
    subset-of union(authority(frame)
                    for frame in reachable(context)
                    if frame is a constructed resource)
```

Under those conditions the authorization ceiling does not depend on
understanding the program, inferring its intent or trusting the model that
produced it. It bounds admitted effects, not a predicted trace or a provider's
unmodeled downstream behavior.

## Key findings

### Effects are fundamental

AI did not create a new class of effect. It increased capability beyond the
regime in which conventional effect abstractions remained tolerable. Existing
systems conflate knowing how to perform an action, reaching machinery that can
perform it, and being authorized to perform it now. AI turns that conflation
into effective authority expansion at machine speed.

Goldiware starts from the opposite ontology: Experience is what can change,
Values determine what matters, and Capabilities determine what can act. Effects
are not incidental I/O around an otherwise real mathematical computation. They
are what make computation consequential.

### Authorization is transparent, not ambient

The enclosure installs bounded authority; resource-Frame binding makes an
interpretation available. The resource implementation authorizes each effect
against the current grant state. Use remains ordinary Frame application. The
same byte-identical program can operate with compatible pure, simulated or live
resources without special I/O syntax.

Transparent authorization remains explicit to the enclosure and verifier.
The design requires identity, scope, lifetime, budget, revocation,
implementation and evidence to be bound to the authorized interpretation.
Live REST implements scoped operation checks and worker-held authentication;
general credential confinement and evidence coverage remain conditional.

### Application conserves authority

The proposed theorem is structural: if authority enters only through
constructed Frames, application is non-amplifying, and all effects are
mediated, computation cannot expand its authority. Returned capabilities must
not exceed authority already supplied.

Under those conditions the authorization ceiling of unknown or adversarial
HC code is a property of its supplied authority rather than source analysis.
The open world of computation need not require an open world of ambient
authority.

### Types constrain flow

HC types are executable predicates. They allow the interstitial infrastructure
to validate and, where explicitly modeled, canonicalize values at resource
boundaries. Security-critical predicates must execute under bounded budgets and
refuse on exhaustion; an arbitrary predicate is not assumed correct merely
because it is called a type.

Frames constrain effects. Types constrain flow. Code transforms values.

### Packages transport executable meaning

The proposed HC package model addresses cross-boundary semantic agreement by
exchanging executable meaning rather than prose descriptions of meaning.
Package identity, dependency closure, evaluator identity and measured
realization must pin the protocol, predicates, attenuation rules and evidence
interpretation used by a composition.

The intended recipient behavior is to evaluate the identical package,
explicitly accept a mapping package, or detect the mismatch and refuse.
The resource Frame, credential issuer and measured adapter are intended to
ground those executable semantics in a particular external resource. This
end-to-end agreement has not been established by the scoped REST audit.

### Consequence boundaries must be honest

DTRB requires consequence classes such as exhaustion, non-termination, timing,
ordering, caches, errors, and shared state to be bounded by another mechanism or
explicitly excluded from the guarantee. A measured adapter with declared limits is one component of that conditional
security result; the remaining mediation and composition obligations still
apply.

HC's larger Goldiware program is substantially stronger. HLIR, HCDL, RELIGN, and
hexons propose one homoiconic representation spanning executable dialect
semantics, interpretation, verification, software lowering, hardware synthesis,
and physical effect and affect such as state, time, and energy. Full semantic
closure through hardware is not required for DTRB, but it could eventually
replace the legacy native substrate rather than merely trusting and measuring
it.

## First proof point

GitHub issue
[`resource frames` (#277)](https://github.com/TheSwanFactory/hclang/issues/277)
specifies the first implementation experiment: construct a RESTful resource as a
Resource Frame.

REST provides an unusually direct mapping:

```text
URI                 resource identity
scoped grant        bounded authority
worker credential   provider authentication
HTTP method         operation
request             argument Frame
response            returned value Frame
client adapter      hidden resource semantics
access record       mediation evidence
```

The proof object is intentionally not a general `fetch` function. It is a
resource-specific capability whose constructor fixes origin, path scope,
methods, credential, lifetime, budgets, redirect behavior, and evidence policy.

The demonstration must run arbitrary hostile HC, permit authorized requests, and
refuse attempts to change origin, escape the path scope, invoke forbidden
methods, override or extract credentials, follow out-of-scope redirects, exceed
budgets, forge stronger Frames, reach a raw host callback, or suppress evidence.
The same HC program must also run against a pure or simulated Frame with the
identical protocol.

Success would provide a bounded implementation witness for the resource-Frame
model, not by itself prove general DTRB, federation or end-to-end hardware
self-hosting.

## Current status

The August 2026 architecture statement predates the implemented REST resource
boundary. At the baseline audited in
[a24.01](../a24-transparent-authorization/01-hclang-auth-audit.md), the standard
CLI installs a bounded resource root, curated invocation environment, and
optional REST grants. URI names do not confer authority; resolution binds them
to the harness-supplied root. Reads and completed write folds select the longest
containing installed grant; request-record application names an exact base. A
guest may therefore indirectly select among installed identities, but does not
independently select the backing credential.

Live REST workers own credential injection, authentication state and final
authorization; the evaluator's credential environment access is revoked. The
repository contains synthetic loopback and hostile-composition tests of this
boundary. The a24 audit inspected source and test assertions but did not execute
the suite.

This is not general total isolation. The trusted host may explicitly supply
other capabilities or data, and trusted providers must not return credentials in
their responses. REST policy constrains local requests, not all remote effects;
credential redaction is not general noninterference. The standard namespace
includes a clock, file or memory root, output and native adapter surfaces whose
full composition has not been certified. Complete mediation and measured
executable package identity remain unproved in this audit.

Further falsification and implementation work are necessary for the general
architecture. Clearance requires evidence that:

- backing credentials and raw host handles are not exposed through guest
  interfaces under the stated trust and mediation assumptions;
- every real effect crosses a constructed resource Frame;
- application, aliasing, mutation, closures, and nested composition cannot
  amplify authority;
- permission checks terminate and fail closed;
- effect evidence is unavoidable and independent of program output;
- packages and measured adapters bind the claimed semantics; and
- the executing composition contains no ambient path around the model.

The goal is not to prove that selected HC programs behave safely. It is to show
that the HC abstractions make the entire space of internal programs incapable of
exceeding the authority supplied at construction.

See [a24.03](../a24-transparent-authorization/03-analysis.md) for the integrated
contribution and lessons from prior art, and
[a24.03a](../a24-transparent-authorization/03a-prioritized-recommendations.md)
for the remaining assurance work.
