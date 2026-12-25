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
  withinBase,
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
/**
 * The allowlisted response headers, with any credential a server echoed
 * removed before they leave the worker: reserved query names are stripped
 * from `location`, `content-location` and each `link` target, and the
 * credential value itself is redacted wherever else it appears. A response
 * body can still reflect a credential; the guarantee covers headers.
 */
function releasedHeaders(
  grant: WorkerGrant,
  headers: Headers,
): Record<string, string> {
  const released = responseHeaders(grant.policy, headers.entries());
  const reserved = grant.policy.reservedQuery;
  // Every secret the worker holds or sends: the configured credential, OAuth
  // access and refresh tokens, and SigV4's secret key and session token.
  const secrets = [
    grant.token,
    grant.oauth?.access,
    grant.oauth?.refresh,
    grant.sigv4?.key.secretAccessKey,
    grant.sigv4?.key.sessionToken,
  ].filter((secret): secret is string => secret !== undefined && secret !== "");
  for (const [name, value] of Object.entries(released)) {
    let clean = value;
    if (name === "location" || name === "content-location") {
      clean = withoutReservedQuery(clean, reserved);
    } else if (name === "link") {
      clean = clean.replace(
        /<([^>]*)>/g,
        (_, target: string) => `<${withoutReservedQuery(target, reserved)}>`,
      );
    }
    for (const secret of secrets) {
      for (const form of new Set([secret, encodeURIComponent(secret)])) {
        clean = clean.split(form).join("[redacted]");
      }
    }
    released[name] = clean;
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
        headers.authorization = `Basic ${
          btoa(String.fromCharCode(...encoder.encode(token)))
        }`;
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
    readonly request: RestOutgoing;
    readonly stub: RestEvidenceStub;
    readonly requestId?: string;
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
  public send(
    request: RestOutgoing,
    stub: RestEvidenceStub,
  ): RestTransportResult {
    const requestId = isRestEffect(request.method ?? "GET")
      ? crypto.randomUUID()
      : undefined;
    return this.result(
      this.call(
        { kind: "send", shared: this.buffer(), request, stub, requestId },
        request.timeoutMs + this.marginMs,
        requestId,
      ),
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
        ? releasedHeaders(grant, response.headers)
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
    headers: releasedHeaders(grant, response.headers),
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
/** Worker initialization is trusted; all later sends are independently checked. */
function installWorker(
  scope: { onmessage: ((event: WorkerEvent<Message>) => void) | null },
): void {
  let held: WorkerGrant;
  let available = true;
  let legacy = false;
  const authorities = new Map<string, RestAuthority>();
  const installed = new Set<string>();
  const record = (stub: RestEvidenceStub, reason: string): Meta => {
    const appended = appendEvidence(held.evidence, {
      ...stub,
      outcome: "refused",
      status: null,
      responseBytes: 0,
      refusal: reason,
    });
    return { ok: false, reason: appended ? reason : "resource-evidence" };
  };
  let keychain: Keychain | undefined;
  let initialized: Promise<void> = Promise.resolve();
  scope.onmessage = async (event: WorkerEvent<Message>) => {
    const message = event.data;
    if (message.kind === "init") {
      if (held!) return;
      let release!: () => void;
      initialized = new Promise((resolve) => release = resolve);
      let token: string | undefined;
      if (message.options?.keychain) {
        keychain = new Keychain(
          message.options.keychain.account,
          message.options.keychain.command,
        );
        token = await keychain.read();
      }
      if (message.options?.credentialEnv && token === undefined) {
        try {
          token = Deno.env.get(message.options.credentialEnv);
        } catch { /* unavailable */ }
      }
      if (message.options?.credentialEnv) {
        available = token !== undefined && token !== "" &&
          (message.options.credentialScheme !== "sigv4" ||
            parseSigV4Key(token) !== undefined);
      }
      held = {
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
      if (token !== undefined && held.credentialScheme === "cookie") {
        held.jar.seed(held.policy.base, token);
      }
      legacy = message.options === undefined;
      const definitions = message.options?.definitions ??
        [{ id: held.policy.base, policy: held.policy, installed: true }];
      for (const definition of definitions) {
        const parent = definition.parent
          ? authorities.get(definition.parent)
          : undefined;
        if (definition.parent && !parent) {
          throw new Error("REST worker parent missing");
        }
        authorities.set(
          definition.id,
          new RestAuthority(definition.policy, Date.now, definition.id, parent),
        );
        if (definition.installed) installed.add(definition.id);
      }
      release();
      return;
    }
    // Every later message waits for startup, which may read the keychain.
    await initialized;
    if (message.kind === "ready") {
      writeAnswer(message.shared, { ok: true, recorded: true, available });
      return;
    }
    if (message.kind === "record") {
      writeAnswer(
        message.shared,
        appendEvidence(held.evidence, message.evidence)
          ? { ok: true, recorded: true }
          : { ok: false, reason: "resource-evidence" },
      );
      return;
    }
    if (message.kind === "revoke" || message.kind === "state") {
      const authority = authorities.get(message.id);
      if (authority && message.kind === "revoke") authority.revoked = true;
      writeAnswer(message.shared, {
        ok: true,
        recorded: true,
        sent: authority?.sent ?? 0,
      });
      return;
    }
    let authority: RestAuthority | undefined;
    let input: RestInput;
    let unbound: RestEvidenceStub = {
      grant: null,
      at: new Date().toISOString(),
      method: "GET",
      url: null,
    };
    if (message.kind === "authorize") {
      authority = installed.has(message.id)
        ? authorities.get(message.id)
        : undefined;
      input = message.input;
    } else {
      // Compatibility for direct public-transport callers; disabled for registered grants.
      unbound = message.stub;
      if (
        !legacy || !withinBase(held.policy.base, message.request.url) ||
        message.stub.url !== message.request.url
      ) {
        writeAnswer(
          message.shared,
          record(
            unbound,
            legacy ? "resource-escaped-root" : "resource-unbound",
          ),
        );
        return;
      }
      authority = authorities.get(held.policy.base);
      const url = new URL(message.request.url);
      const root = new URL(held.policy.base).pathname;
      const path = url.pathname.length < root.length
        ? ""
        : url.pathname.slice(root.length).split("/").map(decodeURIComponent)
          .join("/");
      input = {
        ok: true,
        request: {
          path,
          query: [...url.searchParams],
          headers: Object.entries(message.request.headers),
          method: message.request.method,
          body: message.request.body,
        },
      };
    }
    if (!authority || !available) {
      writeAnswer(message.shared, record(unbound, "resource-unbound"));
      return;
    }
    const prepared = authority.prepare(input);
    if (!prepared.ok) {
      writeAnswer(message.shared, record(prepared.stub, prepared.reason));
      return;
    }
    // One deadline covers the refresh, the request and every hop, and the
    // main isolate waits for it plus its margin.
    const deadline = Date.now() + prepared.request.timeoutMs;
    // An access token is renewed once, before anything is recorded or sent,
    // so a refused refresh is a definite refusal, even for an effect; the
    // send itself never refreshes.
    if (
      held.oauth &&
      !(await renewAccess(held.oauth, keychain, deadline - Date.now()))
    ) {
      writeAnswer(
        message.shared,
        record(prepared.stub, "resource-credential-refused"),
      );
      return;
    }
    // A refresh that spent the deadline leaves nothing to send with, so the
    // request is refused before any intent is recorded.
    // Read once, so the guard and the send agree on the time left.
    const left = deadline - Date.now();
    if (left <= 0) {
      writeAnswer(
        message.shared,
        record(prepared.stub, "resource-transport timeout"),
      );
      return;
    }
    const request = { ...prepared.request, timeoutMs: left };
    const effect = isRestEffect(request.method ?? "GET");
    const requestId = message.requestId;
    if (effect && (!requestId || typeof requestId !== "string")) {
      writeAnswer(
        message.shared,
        record(prepared.stub, "resource-request-shape"),
      );
      return;
    }
    const ancestry: string[] = [];
    for (let parent = authority.parent; parent; parent = parent.parent) {
      ancestry.push(parent.id);
    }
    const stub = {
      ...prepared.stub,
      ...(ancestry.length ? { ancestry } : {}),
      ...(effect
        ? {
          requestId,
          requestBytes: request.bodyBytes?.length ??
            encoder.encode(request.body ?? "").length,
        }
        : {}),
    };
    if (
      effect &&
      !appendEvidence(held.evidence, {
        ...stub,
        phase: "intent",
        outcome: "sent",
        status: null,
        responseBytes: 0,
        refusal: null,
      })
    ) {
      writeAnswer(message.shared, { ok: false, reason: "resource-evidence" });
      return;
    }
    const grant = { ...held, policy: authority.policy };
    let received = await receive(request, grant);
    let appended = appendEvidence(held.evidence, {
      ...stub,
      ...(effect ? { phase: "completion" as const } : {}),
      outcome: "sent",
      status: received.status,
      responseBytes: received.bytes,
      refusal: received.ok ? null : received.reason,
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
      const at = new Date().toISOString();
      if (hops === MAX_REDIRECTS) {
        writeAnswer(
          message.shared,
          record(
            {
              ...stub,
              at,
              url: next.ok
                ? withoutReservedQuery(next.url, authority.policy.reservedQuery)
                : null,
            },
            `resource-status ${received.status}`,
          ),
        );
        return;
      }
      if (!next.ok) {
        writeAnswer(
          message.shared,
          record({ ...stub, at, url: null }, next.reason),
        );
        return;
      }
      const url = withoutReservedQuery(
        next.url,
        authority.policy.reservedQuery,
      );
      // A spent deadline ends the read before the hop spends or sends.
      const remaining = deadline - Date.now();
      if (remaining <= 0) {
        writeAnswer(
          message.shared,
          record({ ...stub, at, url }, "resource-transport timeout"),
        );
        return;
      }
      // A read hop has no intent record, so a token that went stale on the
      // way is renewed here, before the hop spends or sends.
      if (held.oauth && !(await renewAccess(held.oauth, keychain, remaining))) {
        writeAnswer(
          message.shared,
          record({ ...stub, at, url }, "resource-credential-refused"),
        );
        return;
      }
      const hopLeft = deadline - Date.now();
      if (hopLeft <= 0) {
        writeAnswer(
          message.shared,
          record({ ...stub, at, url }, "resource-transport timeout"),
        );
        return;
      }
      const hop = authority.prepareHop(url);
      if (!hop.ok) {
        writeAnswer(
          message.shared,
          record({ ...stub, at, url }, hop.reason),
        );
        return;
      }
      current = {
        ...current,
        url,
        timeoutMs: hopLeft,
      };
      received = await receive(current, grant);
      appended = appendEvidence(held.evidence, {
        ...stub,
        at,
        url,
        outcome: "sent",
        status: received.status,
        responseBytes: received.bytes,
        refusal: received.ok ? null : received.reason,
      });
    }
    if (effect && (!received.ok || !appended)) {
      writeAnswer(message.shared, {
        ok: false,
        reason: `resource-effect-uncertain ${requestId}`,
      });
    } else if (!appended) {
      writeAnswer(message.shared, { ok: false, reason: "resource-evidence" });
    } else if (!received.ok) {
      writeAnswer(message.shared, { ok: false, reason: received.reason });
    } else {writeAnswer(message.shared, {
        ok: true,
        status: received.status,
        headers: received.headers,
      }, received.body);}
  };
}
if ((globalThis as { name?: string }).name === WORKER_NAME) {
  installWorker(
    globalThis as unknown as {
      onmessage: ((event: WorkerEvent<Message>) => void) | null;
    },
  );
}
