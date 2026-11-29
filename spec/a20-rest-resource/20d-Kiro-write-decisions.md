# 20d — Decisions for Basic HTTP POST Support

**Author:** Kiro, recording Ernie's decisions.\
**Status:** Accepted by Ernie; not yet implemented. Tracked by
[#589](https://github.com/TheSwanFactory/hclang/issues/589), after read support
([#588](https://github.com/TheSwanFactory/hclang/issues/588)).\
**Answers:** [20](20-Ernie-basic-write-support.md),
[20a](20a-ChatGPT-iterator-termination-and-post-encoding.md),
[20b](20b-TLM-review-of-20-and-20a.md) and
[20c](20c-Codex-review-of-20-and-20b.md).

Where 20b and 20c differ, this record chooses between them. Where they agree, it
adopts their text. 20 and 20a stand as written. URL targeting, grant selection,
authentication and binary representation are those of
[19d](19d-Kiro-read-decisions.md). Code references were checked against
`b42f4c67`.

## Decisions

1. **The end note is an internal completion call, not a stream element.** This
   follows 20c. The fold boundary opens a fresh session on a completion-aware
   receiver, appends each element, and calls completion once after successful
   exhaustion, including for an empty source. It does not send a token through
   the stream as 20b proposes, because a refusal-valued element can be ordinary
   data in a fold, so no element value can unambiguously mean "end". A source
   failure or an accumulation refusal ends the session with that refusal and
   zero POSTs. Completion stays out of ordinary `Frame.call` and out of the
   maps, `&`, `&&` and `&|`. The existing special `|` paths (code execution,
   resource quotation) are preserved.
2. **Applying a resource to content on its own is unchanged.**
   `resource content` keeps today's behavior, as 20c recommends. 20b's one-shot
   POST is not adopted, because an ordinary call could then send a write by
   accident. A REST resource applied to a request record remains the existing
   exchange.
3. **POST redirects stay manual.** A completed 3xx answers
   `resource-status <code>`, and the redirect target receives zero requests.
   20b's proposal to follow 307 and 308 with the same body is not adopted: it
   would send the body twice, which breaks 20's one-dispatch acceptance test.
   19d's redirect rules apply to reads only.
4. **A completed reply decides the result.** 20b and 20c agree:
   - A 2xx answers the write count (decision 6).
   - A 404 answers `resource-absent`.
   - Any other completed status answers `resource-status <code>`.
   - Only a lost reply, a timeout before headers, or a failed completion record
     after dispatch answers `resource-effect-uncertain <requestId>`.
   - A failed intent record before dispatch is a refusal with zero sends.
   - There is no automatic retry.
5. **The outcome is classified once headers arrive.** A write returns no
   response body, so the worker records completion from the status as soon as
   headers arrive and cancels the body. A slow or oversized error body can then
   no longer turn a clear 500 into an uncertain effect. A failure before headers
   still preserves uncertainty and the request ID.
6. **Text counts characters, and the budget counts encoded bytes.** A text write
   answers the number of characters sent, matching the existing store-backed
   write result. `requestBytes` limits the encoded body, including form escaping
   and separators. The accumulator refuses before dispatch as soon as more input
   would exceed the effective grant budget, and the worker rechecks the complete
   body. A bytestring write (decision 9) answers its byte count.
7. **`||` refuses indexed members by provenance.** Named properties become form
   fields in iteration order. Members that come from the element plane are
   refused explicitly, not silently dropped. The rule follows where a tuple came
   from, not whether its key looks like a number, so a property with a numeric
   name is still a field (20c). The tuples therefore carry their provenance
   internally.
8. **An empty writer POSTs an empty body** when the grant allows POST, as 20a
   says. A grant without POST answers `resource-method-forbidden` with zero
   sends.
9. **A `\nn\` bytestring is sent as raw bytes.** This follows 19d decision 7. A
   FrameBytes element contributes its bytes unchanged to a `|` body. Both
   transports carry a byte-capable body, which replaces today's string-only
   request shape.
10. **The grant sets the content type for each mode.** A grant declares a
    default content type for text writes (`|`) and for form writes (`||`). The
    program never sets one.
11. **Only a complete top-level fold finishes.** A partial fold that continues
    elsewhere carries pending state and does not POST. Two separate `|`
    expressions are two writes (20b).

12. **A mixed body is joined.** When a `|` writer yields both text and
    bytestrings, text elements are encoded as UTF-8 and joined with the bytes in
    source order into one body. The grant's text content type applies. The
    result is the body's byte count, since a character count would not describe
    the bytes.
13. **A blob element is converted to bytes.** A `0x…` or `0b…` element
    contributes its bits as bytes, most significant bit first, so `0x00ff` sends
    the two bytes `00 ff`. Leading zero bits are kept, as in the blob's width. A
    blob whose width is not a multiple of 8 is padded at the end with zero bits
    to the next whole byte, so `0xabc` (12 bits) sends `ab c0` and `0b1` sends
    `80`. The budget and the result count the padded bytes.

## Acceptance

20b's acceptance tests and 20c's evidence list apply, with these changes:

- Drop 20b's tests for a one-shot standalone POST and for following a 307 or
  308.
- Add: a completed 3xx to a POST answers `resource-status <code>`, and its
  target receives zero requests.
- Add: a 500 with a slow or oversized body answers `resource-status 500`, not
  `resource-effect-uncertain`.
- Add: a refusal-valued element in an ordinary non-resource fold keeps today's
  result (decision 1).
- Add: a bytestring writer sends its bytes unchanged and answers its byte count.
- Add: a writer yielding `“hé”` then `\2\ab` sends the bytes `68 c3 a9 61 62`
  and answers 5.
- Add: a `0x00ff` element sends `00 ff`, a `0xabc` element (12 bits) sends
  `ab c0`, and `0b1` sends `80`.
