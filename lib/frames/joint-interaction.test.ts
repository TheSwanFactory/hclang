import { expect } from "@std/expect";
import { Frame, FrameArray, FrameCount } from "../frames.ts";
import { jointProduct } from "./joint-interaction.ts";
import { answerOfLast as read } from "../test-helpers.test.ts";

/** The array an HC source answers, for jointProduct's array operands. */
const array = (source: string): FrameArray => read(source) as FrameArray;

/** A named member of a joint record, as text. */
const member = (record: Frame, key: string): string =>
  record.get_here(key).referent().toString();

Deno.test("joint records retain participants, paths and tally factors", () => {
  const [record] = jointProduct(array("[2]"), array("[3]")).elements();
  expect(member(record, "left")).toBe("2");
  expect(member(record, "right")).toBe("3");
  expect(member(record, "leftPath")).toBe("[0]");
  expect(member(record, "rightPath")).toBe("[0]");
  expect(member(record, "##")).toBe("6");
});

Deno.test("Count zero is the unit encounter domain", () => {
  const [record] = jointProduct(array("[0]"), array("[3]")).elements();
  expect(member(record, "leftTally")).toBe("1");
  expect(member(record, "##")).toBe("3");
  // A unit-by-unit encounter needs no Size declaration.
  const [unit] = jointProduct(array("[[]]"), array("[1]")).elements();
  expect(unit.get_here("##").is.missing).toBe(true);
});

Deno.test("Star does not take its own records back in", () => {
  const product = jointProduct(array("[2]"), array("[3]")) as FrameArray;
  expect(jointProduct(product, array("[5]")).toString())
    .toBe("$!.joint-product-domain");
  expect(jointProduct(array("[5]"), product).toString())
    .toBe("$!.joint-product-domain");
  // A unit record declares no Size but still carries its provenance.
  const unit = jointProduct(array("[[]]"), array("[1]")) as FrameArray;
  expect(jointProduct(unit, array("[1]")).toString())
    .toBe("$!.joint-product-domain");
});

Deno.test("forged and edited records refuse, consistent or not", () => {
  for (
    const forged of [
      "[[.## 5]]",
      "[[.## 6; .leftTally 2; .rightTally 3]]",
      "[[.left 1; .right 1; .leftTally 2; .rightTally 3; .## 6]]",
      "[[.## 7; .left 1; .right 1; .leftTally 2; .rightTally 3]]",
      "[[.left 1]]",
      "[[.rightTally 3]]",
    ]
  ) {
    expect(jointProduct(array(forged), array("[1]")).toString(), forged)
      .toBe("$!.joint-product-domain");
  }
});

Deno.test("unsupported terminal domains refuse on either side", () => {
  for (const operand of ["[“a”]", "[[.# 2; 1]]", "[{1}]"]) {
    expect(jointProduct(array(operand), array("[1]")).toString(), operand)
      .toBe("$!.joint-product-domain");
    expect(jointProduct(array("[1]"), array(operand)).toString(), operand)
      .toBe("$!.joint-product-domain");
  }
});

Deno.test("an error child is answered as it is", () => {
  const error = Frame.error("$!.test");
  const failing = new FrameArray([new FrameArray([error])]);
  expect(jointProduct(failing, array("[1]")).toString()).toBe("$!.test");
  expect(jointProduct(array("[1]"), failing).toString()).toBe("$!.test");
});

Deno.test("deep and wide operands refuse at the budget", () => {
  let deep: Frame = new FrameCount(1n);
  for (let i = 0; i < 130; i++) deep = new FrameArray([deep]);
  expect(jointProduct(deep as FrameArray, array("[1]")).toString())
    .toBe("$!.joint-product-budget");
  const wide = new FrameArray(Array<Frame>(600).fill(new FrameCount(1n)));
  expect(jointProduct(wide, wide).toString()).toBe("$!.joint-product-budget");
});

Deno.test("an empty operand absorbs without walking the other", () => {
  expect(jointProduct(array("[]"), array("[“a”]")).toString()).toBe("[]");
  expect(jointProduct(array("[“a”]"), array("[]")).toString()).toBe("[]");
});

Deno.test("a nested encounter that outgrows the budget refuses", () => {
  const row = (n: number) =>
    new FrameArray(Array<Frame>(n).fill(new FrameCount(1n)));
  const left = new FrameArray([row(400), row(400)]);
  expect(jointProduct(left, row(400)).toString())
    .toBe("$!.joint-product-budget");
});
