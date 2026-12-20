import { expect } from "@std/expect";
import { FrameArray, FrameCount, FrameDoc, FrameString } from "../frames.ts";
import { mamlNamespace } from "./native-boundary.ts";

const ns = mamlNamespace();
const text = ns.get_here("text");
const parts = ns.get_here("parts");
const node = (tag: string, children: FrameString[] = []) =>
  new FrameArray(children, { tag: new FrameString(tag) });

Deno.test("MAML boundary projects raw text, not escaped markup", () => {
  const value = "é 🐦 &<>\"'\r";
  expect(text.call(new FrameString(value)).toString()).toBe("“" + value + "”");
  expect(text.call(new FrameString("\0")).toString()).toBe(
    "$!.maml-control-character",
  );
  expect(text.call(new FrameDoc("<text>")).toString()).toBe("“<text>”");
  expect(text.call(FrameCount.for("42")).toString()).toBe("“42”");
  expect(text.call(new FrameArray([])).toString()).toBe("$!.maml-text");
  expect(ns.get_here("cr").toString()).toBe("“\r”");
});

Deno.test("MAML parts projects visible metadata in declaration order", () => {
  const value = node("circle");
  value.set("cx", FrameCount.for("50"));
  value.set("viewBox", new FrameString("0 0 100 100"));
  value.set("title", new FrameString('a"&'));
  value.set("_private", new FrameString("hidden"));
  expect(parts.call(value).toString()).toBe(
    '[“circle”, “circle”, [[“cx”, “50”], [“viewBox”, “0 0 100 100”], [“title”, “a"&”]]]',
  );
  expect(parts.call(node("br")).toString()).toBe("[“br”, “”, []]");
});

Deno.test("MAML parts refuses malformed names and unsupported values", () => {
  expect(parts.call(node("p onclick=x")).toString()).toBe("$!.maml-tag-name");
  expect(parts.call(node("SCRIPT")).toString()).toBe("$!.maml-raw-text");
  expect(parts.call(node("br", [new FrameString("child")])).toString())
    .toBe("$!.maml-void-children");
  const bad = node("p");
  bad.set('bad"key', new FrameString("x"));
  expect(parts.call(bad).toString()).toBe("$!.maml-attribute-name");
  const aggregate = node("p");
  aggregate.set("title", new FrameArray([]));
  expect(parts.call(aggregate).toString()).toBe("$!.maml-text");
  expect(parts.call(new FrameArray([])).toString()).toBe("$!.maml-tag-name");
  expect(parts.call(new FrameString("not an element")).toString()).toBe(
    "$!.maml-element",
  );
  expect(text.toString()).toBe("$$.maml.text");
  expect(parts.toString()).toBe("$$.maml.parts");
  expect(text.in()).toBe(text);
  expect(parts.in()).toBe(parts);
});
