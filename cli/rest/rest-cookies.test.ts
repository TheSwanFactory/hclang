import { expect } from "@std/expect";
import { describe, it } from "@std/testing/bdd";
import { CookieJar } from "./rest-cookies.ts";

const BASE = "https://api.example.com/v1/";
describe("CookieJar (RFC 6265 scoping)", () => {
  it("seeds host-only session cookies for every path of the base host", () => {
    const jar = new CookieJar();
    jar.seed(BASE, "a=1; b=2; junk");
    expect(jar.header(`${BASE}x`)).toEqual("a=1; b=2");
    expect(jar.header("https://api.example.com/")).toEqual("a=1; b=2");
    expect(jar.header("https://sub.api.example.com/")).toBeUndefined();
  });
  it("keeps same-name cookies at distinct paths apart, longest path first", () => {
    const jar = new CookieJar();
    jar.keep(`${BASE}login`, ["id=root; Path=/", "id=v1; Path=/v1"]);
    expect(jar.header(`${BASE}x`)).toEqual("id=v1; id=root");
    expect(jar.header("https://api.example.com/v10")).toEqual("id=root");
    expect(jar.header("https://api.example.com/other")).toEqual("id=root");
  });
  it("defaults the path to the response URL's directory", () => {
    const jar = new CookieJar();
    jar.keep("https://api.example.com/v1/auth/login", ["t=1"]);
    jar.keep("https://api.example.com/top", ["u=1"]);
    expect(jar.header("https://api.example.com/v1/auth/x")).toEqual("t=1; u=1");
    expect(jar.header("https://api.example.com/v1/x")).toEqual("u=1");
  });
  it("matches Domain to subdomains, and refuses one the host does not match", () => {
    const jar = new CookieJar();
    jar.keep("https://api.example.com/", [
      "wide=1; Domain=.example.com; Path=/",
      "other=1; Domain=evil.example; Path=/",
      "child=1; Domain=sub.api.example.com; Path=/",
    ]);
    expect(jar.header("https://api.example.com/")).toEqual("wide=1");
    expect(jar.header("https://www.example.com/")).toEqual("wide=1");
    expect(jar.header("https://evil.example/")).toBeUndefined();
  });
  it("expires by Max-Age or Expires when sending, and deletes on an expired set", () => {
    let now = 1_000_000;
    const jar = new CookieJar(() => now);
    jar.keep(BASE, [
      "short=1; Max-Age=10; Path=/",
      `dated=1; Expires=${new Date(now + 20_000).toUTCString()}; Path=/`,
      "keep=1; Path=/",
      "bad=1; Max-Age=x; Path=/",
    ]);
    expect(jar.header(BASE)).toEqual("short=1; dated=1; keep=1; bad=1");
    now += 15_000;
    expect(jar.header(BASE)).toEqual("dated=1; keep=1; bad=1");
    now += 10_000;
    expect(jar.header(BASE)).toEqual("keep=1; bad=1");
    jar.keep(BASE, ["keep=; Max-Age=0; Path=/"]);
    jar.keep(BASE, [`bad=1; Expires=${new Date(0).toUTCString()}; Path=/`]);
    expect(jar.header(BASE)).toBeUndefined();
  });
  it("sends a Secure cookie only over https, and keeps an update's order", () => {
    const jar = new CookieJar();
    jar.keep("http://127.0.0.1:8080/", ["s=1; Secure; Path=/", "p=1; Path=/"]);
    expect(jar.header("http://127.0.0.1:8080/x")).toEqual("p=1");
    jar.keep("https://api.example.com/", ["a=1; Path=/", "b=1; Path=/"]);
    jar.keep("https://api.example.com/", ["a=2; Path=/", "=nameless", "x"]);
    expect(jar.header("https://api.example.com/")).toEqual("a=2; b=1");
  });
  it("lists every cookie it holds as the pair it is sent in (spec a32/01, 10.1)", () => {
    const jar = new CookieJar();
    expect(jar.pairs()).toEqual([]);
    jar.seed(BASE, "session=seeded");
    // A cookie scoped away from a request is still one the jar holds.
    jar.keep(`${BASE}login`, ["fresh=learned; Path=/v1/deep", "gone=1"]);
    jar.keep(`${BASE}login`, ["gone=; Max-Age=0", "session=rotated; Path=/"]);
    expect(jar.pairs().sort()).toEqual(["fresh=learned", "session=rotated"]);
    expect(jar.header(`${BASE}x`)).toEqual("session=rotated");
    // A cookie with no value is sent, and is no pair to keep out of anything.
    jar.keep(`${BASE}login`, ["page=; Path=/"]);
    expect(jar.pairs().sort()).toEqual(["fresh=learned", "session=rotated"]);
    expect(jar.header(`${BASE}x`)).toEqual("session=rotated; page=");
  });
  it("never widens an IP host to a Domain", () => {
    const jar = new CookieJar();
    jar.keep("http://127.0.0.1/", ["ip=1; Domain=0.0.1; Path=/"]);
    expect(jar.header("http://127.0.0.1/")).toBeUndefined();
  });
});
