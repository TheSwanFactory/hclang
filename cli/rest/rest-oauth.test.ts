import { expect } from "@std/expect";
import { describe, it } from "@std/testing/bdd";
import {
  deviceLogin,
  ensureAccess,
  EXPIRY_SKEW_MS,
  type Fetch,
  type OAuthState,
} from "./rest-oauth.ts";

const CLIENT = {
  tokenUrl: "https://auth.example.com/token",
  deviceUrl: "https://auth.example.com/device",
  clientId: "public-client",
  scope: "read",
};
/** A fake token endpoint answering queued JSON bodies, recording each form. */
const issuer = (answers: [number, unknown][]) => {
  const forms: Record<string, string>[] = [];
  const fetcher: Fetch = (url, init) => {
    forms.push({
      url,
      ...Object.fromEntries(new URLSearchParams(String(init.body))),
    });
    const [status, body] = answers.shift() ?? [500, {}];
    return Promise.resolve(
      new Response(typeof body === "string" ? body : JSON.stringify(body), {
        status,
      }),
    );
  };
  return { forms, fetcher };
};
const state = (): OAuthState => ({
  client: CLIENT,
  refresh: "refresh-1",
  expiresAt: 0,
});

describe("ensureAccess", () => {
  it("refreshes once, then reuses the token until it nears expiry", async () => {
    let now = 1_000_000;
    const { forms, fetcher } = issuer([
      [200, { access_token: "a1", expires_in: 60 }],
      [200, { access_token: "a2", expires_in: 60, refresh_token: "refresh-2" }],
    ]);
    const held = state();
    expect(await ensureAccess(held, 100, () => now, fetcher)).toBe(true);
    expect(held.access).toBe("a1");
    expect(held.expiresAt).toBe(now + 60_000 - EXPIRY_SKEW_MS);
    now += 20_000;
    expect(await ensureAccess(held, 100, () => now, fetcher)).toBe(true);
    expect(forms).toHaveLength(1);
    now += 20_000;
    expect(await ensureAccess(held, 100, () => now, fetcher)).toBe(true);
    expect([held.access, held.refresh]).toEqual(["a2", "refresh-2"]);
    expect(forms.map((form) => [form.grant_type, form.refresh_token]))
      .toEqual([["refresh_token", "refresh-1"], [
        "refresh_token",
        "refresh-1",
      ]]);
    expect(forms[0]).toMatchObject({
      url: CLIENT.tokenUrl,
      client_id: "public-client",
    });
  });
  it("keeps a token with no stated expiry", async () => {
    const { forms, fetcher } = issuer([[200, { access_token: "a" }]]);
    const held = state();
    expect(await ensureAccess(held, 100, Date.now, fetcher)).toBe(true);
    expect(await ensureAccess(held, 100, Date.now, fetcher)).toBe(true);
    expect(forms).toHaveLength(1);
  });
  it("answers false for a refusal, a missing token, non-JSON or no network", async () => {
    for (
      const answer of [
        [400, { error: "invalid_grant" }],
        [200, { token_type: "bearer" }],
        [200, { access_token: "" }],
        [200, "not json"],
      ] as [number, unknown][]
    ) {
      const { fetcher } = issuer([answer]);
      expect(await ensureAccess(state(), 100, Date.now, fetcher)).toBe(false);
    }
    const offline: Fetch = () => Promise.reject(new TypeError("offline"));
    expect(await ensureAccess(state(), 100, Date.now, offline)).toBe(false);
  });
});

describe("deviceLogin", () => {
  /** A prompt sink and a clock that sleeping advances. */
  const io = () => {
    const prompts: string[] = [];
    const waits: number[] = [];
    const clock = { at: 0 };
    return {
      prompts,
      waits,
      clock,
      now: () => clock.at,
      prompt: (message: string) => prompts.push(message),
      sleep: (ms: number) => {
        waits.push(ms);
        clock.at += ms;
        return Promise.resolve();
      },
    };
  };
  const device = {
    device_code: "dev",
    user_code: "ABCD-1234",
    verification_uri: "https://auth.example.com/activate",
    interval: 2,
    expires_in: 60,
  };
  it("prompts, polls through pending and slow_down, and answers the refresh token", async () => {
    const { forms, fetcher } = issuer([
      [200, device],
      [400, { error: "authorization_pending" }],
      [400, { error: "slow_down" }],
      [200, { access_token: "a", refresh_token: "r" }],
    ]);
    const shown = io();
    expect(await deviceLogin(CLIENT, shown, fetcher)).toBe("r");
    expect(shown.prompts).toEqual([
      "Open https://auth.example.com/activate and enter the code ABCD-1234.",
    ]);
    expect(shown.waits).toEqual([2000, 2000, 7000]);
    expect(forms[0]).toMatchObject({
      url: CLIENT.deviceUrl,
      client_id: "public-client",
      scope: "read",
    });
    expect(forms[1]).toMatchObject({
      grant_type: "urn:ietf:params:oauth:grant-type:device_code",
      device_code: "dev",
    });
  });
  it("defaults the interval and prefers the complete verification URI", async () => {
    const { fetcher } = issuer([
      [200, {
        device_code: "dev",
        user_code: "X",
        verification_uri: "https://a.example/v",
        verification_uri_complete: "https://a.example/v?code=X",
      }],
      [200, { refresh_token: "r" }],
    ]);
    const shown = io();
    expect(await deviceLogin(CLIENT, shown, fetcher)).toBe("r");
    expect(shown.prompts[0]).toContain("https://a.example/v?code=X");
    expect(shown.waits).toEqual([5000]);
  });
  it("refuses a denial, an expired code, or no refresh token", async () => {
    for (
      const [answers, message] of [
        [[[200, device], [400, { error: "access_denied" }]], "access_denied"],
        [[[200, { ...device, expires_in: 3 }], [
          400,
          { error: "authorization_pending" },
        ], [400, { error: "authorization_pending" }]], "expired"],
        [[[200, device], [200, { access_token: "a" }]], "no refresh token"],
        [[[500, {}]], "device authorization failed"],
      ] as [[number, unknown][], string][]
    ) {
      const { fetcher } = issuer(answers);
      await expect(deviceLogin(CLIENT, io(), fetcher)).rejects.toThrow(message);
    }
    await expect(
      deviceLogin(
        { ...CLIENT, deviceUrl: undefined },
        io(),
        issuer([]).fetcher,
      ),
    ).rejects.toThrow("deviceUrl");
  });
  it("refuses a non-positive timing and a token on a failed response", async () => {
    for (
      const timing of [{ interval: 0 }, { interval: -1 }, { expires_in: 0 }]
    ) {
      const { fetcher } = issuer([[200, { ...device, ...timing }]]);
      await expect(deviceLogin(CLIENT, io(), fetcher)).rejects.toThrow(
        "invalid timing",
      );
    }
    const { fetcher } = issuer([
      [200, device],
      [400, { refresh_token: "r", error: "invalid_grant" }],
    ]);
    await expect(deviceLogin(CLIENT, io(), fetcher)).rejects.toThrow(
      "invalid_grant",
    );
  });
  it("counts slow polls against the code's real lifetime", async () => {
    const shown = io();
    let polls = 0;
    const fetcher: Fetch = (url) => {
      if (url === CLIENT.deviceUrl) {
        return Promise.resolve(Response.json({ ...device, expires_in: 10 }));
      }
      polls++;
      shown.clock.at += 4000;
      return Promise.resolve(
        Response.json({ error: "authorization_pending" }, { status: 400 }),
      );
    };
    await expect(deviceLogin(CLIENT, shown, fetcher)).rejects.toThrow(
      "expired",
    );
    // Two polls of 2 s waits and 4 s requests fill the 10 s, where counting
    // only the waits would have allowed four.
    expect(polls).toBe(2);
  });
});
