/**
 * The live worker transport against a loopback server this test starts.
 *
 * Runs as `deno task test:rest-loopback`, with net permission for `127.0.0.1`
 * only, so it exercises the real `--rest` startup check, the real worker, the
 * real `fetch` and the real evidence file, without leaving the machine. The
 * server runs in its own worker, because the main isolate blocks in
 * `Atomics.wait` while each request is in flight.
 */
import { expect } from "@std/expect";
import { afterAll, beforeAll, describe, it } from "@std/testing/bdd";
import {
  Frame,
  FrameResource,
  MemoryStore,
  RESOURCE_ROOT_KEY,
  ResourceHandlers,
  type RestEvidence,
} from "../../lib/frames.ts";
import { evaluate } from "../../lib/execute/evaluate.ts";
import { attenuateRestPolicy } from "../../lib/frames/rest-authority.ts";
import { restGrantPolicy } from "../../lib/frames/rest-policy.ts";
import { loadRestConfig, type RestInstall } from "./rest-config.ts";
import { LiveTransport } from "./rest-worker.ts";
import { sha256Hex, signV4 } from "./rest-sigv4.ts";
/** One request the loopback server received. */
interface Received {
  readonly method: string;
  readonly path: string;
  readonly headers: Record<string, string>;
  readonly body?: string;
  readonly bytes?: number[];
}
const SERVER = `
const server = Deno.serve({ hostname: "127.0.0.1", port: 0, onListen() {} },
  async (request) => {
    const url = new URL(request.url);
    const raw = request.method === "POST"
      ? new Uint8Array(await request.arrayBuffer()) : undefined;
    self.postMessage({ kind: "request", method: request.method,
      path: url.pathname + url.search,
      headers: Object.fromEntries(request.headers.entries()),
      body: raw && new TextDecoder().decode(raw), bytes: raw && [...raw] });
    const json = { "content-type": "application/json; charset=utf-8" };
    switch (url.pathname) {
      case "/api/issues/277":
        return new Response('{"number":277}', { headers: { ...json,
          "set-cookie": "session=secret", "x-internal": "hidden",
          etag: "W/\\"277\\"" } });
      case "/api":
      case "/api/":
        return new Response('{"api":true}', { headers: json });
      case "/api/search":
        return new Response(url.search, { headers: { "content-type": "text/plain" } });
      case "/api/moved":
        return new Response("", { status: 302,
          headers: { location: "http://127.0.0.1:" + server.addr.port + "/outside" } });
      case "/api/hop":
        return new Response("", { status: 307, headers: { location: "issues/277" } });
      case "/api/big-hop":
        return new Response("x".repeat(100000),
          { status: 302, headers: { location: "issues/277" } });
      case "/api/slow-body-hop":
        return new Response(new ReadableStream({ async start(controller) {
          await new Promise((resolve) => setTimeout(resolve, 2000));
          controller.close();
        } }), { status: 302, headers: { location: "issues/277" } });
      case "/api/notes":
        return new Response("created", { status: 201 });
      case "/api/slow-500":
        return new Response(new ReadableStream({ async start(controller) {
          await new Promise((resolve) => setTimeout(resolve, 2000));
          controller.enqueue(new TextEncoder().encode("late"));
          controller.close();
        } }), { status: 500 });
      case "/api/no-location":
        return new Response("", { status: 302 });
      case "/api/loop":
        return new Response("", { status: 302, headers: { location: "/api/loop" } });
      case "/api/slow-hop":
        await new Promise((resolve) => setTimeout(resolve, 300));
        return new Response("", { status: 302, headers: { location: "/api/slow" } });
      case "/api/large":
        return new Response("x".repeat(100000));
      case "/api/slow":
        await new Promise((resolve) => setTimeout(resolve, 2000));
        return new Response("late");
      case "/api/broken":
        return new Response("boom", { status: 500 });
      case "/api/huge-header":
        return new Response("", { headers: { link: "x".repeat(70000) } });
      case "/api/bytes":
        return new Response(new Uint8Array([0x61, 0xff, 0x62]));
      case "/api/gz-text":
      case "/api/gz-bin": {
        const raw = url.pathname.endsWith("text")
          ? new TextEncoder().encode("zipped é")
          : new Uint8Array([0, 1, 2, 255]);
        const zipped = await new Response(new Blob([raw]).stream()
          .pipeThrough(new CompressionStream("gzip"))).arrayBuffer();
        return new Response(zipped, { headers: { "content-encoding": "gzip",
          "content-type": url.pathname.endsWith("text")
            ? "text/plain; charset=utf-8" : "application/octet-stream" } });
      }
      case "/api/latin":
        return new Response(new Uint8Array([0x68, 0xe9]),
          { headers: { "content-type": "text/plain; charset=iso-8859-1" } });
      case "/api/bad-text":
        return new Response(new Uint8Array([0x61, 0xff]),
          { headers: { "content-type": "text/plain; charset=utf-8" } });
      default:
        return new Response('{"message":"Not Found"}', { status: 404, headers: json });
    }
  });
self.postMessage({ kind: "listening", port: server.addr.port });
`;
let server: Worker;
let port = 0;
const received: Received[] = [];
let directory = "";
const configFile = (grants: unknown[]): string => {
  const file = `${directory}/grants-${crypto.randomUUID()}.json`;
  Deno.writeTextFileSync(file, JSON.stringify(grants));
  return file;
};
const grant = (overrides: Record<string, unknown> = {}) => ({
  base: `http://127.0.0.1:${port}/api/`,
  transport: "live",
  requests: 50,
  responseBytes: 1000,
  timeoutMs: 500,
  lifetimeMs: 60_000,
  evidence: "evidence/loopback.jsonl",
  ...overrides,
});
/** Lets the server worker's messages arrive. */
const settle = () => new Promise((resolve) => setTimeout(resolve, 100));
/** Drops what the server received before this point. */
const reset = async () => {
  await settle();
  received.length = 0;
};
describe("live REST transport over loopback", () => {
  let install: RestInstall;
  let base = "";
  const run = (source: string): string => {
    const answer = evaluate(`.api '${base}'; ${source}`, {
      [RESOURCE_ROOT_KEY]: FrameResource.root(
        new MemoryStore(),
        ResourceHandlers.of(install.handlers),
      ),
    }).asArray().at(-1);
    return (answer ?? Frame.nil).toString();
  };
  const evidence = (): RestEvidence[] =>
    Deno.readTextFileSync(`${directory}/evidence/loopback.jsonl`).trim()
      .split("\n").map((line) => JSON.parse(line));
  const refusal = (reason: string) => `$!.${reason} '${base}'`;
  beforeAll(async () => {
    directory = Deno.makeTempDirSync({ prefix: "hc-rest-loopback-" });
    server = new Worker(
      URL.createObjectURL(
        new Blob([SERVER], { type: "application/javascript" }),
      ),
      { type: "module" },
    );
    port = await new Promise<number>((resolve) => {
      server.onmessage = (event) => {
        if (event.data.kind === "listening") resolve(event.data.port);
        else received.push(event.data);
      };
    });
    install = loadRestConfig(configFile([grant()]), "/nonexistent-root");
    base = install.grants[0].base;
  });
  afterAll(() => {
    install.close();
    server.terminate();
    Deno.removeSync(directory, { recursive: true });
  });
  it("sends an authorized GET and answers ordinary values", async () => {
    await reset();
    expect(run(`(api [.path “issues/277”]).status`)).toEqual("200");
    expect(run(`(api [.path “issues/277”]).body`)).toEqual(
      '“{"number":277}”',
    );
    expect(run(`(api [.path “issues/277”]).headers`)).toEqual(
      `[.content-length “14”; .content-type “application/json; charset=utf-8”; .etag “W/"277"”;]`,
    );
    expect(run(`api | “”`)).toEqual('“{"api":true}”');
    await settle();
    expect(received.map((each) => [each.method, each.path])).toEqual([
      ["GET", "/api/issues/277"],
      ["GET", "/api/issues/277"],
      ["GET", "/api/issues/277"],
      ["GET", "/api/"],
    ]);
    expect(received.every((each) => each.headers.authorization === undefined))
      .toEqual(true);
  });
  it("reads the path and query a literal names, as written (19d)", async () => {
    await reset();
    const unslashed = base.slice(0, -1);
    expect(run(`'${base}search?b=2&a=1&b=3#frag' | “”`)).toEqual(
      "“?b=2&a=1&b=3”",
    );
    expect(run(`'${unslashed}' | “”`)).toEqual('“{"api":true}”');
    expect(run(`'${base}issues/277' | “”`)).toEqual('“{"number":277}”');
    expect(run(`'${base}x/../../outside' | “”`)).toEqual(
      `$!.resource-parent-escape '${base}x/../../outside'`,
    );
    expect(run(`'${base}a%2fb' | “”`)).toEqual(
      `$!.resource-encoded-separator '${base}a%2fb'`,
    );
    expect(run(`'${base}search?q=%zz' | “”`)).toEqual(
      `$!.resource-invalid-encoding '${base}search?q=%zz'`,
    );
    await settle();
    expect(received.map((each) => [each.method, each.path])).toEqual([
      ["GET", "/api/search?b=2&a=1&b=3"],
      ["GET", "/api"],
      ["GET", "/api/issues/277"],
    ]);
    const sent = evidence().slice(-6, -1);
    expect(sent.map((each) => [each.grant, each.url, each.refusal])).toEqual([
      [base, `${base}search?b=2&a=1&b=3`, null],
      [base, unslashed, null],
      [base, `${base}issues/277`, null],
      [null, null, "resource-parent-escape"],
      [null, null, "resource-encoded-separator"],
    ]);
  });
  it("reads binary as one bytestring and refuses invalid text (19d)", async () => {
    await reset();
    expect(run(`('${base}bytes' | []).#`)).toEqual("1");
    expect(run(`('${base}bytes' | []).0.#`)).toEqual("3");
    expect(run(`('${base}bytes' | []).0 = \\3\\a\u00ffb`)).toEqual("<>");
    expect(run(`'${base}bad-text' | “”`)).toEqual(
      `$!.resource-text-invalid '${base}bad-text'`,
    );
    // A declared charset is translated to UTF-8.
    expect(run(`'${base}latin' | “”`)).toEqual("“hé”");
    // fetch decompresses a content-encoding, so the read, and the evidence's
    // byte count, see the decoded representation.
    expect(run(`'${base}gz-text' | “”`)).toEqual("“zipped é”");
    expect(run(`('${base}gz-bin' | []).0 = \\4\\\u0000\u0001\u0002\u00ff`))
      .toEqual("<>");
    const counted = evidence().slice(-2).map((each) => each.responseBytes);
    expect(counted).toEqual([9, 4]);
  });
  it("sends the query and allowed headers", async () => {
    await reset();
    run(
      `api [.path “issues”, .query [.state “open”], .headers [.accept “a/b”]]`,
    );
    await settle();
    expect(received).toHaveLength(1);
    expect(received[0].path).toEqual("/api/issues?state=open");
    expect(received[0].headers.accept).toEqual("a/b");
  });
  it("answers statuses as data and never follows a redirect", async () => {
    await reset();
    expect(run(`(api [.path “moved”]).status`)).toEqual("302");
    expect(run(`(api [.path “moved”]).headers.location`)).toEqual(
      `“http://127.0.0.1:${port}/outside”`,
    );
    expect(run(`(api [.path “nowhere”]).status`)).toEqual("404");
    expect(run(`(api [.path “broken”]).status`)).toEqual("500");
    await settle();
    expect(received.some((each) => each.path === "/outside")).toEqual(false);
  });
  it("follows a read's redirects inside the grant only (19d)", async () => {
    await reset();
    expect(run(`'${base}hop' | “”`)).toEqual('“{"number":277}”');
    expect(run(`'${base}moved' | “”`)).toEqual(
      `$!.resource-escaped-root '${base}moved'`,
    );
    expect(run(`'${base}loop' | “”`)).toEqual(
      `$!.resource-status 302 '${base}loop'`,
    );
    expect(run(`'${base}no-location' | “”`)).toEqual(
      `$!.resource-status 302 '${base}no-location'`,
    );
    await settle();
    expect(received.map((each) => each.path)).toEqual([
      "/api/hop",
      "/api/issues/277",
      "/api/moved",
      ...Array(6).fill("/api/loop"),
      "/api/no-location",
    ]);
    const records = evidence().slice(-13);
    expect(records.map((each) => [each.url, each.status, each.refusal]))
      .toEqual([
        [`${base}hop`, 307, null],
        [`${base}issues/277`, 200, null],
        [`${base}moved`, 302, null],
        [`http://127.0.0.1:${port}/outside`, null, "resource-escaped-root"],
        ...Array(6).fill([`${base}loop`, 302, null]),
        [`${base}loop`, null, "resource-status 302"],
        [`${base}no-location`, 302, null],
        [null, null, "resource-status 302"],
      ]);
  });
  it("follows a redirect without reading its large or slow body", async () => {
    await reset();
    const started = Date.now();
    expect(run(`'${base}big-hop' | “”`)).toEqual('“{"number":277}”');
    expect(run(`'${base}slow-body-hop' | “”`)).toEqual('“{"number":277}”');
    expect(Date.now() - started).toBeLessThan(1500);
    expect(evidence().at(-1)?.refusal).toBeNull();
  });
  it("shares one deadline across a read's hops", async () => {
    await reset();
    expect(run(`'${base}slow-hop' | “”`)).toEqual(
      `$!.resource-transport timeout '${base}slow-hop'`,
    );
    await settle();
    expect(received.map((each) => each.path)).toEqual([
      "/api/slow-hop",
      "/api/slow",
    ]);
  });
  it("sends a write fold as one POST and decides it by status (20d)", async () => {
    await reset();
    const writes = loadRestConfig(
      configFile([grant({ methods: ["GET", "POST"], requestBytes: 100 })]),
      "/nonexistent-root",
    );
    try {
      const write = (source: string): string => {
        const answer = evaluate(source, {
          [RESOURCE_ROOT_KEY]: FrameResource.root(
            new MemoryStore(),
            ResourceHandlers.of(writes.handlers),
          ),
        }).asArray().at(-1);
        return (answer ?? Frame.nil).toString();
      };
      expect(write(`[“a”, “b”] | '${base}notes'`)).toEqual("2");
      expect(write(`[.k “v”;] || '${base}notes'`)).toEqual("3");
      const started = Date.now();
      expect(write(`“x” | '${base}slow-500'`)).toEqual(
        `$!.resource-status 500 '${base}slow-500'`,
      );
      expect(Date.now() - started).toBeLessThan(1500);
      expect(write(`“x” | '${base}moved'`)).toEqual(
        `$!.resource-status 302 '${base}moved'`,
      );
      expect(write(`[\\2\\a\u00ff, 0xabc] | '${base}notes'`)).toEqual("4");
      await settle();
      expect(received.map((each) => [each.method, each.path, each.body]))
        .toEqual([
          ["POST", "/api/notes", "ab"],
          ["POST", "/api/notes", "k=v"],
          ["POST", "/api/slow-500", "x"],
          ["POST", "/api/moved", "x"],
          ["POST", "/api/notes", "a\uFFFD\uFFFD\uFFFD"],
        ]);
      expect(received.at(-1)!.bytes).toEqual([0x61, 0xff, 0xab, 0xc0]);
      expect(received.map((each) => each.headers["content-type"])).toEqual([
        "text/plain; charset=utf-8",
        "application/x-www-form-urlencoded",
        "text/plain; charset=utf-8",
        "text/plain; charset=utf-8",
        "text/plain; charset=utf-8",
      ]);
      const records = evidence().slice(-10, -2);
      expect(records.map((each) => [each.phase, each.status])).toEqual([
        ["intent", null],
        ["completion", 201],
        ["intent", null],
        ["completion", 201],
        ["intent", null],
        ["completion", 500],
        ["intent", null],
        ["completion", 302],
      ]);
    } finally {
      writes.close();
    }
  });
  it("replaces invalid UTF-8 rather than failing", () => {
    expect(run(`(api [.path “bytes”]).body`)).toEqual("“a\uFFFDb”");
  });
  it("refuses origin, path, method and header attempts before sending", async () => {
    await reset();
    const outside = `http://127.0.0.1:${port}/outside/`;
    expect(run(`'${outside}' [.path “x”]`)).toEqual(
      `$!.resource-unbound '${outside}'`,
    );
    expect(run(`api [.path “../outside”]`)).toEqual(
      refusal("resource-parent-escape"),
    );
    expect(run(`api [.path “%2e%2e/outside”]`)).toEqual(
      refusal("resource-encoded-separator"),
    );
    expect(run(`api [.method “POST”]`)).toEqual(
      refusal("resource-method-forbidden"),
    );
    expect(run(`api [.headers [.authorization “x”]]`)).toEqual(
      refusal("resource-header-forbidden"),
    );
    await settle();
    expect(received).toEqual([]);
  });
  it("enforces the response-size and timeout budgets in the worker", () => {
    expect(run(`api [.path “large”]`)).toEqual(
      refusal("resource-budget response-size"),
    );
    expect(run(`api [.path “slow”]`)).toEqual(
      refusal("resource-transport timeout"),
    );
  });
  it("writes one evidence line per application, outside the root", () => {
    const before = evidence().length;
    run(`api [.path “issues/277”, .headers [.accept “secret-value”]]`);
    run(`api [.path “../x”]`);
    const after = evidence();
    expect(after.length).toEqual(before + 2);
    expect(after.at(-2)).toMatchObject({
      grant: base,
      method: "GET",
      url: `${base}issues/277`,
      outcome: "sent",
      status: 200,
      responseBytes: 14,
      refusal: null,
    });
    expect(after.at(-1)).toMatchObject({
      outcome: "refused",
      refusal: "resource-parent-escape",
    });
    expect(JSON.stringify(after)).not.toContain("secret-value");
  });
  it("fails closed when the evidence append fails", async () => {
    await reset();
    Deno.mkdirSync(`${directory}/blocked/evidence.jsonl`, { recursive: true });
    const blocked = loadRestConfig(
      configFile([grant({ evidence: "blocked/evidence.jsonl" })]),
      "/nonexistent-root",
    );
    try {
      const answer = evaluate(`'${base}' [.path “issues/277”]`, {
        [RESOURCE_ROOT_KEY]: FrameResource.root(
          new MemoryStore(),
          ResourceHandlers.of(blocked.handlers),
        ),
      }).toString();
      expect(answer).toContain("$!.resource-evidence");
      expect(answer).not.toContain("277}");
    } finally {
      blocked.close();
    }
    await settle();
    expect(received).toHaveLength(1);
  });
  it("answers resource-transport when allowlisted headers overflow", () => {
    expect(run(`api [.path “huge-header”]`)).toEqual(
      refusal("resource-transport"),
    );
  });
  it("records a main-isolate refusal through the worker, failing closed", () => {
    Deno.mkdirSync(`${directory}/blocked2/evidence.jsonl`, { recursive: true });
    const blocked = loadRestConfig(
      configFile([grant({ evidence: "blocked2/evidence.jsonl" })]),
      "/nonexistent-root",
    );
    try {
      const answer = evaluate(`'${base}' [.path “../x”]`, {
        [RESOURCE_ROOT_KEY]: FrameResource.root(
          new MemoryStore(),
          ResourceHandlers.of(blocked.handlers),
        ),
      }).toString();
      expect(answer).toContain("$!.resource-evidence");
    } finally {
      blocked.close();
    }
  });
  describe("the worker re-verifies against its own grant", () => {
    const policy = () =>
      restGrantPolicy({
        base,
        requests: 5,
        responseBytes: 1000,
        timeoutMs: 500,
        lifetimeMs: 60_000,
      });
    const stub = (url: string | null) => ({
      grant: base,
      at: new Date(0).toISOString(),
      method: "GET",
      url,
    });
    const outgoing = (url: string, headers: Record<string, string> = {}) => ({
      url,
      headers,
      timeoutMs: 500,
      responseBytes: 1000,
    });
    const asked = (
      request: Record<string, unknown>,
    ): Parameters<LiveTransport["authorize"]>[1] => ({
      ok: true,
      request: { query: [], headers: [], ...request },
    });
    it("refuses a URL, path or header the main isolate should have", async () => {
      await reset();
      const live = new LiveTransport(
        policy(),
        `${directory}/evidence/direct.jsonl`,
      );
      try {
        const outside = `http://127.0.0.1:${port}/outside`;
        expect(live.authorize(base, asked({ target: outside }))).toEqual({
          ok: false,
          reason: "resource-escaped-root",
        });
        expect(live.authorize(base, asked({ path: "../other" })))
          .toEqual({ ok: false, reason: "resource-parent-escape" });
        expect(
          live.authorize(
            base,
            asked({ path: "issues", headers: [["authorization", "x"]] }),
          ),
        ).toEqual({ ok: false, reason: "resource-header-forbidden" });
      } finally {
        live.close();
      }
      await settle();
      expect(received).toEqual([]);
      expect(
        Deno.readTextFileSync(`${directory}/evidence/direct.jsonl`).trim()
          .split("\n"),
      ).toHaveLength(3);
    });
    it("never sends a request its caller built (spec a32/01, 10.3)", async () => {
      await reset();
      const file = `${directory}/evidence/built.jsonl`;
      const live = new LiveTransport(policy(), file);
      try {
        const url = `${base}issues/277`;
        expect(live.send(outgoing(url), stub(url))).toEqual({
          ok: false,
          reason: "resource-unbound",
        });
        // The grant itself still sends what its worker decides.
        expect(live.authorize(base, asked({ path: "issues/277" })))
          .toMatchObject({ ok: true, status: 200 });
        expect(live.requestsSent(base)).toBe(1);
      } finally {
        live.close();
      }
      await settle();
      expect(received.map((request) => request.path)).toEqual([
        "/api/issues/277",
      ]);
      const records = Deno.readTextFileSync(file).trim().split("\n")
        .map((line) => JSON.parse(line));
      expect(records.map((record) => [record.outcome, record.refusal]))
        .toEqual([["refused", "resource-unbound"], ["sent", null]]);
    });
    it("answers false for a record its evidence file cannot take", () => {
      Deno.mkdirSync(`${directory}/blocked3/evidence.jsonl`, {
        recursive: true,
      });
      const live = new LiveTransport(
        policy(),
        `${directory}/blocked3/evidence.jsonl`,
      );
      try {
        expect(
          live.record({
            ...stub(null),
            grant: null,
            outcome: "refused",
            status: null,
            responseBytes: 0,
            refusal: "resource-unbound",
          }),
        ).toBe(false);
      } finally {
        live.close();
      }
    });
    it("answers resource-transport when the connection fails", () => {
      const listener = Deno.listen({ hostname: "127.0.0.1", port: 0 });
      const closed = (listener.addr as Deno.NetAddr).port;
      listener.close();
      const closedBase = `http://127.0.0.1:${closed}/api/`;
      const live = new LiveTransport(
        restGrantPolicy({
          base: closedBase,
          requests: 1,
          responseBytes: 10,
          timeoutMs: 2_000,
          lifetimeMs: 60_000,
        }),
        `${directory}/evidence/closed.jsonl`,
      );
      try {
        expect(live.authorize(closedBase, asked({ path: "x" })))
          .toEqual({ ok: false, reason: "resource-transport" });
      } finally {
        live.close();
      }
    });
    it("stops waiting for a worker that never answers", () => {
      const live = new LiveTransport(
        policy(),
        `${directory}/evidence/stopped.jsonl`,
        0,
      );
      live.close();
      expect(live.authorize(base, asked({ path: "issues" })))
        .toEqual({ ok: false, reason: "resource-transport closed" });
      expect(live.send(outgoing(`${base}issues`), stub(`${base}issues`)))
        .toEqual({ ok: false, reason: "resource-transport closed" });
      expect(live.describe()).toContain("live");
    });
  });
  it("refuses to start with broader net permission than the grants", () => {
    expect(
      Deno.permissions.querySync({ name: "net", host: "example.invalid" })
        .state,
    ).not.toEqual("granted");
    expect(() =>
      loadRestConfig(
        configFile([grant({
          base: "https://api.github.com/repos/TheSwanFactory/hclang/",
        })]),
        "/nonexistent-root",
      )
    ).toThrow("net permission is not granted for api.github.com");
  });
});

Deno.test({
  name: "credentialed workers enforce installed children and uncertain effects",
  permissions: {
    env: ["HC_REST_TEST_TOKEN"],
    net: ["127.0.0.1"],
    read: true,
    write: true,
  },
  async fn(): Promise<void> {
    const temp = Deno.makeTempDirSync({ prefix: "hc-rest-auth-" });
    const token = "fake-worker-only-token";
    Deno.env.set("HC_REST_TEST_TOKEN", token);
    const seen: {
      method: string;
      authorization: string;
      body: string;
      path: string;
    }[] = [];
    const code = `
      const server = Deno.serve({hostname:"127.0.0.1",port:0,onListen(){}}, async (request) => {
        self.postMessage({kind:"received",method:request.method,authorization:request.headers.get("authorization"),body:await request.text(),path:new URL(request.url).pathname});
        const path = new URL(request.url).pathname;
        if (path.endsWith("/drop")) return new Response(new ReadableStream({ start(controller) { controller.enqueue(new Uint8Array([1])); setTimeout(()=>controller.error(new Error("dropped")),5); } }));
        if (path.endsWith("/slow")) { await new Promise(resolve=>setTimeout(resolve,200)); return new Response("late"); }
        if (path.endsWith("/large")) return new Response("x".repeat(200));
        if (path.endsWith("/evidence-fail")) {
          const file = ${JSON.stringify(temp + "/effects.jsonl")};
          Deno.renameSync(file, file+".saved"); Deno.mkdirSync(file);
        }
        return new Response("ok", {status:201});
      });
      self.postMessage({kind:"listening",port:server.addr.port});`;
    const server = new Worker(
      URL.createObjectURL(new Blob([code], { type: "application/javascript" })),
      { type: "module" },
    );
    const port = await new Promise<number>((resolve) => {
      server.onmessage = (event) => {
        if (event.data.kind === "listening") resolve(event.data.port);
        else seen.push(event.data);
      };
    });
    const base = `http://127.0.0.1:${port}/api/`;
    const credential = {
      env: "HC_REST_TEST_TOKEN",
      scheme: "bearer",
      create: "https://example.com/token",
      permissions: "test only",
    };
    const root = {
      id: "root",
      base,
      methods: ["GET", "POST"],
      requestBytes: 20,
      requests: 20,
      responseBytes: 1000,
      timeoutMs: 1000,
      lifetimeMs: 60000,
      evidence: "effects.jsonl",
      transport: "live",
      credential,
    };
    const file = `${temp}/grants.json`;
    Deno.writeTextFileSync(
      file,
      JSON.stringify({
        grants: [root, {
          id: "read",
          attenuates: "root",
          path: "issues/",
          methods: ["GET"],
          responseBytes: 10,
          timeoutMs: 40,
        }, {
          ...root,
          id: "other",
          base: `http://127.0.0.1:${port}/other/`,
          evidence: "other.jsonl",
        }],
        install: ["read", "other"],
      }),
    );
    let install: RestInstall | undefined;
    const direct: LiveTransport[] = [];
    try {
      install = loadRestConfig(file, "/nonexistent-root");
      expect(() => Deno.env.get("HC_REST_TEST_TOKEN")).toThrow();
      const read = install.grants[0];
      const send = (path: string, method = "GET", body?: string) =>
        read.exchange({
          ok: true,
          request: { path, method, body, query: [], headers: [] },
        });
      expect(send("1").ok).toBe(true);
      expect(send("1", "POST")).toMatchObject({
        reason: "resource-method-forbidden",
      });
      expect(send("../outside")).toMatchObject({
        reason: "resource-parent-escape",
      });
      expect(send("large")).toMatchObject({
        reason: "resource-budget response-size",
      });
      expect(send("slow")).toMatchObject({
        reason: "resource-transport timeout",
      });
      const other = install.grants[1];
      expect(
        other.exchange({ ok: true, request: { query: [], headers: [] } }).ok,
      ).toBe(true);
      const serialized = JSON.stringify(install.handlers);
      expect(serialized).not.toContain(token);
      expect(read.requestsSent()).toBe(3);
      expect(read.exchange({ ok: false, reason: "resource-request-shape" }))
        .toMatchObject({ reason: "resource-request-shape" });
      read.revoke();
      expect(send("1")).toMatchObject({ reason: "resource-revoked" });
      // Scope a second transport without reading the now-revoked token in the main isolate.
      const parentPolicy = restGrantPolicy(root);
      const childPolicy = attenuateRestPolicy(parentPolicy, {
        path: "issues/",
        methods: ["GET"],
      });
      const worker = new LiveTransport(
        parentPolicy,
        `${temp}/forged.jsonl`,
        undefined,
        {
          definitions: [
            { id: "root", policy: parentPolicy, installed: false },
            {
              id: "read",
              policy: childPolicy,
              parent: "root",
              installed: true,
            },
          ],
        },
      );
      direct.push(worker);
      expect(
        worker.record({
          grant: null,
          at: new Date().toISOString(),
          method: "GET",
          url: null,
          outcome: "refused",
          status: null,
          responseBytes: 0,
          refusal: "resource-unbound",
        }),
      ).toBe(true);
      const legacy = new LiveTransport(parentPolicy, `${temp}/legacy.jsonl`);
      direct.push(legacy);
      expect(
        legacy.authorize(base, {
          ok: true,
          request: { query: [], headers: [] },
        }).ok,
      ).toBe(true);
      worker.revoke("unknown-id");
      expect(worker.requestsSent("unknown-id")).toBe(0);
      expect(
        worker.send({
          url: `${base}outside`,
          method: "POST",
          headers: {},
          timeoutMs: 1000,
          responseBytes: 1000,
        }, {
          grant: base,
          at: new Date().toISOString(),
          method: "POST",
          url: `${base}outside`,
        }),
      ).toMatchObject({ reason: "resource-unbound" });
      const raw = (path: string, method = "GET") => ({
        ok: true as const,
        request: { path, method, query: [], headers: [] },
      });
      expect(worker.authorize("root", raw(""))).toMatchObject({
        reason: "resource-unbound",
      });
      expect(worker.authorize("read", raw("1", "POST"))).toMatchObject({
        reason: "resource-method-forbidden",
      });
      expect(worker.authorize("read", raw("../outside"))).toMatchObject({
        reason: "resource-parent-escape",
      });
      expect(
        worker.authorize(
          "read",
          {
            ok: true,
            request: { ...raw("1").request, responseBytes: 99999 },
          } as never,
        ),
      ).toMatchObject({ reason: "resource-request-shape" });
      const effects = new LiveTransport(
        parentPolicy,
        `${temp}/effects-write.jsonl`,
        undefined,
        {
          definitions: [{ id: "write", policy: parentPolicy, installed: true }],
        },
      );
      direct.push(effects);
      expect(effects.authorize("write", raw("write", "POST")).ok).toBe(true);
      expect(effects.authorize("write", raw("drop", "POST"))).toMatchObject({
        reason: expect.stringMatching(/^resource-effect-uncertain /),
      });
      const records = Deno.readTextFileSync(`${temp}/effects-write.jsonl`)
        .trim().split("\n").map((line) => JSON.parse(line));
      expect(records.map((record) => record.phase)).toEqual([
        "intent",
        "completion",
        "intent",
        "completion",
      ]);
      expect(records[0].requestId).toBe(records[1].requestId);
      // The server makes the evidence target unwritable only after the intent is appended.
      const failing = new LiveTransport(
        parentPolicy,
        `${temp}/effects.jsonl`,
        undefined,
        {
          definitions: [{ id: "write", policy: parentPolicy, installed: true }],
        },
      );
      direct.push(failing);
      expect(failing.authorize("write", raw("evidence-fail", "POST")))
        .toMatchObject({
          reason: expect.stringMatching(/^resource-effect-uncertain /),
        });
      // Intent failure is definite and must not send a second request.
      expect(failing.authorize("write", raw("write", "POST"))).toMatchObject({
        reason: "resource-evidence",
      });
      const stalled = new LiveTransport(
        parentPolicy,
        `${temp}/stalled.jsonl`,
        -995,
        {
          definitions: [{ id: "write", policy: parentPolicy, installed: true }],
        },
      );
      direct.push(stalled);
      expect(stalled.authorize("write", raw("slow", "POST"))).toMatchObject({
        reason: expect.stringMatching(/^resource-effect-uncertain /),
      });
      expect(() => stalled.ready()).toThrow("REST worker startup failed");
      expect(stalled.requestsSent("write")).toBe(0);
      expect(stalled.authorize("write", raw("write", "POST"))).toMatchObject({
        reason: "resource-transport closed",
      });
      await new Promise((resolve) => setTimeout(resolve, 250));
      expect(
        seen.filter((request) => request.authorization === `Bearer ${token}`),
      ).toHaveLength(4);
      expect(Deno.readTextFileSync(`${temp}/other.jsonl`)).not.toContain(token);
      expect(seen.filter((request) => request.path === "/api/write"))
        .toHaveLength(1);
      expect(seen.filter((request) => request.path === "/api/drop"))
        .toHaveLength(1);
      const completions = Deno.readTextFileSync(`${temp}/effects-write.jsonl`);
      expect(completions).not.toContain(token);
    } finally {
      install?.close();
      for (const transport of direct) transport.close();
      server.terminate();
      Deno.removeSync(temp, { recursive: true });
    }
  },
});

Deno.test({
  name: "missing selected credential stops startup before evaluation",
  permissions: {
    env: ["HC_REST_MISSING_TEST"],
    net: ["127.0.0.1"],
    read: true,
    write: true,
  },
  fn(): void {
    const temp = Deno.makeTempDirSync();
    const file = `${temp}/grants.json`;
    Deno.env.delete("HC_REST_MISSING_TEST");
    Deno.writeTextFileSync(
      file,
      JSON.stringify([{
        base: "http://127.0.0.1:1/api/",
        transport: "live",
        requests: 1,
        responseBytes: 10,
        timeoutMs: 50,
        lifetimeMs: 1000,
        evidence: "missing.jsonl",
        credential: {
          env: "HC_REST_MISSING_TEST",
          scheme: "bearer",
          create: "https://example.com/token",
          permissions: "test only",
        },
      }]),
    );
    try {
      expect(() => loadRestConfig(file, "/nonexistent-root")).toThrow(
        "HC_REST_MISSING_TEST is unset or unavailable",
      );
    } finally {
      Deno.removeSync(temp, { recursive: true });
    }
  },
});
Deno.test("bare allow-env cannot start a credentialed evaluator", () => {
  const temp = Deno.makeTempDirSync();
  const file = `${temp}/grants.json`;
  Deno.env.set("HC_REST_BROAD_TEST", "fake");
  Deno.writeTextFileSync(
    file,
    JSON.stringify([{
      base: "http://127.0.0.1:1/api/",
      transport: "live",
      requests: 1,
      responseBytes: 10,
      timeoutMs: 50,
      lifetimeMs: 1000,
      evidence: "broad.jsonl",
      credential: {
        env: "HC_REST_BROAD_TEST",
        scheme: "bearer",
        create: "https://example.com/token",
        permissions: "test only",
      },
    }]),
  );
  try {
    expect(() => loadRestConfig(file, "/nonexistent-root")).toThrow(
      "remains accessible",
    );
  } finally {
    Deno.env.delete("HC_REST_BROAD_TEST");
    Deno.removeSync(temp, { recursive: true });
  }
});

Deno.test({
  name:
    "an unavailable credential cannot be bypassed through the transport API",
  permissions: {
    env: ["HC_REST_UNAVAILABLE"],
    net: ["127.0.0.1"],
    read: true,
    write: true,
  },
  fn(): void {
    Deno.env.delete("HC_REST_UNAVAILABLE");
    const temp = Deno.makeTempDirSync();
    const policy = restGrantPolicy({
      base: "http://127.0.0.1:1/api/",
      requests: 1,
      responseBytes: 10,
      timeoutMs: 50,
      lifetimeMs: 1000,
    });
    const transport = new LiveTransport(
      policy,
      `${temp}/evidence.jsonl`,
      undefined,
      {
        credentialEnv: "HC_REST_UNAVAILABLE",
        definitions: [{ id: "r", policy, installed: true }],
      },
    );
    try {
      expect(transport.ready()).toBe(false);
      expect(
        transport.authorize("r", {
          ok: true,
          request: { query: [], headers: [] },
        }),
      ).toMatchObject({ reason: "resource-unbound" });
      expect(transport.requestsSent("r")).toBe(0);
    } finally {
      transport.close();
      Deno.removeSync(temp, { recursive: true });
    }
  },
});

Deno.test({
  name:
    "API-key credentials stay worker-only and cannot be supplied or replaced by HC",
  permissions: {
    env: ["REST_TEST_API_KEY"],
    net: ["127.0.0.1"],
    read: true,
    write: true,
  },
  async fn(): Promise<void> {
    const temp = Deno.makeTempDirSync({ prefix: "hc-rest-api-key-" });
    Deno.env.set("REST_TEST_API_KEY", "fake-header-key");
    const seen: { key: string | null; authorization: string | null }[] = [];
    const server = new Worker(
      URL.createObjectURL(
        new Blob(
          [`
      const server=Deno.serve({hostname:"127.0.0.1",port:0,onListen(){}},request=>{
        self.postMessage({kind:"received",key:request.headers.get("x-api-key"),authorization:request.headers.get("authorization")});
        return new Response("ok");
      });
      self.postMessage({kind:"listening",port:server.addr.port});
    `],
          { type: "application/javascript" },
        ),
      ),
      { type: "module" },
    );
    const port = await new Promise<number>((resolve) => {
      server.onmessage = (event) => {
        if (event.data.kind === "listening") resolve(event.data.port);
        else seen.push(event.data);
      };
    });
    const base = `http://127.0.0.1:${port}/api/`;
    const file = `${temp}/grants.json`;
    Deno.writeTextFileSync(
      file,
      JSON.stringify({
        grants: [{
          id: "root",
          base,
          methods: ["GET"],
          requests: 3,
          responseBytes: 100,
          timeoutMs: 1000,
          lifetimeMs: 60000,
          transport: "live",
          evidence: "evidence.jsonl",
          credential: {
            env: "REST_TEST_API_KEY",
            scheme: "x-api-key",
            create: "https://example.com/key",
            permissions: "read",
          },
        }, { id: "child", attenuates: "root", path: "recordings/1/" }],
        install: ["child"],
      }),
    );
    let install: RestInstall | undefined;
    try {
      install = loadRestConfig(file, "/nonexistent-root");
      expect(() => Deno.env.get("REST_TEST_API_KEY")).toThrow();
      const child = install.grants[0];
      expect(
        child.exchange({
          ok: true,
          request: { path: "summary", query: [], headers: [] },
        }),
      ).toMatchObject({ ok: true });
      expect(
        child.exchange({
          ok: true,
          request: {
            path: "summary",
            query: [],
            headers: [["X-Api-Key", "replace"]],
          },
        }),
      ).toMatchObject({ reason: "resource-header-forbidden" });
      expect(
        child.exchange({
          ok: true,
          request: {
            path: "summary",
            query: [],
            headers: [["authorization", "replace"]],
          },
        }),
      ).toMatchObject({ reason: "resource-header-forbidden" });
      await new Promise((resolve) => setTimeout(resolve, 50));
      expect(seen).toHaveLength(1);
      expect(seen[0]).toMatchObject({
        key: "fake-header-key",
        authorization: null,
      });
      const evidence = Deno.readTextFileSync(`${temp}/evidence.jsonl`);
      expect(evidence).not.toContain("fake-header-key");
      expect(evidence).not.toContain("replace");
    } finally {
      install?.close();
      server.terminate();
      Deno.removeSync(temp, { recursive: true });
    }
  },
});
Deno.test({
  name:
    "basic, header, query and cookie credentials stay worker-only (19d decision 10)",
  permissions: {
    env: [
      "REST_TEST_BASIC",
      "REST_TEST_HEADER",
      "REST_TEST_QUERY",
      "REST_TEST_COOKIE",
    ],
    net: ["127.0.0.1"],
    read: true,
    write: true,
  },
  async fn(): Promise<void> {
    const temp = Deno.makeTempDirSync({ prefix: "hc-rest-schemes-" });
    const secrets = {
      REST_TEST_BASIC: "user:pässword",
      REST_TEST_HEADER: "fake-header-secret",
      REST_TEST_QUERY: "fake-query-secret",
      REST_TEST_COOKIE: "session=fake-cookie-secret",
    };
    for (const [name, value] of Object.entries(secrets)) {
      Deno.env.set(name, value);
    }
    const seen: Record<string, string | null>[] = [];
    const server = new Worker(
      URL.createObjectURL(
        new Blob(
          [`
      const server=Deno.serve({hostname:"127.0.0.1",port:0,onListen(){}},request=>{
        const url=new URL(request.url);
        self.postMessage({kind:"received",path:url.pathname+url.search,
          authorization:request.headers.get("authorization"),
          token:request.headers.get("x-token"),
          cookie:request.headers.get("cookie")});
        if(url.pathname.endsWith("/login")){
          const headers=new Headers({"content-type":"text/plain"});
          headers.append("set-cookie","fresh=1; Path=/; HttpOnly");
          headers.append("set-cookie","session=gone; Max-Age=0; Path=/");
          return new Response("in",{headers});
        }
        if(url.pathname.endsWith("/loop")){
          return new Response("",{status:302,headers:{location:"/query/loop?"+url.search.slice(1)}});
        }
        if(url.pathname.endsWith("/echo")){
          const key=url.searchParams.get("api_key")??"";
          return new Response("",{status:302,
            headers:{location:url.pathname.replace("echo","plain")+url.search,
              link:"<"+url.pathname+url.search+'>; rel="self"',
              etag:'"'+key+'"'}});
        }
        return new Response("ok",{headers:{"content-type":"text/plain"}});
      });
      self.postMessage({kind:"listening",port:server.addr.port});
    `],
          { type: "application/javascript" },
        ),
      ),
      { type: "module" },
    );
    const port = await new Promise<number>((resolve) => {
      server.onmessage = (event) => {
        if (event.data.kind === "listening") resolve(event.data.port);
        else seen.push(event.data);
      };
    });
    const credential = (
      env: string,
      scheme: string,
      name?: string,
    ) => ({
      env,
      scheme,
      ...(name === undefined ? {} : { name }),
      create: "https://example.com/key",
      permissions: "read",
    });
    const roots = [
      ["basic", credential("REST_TEST_BASIC", "basic")],
      ["header", credential("REST_TEST_HEADER", "header", "X-Token")],
      ["query", credential("REST_TEST_QUERY", "query", "api_key")],
      ["cookie", credential("REST_TEST_COOKIE", "cookie")],
    ] as const;
    const file = `${temp}/grants.json`;
    Deno.writeTextFileSync(
      file,
      JSON.stringify({
        grants: roots.map(([id, value]) => ({
          id,
          base: `http://127.0.0.1:${port}/${id}/`,
          methods: ["GET"],
          requests: 30,
          responseBytes: 100,
          timeoutMs: 1000,
          lifetimeMs: 60000,
          transport: "live",
          evidence: "evidence.jsonl",
          credential: value,
        })),
        install: roots.map(([id]) => id),
      }),
    );
    let install: RestInstall | undefined;
    const settled = () => new Promise((resolve) => setTimeout(resolve, 50));
    try {
      install = loadRestConfig(file, "/nonexistent-root");
      const root = FrameResource.root(
        new MemoryStore(),
        ResourceHandlers.of(install.handlers),
      );
      const run = (source: string): string => {
        const answer = evaluate(source, { [RESOURCE_ROOT_KEY]: root })
          .asArray().at(-1);
        return (answer ?? Frame.nil).toString();
      };
      const at = (id: string, path: string) =>
        `http://127.0.0.1:${port}/${id}/${path}`;
      expect(run(`'${at("basic", "x")}' | “”`)).toEqual("“ok”");
      expect(run(`'${at("header", "x")}' | “”`)).toEqual("“ok”");
      expect(run(`'${at("query", "x?q=1")}' | “”`)).toEqual("“ok”");
      expect(run(`'${at("query", "echo?q=2")}' | “”`)).toEqual("“ok”");
      expect(run(`'${at("query", "x?API_KEY=mine")}' | “”`)).toEqual(
        `$!.resource-query-forbidden '${at("query", "x?API_KEY=mine")}'`,
      );
      expect(run(`'${at("query", "x?api%5Fkey=mine")}' | “”`)).toEqual(
        `$!.resource-query-forbidden '${at("query", "x?api%5Fkey=mine")}'`,
      );
      // An unfollowed exchange releases headers, cleaned of the credential.
      const echoed = (name: string) =>
        run(
          `('${
            at("query", "")
          }' [.path “echo”, .query [.q “2”]]).headers.${name}`,
        );
      expect(echoed("location")).toEqual("“/query/plain?q=2”");
      expect(echoed("link")).toEqual('“</query/echo?q=2>; rel="self"”');
      expect(echoed("etag")).toEqual('“"[redacted]"”');
      // The sixth hop's location echoes the key; the ceiling record omits it.
      expect(run(`'${at("query", "loop")}' | “”`)).toEqual(
        `$!.resource-status 302 '${at("query", "loop")}'`,
      );
      expect(run(`'${at("cookie", "login")}' | “”`)).toEqual("“in”");
      expect(run(`'${at("cookie", "x")}' | “”`)).toEqual("“ok”");
      await settled();
      const basic = `Basic ${
        btoa(String.fromCharCode(
          ...new TextEncoder().encode("user:pässword"),
        ))
      }`;
      expect(seen.map((each) => each.path)).toEqual([
        "/basic/x",
        "/header/x",
        "/query/x?q=1&api_key=fake-query-secret",
        "/query/echo?q=2&api_key=fake-query-secret",
        "/query/plain?q=2&api_key=fake-query-secret",
        ...Array(3).fill("/query/echo?q=2&api_key=fake-query-secret"),
        ...Array(6).fill("/query/loop?api_key=fake-query-secret"),
        "/cookie/login",
        "/cookie/x",
      ]);
      expect(seen[0].authorization).toEqual(basic);
      expect(seen[1]).toMatchObject({
        token: "fake-header-secret",
        authorization: null,
      });
      expect(seen[14].cookie).toEqual("session=fake-cookie-secret");
      expect(seen[15].cookie).toEqual("fresh=1");
      const evidence = Deno.readTextFileSync(`${temp}/evidence.jsonl`);
      for (const value of Object.values(secrets)) {
        expect(evidence).not.toContain(value);
      }
      expect(evidence).not.toContain("fake-");
      expect(evidence).toContain(`${at("query", "plain?q=2")}"`);
    } finally {
      install?.close();
      server.terminate();
      Deno.removeSync(temp, { recursive: true });
    }
  },
});
Deno.test({
  name:
    "oauth credentials refresh in the worker and never reach HC (19d decision 8)",
  permissions: {
    env: ["REST_TEST_OAUTH", "REST_TEST_OAUTH_BAD"],
    net: ["127.0.0.1"],
    read: true,
    write: true,
  },
  async fn(): Promise<void> {
    const temp = Deno.makeTempDirSync({ prefix: "hc-rest-oauth-" });
    Deno.env.set("REST_TEST_OAUTH", "fake-refresh-1");
    Deno.env.set("REST_TEST_OAUTH_BAD", "fake-revoked");
    const seen: Record<string, string | null>[] = [];
    const server = new Worker(
      URL.createObjectURL(
        new Blob(
          [`
      let issued=0;
      const server=Deno.serve({hostname:"127.0.0.1",port:0,onListen(){}},async request=>{
        const url=new URL(request.url);
        if(url.pathname==="/token"){
          const form=new URLSearchParams(await request.text());
          self.postMessage({kind:"received",path:"/token",
            grant:form.get("grant_type"),refresh:form.get("refresh_token"),
            client:form.get("client_id")});
          if(form.get("refresh_token")==="fake-revoked"){
            return Response.json({error:"invalid_grant"},{status:400});
          }
          issued++;
          return Response.json({access_token:"fake-access-"+issued,
            expires_in:31,refresh_token:"fake-refresh-"+(issued+1)});
        }
        self.postMessage({kind:"received",path:url.pathname,
          authorization:request.headers.get("authorization")});
        return new Response("ok",{headers:{"content-type":"text/plain",
          etag:'"'+(request.headers.get("authorization")??"")+'"'}});
      });
      self.postMessage({kind:"listening",port:server.addr.port});
    `],
          { type: "application/javascript" },
        ),
      ),
      { type: "module" },
    );
    const port = await new Promise<number>((resolve) => {
      server.onmessage = (event) => {
        if (event.data.kind === "listening") resolve(event.data.port);
        else {
          const { kind: _kind, ...rest } = event.data;
          seen.push(rest);
        }
      };
    });
    const origin = `http://127.0.0.1:${port}`;
    const root = (id: string, env: string) => ({
      id,
      base: `${origin}/${id}/`,
      methods: ["GET"],
      requests: 10,
      responseBytes: 100,
      timeoutMs: 1000,
      lifetimeMs: 60000,
      transport: "live",
      evidence: "evidence.jsonl",
      credential: {
        env,
        scheme: "oauth",
        tokenUrl: `${origin}/token`,
        clientId: "public-client",
        create: "https://example.com/app",
        permissions: "read",
      },
    });
    const file = `${temp}/grants.json`;
    Deno.writeTextFileSync(
      file,
      JSON.stringify({
        grants: [
          root("good", "REST_TEST_OAUTH"),
          root("bad", "REST_TEST_OAUTH_BAD"),
        ],
        install: ["good", "bad"],
      }),
    );
    let install: RestInstall | undefined;
    try {
      install = loadRestConfig(file, "/nonexistent-root");
      const resources = FrameResource.root(
        new MemoryStore(),
        ResourceHandlers.of(install.handlers),
      );
      const run = (source: string): string => {
        const answer = evaluate(source, { [RESOURCE_ROOT_KEY]: resources })
          .asArray().at(-1);
        return (answer ?? Frame.nil).toString();
      };
      expect(run(`'${origin}/good/a' | “”`)).toEqual("“ok”");
      expect(run(`'${origin}/good/b' | “”`)).toEqual("“ok”");
      // expires_in 31 less the 30 s skew: the token is stale after a second.
      await new Promise((resolve) => setTimeout(resolve, 1100));
      expect(run(`'${origin}/good/c' | “”`)).toEqual("“ok”");
      expect(run(`'${origin}/bad/a' | “”`)).toEqual(
        `$!.resource-credential-refused '${origin}/bad/a'`,
      );
      // A server echoing the access token in a released header gets it
      // redacted before the header leaves the worker.
      expect(run(`('${origin}/good/' [.path “d”]).headers.etag`)).toEqual(
        '“"Bearer [redacted]"”',
      );
      await new Promise((resolve) => setTimeout(resolve, 50));
      expect(seen).toEqual([
        {
          path: "/token",
          grant: "refresh_token",
          refresh: "fake-refresh-1",
          client: "public-client",
        },
        { path: "/good/a", authorization: "Bearer fake-access-1" },
        { path: "/good/b", authorization: "Bearer fake-access-1" },
        {
          path: "/token",
          grant: "refresh_token",
          refresh: "fake-refresh-2",
          client: "public-client",
        },
        { path: "/good/c", authorization: "Bearer fake-access-2" },
        {
          path: "/token",
          grant: "refresh_token",
          refresh: "fake-revoked",
          client: "public-client",
        },
        { path: "/good/d", authorization: "Bearer fake-access-2" },
      ]);
      const evidence = Deno.readTextFileSync(`${temp}/evidence.jsonl`);
      expect(evidence).not.toContain("fake-");
      expect(evidence).toContain('"refusal":"resource-credential-refused"');
    } finally {
      install?.close();
      server.terminate();
      Deno.removeSync(temp, { recursive: true });
    }
  },
});
Deno.test({
  name:
    "an oauth worker refreshes once per send and keeps a rotated token in the keychain",
  permissions: {
    env: ["REST_TEST_KEYCHAIN"],
    net: ["127.0.0.1"],
    read: true,
    write: true,
    run: true,
  },
  async fn(): Promise<void> {
    const temp = Deno.makeTempDirSync({ prefix: "hc-rest-keychain-" });
    // The environment's token is stale; the keychain's is current.
    Deno.env.set("REST_TEST_KEYCHAIN", "fake-env-stale");
    const store = `${temp}/keychain.txt`;
    Deno.writeTextFileSync(store, "fake-chain-1\n");
    // A stand-in for /usr/bin/security that keeps one password in a file.
    const fake = `${temp}/security`;
    Deno.writeTextFileSync(
      fake,
      `#!/bin/sh
if [ "$1" = "find-generic-password" ]; then cat '${store}'; exit 0; fi
if [ "$1" = "-i" ]; then read line
  echo "$line" | sed -E 's/.* -w "(.*)"$/\\1/' > '${store}'; exit 0; fi
exit 1
`,
    );
    Deno.chmodSync(fake, 0o755);
    const seen: Record<string, string | null>[] = [];
    const server = new Worker(
      URL.createObjectURL(
        new Blob(
          [`
      let issued=0;
      const server=Deno.serve({hostname:"127.0.0.1",port:0,onListen(){}},async request=>{
        const url=new URL(request.url);
        if(url.pathname==="/token"){
          const form=new URLSearchParams(await request.text());
          self.postMessage({kind:"received",path:"/token",refresh:form.get("refresh_token")});
          issued++;
          return Response.json({access_token:"fake-access-"+issued,
            expires_in:5,refresh_token:"fake-chain-"+(issued+1)});
        }
        self.postMessage({kind:"received",path:url.pathname,
          authorization:request.headers.get("authorization")});
        return new Response("ok",{headers:{"content-type":"text/plain"}});
      });
      self.postMessage({kind:"listening",port:server.addr.port});
    `],
          { type: "application/javascript" },
        ),
      ),
      { type: "module" },
    );
    const port = await new Promise<number>((resolve) => {
      server.onmessage = (event) => {
        if (event.data.kind === "listening") resolve(event.data.port);
        else {
          const { kind: _kind, ...rest } = event.data;
          seen.push(rest);
        }
      };
    });
    const origin = `http://127.0.0.1:${port}`;
    const policy = restGrantPolicy({
      base: `${origin}/api/`,
      requests: 10,
      responseBytes: 100,
      timeoutMs: 1000,
      lifetimeMs: 60_000,
    });
    const start = () =>
      new LiveTransport(policy, `${temp}/evidence.jsonl`, undefined, {
        definitions: [{ id: "api", policy, installed: true }],
        credentialEnv: "REST_TEST_KEYCHAIN",
        credentialScheme: "oauth",
        oauth: { tokenUrl: `${origin}/token`, clientId: "public" },
        keychain: { account: "REST_TEST_KEYCHAIN", command: fake },
      });
    const read = (live: LiveTransport, path: string) =>
      live.authorize("api", {
        ok: true,
        request: { target: `${origin}/api/${path}`, query: [], headers: [] },
      });
    try {
      const first = start();
      expect(first.ready()).toBe(true);
      // expires_in 5 is inside the 30 s skew, so each send refreshes once.
      expect(read(first, "a")).toMatchObject({ ok: true, status: 200 });
      expect(read(first, "b")).toMatchObject({ ok: true, status: 200 });
      first.close();
      expect(Deno.readTextFileSync(store).trim()).toEqual("fake-chain-3");
      // A restart reads the rotated token from the keychain, not the stale env.
      const second = start();
      expect(read(second, "c")).toMatchObject({ ok: true, status: 200 });
      second.close();
      await new Promise((resolve) => setTimeout(resolve, 50));
      expect(seen).toEqual([
        { path: "/token", refresh: "fake-chain-1" },
        { path: "/api/a", authorization: "Bearer fake-access-1" },
        { path: "/token", refresh: "fake-chain-2" },
        { path: "/api/b", authorization: "Bearer fake-access-2" },
        { path: "/token", refresh: "fake-chain-3" },
        { path: "/api/c", authorization: "Bearer fake-access-3" },
      ]);
      expect(Deno.readTextFileSync(`${temp}/evidence.jsonl`)).not.toContain(
        "fake-",
      );
    } finally {
      server.terminate();
      Deno.removeSync(temp, { recursive: true });
    }
  },
});
Deno.test({
  name: "sigv4 signs each request and hop as sent (19d decision 9)",
  permissions: {
    env: ["REST_TEST_SIGV4"],
    net: ["127.0.0.1"],
    read: true,
    write: true,
  },
  async fn(): Promise<void> {
    const temp = Deno.makeTempDirSync({ prefix: "hc-rest-sigv4-" });
    Deno.env.set("REST_TEST_SIGV4", "AKIDEXAMPLE:fake-sigv4-secret:fake-token");
    const seen: {
      method: string;
      url: string;
      headers: Record<string, string>;
    }[] = [];
    const server = new Worker(
      URL.createObjectURL(
        new Blob(
          [`
      const server=Deno.serve({hostname:"127.0.0.1",port:0,onListen(){}},request=>{
        const url=new URL(request.url);
        self.postMessage({kind:"received",method:request.method,url:request.url,
          headers:Object.fromEntries(request.headers.entries())});
        if(url.pathname.endsWith("/hop")){
          return new Response("",{status:302,headers:{location:"done?b=2&a=1"}});
        }
        return new Response("ok",{headers:{"content-type":"text/plain"}});
      });
      self.postMessage({kind:"listening",port:server.addr.port});
    `],
          { type: "application/javascript" },
        ),
      ),
      { type: "module" },
    );
    const port = await new Promise<number>((resolve) => {
      server.onmessage = (event) => {
        if (event.data.kind === "listening") resolve(event.data.port);
        else seen.push(event.data);
      };
    });
    const base = `http://127.0.0.1:${port}/aws/`;
    const file = `${temp}/grants.json`;
    Deno.writeTextFileSync(
      file,
      JSON.stringify({
        grants: [{
          id: "aws",
          base,
          methods: ["GET"],
          requests: 10,
          responseBytes: 100,
          timeoutMs: 1000,
          lifetimeMs: 60000,
          transport: "live",
          evidence: "evidence.jsonl",
          credential: {
            env: "REST_TEST_SIGV4",
            scheme: "sigv4",
            region: "us-east-1",
            service: "execute-api",
            create: "https://example.com/iam",
            permissions: "read",
          },
        }],
        install: ["aws"],
      }),
    );
    let install: RestInstall | undefined;
    try {
      install = loadRestConfig(file, "/nonexistent-root");
      const root = FrameResource.root(
        new MemoryStore(),
        ResourceHandlers.of(install.handlers),
      );
      const answer = evaluate(`'${base}hop?x=1' | “”`, {
        [RESOURCE_ROOT_KEY]: root,
      }).asArray().at(-1);
      expect(answer?.toString()).toEqual("“ok”");
      await new Promise((resolve) => setTimeout(resolve, 50));
      expect(
        seen.map((each) =>
          new URL(each.url).pathname + new URL(each.url).search
        ),
      )
        .toEqual(["/aws/hop?x=1", "/aws/done?b=2&a=1"]);
      const key = {
        accessKeyId: "AKIDEXAMPLE",
        secretAccessKey: "fake-sigv4-secret",
        sessionToken: "fake-token",
      };
      const signatures = new Set<string>();
      for (const request of seen) {
        const signed = request.headers["authorization"];
        const names = signed.split("SignedHeaders=")[1].split(",")[0]
          .split(";").filter((name) => name !== "host");
        const headers = Object.fromEntries(
          names.map((name) => [name, request.headers[name]]),
        );
        expect(headers["x-amz-security-token"]).toEqual("fake-token");
        expect(headers["x-amz-content-sha256"]).toEqual(
          await sha256Hex(new Uint8Array()),
        );
        expect(
          await signV4(
            {
              method: request.method,
              url: request.url,
              headers,
              body: new Uint8Array(),
            },
            key,
            { region: "us-east-1", service: "execute-api" },
            headers["x-amz-content-sha256"],
          ),
        ).toEqual(signed);
        signatures.add(signed);
      }
      expect(signatures.size).toEqual(2);
      const evidence = Deno.readTextFileSync(`${temp}/evidence.jsonl`);
      expect(evidence).not.toContain("fake-");
      expect(evidence).not.toContain("AKIDEXAMPLE");
    } finally {
      install?.close();
      server.terminate();
      Deno.removeSync(temp, { recursive: true });
    }
  },
});
Deno.test({
  name:
    "a released header redacts each credential as it is sent (spec a32/01, 10.1)",
  permissions: {
    env: ["REST_TEST_SENT_BASIC", "REST_TEST_SENT_COOKIE"],
    net: ["127.0.0.1"],
    read: true,
    write: true,
  },
  async fn(): Promise<void> {
    const temp = Deno.makeTempDirSync({ prefix: "hc-rest-sent-" });
    Deno.env.set("REST_TEST_SENT_BASIC", "user:pässword");
    Deno.env.set("REST_TEST_SENT_COOKIE", "session=fake-seeded-cookie");
    // The server echoes the credential it was sent into `etag`.
    const server = new Worker(
      URL.createObjectURL(
        new Blob(
          [`
      const server=Deno.serve({hostname:"127.0.0.1",port:0,onListen(){}},request=>{
        const url=new URL(request.url);
        const sent=request.headers.get("authorization")??request.headers.get("cookie")??"";
        const headers=new Headers({etag:'"'+sent+'"'});
        if(url.pathname.endsWith("/login")){
          headers.append("set-cookie","fresh=fake-learned-cookie; Path=/");
          headers.append("set-cookie","v=1; Path=/");
        }
        if(url.pathname.endsWith("/latin")){
          headers.set("content-type","text/plain; charset=iso-8859-1");
          return new Response(new Uint8Array([0x68,0xe9]),{headers});
        }
        headers.set("content-type","text/plain");
        return new Response("ok",{headers});
      });
      self.postMessage({kind:"listening",port:server.addr.port});
    `],
          { type: "application/javascript" },
        ),
      ),
      { type: "module" },
    );
    const port = await new Promise<number>((resolve) => {
      server.onmessage = (event) => resolve(event.data.port);
    });
    const root = (id: string, env: string, scheme: string) => ({
      id,
      base: `http://127.0.0.1:${port}/${id}/`,
      methods: ["GET"],
      requests: 10,
      responseBytes: 100,
      timeoutMs: 1000,
      lifetimeMs: 60000,
      transport: "live",
      evidence: "evidence.jsonl",
      credential: {
        env,
        scheme,
        create: "https://example.com/key",
        permissions: "read",
      },
    });
    const file = `${temp}/grants.json`;
    Deno.writeTextFileSync(
      file,
      JSON.stringify({
        grants: [
          root("basic", "REST_TEST_SENT_BASIC", "basic"),
          root("cookie", "REST_TEST_SENT_COOKIE", "cookie"),
        ],
        install: ["basic", "cookie"],
      }),
    );
    let install: RestInstall | undefined;
    try {
      install = loadRestConfig(file, "/nonexistent-root");
      const resources = FrameResource.root(
        new MemoryStore(),
        ResourceHandlers.of(install.handlers),
      );
      const run = (source: string): string => {
        const answer = evaluate(source, { [RESOURCE_ROOT_KEY]: resources })
          .asArray().at(-1);
        return (answer ?? Frame.nil).toString();
      };
      const etag = (id: string, path: string): string =>
        run(
          `('http://127.0.0.1:${port}/${id}/' [.path “${path}”]).headers.etag`,
        );
      // `basic` is sent in base64, which is the form a server echoes.
      expect(etag("basic", "x")).toEqual('“"Basic [redacted]"”');
      // A cookie is sent as `name=value`, the configured one and each one
      // the jar learned from `set-cookie` alike.
      expect(etag("cookie", "x")).toEqual('“"[redacted]"”');
      expect(etag("cookie", "login")).toEqual('“"[redacted]"”');
      expect(etag("cookie", "x")).toEqual(
        '“"[redacted]; [redacted]; [redacted]"”',
      );
      // A cookie's value alone is not a form the worker sends: `v=1` leaves
      // the `1` of a charset as the server wrote it, and the body readable.
      expect(run(`'http://127.0.0.1:${port}/cookie/latin' | “”`))
        .toEqual("“hé”");
    } finally {
      install?.close();
      server.terminate();
      Deno.removeSync(temp, { recursive: true });
    }
  },
});
Deno.test({
  name:
    "a cookie is redacted where it is echoed, and never in an address (spec a32/11)",
  permissions: {
    env: ["REST_TEST_JAR_COOKIE"],
    net: ["127.0.0.1"],
    read: true,
    write: true,
  },
  async fn(): Promise<void> {
    const temp = Deno.makeTempDirSync({ prefix: "hc-rest-jar-" });
    Deno.env.set("REST_TEST_JAR_COOKIE", "session=fake-seeded");
    // The server echoes the `cookie` header it was sent into `etag`, and
    // pages with a `link` whose query reads as two of its cookies do.
    const server = new Worker(
      URL.createObjectURL(
        new Blob(
          [`
      const server=Deno.serve({hostname:"127.0.0.1",port:0,onListen(){}},request=>{
        const url=new URL(request.url);
        const at=name=>url.pathname.endsWith("/"+name);
        const headers=new Headers({"content-type":"text/plain",
          etag:'"'+(request.headers.get("cookie")??"")+'"'});
        const set=cookie=>headers.append("set-cookie",cookie);
        if(at("login")){set("lang=en; Path=/");set("page=; Path=/");set("sid=fake-learned; Path=/");}
        if(at("list")){
          headers.set("link",'<'+url.origin+url.pathname+'?lang=en&page=2>; rel="next"');
          headers.set("content-location",url.pathname+"?lang=en&session=fake-seeded");
        }
        if(at("renew"))set("sid=fake-next; Path=/");
        if(at("clear"))set("sid=gone; Max-Age=0; Path=/");
        if(at("deepen"))set("session=fake-seeded-and-more; Path=/cookie/deep");
        return new Response("ok",{headers});
      });
      self.postMessage({kind:"listening",port:server.addr.port});
    `],
          { type: "application/javascript" },
        ),
      ),
      { type: "module" },
    );
    const port = await new Promise<number>((resolve) => {
      server.onmessage = (event) => resolve(event.data.port);
    });
    const file = `${temp}/grants.json`;
    Deno.writeTextFileSync(
      file,
      JSON.stringify({
        grants: [{
          id: "cookie",
          base: `http://127.0.0.1:${port}/cookie/`,
          methods: ["GET"],
          requests: 20,
          responseHeaders: ["content-location"],
          responseBytes: 100,
          timeoutMs: 1000,
          lifetimeMs: 60000,
          transport: "live",
          evidence: "evidence.jsonl",
          credential: {
            env: "REST_TEST_JAR_COOKIE",
            scheme: "cookie",
            create: "https://example.com/key",
            permissions: "read",
          },
        }],
        install: ["cookie"],
      }),
    );
    let install: RestInstall | undefined;
    try {
      install = loadRestConfig(file, "/nonexistent-root");
      const resources = FrameResource.root(
        new MemoryStore(),
        ResourceHandlers.of(install.handlers),
      );
      const header = (path: string, name: string): string => {
        const answer = evaluate(
          `('http://127.0.0.1:${port}/cookie/' [.path “${path}”]).headers.${name}`,
          { [RESOURCE_ROOT_KEY]: resources },
        ).asArray().at(-1);
        return (answer ?? Frame.nil).toString();
      };
      const list = `http://127.0.0.1:${port}/cookie/list`;
      expect(header("login", "etag")).toEqual('“"[redacted]"”');
      // An address keeps a pair that reads as a learned cookie does, so a
      // program can follow the page it names. The configured credential is
      // still redacted there, as written.
      expect(header("list", "link")).toEqual(
        `“<${list}?lang=en&page=2>; rel="next"”`,
      );
      expect(header("list", "content-location")).toEqual(
        "“/cookie/list?lang=en&[redacted]”",
      );
      // A cookie with no value is no secret, so `page=` is sent and echoed
      // as it is, and the three with one are redacted.
      expect(header("list", "etag")).toEqual(
        '“"[redacted]; [redacted]; page=; [redacted]"”',
      );
      // A cookie the response replaces, or clears, was still sent with the
      // request, so its echo is redacted.
      expect(header("renew", "etag")).toEqual(
        '“"[redacted]; [redacted]; page=; [redacted]"”',
      );
      expect(header("clear", "etag")).toEqual(
        '“"[redacted]; [redacted]; page=; [redacted]"”',
      );
      // A secret that starts with another is redacted whole.
      header("deepen", "etag");
      expect(header("deep/x", "etag")).toEqual(
        '“"[redacted]; [redacted]; [redacted]; page="”',
      );
    } finally {
      install?.close();
      server.terminate();
      Deno.removeSync(temp, { recursive: true });
    }
  },
});
Deno.test({
  name:
    "a request refused before it is sent spends nothing (spec a32/01, 10.2)",
  permissions: {
    env: ["REST_TEST_SPEND"],
    net: ["127.0.0.1"],
    read: true,
    write: true,
  },
  async fn(): Promise<void> {
    const temp = Deno.makeTempDirSync({ prefix: "hc-rest-spend-" });
    Deno.env.set("REST_TEST_SPEND", "fake-refresh");
    const seen: string[] = [];
    // The token endpoint refuses until it is told to issue.
    const server = new Worker(
      URL.createObjectURL(
        new Blob(
          [`
      let issuing=false;
      const server=Deno.serve({hostname:"127.0.0.1",port:0,onListen(){}},request=>{
        const path=new URL(request.url).pathname;
        self.postMessage({kind:"received",path});
        if(path==="/issue"){issuing=true;return new Response("ok");}
        if(path==="/token"){
          return issuing
            ? Response.json({access_token:"fake-access",expires_in:3600})
            : Response.json({error:"invalid_grant"},{status:400});
        }
        return new Response("ok",{headers:{"content-type":"text/plain"}});
      });
      self.postMessage({kind:"listening",port:server.addr.port});
    `],
          { type: "application/javascript" },
        ),
      ),
      { type: "module" },
    );
    const port = await new Promise<number>((resolve) => {
      server.onmessage = (event) => {
        if (event.data.kind === "listening") resolve(event.data.port);
        else seen.push(event.data.path);
      };
    });
    const origin = `http://127.0.0.1:${port}`;
    const policy = restGrantPolicy({
      base: `${origin}/api/`,
      requests: 3,
      responseBytes: 100,
      timeoutMs: 1000,
      lifetimeMs: 60_000,
    });
    const live = new LiveTransport(
      policy,
      `${temp}/evidence.jsonl`,
      undefined,
      {
        definitions: [{ id: "api", policy, installed: true }],
        credentialEnv: "REST_TEST_SPEND",
        credentialScheme: "oauth",
        oauth: { tokenUrl: `${origin}/token`, clientId: "public" },
      },
    );
    const read = (path: string) =>
      live.authorize("api", {
        ok: true,
        request: { path, query: [], headers: [] },
      });
    try {
      // More refusals than the grant has requests: none is spent.
      for (let asked = 0; asked < 5; asked++) {
        expect(read("a")).toEqual({
          ok: false,
          reason: "resource-credential-refused",
        });
      }
      expect(live.requestsSent("api")).toBe(0);
      await fetch(`${origin}/issue`).then((response) => response.text());
      // What is sent is counted, and the budget is the grant's three.
      for (const path of ["a", "b", "c"]) {
        expect(read(path)).toMatchObject({ ok: true, status: 200 });
      }
      expect(live.requestsSent("api")).toBe(3);
      expect(read("d")).toEqual({
        ok: false,
        reason: "resource-budget requests",
      });
      expect(live.requestsSent("api")).toBe(3);
      await new Promise((resolve) => setTimeout(resolve, 50));
      expect(seen.filter((path) => path.startsWith("/api/"))).toEqual([
        "/api/a",
        "/api/b",
        "/api/c",
      ]);
    } finally {
      live.close();
      server.terminate();
      Deno.removeSync(temp, { recursive: true });
    }
  },
});
Deno.test({
  name:
    "a definition whose parent is missing refuses at once (spec a32/01, 10.4)",
  permissions: { net: ["127.0.0.1"], read: true, write: true },
  fn(): void {
    const temp = Deno.makeTempDirSync({ prefix: "hc-rest-parent-" });
    const policy = restGrantPolicy({
      base: "http://127.0.0.1:1/api/",
      requests: 1,
      responseBytes: 10,
      timeoutMs: 50,
      lifetimeMs: 1000,
    });
    const live = new LiveTransport(
      policy,
      `${temp}/evidence.jsonl`,
      undefined,
      {
        definitions: [
          { id: "root", policy, installed: true },
          { id: "child", policy, parent: "absent", installed: true },
        ],
      },
    );
    try {
      const started = performance.now();
      expect(() => live.ready()).toThrow("REST worker startup failed");
      // No grant of a worker that did not start is bound, a sound one included.
      for (const id of ["root", "child"]) {
        expect(
          live.authorize(id, { ok: true, request: { query: [], headers: [] } }),
        ).toEqual({ ok: false, reason: "resource-unbound" });
        expect(live.requestsSent(id)).toBe(0);
      }
      expect(performance.now() - started).toBeLessThan(5_000);
      const records = Deno.readTextFileSync(`${temp}/evidence.jsonl`).trim()
        .split("\n").map((line) => JSON.parse(line));
      expect(records.map((record) => record.refusal)).toEqual([
        "resource-unbound",
        "resource-unbound",
      ]);
    } finally {
      live.close();
      Deno.removeSync(temp, { recursive: true });
    }
  },
});
