# 01 — HC authorization audit and edit

**Disposition:** Source audit completed at
`1c7da28a6c98c89ce5dd7dc19f602ffc1d45ae5c`; documentation corrections included
in PR #617. Existing test assertions reviewed; fresh execution and general
security certification remain outstanding.

## 1. Finding

HC separates designation, authorization and authentication at three different
boundaries. It does not eliminate capabilities or all guest-visible authority.
The strongest supported claim is:

> A REST URI designates a resource without conferring authority. The enclosure
> installs bounded grants, the evaluator resolves designations against those
> grants, and the worker applies the configured credential without exposing it
> through the ordinary credential interface.

This is a property of the reviewed implementation under its trusted-host and
trusted-provider assumptions, not a theorem about every possible HC embedding.
HC can express arbitrary text, including secrets supplied as data. The
meaningful invariant concerns the flow of host-issued credentials, not their
syntactic representability.

## 2. Source ledger and operational trace

All repository links in this audit refer to the immutable baseline
[`1c7da28a6c98`](https://github.com/TheSwanFactory/hclang/tree/1c7da28a6c98c89ce5dd7dc19f602ffc1d45ae5c).
The following classifications are used: **D** = architecture/design, **I** =
source implementation observed, **T** = existing test assertions inspected (not
a new pass), **A** = assumption, **G** = gap or unproved generalization.

### 2.1 Designation is not a grant (I, T)

- [FrameURI, lines 41–123](https://github.com/TheSwanFactory/hclang/blob/1c7da28a6c98c89ce5dd7dc19f602ffc1d45ae5c/lib/frames/frame-uri.ts#L41-L123):
  the lexer constructs a printable URI with component metadata; evaluation looks
  up the root in the invocation's host namespace and extends it. Without a root,
  the URI remains inert. No I/O occurs during binding.
- [ResourceBinding, lines 12–34](https://github.com/TheSwanFactory/hclang/blob/1c7da28a6c98c89ce5dd7dc19f602ffc1d45ae5c/lib/frames/resource-binding.ts#L12-L34):
  `$$.root` is deliberately nameable authority, not a secret or a hidden lookup
  tier.
- [FrameResource, lines 91–143, 260–405](https://github.com/TheSwanFactory/hclang/blob/1c7da28a6c98c89ce5dd7dc19f602ffc1d45ae5c/lib/frames/frame-resource.ts#L91-L143):
  the bound resource retains its store, handler table and placement; these are
  host fields, not HC metadata. Resource application/iteration/folds
  subsequently perform access. Path extension preserves a refusal; scheme
  resources are leaves. The URI spelling is not a portable bearer capability:
  reparsing it uses the recipient's root. An in-memory bound Frame, by contrast,
  retains the authority it was given.
- [ResourceHandlers](https://github.com/TheSwanFactory/hclang/blob/1c7da28a6c98c89ce5dd7dc19f602ffc1d45ae5c/lib/frames/resource-handlers.ts):
  scheme installation is a host operation; an absent handler refuses and
  `restrict` intersects the table. The table is not an HC value.

The two-level model is not classical pure name-only ACL lookup, nor is it the
claim that every URI is an object capability. A designation is powerless in
isolation; a resolved resource is capability-like.

### 2.2 Authorization is harness-selected and operation-sensitive (I, T)

- [REST configuration, lines 248–400](https://github.com/TheSwanFactory/hclang/blob/1c7da28a6c98c89ce5dd7dc19f602ffc1d45ae5c/cli/rest/rest-config.ts#L248-L400)
  validates the graph, rejects unknown/cyclic definitions, duplicate installed
  bases and child credentials. Credential declarations contain environment
  variable names and configuration, not values. A credential environment name
  matching the CLI-visible/dependency dictionary is rejected. Custom credential
  header names may not overlap allowed request headers.
- [Installation, lines 493–638](https://github.com/TheSwanFactory/hclang/blob/1c7da28a6c98c89ce5dd7dc19f602ffc1d45ae5c/cli/rest/rest-config.ts#L493-L638)
  constructs only installed grants and their required ancestors; only installed
  grants are registered for use. Evidence paths inside the resource root are
  rejected. Private ancestors provide shared enforcement state, not an
  additional guest grant.
- [RestHandler, lines 372–521](https://github.com/TheSwanFactory/hclang/blob/1c7da28a6c98c89ce5dd7dc19f602ffc1d45ae5c/lib/frames/rest-handler.ts#L372-L521)
  resolves reads and completed write folds to the longest containing installed
  base. Request-record application instead requires an exact base designation. A
  refusal does not fall back to a broader grant. **Choosing a URL can select a
  grant and therefore indirectly select an identity if different installed
  grants use different credentials.** The guest cannot independently select or
  override the credential backing a particular grant.
- [RestAuthority](https://github.com/TheSwanFactory/hclang/blob/1c7da28a6c98c89ce5dd7dc19f602ffc1d45ae5c/lib/frames/rest-authority.ts)
  validates request shape and checks the entire ancestor chain for containment,
  permitted methods/headers, request bytes, count, lifetime and revocation.
  Counters are shared; timeout and response limits take minima. Redirect hops
  are checked again against the chain and consume request budget.
- [Rest policy](https://github.com/TheSwanFactory/hclang/blob/1c7da28a6c98c89ce5dd7dc19f602ffc1d45ae5c/lib/frames/rest-policy.ts)
  handles canonical origin/path and reserved query names. Userinfo and unsafe
  path encodings are refused for REST access. A URI can still be an ordinary
  data value containing sensitive strings; no automatic secret classification
  follows from its syntax.

Narrowing applies to a given grant/ancestry. A harness installing a separate
broader grant also gives the guest access to that grant; narrower overlapping
grants are not a global denial policy.

### 2.3 Authentication stays in the worker (I, T, A)

- [CLI installation and environment revocation](https://github.com/TheSwanFactory/hclang/blob/1c7da28a6c98c89ce5dd7dc19f602ffc1d45ae5c/cli/rest/rest-config.ts#L534-L605):
  live transports start with scoped worker permissions; credential-variable
  access is revoked from the evaluator isolate and startup refuses if it remains
  granted or the selected worker reports unavailable credentials. The supported
  CLI launch uses no interactive permission prompt.
- [Worker construction](https://github.com/TheSwanFactory/hclang/blob/1c7da28a6c98c89ce5dd7dc19f602ffc1d45ae5c/cli/rest/rest-worker.ts#L285-L326)
  scopes environment and network permissions, denies filesystem reads and
  restricts writes to evidence; subprocess permission is normally absent, with
  the explicit keychain command exception when configured.
- [Credential injection](https://github.com/TheSwanFactory/hclang/blob/1c7da28a6c98c89ce5dd7dc19f602ffc1d45ae5c/cli/rest/rest-worker.ts#L168-L211)
  supplies bearer, Basic, fixed header/query keys and cookies in the worker;
  OAuth access/refresh state is renewed there and SigV4 signs the actual
  outgoing request per hop.
  [Worker initialization](https://github.com/TheSwanFactory/hclang/blob/1c7da28a6c98c89ce5dd7dc19f602ffc1d45ae5c/cli/rest/rest-worker.ts#L622-L720)
  obtains the credential; startup reports availability, not the value.
  [Keychain](https://github.com/TheSwanFactory/hclang/blob/1c7da28a6c98c89ce5dd7dc19f602ffc1d45ae5c/cli/rest/rest-keychain.ts)
  and
  [OAuth](https://github.com/TheSwanFactory/hclang/blob/1c7da28a6c98c89ce5dd7dc19f602ffc1d45ae5c/cli/rest/rest-oauth.ts)
  are trusted host machinery, not HC operations. OAuth login and consent are
  outside evaluation; refresh traffic is a separately trusted authentication
  endpoint.
- [Worker authorization and send](https://github.com/TheSwanFactory/hclang/blob/1c7da28a6c98c89ce5dd7dc19f602ffc1d45ae5c/cli/rest/rest-worker.ts#L747-L884):
  the worker independently checks installed grant identity and policy before
  injecting credentials; legacy direct-send compatibility is disabled for
  registered grants. A request is not authorized merely because the evaluator
  supplied it.

**Boundary:** the host process and provider must be trusted. This is not
OS-level isolation from an adversarial embedder, a compromised Deno runtime, or
malicious privileged code.

### 2.4 Results, evidence and explicit leakage limits (I, T, A, G)

- [Receive path](https://github.com/TheSwanFactory/hclang/blob/1c7da28a6c98c89ce5dd7dc19f602ffc1d45ae5c/cli/rest/rest-worker.ts#L523-L620)
  uses manual redirects, bounds streamed response size/time, and returns
  status/allowlisted headers/body rather than worker internals.
  [Header release](https://github.com/TheSwanFactory/hclang/blob/1c7da28a6c98c89ce5dd7dc19f602ffc1d45ae5c/cli/rest/rest-worker.ts#L102-L145)
  strips reserved query names from URL-like headers and redacts selected secret
  values and their URI-encoded forms. This is targeted filtering, not a proof
  covering every transform of credentials, server-issued cookie value, signature
  or derived datum.
- Response bodies are not scrubbed for secrets. A server that echoes a token
  defeats guest credential blindness. The REST contract already requires a
  non-reflecting trusted provider. Arbitrary query values and provider-side
  effects (including effects induced by GET) are not controlled by local HTTP
  method/origin checks alone.
- [Evidence preparation](https://github.com/TheSwanFactory/hclang/blob/1c7da28a6c98c89ce5dd7dc19f602ffc1d45ae5c/lib/frames/rest-authority.ts#L221-L277)
  strips reserved query names before recording the URL; no headers or bodies are
  placed in the normal REST evidence record. The worker appends write intent
  before dispatch and completion before release; post-dispatch failure can be an
  uncertain effect, not a rollback. Evidence is not a universal secret scrubber:
  an application-provided secret in an ordinary URL can still appear in it. Nor
  is evidence append equivalent to disk durability.
- [RestHandler](https://github.com/TheSwanFactory/hclang/blob/1c7da28a6c98c89ce5dd7dc19f602ffc1d45ae5c/lib/frames/rest-handler.ts#L372-L521)
  records unbound REST requests when a handler exists. A wholly absent scheme is
  refused structurally; do not infer that every such refusal produces a REST
  evidence record. File/clock operations have no demonstrated universal
  REST-equivalent evidence contract.

### 2.5 Other host surfaces (I, T, A, G)

- [Host namespace](https://github.com/TheSwanFactory/hclang/blob/1c7da28a6c98c89ce5dd7dc19f602ffc1d45ae5c/lib/execute/host-namespace.ts)
  installs the root, real clock, dispatch and MAML boundary, plus explicit
  supplied context. Standard CLI REST is opt-in, not ambient network access.
  [Clock](https://github.com/TheSwanFactory/hclang/blob/1c7da28a6c98c89ce5dd7dc19f602ffc1d45ae5c/lib/frames/clock.ts)
  is a real external observation even without REST; time is not confidential or
  deterministic by default.
  [Dispatch](https://github.com/TheSwanFactory/hclang/blob/1c7da28a6c98c89ce5dd7dc19f602ffc1d45ae5c/lib/frames/dispatch-host.ts)
  operates on guest-provided closures;
  [MAML](https://github.com/TheSwanFactory/hclang/blob/1c7da28a6c98c89ce5dd7dc19f602ffc1d45ae5c/lib/maml/native-boundary.ts)
  is a pure text/structure projection, not a general native callback.
- [CLI filesystem store](https://github.com/TheSwanFactory/hclang/blob/1c7da28a6c98c89ce5dd7dc19f602ffc1d45ae5c/cli/resource-store.ts)
  creates a separate temporary root, checks real-path containment for reads and
  deepest existing ancestor for writes; the bundled HC source overlay is
  read-only. This blocks tested static symlink escapes, not a proof against
  concurrent host filesystem mutation between check and use. Keep secrets and
  evidence outside the root.
- [Environment visibility](https://github.com/TheSwanFactory/hclang/blob/1c7da28a6c98c89ce5dd7dc19f602ffc1d45ae5c/lib/execute/env-visibility.ts)
  reads only curated invocation names; absence and denied reads look alike.
  [CLI](https://github.com/TheSwanFactory/hclang/blob/1c7da28a6c98c89ce5dd7dc19f602ffc1d45ae5c/cli/hc.ts#L73-L118)
  builds a host context and root;
  [interactive session](https://github.com/TheSwanFactory/hclang/blob/1c7da28a6c98c89ce5dd7dc19f602ffc1d45ae5c/lib/execute/hc-lang.ts)
  accepts arbitrary embedder-provided environment strings and uses an in-memory
  root. An embedder can deliberately disclose a secret, and a secret
  accidentally stored in an allowed invocation variable can be disclosed.
- [Resource import](https://github.com/TheSwanFactory/hclang/blob/1c7da28a6c98c89ce5dd7dc19f602ffc1d45ae5c/lib/execute/resource-import.ts#L133-L224)
  evaluates fetched source via the HC parser with the supplied scope and cycle
  detection, not a new authority grant. Imported code can exercise authority
  already present.
  [EvaluationScope](https://github.com/TheSwanFactory/hclang/blob/1c7da28a6c98c89ce5dd7dc19f602ffc1d45ae5c/lib/frames/evaluation-scope.ts)
  carries the host namespace through scope construction; lexical nesting is not
  by itself a sandbox or delegation boundary.
- [CLI runfile](https://github.com/TheSwanFactory/hclang/blob/1c7da28a6c98c89ce5dd7dc19f602ffc1d45ae5c/cli/runfile.ts)
  reads the harness-selected entry file directly, while
  [HCLog](https://github.com/TheSwanFactory/hclang/blob/1c7da28a6c98c89ce5dd7dc19f602ffc1d45ae5c/cli/hc-log.ts)
  emits output and can log host objects in debug mode. These are trusted
  entry/output channels, not proof of complete resource mediation. Host-selected
  output sinks, native Frames, dependencies, runtime permissions, serialization
  across custom embeddings, and all timing/exhaustion/side channels need a
  separate complete-mediation audit. No general process-execution interface was
  found in the reviewed standard namespace; this does not certify every host
  extension.

## 3. Existing executable evidence ledger

These are inspected tests at the baseline, not tests run by this audit. They
distinguish what is specified by an assertion from what has been observed to
pass in the current environment.

- [frame-resource.test.ts](https://github.com/TheSwanFactory/hclang/blob/1c7da28a6c98c89ce5dd7dc19f602ffc1d45ae5c/lib/frames/frame-resource.test.ts):
  inert versus bound names, nameable root, path attenuation, unbound schemes, no
  host call on refusal, live/simulated substitution, private table and no HC
  syntax for scheme binding.
- [rest-handler.test.ts](https://github.com/TheSwanFactory/hclang/blob/1c7da28a6c98c89ce5dd7dc19f602ffc1d45ae5c/lib/frames/rest-handler.test.ts):
  longest-base selection, allowed headers, redirect and budget bounds, forbidden
  methods, revoked grants, alias/closure attempts, uncertain writes and evidence
  without request header values.
- [rest-hostile.property.test.ts](https://github.com/TheSwanFactory/hclang/blob/1c7da28a6c98c89ce5dd7dc19f602ffc1d45ae5c/lib/frames/rest-hostile.property.test.ts#L227-L299):
  generated HC programs are checked against allowed GET/base/record behavior;
  composition attempts must not recover private ancestors or exceed shared
  policy.
- [rest-config.test.ts](https://github.com/TheSwanFactory/hclang/blob/1c7da28a6c98c89ce5dd7dc19f602ffc1d45ae5c/cli/rest/rest-config.test.ts):
  duplicate bases, malformed graph, child credentials, environment declaration
  validation, unused roots, empty installation, evidence placement and
  availability-only inspection.
- [rest-loopback.test.ts](https://github.com/TheSwanFactory/hclang/blob/1c7da28a6c98c89ce5dd7dc19f602ffc1d45ae5c/cli/rest/rest-loopback.test.ts#L590-L912):
  synthetic credentialed worker test asserts revoked evaluator environment
  access, absence of token in serialized handlers and evidence, child denial,
  worker-enforced bounds and uncertain effects. Later cases cover missing
  credentials, broad environment refusal, header/query/cookie credentials, OAuth
  refresh/keychain and SigV4. This is more than a simulated transport
  demonstration, but is still bounded test evidence rather than a theorem.
- [env-visibility.test.ts](https://github.com/TheSwanFactory/hclang/blob/1c7da28a6c98c89ce5dd7dc19f602ffc1d45ae5c/lib/execute/env-visibility.test.ts),
  [resource-store.test.ts](https://github.com/TheSwanFactory/hclang/blob/1c7da28a6c98c89ce5dd7dc19f602ffc1d45ae5c/cli/resource-store.test.ts)
  and
  [resource-import.authority.test.ts](https://github.com/TheSwanFactory/hclang/blob/1c7da28a6c98c89ce5dd7dc19f602ffc1d45ae5c/lib/execute/resource-import.authority.test.ts):
  omitted environment secret, static symlink containment and import refusals.

### Validation and residual experiments

The local audit environment lacks Deno and network access for a checkout. No
tests were run and no fresh CI pass is asserted. The existing
[`deno.json`](https://github.com/TheSwanFactory/hclang/blob/1c7da28a6c98c89ce5dd7dc19f602ffc1d45ae5c/deno.json)
exposes `deno task test:lib`, `deno task test:cli`, and
`deno task test:rest-loopback`; use them in a trusted checkout, with synthetic
credentials only. Do not substitute a live account or infer a pass from test
source.

The remaining falsification matrix is concrete:

1. Run one byte-identical HC source and URL against separately configured grants
   with synthetic credentials A/B, then no grant; verify provider observations,
   denied request count, guest values and evidence. Include overlapping
   installed roots to expose indirect identity choice.
2. Run the same source against live loopback and fixture transport; compare
   ordinary response structure and refusal behavior, not external identities.
3. Test returned body reflection as an expected counterexample, and encoded
   Basic/header credentials, rotated cookies, signatures and derived forms as
   explicit limits of response-header filtering. Test ordinary query values in
   evidence. Do not promote redaction to noninterference.
4. Test guest aliases, closures, import, reparse of rendered references, custom
   embedder contexts and unrelated host handles. Separate ordinary HC semantics
   from hostile native embeddings.
5. Check filesystem concurrent mutation, auth endpoint policy, debug/error paths
   and process/FFI permissions across supported launch modes; prove or bound
   complete mediation separately if the stronger security theorem is sought.

## 4. Canonical documentation disposition

This PR updates the security overview and transparent-authorization design, plus
REST usage documentation, to distinguish the implemented scoped REST boundary
from the still-conditional general architecture. No runtime semantics are
changed and no new security invariant is adopted.

## 5. Handoff to 02

Use three distinct questions in the survey:

- Is designation powerless until supplied context authorizes resolution?
- Can the guest exercise or delegate bounded authority without access to its
  backing credentials?
- Is authentication managed outside ordinary guest computation, and with what
  implementation, provider and host trust assumptions?

Do not demand that a matching language hide authority-bearing references, or
claim HC is the first to separate these concerns. The comparison must include
the actual REST boundary, not just the aspirational total-isolation
architecture.
