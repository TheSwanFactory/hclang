import { expect } from "@std/expect";
import { describe, it } from "@std/testing/bdd";
import {
  amzDate,
  parseSigV4Key,
  sha256Hex,
  signV4,
  sigV4Headers,
} from "./rest-sigv4.ts";

/** AWS's documented example key. */
const KEY = {
  accessKeyId: "AKIDEXAMPLE",
  secretAccessKey: "wJalrXUtnFEMI/K7MDENG+bPxRfiCYEXAMPLEKEY",
};
const EMPTY = new Uint8Array();
const EMPTY_HASH =
  "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855";
const signature = (authorization: string) =>
  authorization.split("Signature=")[1];

describe("signV4", () => {
  it("matches AWS's published examples", async () => {
    const empty = await sha256Hex(EMPTY);
    expect(empty).toBe(
      "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855",
    );
    const iam = await signV4(
      {
        method: "GET",
        url: "https://iam.amazonaws.com/?Action=ListUsers&Version=2010-05-08",
        headers: {
          "content-type": "application/x-www-form-urlencoded; charset=utf-8",
          "x-amz-date": "20150830T123600Z",
        },
        body: EMPTY,
      },
      KEY,
      { region: "us-east-1", service: "iam" },
      empty,
    );
    expect(iam).toBe(
      "AWS4-HMAC-SHA256 Credential=AKIDEXAMPLE/20150830/us-east-1/iam/aws4_request, " +
        "SignedHeaders=content-type;host;x-amz-date, " +
        "Signature=5d672d79c15b13162d9279b0855cfba6789a8edb4c82c400e06b5924a6f2b5d7",
    );
    const scope = { region: "us-east-1", service: "service" };
    const vanilla = (url: string) =>
      signV4(
        {
          method: "GET",
          url,
          headers: { "x-amz-date": "20150830T123600Z" },
          body: EMPTY,
        },
        KEY,
        scope,
        empty,
      ).then(signature);
    expect(await vanilla("https://example.amazonaws.com/")).toBe(
      "5fa00fa31553b73ebf1942676e86291e8372ff2a2260956d9b8aae1d763fbf31",
    );
    expect(
      await vanilla(
        "https://example.amazonaws.com/?Param2=value2&Param1=value1",
      ),
    ).toBe("b97d918cfa904a5beff61c982a1b6f458b799221646efd99d3219ec94cdf2500");
  });
  it("matches AWS's own signer (Smithy) on queries and paths", async () => {
    // Expected values from @smithy/signature-v4 5 with the same key and date.
    const sign = (service: string, url: string) =>
      signV4(
        {
          method: "GET",
          url,
          headers: { "x-amz-date": "20150830T123600Z" },
          body: EMPTY,
        },
        KEY,
        { region: "us-east-1", service },
        EMPTY_HASH,
      ).then(signature);
    const host = "https://example.amazonaws.com";
    const plus =
      "e6944a72739df54de065943a2df52b1b1fa41d9c64bfe314bdc6d9730bbcfb13";
    expect(await sign("service", `${host}/?q=a+b`)).toBe(plus);
    expect(await sign("service", `${host}/?q=a%2Bb`)).toBe(plus);
    expect(await sign("service", `${host}/?q=a%20b`)).toBe(
      "87ff43fc767921116dce7f8d6f2b33a53470d1f0784a931ee9319fdc2d81e9e2",
    );
    expect(await sign("service", `${host}/?a=2&a=1&b=`)).toBe(
      "f383c4671be74a01fb11ec1826e111c4906c4582552077e9d509b83b1131e459",
    );
    const empty =
      "d8ed1d72bf01ac6d90c79a82e5606421fb1c625c28f61ad451fbe8ddb8a8ce7f";
    expect(await sign("service", `${host}/?e=`)).toBe(empty);
    expect(await sign("service", `${host}/?e`)).toBe(empty);
    // Non-UTF-8 octets sign as the octets, not as an escaped "%".
    expect(await sign("service", `${host}/?a=%FF`)).toBe(
      await sign("service", `${host}/?a=%ff`),
    );
    expect(await sign("service", `${host}/?a=%FF`)).not.toBe(
      await sign("service", `${host}/?a=%25FF`),
    );
    // A literal with a space, a plus and non-ASCII, as the URL sends it.
    const key = `${host}/my key+plus/été`;
    expect(await sign("s3", key)).toBe(
      "56342c83573897775a7274ec7350e064b2eecedbe98edb1cee20fb14dad268e4",
    );
    expect(await sign("execute-api", key)).toBe(
      "b5eb107ea989326bf131ef259e48f56766b867fc8f10f1206bb985d5307e83a5",
    );
  });
  it("needs x-amz-date", async () => {
    await expect(
      signV4(
        { method: "GET", url: "https://a.example/", headers: {}, body: EMPTY },
        KEY,
        { region: "r", service: "s" },
        "",
      ),
    ).rejects.toThrow("x-amz-date");
  });
  it("encodes the path once more except for S3, and sorts the query", async () => {
    const sign = (service: string, url: string) =>
      signV4(
        {
          method: "GET",
          url,
          headers: { "x-amz-date": "20150830T123600Z" },
          body: EMPTY,
        },
        KEY,
        { region: "us-east-1", service },
        "x",
      ).then(signature);
    const spaced = "https://a.example/a%20b/c";
    expect(await sign("s3", spaced)).not.toBe(
      await sign("execute-api", spaced),
    );
    expect(await sign("s3", "https://a.example/x?b=2&a=1&a=0"))
      .toBe(await sign("s3", "https://a.example/x?a=0&a=1&b=2"));
    expect(await sign("s3", "https://a.example/x?q=(*)")).toBe(
      await sign("s3", "https://a.example/x?q=%28%2A%29"),
    );
  });
});

describe("sigV4Headers", () => {
  it("adds the date, payload hash, session token and a signature over them", async () => {
    const at = new Date(Date.UTC(2015, 7, 30, 12, 36, 0));
    expect(amzDate(at)).toBe("20150830T123600Z");
    const body = new TextEncoder().encode("{}");
    const headers = await sigV4Headers(
      {
        method: "POST",
        url: "https://a.example/x",
        headers: { "content-type": "application/json" },
        body,
      },
      { ...KEY, sessionToken: "session" },
      { region: "us-east-1", service: "execute-api" },
      at,
    );
    expect(headers).toMatchObject({
      "content-type": "application/json",
      "x-amz-date": "20150830T123600Z",
      "x-amz-content-sha256": await sha256Hex(body),
      "x-amz-security-token": "session",
    });
    expect(headers.authorization).toContain(
      "SignedHeaders=content-type;host;x-amz-content-sha256;x-amz-date;x-amz-security-token,",
    );
  });
});

describe("parseSigV4Key", () => {
  it("reads a key pair and an optional session token", () => {
    expect(parseSigV4Key("AKID:secret")).toEqual({
      accessKeyId: "AKID",
      secretAccessKey: "secret",
    });
    expect(parseSigV4Key("AKID:secret:token")).toEqual({
      accessKeyId: "AKID",
      secretAccessKey: "secret",
      sessionToken: "token",
    });
    for (const value of ["", "AKID", "AKID:", ":secret", "a:b:", "a:b:c:d"]) {
      expect(parseSigV4Key(value), value).toBeUndefined();
    }
  });
});
