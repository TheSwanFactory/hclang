# 19d — Decisions for Full HTTP Read Support

**Author:** Kiro, recording Ernie's decisions.\
**Status:** Accepted by Ernie; not yet implemented. Tracked by
[#588](https://github.com/TheSwanFactory/hclang/issues/588).\
**Answers:** [19](19-Ernie-full-read-support.md),
[19b](19b-TLM-review-of-19-and-19a.md) and
[19c](19c-Codex-review-of-19-and-19b.md).

Where 19b and 19c differ, this record chooses between them. Where they agree, it
adopts their text. 19's Scope and Acceptance stand, except that streaming is
deferred (decision 5). Code references were checked against `b42f4c67`.

## Decisions

1. **The pipe read sends the target the literal names.** It gets its own
   internal input carrying the literal's full URL, as 19c proposes, rather than
   going through the request-record builder. The authority inspects the raw
   reference before URL parsing, so traversal and separator spellings cannot be
   lost in normalization, and the worker checks the target again with its own
   authority state. `/x` and `/x/` stay distinct, and query names, values, order
   and repetition are sent as written. This changes what today's
   slash-terminated literal sends: the `/api/` grant literal sends `GET /api/`,
   not `GET /api`. Update `hc/rest.hc` and the loopback fixture for that on
   purpose.
2. **Host case and an explicit default port are accepted.** After
   canonicalization they name the same origin, so they do not widen authority,
   and 19 says valid URL syntax is not itself a refusal. This replaces 19b's
   proposal to refuse them. Traversal (`/../`), encoded `/` or `\`, and a
   different origin are still refused with the existing reasons. The HTTPS and
   loopback-HTTP rule is unchanged.
3. **The longest matching installed base selects the grant.** Its ancestors
   still govern method, scope, revocation and budgets, and once a grant is
   selected its refusal stands. A literal with userinfo is refused, since
   userinfo is a credential. The fragment is stripped and never sent. Evidence
   records the selected grant and the URL sent.
4. **Redirects are followed below the HC interface.** This follows 19b with
   19c's additions:
   - Resolve each `Location` against the current request. Before the next send,
     check it against the original grant and its ancestors.
   - Recompute credentials for each hop. A hop to another origin carries none.
   - Recheck revocation and budgets on each hop, and charge the hop to the
     request and time budgets.
   - GET stays GET across 301, 302, 303, 307 and 308.
   - The worker enforces a fixed hop ceiling of 5.
   - A hop outside the grant is refused with `resource-escaped-root`, and its
     destination receives zero requests.
   - A missing or invalid `Location`, and an exhausted hop ceiling, answer
     `resource-status <code>` with the last status received.
   - Evidence records each permitted hop and each refusal under the same
     redaction rules as the first request.
5. **Streaming is deferred.** It is out of scope for this deliverable and is
   tracked by [#587](https://github.com/TheSwanFactory/hclang/issues/587). The
   worker keeps buffering the whole body within `responseBytes`, and the handler
   answers the complete body as today. The parts of 19b's "Enumeration:
   streaming and binary" section and 19c's "Carry bytes and completion through
   the fold" that concern incremental delivery, mid-stream refusal and
   early-ending evidence move to #587. A body over `responseBytes` is still the
   refusal `resource-budget response-size`, never a prefix.
6. **Invalid UTF-8 in a declared text body is refused.** Today the worker
   decodes with replacement (`TextDecoder` with `fatal: false` in
   `cli/rest-worker.ts`). A body that the response declares as text but that is
   not valid UTF-8 answers a new refusal, `resource-text-invalid`, which joins
   19b's closed list. Because the body is buffered (decision 5), validation
   finishes before the first element is released.
7. **`content-type` chooses text or binary, and binary is a `\nn\` bytestring.**
   `text/*`, JSON types, and any type with an explicit `charset=utf-8` are text,
   and enumerate as characters, as today. Every other body, including one with
   no `content-type`, is binary and enumerates as a single FrameBytes element,
   written `\nn\` followed by the bytes, the same type as a source literal such
   as `\5\Hello`. The bytes are unchanged from wire to HC on both the worker and
   simulator transports. Simulator fixtures gain a way to carry a byte body. A
   response with no `content-type`, which today reads as text, now reads as a
   bytestring. This is HTTP's standard default:
   [RFC 9110 §8.3](https://www.rfc-editor.org/rfc/rfc9110.html#section-8.3) lets
   a recipient either assume `application/octet-stream` or examine the data, and
   warns that examining it ("MIME sniffing") risks wrong conclusions and
   security problems. The worker does not sniff. **Amended (Ernie, review of
   #591):** a declared charset other than UTF-8 is translated to UTF-8
   characters with the Encoding Standard decoder for that label, rather than
   treated as binary; `us-ascii` is enforced as ASCII. A charset no decoder
   knows leaves the body binary. Bytes are the representation after `fetch`
   decodes any `content-encoding`. The declared charset wins whatever the media
   type, and the Encoding Standard decodes `iso-8859-1`, `latin1` and `us-ascii`
   as windows-1252, so 0x80–0x9f are `€`, `‚`, … rather than C1 controls; every
   US-ASCII label is checked for bytes above 0x7f first.
8. **OAuth refresh runs in the worker, and acquisition runs at setup.** The
   worker stores, refreshes and rotates tokens, which never appear in HC, in
   evidence values or in the main isolate. The first login happens through a
   separate setup command in the trusted harness, like `--grants`, not partway
   through a run. Refresh is tested against a local token issuer the test
   controls.
9. **Request signing starts with AWS SigV4.** It signs the method, path, query,
   headers and body hash of each hop actually sent. The test checks the
   signature against the target and headers that the server observed.
10. **Credential query names are reserved and redacted.** A grant can declare
    the query names that carry its API key. The worker adds them; HC cannot set
    them. Their values are redacted from evidence, which already records the
    URL. HC still cannot set `authorization`, `x-api-key`, `cookie`, `host` or
    `proxy-*` headers.

The other 19b and 19c guidance stands: Basic is encoded in the worker; each
grant has its own worker-held cookie jar for its lifetime; `Set-Cookie` is not
released and cookies never go to another origin; 404 is `resource-absent`, other
final non-2xx is `resource-status <code>`, and error bodies are not released; an
empty 2xx is an empty fold.

## Acceptance

19b's acceptance tests and 19c's evidence list apply, with these changes:

- Drop the streamed-body cases, the first-element-observation server, and the
  split-chunk UTF-8 and early-ending evidence cases; they move to #587.
- Add: a body with `content-type: application/octet-stream`, and one with no
  `content-type`, each read byte-identical as one bytestring on both transports.
- Add: a declared `text/plain; charset=utf-8` body with invalid bytes answers
  `resource-text-invalid`.
- Add: host-case and `:443` variants of an authorized literal read the same
  resource (decision 2).
- Add: a reserved credential query name in the literal is refused, and its value
  never appears in evidence.

## Delivery

Build in stages, each its own PR against #588, in this order: URL targeting and
grant selection (decisions 1 to 3); text and bytestring bodies (6 and 7);
redirects (4); then each authentication scheme (8 to 10, plus Basic and
cookies). Basic POST ([20](20-Ernie-basic-write-support.md),
[#589](https://github.com/TheSwanFactory/hclang/issues/589)) starts after read
support is complete, since it reuses this targeting, authentication and
authority.
