# 19b — TLM Review of 19 and 19a

**Author:** TLM.\\ **Status:** Review.\\ **Answers:**
[19-Ernie-full-read-support.md](19-Ernie-full-read-support.md) and
[19a-Ernie-basic-write-support.md](19a-Ernie-basic-write-support.md).

These comments are a tech-lead review of the requested direction in 19 and 19a,
measured against the code on this branch (`RestHandler.read` / `write` /
`exchange`, `namesGrant` / `withinBase`, `frame-resource.ts`, and record 18).
They are not acceptance requirements until a later record says so.

## What is solid

19 is the right first cut. Completing GET through the existing
`Resource | reader` form, with no new HC syntax and no request record, matches
the resource contract in `frame-resource.ts`: `|` and `&` already read by
enumeration, and evaluation of a URL stays inert until a verb runs. Keeping
credentials, redirect policy, budgets and evidence below the HC interface, and
stating that URL normalization must not widen harness authority, is the correct
security posture.

19 also scopes itself well: it answers 18 without approving 18's full roadmap,
leaves exchange-interface migration as a separate decision, and defers POST to
19a. The reminder that a GET can still have provider-side effects agrees with
18's "What no item can promise" and with 17. 19a is right to reuse 19's URL,
authentication and authority rules, to route ordinary writing to POST instead of
requiring the REST request record, and to keep "no automatic retry" plus
uncertain-after-dispatch — already the 08 write contract (`isRestEffect`,
intent/completion, `resource-effect-uncertain`). Shared `RestAuthority` for
simulator and live transports is what makes "the same HC expression works with
simulated and live resources" a test obligation, not a slogan.

## The design hole in 19: URL identity

This is the actual work, and 19 does not specify it.

Today a program reaches a grant only by writing the canonical base exactly,
trailing slash included (`namesGrant` in `rest-policy.ts`). `RestHandler.read`
then issues a GET of that base with an empty path and query. A literal with a
sub-path, a missing slash, another origin, or userinfo is `resource-unbound`,
and the tests treat that as an adversarial guarantee (`rest-handler.test.ts`,
"cannot reach another origin or a sub-path by writing a literal"). The comment
on `namesGrant` is deliberate: exact spelling makes the program a grep-able
manifest.

19's Scope and Acceptance require the opposite interface: a reader consumes "an
authorized URL with a path and query directly," and "valid URL syntax is not
itself a refusal." That means `'https://host/base/item?x=1' | reader` must GET
that URL when the grant base is `https://host/base/`. Scheme resources are
already leaves (`frame-resource.ts` `locate`), so the whole URL has to be in the
literal; it cannot be composed in HC.

Recommended rule: keep grant _bases_ canonical and slash-terminated as they are.
Match a written literal to the unique installed grant for which the URL, after
the same canonicalization `requestUrl` / `withinBase` already perform, is in
scope. Reuse those refusals (`resource-escaped-root`,
`resource-encoded-separator`, `resource-parent-escape`, `resource-unbound`). Do
not invent a looser equality (host case, default port, `/a/../b`, encoded `/` or
`\`) that `withinBase` would reject. If two installed grants could match, refuse
or require longest-prefix uniqueness; today's "installed bases must be distinct"
is not enough once matching is by path prefix.

This relaxes the exact-literal audit property. Say so, and keep the matched
grant and the sent URL in evidence so a grep of the program is no longer the
only manifest.

Other rules 19 should state, not leave implicit:

- Fragments are stripped and never sent (already implied; make it a test).
- Userinfo in the literal is refused; it is a credential.
- Query-in-literal inherits the open #581 gap (18 item 2, Fathom
  `destination_url`). 19 does not close it. Credentialed grants with
  caller-selected query names still need a trusted adapter or a later query
  allowlist.
- Redirects for this deliverable stay as they are: `redirect: "manual"`, and a
  pipe-form 3xx is `resource-status` (today's `read` mapping). 19's "must not
  widen granted authority or leak credentials" is then already true. Following
  hops is 18 item 3, opt-in per grant, with per-hop `withinBase` and no
  credential on a cross-origin hop — not in 19.

## Auth, enumeration, and refusals

19 lists Basic, cookies, OAuth and request signing in Scope, then says 18 is not
approved and harness configuration is a separate decision. Today
`cli/rest-config.ts` accepts only `bearer` and `x-api-key`. Treat the list as
schemes the harness may grow later, not as 19 acceptance. The deliverable
obligation is: authentication stays outside HC, and changing it does not change
the read expression. OAuth and signing stay out (18 items 6 and 8).

The pipe form should stay a character enumeration of a fully received 2xx UTF-8
body, as `RestHandler.read` does now. 19 is not streaming (18 item 7) and not
binary (18 item 4). Status and headers remain hidden; 404 is `resource-absent`,
other non-2xx is `resource-status <code>`, and error bodies are not released.
Document that closed mapping, plus the existing budget, transport, evidence and
revocation refusals. Empty 2xx is a successful empty fold, not absence.

## 19a: the write verb is wrong, and success is under-specified

`frame-resource.ts` is unambiguous: application writes, `|` and `&` read. Corpus
and tests write with `resource content` (for example `'./file' "…"` in
`rest-handler.test.ts`). 19 itself insists on "the existing pipe form" for
reads. 19a's goal snippet `Writer | resource` overloads the read verb and will
not reach `handler.write`. Today that method always answers
`resource-request-shape` ("Store-style writing is not a REST verb"). The 19a
change is to make `write` an authorized POST of the writer's UTF-8 content to
the URL 19's matcher accepted.

Change the 19a goal (and Acceptance's "pipe form") to the ordinary application
form, for example `'https://host/base/item' “body”`. Leave `resource` applied to
a request record as the existing exchange, so current tests keep working.

Tighten the outcome rules, which 19a currently blurs:

- Pre-dispatch failures (no POST grant, escaped URL, budget, shape) are definite
  refusals. A grant that does not include POST answers
  `resource-method-forbidden`.
- A completed HTTP response is not "uncertain." Map it like 19: 2xx returns the
  ordinary write result (character count of the body sent); 404 is
  `resource-absent`; other non-2xx is `resource-status <code>`. Do not treat
  "bytes left the machine" as success, or a 4xx/5xx POST will look like a good
  write.
- Only lost replies, timeouts, or evidence failure after dispatch are
  `resource-effect-uncertain <requestId>`, with no retry, as in 08. 19a's
  sentence "A failed response after dispatch can leave the effect uncertain"
  should be narrowed to those cases.
- The write result does not include the response body or status. If a caller
  needs the created id, that is the "response-exchange semantics" 19a already
  defers. Do not smuggle a response record into `write`.

Content-Type and encoding belong in the harness, as 19a says, but a default must
be named (grant-configured `content-type` is the natural place; the program
still mentions no headers). Binary and multipart stay out (18 items 4 and 5).

## Recommended acceptance tests

Shared, for simulator and loopback, same HC expression and same refusal reasons:

1. `'https://…/base/item?x=1' | “”` GETs that URL under grant base
   `https://…/base/`; the expression is unchanged when the harness auth scheme
   changes.
2. Host-case, `:443`, `/../`, encoded `/` or `\`, userinfo, and a different
   origin do not send and do not widen the grant.
3. `#fragment` is not on the wire; `http:` off loopback is refused.
4. Pipe-form 301 to another origin is `resource-status 301`, no follow, no
   credential on the foreign URL.
5. `'https://…/base/item' “body”` POSTs the content when POST is granted, and is
   `resource-method-forbidden` when it is not.
6. Loopback POST that commits and then drops the reply is
   `resource-effect-uncertain`, one effect, no retry; a 500 response is
   `resource-status 500`, not uncertain, and not a successful count.

Live reads stay opt-in as in 08/15; a skipped credential is not a pass. Live
writes stay 18 item 9, outside this pair.

## Open questions for Ernie

1. Is retiring exact-literal grant identity accepted, given the audit tradeoff
   above?
2. Overlapping grants: longest prefix, or a config error?
3. Default POST `content-type` when the program cannot set headers?
4. Should query-in-literal be allowed on credentialed grants before a #581
   allowlist exists?
