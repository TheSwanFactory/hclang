/** Worker-owned REST authority and synchronous host bridge. @module */
import { CookieJar } from "./rest-cookies.ts";
import { Keychain } from "./rest-keychain.ts";
import {
  ensureAccess,
  type OAuthClient,
  type OAuthState,
} from "./rest-oauth.ts";
import {
  parseSigV4Key,
  sigV4Headers,
  type SigV4Key,
  type SigV4Scope,
} from "./rest-sigv4.ts";
import { RestAuthority } from "../../lib/frames/rest-authority.ts";
import {
  isRestEffect,
  MAX_REDIRECTS,
  REDIRECT_STATUSES,
  redirectTarget,
  responseHeaders,
  type RestEvidence,
  type RestEvidenceStub,
  type RestGrantPolicy,
  type RestInput,
  type RestOutgoing,
  type RestTransport,
  type RestTransportResult,
  withoutReservedQuery,
} from "../../lib/frames/rest-policy.ts";
const WORKER_NAME = "hc-rest-transport";
const HEADER_BYTES = 12;
const META_CAPACITY = 64 * 1024;
const WAIT_MARGIN_MS = 10_000;
const RECORD_WAIT_MS = 10_000;
const PENDING = 0;
const ANSWERED = 1;
const encoder = new TextEncoder();
/** Trusted, worker-held definition; credentials belong only to the root. */
export interface RestWorkerDefinition {
  readonly id: string;
  readonly policy: RestGrantPolicy;
  readonly parent?: string;
  readonly installed: boolean;
}
/**
 * Credential encodings supported by the trusted harness (a20 record 19d).
 *
 * `bearer` and `basic` send `authorization` (`basic` takes `user:password`);
 * `x-api-key` sends that header; `header` and `query` send the value under the
 * harness-chosen `name`; `cookie` seeds the root's cookie jar, which the
 * worker then keeps from `set-cookie` responses; `oauth` takes a refresh token
 * and sends `authorization: Bearer` with access tokens the worker renews;
 * `sigv4` takes `ACCESS_KEY_ID:SECRET[:SESSION_TOKEN]` and signs each request.
 */
export type RestCredentialScheme =
  | "bearer"
  | "x-api-key"
  | "basic"
  | "header"
  | "query"
  | "cookie"
  | "oauth"
  | "sigv4";
/** The schemes whose credential needs a harness-chosen `name`. */
export const NAMED_SCHEMES: readonly RestCredentialScheme[] = [
  "header",
  "query",
];
/** Worker initialization supplied by the harness, never by HC. */
export interface RestWorkerOptions {
  readonly definitions: readonly RestWorkerDefinition[];
  readonly credentialEnv?: string;
  readonly credentialScheme?: RestCredentialScheme;
  /** The header or query name a `header` or `query` credential uses. */
  readonly credentialName?: string;
  /** The token endpoint and client an `oauth` credential refreshes with. */
  readonly oauth?: OAuthClient;
  /**
   * The OS keychain an `oauth` refresh token is read from at startup, ahead
   * of the environment, and written back to when the provider rotates it.
   */
  readonly keychain?: { readonly account: string; readonly command: string };
  /** The region and service a `sigv4` credential signs for. */
  readonly sigv4?: SigV4Scope;
}
interface WorkerGrant {
  readonly policy: RestGrantPolicy;
  readonly evidence: string;
  readonly token?: string;
  readonly credentialScheme?: RestCredentialScheme;
  readonly credentialName?: string;
  /** The root's cookies, scoped as RFC 6265 scopes them, held only here. */
  readonly jar: CookieJar;
  /** The root's OAuth tokens, held only in this worker. */
  readonly oauth?: OAuthState;
  /** The root's SigV4 key and scope, held only in this worker. */
  readonly sigv4?: { readonly key: SigV4Key; readonly scope: SigV4Scope };
}
/** A `basic` credential as its `authorization` header carries it: base64 of its UTF-8 bytes. */
const basicCredential = (token: string): string =>
  btoa(String.fromCharCode(...encoder.encode(token)));
/**
 * Every secret the worker holds apart from the jar's cookies, and each form
 * it sends one in: the configured credential as written, a `basic` one also
 * in base64, the OAuth access and refresh tokens, and SigV4's secret key and
 * session token. A `query` credential is sent percent-encoded, which
 * `redactable` adds for every secret.
 */
function heldSecrets(grant: WorkerGrant): string[] {
  return [
    grant.token,
    grant.token !== undefined && grant.credentialScheme === "basic"
      ? basicCredential(grant.token)
      : undefined,
    grant.oauth?.access,
    grant.oauth?.refresh,
    grant.sigv4?.key.secretAccessKey,
    grant.sigv4?.key.sessionToken,
  ].filter((secret): secret is string => secret !== undefined && secret !== "");
}
/**
 * Each form a secret may be echoed in, as written and percent-encoded, the
 * longest first: a secret that starts with another is then redacted whole.
 */
const redactable = (secrets: readonly string[]): string[] =>
  [
    ...new Set(
      secrets.flatMap((secret) => [secret, encodeURIComponent(secret)]),
    ),
  ].sort((one, other) => other.length - one.length);
/** A header's value with each of those forms redacted. */
const redacted = (value: string, forms: readonly string[]): string =>
  forms.reduce((clean, form) => clean.split(form).join("[redacted]"), value);
/**
 * The allowlisted response headers, with any credential a server echoed
 * removed before they leave the worker: reserved query names are stripped
 * from `location`, `content-location` and each `link` target, and each
 * secret the worker holds is redacted, in the form it is sent, wherever it
 * appears.
 *
 * A cookie is redacted as the `name=value` pair a `cookie` header carries it
 * in: each one in `sent`, the jar as it was when the request left, and each
 * one the jar holds now, so one the response replaced or cleared is covered
 * too. It is not redacted in those three address headers. A pair there reads
 * as a query's does, and redacting it would rewrite an address a program is
 * meant to follow (spec a32/11).
 *
 * A response body can still reflect a credential; the guarantee covers
 * headers.
 */
function releasedHeaders(
  grant: WorkerGrant,
  headers: Headers,
  sent: readonly string[],
): Record<string, string> {
  const released = responseHeaders(grant.policy, headers.entries());
  const reserved = grant.policy.reservedQuery;
  const secrets = heldSecrets(grant);
  const inAddress = redactable(secrets);
  const elsewhere = redactable([...secrets, ...sent, ...grant.jar.pairs()]);
  for (const [name, value] of Object.entries(released)) {
    if (name === "location" || name === "content-location") {
      released[name] = redacted(
        withoutReservedQuery(value, reserved),
        inAddress,
      );
    } else if (name === "link") {
      const targets = value.replace(
        /<([^>]*)>/g,
        (_, target: string) => `<${withoutReservedQuery(target, reserved)}>`,
      );
      released[name] = redacted(targets, inAddress);
    } else {
      released[name] = redacted(value, elsewhere);
    }
  }
  return released;
}
/**
 * Renews an access token, and files a refresh token the provider rotated in
 * the keychain, so it survives restarts. A keychain that refuses the write
 * leaves the rotated token in memory for this run.
 */
async function renewAccess(
  state: OAuthState,
  keychain: Keychain | undefined,
  timeoutMs: number,
): Promise<boolean> {
  const before = state.refresh;
  const renewed = await ensureAccess(state, timeoutMs);
  if (
    renewed && keychain && state.refresh !== before &&
    !(await keychain.write(state.refresh))
  ) {
    // Never the token: only that the rotated one could not be kept, since
    // the keychain's copy is now stale and a restart would read it first.
    console.error(
      "hc REST: the keychain refused a rotated OAuth refresh token; run " +
        "--oauth-login again before the next run.",
    );
  }
  return renewed;
}
/**
 * The URL and headers one request is sent with, the credential added. HC's
 * headers come first, so a credential header always wins, and none of these
 * values reach evidence: it records the URL before this runs.
 */
function credentialed(
  request: RestOutgoing,
  grant: WorkerGrant,
): { readonly url: string; readonly headers: Record<string, string> } {
  const headers: Record<string, string> = { ...request.headers };
  let url = request.url;
  const token = grant.token;
  if (token !== undefined) {
    switch (grant.credentialScheme) {
      case "x-api-key":
        headers["x-api-key"] = token;
        break;
      case "basic":
        headers.authorization = `Basic ${basicCredential(token)}`;
        break;
      case "header":
        headers[grant.credentialName!.toLowerCase()] = token;
        break;
      case "query":
        // Appended to the raw query, so no other pair is re-encoded.
        url += `${url.includes("?") ? "&" : "?"}${
          encodeURIComponent(grant.credentialName!)
        }=${encodeURIComponent(token)}`;
        break;
      case "cookie":
        break;
      case "oauth":
        headers.authorization = `Bearer ${grant.oauth!.access}`;
        break;
      case "sigv4":
        break;
      default:
        headers.authorization = `Bearer ${token}`;
    }
  }
  const cookie = grant.jar.header(request.url);
  if (cookie !== undefined) headers.cookie = cookie;
  return { url, headers };
}
type Message =
  | {
    readonly kind: "init";
    readonly policy: RestGrantPolicy;
    readonly evidence: string;
    readonly options?: RestWorkerOptions;
  }
  | { readonly kind: "ready"; readonly shared: SharedArrayBuffer }
  | {
    readonly kind: "authorize";
    readonly shared: SharedArrayBuffer;
    readonly id: string;
    readonly input: RestInput;
    readonly requestId?: string;
  }
  | {
    readonly kind: "revoke";
    readonly shared: SharedArrayBuffer;
    readonly id: string;
  }
  | {
    readonly kind: "state";
    readonly shared: SharedArrayBuffer;
    readonly id: string;
  }
  | {
    readonly kind: "send";
    readonly shared: SharedArrayBuffer;
    readonly stub: RestEvidenceStub;
  }
  | {
    readonly kind: "record";
    readonly shared: SharedArrayBuffer;
    readonly evidence: RestEvidence;
  };
type Meta =
  | {
    readonly ok: true;
    readonly status: number;
    readonly headers: Readonly<Record<string, string>>;
  }
  | {
    readonly ok: true;
    readonly recorded: true;
    readonly available?: boolean;
    readonly sent?: number;
  }
  | { readonly ok: false; readonly reason: string };
interface HostWorker {
  postMessage(message: unknown): void;
  terminate(): void;
}
const Worker = (globalThis as unknown as {
  Worker: new (url: string, options: {
    type: "module";
    name: string;
    deno?: {
      permissions: {
        env: string[];
        net: string[];
        read: boolean;
        write: string[];
        run: boolean | string[];
        ffi: boolean;
      };
    };
  }) => HostWorker;
}).Worker;
type WorkerEvent<T> = { readonly data: T };

/** One root's transport; policy and mutable authorization state live in its worker. */
export class LiveTransport implements RestTransport {
  readonly #worker: HostWorker;
  private closed = false;
  public constructor(
    private readonly policy: RestGrantPolicy,
    private readonly evidence: string,
    private readonly marginMs: number = WAIT_MARGIN_MS,
    options?: RestWorkerOptions,
  ) {
    this.#worker = new Worker(import.meta.url, {
      type: "module",
      name: WORKER_NAME,
      ...(options
        ? {
          deno: {
            permissions: {
              env: options.credentialEnv ? [options.credentialEnv] : [],
              net: [
                new URL(policy.base).host,
                ...(options.oauth
                  ? [new URL(options.oauth.tokenUrl).host]
                  : []),
              ],
              read: false,
              write: [evidence],
              run: options.keychain ? [options.keychain.command] : false,
              ffi: false,
            },
          },
        }
        : {}),
    });
    const init: Message = { kind: "init", policy, evidence, options };
    this.#worker.postMessage(init);
  }
  /** Reads only the worker's boolean availability, never its credential. */
  public ready(): boolean {
    const shared = new SharedArrayBuffer(HEADER_BYTES + META_CAPACITY);
    const answer = this.call({ kind: "ready", shared }, RECORD_WAIT_MS).meta;
    if (!answer.ok || !("recorded" in answer)) {
      throw new Error("REST worker startup failed");
    }
    return answer.available === true;
  }
  public describe(): string {
    return `live ${this.policy.base}, evidence ${this.evidence}`;
  }
  public authorize(id: string, input: RestInput): RestTransportResult {
    const requestId = input.ok && isRestEffect(input.request.method ?? "GET")
      ? crypto.randomUUID()
      : undefined;
    const shared = this.buffer();
    return this.result(
      this.call(
        { kind: "authorize", shared, id, input, requestId },
        this.policy.timeoutMs + this.marginMs,
        requestId,
      ),
    );
  }
  public requestsSent(id: string): number {
    const shared = new SharedArrayBuffer(HEADER_BYTES + META_CAPACITY);
    const answer =
      this.call({ kind: "state", shared, id }, RECORD_WAIT_MS).meta;
    return answer.ok && "recorded" in answer ? answer.sent ?? 0 : 0;
  }
  public revoke(id: string): void {
    const shared = new SharedArrayBuffer(HEADER_BYTES + META_CAPACITY);
    this.call({ kind: "revoke", shared, id }, RECORD_WAIT_MS);
  }
  /**
   * A request its caller built is never sent: a live root sends only what
   * its worker decided, which `authorize` asks for. The worker records the
   * refusal with the caller's stub and answers `resource-unbound`.
   */
  public send(
    _request: RestOutgoing,
    stub: RestEvidenceStub,
  ): RestTransportResult {
    const shared = new SharedArrayBuffer(HEADER_BYTES + META_CAPACITY);
    return this.result(
      this.call({ kind: "send", shared, stub }, RECORD_WAIT_MS),
    );
  }
  public record(evidence: RestEvidence): boolean {
    return this.call({
      kind: "record",
      shared: new SharedArrayBuffer(HEADER_BYTES + META_CAPACITY),
      evidence,
    }, Math.min(RECORD_WAIT_MS, this.policy.timeoutMs + this.marginMs)).meta.ok;
  }
  public close(): void {
    this.closed = true;
    this.#worker.terminate();
  }
  private buffer(): SharedArrayBuffer {
    return new SharedArrayBuffer(
      HEADER_BYTES + META_CAPACITY + this.policy.responseBytes,
    );
  }
  private result(
    answer: { readonly meta: Meta; readonly body: Uint8Array },
  ): RestTransportResult {
    if (!answer.meta.ok) return answer.meta;
    if (!("status" in answer.meta)) {
      return { ok: false, reason: "resource-transport" };
    }
    return {
      ok: true,
      status: answer.meta.status,
      headers: answer.meta.headers,
      body: new TextDecoder("utf-8", { fatal: false }).decode(answer.body),
      bytes: answer.body,
    };
  }
  private call(
    message: Exclude<Message, { kind: "init" }>,
    waitMs: number,
    requestId?: string,
  ): { readonly meta: Meta; readonly body: Uint8Array } {
    if (this.closed) {
      return {
        meta: { ok: false, reason: "resource-transport closed" },
        body: new Uint8Array(),
      };
    }
    const state = new Int32Array(message.shared, 0, 3);
    this.#worker.postMessage(message);
    if (Atomics.wait(state, 0, PENDING, waitMs) === "timed-out") {
      this.close();
      return {
        meta: {
          ok: false,
          reason: requestId
            ? `resource-effect-uncertain ${requestId}`
            : "resource-transport timeout",
        },
        body: new Uint8Array(),
      };
    }
    try {
      const answer = readAnswer(message.shared);
      if (
        requestId && !answer.meta.ok &&
        answer.meta.reason === "resource-transport"
      ) {
        return {
          meta: { ok: false, reason: `resource-effect-uncertain ${requestId}` },
          body: new Uint8Array(),
        };
      }
      return answer;
    } catch {
      this.close();
      return {
        meta: {
          ok: false,
          reason: requestId
            ? `resource-effect-uncertain ${requestId}`
            : "resource-transport",
        },
        body: new Uint8Array(),
      };
    }
  }
}
/** Evidence contains fixed metadata only, never headers, body or raw errors. */
function appendEvidence(path: string, record: RestEvidence): boolean {
  try {
    Deno.writeTextFileSync(path, `${JSON.stringify(record)}\n`, {
      append: true,
      create: true,
    });
    return true;
  } catch {
    return false;
  }
}
/** Reads an answer the worker wrote, copying it out of the shared buffer. */
function readAnswer(
  shared: SharedArrayBuffer,
): { readonly meta: Meta; readonly body: Uint8Array } {
  const state = new Int32Array(shared, 0, 3);
  const metaLength = Atomics.load(state, 1);
  const bodyLength = Atomics.load(state, 2);
  const bytes = new Uint8Array(shared);
  const metaText = new TextDecoder().decode(
    bytes.slice(HEADER_BYTES, HEADER_BYTES + metaLength),
  );
  const start = HEADER_BYTES + META_CAPACITY;
  return {
    meta: JSON.parse(metaText) as Meta,
    body: bytes.slice(start, start + bodyLength),
  };
}
/** Writes an answer into the shared buffer and wakes the main isolate. */
function writeAnswer(
  shared: SharedArrayBuffer,
  meta: Meta,
  body: Uint8Array = new Uint8Array(),
): void {
  let encoded = encoder.encode(JSON.stringify(meta));
  let payload = body;
  // The body fits by construction: the buffer holds `responseBytes`, and
  // `receive` stops past that. Allowlisted headers could still be too long.
  if (encoded.length > META_CAPACITY) {
    encoded = encoder.encode(
      JSON.stringify({ ok: false, reason: "resource-transport" }),
    );
    payload = new Uint8Array();
  }
  const bytes = new Uint8Array(shared);
  bytes.set(encoded, HEADER_BYTES);
  bytes.set(payload, HEADER_BYTES + META_CAPACITY);
  const state = new Int32Array(shared, 0, 3);
  Atomics.store(state, 1, encoded.length);
  Atomics.store(state, 2, payload.length);
  Atomics.store(state, 0, ANSWERED);
  Atomics.notify(state, 0);
}
/** What one fetch produced, before its evidence is appended. */
type Received =
  | {
    readonly ok: true;
    readonly status: number;
    readonly headers: Readonly<Record<string, string>>;
    readonly body: Uint8Array;
    readonly bytes: number;
  }
  | {
    readonly ok: false;
    readonly reason: string;
    readonly status: number | null;
    readonly bytes: number;
  };
/**
 * How far one fetch has got. It is kept outside the attempt, so a fetch that
 * fails part-way still reports the status and the bytes that had arrived.
 */
interface Progress {
  status: number | null;
  bytes: number;
}
/** Fetches one verified request within its effective time and size budgets. */
async function receive(
  request: RestOutgoing,
  grant: WorkerGrant,
): Promise<Received> {
  const controller = new AbortController();
  let timedOut = false;
  const timer = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, request.timeoutMs);
  const progress: Progress = { status: null, bytes: 0 };
  try {
    return await collect(request, grant, controller, progress);
  } catch {
    return {
      ok: false,
      reason: timedOut ? "resource-transport timeout" : "resource-transport",
      status: progress.status,
      bytes: progress.bytes,
    };
  } finally {
    clearTimeout(timer);
  }
}
/**
 * Sends one request with the root's credential added, and answers the
 * response as it arrives: a redirect is never followed here.
 */
async function dispatch(
  request: RestOutgoing,
  grant: WorkerGrant,
  signal: AbortSignal,
): Promise<Response> {
  const sent = credentialed(request, grant);
  // SigV4 signs the request exactly as sent, so it runs last, per hop.
  const headers = grant.sigv4 === undefined ? sent.headers : await sigV4Headers(
    {
      method: request.method ?? "GET",
      url: sent.url,
      headers: sent.headers,
      body: request.bodyBytes ?? encoder.encode(request.body ?? ""),
    },
    grant.sigv4.key,
    grant.sigv4.scope,
  );
  return await fetch(sent.url, {
    method: request.method ?? "GET",
    body: request.bodyBytes === undefined
      ? request.body
      : new Uint8Array(request.bodyBytes),
    headers,
    redirect: "manual",
    signal,
  });
}
/**
 * Sends one request and collects what its response releases: the status, the
 * headers a program may see, and the body within the request's size budget.
 * A cookie root's jar keeps the response's cookies first.
 */
async function collect(
  request: RestOutgoing,
  grant: WorkerGrant,
  controller: AbortController,
  progress: Progress,
): Promise<Received> {
  // Read before the response's cookies are kept: one it replaces or clears
  // was still sent with this request, and an echo of it is as much a secret.
  const sent = grant.jar.pairs();
  const response = await dispatch(request, grant, controller.signal);
  const status = response.status;
  progress.status = status;
  if (grant.credentialScheme === "cookie") {
    grant.jar.keep(request.url, response.headers.getSetCookie());
  }
  // A fold write is decided by its status (20d), and a redirect a read
  // will follow by its location, so neither body is read: a slow or large
  // one can neither turn a clear 500 uncertain nor block a valid hop.
  if (
    request.discardBody ||
    (request.follow && REDIRECT_STATUSES.has(status) &&
      response.headers.has("location"))
  ) {
    await response.body?.cancel();
    return {
      ok: true,
      status,
      // A write's headers leave the worker, so they are redacted as a
      // read's are. A hop's `location` stays as sent: the redirect loop
      // reads it here and strips reserved names before anything is sent.
      headers: request.discardBody
        ? releasedHeaders(grant, response.headers, sent)
        : responseHeaders(grant.policy, response.headers.entries()),
      body: new Uint8Array(),
      bytes: 0,
    };
  }
  const body = await bounded(
    response,
    request.responseBytes,
    controller,
    progress,
  );
  if (body === undefined) {
    return {
      ok: false,
      reason: "resource-budget response-size",
      status,
      bytes: progress.bytes,
    };
  }
  return {
    ok: true,
    status,
    headers: releasedHeaders(grant, response.headers, sent),
    body,
    bytes: progress.bytes,
  };
}
/**
 * Reads a response body, counting it in `progress`. Answers undefined, with
 * the fetch aborted, as soon as the body runs past `limit`.
 */
async function bounded(
  response: Response,
  limit: number,
  controller: AbortController,
  progress: Progress,
): Promise<Uint8Array | undefined> {
  const chunks: Uint8Array[] = [];
  const reader = response.body?.getReader();
  while (reader !== undefined) {
    const { done, value } = await reader.read();
    if (done) break;
    progress.bytes += value.length;
    if (progress.bytes > limit) {
      controller.abort();
      return undefined;
    }
    chunks.push(value);
  }
  const body = new Uint8Array(progress.bytes);
  let offset = 0;
  for (const chunk of chunks) {
    body.set(chunk, offset);
    offset += chunk.length;
  }
  return body;
}
/** The message of one kind. */
type MessageOf<Kind extends Message["kind"]> = Extract<
  Message,
  { readonly kind: Kind }
>;
/** What the worker answers one message with: metadata and, for a response, its body. */
interface Answer {
  readonly meta: Meta;
  readonly body?: Uint8Array;
}
/** A refusal that ends a message. */
type Refused = Extract<Meta, { readonly ok: false }>;
/** A request that has passed every check that comes before a send. */
interface Admitted {
  readonly ok: true;
  /** The prepared request, given the time its deadline leaves. */
  readonly request: RestOutgoing;
  /** What each evidence record of this request starts from. */
  readonly stub: RestEvidenceStub;
  /** When the request, and every hop after it, must be over. */
  readonly deadline: number;
  /** Whether the method needs an intent and a completion record. */
  readonly effect: boolean;
}
/** A redirect hop that has passed every check that comes before it is sent. */
interface Hop {
  readonly ok: true;
  /** When the hop was decided, for its evidence. */
  readonly at: string;
  /** Where the hop goes, its reserved query names removed. */
  readonly url: string;
  /** The time the shared deadline leaves the hop. */
  readonly timeoutMs: number;
}
/**
 * The grant a worker holds for its root: the policy, the evidence path, and
 * the credential, with the OAuth or SigV4 state its options ask for.
 */
function heldGrant(
  message: MessageOf<"init">,
  token: string | undefined,
): WorkerGrant {
  return {
    policy: message.policy,
    evidence: message.evidence,
    token,
    credentialScheme: message.options?.credentialScheme,
    credentialName: message.options?.credentialName,
    jar: new CookieJar(),
    ...(token !== undefined && message.options?.sigv4 &&
        parseSigV4Key(token)
      ? {
        sigv4: {
          key: parseSigV4Key(token)!,
          scope: message.options.sigv4,
        },
      }
      : {}),
    ...(token !== undefined && message.options?.oauth
      ? {
        oauth: {
          client: message.options.oauth,
          refresh: token,
          expiresAt: 0,
        },
      }
      : {}),
  };
}
/**
 * The evidence stub a send starts from: the decision's own, the ids of the
 * grant's ancestors, and for an effect its request id and body size.
 */
function sendStub(
  prepared: RestEvidenceStub,
  authority: RestAuthority,
  request: RestOutgoing,
  effect: boolean,
  requestId: string | undefined,
): RestEvidenceStub {
  const ancestry: string[] = [];
  for (let parent = authority.parent; parent; parent = parent.parent) {
    ancestry.push(parent.id);
  }
  return {
    ...prepared,
    ...(ancestry.length ? { ancestry } : {}),
    ...(effect
      ? {
        requestId,
        requestBytes: request.bodyBytes?.length ??
          encoder.encode(request.body ?? "").length,
      }
      : {}),
  };
}
/**
 * The answer once the last response and its evidence are in. An effect whose
 * response or completion record was lost is uncertain; otherwise a lost
 * record, then a failed fetch, is the refusal, and what is left is released.
 */
function released(
  effect: boolean,
  requestId: string | undefined,
  received: Received,
  appended: boolean,
): Answer {
  if (effect && (!received.ok || !appended)) {
    return {
      meta: { ok: false, reason: `resource-effect-uncertain ${requestId}` },
    };
  }
  if (!appended) return { meta: { ok: false, reason: "resource-evidence" } };
  if (!received.ok) return { meta: { ok: false, reason: received.reason } };
  return {
    meta: { ok: true, status: received.status, headers: received.headers },
    body: received.body,
  };
}
/**
 * The worker's half of one root's transport: the grant and credential it
 * holds, the authority each definition names, and one method for each kind of
 * message.
 */
class TransportWorker {
  /** The root's grant and credential, set once by `init`. */
  private held!: WorkerGrant;
  /** Whether the root has its credential, when it declares one. */
  private available = true;
  /** Whether every definition was registered; when not, no grant is bound. */
  private defined = true;
  /** The state of every defined grant, by id. */
  private readonly authorities = new Map<string, RestAuthority>();
  /** The ids `authorize` accepts: the definitions marked installed. */
  private readonly installed = new Set<string>();
  /** Where an `oauth` refresh token is read from and written back to. */
  private keychain: Keychain | undefined;
  /** Settles once startup is over. */
  private initialized: Promise<void> = Promise.resolve();

  /**
   * Handles one message. `init` gets no answer. Every other kind gets one,
   * written here and nowhere else, after its method returns.
   */
  public async handle(message: Message): Promise<void> {
    if (message.kind === "init") return await this.init(message);
    // Every later message waits for startup, which may read the keychain.
    await this.initialized;
    const answer = await this.answer(message);
    writeAnswer(message.shared, answer.meta, answer.body);
  }
  /** The answer to a message, from the method for its kind. */
  private answer(
    message: Exclude<Message, { readonly kind: "init" }>,
  ): Answer | Promise<Answer> {
    switch (message.kind) {
      case "ready":
        return this.ready();
      case "record":
        return this.record(message);
      case "revoke":
        return this.revoke(message);
      case "state":
        return this.state(message);
      case "authorize":
        return this.authorize(message);
      // Whatever is none of the kinds above is taken for a `send`.
      default:
        return this.send(message);
    }
  }
  /**
   * Takes the root's grant, its credential and its definitions. Only the
   * first `init` counts: once a grant is held, another is ignored.
   */
  private async init(message: MessageOf<"init">): Promise<void> {
    if (this.held) return;
    let release!: () => void;
    this.initialized = new Promise((resolve) => release = resolve);
    const token = await this.startingToken(message.options);
    if (message.options?.credentialEnv) {
      this.available = token !== undefined && token !== "" &&
        (message.options.credentialScheme !== "sigv4" ||
          parseSigV4Key(token) !== undefined);
    }
    this.held = heldGrant(message, token);
    if (token !== undefined && this.held.credentialScheme === "cookie") {
      this.held.jar.seed(this.held.policy.base, token);
    }
    this.define(
      message.options?.definitions ??
        [{
          id: this.held.policy.base,
          policy: this.held.policy,
          installed: true,
        }],
    );
    release();
  }
  /**
   * The credential the root starts with: the keychain's when one is
   * configured and holds a token, else the declared environment variable's.
   */
  private async startingToken(
    options: RestWorkerOptions | undefined,
  ): Promise<string | undefined> {
    let token: string | undefined;
    if (options?.keychain) {
      this.keychain = new Keychain(
        options.keychain.account,
        options.keychain.command,
      );
      token = await this.keychain.read();
    }
    if (options?.credentialEnv && token === undefined) {
      try {
        token = Deno.env.get(options.credentialEnv);
      } catch { /* unavailable */ }
    }
    return token;
  }
  /**
   * Registers an authority for each definition, in order, so a parent must
   * come before the children that name it. One that names a parent not yet
   * registered ends the startup: nothing is installed, so every request is
   * refused `resource-unbound`, and `ready` says at once that it failed.
   */
  private define(definitions: readonly RestWorkerDefinition[]): void {
    for (const definition of definitions) {
      const parent = definition.parent
        ? this.authorities.get(definition.parent)
        : undefined;
      if (definition.parent && !parent) {
        this.installed.clear();
        this.defined = false;
        return;
      }
      this.authorities.set(
        definition.id,
        new RestAuthority(definition.policy, Date.now, definition.id, parent),
      );
      if (definition.installed) this.installed.add(definition.id);
    }
  }
  /**
   * `ready`: reports whether the credential is available, never the
   * credential; a worker whose definitions could not be registered refuses.
   */
  private ready(): Answer {
    if (!this.defined) {
      return { meta: { ok: false, reason: "resource-unbound" } };
    }
    return {
      meta: { ok: true, recorded: true, available: this.available },
    };
  }
  /** `record`: appends an evidence record the main isolate wrote. */
  private record(message: MessageOf<"record">): Answer {
    return {
      meta: appendEvidence(this.held.evidence, message.evidence)
        ? { ok: true, recorded: true }
        : { ok: false, reason: "resource-evidence" },
    };
  }
  /** `revoke`: revokes a defined grant, and reports the requests it has sent. */
  private revoke(message: MessageOf<"revoke">): Answer {
    const authority = this.authorities.get(message.id);
    if (authority) authority.revoked = true;
    return this.requestsSent(authority);
  }
  /** `state`: reports the requests a defined grant has sent. */
  private state(message: MessageOf<"state">): Answer {
    return this.requestsSent(this.authorities.get(message.id));
  }
  /** The requests a grant has sent; none for an id no definition has. */
  private requestsSent(authority: RestAuthority | undefined): Answer {
    return {
      meta: { ok: true, recorded: true, sent: authority?.sent ?? 0 },
    };
  }
  /** `authorize`: decides and sends a request for an installed grant. */
  private authorize(message: MessageOf<"authorize">): Promise<Answer> {
    const unbound: RestEvidenceStub = {
      grant: null,
      at: new Date().toISOString(),
      method: "GET",
      url: null,
    };
    const authority = this.installed.has(message.id)
      ? this.authorities.get(message.id)
      : undefined;
    return this.exchange(authority, message.input, unbound, message.requestId);
  }
  /**
   * `send`: a request its caller built. No grant sends one, since only
   * `authorize` has the worker decide what is sent, so it is recorded with
   * the caller's stub and refused.
   */
  private send(message: MessageOf<"send">): Answer {
    return { meta: this.refusal(message.stub, "resource-unbound") };
  }
  /**
   * Appends the evidence of a refusal and answers it. When the append fails
   * the answer is `resource-evidence` instead.
   */
  private refusal(stub: RestEvidenceStub, reason: string): Refused {
    const appended = appendEvidence(this.held.evidence, {
      ...stub,
      outcome: "refused",
      status: null,
      responseBytes: 0,
      refusal: reason,
    });
    return { ok: false, reason: appended ? reason : "resource-evidence" };
  }
  /**
   * Carries one request through: the checks before the send, an effect's
   * intent record, the send and its evidence, a read's redirects, and the
   * answer.
   */
  private async exchange(
    authority: RestAuthority | undefined,
    input: RestInput,
    unbound: RestEvidenceStub,
    requestId: string | undefined,
  ): Promise<Answer> {
    if (!authority || !this.available) {
      return { meta: this.refusal(unbound, "resource-unbound") };
    }
    const admitted = await this.admit(authority, input, requestId);
    if (!admitted.ok) return { meta: admitted };
    const { request, stub, effect } = admitted;
    if (
      effect &&
      !appendEvidence(this.held.evidence, {
        ...stub,
        phase: "intent",
        outcome: "sent",
        status: null,
        responseBytes: 0,
        refusal: null,
      })
    ) {
      return { meta: { ok: false, reason: "resource-evidence" } };
    }
    const grant = { ...this.held, policy: authority.policy };
    let { received, appended } = await this.sendOnce(request, grant, {
      ...stub,
      ...(effect ? { phase: "completion" as const } : {}),
    });
    // A read follows its redirects here, below the HC interface: each hop is
    // checked against the whole chain and spends a request before it is sent,
    // and every hop shares the first request's deadline (a20 record 19d).
    let current = request;
    for (let hops = 0; current.follow && received.ok && appended; hops++) {
      const next = redirectTarget(
        current.url,
        received.status,
        received.headers.location,
      );
      if (next === undefined) break;
      const hop = await this.hop(
        authority,
        admitted,
        received.status,
        next,
        hops,
      );
      if (!hop.ok) return { meta: hop };
      current = { ...current, url: hop.url, timeoutMs: hop.timeoutMs };
      ({ received, appended } = await this.sendOnce(current, grant, {
        ...stub,
        at: hop.at,
        url: hop.url,
      }));
    }
    return released(effect, requestId, received, appended);
  }
  /**
   * The checks between an authority and a first send, in order: the
   * authority's own decision; the time left and the OAuth token, as
   * `timeLeft` checks them; an effect's request id; and the chain's count,
   * which spends a request. A request refused on the way was never sent, and
   * spends none. Each refusal is recorded with the decision's stub.
   */
  private async admit(
    authority: RestAuthority,
    input: RestInput,
    requestId: string | undefined,
  ): Promise<Admitted | Refused> {
    const prepared = authority.prepare(input);
    if (!prepared.ok) return this.refusal(prepared.stub, prepared.reason);
    // One deadline covers the refresh, the request and every hop, and the
    // main isolate waits for it plus its margin.
    const deadline = Date.now() + prepared.request.timeoutMs;
    const left = await this.timeLeft(prepared.stub, deadline);
    if (typeof left !== "number") return left;
    const request = { ...prepared.request, timeoutMs: left };
    const effect = isRestEffect(request.method ?? "GET");
    if (effect && (!requestId || typeof requestId !== "string")) {
      return this.refusal(prepared.stub, "resource-request-shape");
    }
    const counted = authority.spend(request.url);
    if (!counted.ok) return this.refusal(prepared.stub, counted.reason);
    return {
      ok: true,
      request,
      stub: sendStub(prepared.stub, authority, request, effect, requestId),
      deadline,
      effect,
    };
  }
  /**
   * The checks between a redirect and its hop, in order: the ceiling on hops;
   * the target; the time left and the OAuth token, as `timeLeft` checks
   * them; and the chain's own decision, which spends a request. Each refusal
   * is recorded at the hop's time and URL.
   */
  private async hop(
    authority: RestAuthority,
    { stub, deadline }: Admitted,
    status: number,
    next: NonNullable<ReturnType<typeof redirectTarget>>,
    hops: number,
  ): Promise<Hop | Refused> {
    const at = new Date().toISOString();
    if (hops === MAX_REDIRECTS) {
      return this.refusal(
        {
          ...stub,
          at,
          url: next.ok
            ? withoutReservedQuery(next.url, authority.policy.reservedQuery)
            : null,
        },
        `resource-status ${status}`,
      );
    }
    if (!next.ok) return this.refusal({ ...stub, at, url: null }, next.reason);
    const url = withoutReservedQuery(
      next.url,
      authority.policy.reservedQuery,
    );
    const left = await this.timeLeft({ ...stub, at, url }, deadline);
    if (typeof left !== "number") return left;
    const counted = authority.spend(url);
    if (!counted.ok) return this.refusal({ ...stub, at, url }, counted.reason);
    return { ok: true, at, url, timeoutMs: left };
  }
  /**
   * The time a request or a hop has left to be sent in, once its OAuth token
   * is current. The checks are the same for both, and come before either is
   * counted: a spent deadline ends it before a token is renewed; the token
   * is renewed once, so a refused refresh is a definite refusal, even for an
   * effect, and the send itself never refreshes; and a refresh that spent
   * the deadline leaves nothing to send with. The time is read once at the
   * end, so the caller and its send agree on what is left. Each refusal is
   * recorded with `stub`.
   */
  private async timeLeft(
    stub: RestEvidenceStub,
    deadline: number,
  ): Promise<number | Refused> {
    const remaining = deadline - Date.now();
    if (remaining <= 0) {
      return this.refusal(stub, "resource-transport timeout");
    }
    if (
      this.held.oauth &&
      !(await renewAccess(this.held.oauth, this.keychain, remaining))
    ) {
      return this.refusal(stub, "resource-credential-refused");
    }
    const left = deadline - Date.now();
    if (left <= 0) return this.refusal(stub, "resource-transport timeout");
    return left;
  }
  /** Sends a request or a hop, then appends the evidence of what came back. */
  private async sendOnce(
    request: RestOutgoing,
    grant: WorkerGrant,
    stub: RestEvidenceStub & { readonly phase?: "completion" },
  ): Promise<{ readonly received: Received; readonly appended: boolean }> {
    const received = await receive(request, grant);
    const appended = appendEvidence(this.held.evidence, {
      ...stub,
      outcome: "sent",
      status: received.status,
      responseBytes: received.bytes,
      refusal: received.ok ? null : received.reason,
    });
    return { received, appended };
  }
}
/** Worker initialization is trusted; all later sends are independently checked. */
function installWorker(
  scope: { onmessage: ((event: WorkerEvent<Message>) => void) | null },
): void {
  const worker = new TransportWorker();
  scope.onmessage = (event: WorkerEvent<Message>): Promise<void> =>
    worker.handle(event.data);
}
if ((globalThis as { name?: string }).name === WORKER_NAME) {
  installWorker(
    globalThis as unknown as {
      onmessage: ((event: WorkerEvent<Message>) => void) | null;
    },
  );
}
