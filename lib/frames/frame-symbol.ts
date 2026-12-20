import { Frame } from "./frame.ts";
import { FrameExpr } from "./frame-expr.ts";
import { FrameCount } from "./frame-count.ts";

export class FrameSymbol extends Frame {
  static readonly syntax = /^[A-Za-z][\w-]*/;

  override in(scope: Frame): Frame {
    return scope.resolve(this.text);
  }
}

type Operation = (left: Frame, right: Frame) => Frame;

const arithmetic =
  (fn: (a: bigint, b: bigint) => bigint): Operation => (left, right) => {
    if (!(left instanceof FrameCount && right instanceof FrameCount)) {
      throw new Error("$!.expected-count");
    }
    return new FrameCount(fn(left.value, right.value));
  };

const operations = new Map<string, Operation>([
  ["+", arithmetic((a, b) => a + b)],
  ["-", arithmetic((a, b) => a - b)],
  ["*", arithmetic((a, b) => a * b)],
  ["|", (source, argument) => {
    if (source instanceof FrameExpr) return source.apply(argument);
    return new FrameExpr(source.elements()).in(undefined, argument);
  }],
  ["&", (source, receiver) => {
    const result = new FrameExpr();
    for (const term of source.elements()) {
      result.items.push(receiver.apply(term));
    }
    result.layers.push(source, ...source.layers);
    return result;
  }],
  ["^", (parent, value) => value.withParent(parent)],
  [
    "?",
    (test, block) => test === Frame.nil ? Frame.nil : block.apply(Frame.nil),
  ],
  [":", (test, block) => test === Frame.nil ? block.apply(Frame.nil) : test],
]);

export class FrameOperator extends Frame {
  static readonly syntax = /^[+*|&^?:-]/;

  constructor(text: string, private readonly left?: Frame) {
    super(text);
  }

  override called_by(receiver: Frame): Frame {
    return new FrameOperator(this.text, receiver);
  }

  override apply(right: Frame): Frame {
    const operation = operations.get(this.text);
    if (!this.left || !operation) throw new Error("$!.missing-operand");
    return operation(this.left, right);
  }
}
