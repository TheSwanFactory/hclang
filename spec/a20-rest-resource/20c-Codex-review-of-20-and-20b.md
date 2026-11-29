# 20c — Code Review of Basic HTTP POST Support

**Author:** Codex.  
**Status:** Review of branch snapshot `db152c662ac8cc39d7eed3154f243272387fa0d3`.  
**Answers:** [20](20-Ernie-basic-write-support.md),
[20a](20a-ChatGPT-iterator-termination-and-post-encoding.md), and
[20b](20b-TLM-review-of-20-and-20a.md).

The branch already has authorized request-record POST and effect evidence.
The ordinary write forms in 20 and 20a still need a completion-aware receiver.
20b's accumulation proposal fits those forms. Its standalone application and
redirect proposals need separate decisions because they change dispatch behavior
beyond the two folds.

## What the branch does today

- Ordinary `|` threads the receiver through each application. `||` constructs
  symbol/value tuples from visible properties and then indexed elements. An
  empty fold returns its receiver, and neither fold emits a completion signal.
  `|` also has code-execution and resource-quotation paths that bypass the
  ordinary fold. [Iterator dispatch](../../lib/ops/iterators.ts),
  [accumulator](../../lib/frames/frame.ts#L1375).
- 20b describes the general resource write path, but the branch takes a
  different path for REST. `FrameResource.apply` checks for `exchange` before
  converting content or calling `write`. The first text element in an ordinary
  fold into REST reaches request-record parsing and is refused as a bad shape.
  `RestHandler.write` separately refuses its direct handler input. Replacing
  that stub alone leaves both fold entry points unchanged.
  [Resource application](../../lib/frames/frame-resource.ts#L120),
  [request parsing](../../lib/frames/rest-handler.ts#L95),
  [REST write stub](../../lib/frames/rest-handler.ts#L302).
- The authority already checks method, ancestry, revocation, lifetime and
  UTF-8 request size. The worker records an intent before fetch and attempts a
  completion record afterward. It reports an uncertain effect on a failed
  receive or failed completion append after dispatch. Existing loopback tests
  cover request-record and worker behavior, including uncertain effects.
  [Authority](../../lib/frames/rest-authority.ts#L90),
  [worker](../../cli/rest-worker.ts#L559),
  [loopback tests](../../cli/rest-loopback.test.ts#L378).

## Decisions for implementation

### Complete the fold once

Use an internal completion protocol with separate accumulation, successful
exhaustion and failure. Open a fresh session for a completion-aware receiver
at the fold boundary. Finalize it once after successful exhaustion, including
an empty stream. A partial fold can carry pending state until its owner
completes it. A source failure or accumulation refusal ends that session with a
refusal and zero POSTs. Give source failure an explicit protocol representation.
A refusal-valued element can also be intentional data under existing HC
semantics, and ordinary folds must retain that behavior.

Review both iterator paths, including receiver name resolution, and preserve
the existing special `|` paths. Keep the completion signal out of ordinary
`Frame.call` and out of maps, including `&|`. The resource's legacy exchange
remains reachable through its existing request-record application. This review
recommends leaving standalone text application as it behaves today. If
one-shot content application is desired, define its dispatch boundary separately
so an ordinary iterator call cannot trigger it.

### Specify the encoding before counting

Choose the harness encoding per write mode before accumulation. Text should
have an explicit character conversion rule and a fixed count convention. The
existing store-backed result counts string length, while the authority budgets
UTF-8 bytes. Preserve the documented character-count convention for text and
specify byte counts if binary is accepted. Apply the request budget to the
actual encoded bytes, including form escaping and separators, and recheck the
complete body in the worker. A bounded accumulator should stop before dispatch
when more input would exceed the effective grant budget.

For `||`, define value conversion, ordering, repeated field names and the
policy for indexed members. The tuples carry address symbols, so rejecting all
decimal-looking keys would also reject a named numeric property if allowed by
the source. If the policy treats indexed members differently, retain their
provenance internally or document and test a rule covering both. Binary is an
extension proposed in 20b. It needs a byte-capable internal body across both
transports and a rule for mixed text and byte inputs. The existing request
shape carries a string.

### Define the result at the effect boundary

Reuse the grant selection and literal target rules from the read work, then
check POST and the effective budgets at finalization. Keep content type and
credentials under harness control. Preserve the intent/completion correlation
and return a count on a confirmed 2xx. If adopting 20b's status mapping, return
`resource-absent` for 404 and `resource-status <code>` for other completed
non-2xx replies. Those statuses describe the reply. They do not establish what
the provider committed.

Resolve whether response headers suffice to classify a write result. The worker
currently buffers the response and treats a body timeout, disconnect or byte
budget failure as uncertainty even if status headers arrived. The ordinary write
returns no response body, so a status-based path could complete from headers
once the worker records the outcome. A lost outcome or failed completion
evidence after dispatch must still preserve uncertainty and the request ID.
Before dispatch, a failed intent append is a refusal with zero sends.

20b's proposed 307/308 handling would transmit the body in a second POST even
within the same grant. That conflicts with the single-dispatch acceptance test
unless the contract explicitly permits replay. For basic write support, keep
manual redirects and classify a completed 3xx as a status refusal. If replay is
approved separately, specify its authorization, accounting and effect evidence.

## Acceptance evidence to add

1. Use identical HC expressions on the simulator and loopback for multi-element
   text, ordered forms, empty writers and named resource receivers. Assert the
   literal wire URL, encoded bytes, content type, result count and one send.
2. Exercise denied POST, refused target, oversize encoded body, source failure
   after partial accumulation and failed intent recording. Assert zero sends.
3. Verify a completed 500, a committed effect followed by a lost reply, and a
   completion-evidence failure. Check the outward result, linked evidence and
   absence of a retry. Test a redirect target with zero follow-up requests.
4. Check ordinary empty and nonempty folds, partial-fold composition, code and
   quotation paths, all map forms, and request-record application. Include
   mixed named and indexed members and boundary cases for the selected encoding.

Review basis is source and test inspection. Tests were not executed for this
record.
