# 19 — Full HTTP Read Support

**Author:** Ernie (direction recorded by ChatGPT).\
**Status:** Requested design direction; not yet implemented.\
**Answers:** [18-Kiro-full-http-support.md](18-Kiro-full-http-support.md).

## Goal

Complete HTTP read support through the existing HC resource contract:

```hc
Resource | reader
```

An HC program reads a resource. The harness implements the HTTP GET. No new HC
syntax, HTTP request record, or caller-selected method or header is required.

## Scope

- Support valid HTTP(S) resource URLs, including paths without a trailing slash
  and query strings, subject to the authority installed by the harness. URL
  identity and normalization must not widen that authority.
- Support standard authentication mechanisms through the trusted harness,
  including unauthenticated access, bearer tokens, API keys, Basic
  authentication, cookies, OAuth and request signing as appropriate. Credential
  acquisition and refresh are not HC operations.
- Return response content through the existing resource reader/enumeration
  protocol.
- Do not require HC to construct a separate path, query, headers or method
  record to read a URL.
- Keep transport details, credential handling, redirect policy, budgets and
  evidence below the HC interface. Redirects must not widen granted authority or
  leak credentials. URL fragments are not sent over HTTP.

## Acceptance

- The same HC read expression works with simulated and live resources.
- A reader can consume an authorized URL with a path and query directly; valid
  URL syntax is not itself a refusal, although absent authority or unsupported
  transport conditions can be.
- Authentication is configured outside HC; changing authentication does not
  require changing the read expression.
- Unauthorized reads, scope escapes and credential disclosure remain refused.
  GET does not imply that a remote provider has no side effects.
- Document and test the existing pipe form, rather than using request-record
  application as a substitute for reading.

This is the first deliverable. Basic POST writing is the separate follow-on in
[record 20](20-Ernie-basic-write-support.md). The broader roadmap in 18 is not approved by this record; detailed
harness configuration and migration of the existing exchange interface remain
separate decisions.
