import { expect } from "@std/expect";
import { Frame } from "../frames.ts";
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
  // A Denum stores no Count (#623): its Count is its number of loads, and a
  // declared Count on the source is not carried.
  expect(rawState(read("[.# {0}; 3, 1].###"))).toEqual([
    "2",
    ["3", "1"],
  ]);
  expect(rawState(denum([3n, 1n]).sizeFor("###")))
    .toEqual(["2", ["3", "1"]]);
});

Deno.test("FOIST 19a preserves the empty Denum as the raw zero-arity state", () => {
  const empty = denum([]);
  expect(empty.sizeFor("###").sizeFor("#").toString()).toEqual("0");
  expect(loadsOf(empty.sizeFor("###")).toString()).toEqual("[]");
});

Deno.test("FOIST 19a: Frame Flop and Cart preserve receiver order", () => {
  expect(
    CartElements(denum([3n, 1n]), denum([4n, 2n]))
      .toString(),
  ).toEqual("[[3, 4], [3, 2], [1, 4], [1, 2]]");
  // A rank-zero Denum appends what it is handed.
  expect(rawState(FlopElements(denum([]), denum([3n, 1n]))))
    .toEqual(["2", ["3", "1"]]);
  expect(rawState(FlopElements(denum([0n, 0n]), denum([3n, 1n]))))
    .toEqual(["4", ["0", "0", "3", "1"]]);
});

Deno.test("FOIST 19a: mixed scalar Flop follows application, subtraction refuses non-Denums", () => {
  expect(read("3 + [2, 5]").toString()).toEqual("30");
  expect(read("1 + [2]").toString()).toEqual("2");
  expect(read("5 - ([3, 1].###)").toString()).toEqual("$!.flop-domain -");
  expect(read("0 - ([3, 1].###)").toString()).toEqual("$!.flop-domain -");
  expect(read("[1, 2] - [3]").toString()).toEqual("$!.flop-domain -");
});

Deno.test("the size operators are .#, .## and .###", () => {
  expect(Frame.kRAW_DENUM).toEqual("###");
  expect(Frame.SIZE_OPERATORS).toEqual(["#", "##", "###"]);
});

Deno.test("a Denum is an array of its loads under its class (spec a21/21)", () => {
  const last = (source: string): string => lastTermOfLast(source).toString();
  // The loads are the elements; the class supplies rank zero, and a ranked
  // Denum states its rank under `*%` (#623).
  expect(read("[3, 1].###").toString()).toEqual("[3, 1]");
  // A hand-written child of the class is a Denum too.
  expect(last(".D ([].###.^); .x ([.^ D; .*% 1; 3, 1].###); [x.*%, x & {_}]"))
    .toEqual("[1, [3, 1]]");
  // Unary minus has no special Denum meaning, even through a name: only a
  // number has a sign, so it is refused (a30/05).
  expect(last(".d ([3, 1].###); - d"))
    .toEqual("$!.operator-operand-missing -");
  // An array that declares a Count under another parent is no Denum.
  expect(last(".K [.x 1;]; [.^ K; .# 2; 3, 1]"))
    .toEqual("[.# 2; .^ [.x 1;]; 3, 1]");
  // Applying advances a mutable Denum in place, and answers a copy otherwise.
  // At rank zero it appends.
  expect(last(".d_ ([3, 1].###); d_ 5; [d_.#, d_ & {_}]"))
    .toEqual("[3, [3, 1, 5]]");
  // The writer gets the copy, so another name keeps what it had (a25/27a).
  expect(last(".d_ ([3, 1].###); .e d_; d_ 5; [d_.#, e.#]"))
    .toEqual("[3, 2]");
  expect(last(".f ([3, 1].###); .g (f 5); [f.#, g.#, g & {_}]"))
    .toEqual("[2, 3, [3, 1, 5]]");
});
