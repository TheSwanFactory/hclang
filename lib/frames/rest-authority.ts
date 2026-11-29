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
  sendsReservedQuery,
  withinBase,
  withoutReservedQuery,
} from "./rest-policy.ts";

/** Harness-only narrowing; omitted fields inherit. */
export type RestNarrowing = Partial<Omit<RestGrantSpec, "base">> & {
  readonly path?: string;
};

/** Derives a child policy without adding authority. */
export function attenuateRestPolicy(
  parent: RestGrantPolicy,
  narrow: RestNarrowing,
): RestGrantPolicy {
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
   * Checks one redirect hop of a read against the entire chain, then spends a
   * request from every counter. The hop must stay inside every grant's base,
   * and revocation, lifetime and the request budget apply as for the first
   * request (a20 record 19d, decision 4).
   */
  public prepareHop(url: string):
    | { readonly ok: true }
    | { readonly ok: false; readonly reason: string } {
    const at = this.now();
    const chain: RestAuthority[] = [this];
    for (let parent = this.parent; parent; parent = parent.parent) {
      chain.push(parent);
    }
    for (const grant of chain) {
      if (grant.revoked) return { ok: false, reason: "resource-revoked" };
      if (at > grant.expiresAt) {
        return { ok: false, reason: "resource-budget lifetime" };
      }
    }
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
  /** Checks a canonical request against the entire chain, then spends every counter. */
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
    const chain: RestAuthority[] = [this];
    for (let parent = this.parent; parent; parent = parent.parent) {
      chain.push(parent);
    }
    for (const grant of chain) {
      if (grant.revoked) return refuse("resource-revoked");
      if (at > grant.expiresAt) return refuse("resource-budget lifetime");
    }
    if (!input.ok) return refuse(input.reason);
    const raw = input.request;
    if (
      Object.keys(raw).some((key) =>
        ![
          "target",
          "path",
          "query",
          "headers",
          "method",
          "body",
          "bodyBytes",
        ].includes(key)
      ) ||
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
      )
    ) {
      return refuse("resource-request-shape");
    }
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
    for (const grant of chain) {
      if (!withinBase(grant.policy.base, url.url)) {
        return refuse("resource-escaped-root");
      }
      if (!grant.policy.methods.includes(method)) {
        return refuse("resource-method-forbidden");
      }
      if (size > grant.policy.requestBytes) {
        return refuse("resource-budget request-size");
      }
      const headers = requestHeaders(grant.policy, raw.headers);
      if (!headers.ok) return refuse(headers.reason);
      if (grant.sent >= grant.policy.requests) {
        return refuse("resource-budget requests");
      }
    }
    const checked = requestHeaders(this.policy, raw.headers);
    if (!checked.ok) return refuse(checked.reason);
    for (const grant of chain) grant.sent++;
    return {
      ok: true,
      stub,
      request: {
        ...(raw.target === undefined
          ? {}
          : isRestEffect(method)
          ? { discardBody: true }
          : { follow: true }),
        url: url.url,
        method,
        body: raw.body,
        ...(raw.bodyBytes === undefined ? {} : { bodyBytes: raw.bodyBytes }),
        headers: checked.headers,
        timeoutMs: Math.min(...chain.map((grant) => grant.policy.timeoutMs)),
        responseBytes: Math.min(
          ...chain.map((grant) => grant.policy.responseBytes),
        ),
      },
    };
  }
}
