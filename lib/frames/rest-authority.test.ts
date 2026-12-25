import { expect } from "@std/expect";
import { describe, it } from "@std/testing/bdd";
import { attenuateRestPolicy, RestAuthority } from "./rest-authority.ts";
import { restGrantPolicy, type RestInput } from "./rest-policy.ts";
import { RestGrant } from "./rest-handler.ts";
import { MemoryEvidence, RestSimulator } from "./rest-simulator.ts";
const BASE = "https://api.example.com/api/";
const policy = () =>
  restGrantPolicy({
    base: BASE,
    methods: ["GET", "POST", "DELETE"],
    requests: 3,
    requestBytes: 8,
    responseBytes: 100,
    timeoutMs: 1000,
    lifetimeMs: 10000,
  });
const input = (path = "", method = "GET", body?: string): RestInput => ({
  ok: true,
  request: { path, method, body, query: [], headers: [] },
});
/** Decides a request and, when it is admitted, counts it as a send would. */
const sendOnce = (authority: RestAuthority, request: RestInput) => {
  const decided = authority.prepare(request);
  return decided.ok ? authority.spend(decided.request.url) : decided;
};
describe("REST attenuation and effects", () => {
  it("shares ancestor budgets, revocation and absolute expiry", () => {
    let now = 0;
    const root = new RestAuthority(policy(), () => now);
    const childPolicy = attenuateRestPolicy(root.policy, {
      path: "issues/",
      methods: ["GET"],
      requests: 2,
    });
    const a = new RestAuthority(childPolicy, () => now, "a", root);
    const b = new RestAuthority(childPolicy, () => now, "b", root);
    expect(sendOnce(a, input("1")).ok).toBe(true);
    expect(sendOnce(b, input("2")).ok).toBe(true);
    expect(sendOnce(a, input("3")).ok).toBe(true);
    const fresh = new RestAuthority(childPolicy, () => now, "fresh", root);
    expect(fresh.prepare(input())).toMatchObject({
      ok: false,
      reason: "resource-budget requests",
    });
    root.revoked = true;
    expect(b.prepare(input())).toMatchObject({
      ok: false,
      reason: "resource-revoked",
    });
    root.revoked = false;
    now = 9000;
    const late = new RestAuthority(childPolicy, () => now, "late", root);
    expect(late.expiresAt).toBe(root.expiresAt);
    now = 10001;
    expect(late.prepare(input())).toMatchObject({
      ok: false,
      reason: "resource-budget lifetime",
    });
  });
  it("checks UTF-8 body bytes and allowed method/body combinations before spending", () => {
    const authority = new RestAuthority(policy());
    expect(authority.prepare(input("", "POST", "ééééé"))).toMatchObject({
      reason: "resource-budget request-size",
    });
    expect(authority.prepare(input("", "DELETE", ""))).toMatchObject({
      reason: "resource-request-shape",
    });
    expect(authority.prepare(input("", "TRACE"))).toMatchObject({
      reason: "resource-method-forbidden",
    });
    expect(authority.sent).toBe(0);
    expect(authority.prepare(input("", "POST", "éééé"))).toMatchObject({
      ok: true,
      request: { method: "POST", body: "éééé" },
    });
    expect(sendOnce(authority, input("", "POST", "éééé"))).toEqual({
      ok: true,
    });
    expect(authority.sent).toBe(1);
  });
  it("never accepts caller-supplied authority fields", () => {
    const authority = new RestAuthority(policy());
    const forged = {
      ok: true,
      request: { path: "", query: [], headers: [], responseBytes: 99999 },
    } as unknown as RestInput;
    expect(authority.prepare(forged)).toMatchObject({
      reason: "resource-request-shape",
    });
  });
  it("generated chain authorizations are subsets on equal state snapshots", () => {
    for (let seed = 1; seed <= 150; seed++) {
      const rootPolicy = policy();
      const childPolicy = attenuateRestPolicy(rootPolicy, {
        path: `group${seed % 4}/`,
        methods: seed % 2 ? ["GET"] : ["GET", "POST"],
        requests: seed % 4,
        requestBytes: seed % 9,
        responseBytes: seed % 101,
        timeoutMs: seed % 1000 + 1,
      });
      const leafPolicy = attenuateRestPolicy(childPolicy, {
        path: `item${seed % 3}/`,
        requests: seed % 2,
      });
      const root = new RestAuthority(rootPolicy, () => 0);
      const child = new RestAuthority(childPolicy, () => 0, "child", root);
      const leaf = new RestAuthority(leafPolicy, () => 0, "leaf", child);
      const method = seed % 3 ? "GET" : "POST";
      const decision = leaf.prepare(input("1", method));
      if (decision.ok) {
        const parent = new RestAuthority(childPolicy, () => 0);
        const relative = new URL(decision.request.url).pathname.slice(
          new URL(childPolicy.base).pathname.length,
        );
        expect(parent.prepare(input(relative, method)).ok, `seed ${seed}`).toBe(
          true,
        );
        expect(decision.request.responseBytes).toBeLessThanOrEqual(
          rootPolicy.responseBytes,
        );
        expect(decision.request.timeoutMs).toBeLessThanOrEqual(
          childPolicy.timeoutMs,
        );
      }
    }
  });
  it("records effect intent and completion once, with request bytes and no payload", () => {
    const evidence = new MemoryEvidence();
    const simulator = new RestSimulator(BASE, {
      "issues/1": { status: 201, body: "created" },
    }, evidence);
    const root = new RestGrant(policy(), simulator);
    const child = root.attenuate({ path: "issues/", methods: ["POST"] });
    const result = child.exchange(input("1", "POST", "é"));
    expect(result.ok).toBe(true);
    expect(evidence.records.map((record) => record.phase)).toEqual([
      "intent",
      "completion",
    ]);
    expect(evidence.records[0].requestId).toBe(evidence.records[1].requestId);
    expect(evidence.records[0].requestBytes).toBe(2);
    expect(simulator.calls).toHaveLength(1);
    expect(simulator.calls[0]).toMatchObject({
      method: "POST",
      body: "é",
      url: `${BASE}issues/1`,
    });
    expect(JSON.stringify(evidence.records)).not.toContain("é");
    evidence.failing = true;
    expect(child.exchange(input("1", "POST"))).toMatchObject({
      reason: "resource-evidence",
    });
    expect(simulator.calls).toHaveLength(1);
  });
  it("reports uncertainty when a simulated effect loses its response", () => {
    const simulator = new RestSimulator(BASE, {
      "": { status: 200, delayMs: 10000 },
    });
    const grant = new RestGrant(policy(), simulator);
    expect(grant.exchange(input("", "POST"))).toMatchObject({
      ok: false,
      reason: expect.stringMatching(/^resource-effect-uncertain /),
    });
    expect(simulator.calls).toHaveLength(1);
  });
});

describe("REST read targets (19d)", () => {
  const target = (url: string, extra = {}): RestInput => ({
    ok: true,
    request: { target: url, query: [], headers: [], ...extra },
  });
  it("sends a canonical target inside the chain", () => {
    const root = new RestAuthority(policy());
    const sent = root.prepare(target(`${BASE}issues?state=open`));
    expect(sent.ok && sent.request.url).toEqual(`${BASE}issues?state=open`);
    expect(sent.stub.url).toEqual(`${BASE}issues?state=open`);
  });
  it("refuses a target outside a child's narrower base", () => {
    const root = new RestAuthority(policy());
    const child = new RestAuthority(
      attenuateRestPolicy(root.policy, { path: "issues/" }),
      Date.now,
      "child",
      root,
    );
    expect(child.prepare(target(`${BASE}pulls/1`))).toMatchObject({
      ok: false,
      reason: "resource-escaped-root",
    });
    expect(root.sent).toBe(0);
  });
  it("refuses a forged target: non-canonical, traversing, or with parts", () => {
    const root = new RestAuthority(policy());
    for (
      const [input, reason] of [
        [target("https://API.example.com/api/x"), "resource-request-shape"],
        [target(`${BASE}x#frag`), "resource-request-shape"],
        [target(`${BASE}x/../../y`), "resource-parent-escape"],
        [target(`${BASE}x`, { path: "y" }), "resource-request-shape"],
        [
          target(`${BASE}x`, { query: [["a", "b"]] }),
          "resource-request-shape",
        ],
        [target("https://other.example/api/x"), "resource-escaped-root"],
      ] as const
    ) {
      expect(root.prepare(input)).toMatchObject({ ok: false, reason });
    }
    expect(root.sent).toBe(0);
  });
});
describe("REST reserved credential query names (19d)", () => {
  it("refuses a request sending one, from any grant in the chain", () => {
    const root = new RestAuthority(
      restGrantPolicy({
        base: BASE,
        requests: 3,
        responseBytes: 100,
        timeoutMs: 1000,
        lifetimeMs: 10000,
        reservedQuery: ["api_key"],
      }),
    );
    const childPolicy = attenuateRestPolicy(root.policy, { path: "x/" });
    expect(childPolicy.reservedQuery).toEqual(["api_key"]);
    const child = new RestAuthority(childPolicy, Date.now, "c", root);
    expect(
      child.prepare({
        ok: true,
        request: { path: "1", query: [["Api_Key", "mine"]], headers: [] },
      }),
    ).toMatchObject({ ok: false, reason: "resource-query-forbidden" });
    expect(
      child.prepare({
        ok: true,
        request: { target: `${BASE}x/1?api_key=mine`, query: [], headers: [] },
      }),
    ).toMatchObject({ ok: false, reason: "resource-query-forbidden" });
    expect(root.sent).toBe(0);
    expect(child.prepare(input("x/1")).ok).toBe(true);
  });
  it("keeps a refused reserved value out of evidence", () => {
    const evidence = new MemoryEvidence();
    const grant = new RestGrant({
      base: BASE,
      requests: 3,
      responseBytes: 100,
      timeoutMs: 1000,
      lifetimeMs: 10000,
      reservedQuery: ["api_key"],
    }, new RestSimulator(BASE, {}, evidence));
    expect(
      grant.exchange({
        ok: true,
        request: {
          target: `${BASE}x?a=%20&api_key=mine`,
          query: [],
          headers: [],
        },
      }),
    ).toEqual({ ok: false, reason: "resource-query-forbidden" });
    expect(evidence.records.map((record) => record.url)).toEqual([
      `${BASE}x?a=%20`,
    ]);
  });
});
describe("REST redirect hops (19d)", () => {
  it("checks each hop against the chain and spends a request", () => {
    let now = 0;
    const root = new RestAuthority(policy(), () => now);
    const child = new RestAuthority(
      attenuateRestPolicy(root.policy, { path: "issues/", requests: 2 }),
      () => now,
      "child",
      root,
    );
    expect(child.spend(`${BASE}issues/1`)).toEqual({ ok: true });
    expect(child.spend(`${BASE}pulls/1`)).toEqual({
      ok: false,
      reason: "resource-escaped-root",
    });
    expect(child.spend(`${BASE}issues/2`)).toEqual({ ok: true });
    expect(child.spend(`${BASE}issues/3`)).toEqual({
      ok: false,
      reason: "resource-budget requests",
    });
    expect([child.sent, root.sent]).toEqual([2, 2]);
    root.revoked = true;
    expect(child.spend(`${BASE}issues/1`)).toEqual({
      ok: false,
      reason: "resource-revoked",
    });
    root.revoked = false;
    now = 10_001;
    expect(child.spend(`${BASE}issues/1`)).toEqual({
      ok: false,
      reason: "resource-budget lifetime",
    });
  });
});
describe("a REST request is counted when it is sent (spec a32/01, 10.2)", () => {
  it("decides a request without counting it", () => {
    const authority = new RestAuthority(policy());
    for (let asked = 0; asked < 5; asked++) {
      expect(authority.prepare(input("x")).ok).toBe(true);
    }
    expect(authority.sent).toBe(0);
  });
  it("counts a first request as it counts a hop, along the whole chain", () => {
    const root = new RestAuthority(policy());
    const child = new RestAuthority(
      attenuateRestPolicy(root.policy, { path: "issues/" }),
      Date.now,
      "child",
      root,
    );
    const decided = child.prepare(input("1"));
    expect(decided.ok && child.spend(decided.request.url)).toEqual({
      ok: true,
    });
    expect(child.spend(`${BASE}issues/2`)).toEqual({ ok: true });
    expect([child.sent, root.sent]).toEqual([2, 2]);
  });
  it("checks again, at the count, what a wait may have changed", () => {
    let now = 0;
    const authority = new RestAuthority(
      restGrantPolicy({ ...policy(), requests: 1 }),
      () => now,
    );
    const first = authority.prepare(input("a"));
    const second = authority.prepare(input("b"));
    expect([first.ok, second.ok]).toEqual([true, true]);
    expect(authority.spend(`${BASE}a`)).toEqual({ ok: true });
    // Both were decided while a request was left, and one was.
    expect(authority.spend(`${BASE}b`)).toEqual({
      ok: false,
      reason: "resource-budget requests",
    });
    authority.sent = 0;
    now = 10_001;
    expect(authority.spend(`${BASE}b`)).toEqual({
      ok: false,
      reason: "resource-budget lifetime",
    });
    expect(authority.sent).toBe(0);
  });
  it("still refuses a request once the budget is spent, before any wait", () => {
    const authority = new RestAuthority(
      restGrantPolicy({ ...policy(), requests: 1 }),
    );
    expect(sendOnce(authority, input("a"))).toEqual({ ok: true });
    expect(authority.prepare(input("b"))).toMatchObject({
      ok: false,
      reason: "resource-budget requests",
    });
  });
});
describe("REST authority boundary regressions", () => {
  it("rejects escaped attenuation and supports same-base empty-method children", () => {
    expect(() => attenuateRestPolicy(policy(), { path: "../" })).toThrow(
      "REST attenuation",
    );
    // A path that is not text is refused as a child's other fields are
    // (spec a32/01, 10.5), and never by a fault of the host.
    for (const path of [5, null, ["issues/"], { a: 1 }]) {
      expect(() => attenuateRestPolicy(policy(), { path } as never)).toThrow(
        `REST attenuation path is invalid: ${BASE}`,
      );
    }
    const simulator = new RestSimulator(BASE, {});
    const parent = new RestGrant(policy(), simulator);
    const child = parent.attenuate({ methods: ["HEAD"] }, "no-methods");
    expect(child.base).toBe(BASE);
    expect(child.id).toBe("no-methods");
    expect(child.exchange(input())).toMatchObject({
      reason: "resource-method-forbidden",
    });
    expect(parent.requestsSent()).toBe(0);
  });
  it("independently rejects a child policy located outside its ancestor", () => {
    const parent = new RestAuthority(policy());
    const child = new RestAuthority(
      restGrantPolicy({ ...policy(), base: "https://other.example.com/" }),
      Date.now,
      "bad-child",
      parent,
    );
    expect(child.prepare(input())).toMatchObject({
      reason: "resource-escaped-root",
    });
    expect(parent.sent).toBe(0);
  });
  it("refuses for the first reason of several, in a fixed order", () => {
    let now = 20_000;
    const authority = new RestAuthority(
      restGrantPolicy({
        ...policy(),
        requests: 1,
        reservedQuery: ["api_key"],
      }),
      () => now,
    );
    now = 99_999;
    authority.revoked = true;
    authority.sent = 1;
    // Everything is wrong; each repair uncovers the check behind it.
    const request: Record<string, unknown> = {
      path: "../x",
      query: [["API_KEY", "s"]],
      headers: [["x-unlisted", "v"]],
      method: "HEAD",
      body: "ééééé",
      responseBytes: 99999,
    };
    const repairs: [reason: string, repair: () => void][] = [
      ["resource-revoked", () => authority.revoked = false],
      ["resource-budget lifetime", () => now = 20_000],
      ["resource-request-shape", () => delete request.responseBytes],
      ["resource-parent-escape", () => request.path = "x"],
      ["resource-query-forbidden", () => request.query = []],
      // A body is refused for a method that takes none before any grant is asked.
      ["resource-request-shape", () => request.method = "PUT"],
      ["resource-method-forbidden", () => request.method = "POST"],
      ["resource-budget request-size", () => request.body = "ok"],
      ["resource-header-forbidden", () => request.headers = []],
      ["resource-budget requests", () => authority.sent = 0],
    ];
    const prepare = () =>
      authority.prepare({ ok: true, request } as unknown as RestInput);
    for (const [reason, repair] of repairs) {
      expect(prepare()).toMatchObject({ ok: false, reason });
      repair();
    }
    // A refusal the parser already made is reported after revocation and
    // expiry, and before the request is looked at.
    expect(authority.prepare({ ok: false, reason: "resource-parsed" }))
      .toMatchObject({ ok: false, reason: "resource-parsed" });
    expect(authority.sent).toBe(0);
    expect(prepare()).toMatchObject({ ok: true });
    expect(authority.sent).toBe(0);
  });
  it("asks each grant everything before it asks the grant's parent", () => {
    const parent = new RestAuthority(
      restGrantPolicy({ ...policy(), methods: ["GET"] }),
    );
    const child = new RestAuthority(policy(), Date.now, "child", parent);
    child.sent = child.policy.requests;
    // The child's spent budget is found before the parent's method list.
    expect(child.prepare(input("", "POST", "x"))).toMatchObject({
      reason: "resource-budget requests",
    });
    child.sent = 0;
    expect(child.prepare(input("", "POST", "x"))).toMatchObject({
      reason: "resource-method-forbidden",
    });
    expect([child.sent, parent.sent]).toEqual([0, 0]);
  });
  it("delegates live decisions, counts and revocation to one owner", () => {
    let calls = 0;
    let revoked = "";
    const grant = new RestGrant(policy(), {
      describe: () => "remote enforcement",
      send: () => {
        throw new Error("must not send unchecked outgoing data");
      },
      record: () => true,
      authorize: () => {
        calls++;
        return {
          ok: true,
          status: 200,
          body: "ok",
          bytes: new TextEncoder().encode("ok"),
          headers: {},
        };
      },
      requestsSent: () => calls,
      revoke: (id) => {
        revoked = id;
      },
    });
    expect(grant.exchange(input()).ok).toBe(true);
    expect(grant.requestsSent()).toBe(1);
    expect(grant.authority.sent).toBe(0);
    grant.revoke();
    expect(revoked).toBe(BASE);
  });
});
