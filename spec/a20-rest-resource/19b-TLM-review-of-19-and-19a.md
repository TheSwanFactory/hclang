# 19b — TLM Review of 19

**Author:** TLM.\\
**Status:** Review.\\
**Answers:** [19-Ernie-full-read-support.md](19-Ernie-full-read-support.md).

This record accepts 19's Scope and Acceptance as written and comments only on
how to deliver that full read support. Record 19a (basic POST writing) is out of
scope here. These comments are implementation guidance, not a narrowing of 19
and not themselves acceptance requirements.

## Acceptance

19 is accepted in full. The first deliverable is complete HTTP read support
through the existing `Resource | reader` form: no new HC syntax, no request
record, and no caller-selected method or header. Every item in 19's Scope is
required: authorized URLs with paths (including no trailing slash) and query
strings; unauthenticated access, bearer tokens, API keys, Basic, cookies, OAuth
(including acquisition and refresh in the harness) and request signing; response
content through the existing reader/enumeration protocol, including large,
streamed, and non-UTF-8 or binary bodies; transport, credentials, redirects,
budgets and evidence below the HC interface; redirects that must not widen
authority or leak credentials; fragments not sent.

Where the code on this branch falls short — `namesGrant` requires an exact
canonical base, `RestHandler.read` GETs only that base, `cli/rest-config.ts`
accepts only `bearer` and `x-api-key`, `fetch` uses `redirect: "manual"`, and
the worker buffers a UTF-8 string — that is implementation work required to
deliver 19, not a reason to cut it. 19 still does not approve the rest of 18's
roadmap (writes, exchange migration, browser transport). Harness configuration
details remain a harness concern, so long as every scheme 19 names is
expressible per grant.

The direction is already right: `|` and `&` read by enumeration
(`frame-resource.ts`); evaluation of a URL stays inert; credentials never become
HC operations; shared `RestAuthority` makes the same expression work on
simulated and live transports; unauthorized reads, scope escapes and credential
disclosure stay refused; GET does not imply the provider has no side effects
(17, 18).

## URL identity and matching

Today a program must write the grant base exactly, trailing slash included
(`namesGrant` in `rest-policy.ts`). A path, a missing slash, or a query is
`resource-unbound`. 19 requires `'https://host/base/item?x=1' | reader` to GET
that URL when the grant base is `https://host/base/`. Scheme resources are
leaves (`locate` in `frame-resource.ts`), so the whole URL is in the literal.

Keep grant bases canonical and slash-terminated. Match a written literal to the
installed grant for which the URL, after the same canonicalization `requestUrl`
/ `withinBase` already perform, is in scope. Reuse those refusals
(`resource-escaped-root`, `resource-encoded-separator`,
`resource-parent-escape`, `resource-unbound`). Do not invent a looser equality
(host case, default port, `/a/../b`, encoded `/` or `\`) that `withinBase`
would reject. Userinfo in the literal is refused (it is a credential).
Fragments are stripped and never sent. Valid path and query syntax is not
itself a refusal.

This replaces exact-literal identity. Record the matched grant and the sent URL
in evidence so the audit trail is the evidence, not a grep for the base.
Installed bases remain distinct; if more than one contains the URL, the longest
base prefix wins and is unique.

## Authentication

All of 19's schemes are required, configured per grant in the trusted harness,
never as HC operations. Extend `cli/rest-config.ts` and the worker beyond
`bearer` and `x-api-key`. Unauthenticated attaches nothing. Bearer and API key
stay worker-held, as today. Basic is encoded in the worker from harness
credentials. Cookies live in a worker-held jar per grant, for that grant's
lifetime; `Set-Cookie` is not released through the pipe form, and cookies are
not sent to another origin. OAuth, including refresh, is performed by the
worker (browser or device flow as the harness provides); tokens are stored and
rotated there and never appear in HC, in evidence values, or in the main
isolate. Request signing (for example SigV4) signs the final method, path,
query, headers and body hash of each hop actually sent.

Changing the scheme or rotating a secret must not change the read expression.
HC still cannot set `authorization`, `x-api-key`, `cookie`, `host` or
`proxy-*` headers.

## Redirects

For the pipe-form GET, follow redirects below the HC interface so the reader
sees the final 2xx content. Each hop is rechecked with `withinBase` against the
same grant (origin and path), charged to the request and time budgets, and
recorded in evidence. A hop that would leave the grant is refused
(`resource-escaped-root`) and is not followed. A hop to another origin never
forwards credentials: no `authorization`, API key, cookie, or signature
headers. Bound the hop count with a small fixed ceiling in the worker so a
loop cannot run the budget out unnoticed. GET stays GET across 301, 302, 307
and 308. The program still mentions no redirect policy.

## Enumeration: streaming and binary

Keep the HC spelling `Resource | reader`. Today's `RestHandler.read` buffers the
whole body and yields characters, which garbles non-UTF-8. Deliver 19 by
changing the enumerator, not the verb.

The fold already consumes elements. Implement the handler's read as a pull of
chunks so the first element can be released before the rest of the body
arrives. Mid-stream, `responseBytes` and the timeout still apply. A budget,
timeout, or disconnect before completion is a refusal
(`resource-budget response-size`, `resource-transport timeout`); do not present
a silent prefix as a successful complete read. Evidence must cover a response
that ends early (length, and a hash rather than raw bytes for binary).

Choose the element type from the body, not from a new HC request field. Prefer
`content-type` when it is present: UTF-8 text (`text/*`, JSON, or a validated
UTF-8 body) enumerates as characters or larger string chunks; non-UTF-8 or
binary enumerates as `FrameBytes` / `FrameBlob` chunks (already in the
runtime). Status and headers stay below the interface. 404 is
`resource-absent`; other final non-2xx is `resource-status <code>`; error
bodies are not released. Empty 2xx is a successful empty fold, not absence.

## Refusals

A closed list, reused where it already exists: `resource-unbound`,
`resource-scheme-unbound`, `resource-escaped-root`,
`resource-encoded-separator`, `resource-parent-escape`, `resource-absent`,
`resource-status <code>`, `resource-revoked`, `resource-budget …`,
`resource-transport`, `resource-evidence`. Unsupported transport (for example
`http:` off loopback) is a refusal; a path without a slash, or a query, is not.

## Acceptance tests

Map each of 19's Acceptance bullets to the same HC expression on the simulator
and on loopback or opt-in live transports (a skipped credential is not a pass):

1. Same expression, same result or refusal reason, on simulated and live
   resources — including a path+query URL, a streamed or large body, and a
   binary body.
2. `'https://…/base/item?x=1' | reader` GETs that URL under grant base
   `https://…/base/`. A missing trailing slash on the resource (not the grant
   base) is not unbound. Host-case, `:443`, `/../`, encoded `/` or `\`,
   userinfo, and a different origin do not send and do not widen the grant.
   `#fragment` is not on the wire.
3. The same expression still works when the harness is switched among
   unauthenticated, bearer, API key, Basic, cookies, OAuth (with a refreshed
   token), and a signed request. No expression change, and no secret in the
   program or in evidence values.
4. Unauthorized literals, parent-path escapes, and a redirect hop that leaves
   the grant are refused. A cross-origin hop must not carry credentials.
   Provider-side GET effects remain possible; tests document that rather than
   claiming to prevent it.
5. The pipe form is what is documented and tested. Request-record application
   is not a substitute for these read claims.
