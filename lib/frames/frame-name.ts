import { Frame } from "./frame.ts";

/** A name on the left binds. On the right it selects. */
export class FrameName extends Frame {
  static readonly syntax = /^\.(?:[\w-]+|[&|+*^?#])/;

  constructor(text: string, private readonly scope?: Frame) {
    super(text);
  }

  override in(scope: Frame): Frame {
    return new FrameName(this.text, scope);
  }

  override apply(argument: Frame): Frame {
    if (!this.scope) throw new Error("$!.unbound-name");
    this.scope.names.set(this.text.slice(1), argument);
    return Frame.nil;
  }

  override called_by(receiver: Frame): Frame {
    return receiver.member(this.text.slice(1));
  }
}
