/**
 * The OS keychain an `oauth` credential can keep its refresh token in, so a
 * token the provider rotates survives restarts (a20 record 19d, decision 8,
 * as amended on #595).
 *
 * macOS uses `/usr/bin/security` and Linux `/usr/bin/secret-tool`
 * (libsecret), by absolute path so nothing earlier on PATH receives a token. A secret is
 * always passed on standard input, never as an argument a process listing
 * could show. Items are a generic password with service `hclang-rest` and the
 * credential's environment name as the account. Only the transport worker and
 * the `--oauth-login` setup command call this; HC never can.
 *
 * @module
 */

/** The keychain service every hclang REST refresh token is filed under. */
export const KEYCHAIN_SERVICE = "hclang-rest";

/** Runs one keychain command; a test substitutes its own. */
export type KeychainRunner = (
  command: string,
  args: readonly string[],
  stdin?: string,
) => Promise<{ readonly code: number; readonly stdout: string }>;

/** The slice of `Deno.Command` this module uses. */
interface ChildCommand {
  spawn(): {
    readonly stdin: WritableStream<Uint8Array>;
    output(): Promise<{ readonly code: number; readonly stdout: Uint8Array }>;
    kill(signal: string): void;
  };
}
/**
 * `Deno.Command`, read from the global so the npm build's Node typings, which
 * lack it, still type-check this module.
 */
const commandConstructor = (): new (
  command: string,
  options: {
    args: string[];
    stdin: "null" | "piped";
    stdout: "piped";
    stderr: "null";
  },
) => ChildCommand =>
  (globalThis as unknown as {
    Deno: {
      Command: new (
        command: string,
        options: {
          args: string[];
          stdin: "null" | "piped";
          stdout: "piped";
          stderr: "null";
        },
      ) => ChildCommand;
    };
  }).Deno.Command;
/** Runs a command with `Deno.Command`, feeding it standard input. */
export async function denoRunner(
  command: string,
  args: readonly string[],
  stdin?: string,
  timeoutMs: number = KEYCHAIN_TIMEOUT_MS,
): Promise<{ readonly code: number; readonly stdout: string }> {
  const child = new (commandConstructor())(command, {
    args: [...args],
    stdin: stdin === undefined ? "null" : "piped",
    stdout: "piped",
    stderr: "null",
  }).spawn();
  if (stdin !== undefined) {
    const writer = child.stdin.getWriter();
    await writer.write(new TextEncoder().encode(stdin));
    await writer.close();
  }
  // A child waiting on an unlock prompt is killed, so the worker never wedges.
  const timer = setTimeout(() => {
    try {
      child.kill("SIGKILL");
    } catch { /* already exited */ }
  }, timeoutMs);
  try {
    const { code, stdout } = await child.output();
    return { code, stdout: new TextDecoder().decode(stdout) };
  } finally {
    clearTimeout(timer);
  }
}

/** The keychain command for a platform, or undefined where none is known. */
export const keychainCommand = (
  os: string = Deno.build.os,
): string | undefined =>
  os === "darwin"
    ? "/usr/bin/security"
    : os === "linux"
    ? "/usr/bin/secret-tool"
    : undefined;

/** How long one keychain command may take, e.g. waiting on an unlock prompt. */
export const KEYCHAIN_TIMEOUT_MS = 5_000;

/**
 * A token the keychain may store: printable ASCII with no whitespace, quote
 * or backslash, which covers OAuth's VSCHAR refresh tokens in practice and
 * leaves nothing for `security -i`'s tokenizer to interpret.
 */
export const storableToken = (token: string): boolean =>
  /^[\x21\x23-\x5b\x5d-\x7e]+$/.test(token);

/** A double-quoted argument for `security -i`'s command line. */
const quoted = (value: string): string =>
  `"${value.replace(/\\/g, "\\\\").replace(/"/g, '\\"')}"`;

/** One account's refresh token in the OS keychain. */
export class Keychain {
  public constructor(
    private readonly account: string,
    private readonly command: string,
    private readonly run: KeychainRunner = denoRunner,
  ) {}

  private get macOS(): boolean {
    return this.command.endsWith("security");
  }

  /** The stored token, or undefined when there is none or it cannot be read. */
  public async read(): Promise<string | undefined> {
    try {
      const { code, stdout } = this.macOS
        ? await this.run(this.command, [
          "find-generic-password",
          "-s",
          KEYCHAIN_SERVICE,
          "-a",
          this.account,
          "-w",
        ])
        : await this.run(this.command, [
          "lookup",
          "service",
          KEYCHAIN_SERVICE,
          "account",
          this.account,
        ]);
      const token = stdout.replace(/\r?\n$/, "");
      return code === 0 && token !== "" ? token : undefined;
    } catch {
      return undefined;
    }
  }

  /** Stores a token, replacing any; answers whether it was stored. */
  public async write(token: string): Promise<boolean> {
    if (!storableToken(token)) return false;
    try {
      const { code } = this.macOS
        ? await this.run(
          this.command,
          ["-i"],
          `add-generic-password -U -s ${quoted(KEYCHAIN_SERVICE)} -a ${
            quoted(this.account)
          } -w ${quoted(token)}\n`,
        )
        : await this.run(this.command, [
          "store",
          `--label=hclang REST ${this.account}`,
          "service",
          KEYCHAIN_SERVICE,
          "account",
          this.account,
        ], token);
      return code === 0;
    } catch {
      return false;
    }
  }
}
