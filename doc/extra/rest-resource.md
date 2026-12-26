# REST Grants

HC reads a REST resource by piping the URL it names into a reader:

```hc
'https://api.example.com/issues/123?fields=title' | “”
```

The read is a `GET` of that URL, with its path and query sent as written and any
fragment stripped. It goes through the installed grant with the longest base
containing the URL, so that grant's budgets apply. Host case and an explicit
default port name the same origin. A dot segment, an encoded `.`, `/` or `\`, or
userinfo in the literal is refused before anything is sent. A 404 answers
`$!.resource-absent`, and any other non-2xx answers `$!.resource-status <code>`.
A text body (`text/*` or a JSON type, or any type declaring a charset the
Encoding Standard can decode) is translated from its charset, UTF-8 by default,
and read as characters; bytes its charset cannot decode, or non-ASCII bytes
under `us-ascii`, answer `$!.resource-text-invalid`. A body sent with a
`content-encoding` such as gzip is read, and counted against `responseBytes`,
after it is decompressed. The declared charset wins whatever the type, so
`image/png; charset=shift_jis` is text, and the Encoding Standard decodes
`iso-8859-1`, `latin1` and `us-ascii` as windows-1252 (bytes 0x80–0x9f become
`€`, `‚`, …). Any other body, including one with no `content-type` (RFC 9110
§8.3), is read as one `\nn\` bytestring holding the bytes as received. A read
follows `301`, `302`, `303`, `307` and `308` redirects, keeping its `GET`, up to
five hops. Each hop must stay inside the grant and its ancestors, spends a
request, and shares the first request's timeout; a hop outside answers
`$!.resource-escaped-root` and is not sent. A redirect with no usable
`location`, or a sixth, answers `$!.resource-status <code>`.
[Record 19d](../../spec/a20-rest-resource/19d-Kiro-read-decisions.md) has the
design.

HC writes to a REST resource by folding into it:

```hc
“a note” | 'https://api.example.com/notes'
[.title “Hi”, .body “…”] || 'https://api.example.com/notes'
```

A completed `|` or `||` is one `POST` of the whole source to the URL the literal
names, through the grant selected as for a read; the grant must allow `POST`.
`|` sends text with the grant's `textType` (default
`text/plain; charset=utf-8`). `||` sends named properties, in order, as a form
with the grant's `formType` (default `application/x-www-form-urlencoded`), the
only encoding `formType` may name; an indexed member, an error or an aggregate
value is refused rather than dropped. A `|` source holding `\nn\` bytestrings or
`0x…`/`0b…` blobs is binary: text elements are encoded as UTF-8 and joined with
the bytes in source order, a blob's bits become bytes, padded with zero bits at
the end to a whole byte (`0xabc` sends `ab c0`), and the result counts bytes. An
empty source sends an empty body. Nothing is sent per element, and maps (`&`,
`&&`) and plain application never write. The result is decided by the status
alone: a 2xx answers the number of characters sent, a 404 `$!.resource-absent`,
any other status `$!.resource-status <code>`, and a lost reply
`$!.resource-effect-uncertain <requestId>`. No redirect is followed and nothing
is retried.
[Record 20d](../../spec/a20-rest-resource/20d-Kiro-write-decisions.md) has the
design.

HC applies a request record to a REST grant by its exact base URI:

```hc
.api 'https://api.example.com/issues/'
api [.path “123”, .method “PATCH”, .headers [.content-type “application/json”, .if-match “etag”], .body “{}”]
```

The response contains `.status`, allowlisted `.headers`, and a UTF-8 `.body`.
HTTP error statuses are data, and application never follows a redirect. An
omitted method means GET; string bodies are allowed only for POST, PUT and
PATCH. The harness bounds methods, body bytes, response bytes, request count,
timeout and lifetime.

## Designation and authentication

The URI names a resource, not an authentication credential. The installed grants
determine what it can do; the worker holds and applies the configured
credential. The same HC source may be evaluated under different harness
configurations without embedding a token or choosing an authentication scheme. A
program can indirectly select among installed identities by choosing a URL that
resolves to a different grant; it cannot override the credential attached to
that grant. Overlapping grants do not constitute a global denial policy if a
broader grant is independently installed.

See the
[authorization audit](../../spec/a24-transparent-authorization/01-hclang-auth-audit.md)
for the distinction between this implemented boundary and general isolation.

## Definitions and installation

The JSON config separates definitions from installed authority:

```json
{
  "grants": [
    {
      "id": "api",
      "base": "https://api.example.com/",
      "methods": ["GET", "POST"],
      "requestBytes": 4096,
      "requests": 20,
      "responseBytes": 100000,
      "timeoutMs": 10000,
      "lifetimeMs": 600000,
      "transport": "live",
      "evidence": "evidence/api.jsonl",
      "credential": {
        "env": "HC_API_TOKEN",
        "scheme": "bearer",
        "create": "https://api.example.com/token",
        "permissions": "Read issues only; choose a short expiry."
      }
    },
    {
      "id": "issues-read",
      "attenuates": "api",
      "path": "issues/",
      "methods": ["GET"],
      "requests": 5
    }
  ],
  "install": ["issues-read"]
}
```

Only `issues-read` is nameable by HC, at `https://api.example.com/issues/`. The
root is private. A same-base child may narrow methods or budgets without
changing URI. Installing two grants with the same base is refused. Legacy JSON
lists still install every entry. Unknown keys, IDs and cycles fail startup.

Paths extend the parent's normalized path; methods and added header permissions
intersect, and budgets take minima. Children share ancestor counters, deadlines
and revocation; making another child cannot replenish a budget. A request is
counted against `requests` when it is sent, a redirect hop likewise: one refused
before that, for its shape, a spent deadline or a credential that could not be
renewed, spends none, and one that fails on the network spends one. Relative
evidence and fixture paths resolve against the config directory, and an evidence
path inside the root binding is refused before any directory is made for it. The
path is resolved one step at a time, as a host finds a file, so a link is
followed even when it leads to a place where nothing is yet. A fixture filename
in `transport` selects simulation instead of a live worker.

Root methods default to GET and requestBytes defaults to zero. Child fields
inherit when omitted. `requestHeaders` and `responseHeaders` add root header
names; children may retain only additions their ancestors allow. Authorization,
cookie, host and proxy headers can never be supplied by HC.

## Credential setup and permissions

`deno task hc --rest <file> --grants` explains installed authority, ancestry,
budgets and required credentials. It creates no evidence files or workers and
requires no network permission. Credential inspection reports set, unset or not
permitted to inspect; it never prints values.

Only root ancestors of installed live grants need workers, env/net permissions
and credentials. Missing required credentials stop startup. Worker permissions
are scoped before credential access is revoked in the evaluator isolate. This
requires Deno's `--unstable-worker-options` and `--no-prompt`; a bare
`--allow-env` cannot be used for credentialed evaluation. The shipped
`hc:rest-auth` task has the exact env and network flags for
`cli/rest/github-auth.json`.

Use an exported `HC_GITHUB_TOKEN`, or a `.env` file containing
`HC_GITHUB_TOKEN=...`, then run:

```bash
deno task --env-file=.env hc:rest-auth hc/rest-auth.hc --testdoc
```

Deno task itself loads the environment file before running the scoped command.
For a custom config, supply `deno run` with an explicit env list containing the
visible invocation variables, CLI color-detection variables and required
credential names, scoped net hosts, read/write access for config/evidence,
`--unstable-worker-options`, `--deny-run` and `--deny-ffi`, and `--no-prompt`,
all before `cli/hc.ts --rest <file> <program>`.

A credential declaration supplies instructions, not a proof of remote token
permissions. Reusing `gh auth token` reuses that token's existing scope. Grants
must name trusted APIs that do not reflect authorization into responses; worker
isolation cannot hide a token echoed by an authorized server. Response header
filtering is targeted: it redacts each credential in the forms the worker sends
it, which are the value as written and percent-encoded, a `basic` one in base64,
and each cookie as its `name=value` pair. A cookie's pair is left as it is in
`location`, `content-location` and `link`, where it reads as a query's pair does
and a program must be able to follow the address. It is not a proof that every
other transformed secret or derived credential is removed; a cookie's value
echoed without its name is one that is not. Ordinary response bodies are not
credential-scrubbed. Do not supply secrets as ordinary URL data, since evidence
records URLs apart from reserved credential query names.

A grant constrains local HTTP requests, not the provider's interpretation of
those requests. Query parameters are unrestricted. GET/HEAD can trigger remote
effects, including delivery to a caller-selected callback URL. Local net
permissions do not constrain requests made by the provider. Do not give
untrusted HC a credentialed endpoint that accepts destinations or other unsafe
inputs unless a trusted adapter validates or fixes those inputs. This runtime
has no query-name allowlist or provider-side egress control.

## Write outcomes

GET and HEAD retain one evidence record. Other methods append intent before
sending and completion before releasing a response. Evidence includes the
method, URL, counts and outcome, never request headers or bodies. Definite
pre-dispatch refusals remain ordinary refusals. After dispatch, a failed
response, timeout, size overflow or completion append yields:

```text
$!.resource-effect-uncertain <requestId>
```

Losing the worker reply after posting also makes the outcome uncertain. The
request ID joins evidence phases. An uncertain result does not mean the write
failed: the server may already have committed. The runtime never retries;
application-authored retries can duplicate effects. A timed-out transport is
retired. Evidence append success is an application-level audit guarantee, not a
promise of disk durability across machine failure.

The
[accepted design](../../spec/a20-rest-resource/08-Codex-accepted-design-and-implementation.md)
and [numbered discussion](../../spec/a20-rest-resource/README.md) record
rationale.

The host-only env list is declared in
[cli/env-permissions.ts](../../cli/env-permissions.ts). Color detection probes
CI variables during module initialization, so those specific names are permitted
alongside visible invocation variables. They remain absent from HC's curated
environment dictionary.

REST launches use `--no-prompt` so a post-revocation read cannot regain env
access through an interactive permission prompt. Missing-token instructions use
the worker's boolean availability report, without inspecting the variable again.
Preflight queries permission first and never prompts for additional env access.

The live runner inspects credential presence, not its value. Omit
`HC_GITHUB_TOKEN` to skip the authenticated corpus. An explicitly set empty
value is invalid setup and fails that corpus when the worker checks it. An
authenticated 403 is conservatively a failure even if rate limiting caused it;
without discriminating evidence the runner does not treat it as a safe skip.

## Existing API keys and Fathom

Credentials support eight encodings, each held only by the worker:

- `bearer` sends `Authorization: Bearer ...`.
- `basic` sends `Authorization: Basic ...` from a `user:password` value.
- `x-api-key` sends `X-Api-Key: ...`.
- `header` sends the value under the header given as `name`, which must not be
  on the grant's request allowlist, `host`, `cookie` or `proxy-*`.
- `query` adds the value as the query parameter given as `name`. That name is
  reserved: a request that sends it, in any case or spelling, answers
  `$!.resource-query-forbidden`, and a redirect that echoes it back has it
  removed before evidence records the hop.
- `cookie` seeds the root's cookie jar from a `name=value; ...` value. The
  worker keeps `set-cookie` responses in that jar for the run and sends them on
  later requests, scoped by RFC 6265's Domain, Path, Max-Age, Expires and Secure
  rules. The jar stays worker-held, and each cookie it holds, or held when the
  request was sent, is redacted from the headers a program reads, apart from an
  address in `location`, `content-location` or `link`; a provider may still
  return cookie values in other response data.
- `oauth` takes a refresh token and sends `Authorization: Bearer ...` with
  access tokens the worker gets from `tokenUrl` (RFC 6749 §6) for `clientId`,
  and renews 30 seconds before they expire. With `"keychain": true` the refresh
  token lives in the OS keychain (macOS `security`, Linux `secret-tool`; service
  `hclang-rest`, account the credential's env name): the worker reads it there
  ahead of the env and writes back a token the provider rotates, so rotation
  survives restarts. That needs `--allow-run=/usr/bin/security` (or
  `secret-tool`); otherwise a rotated token is kept for the run only. The
  keychain stores only tokens of printable ASCII without whitespace, quotes or
  backslashes; a rotated token outside that set is kept for the run, with a
  stderr note to run `--oauth-login` again. A refused refresh answers
  `$!.resource-credential-refused`, and the request is neither sent nor counted.
- `sigv4` takes `ACCESS_KEY_ID:SECRET_ACCESS_KEY[:SESSION_TOKEN]` and signs each
  request with AWS Signature Version 4 for the credential's `region` and
  `service`, over the method, path, query, headers and body hash actually sent,
  redirect hops included.

Evidence records the URL before worker-side credential injection, with reserved
credential query names stripped. It does not record request headers or bodies,
but ordinary URL data can still contain a secret supplied by a program or
reflected by a provider. The evidence format is not a general secret scrubber.
Response header filtering targets reserved query names in `location`,
`content-location` and `link` targets and known credential values in released
headers. It does not guarantee removal of every transformed or derived secret; a
response body can still reflect a credential. An `oauth` root is logged in once,
before any run, with the device grant (RFC 8628):
`deno run --allow-read --allow-net=<auth host> cli/hc.ts --rest
<file> --oauth-login <root id>`
prints where to enter a code, waits for approval, and prints the `ENV=token`
line for a gitignored `.env`. With `"keychain": true` it stores the token in the
keychain instead. Its credential also declares `deviceUrl`, and optionally
`scope`.

A credential environment name can be an existing environment identifier such as
`FATHOM_API_KEY`; an `HC_` prefix is not required. Names inspected by the CLI or
visible to HC are refused, case-insensitively, so standard invocation and
color-detection variables cannot become credentials. The explicit worker env
permission, main-isolate revocation and `--no-prompt` still enforce isolation.

Fathom's documented read endpoint is
`https://api.fathom.ai/external/v1/recordings/{recording_id}/summary`,
authenticated with `X-Api-Key`. Its API recording ID may differ from a
`fathom.video/calls/` web-call ID. For an existing Fathom API key in your
private environment file, the user-authorized live proof is:

```bash
deno task --env-file="$HOME/.env" test:rest-fathom <numeric-api-recording-id>
```

Deno loads the environment file as data; neither the launcher nor the evaluator
reads the key value. The launcher builds a private temporary config that
installs only the selected recording's GET grant. It checks summary HTTP 200,
private-parent inaccessibility, credential-header replacement refusal and POST
refusal. It reports status/check counts only, not meeting content or credential
values, then removes the temporary config, HC source and evidence. Keep real
meeting IDs and content out of checked-in examples and reports.

This Fathom launcher runs trusted HC source with a fixed summary path and no
query. Fathom's
[summary](https://developers.fathom.ai/api-reference/recordings/get-summary) and
[transcript](https://developers.fathom.ai/api-reference/recordings/get-transcript)
endpoints accept `destination_url` and can deliver data to that URL. Do not copy
this grant as a read-only or egress-safe sandbox for arbitrary HC programs; its
GET/path limits do not prevent that provider-side delivery. The fixed-source
proof remains valid; it does not test provider-side effect confinement.

The deferred query-name allowlist is tracked in
[#581](https://github.com/TheSwanFactory/hclang/issues/581). It does not block
this fixed-source proof or establish general provider-side effect confinement.
