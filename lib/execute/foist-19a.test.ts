import { expect } from "@std/expect";
import { Frame, FrameArray } from "../frames.ts";
import { CartElements, FlopElements } from "../ops/pairings.ts";
import {
  answerOfLast as read,
  denumOf as denum,
  lastTermOfLast,
  loadsOf,
} from "../test-helpers.test.ts";

const rawState = (value: Frame): [string, string[]] => [
  String(value.referent().sizeFor("#")),
  loadsOf(value.referent()).referent().elements().map(String),
];

Deno.test("FOIST 19a: the third hash is raw Denumeration", () => {
  expect(rawState(read("[3, 1].###"))).toEqual(["2", ["3", "1"]]);
  expect(rawState(read("[3, 1, 5].###"))).toEqual([
    "3",
    ["3", "1", "5"],
  ]);
  expect(rawState(read("[].###"))).toEqual(["0", []]);
  // Count is independent from raw load arity, including declared zero Count.
  expect(rawState(read("[.# {0}; 3, 1].###"))).toEqual([
    "0",
    ["3", "1"],
  ]);
  expect(rawState(denum(9n, [3n, 1n]).sizeFor("###")))
    .toEqual(["9", ["3", "1"]]);
});

Deno.test("FOIST 19a preserves the empty Denum as the raw zero-arity state", () => {
  const empty = denum(0n, []);
  expect(empty.sizeFor("###").sizeFor("#").toString()).toEqual("0");
  expect(loadsOf(empty.sizeFor("###")).toString()).toEqual("[]");
});

Deno.test("FOIST 19a: Frame Flop and Cart preserve receiver order", () => {
  expect(
    CartElements(denum(2n, [3n, 1n]), denum(2n, [4n, 2n]))
      .toString(),
  ).toEqual("[[3, 4], [3, 2], [1, 4], [1, 2]]");
  expect(rawState(FlopElements(denum(0n, [0n, 0n]), denum(2n, [3n, 1n]))))
    .toEqual(["2", ["3", "1"]]);
});

Deno.test("FOIST 19a: mixed scalar Flop follows application, subtraction refuses non-Denums", () => {
  expect(read("3 + [2, 5]").toString()).toEqual("30");
  expect(read("1 + [2]").toString()).toEqual("2");
  expect(read("5 - ([3, 1].###)").toString()).toEqual("$!.flop-domain -");
  expect(read("0 - ([3, 1].###)").toString()).toEqual("$!.flop-domain -");
  expect(read("[1, 2] - [3]").toString()).toEqual("$!.flop-domain -");
});

Deno.test("FOIST 19a: retired Count/geometry internals are not installed", () => {
  for (
    const key of [
      "kBIND",
      "GEOMETRY_SUFFIXES",
      "GEOMETRIC_OBSERVERS",
      "bindCount",
      "observeGeometry",
      "kRESIDUAL",
      "kDENUM",
    ]
  ) {
    expect(Object.hasOwn(Frame, key)).toBe(false);
  }
  expect(Frame.kRAW_DENUM).toEqual("###");
  expect(Object.hasOwn(Frame, "kKD_COORDINATES")).toBe(false);
  expect(Frame.SIZE_OPERATORS).toEqual([
    "#",
    "##",
    "###",
  ]);
  expect(Object.hasOwn(FrameArray, "starCount")).toBe(false);
  expect(Object.hasOwn(FrameArray.prototype, "star")).toBe(false);
});

Deno.test("FOIST 19a: the removed suffix observers refuse rather than alias", () => {
  const d = denum(2n, [3n, 1n]);
  for (
    const key of [
      "##*",
      "##^",
      "####",
      "#%",
      "##%",
      "###%",
      "##%%",
      "###%%",
      "##%%%",
      "###%%%",
    ]
  ) {
    expect(Frame.SIZE_OPERATORS.includes(key)).toEqual(false);
    expect(d.sizeFor(key)).toBe(Frame.nil);
  }
  expect(read("5 %% 2").toString()).toEqual("1");
});

Deno.test("a Denum is an array of its loads under its class (spec a21/21)", () => {
  const last = (source: string): string => lastTermOfLast(source).toString();
  // The Count is the member `#` and the loads are the elements.
  expect(read("[3, 1].###").toString()).toEqual("[.# 2; 3, 1]");
  // Unary minus has no special Denum meaning, even through a name.
  expect(last(".d ([3, 1].###); - d")).toContain(".- ");
  // An array that declares a Count under another parent is no Denum.
  expect(last(".K [.x 1]; - [.^ K; .# 2; 3, 1]")).toContain(".- ");
  // Applying advances a mutable Denum in place, and answers a copy otherwise.
  expect(last(".d_ ([3, 1].###); d_ 5; [d_.#, d_ & {_}]"))
    .toEqual("[3, [8, 1]]");
  expect(last(".f ([3, 1].###); .g (f 5); [f.#, g.#, g & {_}]"))
    .toEqual("[2, 3, [8, 1]]");
});
