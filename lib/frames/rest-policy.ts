/**
 * The REST resource's policy, as pure functions over plain data.
 *
 * This module validates policies, URLs and headers without touching a Frame or
 * a host. rest-authority.ts combines these decisions with shared grant state.
 * Live enforcement runs in the transport worker, independently of main-side
 * diagnostics, so an evaluator-side defect cannot widen the outgoing request.
 *
 * Methods and UTF-8 bodies are bounded by the grant. Programs cannot supply
 * credentials: authorization, cookie, host and proxy headers are always refused.
 * The accepted design is in spec/a20-rest-resource/08-Codex-accepted-design-and-implementation.md.
 *
 * @module
 */
import {
  decomposeReference,
  normalizeReference,
  normalizeReferencePath,
} from "./resource-reference.ts";
/** A refusal, naming its reason in the `$!.…` vocabulary without the sigil. */
export type RestRefusal = { readonly ok: false; readonly reason: string };
/** The default request method. */
export const REST_METHOD = "GET";
/** Request headers a program may set on any grant. */
export const DEFAULT_REQUEST_HEADERS: readonly string[] = Object.freeze([
  "accept",
  "accept-language",
  "if-none-match",
  "if-modified-since",
  "content-type",
  "if-match",
]);
/** Response headers a program may see from any grant. */
export const DEFAULT_RESPONSE_HEADERS: readonly string[] = Object.freeze([
  "content-type",
  "content-length",
  "etag",
  "last-modified",
  "link",
  "location",
  "retry-after",
]);
/**
 * Whether no grant may let a program set this request header.
 *
 * These are the headers that carry or replace a credential, or redirect the
 * request to another host, so allowing one would let a program bring authority
 * the grant does not hold.
 */
export const isForbiddenRequestHeader = (name: string): boolean => {
  const folded = name.toLowerCase();
  return folded === "authorization" || folded === "x-api-key" ||
    folded === "cookie" ||
    folded === "host" || folded.startsWith("proxy-");
};
/** What a harness writes to construct a grant, before it is checked. */
export interface RestGrantSpec {
  /** The base URI a literal must equal, trailing slash included. */
  readonly base: string;
  /** Allowed HTTP methods; public GET only when omitted. */
  readonly methods?: readonly string[];
  /** Maximum UTF-8 body size; no body bytes when omitted. */
  readonly requestBytes?: number;
  /** How many requests the grant may send in its lifetime. */
  readonly requests: number;
  /** How many response body bytes one request may receive. */
  readonly responseBytes: number;
  /** How long one request may take, in milliseconds. */
  readonly timeoutMs: number;
  /** How long the grant lasts from construction, in milliseconds. */
  readonly lifetimeMs: number;
  /** Request headers this grant adds to the default allowlist. */
  readonly requestHeaders?: readonly string[];
  /** Response headers this grant adds to the default allowlist. */
  readonly responseHeaders?: readonly string[];
  /**
   * Query names that carry the grant's credential, which the worker adds and
   * a program may not send (a20 record 19d, decision 10). Set by the harness
   * from a `query` credential; never from HC.
   */
  readonly reservedQuery?: readonly string[];
  /** The content type a `|` write sends; `text/plain; charset=utf-8` if unset. */
  readonly textType?: string;
  /**
   * The content type a `||` write sends;
   * `application/x-www-form-urlencoded` if unset.
   */
  readonly formType?: string;
}
/** A checked grant: a canonical base, its budgets and its allowlists. */
export interface RestGrantPolicy {
  readonly base: string;
  readonly methods: readonly string[];
  readonly requestBytes: number;
  readonly requests: number;
  readonly responseBytes: number;
  readonly timeoutMs: number;
  readonly lifetimeMs: number;
  readonly requestHeaders: readonly string[];
  readonly responseHeaders: readonly string[];
  /** Reserved credential query names, case-folded. */
  readonly reservedQuery: readonly string[];
  /** The content types `|` and `||` writes send (a20 record 20d). */
  readonly textType: string;
  readonly formType: string;
}
/** Hosts a grant may name over plain `http`, because they never leave the machine. */
const LOOPBACK_HOSTS = new Set(["127.0.0.1", "localhost", "[::1]"]);
/** A budget is a whole, non-negative count. */
const isBudget = (value: unknown): value is number =>
  typeof value === "number" && Number.isSafeInteger(value) && value >= 0;
/** A header name is an RFC 9110 token. */
const HEADER_NAME = /^[!#$%&'*+.^_`|~0-9A-Za-z-]+$/;
/**
 * Checks a grant and returns its canonical policy, or throws.
 *
 * A grant that fails is a harness defect rather than a program's refusal, so
 * this throws, as `ResourceMapStore` does for a bad key. The base must already
 * be canonical (`new URL(base).href === base`), so the string a literal is
 * compared with is the one the harness wrote.
 *
 * The checks run in a fixed order, and the first fault is the one reported:
 * the base, the budgets, the methods, the reserved query names, the content
 * types, the body budget, and then each header allowlist.
 *
 * @param spec The grant as the harness wrote it.
 * @returns The frozen policy both transports enforce.
 */
export function restGrantPolicy(spec: RestGrantSpec): RestGrantPolicy {
  const base = spec.base;
  checkBase(base);
  checkBudgets(spec);
  const methods = grantMethods(spec);
  const reserved = reservedNames(spec);
  checkContentTypes(spec);
  if (!isBudget(spec.requestBytes ?? 0)) {
    throw new TypeError(
      `REST grant requestBytes must be a whole count: ${base}`,
    );
  }
  return Object.freeze({
    base,
    methods: Object.freeze([...new Set(methods)]),
    requestBytes: spec.requestBytes ?? 0,
    requests: spec.requests,
    responseBytes: spec.responseBytes,
    timeoutMs: spec.timeoutMs,
    lifetimeMs: spec.lifetimeMs,
    requestHeaders: allowlist(
      DEFAULT_REQUEST_HEADERS,
      spec.requestHeaders,
      base,
      true,
    ),
    responseHeaders: allowlist(
      DEFAULT_RESPONSE_HEADERS,
      spec.responseHeaders,
      base,
      false,
    ),
    reservedQuery: Object.freeze(
      [...new Set(reserved.map((name) => name.toLowerCase()))].sort(),
    ),
    textType: spec.textType ?? "text/plain; charset=utf-8",
    formType: spec.formType ?? "application/x-www-form-urlencoded",
  });
}
/**
 * Checks a grant's base: a canonical URL, https or http on loopback, with no
 * userinfo, query or fragment, ending in a slash. Throws at the first fault.
 */
function checkBase(base: string): void {
  let url: URL;
  try {
    url = new URL(base);
  } catch {
    throw new TypeError(`REST grant base is not a URL: ${base}`);
  }
  if (url.href !== base) {
    throw new TypeError(
      `REST grant base must be canonical: ${base} (canonical: ${url.href})`,
    );
  }
  const loopback = url.protocol === "http:" &&
    LOOPBACK_HOSTS.has(url.hostname);
  if (url.protocol !== "https:" && !loopback) {
    throw new TypeError(
      `REST grant base must be https, or http on loopback: ${base}`,
    );
  }
  if (url.username !== "" || url.password !== "") {
    throw new TypeError(`REST grant base must not hold userinfo: ${base}`);
  }
  if (url.search !== "" || url.hash !== "") {
    throw new TypeError(`REST grant base must not hold a query: ${base}`);
  }
  if (!url.pathname.endsWith("/")) {
    throw new TypeError(`REST grant base must end with a slash: ${base}`);
  }
}
/**
 * Checks the budgets every grant states: the two counts, then the two
 * durations, which must also be positive.
 */
function checkBudgets(spec: RestGrantSpec): void {
  for (const key of ["requests", "responseBytes"] as const) {
    if (!isBudget(spec[key])) {
      throw new TypeError(
        `REST grant ${key} must be a whole count: ${spec.base}`,
      );
    }
  }
  for (const key of ["timeoutMs", "lifetimeMs"] as const) {
    if (!isBudget(spec[key]) || spec[key] === 0) {
      throw new TypeError(`REST grant ${key} must be positive: ${spec.base}`);
    }
  }
}
/** The methods a grant allows, checked: public `GET` alone when it names none. */
function grantMethods(spec: RestGrantSpec): readonly string[] {
  const methods = spec.methods ?? [REST_METHOD];
  if (
    !Array.isArray(methods) ||
    methods.some((method) =>
      !["GET", "HEAD", "POST", "PUT", "PATCH", "DELETE"].includes(method)
    )
  ) throw new TypeError(`REST grant methods are invalid: ${spec.base}`);
  return methods;
}
/** A grant's reserved query names as the harness wrote them, checked. */
function reservedNames(spec: RestGrantSpec): readonly string[] {
  const reserved = spec.reservedQuery ?? [];
  if (
    !Array.isArray(reserved) ||
    reserved.some((name) => typeof name !== "string" || !QUERY_NAME.test(name))
  ) throw new TypeError(`REST grant reservedQuery is invalid: ${spec.base}`);
  return reserved;
}
/**
 * Checks the content types a write sends: what `formType` may name, and then
 * that each type is a value `fetch` can send.
 */
function checkContentTypes(spec: RestGrantSpec): void {
  const form = typeof spec.formType === "string"
    ? parseMediaType(spec.formType)
    : undefined;
  const formCharset = form?.parameters.get("charset")?.toLowerCase();
  if (
    form !== undefined &&
    (form.type !== "application/x-www-form-urlencoded" ||
      (formCharset !== undefined && formCharset !== "utf-8"))
  ) {
    // `||` serializes with URLSearchParams, which always writes UTF-8, so
    // only that encoding, and no other charset, describes the bytes.
    throw new TypeError(
      `REST grant formType must be application/x-www-form-urlencoded, in UTF-8: ${spec.base}`,
    );
  }
  for (const type of [spec.textType, spec.formType]) {
    if (
      type !== undefined &&
      (typeof type !== "string" || type === "" || !SENDABLE_VALUE.test(type))
    ) {
      throw new TypeError(`REST grant content type is invalid: ${spec.base}`);
    }
  }
}
/** A header value `fetch` can send: printable Latin-1, no control characters. */
const SENDABLE_VALUE = /^[\u0020-\u007e\u0080-\u00ff]+$/;
/** A query name a credential may occupy: no separators or spaces. */
const QUERY_NAME = /^[^\s&=#?%]+$/;
/**
 * Whether a URL sends any of the reserved credential query names. Names are
 * compared decoded and case-folded, so `API_KEY` and `api%5Fkey` are caught.
 *
 * @param url A canonical URL.
 * @param reserved Reserved names, case-folded.
 */
export function sendsReservedQuery(
  url: string,
  reserved: readonly string[],
): boolean {
  if (reserved.length === 0) return false;
  for (const name of new URL(url).searchParams.keys()) {
    if (reserved.includes(name.toLowerCase())) return true;
  }
  return false;
}
/**
 * A URL with the reserved credential query names removed, for a redirect hop
 * or a refused request whose URL carries one, and for a `location` the worker
 * releases: evidence and HC never see it, and the worker adds the credential
 * again when it sends. Works on an absolute or relative URL.
 *
 * @param url A canonical URL.
 * @param reserved Reserved names, case-folded.
 */
export function withoutReservedQuery(
  url: string,
  reserved: readonly string[],
): string {
  if (reserved.length === 0) return url;
  // Edits the raw query, so every other pair keeps its exact encoding
  // (`%20`, `+`, `~`) and order, which evidence and SigV4 both depend on.
  const hash = url.indexOf("#");
  const fragment = hash < 0 ? "" : url.slice(hash);
  const head = hash < 0 ? url : url.slice(0, hash);
  const mark = head.indexOf("?");
  if (mark < 0) return url;
  const kept = head.slice(mark + 1).split("&").filter((pair) => {
    const name = pair.split("=")[0].replace(/\+/g, " ");
    let decoded = name;
    try {
      decoded = decodeURIComponent(name);
    } catch { /* a malformed name is compared as written */ }
    return !reserved.includes(decoded.toLowerCase());
  });
  return head.slice(0, mark) + (kept.length > 0 ? `?${kept.join("&")}` : "") +
    fragment;
}
/** The default allowlist plus a grant's additions, case-folded and checked. */
function allowlist(
  defaults: readonly string[],
  added: readonly string[] | undefined,
  base: string,
  request: boolean,
): readonly string[] {
  const names = new Set(defaults);
  for (const name of added ?? []) {
    if (typeof name !== "string" || !HEADER_NAME.test(name)) {
      throw new TypeError(`REST grant header is not a header name: ${base}`);
    }
    if (request && isForbiddenRequestHeader(name)) {
      throw new TypeError(
        `REST grant may not allow the ${name.toLowerCase()} header: ${base}`,
      );
    }
    names.add(name.toLowerCase());
  }
  return Object.freeze([...names].sort());
}
/**
 * Whether a written resource literal names this grant, for application.
 *
 * A read selects its grant by containment instead (`readTarget`, then
 * `withinBase`). For application, identity is the URI, spelled exactly: the literal as the program wrote it
 * must equal the canonical base, trailing slash included. A spelling that only
 * normalizes to the base (`'https://API.github.com:443/…/'`, `'…/x/../'`) is
 * not the grant, so a grep for the base finds every use of it and the program
 * stays the manifest. A sub-path of a grant is not the grant either.
 *
 * @param base A canonical grant base.
 * @param literal The literal as the program wrote it, without its quotes.
 */
export function namesGrant(base: string, literal: string): boolean {
  return literal === base;
}
/**
 * Whether a request URL is still the grant's base or below it.
 *
 * This is the re-verification both transports run before any byte moves: the
 * same origin, no userinfo, no fragment, a pathname that starts with the base's
 * pathname (or is the base without its trailing slash), and no encoded
 * separator a server might decode back into a path step.
 *
 * @param base A canonical grant base.
 * @param candidate The URL about to be sent.
 */
export function withinBase(base: string, candidate: string): boolean {
  let root: URL;
  let url: URL;
  try {
    root = new URL(base);
    url = new URL(candidate);
  } catch {
    return false;
  }
  if (url.href !== candidate) return false;
  if (url.origin !== root.origin) return false;
  if (url.username !== "" || url.password !== "" || url.hash !== "") {
    return false;
  }
  if (/%(2f|5c|2e)/i.test(url.pathname) || url.pathname.includes("\\")) {
    return false;
  }
  return url.pathname === root.pathname.slice(0, -1) ||
    url.pathname.startsWith(root.pathname);
}
/**
 * Builds the URL one request sends, then re-verifies it.
 *
 * The path is normalized by the root plane's own rule, so every refusal it
 * makes (`resource-parent-escape`, `resource-encoded-separator`, …) applies
 * unchanged, and a path that names a scheme, an authority, a query or a
 * fragment is refused. Each decoded segment is then re-encoded on its own, so a
 * decoded `?` or `#` stays a path character. The query is encoded by
 * `URLSearchParams`; there is no raw query string.
 *
 * @param base A canonical grant base.
 * @param path The relative path the program asked for, or undefined.
 * @param query The query pairs, in the order the program wrote them.
 */
export function requestUrl(
  base: string,
  path: string | undefined,
  query: readonly (readonly [string, string])[],
): { readonly ok: true; readonly url: string } | RestRefusal {
  const normal = normalizeReference(path ?? "");
  if (!normal.ok) return normal;
  const encoded = normal.path === ""
    ? ""
    : normal.path.split("/").map(encodeURIComponent).join("/");
  // Normalization drops a trailing slash, but some servers tell `/x/` from
  // `/x`, so a path that resolves to one keeps it: a final `/`, or a final `.`
  // segment, which RFC 3986 §5.2.4 resolves to a trailing slash. Only an
  // absent or empty path requests the base without its slash.
  const written = path ?? "";
  const slash = written.endsWith("/") || written === "." ||
      written.endsWith("/.")
    ? "/"
    : "";
  const target = encoded === "" && slash === ""
    ? base.slice(0, -1)
    : base + (encoded === "" ? "" : encoded + slash);
  let url: URL;
  try {
    url = new URL(target);
  } catch {
    return { ok: false, reason: "resource-escaped-root" };
  }
  if (query.length > 0) {
    url.search = new URLSearchParams(
      query.map(([key, value]): [string, string] => [key, value]),
    ).toString();
  }
  return withinBase(base, url.href)
    ? { ok: true, url: url.href }
    : { ok: false, reason: "resource-escaped-root" };
}
/**
 * The URL a read sends for a literal, checked as written (a20 record 19d).
 *
 * A read sends the target the literal names, path and query included, rather
 * than rebuilding it from parts. The spelling is checked before `URL` parsing
 * can erase it: a dot segment (`.` or `..`), a backslash, an encoded `.`, `/`
 * or `\`, a malformed escape (in the path or the query) and a control
 * character are each refused with the
 * root-relative path rule's reason, so no traversal is resolved on the way to
 * a grant. Userinfo is a credential and is refused as `resource-escaped-root`.
 * The fragment is stripped and never sent. What remains is the canonical URL,
 * so host case and an explicit default port name the same origin and send the
 * same request.
 *
 * Grant-independent: the caller selects a grant with `withinBase`, and the live
 * worker runs this again on the canonical URL before it sends.
 *
 * @param literal The resource literal as the program wrote it.
 * @returns The canonical URL to send, or the refusal.
 */
export function readTarget(
  literal: string,
): { readonly ok: true; readonly url: string } | RestRefusal {
  const hash = literal.indexOf("#");
  const written = hash < 0 ? literal : literal.slice(0, hash);
  const parts = decomposeReference(written);
  if (parts.scheme === undefined || parts.authority === undefined) {
    return { ok: false, reason: "resource-unbound" };
  }
  if (parts.authority.includes("@")) {
    return { ok: false, reason: "resource-escaped-root" };
  }
  const path = parts.path ?? "";
  if (path.split("/").some((segment) => segment === "." || segment === "..")) {
    return { ok: false, reason: "resource-parent-escape" };
  }
  const checked = normalizeReferencePath(path);
  if (!checked.ok) return checked;
  const query = parts.query ?? "";
  // deno-lint-ignore no-control-regex
  if (/[\u0000-\u001f\u007f]/.test(query)) {
    return { ok: false, reason: "resource-control-character" };
  }
  // `URL` keeps a malformed escape in a query as written, so it would reach
  // the server; refuse it, as the path rule does, without reserializing.
  if (/%(?![0-9A-Fa-f]{2})/.test(query)) {
    return { ok: false, reason: "resource-invalid-encoding" };
  }
  let url: URL;
  try {
    url = new URL(written);
  } catch {
    return { ok: false, reason: "resource-unbound" };
  }
  url.hash = "";
  return { ok: true, url: url.href };
}
/**
 * Checks the headers a program asked to send, case-folding their names.
 *
 * A name outside the grant's allowlist, any forbidden name, a name written
 * twice (so the answer never depends on key order), and a value `fetch` could
 * not send (a control character, which could split one header into two, or a
 * character above U+00FF, which is not a ByteString) all answer
 * `resource-header-forbidden`. Refusing here keeps the simulated and live
 * transports in agreement and spends no request on one that cannot be sent.
 *
 * @param policy The grant whose allowlist applies.
 * @param headers The header pairs the program wrote.
 */
export function requestHeaders(
  policy: Pick<RestGrantPolicy, "requestHeaders">,
  headers: readonly (readonly [string, string])[],
):
  | { readonly ok: true; readonly headers: Readonly<Record<string, string>> }
  | RestRefusal {
  const checked: Record<string, string> = {};
  for (const [name, value] of headers) {
    const folded = name.toLowerCase();
    if (
      isForbiddenRequestHeader(folded) ||
      !policy.requestHeaders.includes(folded) ||
      Object.hasOwn(checked, folded) ||
      // deno-lint-ignore no-control-regex
      /[\u0000-\u001f\u007f]|[^\u0000-\u00ff]/.test(value)
    ) {
      return { ok: false, reason: "resource-header-forbidden" };
    }
    checked[folded] = value;
  }
  return { ok: true, headers: checked };
}
/**
 * The response headers a program may see, case-folded, the rest dropped.
 *
 * @param policy The grant whose allowlist applies.
 * @param headers The headers the transport received.
 */
export function responseHeaders(
  policy: Pick<RestGrantPolicy, "responseHeaders">,
  headers: Iterable<readonly [string, string]>,
): Record<string, string> {
  const kept: Record<string, string> = {};
  for (const [name, value] of headers) {
    const folded = name.toLowerCase();
    if (policy.responseHeaders.includes(folded)) kept[folded] = value;
  }
  return kept;
}
/** Parsed request data, containing no authority or transport limits. */
export interface RestRequest {
  /**
   * A read's whole target, the canonical URL from `readTarget`. Only a pipe
   * read sets it, never a request record, and then path and query are absent.
   */
  readonly target?: string;
  readonly path?: string;
  readonly query: readonly (readonly [string, string])[];
  readonly headers: readonly (readonly [string, string])[];
  readonly method?: string;
  readonly body?: string;
  /** A binary body, from a write fold only; never with `body`. */
  readonly bodyBytes?: Uint8Array;
}
/** Request parsing result. */
export type RestInput =
  | { readonly ok: true; readonly request: RestRequest }
  | RestRefusal;
/**
 * The charset a response body is decoded from, or undefined when the body is
 * binary and read as one `\nn\` bytestring (a20 record 19d, decision 7).
 *
 * Any type that declares a charset the WHATWG Encoding Standard can decode
 * (`utf-8`, `iso-8859-1`, `shift_jis`, …) is text in that charset, and is
 * translated to UTF-8 characters, whatever the type: the declared charset
 * wins, so `image/png; charset=shift_jis` is text. The Encoding Standard
 * decodes `iso-8859-1`, `latin1` and `us-ascii` as windows-1252, so bytes
 * 0x80–0x9f become `€`, `‚`, … rather than C1 controls. `text/*` and JSON
 * types (`application/json`, `…+json`) without a charset are UTF-8. A charset
 * no decoder knows leaves the body binary, and so does no `content-type`:
 * RFC 9110 §8.3 lets a recipient assume `application/octet-stream`, and
 * nothing is sniffed.
 *
 * @param contentType The response's `content-type`, if it sent one.
 * @returns The charset label, lower-cased, or undefined for binary.
 */
export function textCharset(
  contentType: string | undefined,
): string | undefined {
  if (contentType === undefined) return undefined;
  const { type, parameters } = parseMediaType(contentType);
  const charset = parameters.get("charset")?.trim().toLowerCase();
  if (charset !== undefined) {
    try {
      new TextDecoder(charset);
      return charset;
    } catch {
      return undefined;
    }
  }
  return type.startsWith("text/") || type === "application/json" ||
      (type.startsWith("application/") && type.endsWith("+json"))
    ? "utf-8"
    : undefined;
}
/** Whether a response body is text rather than binary (`textCharset`). */
export const isTextType = (contentType: string | undefined): boolean =>
  textCharset(contentType) !== undefined;
/**
 * A media type's essence and parameters (RFC 9110 §5.6.6, §8.3.1). A
 * parameter value may be a quoted string, whose `;` and `=` are text and whose
 * `\` escapes the next character, so a quoted extension cannot be read as a
 * `charset`. The first occurrence of a parameter name wins.
 *
 * @param value A `content-type` value.
 */
export function parseMediaType(value: string): {
  readonly type: string;
  readonly parameters: ReadonlyMap<string, string>;
} {
  const end = value.indexOf(";");
  const type = (end < 0 ? value : value.slice(0, end)).trim().toLowerCase();
  const parameters = new Map<string, string>();
  let at = end < 0 ? value.length : end + 1;
  while (at < value.length) {
    const equals = value.indexOf("=", at);
    const semicolon = value.indexOf(";", at);
    if (equals < 0 || (semicolon >= 0 && semicolon < equals)) {
      at = semicolon < 0 ? value.length : semicolon + 1;
      continue;
    }
    const name = value.slice(at, equals).trim().toLowerCase();
    let parameter = "";
    let next = equals + 1;
    while (next < value.length && value[next] === " ") next++;
    if (value[next] === '"') {
      for (next++; next < value.length && value[next] !== '"'; next++) {
        if (value[next] === "\\") next++;
        parameter += value[next] ?? "";
      }
      const close = value.indexOf(";", next);
      at = close < 0 ? value.length : close + 1;
    } else {
      const close = value.indexOf(";", next);
      parameter = value.slice(next, close < 0 ? value.length : close).trim();
      at = close < 0 ? value.length : close + 1;
    }
    if (name !== "" && !parameters.has(name)) parameters.set(name, parameter);
  }
  return { type, parameters };
}
/** The redirect statuses a read follows, keeping its `GET`. */
export const REDIRECT_STATUSES: ReadonlySet<number> = new Set([
  301,
  302,
  303,
  307,
  308,
]);
/** How many redirects one read follows before it answers the last status. */
export const MAX_REDIRECTS = 5;
/**
 * Where a read's response redirects it, if anywhere (a20 record 19d,
 * decision 4).
 *
 * A status outside `REDIRECT_STATUSES` is no redirect. A redirect with no
 * `location`, or one that does not resolve against the current URL, answers
 * `resource-status <code>` with the status received. A resolved location is
 * checked by `readTarget` like a literal, so it cannot carry userinfo or an
 * encoded separator; the caller then checks it against the grant chain before
 * anything is sent.
 *
 * @param current The URL the response came from.
 * @param status The response status.
 * @param location The response's `location` header, if any.
 */
export function redirectTarget(
  current: string,
  status: number,
  location: string | undefined,
): { readonly ok: true; readonly url: string } | RestRefusal | undefined {
  if (!REDIRECT_STATUSES.has(status)) return undefined;
  const unresolved: RestRefusal = {
    ok: false,
    reason: `resource-status ${status}`,
  };
  if (location === undefined || location === "") return unresolved;
  let url: URL;
  try {
    url = new URL(location, current);
  } catch {
    return unresolved;
  }
  return readTarget(url.href);
}
/** Whether a method needs an intent and completion record. */
export const isRestEffect = (method: string): boolean =>
  method !== "GET" && method !== "HEAD";

/** A verified request as a transport receives it. */
export interface RestOutgoing {
  /** A binary body, sent as is; never with `body`. */
  readonly bodyBytes?: Uint8Array;
  /** Whether redirects are followed: true for a pipe read's target only. */
  readonly follow?: boolean;
  /**
   * Whether the response body is discarded once its status arrives: true for
   * a fold write, whose result is decided by the status alone (20d).
   */
  readonly discardBody?: boolean;
  readonly method?: string;
  readonly body?: string;
  /** The URL, already built and re-verified by `requestUrl`. */
  readonly url: string;
  /** The checked request headers, names case-folded. */
  readonly headers: Readonly<Record<string, string>>;
  /** The grant's per-request timeout. */
  readonly timeoutMs: number;
  /** The grant's per-request response body budget. */
  readonly responseBytes: number;
}
/** What a transport answers for one request. */
export type RestTransportResult =
  | {
    readonly ok: true;
    readonly status: number;
    readonly headers: Readonly<Record<string, string>>;
    /** The body decoded as UTF-8 with replacement, for a response record. */
    readonly body: string;
    /** The body as received. */
    readonly bytes: Uint8Array;
    /** How long the send took, when the transport simulates time. */
    readonly elapsedMs?: number;
  }
  | RestRefusal;
/**
 * One evidence record, written for every application, sent or refused.
 *
 * Records contain no request header values or bodies. Effect records carry a
 * request ID joining intent and completion; credentials stay in the worker.
 */
export interface RestEvidence {
  /** Present on effect records, counted before dispatch. */
  readonly requestBytes?: number;
  readonly requestId?: string;
  readonly phase?: "intent" | "completion";
  readonly ancestry?: readonly string[];
  /** The grant the application went through, or null for no grant. */
  readonly grant: string | null;
  /** When the application was decided, as an ISO 8601 instant. */
  readonly at: string;
  /** The verified HTTP method. */
  readonly method: string;
  /** The URL sent, or null when the refusal came before one existed. */
  readonly url: string | null;
  /** `sent` once the transport was called, `refused` before. */
  readonly outcome: "sent" | "refused";
  /** The response status, or null when none arrived. */
  readonly status: number | null;
  /** Response body bytes received. */
  readonly responseBytes: number;
  /** The refusal reason, or null when the response was released. */
  readonly refusal: string | null;
}
/** The evidence fields known before a transport is called. */
export type RestEvidenceStub = Pick<
  RestEvidence,
  "grant" | "at" | "method" | "url" | "requestId" | "requestBytes" | "ancestry"
>;
/** Where a transport appends evidence; an append that fails answers false. */
export interface RestEvidenceSink {
  append(record: RestEvidence): boolean;
}
/**
 * One way to send a verified request.
 *
 * A transport is reachable only from `RestGrant`, after the policy above has
 * passed, and it re-verifies the URL against its own copy of the grant. It
 * appends the evidence for a sent request itself, before it releases the
 * response, and answers `resource-evidence` with the response discarded when
 * the append fails.
 */
export interface RestTransport {
  /** Live transports own final policy and state in their worker. */
  authorize?(grant: string, input: RestInput): RestTransportResult;
  /** Reads the authoritative request count for a live grant. */
  requestsSent?(grant: string): number;
  /** Revocation forwarded to the enforcement owner. */
  revoke?(grant: string): void;
  /** This transport's identity, for a harness or a test, never for a program. */
  describe(): string;
  /** Sends one authorized request and records its evidence. */
  send(request: RestOutgoing, evidence: RestEvidenceStub): RestTransportResult;
  /** Records a refusal decided before sending, through the same channel. */
  record(evidence: RestEvidence): boolean;
}
