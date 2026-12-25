/**
 * REST config validation, diagnostics and installation. Definitions are checked
 * without side effects; only installed grants and their ancestors get transports.
 * Live roots start scoped workers before credential env access is revoked in the
 * evaluator isolate. Policy and mutable state are authoritative in the worker.
 * @module
 */
// One entry point each: the npm build copies in every file an import reaches.
import { SEPARATOR_PATTERN } from "@std/path/constants";
import { dirname } from "@std/path/dirname";
import { isAbsolute } from "@std/path/is-absolute";
import { join } from "@std/path/join";
import { parse } from "@std/path/parse";
import { resolve } from "@std/path/resolve";
import {
  containsResolved,
  type RestEvidence,
  type RestEvidenceSink,
  type RestFixture,
  RestGrant,
  type RestGrantPolicy,
  restGrantPolicy,
  type RestGrantSpec,
  RestHandler,
  RestSimulator,
  type RestTransport,
  type SchemeHandler,
} from "../../lib/frames.ts";
import { CLI_ENVIRONMENT } from "../env-permissions.ts";
import {
  attenuateRestPolicy,
  type RestNarrowing,
} from "../../lib/frames/rest-authority.ts";
import {
  Keychain,
  KEYCHAIN_SERVICE,
  keychainCommand,
} from "./rest-keychain.ts";
import {
  deviceLogin,
  type DeviceLoginIO,
  type Fetch,
  type OAuthClient,
} from "./rest-oauth.ts";
import {
  LiveTransport,
  NAMED_SCHEMES,
  type RestCredentialScheme,
} from "./rest-worker.ts";
/** A host no grant names; net permission for it means the flag is too broad. */
export const SENTINEL_HOST = "example.invalid";
/** How the CLI asks about net permission; a test substitutes its own. */
export type NetPermission = (host: string) => Deno.PermissionState;
/** The real permission query. */
export const queryNet: NetPermission = (
  host: string,
): Deno.PermissionState =>
  Deno.permissions.querySync({ name: "net", host }).state;
/** What `--rest` installs. */
export interface RestInstall {
  /** Handler table entries, by scheme. */
  readonly handlers: Readonly<Record<string, SchemeHandler>>;
  /** Every grant, in file order, for a harness or a test. */
  readonly grants: readonly RestGrant[];
  /** Stops any live transport's worker. */
  close(): void;
}
/** Evidence appended to a file, synchronously. */
export class FileEvidence implements RestEvidenceSink {
  public constructor(private readonly path: string) {}
  public append(record: RestEvidence): boolean {
    try {
      Deno.writeTextFileSync(this.path, `${JSON.stringify(record)}\n`, {
        append: true,
        create: true,
      });
      return true;
    } catch {
      return false;
    }
  }
}
/** How many links one path may lead through, as a host limits them. */
const MAX_LINKS = 40;
/** The steps of a path below its root, in order. */
const stepsOf = (path: string): string[] =>
  path.slice(parse(path).root.length).split(SEPARATOR_PATTERN)
    .filter((step) => step !== "" && step !== ".");
/** Where a link points, as it is written. Undefined for what is no link. */
const linkTarget = (step: string): string | undefined => {
  try {
    return Deno.readLinkSync(step);
  } catch {
    return undefined;
  }
};
/** A step as the host names it. Undefined for a step that is not there. */
const hostName = (step: string): string | undefined => {
  try {
    return Deno.realPathSync(step);
  } catch {
    return undefined;
  }
};
/**
 * The resolved form of a path that may not exist yet, found as a host finds a
 * file: one step at a time, each link followed from where it stands. A link
 * to a place where nothing is yet is followed too, because a write that makes
 * the file follows it. A `..` in a link's target steps up from where the
 * walk has come to, and not from what the target spells. The steps below the
 * first one that is not there are as written: nothing below it is a link.
 */
const resolvedTarget = (path: string): string => {
  const pending = stepsOf(path).reverse();
  let resolved = parse(path).root;
  for (let links = 0; pending.length > 0;) {
    const step = pending.pop() as string;
    if (step === "..") {
      resolved = dirname(resolved);
      continue;
    }
    const next = join(resolved, step);
    const target = links < MAX_LINKS ? linkTarget(next) : undefined;
    if (target !== undefined) {
      links++;
      if (isAbsolute(target)) resolved = parse(target).root;
      pending.push(...stepsOf(target).reverse());
      continue;
    }
    const named = hostName(next);
    if (named === undefined) return join(next, ...pending.reverse());
    resolved = named;
  }
  return resolved;
};
/** The resolved root, or the root as given when it does not exist. */
const resolvedRoot = (root: string): string => {
  try {
    return Deno.realPathSync(root);
  } catch {
    return root;
  }
};
/**
 * Refuses net permission that is missing for a grant host, or broader than
 * the grant hosts.
 *
 * @param hosts The live grants' hosts, with any port.
 * @param query How to ask; the real permission query by default.
 * @returns An error message, or undefined when the permission is exact.
 */
export function netPermissionError(
  hosts: readonly string[],
  query: NetPermission = queryNet,
): string | undefined {
  for (const host of hosts) {
    if (query(host) !== "granted") {
      return `--rest: net permission is not granted for ${host}`;
    }
  }
  if (query(SENTINEL_HOST) === "granted") {
    return `--rest: net permission is broader than the grant hosts ` +
      `(${SENTINEL_HOST} is granted); scope --allow-net to ${hosts.join(",")}`;
  }
  return undefined;
}
/** Reads a JSON file, naming it in the error. */
const readJson = (file: string): unknown => {
  try {
    return JSON.parse(Deno.readTextFileSync(file));
  } catch (error) {
    throw new Error(`--rest: cannot read ${file}: ${error}`);
  }
};
/** The OAuth client an `oauth` credential declares, else undefined. */
export const oauthClient = (
  credential: RestCredential | undefined,
): OAuthClient | undefined =>
  credential?.scheme === "oauth"
    ? {
      tokenUrl: credential.tokenUrl!,
      clientId: credential.clientId!,
      ...(credential.deviceUrl === undefined
        ? {}
        : { deviceUrl: credential.deviceUrl }),
      ...(credential.scope === undefined ? {} : { scope: credential.scope }),
    }
    : undefined;
/** Every credential scheme a root may declare. */
const CREDENTIAL_SCHEMES: readonly RestCredentialScheme[] = [
  "bearer",
  "x-api-key",
  "basic",
  "header",
  "query",
  "cookie",
  "oauth",
  "sigv4",
];
/** The fields only an `oauth` credential declares. */
const OAUTH_KEYS = ["tokenUrl", "deviceUrl", "clientId", "scope", "keychain"];
/** The fields only a `sigv4` credential declares. */
const SIGV4_KEYS = ["region", "service"];
/** A SigV4 region or service name. */
const SIGV4_NAME = /^[a-z0-9-]+$/;
/** A token or device endpoint: https, or http on loopback. */
const oauthEndpoint = (value: unknown): boolean => {
  if (typeof value !== "string") return false;
  try {
    const url = new URL(value);
    return url.protocol === "https:" ||
      (url.protocol === "http:" &&
        ["127.0.0.1", "localhost", "[::1]"].includes(url.hostname));
  } catch {
    return false;
  }
};
/**
 * Whether a `header` credential may use this name: a header token that is not
 * one only the runtime may set (`host`, `cookie`, `proxy-*`).
 */
const credentialHeader = (name: unknown): boolean =>
  typeof name === "string" && /^[!#$%&'*+.^_`|~0-9A-Za-z-]+$/.test(name) &&
  !["host", "cookie"].includes(name.toLowerCase()) &&
  !name.toLowerCase().startsWith("proxy-");
/** A root's human-facing credential declaration; never holds a value. */
export interface RestCredential {
  readonly env: string;
  readonly scheme: RestCredentialScheme;
  /** The header or query name, for the `header` and `query` schemes. */
  readonly name?: string;
  /** The `oauth` scheme's token endpoint. */
  readonly tokenUrl?: string;
  /** The `oauth` scheme's device endpoint, for `--oauth-login`. */
  readonly deviceUrl?: string;
  /** The `oauth` scheme's public client id. */
  readonly clientId?: string;
  /** The `oauth` scheme's login scope. */
  readonly scope?: string;
  /** Whether an `oauth` refresh token lives in the OS keychain. */
  readonly keychain?: boolean;
  /** The `sigv4` scheme's region. */
  readonly region?: string;
  /** The `sigv4` scheme's service. */
  readonly service?: string;
  readonly create: string;
  readonly permissions: string;
}
interface Definition {
  readonly id: string;
  readonly policy: RestGrantPolicy;
  readonly parent?: string;
  readonly root: string;
  readonly transport?: string;
  readonly evidence?: string;
  readonly credential?: RestCredential;
}
/** Validated definitions and selected authority, without starting transports. */
export interface RestConfig {
  readonly definitions: readonly Definition[];
  readonly install: readonly string[];
}
const ROOT_KEYS = new Set([
  "id",
  "base",
  "methods",
  "requestBytes",
  "requests",
  "responseBytes",
  "timeoutMs",
  "lifetimeMs",
  "evidence",
  "transport",
  "requestHeaders",
  "responseHeaders",
  "textType",
  "formType",
  "credential",
]);
const CHILD_KEYS = new Set([
  "id",
  "attenuates",
  "path",
  "methods",
  "requestBytes",
  "requests",
  "responseBytes",
  "timeoutMs",
  "lifetimeMs",
  "requestHeaders",
  "responseHeaders",
  "textType",
  "formType",
]);
const object = (value: unknown): Record<string, unknown> => {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    throw new Error("--rest: each grant must be an object");
  }
  return value as Record<string, unknown>;
};
/**
 * The grant entries and the ids to install, from either form of the config: a
 * legacy JSON list, which installs every entry, or an object naming `grants`
 * and `install`.
 */
function configParts(
  config: unknown,
): { readonly entries: unknown[]; readonly install: string[] } {
  let entries: unknown[];
  let install: unknown;
  if (Array.isArray(config)) {
    entries = config;
    install = entries.map((entry) => object(entry).id ?? object(entry).base);
  } else {
    const record = object(config);
    if (
      Object.keys(record).some((key) => !["grants", "install"].includes(key))
    ) throw new Error("--rest: unknown config key");
    entries = record.grants as unknown[];
    install = record.install;
  }
  if (!Array.isArray(entries) || entries.length === 0) {
    throw new Error("--rest: expected non-empty list of grants");
  }
  if (
    !Array.isArray(install) || install.some((id) => typeof id !== "string") ||
    new Set(install).size !== install.length
  ) throw new Error("--rest: install must contain distinct grant ids");
  return { entries, install: install as string[] };
}
/**
 * Each entry's fields under its id, which is its `id` or else its `base`. An
 * entry that attenuates another may hold only the keys a child narrows by.
 */
function grantFields(
  entries: readonly unknown[],
): Map<string, Record<string, unknown>> {
  const raw = new Map<string, Record<string, unknown>>();
  for (const entry of entries) {
    const fields = object(entry);
    const id = fields.id ?? fields.base;
    if (typeof id !== "string" || !id) {
      throw new Error("--rest: each grant must name an id");
    }
    if (raw.has(id)) {
      throw new Error("--rest: grants must have distinct bases or ids");
    }
    const allowed = fields.attenuates === undefined ? ROOT_KEYS : CHILD_KEYS;
    for (const key of Object.keys(fields)) {
      if (!allowed.has(key)) {
        throw new Error(`--rest: unknown grant key ${key}`);
      }
    }
    raw.set(id, fields);
  }
  return raw;
}
/** The fields a credential of any scheme may declare. */
const CREDENTIAL_KEYS = ["env", "scheme", "name", "create", "permissions"];
/** Whether a credential declares a field its scheme does not have. */
const unknownCredentialKey = (value: Record<string, unknown>): boolean =>
  Object.keys(value).some((key) =>
    ![
      ...CREDENTIAL_KEYS,
      ...(value.scheme === "oauth" ? OAUTH_KEYS : []),
      ...(value.scheme === "sigv4" ? SIGV4_KEYS : []),
    ].includes(key)
  );
/** Whether a `sigv4` credential lacks a well-formed region or service. */
const badSigV4Scope = (value: Record<string, unknown>): boolean =>
  typeof value.region !== "string" ||
  !SIGV4_NAME.test(value.region) ||
  typeof value.service !== "string" ||
  !SIGV4_NAME.test(value.service);
/**
 * Whether an `oauth` credential cannot be used: a token or device endpoint
 * that is not one, no client id, a scope that is not text, or a keychain flag
 * that is not a boolean or asks for a keychain this platform does not have.
 */
const badOAuthClient = (value: Record<string, unknown>): boolean =>
  !oauthEndpoint(value.tokenUrl) ||
  typeof value.clientId !== "string" || value.clientId === "" ||
  (value.deviceUrl !== undefined &&
    !oauthEndpoint(value.deviceUrl)) ||
  (value.scope !== undefined &&
    typeof value.scope !== "string") ||
  (value.keychain !== undefined &&
    (typeof value.keychain !== "boolean" ||
      (value.keychain && keychainCommand() === undefined)));
/**
 * A root's credential declaration, checked. Every fault answers the same
 * message: an unknown field, a `sigv4` or `oauth` field that is missing or
 * malformed, an environment name that is not an identifier or that the CLI
 * reads or HC can see, an unknown scheme, a `name` on a scheme that takes
 * none or none on one that needs it, a header or query name that cannot be
 * used, or instructions that are not text.
 */
function credentialDeclaration(declared: unknown): RestCredential {
  const value = object(declared);
  const named = NAMED_SCHEMES.includes(
    value.scheme as RestCredentialScheme,
  );
  if (
    unknownCredentialKey(value) ||
    (value.scheme === "sigv4" && badSigV4Scope(value)) ||
    (value.scheme === "oauth" && badOAuthClient(value)) ||
    typeof value.env !== "string" ||
    !/^[A-Za-z_][A-Za-z0-9_]*$/.test(value.env) ||
    CLI_ENVIRONMENT.includes(value.env.toUpperCase()) ||
    !CREDENTIAL_SCHEMES.includes(value.scheme as RestCredentialScheme) ||
    (named !== (value.name !== undefined)) ||
    (value.scheme === "header" && !credentialHeader(value.name)) ||
    (value.scheme === "query" &&
      (typeof value.name !== "string" ||
        !/^[^\s&=#?%]+$/.test(value.name))) ||
    typeof value.create !== "string" ||
    typeof value.permissions !== "string"
  ) {
    throw new Error(
      "--rest: invalid or HC-visible credential declaration",
    );
  }
  return value as unknown as RestCredential;
}
/**
 * A root's definition: the transport and evidence it names, its credential,
 * and its policy, with a `query` credential's name reserved.
 */
function rootDefinition(
  id: string,
  fields: Record<string, unknown>,
): Definition {
  if (typeof fields.transport !== "string" || !fields.transport) {
    throw new Error(`--rest: grant ${id} must name a transport`);
  }
  if (typeof fields.evidence !== "string" || !fields.evidence) {
    throw new Error(`--rest: grant ${id} must name evidence`);
  }
  const credential = fields.credential === undefined
    ? undefined
    : credentialDeclaration(fields.credential);
  const policy = restGrantPolicy({
    ...(fields as unknown as RestGrantSpec),
    reservedQuery: credential?.scheme === "query" ? [credential.name!] : [],
  });
  if (
    credential?.scheme === "header" &&
    policy.requestHeaders.includes(credential.name!.toLowerCase())
  ) {
    throw new Error(
      `--rest: grant ${id} lets HC set its credential header`,
    );
  }
  return {
    id,
    root: id,
    policy,
    transport: fields.transport,
    evidence: fields.evidence,
    credential,
  };
}
/**
 * Checks grant entries into definitions, a parent before the children that
 * attenuate it, and refuses an attenuation that leads back to itself.
 */
class DefinitionGraph {
  /** Every definition checked so far, a parent before its children. */
  public readonly checked = new Map<string, Definition>();
  /** The ids being checked now, each waiting on the parent it attenuates. */
  private readonly active = new Set<string>();
  public constructor(
    private readonly raw: ReadonlyMap<string, Record<string, unknown>>,
  ) {}
  /** The definition an id names, checked now unless it already was. */
  public visit(id: string): Definition {
    const existing = this.checked.get(id);
    if (existing) return existing;
    if (this.active.has(id)) {
      throw new Error(`--rest: attenuation cycle at ${id}`);
    }
    const fields = this.raw.get(id);
    if (!fields) throw new Error(`--rest: unknown grant id ${id}`);
    this.active.add(id);
    const definition = fields.attenuates !== undefined
      ? this.child(id, fields)
      : rootDefinition(id, fields);
    this.active.delete(id);
    this.checked.set(id, definition);
    return definition;
  }
  /** A child's definition: its parent's root, and its parent's policy narrowed. */
  private child(id: string, fields: Record<string, unknown>): Definition {
    if (typeof fields.attenuates !== "string") {
      throw new Error("--rest: attenuates must name an id");
    }
    const parent = this.visit(fields.attenuates);
    const { id: _id, attenuates: _parent, ...narrow } = fields;
    return {
      id,
      parent: parent.id,
      root: parent.root,
      policy: attenuateRestPolicy(parent.policy, narrow as RestNarrowing),
    };
  }
}
/** Parses and validates without mkdir, worker startup, network or evidence writes. */
export function readRestConfig(file: string): RestConfig {
  const { entries, install } = configParts(readJson(resolve(file)));
  const raw = grantFields(entries);
  const graph = new DefinitionGraph(raw);
  for (const id of raw.keys()) graph.visit(id);
  const bases = new Set<string>();
  for (const id of install) {
    const definition = graph.visit(id);
    if (bases.has(definition.policy.base)) {
      throw new Error("--rest: installed grants must have distinct bases");
    }
    bases.add(definition.policy.base);
  }
  return { definitions: [...graph.checked.values()], install };
}
/**
 * The `--oauth-login <id>` setup command: acquires a refresh token for an
 * `oauth` root with the device grant and answers the `ENV=token` line to put
 * in a gitignored `.env`. It runs before, never during, an evaluation, and
 * needs net permission for the root's device and token hosts only.
 *
 * @param file The `--rest` config.
 * @param id The root grant whose credential to log in.
 * @param io Where the prompt goes and how polling waits.
 * @param fetcher The `fetch` to use, for a test.
 */
export async function oauthLogin(
  file: string,
  id: string,
  io: DeviceLoginIO,
  fetcher?: Fetch,
  keychain?: Keychain,
): Promise<string> {
  const definition = readRestConfig(file).definitions.find((each) =>
    each.id === id
  );
  const client = oauthClient(definition?.credential);
  if (definition === undefined || client === undefined) {
    throw new Error(
      `--oauth-login: ${id} is not a root with an oauth credential`,
    );
  }
  const refresh = await deviceLogin(client, io, fetcher);
  const env = definition.credential!.env;
  if (definition.credential!.keychain) {
    const store = keychain ?? new Keychain(env, keychainCommand()!);
    if (!(await store.write(refresh))) {
      throw new Error("--oauth-login: the keychain refused the token");
    }
    return `Stored the ${env} refresh token in the keychain (${KEYCHAIN_SERVICE}).`;
  }
  return `${env}=${refresh}`;
}
/** Human-facing diagnostics only. A denied env inspection does not imply absence. */
export function describeRestConfig(
  config: RestConfig,
  availability?: ReadonlyMap<string, boolean>,
): string {
  const byId = new Map(
    config.definitions.map((definition) => [definition.id, definition]),
  );
  return config.install.map((id) => {
    const entry = byId.get(id)!;
    const root = byId.get(entry.root)!;
    const { policy } = entry;
    const lines = [
      `${id}: ${policy.base}`,
      `  methods: ${policy.methods.join(", ") || "none"}`,
      `  requests: ${policy.requests}, requestBytes: ${policy.requestBytes}, responseBytes: ${policy.responseBytes}`,
      `  timeoutMs: ${policy.timeoutMs}, lifetimeMs: ${policy.lifetimeMs}`,
    ];
    const ancestry: string[] = [];
    for (let parent = entry.parent; parent; parent = byId.get(parent)?.parent) {
      ancestry.push(parent);
    }
    lines.push(`  ancestry: ${ancestry.join(" -> ") || "root"}`);
    if (root.credential) {
      const credential = root.credential;
      let status: string;
      if (availability !== undefined) {
        status = availability.get(root.id) ? "set" : "unset or unavailable";
      } else if (
        Deno.permissions.querySync({ name: "env", variable: credential.env })
          .state === "granted"
      ) {
        status = Deno.env.has(credential.env) ? "set" : "unset";
      } else {
        status = "not permitted to inspect";
      }
      lines.push(
        `  ${credential.env}: ${status}`,
        `  scheme: ${credential.scheme}${
          credential.name === undefined ? "" : ` (${credential.name})`
        }`,
        `  create: ${credential.create}`,
        `  permissions: ${credential.permissions}`,
        `  export ${credential.env} with a token or key from the create link, or put it in a gitignored .env.`,
        "  Task syntax: deno task --env-file=.env <task> [args]",
        "  Custom deno run: put --env-file=.env before cli/hc.ts.",
      );
    }
    return lines.join("\n");
  }).join("\n\n");
}
/** The installed grants and every ancestor of one, in definition order. */
function installedClosure(config: RestConfig): Definition[] {
  const byId = new Map(config.definitions.map((entry) => [entry.id, entry]));
  const required = new Set<string>();
  for (const id of config.install) {
    let entry: Definition | undefined = byId.get(id);
    while (entry) {
      required.add(entry.id);
      entry = entry.parent ? byId.get(entry.parent) : undefined;
    }
  }
  return config.definitions.filter((entry) => required.has(entry.id));
}
/**
 * Refuses an evidence file that would lie inside the root binding, and only
 * then makes the directory an accepted one goes in, so a refused path leaves
 * nothing behind.
 */
function prepareEvidence(evidence: string, root: string): void {
  if (containsResolved(resolvedRoot(root), resolvedTarget(evidence))) {
    throw new Error(
      `--rest: evidence ${evidence} lies inside the root binding`,
    );
  }
  Deno.mkdirSync(dirname(evidence), { recursive: true });
}
/**
 * Starts a live root's worker, handing it the root's credential declaration
 * and the selected definitions under that root, each marked installed or not.
 */
function liveTransport(
  entry: Definition,
  evidence: string,
  selected: readonly Definition[],
  install: readonly string[],
): LiveTransport {
  return new LiveTransport(entry.policy, evidence, undefined, {
    credentialEnv: entry.credential?.env,
    credentialScheme: entry.credential?.scheme,
    credentialName: entry.credential?.name,
    oauth: oauthClient(entry.credential),
    ...(entry.credential?.keychain
      ? {
        keychain: {
          account: entry.credential.env,
          command: keychainCommand()!,
        },
      }
      : {}),
    ...(entry.credential?.scheme === "sigv4"
      ? {
        sigv4: {
          region: entry.credential.region!,
          service: entry.credential.service!,
        },
      }
      : {}),
    definitions: selected.filter((node) => node.root === entry.id).map((
      node,
    ) => ({
      id: node.id,
      policy: node.policy,
      parent: node.parent,
      installed: install.includes(node.id),
    })),
  });
}
/**
 * Revokes this isolate's access to each live root's credential variable, and
 * refuses to go on while one can still be read.
 */
function revokeCredentialEnv(liveRoots: readonly Definition[]): void {
  const variables = new Set(
    liveRoots.flatMap((entry) =>
      entry.credential ? [entry.credential.env] : []
    ),
  );
  for (const variable of variables) {
    Deno.permissions.revokeSync({ name: "env", variable });
    if (
      Deno.permissions.querySync({ name: "env", variable }).state ===
        "granted"
    ) {
      throw new Error(
        `--rest: credential ${variable} remains accessible; use a scoped --allow-env list`,
      );
    }
  }
}
/**
 * Asks each live root's worker whether it holds its credential, and refuses
 * to start without one. `live` holds the workers in the order of `liveRoots`.
 */
function requireCredentials(
  config: RestConfig,
  liveRoots: readonly Definition[],
  live: readonly LiveTransport[],
): void {
  const availability = new Map(
    liveRoots.map((entry, i) => [entry.id, live[i].ready()]),
  );
  for (let i = 0; i < live.length; i++) {
    if (!availability.get(liveRoots[i].id)) {
      throw new Error(
        `--rest: required credential ${
          liveRoots[i].credential?.env
        } is unset or unavailable\n${describeRestConfig(config, availability)}`,
      );
    }
  }
}
/**
 * A grant for each selected definition, a parent constructed before its
 * children and every one on its root's transport; answers the installed ones,
 * in install order.
 */
function installedGrants(
  config: RestConfig,
  selected: readonly Definition[],
  transports: ReadonlyMap<string, RestTransport>,
): RestGrant[] {
  const constructed = new Map<string, RestGrant>();
  for (const entry of selected) {
    constructed.set(
      entry.id,
      new RestGrant(
        entry.policy,
        transports.get(entry.root)!,
        Date.now,
        entry.id,
        entry.parent ? constructed.get(entry.parent) : undefined,
      ),
    );
  }
  return config.install.map((id) => constructed.get(id)!);
}
/** One handler per scheme, over the installed grants whose base has it. */
function schemeHandlers(
  grants: readonly RestGrant[],
): Record<string, SchemeHandler> {
  const byScheme = new Map<string, RestGrant[]>();
  for (const grant of grants) {
    const scheme = new URL(grant.base).protocol.slice(0, -1);
    byScheme.set(scheme, [...byScheme.get(scheme) ?? [], grant]);
  }
  const handlers: Record<string, SchemeHandler> = {};
  for (const [scheme, entries] of byScheme) {
    handlers[scheme] = new RestHandler(entries);
  }
  return handlers;
}
/** Loads only the installed ancestor closure; the worker owns live authorization. */
export function loadRestConfig(
  file: string,
  root: string,
  query: NetPermission = queryNet,
): RestInstall {
  const config = readRestConfig(file);
  const directory = dirname(resolve(file));
  const at = (path: string): string =>
    isAbsolute(path) ? path : resolve(directory, path);
  const selected = installedClosure(config);
  const roots = selected.filter((entry) => entry.root === entry.id);
  const liveRoots = roots.filter((entry) => entry.transport === "live");
  if (liveRoots.length) {
    const error = netPermissionError([
      ...new Set(liveRoots.map((entry) => new URL(entry.policy.base).host)),
    ], query);
    if (error) throw new Error(error);
  }
  const transports = new Map<string, RestTransport>();
  const live: LiveTransport[] = [];
  try {
    for (const entry of roots) {
      // Made plain once, so the path that is checked is the path that is
      // written, and no `..` is left for a host to read in its own way.
      const evidence = resolve(at(entry.evidence!));
      prepareEvidence(evidence, root);
      let transport: RestTransport;
      if (entry.transport === "live") {
        const sender = liveTransport(entry, evidence, selected, config.install);
        live.push(sender);
        transport = sender;
      } else {
        transport = new RestSimulator(
          entry.policy.base,
          readJson(at(entry.transport!)) as Record<string, RestFixture>,
          new FileEvidence(evidence),
        );
      }
      transports.set(entry.id, transport);
    }
    revokeCredentialEnv(liveRoots);
    requireCredentials(config, liveRoots, live);
    const grants = installedGrants(config, selected, transports);
    return {
      handlers: schemeHandlers(grants),
      grants,
      close: () => live.forEach((sender) => sender.close()),
    };
  } catch (error) {
    live.forEach((sender) => sender.close());
    throw error;
  }
}
