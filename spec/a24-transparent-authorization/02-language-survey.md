# 02 — Language survey

**Disposition:** Primary-source comparative survey completed, 2026-12-13.
Eighteen candidate systems or families reviewed; source/documentation evidence,
not independently executed conformance tests. Final HC synthesis and novelty
disposition belong to [03](03-analysis.md).

## 1. Question and method

Which programming languages or execution models explicitly externalize
authorization and authentication, allowing programs to name and use resources
without possessing the authentication material? Search for disconfirming
precedents, not for a unique label for HC.

The five criteria from the opening brief are retained:

- **D — Designation:** is a name independent of the authority to use it?
- **A — Authorization:** who selects identity, scope, delegation and limits?
- **C — Credentials:** can ordinary guest computation obtain the backing
  authentication material, or does a trusted component apply it?
- **G — Guarantee:** language semantics, restricted subset, host contract,
  optional library pattern or deployment convention? What is not guaranteed?
- **S — Substitution:** can the same program and designation work under a
  different grant or implementation?

The survey used official language specifications, project-maintainer design
documents, platform manuals and original research. Sources were consulted
2026-12-13; explicit document versions are recorded when available. Unversioned
online manuals are dated observations, not immutable snapshots. Candidate cases
were selected for architectural relevance, not popularity or statistical
representativeness. Claims below are documented properties; inferences are
identified as such. No external systems were installed, executed, or tested.

The [01 audit](01-hclang-auth-audit.md) supplies the HC comparison baseline:
inert URI, invocation-bound root, operation-specific grant lookup, worker-held
REST credentials, conditional provider trust. It does not certify general
complete mediation. Distinguish a secret from an opaque authority-bearing
handle, and a credential-free expression from a credential-inaccessible
execution. A guest may select an installed identity indirectly through its
resource choice.

## 2. Direct language/platform precedents

### 2.1 Pkl — evaluator-owned URI access and external readers

**Scope:** Pkl 0.27 external-reader extension (2024), 0.31 reference, July 2026
threat model. Configuration language, not general effectful computation.

- D: resources and modules are URI-addressed. A `read` or `import` expression
  names the target, not a credential.
- A: evaluator client establishes independent resource/module URI allowlists, a
  filesystem root and reader registrations before execution. Imported modules
  cannot acquire greater trust merely by being imported.
- C: the external-reader protocol permits an outside executable or host
  implementation to authenticate on behalf of a Pkl resource read. The design
  proposal explicitly lists mediation of authenticated resources as a
  motivation. It does not require a specific secret-injection protocol.
- G: evaluator-enforced read/import perimeter; external readers and their OS
  privileges are trusted. An allowed `env:` or `file:` read can disclose
  secrets. The reader can intentionally return a secret as resource data. Reader
  processes can inherit the Pkl process environment. Not a blanket guarantee of
  credential confinement or write mediation.
- S: changing the reader implementation or its external configuration changes
  interpretation while preserving URI and source (architectural inference); no
  substitution experiment was run.

Primary sources:
[SPICE-0009, External Readers](https://github.com/apple/pkl-evolution/blob/main/spices/SPICE-0009-external-readers.adoc);
[0.27 release notes](https://pkl-lang.org/main/0.32.2/release-notes/0.27.html);
[0.31 language reference](https://pkl-lang.org/main/0.31/language-reference/index.html);
[message-passing specification](https://pkl-lang.org/main/0.31/bindings-specification/message-passing-api.html);
[threat model, 2026-07-29](https://pkl-lang.org/threat-model.html);
[ExternalReader 0.32.0](https://pkl-lang.org/package-docs/pkl/0.32.0/EvaluatorSettings/ExternalReader.html).

**Disposition:** strongest close precedent for externalized URI resolution as an
explicit language/runtime security design. Credential blindness is possible with
a suitable reader and perimeter; generalized authenticated write semantics were
not established.

### 2.2 Salesforce Apex — Named Credentials / External Credentials

**Scope:** modern Named Credentials introduced Winter '23, official current
platform manuals; distinguish deprecated legacy configuration.

- D: Apex can name a logical endpoint using `callout:` plus a configured name
  and optional path. The physical endpoint is supplied by configuration.
- A: Named Credential references an External Credential; administrators map its
  principals to permission sets/profiles. Per-user configuration binds the
  current user's identity; a named principal shares a configured identity.
  Selecting a named endpoint can select different authority.
- C: encrypted tokens are held in User External Credential records; the platform
  applies them during callout. The glossary explicitly denies direct record
  access from SOQL, Apex and APIs. Credential lifecycle management is a separate
  platform interface.
- G: a managed callout facility within a general-purpose application language,
  not an invariant of all Apex. Explicit HTTP headers and administrator-enabled
  credential merge fields exist; token record inaccessibility is narrower than
  absence of every credential channel. Remote permissions and non-reflection are
  separate concerns.
- S: Salesforce explicitly supports deploying the same Apex callout using a
  shared logical name across organizations with different endpoints and
  credentials. Per-user identity also changes without a code change.

Primary sources:
[Named Credentials glossary](https://developer.salesforce.com/docs/platform/named-credentials/references/named-credentials-reference/nc-glossary.html);
[architecture and introduction](https://developer.salesforce.com/docs/platform/named-credentials/guide/get-started.html);
[Apex callout endpoints](https://developer.salesforce.com/docs/atlas.en-us.apexcode.meta/pages/apex_callouts_named_credentials.htm);
[per-user OAuth](https://developer.salesforce.com/docs/platform/named-credentials/guide/nc-use-oauth-cred-in-callout.html);
[merge fields and opt-in](https://developer.salesforce.com/docs/platform/apex-dev/references/apex-dev/apex-callouts-named-credentials-merge-fields.html).

**Disposition:** strong direct precedent for managed, credential-independent
authenticated requests and explicit credential-record opacity. Unlike HC's inert
URI, the logical alias is specifically a name for a configured callout binding.

### 2.3 Power Query M — credential-scoped data-source functions

**Scope:** ordinary Power Query M queries vs privileged M connector extensions;
Microsoft documentation, current.

- D: data-source functions receive paths or URLs. `Web.Contents` can name the
  API-key query field with `ApiKeyName` without supplying its value.
- A: the engine looks up credentials using data-source kind/path; user
  connection configuration and the platform decide scope. Selecting a source can
  change which configured credential is used.
- C: for the documented Web API mode, the engine inserts the stored key. The
  ordinary query need not possess it. Connector authors, however, can retrieve a
  current credential record using `Extension.CurrentCredential` and use custom
  credential headers or OAuth handling.
- G: engine-managed credential resolution for a functional data-query language.
  Connector extensions are a broader trusted surface; not a language-wide ban on
  reading credentials. Web connector support varies between Desktop/Excel and
  the service; authenticated generic writes are not a demonstrated equivalent to
  HC's REST write interface.
- S: the same ordinary query may be run with different saved credentials at the
  same data-source path; data/results may differ.

Primary sources:
[Web.Contents, Example 3](https://learn.microsoft.com/en-us/powerquery-m/web-contents);
[data-source path](https://learn.microsoft.com/en-us/power-query/handling-resource-path);
[connector authentication and CurrentCredential](https://learn.microsoft.com/en-us/power-query/handling-authentication);
[Web connector host differences](https://learn.microsoft.com/en-us/power-query/connectors/web/web).

**Disposition:** direct counterexample to novelty of resource naming plus
external credential selection in a language/runtime. Connector boundary must be
compared with HC's trusted adapter, not with ordinary HC code.

### 2.4 PostgreSQL SQL — foreign data wrappers (FDW)

**Scope:** PostgreSQL 18/16 manuals; postgres_fdw; normal querying vs DDL and
catalog access.

- D: a query names a foreign table, not a password or network session.
- A: local roles, table/server grants, foreign-server definition and user
  mapping govern access; the remote server applies its own policy.
- C: the FDW obtains remote connection information from user mappings or other
  configured authentication mechanisms. Crucial counterexample: PostgreSQL 18's
  `pg_user_mappings.umoptions` is visible to a mapped current user with server
  ownership/USAGE, to a server owner for PUBLIC mappings, and to superusers.
  Password-bearing mappings therefore do not generally guarantee even ordinary
  mapped-user credential blindness.
- G: engine feature and SQL privilege model, not universal SQL semantics. DDL
  explicitly permits password options. Stronger deployments can avoid reusable
  plaintext passwords, but that is additional configuration.
- S: the same SELECT can use different mappings or foreign server configuration;
  authentication is normally outside SELECT.

Primary sources:
[postgres_fdw, v16](https://www.postgresql.org/docs/16/postgres-fdw.html);
[CREATE USER MAPPING, v15](https://www.postgresql.org/docs/15/sql-createusermapping.html);
[pg_user_mappings, v18](https://www.postgresql.org/docs/18/view-pg-user-mappings.html).

**Disposition:** historical precedent for separation of query, designation and
authentication, with an explicit credential-visibility counterexample.

### 2.5 Nix — authenticated resource evaluation

**Scope:** Nix 2.34.9 manual; fetchers and evaluation restrictions.

- D: a flake input or fetcher references a repository independently of its
  authentication token.
- A: configuration specifies access-token matches by host, optionally path
  prefix, and restricted evaluation can constrain allowed URIs. Resource
  selection indirectly selects a configured token.
- C: built-in fetchers can apply configured tokens without the Nix expression
  supplying their values.
- G: specific fetcher/runtime behavior. The language also includes `getEnv` and
  file reads under applicable evaluation permissions; impure evaluation and
  build-side mechanisms are separate authority surfaces. Credential blindness is
  not a general Nix invariant.
- S: a fixed input reference can be fetched under changed external
  authentication settings. Locked content identity and authorization are
  independent concerns.

Primary sources:
[Nix 2.34 configuration: access-tokens, allowed-uris](https://nix.dev/manual/nix/2.34/command-ref/conf-file.html);
[Nix 2.34 built-ins: getEnv and fetchers](https://nix.dev/manual/nix/2.34/language/builtins).

**Disposition:** strong precedent for host/path-driven authentication of
resource references; partial precedent for a restricted evaluation model.

### 2.6 Daml — ledger authorization separate from authentication

**Scope:** Daml/Canton 3.5, on-ledger contract language vs application client
and Ledger API.

- D: contract IDs and choices designate ledger objects and operations; knowledge
  of an identifier is not sufficient authority to exercise it.
- A: templates specify signatories and controllers; the runtime checks
  transaction authorizers and locally derived authorization contexts. Client API
  permissions separately govern which parties may be acted as.
- C: Ledger API authentication/authorization and external transaction signing
  occur outside on-ledger contract evaluation. Contract logic reasons about
  parties and authorization, not the client's token or signing key. This
  separation is a reading of the documented boundaries, not a claim about every
  off-ledger Daml application.
- G: domain-specific transaction semantics with a separately secured API. The
  development sandbox may accept valid requests without production API
  authorization; no general HTTP or filesystem effect guarantee.
- S: the same contract logic runs on differently authorized submissions; an
  unauthorized submission must be rejected, not silently change the contract's
  rules.

Primary sources:
[Parties and authority](https://docs.digitalasset.com/build/3.5/tutorials/smart-contracts/parties.html);
[ledger integrity](https://docs.digitalasset.com/overview/3.5/explanations/ledger-model/ledger-integrity.html);
[Ledger API authorization](https://docs.digitalasset.com/build/3.5/sdlc-howtos/applications/secure/authorization.html);
[external signing](https://docs.digitalasset.com/build/3.5/tutorials/app-dev/external_signing_submission.html).

**Disposition:** strong domain-specific precedent for authentication
externalization plus semantic authorization, but authorization itself is
explicit in the contract language.

## 3. Managed workflow languages and declarative infrastructure

### 3.1 Amazon States Language (ASL) — AWS Step Functions

- D: Task names an AWS resource/operation, or HTTPS endpoint plus EventBridge
  Connection ARN.
- A: execution IAM role and resource policies govern tasks. The `Credentials`
  field may explicitly select another assumable role. HTTP Tasks separately
  require an authorized connection.
- C: the service obtains execution credentials; EventBridge stores and applies
  Basic/OAuth/API-key configuration for HTTP Tasks.
- G: managed workflow execution, not an unconditional secrecy boundary. AWS SDK
  integration supports Secrets Manager operations; an HTTP Task execution role
  needs secret retrieval permissions for its connection. Therefore possession of
  the needed IAM privileges can allow a workflow to fetch secret data via a
  distinct API. Do not infer raw-secret inaccessibility from the managed HTTP
  integration alone.
- S: identical task definitions can run under differently configured execution
  roles or updated connection credentials, subject to policy.

Sources:
[Task state](https://docs.aws.amazon.com/step-functions/latest/dg/state-task.html);
[HTTP Task and IAM requirements](https://docs.aws.amazon.com/step-functions/latest/dg/call-https-apis.html);
[AWS SDK integrations](https://docs.aws.amazon.com/step-functions/latest/dg/supported-services-awssdk.html);
[GetSecretValue](https://docs.aws.amazon.com/secretsmanager/latest/apireference/API_GetSecretValue.html).

**Disposition:** close operational precedent, but explicit role/connection
selection and separately reachable secret APIs weaken the comparison.

### 3.2 Google Cloud Workflows — service-account authentication

- D: workflow names a connector operation or HTTP URL.
- A: a deployed workflow is associated with a service account; IAM and the
  target enforce access. HTTP calls may specify auth type, scope or audience
  where supported.
- C: connectors use runtime-supplied authentication; the HTTP facility can
  obtain OAuth access tokens or OIDC ID tokens without the workflow holding
  their underlying credentials.
- G: managed, scoped service feature. Documentation instructs third-party HTTP
  integrations to supply their own Authorization header where needed. Other APIs
  can expose secrets if granted; no universal guarantee.
- S: the same workflow definition can be deployed with another permitted service
  account; connector parameters remain independent of its key.

Sources:
[authenticate from a workflow](https://docs.cloud.google.com/workflows/docs/authenticate-from-workflow);
[workflow service-account permissions](https://docs.cloud.google.com/workflows/docs/authentication).

**Disposition:** direct counterexample to novelty of runtime-generated
authentication for a declarative executable language.

### 3.3 Terraform HCL with AWS provider

- D: resources and provider configuration describe infrastructure and operations
  rather than requiring authentication values per operation.
- A: provider configuration/profile and IAM determine authority; code can choose
  provider aliases, credentials or role assumptions.
- C: provider credential chains can obtain credentials externally from
  environment or shared configuration.
- G: optional provider convention, not credential blindness. Terraform
  configuration can carry sensitive values, and Vault data sources intentionally
  return secrets. State/plan artifacts can contain them.
- S: same configuration can run under another provider identity, with
  potentially different outcomes.

Sources:
[AWS provider 6.13.0 documentation](https://registry.terraform.io/providers/hashicorp/aws/6.13.0/docs);
[Terraform sensitive data](https://developer.hashicorp.com/terraform/language/manage-sensitive-data);
[Vault provider](https://registry.terraform.io/providers/hashicorp/vault/latest/docs).

**Disposition:** deployment/configuration analogy, not a secrecy invariant.

## 4. Capability languages and effect systems

### 4.1 E — object capabilities and distributed references

- D: a capability reference identifies an object and conveys authority to invoke
  it. A bare ordinary string is not an in-process capability.
- A: authority flows through references given to objects; wrappers can attenuate
  access and implement delegation/revocation.
- C: encapsulated objects and the distributed protocol can hide authentication
  machinery, but persistent/transported references can include secret bearer
  material. E's EARL format includes an unguessable Swiss number; its possession
  contributes invocation authority.
- G: capability-oriented language and trusted distributed runtime; credential
  opacity is not the same property as unforgeability.
- S: behavior can be substituted by supplying a different object satisfying the
  interface; not necessarily by resolving the same public URI against separately
  installed grants.

Sources: [E Capability Computation](https://www.erights.org/elib/capability/);
[E distributed protocol](https://www.erights.org/elib/capability/ode/ode-protocol.html);
[EARL API](https://www.erights.org/javadoc/net/vattp/data/EARL.html);
[SturdyRef serialization](https://www.erights.org/data/serial/jhu-paper/entry-security.html).

**Disposition:** foundational authority discipline and a useful contrast between
bearer designations and non-authorizing HC URI spellings.

### 4.2 Pony — typed explicit authority

- D/A: files and other effects require explicit authority objects; the root
  capability `AmbientAuth` is given to Main through Env, then narrower objects
  may be distributed. References carry authority.
- C: opaque objects may encapsulate secrets, but general raw credential
  exclusion from guest values is not specified by these documents.
- G: object-capability type/API discipline; root possession and trusted native
  interfaces matter.
- S: a different authority/object can be injected without rewriting the
  consumer's implementation, subject to type/interface compatibility.

Sources:
[Object Capabilities](https://tutorial.ponylang.org/capabilities/object-capabilities.html);
[AmbientAuth standard library](https://stdlib.ponylang.io/builtin-AmbientAuth/).

**Disposition:** strong authority-confinement precedent, not a universal
external-authentication protocol.

### 4.3 Austral — linear capabilities

- D/A: resource access is gated by explicitly passed linear capability values;
  the root is an entrypoint argument. The linear discipline prevents duplication
  and expresses transfer/consumption.
- C: the capability may conceal authentication data, but no general runtime rule
  in the inspected specification requires credential injection outside guest
  values.
- G: language-level linear type discipline. Non-duplication does not alone imply
  credential confidentiality or mediation of trusted code.
- S: consumers can receive different compatible capabilities; stable
  designation-based rebinding is not the core mechanism.

Source:
[Austral language specification, capability-based security](https://austral-lang.org/spec/spec.html).

**Disposition:** stronger static authority-accounting comparison, distinct from
HC's contextual resolution and authentication mechanism.

### 4.4 Joe-E, Emily and Monte — confined language families

Treat these as one historical family for the survey count, not as three
independent confirmations.

- D/A: Joe-E 1.0 restricts Java to exclude ambient authority; Emily applies
  related design rules to OCaml; Monte 0.1 describes a safe scope and explicit
  delegation of primitive effect objects from the entrypoint. In each, resource
  names do not by themselves create a capability.
- C: encapsulation supports hiding credentials in trusted objects. None of the
  inspected specifications establishes a universal separate credential manager
  or forbids raw credential values.
- G: Joe-E and Emily are restricted/verifier-based subsets; Monte describes
  language-by-construction object-capability discipline. The Emily author's
  tutorial explicitly notes a lack of independent security review at its
  writing; do not assume a production-certified implementation.
- S: effects can be replaced by other explicitly supplied references; same
  public URI with independent grant selection is not established.

Sources:
[Joe-E 1.0, Berkeley technical report (2008)](https://www2.eecs.berkeley.edu/Pubs/TechRpts/2008/EECS-2008-91.html);
[Joe-E original NDSS paper landing page (2010)](https://www.ndss-symposium.org/ndss2010/joe-e-security-oriented-subset-java/);
[Emily, Marc Stiegler](https://www.skyhunter.com/marcs/emilyWalnut.html);
[Monte 0.1 introduction](https://monte.readthedocs.io/en/latest/intro.html);
[Monte safe scope](https://monte.readthedocs.io/en/latest/runtime.html).

**Disposition:** necessary prior art for confinement; no distinct positive
evidence of a mandated credential-blind resource resolver.

### 4.5 Unison — abilities

- D/A: an ability operation can carry a resource identifier; a handler supplies
  its interpretation. Type signatures constrain which abilities a computation
  requires, not which external resource it may access.
- C: a trusted handler could retain credentials while exposing only operation
  results. That is an implementation pattern, not a documented universal
  invariant of Unison.
- G: language-level algebraic effects; the standard IO ability has a
  runtime-provided handler. Ordinary IO is not a per-resource grant model.
- S: custom abilities can be interpreted by different handlers including pure
  tests, with unchanged consumer code.

Sources:
[abilities and handlers](https://www.unison-lang.org/docs/language-reference/abilities-and-ability-handlers/);
[using abilities, runtime IO](https://www.unison-lang.org/docs/fundamentals/abilities/using-abilities-pt2/).

**Disposition:** strong semantic precedent for effect substitution, partial for
external authentication.

### 4.6 Koka — typed algebraic effects

- D/A: a resource operation can be defined as an effect; its handler interprets
  requests under an available implementation. Effect typing does not inherently
  establish provider identity or least authority.
- C: an effect handler can keep credentials outside its clients, but general IO
  and ordinary data values are not credential-blind.
- G: language-level typed effects and composable handlers; no universal
  resource-authentication policy in the reviewed language manual.
- S: handler substitution supports pure and effectful implementations of the
  same operation.

Source:
[Koka language manual](https://koka-lang.github.io/koka/doc/manual.html).

**Disposition:** semantic building block, not a direct mandatory
credential-isolation architecture.

## 5. Host and infrastructure precedents

These are controls on the survey: if they implement the same separation, that
separation alone cannot be new even if a language-level integration is distinct.

### 5.1 WebAssembly / WASI

- D/A: Wasm guest access depends on host-provided imports and resource handles.
  WASI separates instantiation-time capabilities and runtime handles; preopens
  and interfaces bound the accessible environment.
- C: a host can implement authenticated calls while keeping secrets outside
  guest memory. WASI does not require credential injection, and an environment
  or raw network interface can disclose or carry credentials.
- G: execution/interface model, not a source-language invariant. WASI 0.1
  preopened descriptors and 0.2 component handles differ; do not conflate them
  with newer interface revisions.
- S: interposition and replacement implementations let the guest import the same
  interface from a different host.

Sources:
[WASI capability model](https://github.com/WebAssembly/WASI/blob/main/docs/Capabilities.md);
[design principles, interposition](https://github.com/WebAssembly/WASI/blob/main/docs/DesignPrinciples.md);
[WASI security/version overview](https://wasi.dev/security).

**Disposition:** direct general-purpose substrate for a credential-blind guest;
no mandated authenticated-resource adapter.

### 5.2 CyberArk Secretless Broker

- D/A: the application connects to a broker-local service endpoint; connector
  configuration selects backend and credential provider.
- C: the broker retrieves and injects the backend authentication material so the
  client can establish a service connection without possessing it.
- G: explicitly secretless architecture across application languages;
  client-to-broker permissions, alternate access paths and backend behavior
  still need confinement. Not a language semantic guarantee.
- S: unchanged client code can use changed broker-side credentials or backend
  configuration, subject to service compatibility.

Sources:
[Secretless overview](https://docs.secretless.io/Latest/en/Content/Overview/scl_secretless_overview.htm);
[service connectors](https://docs.secretless.io/Latest/en/Content/References/connectors/scl_connectors_overview.htm);
[project source and README](https://github.com/cyberark/secretless-broker).

**Disposition:** explicit architectural prior art for the authentication
boundary, rather than merely conventional secret management.

### 5.3 IronClaw WASM tools

- D/A: guest HTTP requests name URLs; a capability manifest declares allowed
  networking and injected credentials; host proxy mediates calls.
- C: documentation explicitly states the module does not receive the credential
  in its memory and the proxy supplies the outgoing header.
- G: agent-tool sandbox contract; documented WASM isolation and limited host
  interfaces. Actual source and hostile-provider behavior were not audited here;
  credential reflection is a separate threat.
- S: changing the proxy/manifest binding can preserve a guest's request code
  (inference); no run performed.

Source:
[WASM Tools, credential injection](https://docs.ironclaw.com/capabilities/sandboxed-tools).

**Disposition:** strongest directly relevant agent-runtime precedent for
credential-blind HTTP with a sandboxed general-purpose guest.

### 5.4 Browser JavaScript with HttpOnly cookies — additional control

This is a boundary example, outside the eighteen principal cases.

- D/A: Fetch names a URL; browser origin, cookie and request policies govern
  whether an authenticated request can be issued.
- C: the browser can send an HttpOnly cookie unavailable to script through
  ordinary cookie APIs. Script may still hold other tokens and select whether
  credentials accompany certain requests.
- G: browser protocol/runtime protection, not ECMAScript semantics. CSRF, XSS
  using already-authorized operations, and server reflection remain separate
  problems.
- S: unchanged fetch code can act under the browser's different authenticated
  sessions.

Sources:
[RFC 6265 §4.1.2.6, 2011](https://datatracker.ietf.org/doc/html/rfc6265#section-4.1.2.6);
[WHATWG Fetch Standard](https://fetch.spec.whatwg.org/).

**Disposition:** older, widely deployed counterexample to the idea that
credential-blind authenticated execution is inherently novel.

## 6. Cross-case comparison

The table is a qualitative evidence map, not a numerical score. **Yes** means
the named scope documents a mechanism; **partial** means optional, conditional
or narrower than the criterion. **Not shown** means the reviewed source does not
establish it, not that it is impossible.

| Case                   | D: independent name        | A: external bounds               | C: secret kept outside ordinary use               | G: scope                  | S: same code              |
| ---------------------- | -------------------------- | -------------------------------- | ------------------------------------------------- | ------------------------- | ------------------------- |
| HC (01 baseline)       | Yes, URI                   | Yes, installed grants            | Yes, conditional REST                             | Scoped implementation     | Yes, design/test targets  |
| Pkl                    | Yes, URI                   | Yes, evaluator                   | Partial, custom reader                            | Read/import runtime       | Yes, inferred             |
| Apex Named Credentials | Yes, logical alias         | Yes, principal mapping           | Yes, managed token store; other channels possible | Platform facility         | Yes, documented           |
| Power Query M          | Yes, data-source path      | Yes, credential scope            | Yes, ordinary query; not extension                | Query/connector boundary  | Yes                       |
| PostgreSQL FDW         | Yes, table                 | Yes, mapping and roles           | Partial, catalog exposure                         | Engine feature            | Yes                       |
| Nix                    | Yes, input ref             | Yes, configured match            | Partial, fetcher                                  | Restricted mode / fetcher | Yes                       |
| Daml                   | Yes, contract ID           | Yes, submission + semantic rules | Yes, on-ledger vs API                             | Ledger transaction        | Yes                       |
| ASL                    | Yes, ARN/URL               | Yes, IAM; role selectable        | Partial, SDK secret reads                         | Managed workflow          | Yes                       |
| Google Workflows       | Yes, URL                   | Yes, service account             | Partial, supported calls                          | Managed workflow          | Yes                       |
| Terraform HCL          | Yes, resource              | Partial, provider config         | Partial, provider chain                           | Optional convention       | Yes                       |
| E                      | Partial, capability name   | Yes, reference flow              | Partial, encapsulation/bearer refs                | Ocap language             | Yes, object injection     |
| Pony                   | Partial, path + capability | Yes, explicit capability         | Not shown as invariant                            | Typed ocap                | Yes, object injection     |
| Austral                | Partial, linear capability | Yes, explicit transfer           | Not shown as invariant                            | Linear types              | Yes, capability injection |
| Joe-E/Emily/Monte      | Partial, name + capability | Yes, restricted reference flow   | Not shown as invariant                            | Subset / ocap             | Yes, reference injection  |
| Unison                 | Partial, ability-defined   | Partial, handler-defined         | Not shown as invariant                            | Algebraic effects         | Yes, handler substitution |
| Koka                   | Partial, effect-defined    | Partial, handler-defined         | Not shown as invariant                            | Typed effects             | Yes, handler substitution |
| WASI                   | Partial, import/handle     | Yes, host                        | Partial, host-defined                             | Execution substrate       | Yes, interposition        |
| Secretless Broker      | Yes, local endpoint        | Yes, broker config               | Yes, broker-held secret                           | Deployment architecture   | Yes                       |
| IronClaw               | Yes, URL                   | Yes, manifest/proxy              | Yes, documented injection                         | Tool sandbox              | Yes, inferred             |

## 7. Findings and limits for 03

The strongest matched dimensions come from different systems:

1. **Language/runtime URI permission model:** Pkl. Its external-reader proposal
   directly addresses authenticated resources.
2. **Managed authenticated calls with documented hidden token storage:** Apex
   Named Credentials. Power Query M supplies an especially clear query/connector
   split, including a counterexample at the extension layer.
3. **Credential-independent identity selection by resource:** Nix's host/path
   access-token mapping, PostgreSQL FDW user mappings, and browser cookies show
   this is a longstanding design pattern.
4. **Compositional confinement:** E and the capability-language family; Austral
   adds non-duplicable authority. Opaque handles are not a weakness merely
   because they carry authority.
5. **Guest/host authentication boundary for arbitrary code:** WASI as substrate,
   IronClaw as a specific agent sandbox, Secretless as a language-independent
   proxy.
6. **Semantic substitution:** Unison/Koka handlers, Pkl readers, WASI
   interposition and explicit object injection.

A claim that no previous language or language-host combination explicitly
separates designation, authorization and authentication is contradicted by the
evidence above. A claim that an identical public resource name can be used under
different external credentials is also not distinctive by itself. Conversely,
the sources do not establish that any one comparator has all the specific HC
properties under the same scope and threat model. Do not treat this absence of
evidence as a firstness result.

For the security framing, see
[Saltzer and Schroeder (1975)](https://www.cs.virginia.edu/~evans/cs551/saltzer/)
on complete mediation and least privilege, and
[Norm Hardy (1988), The Confused Deputy](https://doi.org/10.1145/54289.871709).
A broker can conceal every backing key while still acting as a confused deputy.
Credential confidentiality and authorization soundness need separate evidence.

**Handoff:** compare the actual HC REST implementation with Pkl's evaluator and
reader split, Apex's endpoint/external-credential/principal model, Power Query's
query/connector boundary, and the IronClaw sandbox. Use E and WASI for the
authority topology and Unison/Koka for substitution. Ask whether uniform Frame
application plus contextual designation changes the programmer's model in a
meaningful way; do not prejudge that question here.

The matrix is bounded, qualitative, and documentation-based. It does not
establish prevalence, priority dates for every mechanism, implementation
security, or a universal negative result. No independent blind researcher was
recruited: this is a separate research pass by the same assistant that performed
01, using external primary sources. Fresh empirical tests, further literature
search, and final comparison remain possible in 03.
