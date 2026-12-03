#!/usr/bin/env hc
```
A REST resource: reading public resources (#277)
This testdoc is the executable acceptance corpus for the REST resource MVP, and
`spec/a20-rest-resource/` holds its design record. The same file runs against
two grant tables. `test:doc` installs fixtures from
`cli/rest/github-simulated.json`; `deno task test:rest-live` runs the public
corpus against `cli/rest/github-live.json`, without a credential. Direct live
launches require `--unstable-worker-options` and `--no-prompt`, also for public
grants. The shipped `hc:rest` task supplies those flags.
A REST resource is a handler table entry, reached by writing a URI as a
resource literal. The harness holds grants, each with a base. To apply a
request record, a literal must equal a grant's base exactly, trailing slash
included. A read names its whole target instead (a20 record 19d)
```
; .api 'https://api.github.com/repos/TheSwanFactory/hclang/';
```
Application is one `GET`, and it answers a response record. Every request key
is optional:
- `.path`, a string: a relative reference, normalized by the same rule as a
  root-relative resource path. A path that resolves to a trailing slash (a
  final `/` or `.` segment) keeps it. An absent or empty path requests the
  base with its trailing slash removed.
- `.query`, a record of strings, encoded with `URLSearchParams`.
- `.headers`, a record of strings, whose names are case-folded and must be on
  the grant's allowlist: `accept`, `accept-language`, `if-none-match` and
  `if-modified-since` by default.
The response holds `.status`, a Count, `.headers`, a record of the allowlisted
response headers only (`content-type`, `content-length`, `etag`,
`last-modified`, `link`, `location`, `retry-after`), and `.body`, the response
decoded as UTF-8. Parsing the body is the receiver's job
```
; (api [.path “issues/277”]).status
# 200
; (api [.path “issues/277”, .headers [.accept “application/vnd.github+json”]]).headers.content-type
# “application/json; charset=utf-8”
```
Any status is ordinary data rather than a refusal, so a missing issue is a
response like any other, and so is a redirect, which application never
follows
```
; (api [.path “issues/999999999”]).status
# 404
```
A read through the enumerable protocol is a `GET` of the URL the literal
names. Its path and query are sent as written, and a fragment is stripped
rather than sent. A text body (`text/*`, a JSON type, or any decodable declared
charset) is translated to UTF-8 characters and must decode; any other
body is one `\nn\` bytestring. A redirect is followed inside the grant,
up to five hops. There, and only there, a 404 is
`$!.resource-absent`, and any other status outside 2xx is
`$!.resource-status` with its code
```
; 'https://api.github.com/repos/TheSwanFactory/hclang-absent-277/' | “”
# $!.resource-absent 'https://api.github.com/repos/TheSwanFactory/hclang-absent-277/'
; 'https://api.github.com/repos/TheSwanFactory/hclang-absent-277/issues?state=open' | “”
# $!.resource-absent 'https://api.github.com/repos/TheSwanFactory/hclang-absent-277/issues?state=open'
```
A read goes through the installed grant with the longest base that contains
it, so its budgets apply. Issue 277 is under both the repository grant and
the issues grant, and the issues grant allows sixteen response bytes
```
; 'https://api.github.com/repos/TheSwanFactory/hclang/issues/277' | “”
# $!.resource-budget response-size 'https://api.github.com/repos/TheSwanFactory/hclang/issues/277'
```
A literal that no grant contains answers `$!.resource-unbound`. For a
request record, so does a sub-path of a grant: the relative path travels in
the request, never in the literal. Writing the same literal twice yields the
same grant twice, not new authority
```
; 'https://example.com/' [.path “x”]
# $!.resource-unbound 'https://example.com/'
; 'https://api.github.com/repos/TheSwanFactory/hclang/issues/277/' [.path “”]
# $!.resource-unbound 'https://api.github.com/repos/TheSwanFactory/hclang/issues/277/'
; 'https://api.github.com/repos/TheSwanFactory/' | “”
# $!.resource-unbound 'https://api.github.com/repos/TheSwanFactory/'
```
For a request record the base is spelled exactly, so a spelling that only
normalizes to it names no grant. A read canonicalizes the origin instead, so
host case and an explicit default port read the same resource. A read's
spelling is checked before it is parsed: a dot segment, an encoded separator
or userinfo is refused rather than resolved, so no spelling widens a grant
```
; 'https://API.github.com/repos/TheSwanFactory/hclang/' [.path “”]
# $!.resource-unbound 'https://API.github.com/repos/TheSwanFactory/hclang/'
; 'https://API.github.com:443/repos/TheSwanFactory/hclang-absent-277/' | “”
# $!.resource-absent 'https://API.github.com:443/repos/TheSwanFactory/hclang-absent-277/'
; 'https://api.github.com/repos/TheSwanFactory/hclang/x/../' | “”
# $!.resource-parent-escape 'https://api.github.com/repos/TheSwanFactory/hclang/x/../'
; 'https://api.github.com/repos/TheSwanFactory/hclang/a%2Fb' | “”
# $!.resource-encoded-separator 'https://api.github.com/repos/TheSwanFactory/hclang/a%2Fb'
; 'https://user@api.github.com/repos/TheSwanFactory/hclang/' | “”
# $!.resource-escaped-root 'https://user@api.github.com/repos/TheSwanFactory/hclang/'
```
The path cannot leave the base. Every refusal of the root-relative path rule
applies unchanged, and a path that names a scheme, an authority, a query or a
fragment is refused, so an absolute `location` from a redirect cannot be
followed by passing it back
```
; api [.path “../hclang-other”]
# $!.resource-parent-escape 'https://api.github.com/repos/TheSwanFactory/hclang/'
; api [.path “%2e%2e/hclang-other”]
# $!.resource-encoded-separator 'https://api.github.com/repos/TheSwanFactory/hclang/'
; api [.path “issues%2F277”]
# $!.resource-encoded-separator 'https://api.github.com/repos/TheSwanFactory/hclang/'
; api [.path “//example.com/x”]
# $!.resource-authority-unbound 'https://api.github.com/repos/TheSwanFactory/hclang/'
; api [.path “https://example.com/x”]
# $!.resource-scheme-unbound 'https://api.github.com/repos/TheSwanFactory/hclang/'
; api [.path “issues?state=open”]
# $!.resource-part-unsupported 'https://api.github.com/repos/TheSwanFactory/hclang/'
```
These grants allow public `GET`s only. An explicit method outside the grant
answers `$!.resource-method-forbidden`, and so does a write fold, which is
one `POST` of the whole source. A body with GET is a shape refusal, and so is
applying anything but a request record. Unlike a store-backed resource,
applying a string is not a write
```
; “a note” | 'https://api.github.com/repos/TheSwanFactory/hclang/notes'
# $!.resource-method-forbidden 'https://api.github.com/repos/TheSwanFactory/hclang/notes'

; api [.method “DELETE”]
# $!.resource-method-forbidden 'https://api.github.com/repos/TheSwanFactory/hclang/'
; api [.body “{}”]
# $!.resource-request-shape 'https://api.github.com/repos/TheSwanFactory/hclang/'
; api “a string is not a request”
# $!.resource-request-shape 'https://api.github.com/repos/TheSwanFactory/hclang/'
; api [.path 277]
# $!.resource-request-shape 'https://api.github.com/repos/TheSwanFactory/hclang/'
```
A program cannot supply a credential or redirect a request: a header outside
the allowlist answers `$!.resource-header-forbidden`, and `authorization`,
`cookie`, `host` and `proxy-*` are headers no grant may allow
```
; api [.headers [.authorization “token stolen”]]
# $!.resource-header-forbidden 'https://api.github.com/repos/TheSwanFactory/hclang/'
; api [.headers [.cookie “session=1”]]
# $!.resource-header-forbidden 'https://api.github.com/repos/TheSwanFactory/hclang/'
; api [.headers [.host “example.com”]]
# $!.resource-header-forbidden 'https://api.github.com/repos/TheSwanFactory/hclang/'
```
A header value must be one `fetch` can send, so a character above U+00FF is
refused before any request is spent, and so is a name written twice, so the
answer never depends on key order
```
; api [.headers [.accept “€”]]
# $!.resource-header-forbidden 'https://api.github.com/repos/TheSwanFactory/hclang/'
; api [.headers [.Accept “a”, .accept “b”]]
# $!.resource-header-forbidden 'https://api.github.com/repos/TheSwanFactory/hclang/'
```
Budgets belong to the grant, and the harness sets them. This grant allows no
requests at all, and the issues grant allows sixteen response bytes, which no
issue fits in
```
; 'https://api.github.com/repos/TheSwanFactory/hclang/pulls/' [.path “1”]
# $!.resource-budget requests 'https://api.github.com/repos/TheSwanFactory/hclang/pulls/'
; 'https://api.github.com/repos/TheSwanFactory/hclang/issues/' [.path “277”]
# $!.resource-budget response-size 'https://api.github.com/repos/TheSwanFactory/hclang/issues/'
```
Every application above, sent or refused, wrote exactly one evidence record
to its grant's `evidence` file, outside the program's root, where no HC value
can reach it
```
