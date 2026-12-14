# 04a — Documentation implementation

**Disposition:** User approved the
[04 recommendations](04-documentation-recommendations.md). Applied all
substantive editorial changes, including the optional Fathom quickstart
consolidation. Documentation-only; no new language semantics, runtime
guarantees, or version bump.

## 1. Implementation

- [Implementation commit `1b65bde`](https://github.com/TheSwanFactory/hclang/commit/1b65bde5e5260f336ec18bf5b7f69c0d00cfd51c)
  changes eight existing documents.
- [Formatting commit `6dbb399`](https://github.com/TheSwanFactory/hclang/commit/6dbb399ccc50f8cca06458bd78c4e2983bee7ec8)
  is the subsequent repository-generated `style: deno fmt` commit. Reviewed the
  formatted documents at this revision.

## 2. Confirmed changes

- [x] [Root README](../../README.md): retained the universal-code-and-data
      tagline; added “Computation without credential plumbing” with links to the
      existing guides. Qualified the REST quickstart's credential promise,
      explained indirect grant selection, and made the trusted-provider
      assumption explicit before token setup. Retained platform limits and the
      private-ancestor example.
- [x] [Language guide](../../doc/LANGUAGE.md): distinguished inert URI
      designation, root-bound Resource Frames and re-evaluation in another
      invocation; clarified that module namespace separation is not authority
      isolation; distinguished local mutability from external effect authority.
- [x] [Application tutorial](../../doc/apply-tutorial.md): scoped the file-write
      example to text stores, explained request-record exchanges and
      scheme-dependent enumeration (clock instants, bytestrings, text). Linked
      the REST guide without adding live-network test examples.
- [x] [Library README](../../lib/README.md): explained that host bindings are
      intentionally visible through `$$`; warned against exposing secrets or
      wider capabilities; corrected the default writable memory root, read-only
      bundle, clock, and absence of a live REST handler. Clarified the bare
      evaluator's default lack of a root.
- [x] [Architecture](../../doc/extra/ARCHITECTURE.md): updated the store-centric
      explanation to encompass scheme exchanges, element types, completion-aware
      writes, path-plane attenuation and worker-side REST checks. Removed the
      suggestion that FrameResource alone accounts for every effect and
      distinguished normalization from later policy refusals.
- [x] [Security overview](../4-ai-security/README.md) and
      [transparent authorization design](../4-ai-security/05-transparent-authorization.md):
      made total isolation and the authority bound explicitly conditional,
      distinguished binding from authorization at the point of effect, qualified
      attenuation, evidence and package-realization claims, and linked 03 and
      03a. This completes the editorial R3 task.
- [x] [REST guide](../../doc/extra/rest-resource.md): qualified evidence
      redaction and worker-held cookie state; retained the runnable Fathom
      command, ID distinction, status-only output and fixed-source restriction.
      The root README now links to that proof and keeps the
      `destination_url`/provider-side egress warning.

## 3. Verification

**Completed:**

- Checked exact replacement targets against the pre-edit revision.
- Compared fenced examples before committing: the language guide, application
  tutorial and library README examples were unchanged. The root README's fenced
  blocks were unchanged except for removal of the Fathom command from that page;
  the command already exists in the REST guide and was retained.
- Read back all eight edited documents after the formatting commit. Confirmed
  the substantive changes, Fathom command and README warning.
- Checked relative Markdown link target paths in all eight documents against the
  repository tree at the formatted revision; no missing targets found. This is a
  path-existence check, not a rendered-page or external-link test.
- Confirmed that the formatter committed only the eight documentation files. No
  runtime, tests, or version metadata were changed.

**Outstanding:**

- `deno task test:doc`, `deno task check` and `deno fmt --check` were not
  executed locally: Deno and a local repository checkout were unavailable. A
  formatter commit is not proof of a passing suite.
- Published documentation rendering and end-to-end link/anchor behavior have not
  been verified.
- The seven other [03a recommendations](03a-prioritized-recommendations.md),
  independent review and the general isolation assurance claim remain open.

No security theorem, new grant behavior, or release is certified by these
documentation edits. See [04](04-documentation-recommendations.md) for the
original proposal and [01](01-hclang-auth-audit.md) for the audit.
