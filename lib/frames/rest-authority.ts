/** Pure REST authorization and shared ancestor state, used by worker and simulator. @module */
import {
  isRestEffect,
  readTarget,
  requestHeaders,
  requestUrl,
  type RestEvidenceStub,
  type RestGrantPolicy,
  restGrantPolicy,
  type RestGrantSpec,
  type RestInput,
  type RestOutgoing,
  type RestRequest,
  sendsReservedQuery,
  withinBase,
  withoutReservedQuery,
} from "./rest-policy.ts";

/** Harness-only narrowing; omitted fields inherit. */
export type RestNarrowing = Partial<Omit<RestGrantSpec, "base">> & {
  readonly path?: string;
};

/**
 * Derives a child policy without adding authority. A `path` that is not text
 * is refused here, as each other field is refused by `restGrantPolicy`.
 */
export function attenuateRestPolicy(
  parent: RestGrantPolicy,
  narrow: RestNarrowing,
): RestGrantPolicy {
  if (narrow.path !== undefined && typeof narrow.path !== "string") {
    throw new TypeError(`REST attenuation path is invalid: ${parent.base}`);
  }
  const resolved = requestUrl(parent.base, narrow.path, []);
  if (!resolved.ok) throw new TypeError(`REST attenuation: ${resolved.reason}`);
  const base = narrow.path === undefined || narrow.path === ""
    ? parent.base
    : resolved.url.replace(/\/?$/, "/");
  const requested = restGrantPolicy({ ...parent, ...narrow, base });
  const minimum = (
    key:
      | "requests"
      | "requestBytes"
      | "responseBytes"
      | "timeoutMs"
      | "lifetimeMs",
  ): number => Math.min(parent[key], requested[key]);
  return Object.freeze({
    ...requested,
    methods: Object.freeze(
      parent.methods.filter((method) => requested.methods.includes(method)),
    ),
    requestHeaders: Object.freeze(
      parent.requestHeaders.filter((name) =>
        requested.requestHeaders.includes(name)
      ),
    ),
    responseHeaders: Object.freeze(
      parent.responseHeaders.filter((name) =>
        requested.responseHeaders.includes(name)
      ),
    ),
    reservedQuery: Object.freeze(
      [...new Set([...parent.reservedQuery, ...requested.reservedQuery])]
        .sort(),
    ),
    requests: minimum("requests"),
    requestBytes: minimum("requestBytes"),
    responseBytes: minimum("responseBytes"),
    timeoutMs: minimum("timeoutMs"),
    lifetimeMs: minimum("lifetimeMs"),
  });
}

/**
 * A read target, re-checked where the request is decided. A target is already
 * canonical when it arrives, so one that `readTarget` would rewrite is a
 * forged input rather than a spelling to fix, and is refused. The chain's
 * `withinBase` checks then confine it.
 */
function canonicalTarget(
  target: string,
): { readonly ok: true; readonly url: string } | {
  readonly ok: false;
  readonly reason: string;
} {
  const checked = readTarget(target);
  if (!checked.ok) return checked;
  return checked.url === target
    ? checked
    : { ok: false, reason: "resource-request-shape" };
}

/** A grant and then each of its ancestors, the nearest first. */
function chainOf(authority: RestAuthority): RestAuthority[] {
  const chain: RestAuthority[] = [authority];
  for (let parent = authority.parent; parent; parent = parent.parent) {
    chain.push(parent);
  }
  return chain;
}

/**
 * Why a chain can no longer be used at `at`, if it cannot. Each grant, the
 * nearest first, is asked whether it is revoked and then whether it has
 * expired, before the next grant is asked either.
 */
function lapsed(
  chain: readonly RestAuthority[],
  at: number,
): string | undefined {
  for (const grant of chain) {
    if (grant.revoked) return "resource-revoked";
    if (at > grant.expiresAt) return "resource-budget lifetime";
  }
  return undefined;
}

/** The fields a request may hold; a caller cannot add one that holds authority. */
const REQUEST_FIELDS = [
  "target",
  "path",
  "query",
  "headers",
  "method",
  "body",
  "bodyBytes",
];

/**
 * Whether a request is not the plain data a parser produces: an unknown
 * field, a method, path or body of the wrong type, a target given with a path
 * or a query, a body given twice, or pairs that are not two strings each.
 */
function misshapen(raw: RestRequest, method: string): boolean {
  return Object.keys(raw).some((key) => !REQUEST_FIELDS.includes(key)) ||
    typeof method !== "string" ||
    (raw.target !== undefined &&
      (typeof raw.target !== "string" || raw.path !== undefined ||
        !Array.isArray(raw.query) || raw.query.length > 0)) ||
    (raw.path !== undefined && typeof raw.path !== "string") ||
    (raw.body !== undefined && typeof raw.body !== "string") ||
    (raw.bodyBytes !== undefined &&
      (!(raw.bodyBytes instanceof Uint8Array) || raw.body !== undefined)) ||
    ![raw.query, raw.headers].every((pairs) =>
      Array.isArray(pairs) &&
      pairs.every((pair) =>
        Array.isArray(pair) && pair.length === 2 &&
        pair.every((value) => typeof value === "string")
      )
    );
}

/**
 * Why a chain refuses a request it could otherwise send, if it does. Each
 * grant, the nearest first, checks its base, its methods, its body budget,
 * its header allowlist and then its remaining requests, before the next grant
 * checks anything.
 */
function chainRefusal(
  chain: readonly RestAuthority[],
  url: string,
  method: string,
  size: number,
  headers: RestRequest["headers"],
): string | undefined {
  for (const grant of chain) {
    if (!withinBase(grant.policy.base, url)) return "resource-escaped-root";
    if (!grant.policy.methods.includes(method)) {
      return "resource-method-forbidden";
    }
    if (size > grant.policy.requestBytes) {
      return "resource-budget request-size";
    }
    const checked = requestHeaders(grant.policy, headers);
    if (!checked.ok) return checked.reason;
    if (grant.sent >= grant.policy.requests) return "resource-budget requests";
  }
  return undefined;
}

/**
 * The verified request a transport receives. A target is a pipe read or a
 * fold write: the read follows redirects and the write discards its response
 * body. The time and response budgets are the smallest along the chain.
 */
function outgoing(
  chain: readonly RestAuthority[],
  raw: RestRequest,
  url: string,
  method: string,
  headers: Readonly<Record<string, string>>,
): RestOutgoing {
  return {
    ...(raw.target === undefined
      ? {}
      : isRestEffect(method)
      ? { discardBody: true }
      : { follow: true }),
    url,
    method,
    body: raw.body,
    ...(raw.bodyBytes === undefined ? {} : { bodyBytes: raw.bodyBytes }),
    headers,
    timeoutMs: Math.min(...chain.map((grant) => grant.policy.timeoutMs)),
    responseBytes: Math.min(
      ...chain.map((grant) => grant.policy.responseBytes),
    ),
  };
}

/** A decision includes the evidence stub even when refused. */
export type RestPrepared =
  | {
    readonly ok: true;
    readonly request: RestOutgoing;
    readonly stub: RestEvidenceStub;
  }
  | {
    readonly ok: false;
    readonly reason: string;
    readonly stub: RestEvidenceStub;
  };

/** The single state owner for a grant; descendants reference this exact object. */
export class RestAuthority {
  public sent = 0;
  public revoked = false;
  public readonly expiresAt: number;
  public constructor(
    public readonly policy: RestGrantPolicy,
    public readonly now: () => number = Date.now,
    public readonly id: string = policy.base,
    public readonly parent?: RestAuthority,
  ) {
    this.expiresAt = Math.min(
      parent?.expiresAt ?? Infinity,
      now() + policy.lifetimeMs,
    );
  }
  /** Whether every grant along this grant's ancestry allows a method. */
  public allows(method: string): boolean {
    if (!this.policy.methods.includes(method)) return false;
    return this.parent === undefined || this.parent.allows(method);
  }
  /** The smallest body byte budget along this grant's ancestry. */
  public requestBytes(): number {
    let bytes = this.policy.requestBytes;
    for (let parent = this.parent; parent; parent = parent.parent) {
      bytes = Math.min(bytes, parent.policy.requestBytes);
    }
    return bytes;
  }
  /**
   * Counts one request that is about to be sent to `url`, a first request or
   * a read's redirect hop alike, against every counter of the chain. It
   * first checks what may have changed since the request was decided, or
   * what a hop was never asked: revocation, lifetime, every grant's base and
   * the request budget (a20 record 19d, decision 4; spec a32/01, 10.2).
   */
  public spend(url: string):
    | { readonly ok: true }
    | { readonly ok: false; readonly reason: string } {
    const at = this.now();
    const chain = chainOf(this);
    const lapse = lapsed(chain, at);
    if (lapse !== undefined) return { ok: false, reason: lapse };
    for (const grant of chain) {
      if (!withinBase(grant.policy.base, url)) {
        return { ok: false, reason: "resource-escaped-root" };
      }
      if (grant.sent >= grant.policy.requests) {
        return { ok: false, reason: "resource-budget requests" };
      }
    }
    for (const grant of chain) grant.sent++;
    return { ok: true };
  }
  /**
   * Decides a canonical request against the entire chain. The checks run in
   * a fixed order and the first refusal is the answer: revocation and
   * lifetime, a refusal the parser already made, the request's shape, its
   * URL, a reserved query name, a body the method does not take, and then
   * what each grant along the chain allows. Nothing is counted here: a
   * caller may have more to check before it sends, and `spend` counts the
   * request when it does.
   */
  public prepare(input: RestInput): RestPrepared {
    const at = this.now();
    const method = input.ok ? input.request.method ?? "GET" : "GET";
    let stub: RestEvidenceStub = {
      grant: this.policy.base,
      at: new Date(at).toISOString(),
      method,
      url: null,
    };
    const refuse = (reason: string): RestPrepared => ({
      ok: false,
      reason,
      stub,
    });
    const chain = chainOf(this);
    const lapse = lapsed(chain, at);
    if (lapse !== undefined) return refuse(lapse);
    if (!input.ok) return refuse(input.reason);
    const raw = input.request;
    if (misshapen(raw, method)) return refuse("resource-request-shape");
    const url = raw.target === undefined
      ? requestUrl(this.policy.base, raw.path, raw.query)
      : canonicalTarget(raw.target);
    if (!url.ok) return refuse(url.reason);
    const reserved = [
      ...new Set(chain.flatMap((grant) => grant.policy.reservedQuery)),
    ];
    // Evidence never holds a value written under a reserved name.
    stub = { ...stub, url: withoutReservedQuery(url.url, reserved) };
    if (sendsReservedQuery(url.url, reserved)) {
      return refuse("resource-query-forbidden");
    }
    const size = raw.bodyBytes?.length ??
      new TextEncoder().encode(raw.body ?? "").length;
    if (
      (raw.body !== undefined || raw.bodyBytes !== undefined) &&
      !["POST", "PUT", "PATCH"].includes(method)
    ) {
      return refuse("resource-request-shape");
    }
    const refusal = chainRefusal(chain, url.url, method, size, raw.headers);
    if (refusal !== undefined) return refuse(refusal);
    const checked = requestHeaders(this.policy, raw.headers);
    if (!checked.ok) return refuse(checked.reason);
    return {
      ok: true,
      stub,
      request: outgoing(chain, raw, url.url, method, checked.headers),
    };
  }
}
