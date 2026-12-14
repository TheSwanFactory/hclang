# 04 — Public documentation recommendations

**Status:** Editorial review and proposed wording, 2026-12-13. Based on
[01](01-hclang-auth-audit.md), [02](02-language-survey.md), [03](03-analysis.md)
and [03a](03a-prioritized-recommendations.md). Reviewed the repository at
[`ae8ca2c`](https://github.com/TheSwanFactory/hclang/tree/ae8ca2c7467ad48cb1c120b78d21ff89de8af5be).
This record proposes edits for adjudication; it does not itself change the
public-facing documents or adopt a stronger security guarantee.

## 1. Editorial judgment

Yes: add one positive explanation near the top of the README, and correct a
handful of misleading generalizations in the guides and architecture. Do not
reposition HC as primarily an AI security product. Its contribution is a
universal language for code and data in which resources participate in ordinary
computation; transparent authorization is an important consequence of that
model.

The current README already explains grant setup, scoped live execution, the
private ancestor and the Fathom trust boundary. Do not duplicate those
instructions or add the entire comparative survey to the landing page.

## 2. P0 — README: explain the value, qualify the promise

### 2.1 Add to Introduction, before Quick Start

Retain the existing tagline, “A universal language for code and data.” After the
paragraph about HCSV/HCSON, insert a short subsection:

> ### Computation without credential plumbing
>
> HC treats external resources as Frames, using the same application and
> iteration model as ordinary values. A resource identifier names what to
> access; the host supplies the authority to use it. With live REST grants, the
> worker holds and applies credentials rather than exposing them to HC code. The
> same program can run against a fixture or a live grant without embedding
> credentials, or receive a refusal when no grant permits access. See
> [resource operations](../../doc/apply-tutorial.md) and
> [REST grants](../../doc/extra/rest-resource.md).

The relative paths in the actual root README must be `doc/apply-tutorial.md` and
`doc/extra/rest-resource.md`, not the paths used by this record. The text is
intentionally short and does not assert novelty, purity, general isolation or
equivalence of live and fixture results.

### 2.2 Replace the overly broad opening of Use a REST Grant

Current [README](../../README.md), Quick Start / Use a REST Grant:

> Live REST runs from source under Deno. The harness selects authority; HC
> programs cannot read or choose credentials.

Proposed:

> Live REST runs from source under Deno. The harness installs grants, and the
> worker applies their configured credentials without providing them to the
> program. A URL can select an installed grant, but HC cannot independently
> replace its backing credential. Grants constrain local HTTP requests;
> providers must be trusted not to return credentials in their responses.

The final sentence is important even though the detailed Fathom warning already
exists: it makes the general trust assumption visible before the reader creates
a token. Keep the repository-limited token instructions, platform availability
and private ancestor example.

### 2.3 Reduce first-run clutter, optionally

The Fathom proof is useful operational evidence, but its specialized
recording-ID instructions interrupt a general quickstart. Move the runnable
command and detailed status-only explanation to the existing Fathom section in
[REST Grants](../../doc/extra/rest-resource.md). Leave a one-sentence link to
that example plus the warning that provider-side effects and query-controlled
destinations are not bounded by local HTTP grants.

Do not delete the warning or suggest the Fathom example is safe for arbitrary
HC. This is a readability recommendation, not a security fix.

## 3. P0 — Language and tutorial: correct the semantics

### 3.1 Resource identifiers, not portable credentials

In [LANGUAGE.md](../../doc/LANGUAGE.md#strings), retain the existing
powerless-identifier paragraph and add:

> Evaluating a resource identifier binds it to a reachable root without
> accessing its contents. The resulting Resource Frame can exercise the
> authority supplied by that root. Printing the identifier does not transfer
> that authority; evaluating the same spelling in another invocation uses that
> invocation's root.

This distinguishes the inert designation from the bound Frame without
introducing new syntax or suggesting every URI string is safe to publish.

### 3.2 Rename “Namespace isolation” to “Namespace separation”

In [Importing Modules](../../doc/LANGUAGE.md#importing-modules), replace the
bullet label and add one sentence:

> **Namespace separation.** The module's declarations are reached through its
> qualified name, rather than being added to the importing file. `. <- resource`
> imports into the current namespace instead. This separates declarations, not
> authority: imported code executes with the supplied host context and may
> exercise the resources reachable there.

Source basis: [resource-import.ts](../../lib/execute/resource-import.ts) passes
the scope through nested evaluation, and 01 explicitly distinguishes lexical
scopes from security boundaries. This does not require changing ordinary import
behavior; restricted sub-evaluations are R4 in 03a.

### 3.3 Correct generic resource application and iteration

The [application tutorial](../../doc/apply-tutorial.md#resources) says “A
resource writes, and answers the number of characters written”; its
[reading section](../../doc/apply-tutorial.md#reading-a-resource) says “Writing
is application. Reading is a reduce over characters.”

Both are correct for the file-backed text example, but not general resource
semantics. Replace the first with:

> Applying a text-store resource writes its contents and answers the number of
> characters written. Other resource implementations can define different
> behavior: applying a REST resource to a request record performs an exchange
> and returns a response.

Replace the second with:

> Reading enumerates the elements supplied by a resource; for a text store these
> are characters. The receiver shapes the result. A clock can supply an instant,
> a binary REST read a bytestring, and a REST text read characters.

Retain all checked examples and add a link to REST Grants for read,
request-record application and completion-aware write folds. Do not add a
network-dependent example to a checked tutorial. These corrections are directly
supported by
[FrameResource.apply and elements](../../lib/frames/frame-resource.ts) and the
REST guide.

### 3.4 Qualify the mutability discussion

In [LANGUAGE.md](../../doc/LANGUAGE.md#effect-typing), add a short final
paragraph separating HC's local handle/mutation rules from external resource
authorization:

> Constancy and mutability govern access to Frame state. External resource
> authority is a separate question: a reachable resource may perform an
> authorized operation through ordinary application or iteration. The host and
> adapter determine which external effects are permitted.

The existing historical description of BitC need not be removed in a24.
Likewise, the schema-predicate section already documents read-only matching; do
not imply that this alone implements a trusted, bounded domain-authorization
adapter.

## 4. P0 — Embedding and implementation documentation

### 4.1 Library README: clarify what the embedder gives away

In [lib/README.md](../../lib/README.md#make_context), after the warning that
binding immutability is not deep freezing, add:

> Host values are intentionally visible through `$$`. Do not place a secret or a
> more powerful capability there if the evaluated code should not receive it.
> The live REST CLI's worker-managed credential boundary is not automatically a
> property of arbitrary library embeddings.

In the HCLang section, replace “no other path or scheme is reachable through it”
with:

> The default session has its own writable memory root and read-only bundled
> files, plus the host-provided clock scheme. It has no live REST handler. Bare
> `evaluate` and `execute` do not install a root by default.

The first wording is clearer about the writable memory root and real clock, and
the second avoids implying a custom host cannot supply a root. Source:
[host-namespace.ts](../../lib/execute/host-namespace.ts) and
[hc-lang.ts](../../lib/execute/hc-lang.ts). Preserve the existing advice on
resetting a session and the distinction between file and host namespaces.

### 4.2 Architecture: remove obsolete store-only generalizations

In [ARCHITECTURE.md](../../doc/extra/ARCHITECTURE.md#resources):

- Replace “Applying one writes, reducing one reads, and path extension is
  attenuation” with a distinction between store application, scheme exchange,
  enumeration and completed write folds. Qualify attenuation as relative path
  extension within its path plane; the installed scheme table is a separate
  authority surface.
- Replace “FrameResource is the one family whose application is effectful” with
  “FrameResource is the built-in family for mediated resource access.” Ordinary
  methods can mutate state, and host-provided Frames may have other effects; do
  not infer complete mediation from this sentence.
- Retain the explanation of `elements()`, `asArray()` and URI metadata, but
  describe elements as scheme-dependent rather than always characters. Clarify
  that host fields are not exposed as HC metadata.
- Add a compact paragraph about the installed handler table and REST worker,
  linking to REST Grants and 01. Distinguish binding from authorization at
  effect time. Do not claim every refusal is decided by URI normalization:
  policy and transport refusals arise later.

These changes repair architectural drift since the file-resource implementation
without requiring a new runtime abstraction.

## 5. P0 — Finish R3 in canonical security prose

The a24.01 edits improved the status labels, but
[05-transparent-authorization.md](../4-ai-security/05-transparent-authorization.md)
still begins with an unconditional “HC provides total isolation” thesis, uses
“Permissioning happens at construction,” and says “Authorization has already
happened.” The [security overview](../4-ai-security/README.md) repeats the
construction-only formulation and presents the conditional authority theorem in
indicative language.

Proposed changes:

- Label the thesis an architectural goal or conditional theorem, not a current
  certification: “Transparent authorization is HC's proposed route to total
  isolation; the scoped REST implementation realizes part of that model.”
- Rename the construction section “Bind authority, authorize each effect.”
  Explain that binding a Frame makes an interpretation available, while the
  worker decides the actual request against current grant state.
- Replace “Authorization has already happened” with “The authorization decision
  is not expressed by the caller; it is enforced by the resource implementation
  at the point of effect.”
- In the overview, introduce the effect-subset formula explicitly as a
  conditional result requiring complete mediation and non-amplification. Qualify
  other general claims about effects, evidence and package identity as design
  obligations until demonstrated.
- Link the integrated contribution and limitations in 03 and the assurance
  checklist in 03a. Retain the conditional DTRB/Goldiware research direction
  rather than deleting it.

This is the concrete documentation portion of 03a R3. It does not close the
runtime testing or general assurance obligations.

## 6. P1 — REST guide: remove residual absolute wording

The [REST guide](../../doc/extra/rest-resource.md) already explains trusted
providers, unfiltered bodies, arbitrary ordinary query values, and uncertain
writes. Keep those sections. Later, the guide says:

> Evidence records each URL before the worker adds a credential, so no
> credential value appears in it.

Replace with:

> Evidence records the URL before worker-side credential injection, with
> reserved credential query names stripped. It does not record request headers
> or bodies, but ordinary URL data can still contain a secret supplied by a
> program or reflected by a provider. The evidence format is not a general
> secret scrubber.

Qualify the following header-redaction sentence as targeted filtering of known
credential values and reserved URL fields, rather than a universal guarantee for
transformed/derived secrets. Similarly, cookie state remains worker-held, but a
provider may return a cookie value in other response data. Avoid contradicting
the existing trust-boundary paragraph.

## 7. Do not add or remove

- Keep “A universal language for code and data” as the README identity. Do not
  add a new brand or a claim that HC invented credential blindness.
- Keep the checked resource examples, CLI setup and explicit platform limits. A
  pure/fixture example is more useful than requiring credentials to understand
  the language.
- Keep the full comparative survey in `spec/a24`, not the beginner guide. If
  desired, link it once from the architecture or security overview.
- Do not promise safe arbitrary agent execution, semantic permissioning,
  independently isolated sub-evaluations, universal effect evidence or stronger
  substrates before the corresponding 03a tasks are demonstrated.
- Do not rewrite historical design records as if their original hypotheses had
  already been verified; correct current guidance and explicitly label
  historical claims.

## 8. Implementation checklist

Approved and implemented in [04a](04a-documentation-implementation.md).

- [x] P0: add the short README introduction and qualify REST quickstart.
- [x] P0: correct resource, import, mutation and embedding descriptions.
- [x] P0: update the implementation architecture and canonical security
      construction/exercise distinction (03a R3).
- [x] P1: consolidate Fathom quickstart detail and harmonize REST redaction
      language.
- [ ] Verify edited examples with `deno task test:doc`; run `deno task check`
      for README code checks and `deno fmt --check`. Check published links and
      guide rendering.

The [documentation builder](../../scripts/build-docs.ts) publishes Markdown
directly under `doc/` and rewrites links to other repository documents. The
[root README](../../README.md) documents automatic testdoc discovery. Prefer
prose additions to existing checked pages; no new top-level guide is needed for
this small editorial change. Do not turn a proposal into a failing or
live-network-dependent marktest.

**Scope and limits:** reviewed the root README, relevant portions of LANGUAGE,
apply tutorial, architecture, library and REST guides, security overview/design,
and supporting source. This is not a comprehensive review of unrelated
documentation, a release check, or an executed test run. Recommendations are
concrete editorial proposals, with no public docs changed in this record.
