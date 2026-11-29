# What Full HTTP Support Would Take

**Author:** Kiro.\
**Status:** Proposal; not a decision. Ernie chose full read support
([19](19-Ernie-full-read-support.md), [19d](19d-Kiro-read-decisions.md)) and
basic POST ([20](20-Ernie-basic-write-support.md),
[20d](20d-Kiro-write-decisions.md)) as the first deliverables; the rest of this
list is not approved.\
**Answers:** [08](08-Codex-accepted-design-and-implementation.md) (what shipped)
and [17](17-Codex-provider-effects-and-launcher-diagnostics.md) (the
provider-effect boundary).

Measured by reading `lib/frames/rest-policy.ts`, `lib/frames/rest-authority.ts`,
`lib/frames/rest-handler.ts`, `cli/rest-worker.ts` and `cli/rest-config.ts` at
`3ec375d8` (v0.61.2). The difficulty ranks are estimates, not measurements.

## What works today

Since v0.60.0 (#570, PR #579) a grant allows GET, HEAD, POST, PUT, PATCH and
DELETE. POST, PUT and PATCH carry a UTF-8 string body within `requestBytes`.
Each grant extends the default request and response header allowlists. Writes
record intent before dispatch and completion before the response is released,
and a lost reply is reported as uncertain rather than retried. A live worker
holds a bearer token or API key that HC never sees. Attenuation intersects
methods and headers, extends the path and takes budget minima.

## The list, easiest first

### 1. Every standard method

**Today:** `restGrantPolicy` accepts only the six methods above
(`rest-policy.ts`), and `RestAuthority.prepare` refuses a body on anything but
POST, PUT and PATCH (`rest-authority.ts`).

**Needed:** add OPTIONS, and allow a body on DELETE, which some APIs require.
Decide for each method whether it is an effect, which decides whether it gets
intent and completion records (`isRestEffect`). OPTIONS would not be an effect.
CONNECT and TRACE stay refused: one opens a tunnel and the other reflects
request headers.

**Why first:** two lists and one predicate, with the existing tests as the
pattern.

### 2. Restricting query parameters (#581)

**Today:** any query passes. 08 says so, and 17 records that Fathom's
`destination_url` makes the provider deliver data elsewhere.

**Needed:** a grant field listing allowed query names, optionally with fixed
values. Attenuation intersects it like methods. Enforcement goes in the shared
policy code, so the simulator and the worker check the same way. Tests cover
repeated names, case and percent-encoding variants, and names written into
`.path`. The evidence record states which names were sent.

**Why second:** one new field through code that already handles headers the same
way. Most of the work is the hostile-input tests.

### 3. Following redirects

**Today:** `fetch` runs with `redirect: "manual"`, and the program sees the 3xx
status and its `location` header.

**Needed:** an opt-in grant field to follow redirects. Each hop is checked
against the grant again (origin, path, method), charged to the request and time
budgets, and recorded in evidence. A hop to another origin never carries the
credential. A 303, or a 301/302 after POST, becomes a GET, as fetch does.

**Why third:** the checks already exist per request. The new parts are a hop
loop in the worker and evidence for a request that became several.

### 4. Binary bodies

**Today:** a request body is a string, and the response body is decoded to a
string (`rest-handler.ts`), so binary responses are garbled. The worker already
moves raw bytes internally.

**Needed:** an HC blob as a request body, and a way to ask for the response body
as a blob instead of text. `requestBytes` and `responseBytes` already count
bytes. Evidence needs a rule for binary content, such as recording a length and
a hash instead of the bytes.

**Why fourth:** the transport is ready, but the request record, the response
record, the simulator fixtures and evidence all change.

### 5. Structured bodies

**Today:** a program builds JSON or form text itself, and parses responses
itself.

**Needed:** encode an HC record as JSON or form data, and parse a JSON response
into a record, chosen by `content-type`. Multipart uploads (a file plus fields)
build on item 4 and could be split out.

**Why fifth:** JSON and forms are a mapping between HC records and text.
Multipart needs boundaries, per-part headers and streaming sizes.

### 6. More ways to authenticate

**Today:** `cli/rest-config.ts` accepts the schemes `bearer` and `x-api-key`. HC
may never set `authorization`, `x-api-key`, `cookie`, `host` or `proxy-*`
headers.

**Needed:** worker-only support for HTTP Basic, a credential in a named header
of the harness's choosing, and cookies the worker keeps per grant. Request
signing, such as AWS SigV4, signs the method, path, query, headers and a hash of
the body.

**Why sixth:** each scheme is new code inside the trust boundary. Signing is the
hardest because it depends on the final bytes of the request.

### 7. Streaming responses

**Today:** the worker buffers the whole body within `responseBytes` before HC
sees any of it.

**Needed:** deliver the body to HC as it arrives, for server-sent events,
long-polling and large downloads, with budgets and deadlines that apply
mid-stream. HC already reads a resource as a character fold, so the question is
how a fold consumes chunks that are not yet there.

**Why seventh:** it changes the worker-to-main protocol from one reply to many,
and evidence must cover a response that ends early.

### 8. OAuth and token refresh

**Today:** a non-goal in 04. Tokens are static environment variables.

**Needed:** the worker runs a login flow (usually in a browser), stores the
tokens, and refreshes them before they expire, while HC still sees none of it.

**Why eighth:** the worker now writes credentials as well as reading them, and a
login flow needs a person or a browser.

### 9. Testing writes against real services

**Today:** 04 tests writes only against the simulator and a loopback server.
Live checks are read-only (GitHub, and Fathom's GET in 15).

**Needed:** test accounts, writes that are safe to rerun, and cleanup after each
run, for at least one provider.

**Why ninth:** the code exists. The hard part is operational: accounts, cost,
and not leaving test data behind.

### 10. Live REST in the browser

**Today:** `web/` has no REST code. The playground cannot reach the network
through grants.

**Needed:** a transport that runs in the browser, within CORS, and a credential
story. A web page cannot hide a secret from the code that runs in it, so
credentialed grants would need a server-side proxy that plays the worker's role.

**Why last:** the Deno worker model (scoped permissions, credentials revoked
from the main isolate) has no browser equivalent, so the security design starts
over.

## What no item can promise

A provider can act on a request, by posting results to a callback URL, sending
email, or writing on a GET. Nothing on HC's side can prevent that. Item 2
narrows what a program can send, not what the provider does with it. 17 states
this for Fathom; it holds for every item above. Untrusted HC that may reach an
endpoint with provider-side effects still needs an audited endpoint or a trusted
adapter.

## Questions for Ernie

1. Is this list the scope of "full HTTP support", or should items be added or
   removed?
2. Should #581 be retitled to cover the whole list, with each item delivered as
   its own PR, or should #581 stay as item 2 with a new tracking issue?
3. Should redirects (item 3) be opt-in per grant, as proposed, or on by default?
