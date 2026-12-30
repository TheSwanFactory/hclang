import { expect } from "@std/expect";
import { describe, it } from "@std/testing/bdd";
import { Frame } from "./frame.ts";
import { everyWay, FaultError, type Faults } from "./claim-faults.ts";
import { Unsettled } from "./inquiry.ts";

describe("everyWay", () => {
  /** What each way of `run` answers, by the faults that error in it. */
  const answers = (run: (faults: Faults) => string): string[] =>
    [...everyWay(run)].map(({ way, answer }) => `${way}: ${answer}`);

  it("runs once when nothing may error", () => {
    expect(answers(() => "done")).toEqual([": done"]);
  });

  it("runs every choice of what is kept", () => {
    const kept = (faults: Faults): string =>
      ["a", "b"].map((key) => faults.fails(key) ? "!" : key).join("");
    expect(answers(kept)).toEqual([": ab", "0: !b", "1: a!", "0,1: !!"]);
  });

  it("does not try what is not reached once another errors", () => {
    const first = (faults: Faults): string =>
      ["a", "b"].find((key) => faults.fails(key)) ?? "none";
    expect(answers(first)).toEqual([": none", "0: a", "1: b"]);
  });

  it("tries what is met only because another errors", () => {
    const instead = (faults: Faults): string =>
      !faults.fails("a") ? "a" : faults.fails("b") ? "neither" : "b";
    expect(answers(instead)).toEqual([": a", "0: b", "0,1: neither"]);
  });

  it("answers a fault alike each time it is met", () => {
    const twice = (faults: Faults): string =>
      `${faults.fails("a")} ${faults.fails("a")}`;
    expect(answers(twice)).toEqual([": false false", "0: true true"]);
  });

  it("runs a way only when it is asked for, and not without end", () => {
    let runs = 0;
    const many = (faults: Faults): void => {
      runs++;
      for (let at = 0; at < 20; at++) faults.fails(`${at}`);
    };
    everyWay(many).next();
    expect(runs).toBe(1);
    expect(() => [...everyWay(many)]).toThrow(Unsettled);
  });
});

describe("FaultError", () => {
  const error = new FaultError("a");

  it("is an error, and is what an operation on it answers", () => {
    expect(error.isError()).toBe(true);
    expect(error.call()).toBe(error);
    expect(error.called_by(Frame.all, Frame.nil)).toBe(error);
  });

  it("is itself, and is no value", () => {
    expect(error.equals(new FaultError("a"))).toBe(Frame.all);
    expect(error.typeEquals(error)).toBe(Frame.all);
    expect(error.identical(Frame.all)).toBe(Frame.nil);
  });

  it("does not say which error it is", () => {
    expect(() => error.equals(new FaultError("b"))).toThrow(Unsettled);
    expect(() => error.equals(Frame.error("$!.bit-width"))).toThrow(Unsettled);
    expect(() => error.toString()).toThrow(Unsettled);
    expect(() => error.dataString()).toThrow(Unsettled);
  });
});
