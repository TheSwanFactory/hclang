import { expect } from "@std/expect";
import { describe, it } from "@std/testing/bdd";
import {
  DEFAULT_REQUEST_HEADERS,
  isForbiddenRequestHeader,
  isTextType,
  namesGrant,
  readTarget,
  redirectTarget,
  requestHeaders,
  requestUrl,
  responseHeaders,
  restGrantPolicy,
  type RestGrantSpec,
  sendsReservedQuery,
  textCharset,
  withinBase,
  withoutReservedQuery,
} from "../frames.ts";
const BASE = "https://api.github.com/repos/TheSwanFactory/hclang/";
const spec = (overrides: Partial<RestGrantSpec> = {}): RestGrantSpec => ({
  base: BASE,
  requests: 3,
  responseBytes: 100,
  timeoutMs: 1000,
  lifetimeMs: 60_000,
  ...overrides,
});
describe("restGrantPolicy", () => {
  it("accepts a canonical https base and freezes it", () => {
    const policy = restGrantPolicy(spec());
    expect(policy.base).toEqual(BASE);
    expect(Object.isFrozen(policy)).toEqual(true);
    expect(policy.requestHeaders).toEqual([...DEFAULT_REQUEST_HEADERS].sort());
  });
  it("accepts plain http only on loopback", () => {
    expect(restGrantPolicy(spec({ base: "http://127.0.0.1:8080/api/" })).base)
      .toEqual("http://127.0.0.1:8080/api/");
    expect(() => restGrantPolicy(spec({ base: "http://example.com/" })))
      .toThrow("https");
  });
  it("refuses a base that is not canonical, scoped or slash-terminated", () => {
    for (
      const base of [
        "https://API.github.com/repos/",
        "https://api.github.com/repos",
        "https://user:pw@api.github.com/",
        "https://api.github.com/?q=1",
        "https://api.github.com/#f",
        "ftp://api.github.com/",
        "not a url",
      ]
    ) {
      expect(() => restGrantPolicy(spec({ base }))).toThrow();
    }
  });
  it("refuses budgets that are not whole counts", () => {
    expect(() => restGrantPolicy(spec({ requests: -1 }))).toThrow();
    expect(() => restGrantPolicy(spec({ responseBytes: 1.5 }))).toThrow();
    expect(() => restGrantPolicy(spec({ timeoutMs: 0 }))).toThrow();
    expect(() => restGrantPolicy(spec({ lifetimeMs: Number.NaN }))).toThrow();
  });
  it("reports the first fault of several, in a fixed order", () => {
    // Every field is wrong; each repair uncovers the check behind it.
    const faulty: Record<string, unknown> = {
      base: "not a url",
      requests: -1,
      responseBytes: 1.5,
      timeoutMs: 0,
      lifetimeMs: 0,
      methods: ["TRACE"],
      reservedQuery: ["a b"],
      formType: "multipart/form-data",
      textType: "",
      requestBytes: -1,
      requestHeaders: ["authorization"],
      responseHeaders: ["bad name"],
    };
    const repairs: [fault: string, key: string, repaired: unknown][] = [
      ["base is not a URL", "base", "FTP://u:p@h/x?q"],
      ["base must be canonical", "base", "ftp://u:p@h/x?q"],
      ["base must be https", "base", "https://u:p@h/x?q"],
      ["base must not hold userinfo", "base", "https://h/x?q"],
      ["base must not hold a query", "base", "https://h/x"],
      ["base must end with a slash", "base", "https://h/x/"],
      ["requests must be a whole count", "requests", 1],
      ["responseBytes must be a whole count", "responseBytes", 1],
      ["timeoutMs must be positive", "timeoutMs", 1],
      ["lifetimeMs must be positive", "lifetimeMs", 1],
      ["methods are invalid", "methods", ["GET"]],
      ["reservedQuery is invalid", "reservedQuery", ["a"]],
      ["formType must be", "formType", "application/x-www-form-urlencoded"],
      ["content type is invalid", "textType", "text/plain"],
      ["requestBytes must be a whole count", "requestBytes", 1],
      ["may not allow the authorization header", "requestHeaders", ["x-a"]],
      ["header is not a header name", "responseHeaders", ["x-b"]],
    ];
    for (const [fault, key, repaired] of repairs) {
      expect(() => restGrantPolicy(faulty as unknown as RestGrantSpec))
        .toThrow(`REST grant ${fault}`);
      faulty[key] = repaired;
    }
    expect(restGrantPolicy(faulty as unknown as RestGrantSpec).base).toEqual(
      "https://h/x/",
    );
  });
  it("lets no grant allow a credential-bearing or host-changing header", () => {
    for (
      const name of [
        "Authorization",
        "x-api-key",
        "cookie",
        "HOST",
        "proxy-authorization",
      ]
    ) {
      expect(isForbiddenRequestHeader(name)).toEqual(true);
      expect(() => restGrantPolicy(spec({ requestHeaders: [name] })))
        .toThrow("may not allow");
    }
    expect(
      restGrantPolicy(spec({ requestHeaders: ["X-GitHub-Api-Version"] }))
        .requestHeaders,
    ).toContain("x-github-api-version");
  });
});
describe("namesGrant", () => {
  it("is the base spelled exactly", () => {
    expect(namesGrant(BASE, BASE)).toEqual(true);
  });
  it("refuses aliases, sub-paths, parents, other origins and decorations", () => {
    for (
      const literal of [
        "HTTPS://API.GITHUB.COM/repos/TheSwanFactory/hclang/",
        "https://api.github.com:443/repos/TheSwanFactory/hclang/",
        `${BASE}x/../`,
        `${BASE}%2e%2e/hclang/`,
        `${BASE}issues/`,
        "https://api.github.com/repos/TheSwanFactory/hclang",
        "https://api.github.com/repos/TheSwanFactory/",
        "http://api.github.com/repos/TheSwanFactory/hclang/",
        "https://evil.example/repos/TheSwanFactory/hclang/",
        "https://user@api.github.com/repos/TheSwanFactory/hclang/",
        `${BASE}?q=1`,
        `${BASE}#x`,
        "not a url",
      ]
    ) {
      expect(namesGrant(BASE, literal)).toEqual(false);
    }
  });
});
describe("requestUrl", () => {
  const url = (path?: string, query: [string, string][] = []) =>
    requestUrl(BASE, path, query);
  it("builds the base without its slash for an empty path", () => {
    expect(url()).toEqual({
      ok: true,
      url: "https://api.github.com/repos/TheSwanFactory/hclang",
    });
    expect(url("")).toEqual(url());
  });
  it("appends a normalized path and an encoded query", () => {
    expect(url("issues/277", [["state", "open"], ["q", "a b&c"]])).toEqual({
      ok: true,
      url: `${BASE}issues/277?state=open&q=a+b%26c`,
    });
  });
  it("keeps a trailing slash the path was written with", () => {
    expect(url("issues/277/")).toEqual({ ok: true, url: `${BASE}issues/277/` });
    expect(url("issues/./")).toEqual({ ok: true, url: `${BASE}issues/` });
    expect(url("./")).toEqual({ ok: true, url: BASE });
    expect(url(".")).toEqual({ ok: true, url: BASE });
    expect(url("issues/.")).toEqual({ ok: true, url: `${BASE}issues/` });
    expect(url("issues.")).toEqual({ ok: true, url: `${BASE}issues.` });
    expect(url("issues/277")).toEqual({ ok: true, url: `${BASE}issues/277` });
  });
  it("keeps a decoded ? or # inside the path", () => {
    expect(url("a%3Fb%23c")).toEqual({ ok: true, url: `${BASE}a%3Fb%23c` });
  });
  it("refuses every escape the root plane refuses, unchanged", () => {
    const reasons = (path: string) => {
      const answer = url(path);
      return answer.ok ? "ok" : answer.reason;
    };
    expect(reasons("../x")).toEqual("resource-parent-escape");
    expect(reasons("a/../../x")).toEqual("resource-parent-escape");
    expect(reasons("%2e%2e/x")).toEqual("resource-encoded-separator");
    expect(reasons("a%2fb")).toEqual("resource-encoded-separator");
    expect(reasons("a%5cb")).toEqual("resource-encoded-separator");
    expect(reasons("a\\b")).toEqual("resource-alternate-separator");
    expect(reasons("a\nb")).toEqual("resource-control-character");
    expect(reasons("%zz")).toEqual("resource-invalid-encoding");
    expect(reasons("//evil.example/x")).toEqual("resource-authority-unbound");
    expect(reasons("https://evil.example/")).toEqual(
      "resource-scheme-unbound",
    );
    expect(reasons("x?y=1")).toEqual("resource-part-unsupported");
    expect(reasons("x#y")).toEqual("resource-part-unsupported");
  });
});
describe("readTarget", () => {
  const ok = (url: string) => ({ ok: true, url });
  const no = (reason: string) => ({ ok: false, reason });
  it("keeps the path, slash and query as written, and drops the fragment", () => {
    expect(readTarget(`${BASE}issues/277`)).toEqual(ok(`${BASE}issues/277`));
    expect(readTarget(`${BASE}issues/`)).toEqual(ok(`${BASE}issues/`));
    expect(readTarget(BASE.slice(0, -1))).toEqual(ok(BASE.slice(0, -1)));
    expect(readTarget(`${BASE}x?b=2&a=1&b=3&c=%20`)).toEqual(
      ok(`${BASE}x?b=2&a=1&b=3&c=%20`),
    );
    expect(readTarget(`${BASE}x#frag`)).toEqual(ok(`${BASE}x`));
    expect(readTarget(`${BASE}x?q#`)).toEqual(ok(`${BASE}x?q`));
    expect(readTarget("https://api.github.com")).toEqual(
      ok("https://api.github.com/"),
    );
  });
  it("canonicalizes host case and an explicit default port", () => {
    expect(readTarget("https://API.GitHub.com:443/repos/x")).toEqual(
      ok("https://api.github.com/repos/x"),
    );
    expect(readTarget("http://127.0.0.1:80/x")).toEqual(
      ok("http://127.0.0.1/x"),
    );
  });
  it("refuses traversal, separators and credentials before parsing", () => {
    for (
      const [literal, reason] of [
        [`${BASE}../x`, "resource-parent-escape"],
        [`${BASE}x/..`, "resource-parent-escape"],
        [`${BASE}./x`, "resource-parent-escape"],
        [`${BASE}x/.`, "resource-parent-escape"],
        [`${BASE}%2e%2e/x`, "resource-encoded-separator"],
        [`${BASE}a%2fb`, "resource-encoded-separator"],
        [`${BASE}a%5Cb`, "resource-encoded-separator"],
        [`${BASE}a\\b`, "resource-alternate-separator"],
        [`${BASE}a%zz`, "resource-invalid-encoding"],
        [`${BASE}a\u0001`, "resource-control-character"],
        [`${BASE}a?x=\u0001`, "resource-control-character"],
        [`${BASE}a?q=%zz`, "resource-invalid-encoding"],
        [`${BASE}a?q=1&r=%4`, "resource-invalid-encoding"],
        [`${BASE}a?q=%`, "resource-invalid-encoding"],
        ["https://user:pw@api.github.com/x", "resource-escaped-root"],
        ["https://user@api.github.com/x", "resource-escaped-root"],
        ["https:no-authority", "resource-unbound"],
        ["//api.github.com/x", "resource-unbound"],
        ["https://exa mple.com/", "resource-unbound"],
      ]
    ) expect(readTarget(literal)).toEqual(no(reason));
  });
});
describe("redirectTarget", () => {
  const from = `${BASE}a/b`;
  it("resolves the location of a followed status against the current URL", () => {
    for (const status of [301, 302, 303, 307, 308]) {
      expect(redirectTarget(from, status, "../c?x=1#f")).toEqual({
        ok: true,
        url: `${BASE}c?x=1`,
      });
    }
  });
  it("is no redirect for any other status", () => {
    for (const status of [200, 300, 304, 305, 404]) {
      expect(redirectTarget(from, status, `${BASE}c`)).toBeUndefined();
    }
  });
  it("answers the status for a missing or unresolvable location", () => {
    for (const location of [undefined, "", "http://["]) {
      expect(redirectTarget(from, 302, location)).toEqual({
        ok: false,
        reason: "resource-status 302",
      });
    }
  });
  it("checks the resolved location like a literal", () => {
    expect(redirectTarget(from, 302, "https://u@api.github.com/x")).toEqual({
      ok: false,
      reason: "resource-escaped-root",
    });
  });
});
describe("reserved credential query names (19d decision 10)", () => {
  it("case-folds and freezes them, and refuses a malformed name", () => {
    expect(
      restGrantPolicy(spec({ reservedQuery: ["Api_Key", "api_key"] }))
        .reservedQuery,
    ).toEqual(["api_key"]);
    expect(restGrantPolicy(spec()).reservedQuery).toEqual([]);
    for (const name of ["", "a&b", "a=b", "a b", "a%5F", 1]) {
      expect(() =>
        restGrantPolicy(
          spec({ reservedQuery: [name] as unknown as string[] }),
        )
      ).toThrow("reservedQuery");
    }
  });
  it("finds a reserved name decoded and in any case", () => {
    const reserved = ["api_key"];
    expect(sendsReservedQuery(`${BASE}x?a=1`, reserved)).toEqual(false);
    expect(sendsReservedQuery(`${BASE}x?API_KEY=1`, reserved)).toEqual(true);
    expect(sendsReservedQuery(`${BASE}x?api%5Fkey=1`, reserved)).toEqual(true);
    expect(sendsReservedQuery(`${BASE}x?api_key=1`, [])).toEqual(false);
  });
  it("strips a reserved name and keeps the rest of the query", () => {
    const reserved = ["api_key"];
    expect(withoutReservedQuery(`${BASE}x?a=1&API_KEY=s&b=2`, reserved))
      .toEqual(`${BASE}x?a=1&b=2`);
    expect(withoutReservedQuery(`${BASE}x?api_key=s`, reserved)).toEqual(
      `${BASE}x`,
    );
    expect(withoutReservedQuery(`${BASE}x?a=1`, reserved)).toEqual(
      `${BASE}x?a=1`,
    );
    // Only the reserved pairs go; the rest keep their exact encoding and order.
    expect(
      withoutReservedQuery(
        `${BASE}x?a=%20&b=+&api%5Fkey=s&c=~&a=2#f`,
        reserved,
      ),
    ).toEqual(`${BASE}x?a=%20&b=+&c=~&a=2#f`);
    expect(withoutReservedQuery("/p?x=1&API_KEY=s", reserved)).toEqual(
      "/p?x=1",
    );
    expect(withoutReservedQuery("/p?bad=%zz&api_key=s", reserved)).toEqual(
      "/p?bad=%zz",
    );
  });
});
describe("write content types (20d decision 10)", () => {
  it("defaults each mode and refuses a type fetch cannot send", () => {
    expect([restGrantPolicy(spec()).textType, restGrantPolicy(spec()).formType])
      .toEqual([
        "text/plain; charset=utf-8",
        "application/x-www-form-urlencoded",
      ]);
    expect(restGrantPolicy(spec({ textType: "application/json" })).textType)
      .toEqual("application/json");
    expect(
      restGrantPolicy(
        spec({ formType: "application/x-www-form-urlencoded; charset=utf-8" }),
      ).formType,
    ).toEqual("application/x-www-form-urlencoded; charset=utf-8");
    for (
      const type of [
        "multipart/form-data",
        "application/json",
        "application/x-www-form-urlencoded; charset=iso-8859-1",
      ]
    ) {
      expect(() => restGrantPolicy(spec({ formType: type }))).toThrow(
        "x-www-form-urlencoded",
      );
    }
    for (const type of ["", "a\nb", "€", 1]) {
      expect(() =>
        restGrantPolicy(spec({ textType: type as unknown as string }))
      ).toThrow("content type");
    }
  });
});
describe("isTextType", () => {
  it("reads text, JSON and declared UTF-8 as text", () => {
    for (
      const type of [
        "text/plain",
        "TEXT/HTML; charset=utf-8",
        "application/json",
        "application/vnd.github+json",
        "image/svg+xml; charset=UTF-8",
        'application/xml; charset="utf-8"',
        "text/csv; charset=us-ascii",
        "text/plain; format=flowed",
        "application/octet-stream; profile=x; charset=utf-8",
        'application/octet-stream; note="a;charset=latin1"; charset=utf-8',
        'text/plain; note="say \\"hi\\"; x"',
        'text/plain; note="unterminated\\',
        "text/plain;   spaced = flowed ",
      ]
    ) expect(isTextType(type), type).toEqual(true);
  });
  it("names the declared charset to translate from, UTF-8 by default", () => {
    for (
      const [type, charset] of [
        ["text/plain", "utf-8"],
        ["application/json", "utf-8"],
        ["text/plain; charset=ISO-8859-1", "iso-8859-1"],
        ["application/json; charset=utf-16le", "utf-16le"],
        ["image/png; charset=Shift_JIS", "shift_jis"],
        ['text/plain; note="a;charset=utf-8"; charset=latin1', "latin1"],
      ]
    ) expect(textCharset(type), type).toEqual(charset);
    expect(textCharset("text/plain; charset=bogus")).toBeUndefined();
    expect(textCharset("image/png")).toBeUndefined();
  });
  it("reads everything else, and no type, as binary", () => {
    for (
      const type of [
        undefined,
        "",
        "application/octet-stream",
        "image/png",
        "text/plain; charset=x-not-a-charset",
        'text/plain; note="a;charset=utf-8"; charset=bogus',
        "image/png; ; charset",
        "application/jsonx",
        "application/xml",
      ]
    ) expect(isTextType(type), String(type)).toEqual(false);
  });
});
describe("withinBase", () => {
  it("admits the base, the base without its slash, and paths below", () => {
    expect(withinBase(BASE, BASE)).toEqual(true);
    expect(withinBase(BASE, BASE.slice(0, -1))).toEqual(true);
    expect(withinBase(BASE, `${BASE}issues/1?x=1`)).toEqual(true);
  });
  it("refuses anything a server could read as outside the base", () => {
    for (
      const candidate of [
        "https://api.github.com/repos/TheSwanFactory/hclang-other",
        "https://api.github.com/repos/TheSwanFactory/",
        "https://evil.example/repos/TheSwanFactory/hclang/",
        "https://user@api.github.com/repos/TheSwanFactory/hclang/",
        `${BASE}a%2Fb`,
        `${BASE}a%2e%2e`,
        `${BASE}x#frag`,
        `${BASE}../x`,
        "not a url",
      ]
    ) {
      expect(withinBase(BASE, candidate)).toEqual(false);
    }
  });
});
describe("headers", () => {
  const policy = restGrantPolicy(
    spec({ responseHeaders: ["x-ratelimit-remaining"] }),
  );
  it("case-folds request names and refuses names off the allowlist", () => {
    expect(requestHeaders(policy, [["Accept", "application/json"]])).toEqual({
      ok: true,
      headers: { accept: "application/json" },
    });
    for (const name of ["authorization", "Cookie", "host", "x-custom"]) {
      expect(requestHeaders(policy, [[name, "v"]])).toEqual({
        ok: false,
        reason: "resource-header-forbidden",
      });
    }
    expect(requestHeaders(policy, [["accept", "a\r\nauthorization: x"]]))
      .toEqual({ ok: false, reason: "resource-header-forbidden" });
  });
  it("refuses a value fetch cannot send, and a name written twice", () => {
    expect(requestHeaders(policy, [["accept", "é"]]).ok).toEqual(true);
    for (const value of ["€", "✓", "\u{1F600}"]) {
      expect(requestHeaders(policy, [["accept", value]])).toEqual({
        ok: false,
        reason: "resource-header-forbidden",
      });
    }
    expect(requestHeaders(policy, [["Accept", "a"], ["accept", "b"]])).toEqual(
      { ok: false, reason: "resource-header-forbidden" },
    );
  });
  it("drops response headers off the allowlist, set-cookie included", () => {
    expect(responseHeaders(policy, [
      ["Content-Type", "text/plain"],
      ["Set-Cookie", "a=1"],
      ["X-RateLimit-Remaining", "59"],
      ["server", "x"],
    ])).toEqual({
      "content-type": "text/plain",
      "x-ratelimit-remaining": "59",
    });
  });
});
