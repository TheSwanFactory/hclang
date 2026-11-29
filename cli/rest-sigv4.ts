/**
 * AWS Signature Version 4 for REST credentials (a20 record 19d, decision 9).
 *
 * The transport worker signs each request it actually sends, every redirect
 * hop included, over its final method, path, query, headers and body hash.
 * Keys stay in the worker; HC and evidence never see them. The algorithm is
 * AWS's "Create a signed AWS API request" (SigV4, `AWS4-HMAC-SHA256`).
 *
 * @module
 */

/** A SigV4 key pair, and a session token for temporary credentials. */
export interface SigV4Key {
  readonly accessKeyId: string;
  readonly secretAccessKey: string;
  readonly sessionToken?: string;
}

/** Where a signature is scoped. */
export interface SigV4Scope {
  readonly region: string;
  readonly service: string;
}

/** One request to sign, as it will be sent. */
export interface SigV4Request {
  readonly method: string;
  readonly url: string;
  /** The headers to sign and send, other than `host`. */
  readonly headers: Readonly<Record<string, string>>;
  readonly body: Uint8Array;
}

/**
 * Parses `ACCESS_KEY_ID:SECRET_ACCESS_KEY[:SESSION_TOKEN]`, the form a SigV4
 * credential's environment value takes.
 */
export function parseSigV4Key(value: string): SigV4Key | undefined {
  const [accessKeyId, secretAccessKey, sessionToken, ...rest] = value.split(
    ":",
  );
  if (!accessKeyId || !secretAccessKey || rest.length > 0) return undefined;
  if (sessionToken === "") return undefined;
  return {
    accessKeyId,
    secretAccessKey,
    ...(sessionToken === undefined ? {} : { sessionToken }),
  };
}

const encoder = new TextEncoder();

/** Lowercase hex of bytes. */
const hex = (bytes: ArrayBuffer): string =>
  [...new Uint8Array(bytes)].map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");

/** SHA-256 of bytes, as lowercase hex. */
export async function sha256Hex(bytes: Uint8Array): Promise<string> {
  return hex(await crypto.subtle.digest("SHA-256", new Uint8Array(bytes)));
}

async function hmac(key: Uint8Array, data: string): Promise<Uint8Array> {
  const imported = await crypto.subtle.importKey(
    "raw",
    new Uint8Array(key),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  return new Uint8Array(
    await crypto.subtle.sign("HMAC", imported, encoder.encode(data)),
  );
}

/** RFC 3986 encoding of every byte but the unreserved `A-Za-z0-9-_.~`. */
const uriEncode = (value: string): string =>
  encodeURIComponent(value).replace(
    /[!'()*]/g,
    (char) => `%${char.charCodeAt(0).toString(16).toUpperCase()}`,
  );

/**
 * The canonical URI: S3 signs the path as sent, and every other service signs
 * each segment of it encoded once more.
 */
const canonicalUri = (pathname: string, service: string): string =>
  service === "s3"
    ? pathname
    : pathname.split("/").map((segment) => uriEncode(segment)).join("/");

/**
 * The canonical query, from the raw query string as sent: each name and value
 * is decoded to octets escape by escape (a literal `+` stays a plus, signed as
 * `%2B`, since SigV4 query encoding is not form decoding), encoded again
 * strictly, and sorted by name then value. A name without `=` has an empty
 * value.
 */
const canonicalQuery = (raw: string): string =>
  (raw === "" ? [] : raw.split("&")).map((pair) => {
    const equals = pair.indexOf("=");
    const name = equals < 0 ? pair : pair.slice(0, equals);
    const value = equals < 0 ? "" : pair.slice(equals + 1);
    return [canonicalComponent(name), canonicalComponent(value)];
  }).sort(([a, x], [b, y]) =>
    a < b ? -1 : a > b ? 1 : x < y ? -1 : x > y ? 1 : 0
  ).map(([name, value]) => `${name}=${value}`).join("&");

/**
 * One query component as SigV4 encodes it. Each `%XX` escape is the octet it
 * names, even one that is not UTF-8 (`%FF`), and any other character is its
 * UTF-8 octets; every octet but the unreserved `A-Za-z0-9-_.~` is then
 * written `%XX`, upper case. A `%` that starts no escape is a literal `%`.
 */
const canonicalComponent = (raw: string): string => {
  let out = "";
  const octet = (byte: number) => {
    const char = String.fromCharCode(byte);
    out += /[A-Za-z0-9\-_.~]/.test(char)
      ? char
      : `%${byte.toString(16).toUpperCase().padStart(2, "0")}`;
  };
  for (let at = 0; at < raw.length;) {
    if (raw[at] === "%" && /^[0-9A-Fa-f]{2}$/.test(raw.slice(at + 1, at + 3))) {
      octet(Number.parseInt(raw.slice(at + 1, at + 3), 16));
      at += 3;
      continue;
    }
    const point = raw.codePointAt(at)!;
    const char = String.fromCodePoint(point);
    for (const byte of encoder.encode(char)) octet(byte);
    at += char.length;
  }
  return out;
};

/** `YYYYMMDDTHHMMSSZ`, the form `x-amz-date` takes. */
export const amzDate = (at: Date): string =>
  at.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");

/**
 * Signs a request and answers the `authorization` header value. The request's
 * headers are all signed, with `host` taken from its URL; the caller sends
 * those same headers. An `x-amz-date` header is required.
 *
 * @param request The request as it will be sent.
 * @param key The key pair.
 * @param scope The region and service.
 * @param payloadHash The hex SHA-256 of the body.
 */
export async function signV4(
  request: SigV4Request,
  key: SigV4Key,
  scope: SigV4Scope,
  payloadHash: string,
): Promise<string> {
  const url = new URL(request.url);
  const stamp = request.headers["x-amz-date"];
  if (stamp === undefined) throw new TypeError("SigV4 needs x-amz-date");
  const headers = new Map<string, string>([["host", url.host]]);
  for (const [name, value] of Object.entries(request.headers)) {
    headers.set(name.toLowerCase(), value.trim().replace(/\s+/g, " "));
  }
  const names = [...headers.keys()].sort();
  const signedHeaders = names.join(";");
  const canonicalRequest = [
    request.method,
    canonicalUri(url.pathname, scope.service),
    canonicalQuery(url.search.slice(1)),
    names.map((name) => `${name}:${headers.get(name)}\n`).join(""),
    signedHeaders,
    payloadHash,
  ].join("\n");
  const date = stamp.slice(0, 8);
  const credentialScope =
    `${date}/${scope.region}/${scope.service}/aws4_request`;
  const stringToSign = [
    "AWS4-HMAC-SHA256",
    stamp,
    credentialScope,
    await sha256Hex(encoder.encode(canonicalRequest)),
  ].join("\n");
  let signing = await hmac(
    encoder.encode(`AWS4${key.secretAccessKey}`),
    date,
  );
  for (const part of [scope.region, scope.service, "aws4_request"]) {
    signing = await hmac(signing, part);
  }
  const signature = hex(
    (await hmac(signing, stringToSign)).buffer as ArrayBuffer,
  );
  return `AWS4-HMAC-SHA256 Credential=${key.accessKeyId}/${credentialScope}, ` +
    `SignedHeaders=${signedHeaders}, Signature=${signature}`;
}

/**
 * The headers a SigV4 request is sent with: the caller's, plus `x-amz-date`,
 * `x-amz-content-sha256`, a session token when there is one, and the
 * `authorization` that signs them all.
 */
export async function sigV4Headers(
  request: Omit<SigV4Request, "headers"> & {
    readonly headers: Readonly<Record<string, string>>;
  },
  key: SigV4Key,
  scope: SigV4Scope,
  at: Date = new Date(),
): Promise<Record<string, string>> {
  const payloadHash = await sha256Hex(request.body);
  const headers: Record<string, string> = {
    ...request.headers,
    "x-amz-date": amzDate(at),
    "x-amz-content-sha256": payloadHash,
    ...(key.sessionToken === undefined
      ? {}
      : { "x-amz-security-token": key.sessionToken }),
  };
  return {
    ...headers,
    authorization: await signV4(
      { ...request, headers },
      key,
      scope,
      payloadHash,
    ),
  };
}
