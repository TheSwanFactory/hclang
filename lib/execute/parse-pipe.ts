import {
  type Context,
  Frame,
  FrameArray,
  FrameBind,
  FrameExpr,
  type IArrayConstructor,
} from "../frames.ts";
import { type IFinish, Terminal } from "./terminals.ts";

/**
 * The parser owns what it builds: each term's parent is the list it was
 * written in. Evaluation never reparents a term (a25/23d).
 */
const owning = <T extends Frame>(list: T): T => {
  for (const item of list.asArray()) item.up = list;
  return list;
};

export class ParsePipe extends FrameArray implements IFinish {
  public collector: Array<Frame>;
  protected Factory: IArrayConstructor;

  /**
   * @param written whether the program wrote this list's delimiters; the
   * outermost unit of a source has none.
   */
  constructor(
    out: Frame,
    factory: IArrayConstructor,
    protected written = false,
  ) {
    const meta: Context = {};
    meta[ParsePipe.kOUT] = out;
    meta[Frame.kEND] = Terminal.end();
    super([], meta);
    this.Factory = factory;
    this.collector = [];
  }

  public next(statement: boolean = false): ParsePipe {
    if (this.length() === 0) {
      return this;
    }
    const term = this.asArray();
    const expr = owning(new FrameExpr(term));
    if (statement) {
      expr.is.statement = true;
    }
    this.collector.push(expr);
    this.reset();
    return this;
  }

  public bind(_Factory: IArrayConstructor | undefined = undefined): ParsePipe {
    return this.push(FrameBind);
  }

  public unbind(): ParsePipe {
    let next = this as ParsePipe;
    while (next.Factory === FrameBind) {
      next = next.pop(FrameBind);
    }
    return next;
  }

  public push(Factory: IArrayConstructor): ParsePipe {
    const child = new ParsePipe(this, Factory, true);
    return child;
  }

  public pop(_Factory: IArrayConstructor): ParsePipe {
    const parent = this.get(ParsePipe.kOUT) as ParsePipe;
    this.finish(Frame.nil);
    return parent;
  }

  public canPop(Factory: IArrayConstructor): boolean {
    const match = this.Factory.name === Factory.name;
    if (!match) {
      console.error(
        `ParsePipe.canPop.failed: ${Factory.name} cannot pop ${this.Factory.name}`,
      );
    }
    return match;
  }

  public finish(terminal: Frame): Frame {
    this.next();
    const out = this.get(Frame.kOUT);
    const value = this.makeFrame();
    // Written where it is evaluated; a nested list is reowned by its expression.
    value.up = out;
    if (value instanceof FrameBind && value.isEmpty()) {
      return out;
    }
    const result = out.call(value);
    out.call(terminal);
    return result;
  }

  protected makeFrame(): Frame {
    const group = owning(new this.Factory(this.collector, {}));
    if (this.written) group.is.written = true;
    this.collector = [];
    return group;
  }
}
