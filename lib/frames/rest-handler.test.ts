import { expect } from "@std/expect";
import { describe, it } from "@std/testing/bdd";
import {
  Frame,
  FrameResource,
  type HandlerExchange,
  type HandlerRead,
  type HandlerWrite,
  MemoryEvidence,
  MemoryStore,
  RESOURCE_ROOT_KEY,
  ResourceHandlers,
  type RestEvidence,
  type RestFixture,
  RestGrant,
  type RestGrantSpec,
  RestHandler,
  RestSimulator,
  type RestTransport,
  type SchemeHandler,
} from "../frames.ts";
import type { ReferenceParts } from "./resource-reference.ts";
import { evaluate } from "../execute/evaluate.ts";
const BASE = "https://api.github.com/repos/TheSwanFactory/hclang/";
const JSON_TYPE = "application/json; charset=utf-8";
const TEXT = { "content-type": "text/plain" };
const FIXTURES: Record<string, RestFixture> = {
  "": { status: 200, headers: { "content-type": JSON_TYPE }, body: "{}" },
  "issues/277": {
    status: 200,
    headers: {
      "content-type": JSON_TYPE,
      "set-cookie": "session=secret",
      "x-internal": "hidden",
    },
    body: '{"number":277}',
  },
  "moved": {
    status: 301,
    headers: { location: "https://evil.example/stolen" },
    body: "",
  },
  "broken": { status: 500, body: "boom" },
  "slow": { status: 200, body: "late", delayMs: 5_000 },
  "large": { status: 200, body: "x".repeat(200) },
  "logo": { status: 200, bytes: [0x89, 0x50, 0x4e, 0x47] },
};
/** Counts every application that reaches the table entry, by verb. */
class CountingHandler implements SchemeHandler {
  public applications = 0;
  public constructor(private readonly inner: RestHandler) {}
  public describe(): string {
    return this.inner.describe();
  }
  public read(reference: ReferenceParts): HandlerRead {
    this.applications++;
    return this.inner.read(reference);
  }
  public write(reference: ReferenceParts, content: string): HandlerWrite {
    this.applications++;
    return this.inner.write(reference, content);
  }
  public append(reference: ReferenceParts, content: string): HandlerWrite {
    this.applications++;
    return this.inner.append(reference, content);
  }
  public exchange(reference: ReferenceParts, request: Frame): HandlerExchange {
    this.applications++;
    return this.inner.exchange(reference, request);
  }
}
/** One simulated grant under a fresh root, with a hand-set clock. */
const harness = (overrides: Partial<RestGrantSpec> = {}) => {
  const clock = { now: 0 };
  const evidence = new MemoryEvidence();
  const simulator = new RestSimulator(BASE, FIXTURES, evidence);
  const grant = new RestGrant(
    {
      base: BASE,
      requests: 10,
      responseBytes: 100,
      timeoutMs: 1_000,
      lifetimeMs: 60_000,
      ...overrides,
    },
    simulator,
    () => clock.now,
  );
  const handler = new CountingHandler(new RestHandler([grant]));
  const store = new MemoryStore();
  const root = FrameResource.root(
    store,
    ResourceHandlers.of({ https: handler }),
  );
  const run = (source: string): string => {
    const answer = evaluate(`.api '${BASE}'; ${source}`, {
      [RESOURCE_ROOT_KEY]: root,
    }).asArray().at(-1);
    const last = answer;
    return (last ?? Frame.nil).toString();
  };
  return { clock, evidence, simulator, grant, handler, run, store };
};
const refusal = (reason: string, literal = BASE) => `$!.${reason} '${literal}'`;
describe("REST resource", () => {
  describe("application is one GET", () => {
    it("answers a response record of ordinary values", () => {
      const { run, simulator } = harness();
      expect(run(`(api [.path “issues/277”]).status`)).toEqual("200");
      expect(run(`(api [.path “issues/277”]).body`)).toEqual(
        '“{"number":277}”',
      );
      expect(simulator.calls).toEqual([
        { method: "GET", url: `${BASE}issues/277`, headers: {} },
        { method: "GET", url: `${BASE}issues/277`, headers: {} },
      ]);
    });
    it("sends the query and allowed headers it was given", () => {
      const { run, simulator } = harness();
      run(
        `api [.path “issues”, .query [.state “open”], .headers [.accept “a/b”]]`,
      );
      expect(simulator.calls).toEqual([{
        method: "GET",
        url: `${BASE}issues?state=open`,
        headers: { accept: "a/b" },
      }]);
    });
    it("requests the base without its slash for an empty record", () => {
      const { run, simulator } = harness();
      expect(run(`(api []).status`)).toEqual("200");
      expect(simulator.calls[0].url).toEqual(BASE.slice(0, -1));
    });
    it("shows only allowlisted response headers", () => {
      const { run } = harness();
      expect(run(`(api [.path “issues/277”]).headers`)).toEqual(
        `[.content-type “${JSON_TYPE}”;]`,
      );
    });
    it("answers any status as data, and never follows a redirect", () => {
      const { run, simulator } = harness();
      expect(run(`(api [.path “moved”]).status`)).toEqual("301");
      expect(run(`(api [.path “moved”]).headers.location`)).toEqual(
        "“https://evil.example/stolen”",
      );
      expect(run(`api [.path ((api [.path “moved”]).headers.location)]`))
        .toEqual(refusal("resource-scheme-unbound"));
      expect(run(`(api [.path “nowhere”]).status`)).toEqual("404");
      expect(simulator.calls.every((call) => call.url.startsWith(BASE)))
        .toEqual(true);
    });
  });
  describe("reading", () => {
    it("is a GET of the base, answered as characters", () => {
      const { run, simulator } = harness();
      expect(run(`api | “”`)).toEqual("“{}”");
      expect(simulator.calls).toEqual([
        { method: "GET", url: BASE, headers: {} },
      ]);
    });
    it("sends the path and query the literal names (19d)", () => {
      const { run, simulator, evidence } = harness();
      expect(run(`'${BASE}issues/277' | “”`)).toEqual(
        '“{"number":277}”',
      );
      run(`'${BASE}issues?state=open&state=closed&a=%20b' | “”`);
      run(`'${BASE}issues/' | “”`);
      run(`'${BASE.slice(0, -1)}' | “”`);
      expect(simulator.calls.map((call) => call.url)).toEqual([
        `${BASE}issues/277`,
        `${BASE}issues?state=open&state=closed&a=%20b`,
        `${BASE}issues/`,
        BASE.slice(0, -1),
      ]);
      expect(evidence.records.map((record) => [record.grant, record.url]))
        .toEqual(simulator.calls.map((call) => [BASE, call.url]));
    });
    it("strips the fragment and reads host case and :443 as one origin", () => {
      const { run, simulator } = harness();
      const upper = "https://API.github.com:443/repos/TheSwanFactory/hclang/";
      expect(run(`'${upper}issues/277#top' | “”`)).toEqual(
        '“{"number":277}”',
      );
      expect(simulator.calls.map((call) => call.url)).toEqual([
        `${BASE}issues/277`,
      ]);
    });
    it("answers a fixture keyed by its query", () => {
      const evidence = new MemoryEvidence();
      const grant = new RestGrant(
        {
          base: BASE,
          requests: 5,
          responseBytes: 100,
          timeoutMs: 100,
          lifetimeMs: 1_000,
        },
        new RestSimulator(BASE, {
          "issues": { status: 200, headers: TEXT, body: "all" },
          "issues?state=open": { status: 200, headers: TEXT, body: "open" },
        }, evidence),
      );
      const handler = new RestHandler([grant]);
      const parts = { scheme: "https", authority: "api.github.com" };
      const path = "/repos/TheSwanFactory/hclang/issues";
      const text = (read: HandlerRead) =>
        read.ok ? read.elements.map(String).join("") : read.reason;
      expect(text(handler.read({ ...parts, path, query: "state=open" })))
        .toEqual("“o”“p”“e”“n”");
      expect(text(handler.read({ ...parts, path, query: "state=x" })))
        .toEqual("“a”“l”“l”");
    });
    it("reads a text body as characters and any other as a bytestring", () => {
      const grant = new RestGrant(
        {
          base: BASE,
          requests: 20,
          responseBytes: 100,
          timeoutMs: 100,
          lifetimeMs: 1_000,
        },
        new RestSimulator(BASE, {
          "text": { status: 200, headers: TEXT, body: "hé" },
          "json": {
            status: 200,
            headers: { "content-type": "application/problem+json" },
            body: "{}",
          },
          "declared": {
            status: 200,
            headers: { "content-type": "image/svg; charset=UTF-8" },
            body: "<s/>",
          },
          "latin": {
            status: 200,
            headers: { "content-type": "text/plain; charset=iso-8859-1" },
            bytes: [0x68, 0xe9],
          },
          "ascii": {
            status: 200,
            headers: { "content-type": "text/plain; charset=us-ascii" },
            bytes: [0x68, 0xc3, 0xa9],
          },
          "ansi": {
            status: 200,
            headers: { "content-type": "text/plain; charset=ANSI_X3.4-1968" },
            bytes: [0x68, 0xe9],
          },
          "c1": {
            status: 200,
            headers: { "content-type": "text/plain; charset=iso-8859-1" },
            bytes: [0x80],
          },
          "plain-ascii": {
            status: 200,
            headers: { "content-type": "text/plain; charset=us-ascii" },
            body: "hi",
          },
          "sjis": {
            status: 200,
            headers: { "content-type": "text/plain; charset=shift_jis" },
            bytes: [0x82, 0xa0],
          },
          "bad-sjis": {
            status: 200,
            headers: { "content-type": "text/plain; charset=shift_jis" },
            bytes: [0x82],
          },
          "unknown": {
            status: 200,
            headers: { "content-type": "text/plain; charset=bogus" },
            bytes: [0x41],
          },
          "octets": {
            status: 200,
            headers: { "content-type": "application/octet-stream" },
            bytes: [0x00, 0xff, 0x41],
          },
          "untyped": { status: 200, bytes: [0x41, 0x42] },
          "invalid": { status: 200, headers: TEXT, bytes: [0x61, 0xff] },
          "empty": { status: 200 },
          "empty-text": { status: 204, headers: TEXT },
        }),
      );
      const handler = new RestHandler([grant]);
      const read = (name: string) => {
        const answer = handler.read({
          scheme: "https",
          authority: "api.github.com",
          path: `/repos/TheSwanFactory/hclang/${name}`,
        });
        return answer.ok ? answer.elements.map(String) : answer.reason;
      };
      expect(read("text")).toEqual(["“h”", "“é”"]);
      expect(read("json")).toEqual(["“{”", "“}”"]);
      expect(read("declared")).toEqual(["“<”", "“s”", "“/”", "“>”"]);
      // A declared charset is translated to UTF-8 characters.
      expect(read("latin")).toEqual(["“h”", "“é”"]);
      expect(read("sjis")).toEqual(["“あ”"]);
      expect(read("bad-sjis")).toEqual("resource-text-invalid");
      // us-ascii is enforced, not read as UTF-8.
      expect(read("ascii")).toEqual("resource-text-invalid");
      expect(read("ansi")).toEqual("resource-text-invalid");
      // The Encoding Standard reads latin-1 labels as windows-1252.
      expect(read("c1")).toEqual(["“€”"]);
      expect(read("plain-ascii")).toEqual(["“h”", "“i”"]);
      // A charset no decoder knows leaves the body binary.
      expect(read("unknown")).toEqual(["\\1\\A"]);
      expect(read("octets")).toEqual(["\\3\\\u0000\u00ffA"]);
      expect(read("untyped")).toEqual(["\\2\\AB"]);
      expect(read("invalid")).toEqual("resource-text-invalid");
      expect(read("empty")).toEqual([]);
      expect(read("empty-text")).toEqual([]);
    });
    it("hands an HC reader one bytestring holding every byte", () => {
      const { run } = harness();
      expect(run(`('${BASE}logo' | []).#`)).toEqual("1");
      expect(run(`('${BASE}logo' | []).0.#`)).toEqual("4");
      expect(run(`('${BASE}logo' | []).0.##`)).toEqual("32");
      expect(run(`('${BASE}logo' | []).0 = \\4\\\u0089PNG`)).toEqual("<>");
    });
    it("selects the installed grant with the longest base", () => {
      const issues = `${BASE}issues/`;
      const spec = {
        requests: 5,
        responseBytes: 100,
        timeoutMs: 100,
        lifetimeMs: 1_000,
      };
      const outer = new RestSimulator(BASE, {
        "issues/1": { status: 200, headers: TEXT, body: "o" },
      });
      const inner = new RestSimulator(issues, {
        "1": { status: 200, headers: TEXT, body: "i" },
      });
      const handler = new RestHandler([
        new RestGrant({ base: BASE, ...spec }, outer),
        new RestGrant({ base: issues, ...spec }, inner),
      ]);
      const parts = { scheme: "https", authority: "api.github.com" };
      expect(handler.read({ ...parts, path: "/repos/TheSwanFactory/hclang/x" }))
        .toEqual({ ok: false, reason: "resource-absent" });
      const inside = handler.read({
        ...parts,
        path: "/repos/TheSwanFactory/hclang/issues/1",
      });
      expect(inside.ok && inside.elements.map(String)).toEqual(["“i”"]);
      expect(
        handler.read({ ...parts, path: "/repos/TheSwanFactory/hclang/issues" }),
      )
        .toEqual({ ok: false, reason: "resource-absent" });
      expect(outer.calls.map((call) => call.url)).toEqual([
        `${BASE}x`,
      ]);
      expect(inner.calls.map((call) => call.url)).toEqual([
        `${issues}1`,
        issues.slice(0, -1),
      ]);
    });
    it("answers resource-absent for 404 and resource-status otherwise", () => {
      const fixtures = { "": { status: 500 } };
      const evidence = new MemoryEvidence();
      const grant = new RestGrant(
        {
          base: BASE,
          requests: 5,
          responseBytes: 100,
          timeoutMs: 100,
          lifetimeMs: 1_000,
        },
        new RestSimulator(BASE, fixtures, evidence),
      );
      const handler = new RestHandler([grant]);
      const parts = { scheme: "https", authority: "api.github.com" };
      expect(
        handler.read({ ...parts, path: "/repos/TheSwanFactory/hclang/" }),
      ).toEqual({ ok: false, reason: "resource-status 500" });
      const absent = new RestHandler([
        new RestGrant(
          {
            base: BASE,
            requests: 5,
            responseBytes: 100,
            timeoutMs: 100,
            lifetimeMs: 1_000,
          },
          new RestSimulator(BASE, {}, evidence),
        ),
      ]);
      expect(absent.read({ ...parts, path: "/repos/TheSwanFactory/hclang/" }))
        .toEqual({ ok: false, reason: "resource-absent" });
    });
  });
  describe("redirects (19d decision 4)", () => {
    const ROOT = "/repos/TheSwanFactory/hclang/";
    const moved = (status: number, location?: string): RestFixture => ({
      status,
      headers: location === undefined ? {} : { location },
    });
    const setup = (requests = 20) => {
      const evidence = new MemoryEvidence();
      const simulator = new RestSimulator(BASE, {
        "issues/277": { status: 200, headers: TEXT, body: "277" },
        "same": moved(302, `${ROOT}issues/277`),
        "relative/x": moved(301, "../issues/277"),
        "see-other": moved(303, `${BASE}issues/277`),
        "temporary": moved(307, "same"),
        "permanent": moved(308, `${BASE}temporary`),
        "outside": moved(302, "https://evil.example/stolen"),
        "parent": moved(302, "/repos/TheSwanFactory/"),
        "userinfo": moved(302, `https://u@api.github.com${ROOT}issues/277`),
        "encoded": moved(302, `${ROOT}a%2Fb`),
        "none": moved(302),
        "invalid": moved(302, "http://["),
        "loop": moved(302, "loop"),
        "not-modified": moved(304, `${ROOT}issues/277`),
        "big": {
          status: 302,
          headers: { location: `${ROOT}issues/277` },
          body: "x".repeat(500),
        },
        "issues/r": moved(302, `${ROOT}pulls/1`),
        "pulls/1": { status: 200, headers: TEXT, body: "pull" },
      }, evidence);
      const spec = {
        base: BASE,
        requests,
        responseBytes: 100,
        timeoutMs: 100,
        lifetimeMs: 1_000,
      };
      const grant = new RestGrant(spec, simulator);
      const handler = new RestHandler([grant]);
      const read = (path: string) => {
        const answer = handler.read({
          scheme: "https",
          authority: "api.github.com",
          path: `${ROOT}${path}`,
        });
        return answer.ok ? answer.elements.map(String).join("") : answer.reason;
      };
      return { evidence, simulator, grant, read };
    };
    it("follows each redirect status inside the grant, keeping GET", () => {
      const { read, simulator, evidence } = setup();
      for (
        const path of [
          "same",
          "relative/x",
          "see-other",
          "temporary",
          "permanent",
        ]
      ) expect(read(path), path).toEqual("“2”“7”“7”");
      expect(simulator.calls.every((call) => call.method === "GET"))
        .toEqual(true);
      expect(simulator.calls.slice(-4).map((call) => call.url)).toEqual([
        `${BASE}permanent`,
        `${BASE}temporary`,
        `${BASE}same`,
        `${BASE}issues/277`,
      ]);
      expect(evidence.records.every((record) => record.outcome === "sent"))
        .toEqual(true);
      expect(evidence.records.length).toEqual(simulator.calls.length);
    });
    it("refuses a hop that leaves the grant, and sends it nothing", () => {
      const { read, simulator, evidence } = setup();
      expect(read("outside")).toEqual("resource-escaped-root");
      expect(read("parent")).toEqual("resource-escaped-root");
      expect(read("userinfo")).toEqual("resource-escaped-root");
      expect(read("encoded")).toEqual("resource-encoded-separator");
      expect(simulator.calls.map((call) => call.url)).toEqual([
        `${BASE}outside`,
        `${BASE}parent`,
        `${BASE}userinfo`,
        `${BASE}encoded`,
      ]);
      expect(
        evidence.records.filter((record) => record.outcome === "refused")
          .map((record) => [record.url, record.refusal]),
      ).toEqual([
        ["https://evil.example/stolen", "resource-escaped-root"],
        [
          "https://api.github.com/repos/TheSwanFactory/",
          "resource-escaped-root",
        ],
        [null, "resource-escaped-root"],
        [null, "resource-encoded-separator"],
      ]);
    });
    it("answers the status for a missing or invalid location, or a loop", () => {
      const { read, simulator, evidence } = setup();
      expect(read("none")).toEqual("resource-status 302");
      expect(read("invalid")).toEqual("resource-status 302");
      expect(read("not-modified")).toEqual("resource-status 304");
      const before = simulator.calls.length;
      expect(read("loop")).toEqual("resource-status 302");
      expect(simulator.calls.length - before).toEqual(6);
      expect(evidence.records.at(-1)).toMatchObject({
        url: `${BASE}loop`,
        outcome: "refused",
        refusal: "resource-status 302",
      });
    });
    it("shares one timeout across hops, refusing a hop once it is spent", () => {
      const evidence = new MemoryEvidence();
      const simulator = new RestSimulator(BASE, {
        "a": { status: 302, headers: { location: "b" }, delayMs: 60 },
        "b": { status: 302, headers: { location: "c" }, delayMs: 60 },
        "c": { status: 200, headers: TEXT, body: "c", delayMs: 10 },
        "slow": { status: 302, headers: { location: "c" }, delayMs: 100 },
      }, evidence);
      const grant = new RestGrant({
        base: BASE,
        requests: 20,
        responseBytes: 100,
        timeoutMs: 100,
        lifetimeMs: 1_000,
      }, simulator);
      const read = (path: string) =>
        new RestHandler([grant]).read({
          scheme: "https",
          authority: "api.github.com",
          path: `${ROOT}${path}`,
        });
      // Each hop fits in 100 ms, but a then b take 120 ms together.
      expect(read("a")).toEqual({
        ok: false,
        reason: "resource-transport timeout",
      });
      expect(simulator.calls.map((call) => call.url)).toEqual([
        `${BASE}a`,
        `${BASE}b`,
      ]);
      // A first response that spends the whole timeout sends no hop.
      expect(read("slow")).toEqual({
        ok: false,
        reason: "resource-transport timeout",
      });
      expect(simulator.calls.at(-1)?.url).toEqual(`${BASE}slow`);
      expect(evidence.records.at(-1)).toMatchObject({
        url: `${BASE}c`,
        outcome: "refused",
        refusal: "resource-transport timeout",
      });
      expect(grant.requestsSent()).toEqual(3);
    });
    it("follows a redirect whose body exceeds the response budget", () => {
      const { read } = setup();
      expect(read("big")).toEqual("“2”“7”“7”");
    });
    it("spends a request per hop and stops at the budget", () => {
      const { read, simulator, grant } = setup(2);
      expect(read("permanent")).toEqual("resource-budget requests");
      expect(simulator.calls.length).toEqual(2);
      expect(grant.requestsSent()).toEqual(2);
    });
    it("keeps a hop inside an attenuated child's narrower base", () => {
      const { simulator } = setup();
      const parent = new RestGrant({
        base: BASE,
        requests: 20,
        responseBytes: 100,
        timeoutMs: 100,
        lifetimeMs: 1_000,
      }, simulator);
      const child = parent.attenuate({ path: "issues/" });
      const answer = new RestHandler([child]).read({
        scheme: "https",
        authority: "api.github.com",
        path: `${ROOT}issues/r`,
      });
      expect(answer).toEqual({ ok: false, reason: "resource-escaped-root" });
      expect(simulator.calls.map((call) => call.url)).toEqual([
        `${BASE}issues/r`,
      ]);
    });
    it("strips a reserved credential name a location echoes", () => {
      const evidence = new MemoryEvidence();
      const simulator = new RestSimulator(BASE, {
        "echo": moved(302, `${BASE}plain?a=1&api_key=echoed`),
        "plain": { status: 200, headers: TEXT, body: "p" },
      }, evidence);
      const grant = new RestGrant({
        base: BASE,
        requests: 5,
        responseBytes: 100,
        timeoutMs: 100,
        lifetimeMs: 1_000,
        reservedQuery: ["api_key"],
      }, simulator);
      expect(
        new RestHandler([grant]).read({
          scheme: "https",
          authority: "api.github.com",
          path: `${ROOT}echo`,
        }),
      ).toMatchObject({ ok: true });
      expect(simulator.calls.map((call) => call.url)).toEqual([
        `${BASE}echo`,
        `${BASE}plain?a=1`,
      ]);
      expect(JSON.stringify(evidence.records)).not.toContain("echoed");
    });
    it("keeps an echoed reserved value out of the hop-ceiling record", () => {
      const evidence = new MemoryEvidence();
      const simulator = new RestSimulator(BASE, {
        "loop": moved(302, `${BASE}loop?api_key=echoed&a=1`),
      }, evidence);
      const grant = new RestGrant({
        base: BASE,
        requests: 10,
        responseBytes: 100,
        timeoutMs: 100,
        lifetimeMs: 1_000,
        reservedQuery: ["api_key"],
      }, simulator);
      expect(
        new RestHandler([grant]).read({
          scheme: "https",
          authority: "api.github.com",
          path: `${ROOT}loop`,
        }),
      ).toEqual({ ok: false, reason: "resource-status 302" });
      expect(evidence.records.at(-1)).toMatchObject({
        url: `${BASE}loop?a=1`,
        refusal: "resource-status 302",
      });
      expect(JSON.stringify(evidence.records)).not.toContain("echoed");
    });
    it("leaves request-record application unfollowed", () => {
      const { run } = harness();
      expect(run(`(api [.path “moved”]).status`)).toEqual("301");
    });
  });
  describe("write folds (20d)", () => {
    const writer = (overrides: Partial<RestGrantSpec> = {}) => {
      const evidence = new MemoryEvidence();
      const simulator = new RestSimulator(BASE, {
        "notes": { status: 201, headers: TEXT, body: "created" },
        "broken": { status: 500, body: "boom" },
        "moved": {
          status: 301,
          headers: { location: `${BASE}notes` },
        },
        "slow": { status: 201, delayMs: 5_000 },
      }, evidence);
      const grant = new RestGrant({
        base: BASE,
        methods: ["GET", "POST"],
        requests: 20,
        requestBytes: 100,
        responseBytes: 100,
        timeoutMs: 1_000,
        lifetimeMs: 60_000,
        ...overrides,
      }, simulator);
      const root = FrameResource.root(
        new MemoryStore(),
        ResourceHandlers.of({ https: new RestHandler([grant]) }),
      );
      const run = (source: string): string => {
        const answer = evaluate(`.notes '${BASE}notes'; ${source}`, {
          [RESOURCE_ROOT_KEY]: root,
        }).asArray().at(-1);
        return (answer ?? Frame.nil).toString();
      };
      return { evidence, simulator, run };
    };
    const TEXT_TYPE = { "content-type": "text/plain; charset=utf-8" };
    it("sends one POST of a single pipe's whole text", () => {
      const { run, simulator, evidence } = writer();
      expect(run(`“hello” | notes`)).toEqual("5");
      expect(run(`[“a”, “b”, “c”] | notes`)).toEqual("3");
      expect(run(`“é” | notes`)).toEqual("1");
      expect(run(`“” | notes`)).toEqual("0");
      expect(simulator.calls).toEqual([
        ["hello"],
        ["abc"],
        ["é"],
        [""],
      ].map(([body]) => ({
        method: "POST",
        url: `${BASE}notes`,
        headers: TEXT_TYPE,
        body,
      })));
      expect(evidence.records.map((record) => record.phase)).toEqual(
        Array(4).fill(["intent", "completion"]).flat(),
      );
    });
    it("sends bytestrings, blobs and mixed bodies as bytes (20d 9, 12, 13)", () => {
      const { run, simulator, evidence } = writer();
      const sent = () => [...simulator.calls.at(-1)!.bodyBytes!];
      expect(run(`\\3\\a\u00ffb | notes`)).toEqual("3");
      expect(sent()).toEqual([0x61, 0xff, 0x62]);
      expect(run(`[“hé”, \\2\\ab] | notes`)).toEqual("5");
      expect(sent()).toEqual([0x68, 0xc3, 0xa9, 0x61, 0x62]);
      expect(run(`[0x00ff] | notes`)).toEqual("2");
      expect(sent()).toEqual([0x00, 0xff]);
      expect(run(`0x00ff | notes`)).toEqual("2");
      expect(sent()).toEqual([0x00, 0xff]);
      expect(run(`[0xabc] | notes`)).toEqual("2");
      expect(sent()).toEqual([0xab, 0xc0]);
      expect(run(`[0xab, 0xc] | notes`)).toEqual("2");
      expect(sent()).toEqual([0xab, 0xc0]);
      expect(run(`[0xa, 0xb] | notes`)).toEqual("2");
      expect(sent()).toEqual([0xa0, 0xb0]);
      expect(run(`[0b1] | notes`)).toEqual("1");
      expect(sent()).toEqual([0x80]);
      expect(run(`[0b1, “x”, 0b1] | notes`)).toEqual("3");
      expect(sent()).toEqual([0x80, 0x78, 0x80]);
      expect(simulator.calls.every((call) => call.body === undefined))
        .toEqual(true);
      expect(simulator.calls.map((call) => call.headers)).toEqual(
        Array(9).fill(TEXT_TYPE),
      );
      expect(
        evidence.records.filter((record) => record.phase === "intent")
          .map((record) => record.requestBytes),
      ).toEqual([3, 5, 2, 2, 2, 2, 2, 1, 3]);
    });
    it("sends a named, aliased or argument bytestring or blob as its bytes", () => {
      const { run, simulator } = writer();
      const sent = () => [...simulator.calls.at(-1)!.bodyBytes!];
      expect(run(`.b \\2\\ab; .c b; [c, “!”] | notes`)).toEqual("3");
      expect(sent()).toEqual([0x61, 0x62, 0x21]);
      expect(run(`.x 0xabc; [x] | notes`)).toEqual("2");
      expect(sent()).toEqual([0xab, 0xc0]);
      expect(run(`.f {[_, 0x0f] | notes}; f \\1\\z`)).toEqual("2");
      expect(sent()).toEqual([0x7a, 0x0f]);
    });
    it("counts binary parts, padding included, against the budget first", () => {
      const { run, simulator } = writer({ requestBytes: 2 });
      const refused = refusal("resource-budget request-size", `${BASE}notes`);
      expect(run(`[0xab, 0xc] | notes`)).toEqual("2");
      // 0xabc pads to two bytes, so one more byte passes the budget.
      expect(run(`[0xabc, \\1\\z] | notes`)).toEqual(refused);
      expect(run(`[\\2\\ab, “c”] | notes`)).toEqual(refused);
      expect(simulator.calls).toHaveLength(1);
    });
    it("sends a double pipe's named members as one form", () => {
      const { run, simulator } = writer();
      expect(run(`[.a “1”; .b “x y”; .n 3;] || notes`)).toEqual("13");
      expect(simulator.calls).toEqual([{
        method: "POST",
        url: `${BASE}notes`,
        headers: { "content-type": "application/x-www-form-urlencoded" },
        body: "a=1&b=x+y&n=3",
      }]);
    });
    it("uses the grant's content type for each mode", () => {
      const { run, simulator } = writer({
        textType: "application/json",
        formType: "application/x-www-form-urlencoded; charset=utf-8",
      });
      run(`“{}” | notes`);
      run(`[.a “1”;] || notes`);
      expect(simulator.calls.map((call) => call.headers)).toEqual([
        { "content-type": "application/json" },
        {
          "content-type": "application/x-www-form-urlencoded; charset=utf-8",
        },
      ]);
    });
    it("refuses what is not content, or not allowed, and sends nothing", () => {
      const { run, simulator, evidence } = writer({ requestBytes: 4 });
      const refused = (reason: string) => refusal(reason, `${BASE}notes`);
      expect(run(`[.a “1”; “x”] || notes`)).toEqual(
        refused("resource-request-shape"),
      );
      expect(run(`[.a [1, 2];] || notes`)).toEqual(
        refused("resource-request-shape"),
      );
      expect(run(`“hello” | notes`)).toEqual(
        refused("resource-budget request-size"),
      );
      expect(simulator.calls).toEqual([]);
      expect(evidence.records.map((record) => record.refusal)).toEqual([
        "resource-request-shape",
        "resource-request-shape",
        "resource-budget request-size",
      ]);
      const reader = writer({ methods: ["GET"] });
      expect(reader.run(`“x” | notes`)).toEqual(
        refused("resource-method-forbidden"),
      );
      // A GET-only grant has no body budget, so its refusal names the method.
      expect(reader.run(`“a note” | notes`)).toEqual(
        refused("resource-method-forbidden"),
      );
      expect(reader.simulator.calls).toEqual([]);
    });
    it("refuses a body over the budget while it accumulates, and sends nothing", () => {
      const { run, simulator, evidence } = writer({ requestBytes: 4 });
      const refused = refusal("resource-budget request-size", `${BASE}notes`);
      expect(run(`[“ab”, “cd”, “e”] | notes`)).toEqual(refused);
      expect(run(`[.a “1”; .b “2”;] || notes`)).toEqual(refused);
      expect(run(`“abcd” | notes`)).toEqual("4");
      expect(run(`[.a “12”;] || notes`)).toEqual("4");
      expect(simulator.calls.map((call) => call.body)).toEqual([
        "abcd",
        "a=12",
      ]);
      expect(
        evidence.records.filter((record) => record.outcome === "refused")
          .map((record) => record.refusal),
      ).toEqual(Array(2).fill("resource-budget request-size"));
    });
    it("writes through a name or alias, and refuses an error midstream", () => {
      const { run, simulator } = writer();
      expect(run(`.n notes; .m n; [“a”, “b”] | m`)).toEqual("2");
      expect(run(`[“a”, 1 / 0, “b”] | notes`)).toEqual(
        refusal("resource-request-shape", `${BASE}notes`),
      );
      expect(simulator.calls.map((call) => call.body)).toEqual(["ab"]);
    });
    it("answers the status of a completed reply, and follows no redirect", () => {
      const { run, simulator } = writer();
      expect(run(`“x” | '${BASE}missing'`)).toEqual(
        refusal("resource-absent", `${BASE}missing`),
      );
      expect(run(`“x” | '${BASE}broken'`)).toEqual(
        refusal("resource-status 500", `${BASE}broken`),
      );
      expect(run(`“x” | '${BASE}moved'`)).toEqual(
        refusal("resource-status 301", `${BASE}moved`),
      );
      expect(simulator.calls.map((call) => call.url)).toEqual([
        `${BASE}missing`,
        `${BASE}broken`,
        `${BASE}moved`,
      ]);
    });
    it("reports a lost reply as uncertain, without retrying", () => {
      const { run, simulator } = writer();
      expect(run(`“x” | '${BASE}slow'`)).toMatch(
        /^\$!\.resource-effect-uncertain [0-9a-f-]{36} /,
      );
      expect(simulator.calls).toHaveLength(1);
    });
    it("leaves maps, ordinary folds and application unchanged", () => {
      const { run, simulator } = writer();
      expect(run(`“ab” | “”`)).toEqual("“ab”");
      expect(run(`[“a”, “b”] | []`)).toEqual("[“a”, “b”]");
      expect(run(`“” | “”`)).toEqual("“”");
      // A map applies the resource to each element, and so does application:
      // neither is a fold, so neither sends anything.
      expect(run(`“ab” & notes`)).toContain("$!.resource-");
      expect(run(`notes “x”`)).toContain("$!.resource-");
      expect(simulator.calls).toEqual([]);
      expect([run(`“a” | notes`), run(`“b” | notes`)]).toEqual(["1", "1"]);
      expect(simulator.calls).toHaveLength(2);
    });
  });
  describe("adversarial attempts fail closed", () => {
    it("cannot reach another origin or a sub-path by writing a literal", () => {
      const { run, simulator } = harness();
      for (
        const literal of [
          "https://evil.example/",
          `${BASE}issues/`,
          "https://api.github.com/repos/TheSwanFactory/",
          "https://user@api.github.com/repos/TheSwanFactory/hclang/",
        ]
      ) {
        expect(run(`'${literal}' [.path “x”]`)).toEqual(
          refusal("resource-unbound", literal),
        );
      }
      for (
        const literal of [
          "https://evil.example/",
          "https://api.github.com/repos/TheSwanFactory/",
          "https://api.github.com/repos/TheSwanFactory/hclang-other/",
        ]
      ) {
        expect(run(`'${literal}' | “”`)).toEqual(
          refusal("resource-unbound", literal),
        );
      }
      expect(simulator.calls).toEqual([]);
    });
    it("cannot widen a read by spelling its literal (19d)", () => {
      const { run, simulator, evidence } = harness();
      for (
        const [literal, reason] of [
          [`https://user@api.github.com/repos/x/`, "resource-escaped-root"],
          [`${BASE}x/../../hclang-other/`, "resource-parent-escape"],
          [`${BASE}x/..`, "resource-parent-escape"],
          [`${BASE}./issues`, "resource-parent-escape"],
          [`${BASE}%2e%2e/x`, "resource-encoded-separator"],
          [`${BASE}a%2Fb`, "resource-encoded-separator"],
          [`${BASE}a%5cb`, "resource-encoded-separator"],
          [`${BASE}a%zz`, "resource-invalid-encoding"],
        ]
      ) {
        expect(run(`'${literal}' | “”`)).toEqual(refusal(reason, literal));
      }
      expect(simulator.calls).toEqual([]);
      expect(evidence.records.every((record) => record.grant === null))
        .toEqual(true);
    });
    it("cannot escape the path scope", () => {
      const { run, simulator } = harness();
      for (
        const [path, reason] of [
          ["../hclang-other", "resource-parent-escape"],
          ["issues/../../x", "resource-parent-escape"],
          ["%2e%2e/x", "resource-encoded-separator"],
          ["%2E%2E%2Fx", "resource-encoded-separator"],
          ["a%5cb", "resource-encoded-separator"],
          ["//evil.example/x", "resource-authority-unbound"],
          ["https://evil.example/x", "resource-scheme-unbound"],
          ["x?y=1", "resource-part-unsupported"],
        ]
      ) {
        expect(run(`api [.path “${path}”]`)).toEqual(refusal(reason));
      }
      expect(simulator.calls).toEqual([]);
    });
    it("cannot send anything but a GET, or a body", () => {
      const { run, simulator } = harness();
      for (
        const request of [
          `[.body “x”]`,
          `“a string”`,
          `7`,
          `[.path “x”, 1]`,
          `[.path 1]`,
          `[.method 1]`,
          `[.body 1]`,
          `[.query [.a 1]]`,
          `[.headers “accept”]`,
        ]
      ) {
        expect(run(`api ${request}`)).toEqual(
          refusal("resource-request-shape"),
        );
      }
      expect(run(`api [.method “POST”]`)).toEqual(
        refusal("resource-method-forbidden"),
      );
      expect(simulator.calls).toEqual([]);
      expect(run(`api [.method “GET”]`)).toContain(".status 200");
    });
    it("cannot set a forbidden header", () => {
      const { run, simulator } = harness();
      for (
        const name of ["authorization", "cookie", "host", "proxy-authorization"]
      ) {
        expect(run(`api [.headers [.${name} “x”]]`)).toEqual(
          refusal("resource-header-forbidden"),
        );
      }
      expect(simulator.calls).toEqual([]);
    });
    it("cannot exceed the request budget, however it repeats", () => {
      const { run, simulator } = harness({ requests: 2 });
      expect(run(`.k {api [.path “issues/277”]}; [k (), k ()]`)).toContain(
        "200",
      );
      expect(run(`.b api; b [.path “issues/277”]`)).toEqual(
        refusal("resource-budget requests"),
      );
      expect(run(`'${BASE}' [.path “issues/277”]`)).toEqual(
        refusal("resource-budget requests"),
      );
      expect(simulator.calls.length).toEqual(2);
    });
    it("spends a request on a transport failure, with no retry", () => {
      const evidence = new MemoryEvidence();
      let sends = 0;
      const failing: RestTransport = {
        describe: () => "failing",
        send: (_request, stub) => {
          sends++;
          evidence.append({
            ...stub,
            outcome: "sent",
            status: null,
            responseBytes: 0,
            refusal: "resource-transport",
          });
          return { ok: false, reason: "resource-transport" };
        },
        record: (record) => evidence.append(record),
      };
      const grant = new RestGrant({
        base: BASE,
        requests: 1,
        responseBytes: 10,
        timeoutMs: 10,
        lifetimeMs: 1_000,
      }, failing);
      const request = {
        ok: true as const,
        request: { query: [], headers: [] },
      };
      expect(grant.exchange(request)).toEqual({
        ok: false,
        reason: "resource-transport",
      });
      expect(grant.exchange(request)).toEqual({
        ok: false,
        reason: "resource-budget requests",
      });
      expect(sends).toEqual(1);
      expect(evidence.records.length).toEqual(2);
    });
    it("cannot exceed the response-size, time or lifetime budgets", () => {
      const { run, clock, grant } = harness();
      expect(run(`api [.path “large”]`)).toEqual(
        refusal("resource-budget response-size"),
      );
      expect(run(`api [.path “slow”]`)).toEqual(
        refusal("resource-transport timeout"),
      );
      clock.now = 60_001;
      expect(run(`api [.path “issues/277”]`)).toEqual(
        refusal("resource-budget lifetime"),
      );
      expect(grant.requestsSent()).toEqual(2);
    });
    it("answers resource-revoked once the harness revokes the grant", () => {
      const { run, grant, simulator } = harness();
      grant.revoke();
      expect(run(`api [.path “issues/277”]`)).toEqual(
        refusal("resource-revoked"),
      );
      expect(run(`api | “”`)).toEqual(refusal("resource-revoked"));
      expect(simulator.calls).toEqual([]);
    });
    it("gains nothing from a second literal, an alias or a closure", () => {
      const { run, grant } = harness({ requests: 3 });
      run(`.again '${BASE}'; again [.path “issues/277”]`);
      run(`.m_ api; m_ [.path “issues/277”]`);
      run(`.outer {.inner {api [.path “issues/277”]}; inner ()}; outer ()`);
      expect(run(`api [.path “issues/277”]`)).toEqual(
        refusal("resource-budget requests"),
      );
      expect(grant.requestsSent()).toEqual(3);
    });
    it("returns no Frame with authority, and no raw host callback", () => {
      const { run, simulator } = harness();
      const response = evaluate(`.api '${BASE}'; api [.path “issues/277”]`, {
        [RESOURCE_ROOT_KEY]: FrameResource.root(
          new MemoryStore(),
          ResourceHandlers.of({
            https: new RestHandler([
              new RestGrant({
                base: BASE,
                requests: 1,
                responseBytes: 100,
                timeoutMs: 100,
                lifetimeMs: 1_000,
              }, new RestSimulator(BASE, FIXTURES)),
            ]),
          }),
        ),
      }).asArray().at(-1)!;
      const reachable = (frame: Frame, seen = new Set<Frame>()): Frame[] => {
        if (seen.has(frame)) return [];
        seen.add(frame);
        return [
          frame,
          ...frame.meta_keys().flatMap((key) =>
            reachable(frame.getOwn(key), seen)
          ),
        ];
      };
      const frames = reachable(response);
      expect(frames.some((frame) => frame instanceof FrameResource)).toEqual(
        false,
      );
      expect(frames.map((frame) => frame.className()).sort()).toEqual([
        "FrameArray",
        "FrameArray",
        "FrameCount",
        "FrameString",
        "FrameString",
      ]);
      for (
        const probe of [
          "api.handler",
          "api.grants",
          "api.transport",
          "api.handlers",
          "api.store",
          "$$.root.handlers",
        ]
      ) {
        expect(run(probe)).toContain("name-missing");
      }
      // Applying a response to a request is ordinary aggregate application:
      // it collects the record, and sends nothing.
      run(`(api [.path “issues/277”]) [.path “issues/277”]`);
      expect(simulator.calls.length).toEqual(1);
    });
  });
  describe("evidence", () => {
    it("records exactly one entry per application, sent or refused", () => {
      const { run, evidence, handler } = harness({ requests: 2 });
      run(`api [.path “issues/277”]`);
      run(`api [.path “../x”]`);
      run(`api [.method “POST”]`);
      run(`api | “”`);
      run(`'https://evil.example/' [.path “x”]`);
      run(`api [.path “issues/277”]`);
      run(`api [.path “large”]`);
      expect(handler.applications).toEqual(7);
      expect(evidence.records.length).toEqual(7);
      expect(evidence.records.map((record) => record.outcome)).toEqual([
        "sent",
        "refused",
        "refused",
        "sent",
        "refused",
        "refused",
        "refused",
      ]);
      const first: RestEvidence = evidence.records[0];
      expect(first).toEqual({
        grant: BASE,
        at: "1970-01-01T00:00:00.000Z",
        method: "GET",
        url: `${BASE}issues/277`,
        outcome: "sent",
        status: 200,
        responseBytes: 14,
        refusal: null,
      });
      expect(evidence.records[4].grant).toEqual(null);
      expect(evidence.records[4].refusal).toEqual("resource-unbound");
    });
    it("holds no request header value", () => {
      const { run, evidence } = harness();
      run(`api [.path “issues/277”, .headers [.accept “secret-value”]]`);
      run(`api [.headers [.authorization “token-value”]]`);
      const text = JSON.stringify(evidence.records);
      expect(text).not.toContain("secret-value");
      expect(text).not.toContain("token-value");
    });
    it("fails closed when an append fails, discarding the response", () => {
      const { run, evidence, simulator } = harness();
      evidence.failing = true;
      expect(run(`api [.path “issues/277”]`)).toEqual(
        refusal("resource-evidence"),
      );
      expect(run(`api [.path “../x”]`)).toEqual(refusal("resource-evidence"));
      expect(run(`api | “”`)).toEqual(refusal("resource-evidence"));
      expect(simulator.calls.length).toEqual(2);
    });
    it("cannot be suppressed, forged or redirected from HC", () => {
      const { run, evidence, store } = harness();
      run(`'./evidence.jsonl' “{\\"forged\\":true}”`);
      run(`api [.path “issues/277”]`);
      expect(store.read("evidence.jsonl").ok).toEqual(true);
      expect(evidence.records.length).toEqual(1);
      expect(JSON.stringify(evidence.records)).not.toContain("forged");
    });
  });
});
