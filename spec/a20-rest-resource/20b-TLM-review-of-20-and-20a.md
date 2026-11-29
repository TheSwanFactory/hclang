# 20b — TLM Review of 20 and 20a

**Author:** TLM.\\
**Status:** Review.\\
**Answers:** [20-Ernie-basic-write-support.md](20-Ernie-basic-write-support.md) and
[20a-ChatGPT-iterator-termination-and-post-encoding.md](20a-ChatGPT-iterator-termination-and-post-encoding.md).

This record accepts 20's Scope and Acceptance, and 20a's refinements, as
written. It comments only on how to deliver that basic POST support. Other write
methods, response-exchange semantics, and changes to the legacy exchange
interface stay outside this deliverable, as 20 already states. These comments
are implementation guidance, not a narrowing of 20 or 20a, and not themselves
acceptance requirements.

## Acceptance

20 and 20a are accepted in full. The deliverable is ordinary writing as an
authorized HTTP POST through the existing iterator forms, with no new HC
grammar, no request record, and no caller-selected method or header:

```hc
Writer | resource
Writer || resource
```

`|` already folds left into right (`ReduceElements` in `iterators.ts`). Record
19 uses a resource as the source; 20 uses it as the receiver. That is one
operator, not a conflict. 20a is right that termination belongs to the iterator
protocol, that a successful fold emits exactly one end note (including an empty
stream), that the resource accumulates and then issues exactly one POST, and
that an aborted stream must not dispatch a partial body. `||` sends keyed
member tuples as a harness-encoded form. Encoding, content type, credentials,
redirect policy, budgets and evidence stay in the harness. The URL,
authentication and authority rules are those of 19.

Where the code on this branch falls short, that is implementation work required
to deliver 20 and 20a, not a reason to cut them. `Frame.reduceInto` threads
elements and returns the accumulator; it does not send an end note, and an empty
stream returns the receiver without a call. `FrameResource.apply` writes on each
application, and `RestHandler.write` always answers `resource-request-shape`.
Folding a string into a REST resource would therefore tend to write once per
element, which 20a explicitly forbids.

## Iterator termination

Introduce a distinguished, non-serializable end note: a protocol token, not a
string or form field, and not constructible from an HC literal. Ordinary
receivers ignore it and keep their current result, including empty folds, so
`“” | “”` remains `“”`. Completion-aware receivers finalize on that note
alone.

`|` and `||` are complete folds of their source: they exhaust the writer's
content, then send the end note once. `reduceInto` needs a completeness
distinction so a continuing or internal partial fold does not finalize. The
compositional property already documented on `Frame.reduce` (a whole fold
equals folding a prefix and continuing) holds only for receivers that ignore
the end note, or for incomplete continues; a write fold that ends, POSTs. Two
separate `|` expressions are two writes.

`&` and `&&` must not send an end note to each `collectingCopy`, and a resource
must not POST on an ordinary `call` of one element. Mapping therefore does not
finalize a write; the specified write forms remain `|` and `||`.

On a mid-stream refusal or an interrupted source, send no end note and dispatch
no POST; return the refusal. The end note is not body data: it must not be
concatenated into a text accumulator or encoded as a form field.

On end, the resource dispatches and the fold answers the ordinary write result
or refusal, not the resource itself.

## Accumulating, then one POST

A write fold should start an accumulating receiver bound to the same grant (a
pending buffer, not a widened capability). Each element appends; only the end
note dispatches. Standalone application (`resource content`) remains a one-shot
POST of that content through the same authorized POST path, so the existing
write contract and the pipe form do not diverge.

The shared POST path reuses 19's URL matching (`requestUrl` / `withinBase`),
authentication, and authority. A literal with a path and query POSTs to that
URL when it is in grant scope. A grant that does not include POST refuses with
`resource-method-forbidden`. Check `requestBytes` against the complete
accumulated body before dispatch; if the running size would exceed the budget,
refuse without sending. Intent is recorded before dispatch, completion after,
with no automatic retry, as in 08 and 20.

Tighten 20's uncertain-effect rule in the implementation, without dropping it:
a completed HTTP response is not uncertain. 2xx returns the ordinary write
result (character or byte count of the body sent). 404 is `resource-absent`;
other non-2xx is `resource-status <code>`. Only a lost reply, timeout, or
evidence failure after dispatch is `resource-effect-uncertain <requestId>`. Do
not treat "bytes left the machine" as success, or a 4xx/5xx POST will look like
a good write. The write result does not include the response body; that is the
response-exchange semantics 20 defers.

Redirects stay below the interface and inherit 19's hop rules: `withinBase` on
each hop, no credentials forwarded cross-origin, a small hop ceiling, no hop
that leaves the grant. Do not automatically retry a POST. A method-changing
301, 302 or 303 must not cause a second POST; the original dispatch stands and
the outcome follows the success, status, or uncertain rules above. 307 or 308
may be followed with the same method and body only while they remain in grant
scope.

## Encoding

`|` accumulates with existing character-content conventions. The harness names
the content type (a grant-configured default is the natural place). If a stream
yields `FrameBytes` or `FrameBlob`, the harness sends those bytes as the body;
still no new HC syntax.

`||` preserves member names and values and encodes an authorized form, with
encoding and content type configured by the harness. Indexed members must not
be silently discarded. Until a grant encoding says otherwise, named properties
become form fields in iteration order, and decimal index keys are refused
explicitly. Empty folds POST an empty body when the grant permits POST.

Leave `resource` applied to a request record as the existing exchange. Do not
require it for these write claims.

## Acceptance tests

Map 20's and 20a's Acceptance bullets to the same HC expressions on the
simulator and on loopback or opt-in live transports (a skipped credential is
not a pass):

1. `“hello” | 'https://…/base/item'` and
   `[.a “1”, .b “2”] || 'https://…/base/item'` each perform one authorized POST,
   with the text body or the encoded form;
   the expressions are unchanged across simulated and live transports and
   across harness auth changes.
2. A multi-element writer causes one POST, not one per element. An empty writer
   causes one POST of an empty body when POST is granted, and the end note is
   not in the body or form.
3. A grant without POST refuses (`resource-method-forbidden`); unbound,
   escaped, or over-budget accumulation refuses with no dispatch.
4. A mid-stream refusal or aborted source sends no POST. A loopback POST that
   commits and then drops the reply is `resource-effect-uncertain`, one effect,
   no retry; a 500 response is `resource-status 500`, not a successful count.
5. Ordinary folds stay compatible: `“ab” | “”` is still `“ab”`, and an empty
   text fold is still `“”`. `&` / `&&` into a resource do not dispatch.
6. The program mentions no HTTP method, credential, header, or request record.
   Request-record application is not a substitute for these write claims.
