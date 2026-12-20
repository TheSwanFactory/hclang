/** A frame can answer names, evaluate in a scope and receive another frame. */
export class Frame {
  static readonly nil = new Frame("()");
  static readonly all = new Frame("<>");
  readonly names = new Map<string, Frame>();
  readonly layers: Frame[] = [];
  statement = false;

  constructor(readonly text = "") {}

  in(_scope: Frame): Frame {
    return this;
  }

  call(argument: Frame): Frame {
    return argument.called_by(this);
  }

  called_by(receiver: Frame): Frame {
    return receiver.apply(this);
  }

  apply(argument: Frame): Frame {
    if (argument === Frame.nil) return this;
    throw new Error("$!.not-callable");
  }

  get(key: string): Frame | undefined {
    return this.names.get(key) ?? this.names.get("^")?.get(key);
  }

  resolve(key: string): Frame {
    const own = this.get(key);
    if (own) return own;
    for (const layer of this.layers) {
      const value = layer.get(key);
      if (value) return value;
    }
    throw new Error("$!.name-missing " + key);
  }

  /** Only a frame's own properties participate in member selection. */
  member(key: string): Frame {
    const value = this.get(key);
    if (value) return value;
    if (key === "^") return Frame.nil;
    throw new Error("$!.name-missing ." + key);
  }

  withParent(parent: Frame): Frame {
    const copy: Frame = Object.create(Object.getPrototypeOf(this));
    Object.assign(copy, this, { names: new Map(this.names) });
    copy.names.set("^", parent);
    return copy;
  }

  elements(): Frame[] {
    return [this];
  }

  map(receiver: Frame, collect: (items: Frame[]) => Frame): Frame {
    return collect(this.elements().map((item) => receiver.apply(item)));
  }

  fold(seed: Frame): Frame {
    return this.elements().reduce((answer, item) => answer.call(item), seed);
  }

  isFailedResult(): boolean {
    return false;
  }

  toString(): string {
    return this.text;
  }
}

export class FrameNote extends Frame {
  override isFailedResult(): boolean {
    return true;
  }
}
