/**
 * The cookie jar a `cookie` REST credential keeps in its worker.
 *
 * It follows RFC 6265's storage and retrieval rules for the attributes that
 * scope a cookie: Domain (§5.2.3, host-only without it), Path (§5.1.4 path
 * match, §5.1.4 default path), Max-Age and Expires (§5.2.1–2, checked when the
 * cookie is sent, not only when it is set) and Secure (§5.4). Cookies are
 * keyed by name, domain and path, so same-name cookies at distinct paths stay
 * apart. Nothing here reaches HC or evidence.
 *
 * @module
 */

interface Cookie {
  readonly name: string;
  readonly value: string;
  readonly domain: string;
  readonly hostOnly: boolean;
  readonly path: string;
  readonly secure: boolean;
  /** Epoch milliseconds, or infinity for a session cookie. */
  readonly expiresAt: number;
  readonly order: number;
}

/** The default path of a request URL (RFC 6265 §5.1.4). */
const defaultPath = (url: URL): string => {
  const path = url.pathname;
  if (!path.startsWith("/") || path.lastIndexOf("/") === 0) return "/";
  return path.slice(0, path.lastIndexOf("/"));
};

/** Whether a request path matches a cookie path (RFC 6265 §5.1.4). */
const pathMatches = (requestPath: string, cookiePath: string): boolean =>
  requestPath === cookiePath ||
  (requestPath.startsWith(cookiePath) &&
    (cookiePath.endsWith("/") || requestPath[cookiePath.length] === "/"));

/** Whether a host matches a cookie domain (RFC 6265 §5.1.3). */
const domainMatches = (host: string, domain: string): boolean =>
  host === domain ||
  (host.endsWith(`.${domain}`) && !/^[\d.]+$|^\[/.test(host));

/** A root's cookies, scoped as RFC 6265 scopes them. */
export class CookieJar {
  readonly #cookies = new Map<string, Cookie>();
  #order = 0;

  public constructor(private readonly now: () => number = Date.now) {}

  /**
   * Seeds session cookies from a `name=value; ...` credential, host-only for
   * the grant's base and valid on every path.
   */
  public seed(base: string, cookies: string): void {
    const host = new URL(base).hostname;
    for (const pair of cookies.split(";")) {
      const equals = pair.indexOf("=");
      if (equals <= 0) continue;
      this.#put({
        name: pair.slice(0, equals).trim(),
        value: pair.slice(equals + 1).trim(),
        domain: host,
        hostOnly: true,
        path: "/",
        secure: false,
        expiresAt: Number.POSITIVE_INFINITY,
        order: this.#order++,
      });
    }
  }

  /** Stores each `set-cookie` a response to `url` sent (RFC 6265 §5.3). */
  public keep(url: string, setCookies: readonly string[]): void {
    const request = new URL(url);
    const host = request.hostname;
    for (const line of setCookies) {
      const [pair, ...attributes] = line.split(";");
      const equals = pair.indexOf("=");
      if (equals <= 0) continue;
      let domain = "";
      let path = "";
      let secure = false;
      let maxAge: number | undefined;
      let expires: number | undefined;
      for (const attribute of attributes) {
        const split = attribute.indexOf("=");
        const key = (split < 0 ? attribute : attribute.slice(0, split)).trim()
          .toLowerCase();
        const setting = split < 0 ? "" : attribute.slice(split + 1).trim();
        if (key === "domain") domain = setting.replace(/^\./, "").toLowerCase();
        else if (key === "path" && setting.startsWith("/")) path = setting;
        else if (key === "secure") secure = true;
        else if (key === "max-age" && /^-?\d+$/.test(setting)) {
          maxAge = Number(setting);
        } else if (key === "expires" && !Number.isNaN(Date.parse(setting))) {
          expires = Date.parse(setting);
        }
      }
      // A Domain the request host does not match is refused, not widened.
      if (domain !== "" && !domainMatches(host, domain)) continue;
      const expiresAt = maxAge !== undefined
        ? maxAge <= 0 ? Number.NEGATIVE_INFINITY : this.now() + maxAge * 1000
        : expires ?? Number.POSITIVE_INFINITY;
      this.#put({
        name: pair.slice(0, equals).trim(),
        value: pair.slice(equals + 1).trim(),
        domain: domain === "" ? host : domain,
        hostOnly: domain === "",
        path: path === "" ? defaultPath(request) : path,
        secure,
        expiresAt,
        order: this.#order++,
      });
    }
  }

  /**
   * The `cookie` header value for a request to `url`, or undefined when no
   * live cookie applies: longer paths first, then older cookies (§5.4).
   */
  public header(url: string): string | undefined {
    const request = new URL(url);
    const host = request.hostname;
    const now = this.now();
    const sent: Cookie[] = [];
    for (const [key, cookie] of this.#cookies) {
      if (cookie.expiresAt <= now) {
        this.#cookies.delete(key);
        continue;
      }
      if (
        (cookie.hostOnly ? host === cookie.domain : domainMatches(
          host,
          cookie.domain,
        )) &&
        pathMatches(request.pathname, cookie.path) &&
        (!cookie.secure || request.protocol === "https:")
      ) sent.push(cookie);
    }
    if (sent.length === 0) return undefined;
    sent.sort((a, b) => b.path.length - a.path.length || a.order - b.order);
    return sent.map((cookie) => `${cookie.name}=${cookie.value}`).join("; ");
  }

  /**
   * Every cookie the jar holds that has a value, each as the `name=value`
   * pair a `cookie` header sends it in, for whoever must keep them out of
   * what it releases. One with no value keeps nothing secret, and its pair,
   * `name=`, would match wherever that name is given any value.
   */
  public pairs(): string[] {
    return [...this.#cookies.values()]
      .filter((cookie) => cookie.value !== "")
      .map((cookie) => `${cookie.name}=${cookie.value}`);
  }

  #put(cookie: Cookie): void {
    const key = `${cookie.name}\u0000${cookie.domain}\u0000${cookie.path}`;
    const existing = this.#cookies.get(key);
    this.#cookies.delete(key);
    // An already expired cookie removes the one it names (RFC 6265 §5.3).
    if (cookie.expiresAt <= this.now()) return;
    this.#cookies.set(key, {
      ...cookie,
      order: existing?.order ?? cookie.order,
    });
  }
}
