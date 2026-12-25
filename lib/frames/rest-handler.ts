/**
 * The REST resource: grants, and the `https` handler table entry that holds
 * them.
 *
 * A program reaches a grant only by writing a resource literal. Applying the
 * literal of a grant's exact base,
 * `'https://api.github.com/repos/TheSwanFactory/hclang/'`, to a request record
 * sends that request; the record is read here, checked by the pure policy in
 * `rest-policy.ts`, and only then handed to the grant's transport. Reading a
 * literal sends a `GET` of the URL it names, through the installed grant with
 * the longest base containing it.
 * The answer is an ordinary record of strings and a Count, so no authority
 * ever comes back out.
 *
 * Every application produces exactly one evidence record, whether the request
 * was sent or refused, and a refusal goes through the transport's own evidence
 * channel. A grant whose evidence cannot be appended answers
 * `$!.resource-evidence`, so the system fails closed.
 *
 * Installation is harness-only, as for every handler: a grant is a TypeScript
 * value, and HC has no spelling that creates, widens, revokes or enumerates
 * one. `spec/a20-rest-resource/` records the design.
 *
 * @module
 */
import type { StoreContent } from "./resource-store.ts";
import { answeredBeyond } from "./closure-signature.ts";
import "./frame-lazy.ts";
import { Frame } from "./frame.ts";
import { FrameArray } from "./frame-array.ts";
import { FrameBits } from "./frame-bits.ts";
import { FrameCount } from "./frame-count.ts";
import { FrameString } from "./frame-string.ts";
import { characterCount } from "./frame-text.ts";
import {
  characterElements,
  type FoldBody,
  type HandlerExchange,
  type HandlerRead,
  type HandlerWrite,
  type SchemeHandler,
} from "./resource-handlers.ts";
import {
  attenuateRestPolicy,
  RestAuthority,
  type RestNarrowing,
} from "./rest-authority.ts";
import type { ReferenceParts } from "./resource-reference.ts";
import {
  MAX_REDIRECTS,
  namesGrant,
  readTarget,
  redirectTarget,
  responseHeaders,
  REST_METHOD,
  type RestEvidenceStub,
  type RestGrantPolicy,
  restGrantPolicy,
  type RestGrantSpec,
  type RestInput,
  type RestRefusal,
  type RestRequest,
  type RestTransport,
  type RestTransportResult,
  textCharset,
  withinBase,
  withoutReservedQuery,
} from "./rest-policy.ts";
/** The keys a request record may hold. */
const REQUEST_KEYS = new Set(["path", "query", "headers", "method", "body"]);
export type { RestRequest } from "./rest-policy.ts";
/** One response, before it becomes a record. */
export interface RestResponse {
  readonly status: number;
  readonly headers: Readonly<Record<string, string>>;
  readonly body: string;
  /** The body as received. */
  readonly bytes: Uint8Array;
}
/** A grant's answer to one request. */
export type RestOutcome =
  | { readonly ok: true; readonly response: RestResponse }
  | RestRefusal;
const shape: RestRefusal = { ok: false, reason: "resource-request-shape" };
/** The string a value holds, or undefined when it is not a string. */
const stringValue = (frame: Frame): string | undefined => {
  const value = frame.referent();
  return value instanceof FrameString ? value.characterContent() : undefined;
};
/**
 * A record: an aggregate read by name, as a call's argument with no position
 * open is, so it holds no element beyond what its declarations answered:
 * `[.path “x”]` is one and `[.path “x”, 1]` is not (spec a25/27e T2).
 */
const recordOf = (frame: Frame): FrameArray | undefined => {
  const value = frame.referent();
  return value instanceof FrameArray && answeredBeyond(value).length === 0
    ? value
    : undefined;
};
/** A record whose every property is a string, as name-value pairs. */
const stringPairs = (
  frame: Frame,
): (readonly [string, string])[] | undefined => {
  const record = recordOf(frame);
  if (record === undefined) return undefined;
  const pairs: (readonly [string, string])[] = [];
  for (const key of record.visibleKeys()) {
    const value = stringValue(record.getOwn(key));
    if (value === undefined) return undefined;
    pairs.push([key, value]);
  }
  return pairs;
};
/**
 * Reads a request record, or refuses its shape.
 *
 * Every key is optional: path, query, headers, method and body. Unknown keys,
 * values of the wrong type, and aggregates holding elements are shape refusals.
 * Method and body permissions are decided by the grant after parsing.
 *
 * @param frame The argument the resource was applied to.
 */
export function readRequest(
  frame: Frame,
): { readonly ok: true; readonly request: RestRequest } | RestRefusal {
  const record = recordOf(frame);
  if (record === undefined) return shape;
  const keys = record.visibleKeys();
  if (keys.some((key) => !REQUEST_KEYS.has(key))) return shape;
  let path: string | undefined;
  if (keys.includes("path")) {
    path = stringValue(record.getOwn("path"));
    if (path === undefined) return shape;
  }
  const query = keys.includes("query")
    ? stringPairs(record.getOwn("query"))
    : [];
  const headers = keys.includes("headers")
    ? stringPairs(record.getOwn("headers"))
    : [];
  if (query === undefined || headers === undefined) return shape;
  const method = keys.includes("method")
    ? stringValue(record.getOwn("method"))
    : undefined;
  const body = keys.includes("body")
    ? stringValue(record.getOwn("body"))
    : undefined;
  if (
    (keys.includes("method") && method === undefined) ||
    (keys.includes("body") && body === undefined)
  ) return shape;
  return { ok: true, request: { path, query, headers, method, body } };
}
/**
 * A response as an ordinary HC record.
 *
 * `.status` is a Count, `.headers` a record of strings and `.body` a string,
 * so nothing a program receives carries authority.
 *
 * @param response The response a grant released.
 */
export function responseRecord(response: RestResponse): Frame {
  const headers: Record<string, Frame> = {};
  for (const [name, value] of Object.entries(response.headers)) {
    headers[name] = new FrameString(value);
  }
  return new FrameArray([], {
    status: FrameCount.for(response.status.toString()),
    headers: new FrameArray([], headers),
    body: new FrameString(response.body),
  });
}
/**
 * One grant: a base URI, its budgets, and the transport that sends for it.
 *
 * The request and lifetime budgets are counted here; the response-size and
 * timeout budgets are enforced by the transport while it receives. There are no
 * retries, so the retry budget is zero by construction, and a transport failure
 * still spends a request.
 */
export class RestGrant {
  public readonly authority: RestAuthority;
  public readonly id: string;
  public constructor(
    spec: RestGrantSpec,
    private readonly transport: RestTransport,
    now: () => number = Date.now,
    id: string = spec.base,
    parent?: RestGrant,
  ) {
    this.id = id;
    this.authority = new RestAuthority(
      restGrantPolicy(spec),
      now,
      id,
      parent?.authority,
    );
  }
  public get policy(): RestGrantPolicy {
    return this.authority.policy;
  }
  public get base(): string {
    return this.policy.base;
  }
  public requestsSent(): number {
    return this.transport.requestsSent?.(this.id) ?? this.authority.sent;
  }
  public revoke(): void {
    this.authority.revoked = true;
    this.transport.revoke?.(this.id);
  }
  /** Constructs a child sharing this grant's counters, clock and transport. */
  public attenuate(narrow: RestNarrowing, id?: string): RestGrant {
    const policy = attenuateRestPolicy(this.policy, narrow);
    const child = new RestGrant(
      policy,
      this.transport,
      this.authority.now,
      id ?? policy.base,
      this,
    );
    return child;
  }
  public describe(): string {
    return `${this.base} via ${this.transport.describe()}`;
  }
  public exchange(input: RestInput): RestOutcome {
    const sent = this.transport.authorize
      ? this.transport.authorize(this.id, input)
      : this.localExchange(input);
    if (!sent.ok) return sent;
    return {
      ok: true,
      response: {
        ...sent,
        headers: responseHeaders(this.policy, Object.entries(sent.headers)),
      },
    };
  }
  /**
   * One authorized request, then, for a read, each redirect it is sent. The
   * request and each hop are counted against the whole chain as they are
   * sent, a hop after it is checked against the chain, and a refused one is
   * recorded and answered. After `MAX_REDIRECTS` hops the last redirect
   * status is the answer.
   */
  private localExchange(input: RestInput): RestTransportResult {
    const prepared = this.authority.prepare(input);
    if (!prepared.ok) return this.refuse(prepared.stub, prepared.reason);
    let request = prepared.request;
    let stub = prepared.stub;
    const counted = this.authority.spend(request.url);
    if (!counted.ok) return this.refuse(stub, counted.reason);
    let result = this.transport.send(request, stub);
    // Every hop shares the first request's timeout, as in the live worker;
    // a transport reports how long each send took. Simulated latency counts
    // against that timeout only: revocation and lifetime read the grant's own
    // clock, in both transports, so a test moves the lifetime by that clock.
    let remaining = request.timeoutMs - (result.ok ? result.elapsedMs ?? 0 : 0);
    for (let hops = 0; request.follow && result.ok; hops++) {
      const next = redirectTarget(
        request.url,
        result.status,
        result.headers.location,
      );
      if (next === undefined) break;
      stub = { ...stub, at: new Date(this.authority.now()).toISOString() };
      if (hops === MAX_REDIRECTS) {
        return this.refuse(
          {
            ...stub,
            url: next.ok
              ? withoutReservedQuery(
                next.url,
                this.authority.policy.reservedQuery,
              )
              : null,
          },
          `resource-status ${result.status}`,
        );
      }
      if (!next.ok) return this.refuse({ ...stub, url: null }, next.reason);
      const url = withoutReservedQuery(
        next.url,
        this.authority.policy.reservedQuery,
      );
      stub = { ...stub, url };
      if (remaining <= 0) {
        return this.refuse(stub, "resource-transport timeout");
      }
      const hop = this.authority.spend(url);
      if (!hop.ok) return this.refuse(stub, hop.reason);
      request = { ...request, url, timeoutMs: remaining };
      result = this.transport.send(request, stub);
      remaining -= result.ok ? result.elapsedMs ?? 0 : 0;
    }
    return result;
  }
  /**
   * Records a refusal decided before any grant was selected, through this
   * grant's evidence channel: `resource-unbound` by default, or the reason a
   * read literal's spelling was refused.
   */
  public refuseUnbound(reason = "resource-unbound"): RestRefusal {
    return this.refuse({
      grant: null,
      at: new Date().toISOString(),
      method: REST_METHOD,
      url: null,
    }, reason);
  }
  private refuse(stub: RestEvidenceStub, reason: string): RestRefusal {
    return this.transport.record({
        ...stub,
        outcome: "refused",
        status: null,
        responseBytes: 0,
        refusal: reason,
      })
      ? { ok: false, reason }
      : { ok: false, reason: "resource-evidence" };
  }
}
/**
 * The Encoding Standard's labels for US-ASCII. It decodes them all as
 * windows-1252, so a body declaring one is checked for bytes above 0x7f first.
 */
const ASCII_LABELS: ReadonlySet<string> = new Set([
  "ansi_x3.4-1968",
  "ascii",
  "us-ascii",
]);
/**
 * A read's 2xx body as elements (a20 record 19d, decisions 6 and 7).
 *
 * A text body is decoded from its declared charset (UTF-8 by default) and read
 * as characters. Bytes its charset cannot decode, or any byte above 0x7f under
 * `us-ascii`, answer `resource-text-invalid` rather than a replacement
 * character. Any other body is one `\nn\` bytestring. An empty body is an
 * empty read either way.
 *
 * The bytes are the representation `fetch` hands over, so a body sent with a
 * `content-encoding` such as gzip is read, and counted against
 * `responseBytes`, after it is decompressed.
 */
function bodyElements(response: RestResponse): HandlerRead {
  const bytes = response.bytes;
  if (bytes.length === 0) return { ok: true, elements: [] };
  const charset = textCharset(response.headers["content-type"]);
  if (charset === undefined) {
    return { ok: true, elements: [FrameBits.fromBytes(bytes)] };
  }
  if (ASCII_LABELS.has(charset) && bytes.some((byte) => byte > 0x7f)) {
    return { ok: false, reason: "resource-text-invalid" };
  }
  let text: string;
  try {
    text = new TextDecoder(charset, { fatal: true }).decode(bytes);
  } catch {
    return { ok: false, reason: "resource-text-invalid" };
  }
  return { ok: true, elements: characterElements(text) };
}
/** The literal a decomposed reference was written as. */
const literalOf = (parts: ReferenceParts): string =>
  `${parts.scheme ?? ""}:` +
  (parts.authority === undefined ? "" : `//${parts.authority}`) +
  (parts.path ?? "") +
  (parts.query === undefined ? "" : `?${parts.query}`) +
  (parts.fragment === undefined ? "" : `#${parts.fragment}`);
/**
 * The handler table entry that holds a harness's REST grants.
 *
 * Application and writing need a literal equal to a grant's base; any other
 * literal under the scheme, another origin or a sub-path of a grant alike,
 * answers `resource-unbound`. A read needs a grant whose base contains the
 * URL. A refusal with no grant of its own goes through the first grant's
 * evidence channel, which is the table's.
 */
export class RestHandler implements SchemeHandler {
  private readonly grants: readonly RestGrant[];
  /** @param grants The grants this entry serves, at least one. */
  public constructor(grants: readonly RestGrant[]) {
    if (grants.length === 0) {
      throw new TypeError("A REST handler needs at least one grant");
    }
    const bases = new Set(grants.map((grant) => grant.base));
    if (bases.size !== grants.length) {
      throw new TypeError("REST grants must have distinct bases");
    }
    this.grants = Object.freeze([...grants]);
  }
  public describe(): string {
    return `rest ${this.grants.map((grant) => grant.describe()).join(", ")}`;
  }
  /** The grants, for a harness or a test, never for a program. */
  public grantList(): readonly RestGrant[] {
    return this.grants;
  }
  /**
   * A read is a `GET` of the URL the literal names, answered as characters
   * for a text body and as one `\nn\` bytestring otherwise.
   *
   * The literal's path and query are sent as written, and it selects the
   * installed grant with the longest base that contains it (a20 record 19d).
   * A 404 answers `resource-absent`, and any other status outside 2xx answers
   * `resource-status <code>`.
   */
  public read(reference: ReferenceParts): HandlerRead {
    const target = readTarget(literalOf(reference));
    if (!target.ok) return this.grants[0].refuseUnbound(target.reason);
    const grant = this.grantContaining(target.url);
    if (grant === undefined) return this.grants[0].refuseUnbound();
    const answered = grant.exchange({
      ok: true,
      request: { target: target.url, query: [], headers: [] },
    });
    if (!answered.ok) return answered;
    const status = answered.response.status;
    if (status === 404) return { ok: false, reason: "resource-absent" };
    if (status < 200 || status > 299) {
      return { ok: false, reason: `resource-status ${status}` };
    }
    return bodyElements(answered.response);
  }
  /** Application is one policy-checked request, answered as a response record. */
  public exchange(reference: ReferenceParts, request: Frame): HandlerExchange {
    const grant = this.grantFor(reference);
    if (!grant.ok) return grant;
    const answered = grant.grant.exchange(readRequest(request));
    return answered.ok
      ? { ok: true, response: responseRecord(answered.response) }
      : answered;
  }
  /**
   * A completed `|` or `||` fold is one `POST` of its whole content to the
   * URL the literal names (a20 record 20d). The grant is selected as for a
   * read, the grant sets the content type, and no redirect is followed. A 2xx
   * answers the characters sent (the bytes, for a binary body), a 404
   * `resource-absent`, any other status `resource-status <code>`.
   */
  public fold(reference: ReferenceParts, body: FoldBody): HandlerWrite {
    const target = readTarget(literalOf(reference));
    if (!target.ok) return this.grants[0].refuseUnbound(target.reason);
    const grant = this.grantContaining(target.url);
    if (grant === undefined) return this.grants[0].refuseUnbound();
    if (!body.ok) return grant.exchange(body) as RestRefusal;
    const text = body.mode === "text"
      ? body.text
      : body.mode === "form"
      ? new URLSearchParams(
        body.fields.map(([name, value]): [string, string] => [name, value]),
      ).toString()
      : undefined;
    const answered = grant.exchange({
      ok: true,
      request: {
        target: target.url,
        method: "POST",
        ...(body.mode === "bytes" ? { bodyBytes: body.bytes } : { body: text }),
        query: [],
        headers: [[
          "content-type",
          body.mode === "form" ? grant.policy.formType : grant.policy.textType,
        ]],
      },
    });
    if (!answered.ok) return answered;
    const status = answered.response.status;
    if (status === 404) return { ok: false, reason: "resource-absent" };
    if (status < 200 || status > 299) {
      return { ok: false, reason: `resource-status ${status}` };
    }
    // Text counts characters; a binary body counts bytes (20d decision 6).
    return {
      ok: true,
      count: body.mode === "bytes" ? body.bytes.length : characterCount(text!),
    };
  }
  /**
   * The effective byte budget of the grant a fold into the literal selects:
   * the smallest `requestBytes` in its ancestry. Undefined when no grant is
   * selected, or when the chain does not allow `POST`, so the fold reaches
   * the handler and is refused for that reason rather than for its size.
   */
  public foldLimit(reference: ReferenceParts): number | undefined {
    const target = readTarget(literalOf(reference));
    const grant = target.ok ? this.grantContaining(target.url) : undefined;
    if (grant === undefined || !grant.authority.allows("POST")) {
      return undefined;
    }
    return grant.authority.requestBytes();
  }
  /** Store-style writing is not a REST verb; request-record application sends. */
  public write(
    reference: ReferenceParts,
    _content: StoreContent,
  ): HandlerWrite {
    const grant = this.grantFor(reference);
    if (!grant.ok) return grant;
    return grant.grant.exchange(shape) as RestRefusal;
  }
  /** Unreachable from HC, where application is an exchange; it refuses alike. */
  public append(
    reference: ReferenceParts,
    content: StoreContent,
  ): HandlerWrite {
    return this.write(reference, content);
  }
  /**
   * The installed grant with the longest base containing a canonical URL.
   * Installed bases are distinct, so the longest is unique.
   */
  private grantContaining(url: string): RestGrant | undefined {
    let found: RestGrant | undefined;
    for (const grant of this.grants) {
      if (
        withinBase(grant.base, url) &&
        (found === undefined || grant.base.length > found.base.length)
      ) found = grant;
    }
    return found;
  }
  /**
   * The grant a literal names exactly, or the recorded `resource-unbound`.
   * Application and writing keep exact identity; only a read selects by
   * containment.
   */
  private grantFor(
    reference: ReferenceParts,
  ): { readonly ok: true; readonly grant: RestGrant } | RestRefusal {
    const literal = literalOf(reference);
    const grant = this.grants.find((each) => namesGrant(each.base, literal));
    if (grant !== undefined) return { ok: true, grant };
    return this.grants[0].refuseUnbound();
  }
}
