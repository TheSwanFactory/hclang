import { expect } from "@std/expect";
import { beforeEach, describe, it } from "@std/testing/bdd";

import { LexPipe } from "./lex-pipe.ts";
import * as frame from "../frames.ts";
import { ParsePipe } from "./parse-pipe.ts";

describe("LexPipe", () => {
  const success = new frame.FrameString("success!");
  let final: frame.FrameArray;
  let out: ParsePipe;
  let pipe: LexPipe;

  beforeEach(() => {
    final = new frame.FrameArray([]);
    out = new ParsePipe(final, frame.FrameArray);
    out.set(frame.Frame.kEND, success);
    pipe = new LexPipe(out);
  });

  it("is exported", () => {
    expect(LexPipe).toBeTruthy();
  });

  it("is constructed from an out parameter", () => {
    expect(pipe).toBeTruthy();
  });

  it("selects a receiver by the class of characters a syntax registered", () => {
    // `/[1-9]/` is a key of the table. This pipe is the one frame that reads
    // a key as a pattern (spec a32/01, 6.1).
    const digit = pipe.get_here("5");
    expect(digit.is.missing).toBeFalsy();
    expect((digit as frame.ISourced).source).toEqual("5");
    // The receiver is shared, and its source follows the character asked.
    expect(pipe.get_here("7")).toBe(digit);
    expect((digit as frame.ISourced).source).toEqual("7");
    // A character the table holds by itself is found first.
    expect(pipe.get_here("(").is.missing).toBeFalsy();
    // A pattern is not a member of its own class.
    expect(pipe.get_here("/[1-9]/").is.missing).toBeFalsy();
    expect(pipe.get_here("\u0000").is.missing).toBe(true);
  });

  it("returns itself on finish", () => {
    const result = pipe.finish(frame.Frame.nil);
    expect(result).toEqual(pipe);
  });

  it("changes output on push", () => {
    const out = pipe.get(frame.Frame.kOUT);
    const result = pipe.perform({ push: frame.FrameExpr });
    const out2 = pipe.get(frame.Frame.kOUT);
    expect(out2).not.toEqual(out);
    expect(result).toEqual(pipe);
    expect(pipe.level).toEqual(1);
  });

  it("changes output on bind", () => {
    const out = pipe.get(frame.Frame.kOUT);
    const result = pipe.perform({ bind: frame.FrameBind });
    const out2 = pipe.get(frame.Frame.kOUT);
    expect(out2).not.toEqual(out);
    expect(result).toEqual(pipe);
  });

  for (
    const [source, diagnostic] of [
      ["]", "$!.parse-unmatched-structure"],
      ["[)", "$!.parse-mismatched-structure"],
    ]
  ) {
    it(`surfaces strict structural failure for ${source}`, () => {
      const strictOut = new frame.FrameArray([]);
      const parser = new ParsePipe(strictOut, frame.FrameGroup, {
        strictStructure: true,
      });
      const result = new frame.FrameString(source).scanInto(
        new LexPipe(parser),
      );

      expect(result.isFailedResult()).toBe(true);
      expect(result.toString()).toContain(diagnostic);
      expect(strictOut.length()).toEqual(0);
    });
  }

  for (const source of ["[1", "<"]) {
    it(`defers strict unclosed failure for ${source} until physical EOF`, () => {
      const strictOut = new frame.FrameArray([]);
      const parser = new ParsePipe(strictOut, frame.FrameGroup, {
        strictStructure: true,
      });
      const lexer = new LexPipe(parser);
      const logicalEnd = new frame.FrameString(`${source}\n`).scanInto(
        lexer,
        false,
      );

      expect(logicalEnd.isFailedResult()).toBe(false);
      expect(lexer.level).toEqual(1);

      const physicalEnd = lexer.finish(frame.Frame.nil);
      expect(physicalEnd.isFailedResult()).toBe(true);
      expect(physicalEnd.toString()).toContain(
        "$!.parse-unclosed-structure",
      );
      expect(strictOut.length()).toEqual(0);
    });
  }

  it("accepts a logical newline inside a strict structure", () => {
    const strictOut = new frame.FrameArray([]);
    const parser = new ParsePipe(strictOut, frame.FrameGroup, {
      strictStructure: true,
    });
    const lexer = new LexPipe(parser);

    const logicalEnd = new frame.FrameString("[1\n").scanInto(lexer, false);
    expect(logicalEnd.isFailedResult()).toBe(false);
    expect(lexer.level).toEqual(1);

    const closed = new frame.FrameString(", 2]\n").scanInto(lexer, false);
    expect(closed.isFailedResult()).toBe(false);
    expect(lexer.level).toEqual(0);
    expect(lexer.finish(frame.Frame.nil)).toBe(lexer);
  });
  // The syntax table hands `push` and `pop` a factory and `end` a Frame, so
  // these refuse only an action built by hand (#524).
  it("refuses a push or pop action that names a Frame, not a factory", () => {
    expect(() => pipe.perform({ push: success })).toThrow(
      "Expected IArrayConstructor, but received Frame: '“success!”'",
    );
    expect(() => pipe.perform({ pop: success })).toThrow(
      "Expected IArrayConstructor, but received Frame: '“success!”'",
    );
    expect(pipe.level).toEqual(0);
  });
  it("refuses an end action at top level that names a factory, not a Frame", () => {
    expect(() => pipe.perform({ end: frame.FrameArray })).toThrow(
      "Expected Frame for end action, but received: ",
    );
    expect(final.length()).toEqual(0);
  });
});
