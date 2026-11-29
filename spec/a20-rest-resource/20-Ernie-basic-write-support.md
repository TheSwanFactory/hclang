# 20 — Basic HTTP Write (POST) Support

**Author:** Ernie (direction recorded by ChatGPT).\
**Status:** Requested design direction; not yet implemented.\
**Depends on:** [19-Ernie-full-read-support.md](19-Ernie-full-read-support.md).

## Goal

Implement basic HTTP writing through the existing HC resource contract:

```hc
Writer | resource
```

An HC program writes to a resource. The harness implements the HTTP POST. No new
HC syntax, HTTP request record, or caller-selected method or header is required.

## Scope

- Send the writer's content as the HTTP POST request body using the existing
  resource write contract.
- Reuse the URL, authentication and authority mechanisms from record 19.
- Route ordinary resource writing to the authorized POST operation rather than
  requiring the REST-specific request-record exchange.
- Keep content encoding, content type and other transport details in the
  harness.
- Preserve grant limits, worker-held credentials and intent/completion evidence
  for effects. A failed response after dispatch can leave the effect uncertain;
  do not retry automatically.
- Return the existing write result or refusal according to the ordinary resource
  contract.

## Acceptance

- The pipe form performs an authorized POST with the writer's content.
- The same HC expression works with simulated and live transports.
- A resource that does not grant POST refuses the write.
- The program need not mention HTTP methods, credentials, headers or a
  request-record protocol.
- Tests cover body delivery, authorization, refusal and uncertain outcomes.

This is basic POST support only. Other write methods, response-exchange
semantics and changes to the legacy REST-specific exchange interface are outside
this deliverable pending separate decisions.

[Record 20a](20a-ChatGPT-iterator-termination-and-post-encoding.md) refines the
iterator and body-encoding contract for this deliverable.
