/**
 * OAuth 2.0 for REST credentials (a20 record 19d, decision 8).
 *
 * The trusted harness does both halves, and HC sees neither. A separate setup
 * command acquires a refresh token once, with the device authorization grant
 * (RFC 8628), so a login never happens partway through a run. The transport
 * worker then exchanges that refresh token for access tokens (RFC 6749 §6) and
 * renews them before they expire. Tokens stay in the worker's memory; they
 * never reach HC, evidence or the main isolate.
 *
 * @module
 */

/** A root's OAuth endpoints and client, from its credential declaration. */
export interface OAuthClient {
  /** The token endpoint, for refresh and for the device grant's polling. */
  readonly tokenUrl: string;
  /** The device authorization endpoint, needed only by `--oauth-login`. */
  readonly deviceUrl?: string;
  /** The public client id; not a secret. */
  readonly clientId: string;
  /** The scope to request at login, if the provider needs one. */
  readonly scope?: string;
}

/** The worker's live token state for one root. */
export interface OAuthState {
  readonly client: OAuthClient;
  /** The current refresh token; a rotating provider replaces it. */
  refresh: string;
  access?: string;
  /** When `access` stops being used, in epoch milliseconds. */
  expiresAt: number;
}

/** How long before its stated expiry an access token is renewed. */
export const EXPIRY_SKEW_MS = 30_000;

/** The `fetch` this module calls; a test substitutes its own. */
export type Fetch = (url: string, init: RequestInit) => Promise<Response>;

/** Posts a form to a token endpoint and reads its JSON answer. */
async function postForm(
  url: string,
  form: Record<string, string>,
  fetcher: Fetch,
  signal?: AbortSignal,
): Promise<
  { readonly status: number; readonly json: Record<string, unknown> }
> {
  const response = await fetcher(url, {
    method: "POST",
    headers: {
      "content-type": "application/x-www-form-urlencoded",
      accept: "application/json",
    },
    body: new URLSearchParams(form).toString(),
    redirect: "manual",
    signal,
  });
  let json: Record<string, unknown> = {};
  try {
    const parsed: unknown = await response.json();
    if (typeof parsed === "object" && parsed !== null) {
      json = parsed as Record<string, unknown>;
    }
  } catch { /* not JSON: treated as no token below */ }
  return { status: response.status, json };
}

/**
 * Makes sure `state` holds an access token that is not about to expire,
 * refreshing it when needed. Answers false when the token endpoint refuses or
 * cannot be reached, so the caller refuses the request without sending it.
 *
 * @param state The worker's token state for the root.
 * @param timeoutMs How long the refresh may take.
 * @param now The clock, for a test.
 * @param fetcher The `fetch` to use, for a test.
 */
export async function ensureAccess(
  state: OAuthState,
  timeoutMs: number,
  now: () => number = Date.now,
  fetcher: Fetch = fetch,
): Promise<boolean> {
  if (state.access !== undefined && now() < state.expiresAt) return true;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const { status, json } = await postForm(
      state.client.tokenUrl,
      {
        grant_type: "refresh_token",
        refresh_token: state.refresh,
        client_id: state.client.clientId,
      },
      fetcher,
      controller.signal,
    );
    if (status < 200 || status > 299) return false;
    if (typeof json.access_token !== "string" || json.access_token === "") {
      return false;
    }
    state.access = json.access_token;
    const seconds = typeof json.expires_in === "number" ? json.expires_in : 0;
    state.expiresAt = seconds > 0
      ? now() + seconds * 1000 - EXPIRY_SKEW_MS
      : Number.POSITIVE_INFINITY;
    if (typeof json.refresh_token === "string" && json.refresh_token !== "") {
      state.refresh = json.refresh_token;
    }
    return true;
  } catch {
    return false;
  } finally {
    clearTimeout(timer);
  }
}

/** What the device login reports to the person running it. */
export interface DeviceLoginIO {
  /** Shows the verification URL and user code. */
  prompt(message: string): void;
  /** Waits between polls. */
  sleep(ms: number): Promise<void>;
  /** The clock the login's deadline is measured on; `Date.now` by default. */
  now?(): number;
}
/** How long one request to a device or token endpoint may take. */
export const ENDPOINT_TIMEOUT_MS = 30_000;

/**
 * Acquires a refresh token with the device authorization grant (RFC 8628):
 * asks the device endpoint for a code, shows the person where to enter it,
 * and polls the token endpoint until they approve, deny or the code expires.
 *
 * @param client The root's OAuth client; `deviceUrl` is required.
 * @param io Where the prompt goes and how polling waits.
 * @param fetcher The `fetch` to use, for a test.
 * @returns The refresh token.
 */
export async function deviceLogin(
  client: OAuthClient,
  io: DeviceLoginIO,
  fetcher: Fetch = fetch,
): Promise<string> {
  if (client.deviceUrl === undefined) {
    throw new Error("--oauth-login: the credential names no deviceUrl");
  }
  const now = io.now ?? Date.now;
  const bounded = (ms: number) =>
    AbortSignal.timeout(Math.max(1, Math.min(ms, ENDPOINT_TIMEOUT_MS)));
  const device = await postForm(
    client.deviceUrl,
    {
      client_id: client.clientId,
      ...(client.scope === undefined ? {} : { scope: client.scope }),
    },
    fetcher,
    bounded(ENDPOINT_TIMEOUT_MS),
  );
  const code = device.json.device_code;
  const user = device.json.user_code;
  const uri = device.json.verification_uri_complete ??
    device.json.verification_uri;
  const interval = device.json.interval ?? 5;
  const expiresIn = device.json.expires_in ?? 900;
  if (
    device.status !== 200 || typeof code !== "string" ||
    typeof user !== "string" || typeof uri !== "string"
  ) {
    throw new Error(
      `--oauth-login: device authorization failed (${device.status})`,
    );
  }
  if (
    typeof interval !== "number" || !(interval > 0) ||
    typeof expiresIn !== "number" || !(expiresIn > 0)
  ) {
    throw new Error("--oauth-login: the device answer has an invalid timing");
  }
  io.prompt(`Open ${uri} and enter the code ${user}.`);
  // The deadline is real elapsed time, so slow polls count against it too.
  const deadline = now() + expiresIn * 1000;
  let wait = interval * 1000;
  while (now() + wait < deadline) {
    await io.sleep(wait);
    const polled = await postForm(
      client.tokenUrl,
      {
        grant_type: "urn:ietf:params:oauth:grant-type:device_code",
        device_code: code,
        client_id: client.clientId,
      },
      fetcher,
      bounded(deadline - now()),
    );
    const ok = polled.status >= 200 && polled.status <= 299;
    if (ok && typeof polled.json.refresh_token === "string") {
      return polled.json.refresh_token;
    }
    if (ok && typeof polled.json.access_token === "string") {
      throw new Error("--oauth-login: the provider issued no refresh token");
    }
    const error = polled.json.error;
    if (error === "slow_down") wait += 5000;
    else if (error !== "authorization_pending") {
      throw new Error(`--oauth-login: login failed (${String(error)})`);
    }
  }
  throw new Error("--oauth-login: the device code expired");
}
