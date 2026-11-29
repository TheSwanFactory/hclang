import { expect } from "@std/expect";
import { describe, it } from "@std/testing/bdd";
import {
  Keychain,
  KEYCHAIN_SERVICE,
  keychainCommand,
  type KeychainRunner,
} from "./rest-keychain.ts";

/** Records each call and answers from a queue. */
const recording = (answers: { code: number; stdout?: string }[] = []) => {
  const calls: { command: string; args: readonly string[]; stdin?: string }[] =
    [];
  const run: KeychainRunner = (command, args, stdin) => {
    calls.push({ command, args, stdin });
    const answer = answers.shift() ?? { code: 0 };
    return Promise.resolve({ code: answer.code, stdout: answer.stdout ?? "" });
  };
  return { calls, run };
};

describe("Keychain", () => {
  it("names the platform's keychain command", () => {
    expect(keychainCommand("darwin")).toBe("/usr/bin/security");
    expect(keychainCommand("linux")).toBe("secret-tool");
    expect(keychainCommand("windows")).toBeUndefined();
  });
  it("reads and writes a macOS generic password, the secret on stdin", async () => {
    const { calls, run } = recording([
      { code: 0, stdout: "fake-refresh\n" },
      { code: 0 },
    ]);
    const keychain = new Keychain("HC_OAUTH", "/usr/bin/security", run);
    expect(await keychain.read()).toBe("fake-refresh");
    expect(await keychain.write('fa"ke\\token')).toBe(true);
    expect(calls[0]).toEqual({
      command: "/usr/bin/security",
      args: [
        "find-generic-password",
        "-s",
        KEYCHAIN_SERVICE,
        "-a",
        "HC_OAUTH",
        "-w",
      ],
      stdin: undefined,
    });
    expect(calls[1].args).toEqual(["-i"]);
    expect(calls[1].stdin).toBe(
      `add-generic-password -U -s "hclang-rest" -a "HC_OAUTH" -w "fa\\"ke\\\\token"\n`,
    );
    expect(calls.flatMap((call) => call.args).join(" ")).not.toContain("fa");
  });
  it("reads and writes a libsecret item, the secret on stdin", async () => {
    const { calls, run } = recording([{ code: 0, stdout: "r" }, { code: 0 }]);
    const keychain = new Keychain("HC_OAUTH", "secret-tool", run);
    expect(await keychain.read()).toBe("r");
    expect(await keychain.write("new")).toBe(true);
    expect(calls[0].args).toEqual([
      "lookup",
      "service",
      KEYCHAIN_SERVICE,
      "account",
      "HC_OAUTH",
    ]);
    expect(calls[1]).toMatchObject({
      args: [
        "store",
        "--label=hclang REST HC_OAUTH",
        "service",
        KEYCHAIN_SERVICE,
        "account",
        "HC_OAUTH",
      ],
      stdin: "new",
    });
  });
  it("answers nothing or false when the keychain refuses or is missing", async () => {
    const missing = recording([{ code: 44 }, { code: 0, stdout: "" }]);
    const keychain = new Keychain("A", "/usr/bin/security", missing.run);
    expect(await keychain.read()).toBeUndefined();
    expect(await keychain.read()).toBeUndefined();
    expect(await keychain.write("a\nb")).toBe(false);
    const failing = new Keychain(
      "A",
      "secret-tool",
      recording([{ code: 1 }]).run,
    );
    expect(await failing.write("x")).toBe(false);
    const broken: KeychainRunner = () => Promise.reject(new Error("no binary"));
    const absent = new Keychain("A", "secret-tool", broken);
    expect(await absent.read()).toBeUndefined();
    expect(await absent.write("x")).toBe(false);
  });
});
