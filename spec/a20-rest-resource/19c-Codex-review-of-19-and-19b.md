# 19c — Code Review of Full HTTP Read Support

**Author:** Codex.\
**Status:** Review of branch snapshot
`6e8dec9d1b14c0093604fd03c014cac00f34f447`.\
**Answers:** [19](19-Ernie-full-read-support.md) and
[19b](19b-TLM-review-of-19-and-19a.md).

The branch supports buffered text reads through `Resource | reader` for an exact
grant literal. Full HTTP read support in 19 is still open. 19b identifies the
main gaps. The outbound base spelling, the eager fold, and the status of several
proposed policies need clarification before implementation. This review covers
the read deliverable. POST remains in
[record 20](20-Ernie-basic-write-support.md).

## What the branch implements

| Area                      | Code and test evidence                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| ------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Pipe form                 | URL evaluation is inert. On enumeration, `FrameResource.elements()` calls the scheme handler. `RestHandler.read` performs a GET and returns text characters for 2xx, `resource-absent` for 404, and `resource-status <code>` for other statuses when transport succeeds. The simulator and loopback both exercise `api \| “”`. [Resource dispatch](../../lib/frames/frame-resource.ts#L169), [handler](../../lib/frames/rest-handler.ts#L281), [simulator test](../../lib/frames/rest-handler.test.ts#L147), [loopback test](../../cli/rest-loopback.test.ts#L130).                                                                               |
| Literal and wire URL      | `namesGrant` requires exact equality with the slash-terminated grant base. The pipe supplies an empty request, and `requestUrl` removes the final slash for an absent path. Loopback checks that the literal bound to the `/api/` grant sends `GET /api`. Direct subpaths, queries, fragments and an unslashed grant literal fail binding today. The path/query examples that work use request-record application. [Grant lookup](../../lib/frames/rest-handler.ts#L317), [URL policy](../../lib/frames/rest-policy.ts#L197), [loopback assertions](../../cli/rest-loopback.test.ts#L139).                                                        |
| Credentials and redirects | The live worker supports no credential, Bearer, or a fixed `x-api-key` header. It sends one fetch with manual redirects. A received 3xx in a pipe read reaches the general status refusal after successful transport. Basic, a cookie jar, OAuth lifecycle handling and signing are absent from this worker. [Worker](../../cli/rest-worker.ts#L347), [configuration](../../cli/rest-config.ts#L161), [API-key loopback test](../../cli/rest-loopback.test.ts#L776).                                                                                                                                                                              |
| Body and evidence         | The worker counts bytes and enforces its timeout while reading, accumulates all chunks, then hands back the buffer. The caller decodes UTF-8 with replacement before the handler creates characters. Fixtures and transport results carry strings. Evidence records the grant, outbound URL, status, received byte count and any transport refusal. The handler maps HTTP status to an HC refusal after that record has been written. [Worker decoding](../../cli/rest-worker.ts#L213), [body receive](../../cli/rest-worker.ts#L375), [completion evidence](../../cli/rest-worker.ts#L585), [simulator](../../lib/frames/rest-simulator.ts#L28). |

## Proposed implementation decisions

### Authorize the target supplied by the literal

Give the pipe GET a dedicated internal input carrying the full target. Keep the
request-record builder for application. That builder takes a relative path and
query pairs, applies its own slash rules, and serializes via `URLSearchParams`.
Routing a literal through it could change path spelling, query encoding,
duplicate parameters or order. Test the exact request target at the server,
including the difference between `/api` and `/api/`. Adopting literal-preserving
reads changes the current slash-terminated literal's wire behavior. Update the
loopback fixture and [MVP corpus](../../hc/rest.hc) deliberately where they
depend on the old behavior.

At the authority boundary, inspect the raw reference before URL parsing can
erase traversal or separator spellings. Remove the fragment for the wire,
validate the target and select the longest matching installed base as 19b
proposes. The selected grant and its ancestors still govern method, scope,
revocation and budgets. Once selected, a refusal from that grant stays a
refusal. The live worker must independently verify the target through its own
authority state. `withinBase` checks a canonical outgoing URL. It cannot recover
the spelling discarded during normalization.
[URL checks](../../lib/frames/rest-policy.ts#L212),
[authority checks](../../lib/frames/rest-authority.ts#L90).

19 requires that normalization preserve authority and allows refusals for
unsupported transport. 19b additionally proposes rejecting host-case and
explicit default-port variants. Those variants can denote the same origin after
canonicalization. Specify their disposition explicitly, along with where literal
validation assigns each refusal. Preserve the HTTPS and loopback-HTTP policy
unless separately revised.

### Keep credentials and redirect decisions in the harness

19 requires support for the named authentication schemes as appropriate, with
credential acquisition and refresh outside HC. 19b proposes particular worker
placements, a per-grant jar and interactive OAuth flows. Treat those as
implementation proposals. Define the trusted credential providers and which
authorities may use them. A deterministic OAuth test should exercise renewal
against a controlled issuer. Each signing test should verify the actual target
and headers sent. If API keys can appear in configurable headers or query
parameters, reserve those credential locations and redact their values before
persisting evidence. Existing evidence includes the URL.

If adopting 19b's redirect behavior, resolve each Location against the current
request, validate it against the original grant and its ancestors before the
next send, and recompute credentials for that hop. Recheck revocation and
budgets, bound the hop count, and define an overall deadline. Include 303 in the
GET redirect decision alongside 301, 302, 307 and 308. Specify outcomes for
missing Location, invalid Location and exhausted hop limits. Capture permitted
hops and refusals in evidence using the same redaction rules. Test that an
out-of-grant destination receives zero requests.

### Carry bytes and completion through the fold

A transport iterator alone cannot deliver streaming. `HandlerRead` returns an
array, `FrameResource.elements()` spreads it, and `Frame.reduce()` starts from
that materialized collection. Preserve the HC spelling while adding an internal
incremental path through worker, handler and fold with explicit completion and
failure. Existing resource refusals arrive as one fold element. Define how a
failure after earlier chunks propagates so a reducer cannot report the prefix as
a successful full read. Earlier receiver effects may already have happened.
Define cancellation and evidence behavior for early termination and worker
failure. [Handler contract](../../lib/frames/resource-handlers.ts#L32),
[resource enumeration](../../lib/frames/frame-resource.ts#L169),
[fold](../../lib/frames/frame.ts#L1390).

Preserve the existing character behavior for UTF-8 readers. Use incremental
decoding across network chunk boundaries. Specify binary frame type, stable
element boundaries and the treatment of invalid UTF-8 in a declared text
response. Whole-body UTF-8 validation cannot precede first output in a true
stream. Content-type and charset policy therefore need a deterministic choice
before releasing elements. Keep binary bytes intact across the worker and
simulator interfaces. Specify evidence for an incomplete transfer, including
what byte range any digest covers.

## Acceptance evidence still needed

1. Run the same HC pipe corpus against fixtures and the real worker on loopback.
   Check the wire URL, query fidelity, fragment removal, overlapping grants,
   ancestor limits and zero sends on refusal. Exercise an unslashed resource and
   a slash-terminated one.
2. Run the same expression through unauthenticated, Bearer, API key, Basic,
   cookies, OAuth with refresh, and request signing. Inspect server observations
   and evidence for the expected credential boundaries. Track skipped opt-in
   provider tests separately from passes.
3. Exercise redirect success, same-origin path escape, cross-origin escape and
   loops, including request accounting and an unchanged request-record redirect
   contract.
4. Exercise empty 2xx, 404, other final statuses, split UTF-8, and
   byte-identical binary. Use a server that waits for a first-element
   observation before finishing the response to distinguish streaming from
   buffering. Exercise a late size refusal, timeout and disconnect, including
   the fold result and evidence.
5. Update the executable read documentation with a successful path-and-query
   pipe example. Keep provider-side GET effects in the documented contract.

Review basis is source and test inspection. Tests were not executed for this
record.
