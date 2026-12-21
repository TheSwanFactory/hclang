import { expect } from "@std/expect";
import { describe, it } from "@std/testing/bdd";

import {
  Frame,
  FrameArray,
  FrameNote,
  FrameString,
  FrameStringEnd,
} from "../frames.ts";
import { nestingDepth } from "./atom-syntax.ts";
import { ScanDisposition } from "../scan.ts";
import { FrameCharacter, FrameSymbol } from "./frame-symbol.ts";
import { evaluate } from "../execute/evaluate.ts";

describe("FrameString", () => {
  const js_string = "Hello, MAML!";
  const key = "key";
  const value = new FrameString("value");
  const frame_string = new FrameString(js_string, { key: value });

  it("is created from a JavaScript string", () => {
    expect(frame_string).toBeInstanceOf(FrameString);
  });

  it("takes a context", () => {
    expect(frame_string.get(key)).toEqual(value);
  });

  it("uses smart quotes as prefix and suffix", () => {
    expect(frame_string.string_prefix()).toEqual("“");
    expect(frame_string.string_suffix()).toEqual("”");
    expect(frame_string.toStringData()).toEqual(`“${js_string}”`);
  });

  it("stringifies with smart quotes", () => {
    expect(value.toString()).toEqual("“value”");
    expect(frame_string.toString()).toEqual(`(“${js_string}”, .key “value”;)`);
  });

  it("concatenates when called with a FrameString", () => {
    const js_string_2 = " Goodbye, world!";
    const frame_string_2 = new FrameString(js_string_2);
    const result = frame_string.call(frame_string_2);
    expect(result.toString()).toContain(`“${js_string}${js_string_2}”`);
  });

  it("stringifies when called with something else", () => {
    const note = FrameNote.key(key, value);
    const result = frame_string.call(note);
    expect(result.toString()).toContain(key);
  });

  it("nests balanced interior quotes without escapes", () => {
    const depth = (source: string) =>
      nestingDepth(source, FrameString.STRING_BEGIN, FrameString.STRING_END);

    expect(depth("a “b")).toEqual(1);
    expect(depth("a “b” c")).toEqual(0);
    expect(depth("a “b “c”")).toEqual(1);
  });

  it("round-trips balanced interior quotes", () => {
    const nested = new FrameString("a “b” c");

    expect(nested.toString()).toEqual("“a “b” c”");
  });

  it("registers the ASCII quote as a run-delimited alias", () => {
    const keys = FrameString.SIGIL_STARTS.map(({ key }) => key);

    expect(keys).toEqual(["“", '"']);
    expect(FrameString.RUN_DELIMITER).toEqual('"');
    expect(FrameString.SIGIL_STARTS[1].mode).toEqual("run");
  });

  it("builds a canonical string from an ASCII-quoted run", () => {
    const aliased = FrameString.fromRun('interior " run', 3);

    expect(aliased).toBeInstanceOf(FrameString);
    expect(aliased.toString()).toEqual('“interior " run”');
  });

  it("reports a closing quote that has no string to close", () => {
    const unmatched = {
      disposition: ScanDisposition.Error,
      message: "unmatched string terminator: ”",
    };

    expect(FrameStringEnd.SIGIL_STARTS).toEqual([{ key: "”", mode: "atom" }]);
    expect(
      FrameStringEnd.SYNTAX.recognize(FrameSymbol.for("a"), "", Frame.nil),
    ).toEqual(unmatched);
    expect(FrameStringEnd.SYNTAX.finish("")).toEqual(unmatched);
  });

  it("returns Note parent on a failed scan", () => {
    const note = FrameNote.key(key, value);
    const result = frame_string.scanInto(note);
    expect(result).toEqual(value);

    const extras = note.get(FrameNote.NOTE_EXTRAS);
    expect(extras.toString()).toContain("H, e, l, l, o");
  });

  it("enumerates inert character symbols and folds them back into text", () => {
    const plain = new FrameString("a.+#é😀");
    const chars = plain.elements();
    expect(chars.every((char) => char instanceof FrameSymbol)).toBe(true);
    expect(chars.map((char) => char.characterContent())).toEqual([
      "a",
      ".",
      "+",
      "#",
      "é",
      "😀",
    ]);
    expect(chars[0].in()).toBe(chars[0]);
    // A character joins as its one-character text does (spec a28/10c §1).
    expect(chars[0].apply(new FrameString("x")).toString()).toBe("“ax”");
    expect(chars[0].apply(Frame.nil).toString()).toBe(
      new FrameString("a").apply(Frame.nil).toString(),
    );
    expect(chars[5].sourceSymbols()).toEqual(
      "😀".split("").map((unit) => FrameSymbol.for(unit)),
    );
    expect(plain.reduce(new FrameString("")).toString()).toBe("“a.+#é😀”");
    expect(plain.reduce(new FrameArray([])).at(0)).toBeInstanceOf(
      FrameCharacter,
    );
    expect(new FrameString("").elements()).toEqual([]);
    // Structural inspection remains distinct from enumeration.
    expect(plain.asArray()).toEqual([plain]);
  });

  it("makes character symbols visible through HC without resolving names", () => {
    expect(evaluate("“a+#” & {_}").at(0).toString()).toBe("[“a”, “+”, “#”]");
    expect(evaluate("“abc” | “”").at(0).toString()).toBe("“abc”");
    expect(evaluate("“😀é” && {_}").at(0).toString())
      .toBe("[[.0, “😀”], [.1, “é”]]");
    // `&|` splices a text answer into its characters, as it splices any
    // answer into its elements (spec a28/10 §3); a body wraps it to keep it.
    expect(evaluate("[1, 2] &| {“ab”}").at(0).toString())
      .toBe("[“a”, “b”, “a”, “b”]");
    expect(evaluate("[1, 2] &| {[“ab”]}").at(0).toString())
      .toBe("[“ab”, “ab”]");
  });
});
