import {
  Frame,
  FrameInt,
  FrameOperator,
  FrameSchema,
  FrameSymbol,
  type IArrayConstructor,
} from "../frames.ts";
import type { ISourced, MetaFrame } from "../frames.ts";
import { guardWrite } from "../frames/write-guard.ts";
import type { ScanResponse, SigilStart } from "../scan.ts";
import { Token } from "./lex.ts";
import type { ParsePipe } from "./parse-pipe.ts";
import { lexicalError, sigilizer } from "../sigilizer.ts";
import { getSyntax } from "./syntax.ts";
import type { IAction, IFinish, IPerformer } from "./terminals.ts";

function ensure_factory(factory: IArrayConstructor | Frame): IArrayConstructor {
  if (factory instanceof Frame) {
    throw new Error(
      `Expected IArrayConstructor, but received Frame: '${factory}'`,
    );
  }
  return factory;
}

/**
 * The bracket a structure is written with, as its class registers it. A
 * structure error names that source character, and not the class of the host
 * (spec a32/01, 1.1).
 */
const bracketOf = (
  factory: IArrayConstructor,
  mode: "push" | "pop",
): string => {
  const starts = (factory as { readonly SIGIL_STARTS?: readonly SigilStart[] })
    .SIGIL_STARTS ?? [];
  return starts.find((start) => start.mode === mode)?.key ?? "";
};

/** The patterns that keys of the syntax table spell, compiled once each. */
const patterns = new Map<string, RegExp | undefined>();

/**
 * The pattern a key of the syntax table spells, when the whole key is a
 * regular expression between two slashes, as a class of characters such as
 * `/[1-9]/` is registered. Any other key is the character itself.
 */
const patternOf = (key: string): RegExp | undefined => {
  if (!patterns.has(key)) {
    const spelled = /^\/(.+)\/$/.exec(key);
    let pattern: RegExp | undefined;
    try {
      pattern = spelled ? new RegExp(spelled[1]) : undefined;
    } catch {
      pattern = undefined;
    }
    patterns.set(key, pattern);
  }
  return patterns.get(key);
};

export class LexPipe extends Frame implements IFinish, IPerformer {
  public level: number;
  private logicalEnd = false;
  private angleLookahead: "<" | "<-" | undefined;
  /**
   * Whether a carriage return is waiting to see if a newline follows it, or
   * is being read after all because none did.
   */
  private heldReturn: boolean | "replay" = false;

  constructor(out: Frame) {
    const syntax = getSyntax();
    syntax[Frame.kOUT] = out;
    super(syntax);
    this.level = 0;
  }

  /**
   * A source character selects its lexical receiver. One the table does not
   * hold by itself is matched against the classes of characters the syntax
   * registered, `/[1-9]/`. This table is the one place a key is read as a
   * pattern: on every other frame a name spelled with slashes is a name (spec
   * a32/01, 6.1).
   *
   * A match rewrites the receiver's `source` to the character, which changes
   * what every later reader of that binding sees, so it is a write of this
   * frame: guarded before the value is touched. Every pattern is tried in the
   * order the syntax registered them, and the last that matches answers.
   */
  public override get_here(key: string, origin: MetaFrame = this): Frame {
    const exact = super.get_here(key, origin);
    if (!exact.is.missing) return exact;
    let result = Frame.missing;
    for (const [pattern, value] of this.meta_pairs()) {
      if (!patternOf(pattern)?.test(key)) continue;
      result = value;
      if ("source" in result && (result as ISourced).source !== key) {
        guardWrite(this);
        (result as ISourced).source = key;
      }
    }
    return result;
  }

  /**
   * CR LF ends a line as LF does (spec a32/01, 6.3). A carriage return that
   * would start a term waits for what follows it. Before a newline, or the
   * end of the input, it is dropped. Before anything else it is read as it
   * always was. Inside a string or a comment it never arrives here, so it
   * stays what was written.
   */
  public override scan(argument: Frame): ScanResponse {
    const symbol = argument.toString();
    if (this.heldReturn === "replay") {
      this.heldReturn = false;
    } else if (this.heldReturn) {
      this.heldReturn = false;
      if (symbol !== "\n" && symbol !== Frame.kEND) {
        this.heldReturn = "replay";
        const after = sigilizer.scan(this, FrameSymbol.for("\r"));
        return sigilizer.scan(after, argument);
      }
    } else if (symbol === "\r") {
      this.heldReturn = true;
      return this;
    }
    return this.scanTerm(argument);
  }

  private scanTerm(argument: Frame): ScanResponse {
    const pending = this.angleLookahead;
    if (pending === undefined) return super.scan(argument);

    const symbol = argument.toString();
    if (pending === "<") {
      if (symbol === "-") {
        this.angleLookahead = "<-";
        return this;
      }

      this.angleLookahead = undefined;
      const pushed = this.perform({ push: FrameSchema });
      return pushed === this ? super.scan(argument) : pushed;
    }

    this.angleLookahead = undefined;
    if (FrameInt.NUMBER_CHAR.test(symbol)) {
      const pushed = this.perform({ push: FrameSchema });
      if (pushed !== this) return pushed;
      const withMinus = sigilizer.scan(this, FrameSymbol.for("-"));
      return sigilizer.scan(withMinus, argument);
    }

    this.emitImportArrow();
    return super.scan(argument);
  }

  /** Flush a logical source line while leaving open structures for later lines. */
  public endLine(receiver: Frame): Frame {
    this.logicalEnd = true;
    try {
      return sigilizer.scan(receiver, FrameSymbol.end());
    } finally {
      this.logicalEnd = false;
    }
  }

  public finish(_parameter: Frame): Frame {
    this.heldReturn = false;
    const pending = this.angleLookahead;
    this.angleLookahead = undefined;
    if (pending === "<") {
      const pushed = this.perform({ push: FrameSchema });
      if (pushed !== this) return pushed;
    } else if (pending === "<-") {
      this.emitImportArrow();
    }

    const parser = this.get(Frame.kOUT) as ParsePipe;
    if (parser.strictStructure && !this.logicalEnd && this.level !== 0) {
      return this.structureFailure("unclosed", `${this.level}`);
    }
    // A line that ends inside an open structure ends a term, as a newline
    // character does there, so a line-fed source and a character-fed one
    // parse a multi-line aggregate alike rather than closing it row by row.
    if (this.level !== 0) {
      this.unbind().next(false);
      return this;
    }

    const next_parser = this.unbind();
    const output = FrameSymbol.end();
    next_parser.call(output);
    return this;
  }

  public unbind(skip = false): ParsePipe {
    let next_parser = this.get(Frame.kOUT) as ParsePipe;
    if (!skip) {
      next_parser = next_parser.unbind();
    }
    return next_parser;
  }

  public perform(action: IAction): Frame {
    for (const [key, value] of Object.entries(action)) {
      if (key === "angle") {
        this.angleLookahead = "<";
        continue;
      }

      const skip = key === "push";
      let parser = this.unbind(skip);
      switch (key) {
        case "semi-next": {
          parser.next(true);
          break;
        }
        case "next": {
          parser.next(false);
          break;
        }
        case "end": {
          if (this.level !== 0) {
            parser.next(false);
            break;
          }
          if (!(value instanceof Frame)) {
            throw new Error(
              `Expected Frame for end action, but received: '${value}'`,
            );
          }
          parser.finish(value);
          break;
        }
        case "bind": {
          parser = parser.bind();
          this.set(Frame.kOUT, parser);
          break;
        }
        case "push": {
          const factory = ensure_factory(value);
          parser = parser.push(factory);
          this.set(Frame.kOUT, parser);
          this.level += 1;
          break;
        }
        case "pop": {
          const factory = ensure_factory(value);
          if (this.level === 0) {
            if (parser.strictStructure) {
              return this.structureFailure(
                "unmatched",
                bracketOf(factory, "pop"),
              );
            }
            break;
          }
          if (!parser.canPop(factory)) {
            if (parser.strictStructure) {
              return this.structureFailure(
                "mismatched",
                `${bracketOf(factory, "pop")} ${
                  bracketOf(parser.openFactory(), "push")
                }`,
              );
            }
            break;
          }
          parser = parser.pop(factory);
          this.set(Frame.kOUT, parser);
          this.level -= 1;
          break;
        }
      }
    }
    return this;
  }

  private emitImportArrow(): void {
    const parser = this.get(Frame.kOUT) as ParsePipe;
    parser.call(new Token(new FrameOperator("<-")));
  }

  private structureFailure(kind: string, detail: string): Frame {
    return lexicalError(`$!.parse-${kind}-structure ${detail}`);
  }
}
