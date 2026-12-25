import { CLI_ENVIRONMENT } from "../env-permissions.ts";
import { expect } from "@std/expect";
import { dirname } from "@std/path";
import { describe, it } from "@std/testing/bdd";
import {
  describeRestConfig,
  loadRestConfig,
  type NetPermission,
  netPermissionError,
  oauthLogin,
  readRestConfig,
  SENTINEL_HOST,
} from "./rest-config.ts";
import { getEval, getOptions, main } from "../hc.ts";
import { FrameArray } from "../../lib/frames.ts";
import type { Keychain } from "./rest-keychain.ts";
const BASE = "https://api.github.com/repos/TheSwanFactory/hclang/";
const exact: NetPermission = (host) =>
  host === "api.github.com" ? "granted" : "prompt";
const everything: NetPermission = () => "granted";
const nothing: NetPermission = () => "prompt";
/** Writes a grants file and its fixtures into a fresh directory. */
const setup = (grants: unknown[]) => {
  const directory = Deno.makeTempDirSync({ prefix: "hc-rest-config-" });
  Deno.writeTextFileSync(
    `${directory}/fixtures.json`,
    JSON.stringify({ "": { status: 200, body: "{}" } }),
  );
  const file = `${directory}/grants.json`;
  Deno.writeTextFileSync(file, JSON.stringify(grants));
  return { directory, file };
};
const grant = (overrides: Record<string, unknown> = {}) => ({
  base: BASE,
  transport: "fixtures.json",
  requests: 2,
  responseBytes: 100,
  timeoutMs: 100,
  lifetimeMs: 1_000,
  evidence: "evidence.jsonl",
  ...overrides,
});
describe("--rest startup", () => {
  it("accepts net permission exactly for the grant hosts", () => {
    expect(netPermissionError(["api.github.com"], exact)).toEqual(undefined);
  });
  it("refuses missing or broader net permission", () => {
    expect(netPermissionError(["api.github.com"], nothing)).toContain(
      "not granted for api.github.com",
    );
    expect(netPermissionError(["api.github.com"], everything)).toContain(
      `${SENTINEL_HOST} is granted`,
    );
  });
  it("checks net permission only for live grants", () => {
    const { file } = setup([grant()]);
    expect(loadRestConfig(file, "/nonexistent-root", everything).grants)
      .toHaveLength(1);
    const live = setup([grant({ transport: "live" })]);
    expect(() => loadRestConfig(live.file, "/nonexistent-root", everything))
      .toThrow("broader than the grant hosts");
    expect(() => loadRestConfig(live.file, "/nonexistent-root", nothing))
      .toThrow("not granted");
  });
  it("refuses evidence inside the root binding", () => {
    const { directory, file } = setup([grant()]);
    expect(() => loadRestConfig(file, directory, exact)).toThrow(
      "inside the root binding",
    );
  });
  it("creates nothing for evidence it refuses (spec a32/01, 10.5)", () => {
    const names = (directory: string): string[] =>
      [...Deno.readDirSync(directory)].map((entry) => entry.name).sort();
    const { directory, file } = setup([
      grant({ evidence: "made/deeper/evidence.jsonl" }),
    ]);
    expect(() => loadRestConfig(file, directory, exact)).toThrow(
      "inside the root binding",
    );
    expect(names(directory)).toEqual(["fixtures.json", "grants.json"]);
    // A link on the way is followed from the nearest directory that exists.
    const outside = Deno.makeTempDirSync({ prefix: "hc-rest-outside-" });
    Deno.symlinkSync(directory, `${outside}/link`);
    const linked = setup([
      grant({ evidence: `${outside}/link/made/evidence.jsonl` }),
    ]);
    expect(() => loadRestConfig(linked.file, directory, exact)).toThrow(
      "inside the root binding",
    );
    expect(names(directory)).toEqual(["fixtures.json", "grants.json"]);
    // So is the file itself, when it is a link to one the root holds.
    Deno.writeTextFileSync(`${directory}/held.jsonl`, "");
    Deno.symlinkSync(`${directory}/held.jsonl`, `${outside}/evidence.jsonl`);
    const aliased = setup([grant({ evidence: `${outside}/evidence.jsonl` })]);
    expect(() => loadRestConfig(aliased.file, directory, exact)).toThrow(
      "inside the root binding",
    );
    Deno.removeSync(`${directory}/held.jsonl`);
    // Evidence the root does not hold still gets its directory.
    const accepted = setup([grant({ evidence: "made/deeper/evidence.jsonl" })]);
    loadRestConfig(accepted.file, directory, exact);
    expect(Deno.statSync(`${accepted.directory}/made/deeper`).isDirectory)
      .toBe(true);
  });
  it("refuses evidence that is a link to a file the root does not hold yet", () => {
    const names = (directory: string): string[] =>
      [...Deno.readDirSync(directory)].map((entry) => entry.name).sort();
    // Each case links from outside the root to a place inside it where
    // nothing is yet, so an append that follows the link would make the file.
    const cases: Record<string, (root: string, outside: string) => string> = {
      "a link to a file": (root, outside) => {
        Deno.symlinkSync(`${root}/later.jsonl`, `${outside}/evidence.jsonl`);
        return `${outside}/evidence.jsonl`;
      },
      "a relative link": (root, outside) => {
        const up = `../${root.split("/").at(-1)}/later.jsonl`;
        Deno.symlinkSync(up, `${outside}/evidence.jsonl`);
        return `${outside}/evidence.jsonl`;
      },
      "a link to a link": (root, outside) => {
        Deno.symlinkSync(`${root}/later.jsonl`, `${outside}/hop.jsonl`);
        Deno.symlinkSync("hop.jsonl", `${outside}/evidence.jsonl`);
        return `${outside}/evidence.jsonl`;
      },
      "a link to a file in a directory that is missing too": (
        root,
        outside,
      ) => {
        Deno.symlinkSync(
          `${root}/made/later.jsonl`,
          `${outside}/evidence.jsonl`,
        );
        return `${outside}/evidence.jsonl`;
      },
      "a link whose target steps back through another link": (
        root,
        outside,
      ) => {
        Deno.mkdirSync(`${root}/held`);
        Deno.symlinkSync(`${root}/held`, `${outside}/held`);
        Deno.symlinkSync("held/../later.jsonl", `${outside}/evidence.jsonl`);
        return `${outside}/evidence.jsonl`;
      },
      "a link on the way to a directory": (root, outside) => {
        Deno.symlinkSync(`${root}/made`, `${outside}/link`);
        return `${outside}/link/evidence.jsonl`;
      },
      // Once `later` is made, as another grant's evidence directory may be,
      // the host follows `held` from it into the root.
      "a link whose target steps back out of a directory that is missing": (
        root,
        outside,
      ) => {
        Deno.symlinkSync(root, `${outside}/held`);
        Deno.symlinkSync(
          "later/../held/later.jsonl",
          `${outside}/evidence.jsonl`,
        );
        return `${outside}/evidence.jsonl`;
      },
    };
    for (const [label, link] of Object.entries(cases)) {
      const root = Deno.realPathSync(
        Deno.makeTempDirSync({ prefix: "hc-rest-root-" }),
      );
      const outside = Deno.realPathSync(
        Deno.makeTempDirSync({ prefix: "hc-rest-outside-" }),
      );
      const { file } = setup([grant({ evidence: link(root, outside) })]);
      expect(() => loadRestConfig(file, root, exact), label).toThrow(
        "inside the root binding",
      );
      expect(names(root).filter((name) => name !== "held"), label).toEqual([]);
    }
  });
  it("accepts evidence that is a link to nothing outside the root", () => {
    const root = Deno.makeTempDirSync({ prefix: "hc-rest-root-" });
    const outside = Deno.makeTempDirSync({ prefix: "hc-rest-outside-" });
    Deno.symlinkSync(`${outside}/later.jsonl`, `${outside}/evidence.jsonl`);
    const elsewhere = setup([grant({ evidence: `${outside}/evidence.jsonl` })]);
    expect(loadRestConfig(elsewhere.file, root, exact).grants).toHaveLength(1);
    // A link that leads back to itself resolves to nothing, and ends.
    Deno.symlinkSync(`${outside}/loop.jsonl`, `${outside}/loop.jsonl`);
    const looped = setup([grant({ evidence: `${outside}/loop.jsonl` })]);
    expect(loadRestConfig(looped.file, root, exact).grants).toHaveLength(1);
  });
  it("refuses a bad grant, an unknown key, or a repeated base", () => {
    const refused = (grants: unknown[]) => () =>
      loadRestConfig(setup(grants).file, "/nonexistent-root", exact);
    expect(refused([])).toThrow("non-empty list");
    expect(refused([grant({ base: "https://api.github.com/x" })])).toThrow(
      "end with a slash",
    );
    expect(refused([grant({ method: "POST" })])).toThrow("unknown grant key");
    expect(refused([grant({ requestHeaders: ["authorization"] })])).toThrow(
      "may not allow",
    );
    expect(refused([grant({ evidence: "" })])).toThrow("must name evidence");
    expect(refused([grant(), grant()])).toThrow("distinct grant");
    expect(refused(["not an object"])).toThrow("must be an object");
    expect(refused([grant({ transport: "" })])).toThrow(
      "must name a transport",
    );
  });
  it("accepts an absolute evidence path, and fails closed when it cannot append", async () => {
    const { directory } = setup([]);
    Deno.mkdirSync(`${directory}/blocked.jsonl`);
    const file = setup([grant({ evidence: `${directory}/blocked.jsonl` })])
      .file;
    const out = new FrameArray([]);
    await main(
      getEval({}, out, file),
      getOptions(["-e", `'${BASE}' []`]),
    );
    expect(out.at(-1).toString()).toContain("$!.resource-evidence");
  });
  it("installs simulated grants for the CLI, and reports refusals", async () => {
    const { file, directory } = setup([grant()]);
    const out = new FrameArray([]);
    await main(
      getEval({}, out, file),
      getOptions(["-e", `['${BASE}' [], '${BASE}' [.path “..”]]`]),
    );
    expect(out.at(-1).toString()).toContain(".status 200");
    expect(out.at(-1).toString()).toContain("$!.resource-parent-escape");
    const records = Deno.readTextFileSync(`${directory}/evidence.jsonl`)
      .trim().split("\n");
    expect(records).toHaveLength(2);
    expect(() => getEval({}, undefined, `${directory}/absent.json`)).toThrow(
      "cannot read",
    );
  });
});

/** Writes a new-format config next to the fixture. */
const graph = (value: unknown) => {
  const result = setup([]);
  Deno.writeTextFileSync(result.file, JSON.stringify(value));
  return result;
};
describe("REST grant definitions and installation", () => {
  it("installs only a selected child, including same-base narrowing", () => {
    const { file } = graph({
      grants: [
        grant({ id: "root", methods: ["GET", "POST"], requestBytes: 10 }),
        { id: "child", attenuates: "root", methods: ["GET"] },
      ],
      install: ["child"],
    });
    const installed = loadRestConfig(file, "/nonexistent-root");
    expect(installed.grants).toHaveLength(1);
    expect(installed.grants[0].base).toBe(BASE);
    expect(installed.grants[0].policy.methods).toEqual(["GET"]);
  });
  it("does not demand permissions or evidence for unused live roots", () => {
    const { file } = graph({
      grants: [
        grant({ id: "public" }),
        grant({
          id: "private",
          base: "https://private.example.com/",
          transport: "live",
          evidence: "/forbidden/unused.jsonl",
          credential: {
            env: "HC_UNUSED_TOKEN",
            scheme: "bearer",
            create: "https://example.com/token",
            permissions: "read",
          },
        }),
      ],
      install: ["public"],
    });
    expect(loadRestConfig(file, "/nonexistent-root", nothing).grants)
      .toHaveLength(1);
  });
  it("preflight has no evidence side effects and reports selected credentials", () => {
    const { file, directory } = graph({
      grants: [
        grant({
          id: "root",
          transport: "live",
          evidence: "not-created/evidence.jsonl",
          credential: {
            env: "HC_UNSET_PREFLIGHT",
            scheme: "bearer",
            create: "https://example.com/token",
            permissions: "read",
          },
        }),
        { id: "child", attenuates: "root", path: "issues/" },
      ],
      install: ["child"],
    });
    const text = describeRestConfig(readRestConfig(file));
    expect(text).toContain("child:");
    expect(text).toContain("HC_UNSET_PREFLIGHT: unset");
    expect(text).toContain("ancestry: root");
    expect(() => Deno.statSync(`${directory}/not-created`)).toThrow();
  });
  it("refuses a child's path that is not text (spec a32/01, 10.5)", () => {
    for (const path of [5, null, ["issues/"]]) {
      const { file } = graph({
        grants: [grant({ id: "root" }), {
          id: "child",
          attenuates: "root",
          path,
        }],
        install: ["child"],
      });
      expect(() => readRestConfig(file)).toThrow(
        `REST attenuation path is invalid: ${BASE}`,
      );
    }
  });
  it("rejects cycles, unknown ids, duplicate exports and child credentials", () => {
    for (
      const config of [
        { grants: [grant({ id: "root" })], install: ["absent"] },
        {
          grants: [{ id: "a", attenuates: "b" }, { id: "b", attenuates: "a" }],
          install: ["a"],
        },
        {
          grants: [grant({ id: "root" }), {
            id: "child",
            attenuates: "root",
            credential: {},
          }],
          install: ["child"],
        },
        {
          grants: [grant({ id: "root" }), { id: "child", attenuates: "root" }],
          install: ["root", "child"],
        },
      ]
    ) expect(() => readRestConfig(graph(config).file)).toThrow();
  });
});

Deno.test("hc:rest-auth scopes env to CLI dependencies and selected credentials", () => {
  const project = JSON.parse(
    Deno.readTextFileSync(new URL("../../deno.json", import.meta.url)),
  );
  const task: string = project.tasks["hc:rest-auth"];
  const configured = task.match(/--allow-env=([^ ]+)/)![1].split(",").sort();
  expect(configured).toEqual(
    [...CLI_ENVIRONMENT, "HC_GITHUB_TOKEN"].sort(),
  );
  expect(task).toContain("--unstable-worker-options");
  expect(task).toContain("--no-prompt");
  expect(task).toContain("--rest cli/rest/github-auth.json");
});

describe("REST config validation boundaries", () => {
  it("reports the first fault of several, in a fixed order", () => {
    // Everything is wrong; each repair uncovers the check behind it.
    const root: Record<string, unknown> = {
      id: "root",
      base: BASE,
      requests: -1,
      responseBytes: 100,
      timeoutMs: 100,
      lifetimeMs: 1_000,
      requestHeaders: ["X-Key"],
      credential: {
        env: "HC_REST_ORDER",
        scheme: "header",
        name: "X-Key",
        create: "https://example.com/key",
        permissions: 5,
      },
    };
    const child: Record<string, unknown> = {
      id: "root",
      attenuates: 5,
      surprise: 1,
    };
    const config: Record<string, unknown> = {
      grants: [],
      install: ["child", "child"],
      extra: 1,
    };
    const credential = root.credential as Record<string, unknown>;
    const repairs: [fault: string, repair: () => void][] = [
      ["unknown config key", () => delete config.extra],
      ["non-empty list of grants", () => config.grants = ["text", root, child]],
      ["distinct grant ids", () => config.install = ["child", "same"]],
      ["must be an object", () => config.grants = [{}, root, child]],
      ["must name an id", () => config.grants = [root, child]],
      // Each entry is checked whole before the next: the id, then the keys.
      ["distinct bases or ids", () => child.id = "child"],
      ["unknown grant key surprise", () => delete child.surprise],
      // Then each definition in turn: the root's own fields come first.
      [
        "grant root must name a transport",
        () => root.transport = "fixtures.json",
      ],
      ["grant root must name evidence", () => root.evidence = "evidence.jsonl"],
      ["HC-visible credential declaration", () => credential.permissions = "p"],
      ["requests must be a whole count", () => root.requests = 2],
      ["lets HC set its credential header", () => delete root.requestHeaders],
      ["attenuates must name an id", () => child.attenuates = "ghost"],
      ["unknown grant id ghost", () => child.attenuates = "child"],
      ["attenuation cycle at child", () => child.attenuates = "root"],
      // The install list is resolved last.
      ["unknown grant id same", () => {
        config.grants = [root, child, { id: "same", attenuates: "root" }];
      }],
      ["installed grants must have distinct bases", () => {
        config.install = ["child"];
      }],
    ];
    for (const [fault, repair] of repairs) {
      expect(() => readRestConfig(graph(config).file)).toThrow(fault);
      repair();
    }
    const read = readRestConfig(graph(config).file);
    expect(read.definitions.map((each) => each.id)).toEqual([
      "root",
      "child",
      "same",
    ]);
    expect(read.install).toEqual(["child"]);
  });
  it("rejects malformed graph structure and credential declarations", () => {
    const credential = {
      env: "HC_TEST_VALID",
      scheme: "bearer",
      create: "https://example.com/token",
      permissions: "read",
    };
    const invalid: unknown[] = [
      { unexpected: true },
      { grants: "bad", install: [] },
      { grants: [grant({ id: "r" })], install: null },
      { grants: [grant({ id: "r" })], install: ["r", "r"] },
      { grants: [grant({ id: 1 })], install: [] },
      {
        grants: [
          grant({ id: "r" }),
          grant({ id: "r", base: "https://other.example.com/" }),
        ],
        install: [],
      },
      {
        grants: [grant({ id: "r" }), { id: "c", attenuates: 1 }],
        install: ["c"],
      },
      {
        grants: [grant({ id: "r" }), { id: "c", attenuates: "missing" }],
        install: ["c"],
      },
      ...[
        { extra: "bad" },
        { env: "PATH" },
        { env: "TF_BUILD" },
        { env: "tf_build" },
        { env: "invalid-name" },
        { env: 1 },
        { scheme: "digest" },
        { scheme: "header" },
        { scheme: "query" },
        { scheme: "bearer", name: "x" },
        { scheme: "header", name: "host" },
        { scheme: "header", name: "Cookie" },
        { scheme: "header", name: "proxy-x" },
        { scheme: "header", name: "bad name" },
        { scheme: "query", name: "a&b" },
        { scheme: "query", name: 1 },
        { scheme: "header", name: "accept" },
        { scheme: "bearer", tokenUrl: "https://a.example/t" },
        { scheme: "oauth", clientId: "c" },
        { scheme: "oauth", tokenUrl: "http://a.example/t", clientId: "c" },
        { scheme: "oauth", tokenUrl: "not a url", clientId: "c" },
        { scheme: "oauth", tokenUrl: "https://a.example/t" },
        { scheme: "oauth", tokenUrl: "https://a.example/t", clientId: "" },
        {
          scheme: "oauth",
          tokenUrl: "https://a.example/t",
          clientId: "c",
          deviceUrl: "ftp://a.example/d",
        },
        {
          scheme: "oauth",
          tokenUrl: "https://a.example/t",
          clientId: "c",
          scope: 1,
        },
        {
          scheme: "oauth",
          tokenUrl: "https://a.example/t",
          clientId: "c",
          keychain: "yes",
        },
        { scheme: "bearer", keychain: true },
        { scheme: "sigv4" },
        { scheme: "sigv4", region: "us-east-1" },
        { scheme: "sigv4", region: "US East", service: "s3" },
        { scheme: "sigv4", region: "us-east-1", service: 3 },
        { scheme: "bearer", region: "us-east-1" },
        { create: 1 },
        { permissions: 1 },
      ].map((change) => ({
        grants: [grant({ id: "r", credential: { ...credential, ...change } })],
        install: ["r"],
      })),
      { grants: [grant({ id: "r", methods: ["TRACE"] })], install: [] },
      { grants: [grant({ id: "r", requestBytes: -1 })], install: [] },
    ];
    for (const config of invalid) {
      const { file, directory } = graph(config);
      try {
        expect(() => readRestConfig(file), JSON.stringify(config)).toThrow();
      } finally {
        Deno.removeSync(directory, { recursive: true });
      }
    }
  });
  it("accepts every 19d credential scheme and reserves a query credential", () => {
    for (
      const credential of [
        { scheme: "basic" },
        { scheme: "cookie" },
        { scheme: "header", name: "X-Token" },
        { scheme: "query", name: "api_key" },
        {
          scheme: "oauth",
          tokenUrl: "http://127.0.0.1:9/token",
          deviceUrl: "https://auth.example.com/device",
          clientId: "public",
          scope: "read",
        },
        { scheme: "sigv4", region: "us-east-1", service: "execute-api" },
      ]
    ) {
      const { file, directory } = graph({
        grants: [
          grant({
            id: "r",
            credential: {
              env: "HC_TEST_VALID",
              create: "https://example.com/token",
              permissions: "read",
              ...credential,
            },
          }),
          { id: "c", attenuates: "r", path: "x/" },
        ],
        install: ["c"],
      });
      try {
        const config = readRestConfig(file);
        const reserved = credential.scheme === "query" ? ["api_key"] : [];
        expect(
          config.definitions.map((each) => each.policy.reservedQuery),
          credential.scheme,
        ).toEqual([reserved, reserved]);
        expect(describeRestConfig(config, new Map([["r", false]])))
          .toContain(
            `scheme: ${credential.scheme}${
              "name" in credential ? ` (${credential.name})` : ""
            }`,
          );
      } finally {
        Deno.removeSync(directory, { recursive: true });
      }
    }
  });
  it("logs an oauth root in with the device grant, and only an oauth root", async () => {
    const credential = {
      env: "HC_TEST_OAUTH",
      scheme: "oauth",
      tokenUrl: "https://auth.example.com/token",
      deviceUrl: "https://auth.example.com/device",
      clientId: "public",
      create: "https://example.com/app",
      permissions: "read",
    };
    const { file, directory } = graph({
      grants: [
        grant({ id: "r", credential }),
        grant({
          id: "plain",
          base: "https://other.example.com/",
        }),
        { id: "c", attenuates: "r", path: "x/" },
      ],
      install: ["c"],
    });
    const answers = [
      { device_code: "d", user_code: "U", verification_uri: "https://v" },
      { refresh_token: "fake-refresh" },
    ];
    const fetcher = () =>
      Promise.resolve(new Response(JSON.stringify(answers.shift())));
    const io = { prompt: () => {}, sleep: () => Promise.resolve() };
    try {
      expect(await oauthLogin(file, "r", io, fetcher)).toEqual(
        "HC_TEST_OAUTH=fake-refresh",
      );
      const stored: string[] = [];
      const keychain = {
        write: (token: string) => Promise.resolve(stored.push(token) > 0),
      } as unknown as Keychain;
      const { file: keyed, directory: keyedDirectory } = graph({
        grants: [
          grant({ id: "k", credential: { ...credential, keychain: true } }),
        ],
        install: ["k"],
      });
      answers.push(
        { device_code: "d", user_code: "U", verification_uri: "https://v" },
        { refresh_token: "fake-keyed" },
      );
      try {
        expect(await oauthLogin(keyed, "k", io, fetcher, keychain)).toContain(
          "Stored the HC_TEST_OAUTH refresh token in the keychain",
        );
        expect(stored).toEqual(["fake-keyed"]);
      } finally {
        Deno.removeSync(keyedDirectory, { recursive: true });
      }
      for (const id of ["plain", "c", "missing"]) {
        await expect(oauthLogin(file, id, io, fetcher)).rejects.toThrow(
          "not a root with an oauth credential",
        );
      }
    } finally {
      Deno.removeSync(directory, { recursive: true });
    }
  });
  it("refuses a login whose token the keychain refuses", async () => {
    const { file, directory } = graph({
      grants: [
        grant({
          id: "k",
          credential: {
            env: "HC_TEST_OAUTH",
            scheme: "oauth",
            tokenUrl: "https://auth.example.com/token",
            deviceUrl: "https://auth.example.com/device",
            clientId: "public",
            keychain: true,
            create: "https://example.com/app",
            permissions: "read",
          },
        }),
      ],
      install: ["k"],
    });
    const answers = [
      { device_code: "d", user_code: "U", verification_uri: "https://v" },
      { refresh_token: "fake-refused" },
    ];
    const fetcher = () =>
      Promise.resolve(new Response(JSON.stringify(answers.shift())));
    const io = { prompt: () => {}, sleep: () => Promise.resolve() };
    const refusing = {
      write: () => Promise.resolve(false),
    } as unknown as Keychain;
    try {
      // The whole message: the refused token is not printed in its place.
      const message = await oauthLogin(file, "k", io, fetcher, refusing).then(
        () => undefined,
        (error: Error) => error.message,
      );
      expect(message).toBe("--oauth-login: the keychain refused the token");
    } finally {
      Deno.removeSync(directory, { recursive: true });
    }
  });
  it("can install an empty selection without initializing any root", () => {
    const { file } = graph({
      grants: [grant({ id: "r", transport: "live" })],
      install: [],
    });
    const install = loadRestConfig(file, "/nonexistent-root", nothing);
    expect(install.grants).toEqual([]);
    expect(install.handlers).toEqual({});
    install.close();
  });
  it("reports credential availability without printing its value", () => {
    Deno.env.set("HC_REST_PREFLIGHT_SET", "fake-sensitive-value");
    const { file, directory } = graph({
      grants: [
        grant({
          id: "r",
          credential: {
            env: "HC_REST_PREFLIGHT_SET",
            scheme: "bearer",
            create: "https://example.com/token",
            permissions: "read",
          },
        }),
      ],
      install: ["r"],
    });
    try {
      const result = describeRestConfig(readRestConfig(file));
      expect(result).toContain("HC_REST_PREFLIGHT_SET: set");
      expect(result).not.toContain("fake-sensitive-value");
    } finally {
      Deno.env.delete("HC_REST_PREFLIGHT_SET");
      Deno.removeSync(directory, { recursive: true });
    }
  });
  it("runs preflight before evaluation and without write or network permission", async () => {
    const { file, directory } = graph({
      grants: [grant({
        id: "r",
        transport: "live",
        evidence: "untouched/evidence.jsonl",
        credential: {
          env: "HC_REST_NO_INSPECTION",
          scheme: "bearer",
          create: "https://example.com/token",
          permissions: "read",
        },
      })],
      install: ["r"],
    });
    try {
      const cli = new URL("../hc.ts", import.meta.url).pathname;
      const command = async (
        args: string[],
        allowWrite = false,
      ): Promise<{ code: number; output: string }> => {
        const result = await new Deno.Command(Deno.execPath(), {
          args: [
            "run",
            "--allow-read",
            ...(allowWrite ? [`--allow-write=${dirname(directory)}`] : []),
            `--allow-env=${CLI_ENVIRONMENT.join(",")}`,
            "--no-prompt",
            cli,
            ...args,
          ],
          stdout: "piped",
          stderr: "piped",
        }).output();
        return {
          code: result.code,
          output: new TextDecoder().decode(result.stdout) +
            new TextDecoder().decode(result.stderr),
        };
      };
      const success = await command([
        "--rest",
        file,
        "--grants",
        "--evaluate",
        "a-name-that-must-not-run",
      ]);
      expect(success.code, success.output).toBe(0);
      expect(success.output).toContain("not permitted to inspect");
      expect(success.output).not.toContain("name-missing");
      expect(() => Deno.statSync(`${directory}/untouched`)).toThrow();
      expect((await command(["--grants"])).code).toBe(1);
      // Normal startup must fail before evaluation when its grants cannot load.
      // Give this launch temp-root write access so it reaches the REST failure.
      const missing = await command([
        "--rest",
        `${directory}/missing.json`,
        "--evaluate",
        "1",
      ], true);
      expect(missing.code, missing.output).toBe(1);
      expect(missing.output).toContain("--rest: cannot read");
      expect(missing.output).toContain("missing.json");
      expect(missing.output).not.toContain("Requires write access");
    } finally {
      Deno.removeSync(directory, { recursive: true });
    }
  });
});

Deno.test("preflight explains an installed grant with no allowed methods", () => {
  const { file, directory } = graph({
    grants: [grant({ id: "empty", methods: [] })],
    install: ["empty"],
  });
  try {
    expect(describeRestConfig(readRestConfig(file))).toContain("methods: none");
  } finally {
    Deno.removeSync(directory, { recursive: true });
  }
});

Deno.test("post-revocation diagnostics use worker reports without probing env", () => {
  const { file, directory } = graph({
    grants: [
      grant({
        id: "r",
        credential: {
          env: "HC_REST_STATUS",
          scheme: "bearer",
          create: "https://example.com/token",
          permissions: "read",
        },
      }),
    ],
    install: ["r"],
  });
  const has = Deno.env.has;
  Deno.env.has = (): boolean => {
    throw new Error("must not re-read credential status");
  };
  try {
    const config = readRestConfig(file);
    expect(describeRestConfig(config, new Map([["r", false]]))).toContain(
      "HC_REST_STATUS: unset or unavailable",
    );
    expect(describeRestConfig(config, new Map([["r", true]]))).toContain(
      "HC_REST_STATUS: set",
    );
  } finally {
    Deno.env.has = has;
    Deno.removeSync(directory, { recursive: true });
  }
});

Deno.test("an existing non-visible API-key variable can supply a fixed header scheme", () => {
  const { file, directory } = graph({
    grants: [
      grant({
        id: "api",
        credential: {
          env: "FATHOM_API_KEY",
          scheme: "x-api-key",
          create: "https://developers.fathom.ai/quickstart",
          permissions: "read",
        },
      }),
    ],
    install: ["api"],
  });
  try {
    expect(readRestConfig(file).definitions[0].credential).toMatchObject({
      env: "FATHOM_API_KEY",
      scheme: "x-api-key",
    });
    Deno.writeTextFileSync(
      file,
      JSON.stringify({
        grants: [grant({ id: "api", requestHeaders: ["x-api-key"] })],
        install: ["api"],
      }),
    );
    expect(() => readRestConfig(file)).toThrow("may not allow");
  } finally {
    Deno.removeSync(directory, { recursive: true });
  }
});
