import { expect } from "@std/expect";
import { describe, it } from "@std/testing/bdd";

import {
  Frame,
  FrameArray,
  FrameNote,
  FrameString,
  FrameSymbol,
} from "../frames.ts";
import { lastResult } from "../test-helpers.test.ts";

describe("FrameNote", () => {
  const key = "key";
  const frame_note = FrameNote.key(`.${key}`, Frame.nil);

  it("is created from a string", () => {
    expect(frame_note).toBeInstanceOf(FrameNote);
  });

  it("prints its reason and the name as the name is written", () => {
    expect(frame_note.toString()).toEqual("$!.name-missing .key");
  });

  it("evaluates to itself", () => {
    const result = frame_note.in();
    expect(result.toString()).toEqual(frame_note.toString());
  });

  it("captures extras when called", () => {
    const extra1 = new FrameString("x");
    const extra2 = new FrameString("tra");

    frame_note.call(extra1);
    let extra = frame_note.get(FrameNote.NOTE_EXTRAS);
    expect(extra.toString()).toContain("x");

    frame_note.call(extra2);
    extra = frame_note.get(FrameNote.NOTE_EXTRAS);
    expect(extra.toString()).toContain("x");
    expect(extra.toString()).toContain("tra");
  });

  it("is returned by unbound symbols", () => {
    const context = new FrameString("context");
    const symbol = FrameSymbol.for(key);
    const result = symbol.in([context]);
    expect(result).toBeInstanceOf(FrameNote);
    // The frame that was asked is kept, and is not printed (spec a32/01, 1.2).
    expect(result.toString()).toEqual("$!.name-missing .key");
    const note = result as FrameNote;
    expect(note.where).toBe(context);
    expect(note.missingNameIn(context)).toEqual(".key");
    expect(note.missingNameIn(Frame.nil)).toBeUndefined();
  });

  it("sends to kOUT on kEND", () => {
    const out = new FrameArray([]);
    out.set(Frame.kOUT, out);
    const note = FrameNote.key(key, out);
    expect(note.get(Frame.kOUT)).toEqual(out);

    note.call(FrameSymbol.end());
    expect(out.length()).toEqual(1);
    const result = out.at(0);
    expect(result).toEqual(note);
  });
  it("prints inside an aggregate's data plane between its delimiters", () => {
    // The note's text is metadata, so the data plane holds `$` and `;` alone.
    const collected = lastResult("[([].nope), 7]");
    expect(collected.dataString()).toEqual("[$;,7]");
    expect(collected.dataEquals(lastResult("[7, 7]"))).toBe(Frame.nil);
  });
});
