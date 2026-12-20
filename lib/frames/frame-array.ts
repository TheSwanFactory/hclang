import { Frame, FrameNote } from "./frame.ts";

export class FrameArray extends Frame {
  static readonly delimiters: string = "[]";

  constructor(readonly items: Frame[] = []) {
    super();
  }

  override elements(): Frame[] {
    return this.items;
  }

  asArray(): Frame[] {
    return this.items;
  }

  at(index: number): Frame {
    return this.items.at(index) ??
      new FrameNote(`$!.bounds-exceeded “[0..${this.items.length}].${index}”;`);
  }

  override get(key: string): Frame | undefined {
    return /^\d+$/.test(key) ? this.items[Number(key)] : super.get(key);
  }

  override in(scope: Frame): Frame {
    return this.evaluateItems(scope);
  }

  protected evaluateItems(scope: Frame): FrameArray {
    const value = new FrameArray();
    value.layers.push(scope, ...scope.layers);
    for (const item of this.items) {
      const result = item.in(value);
      if (!item.statement && result !== Frame.nil) value.items.push(result);
    }
    return value;
  }

  override apply(item: Frame): FrameArray {
    return new FrameArray([...this.items, item]);
  }

  toStringArray(): string[] {
    return [
      ...Array.from(this.names, ([k, v]) => "." + k + " " + v + ";"),
      ...this.items.map(String),
    ];
  }

  override toString(): string {
    return "[" + this.toStringArray().join(", ") + "]";
  }
}
