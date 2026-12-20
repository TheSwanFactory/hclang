import {
  Frame,
  FrameGroup,
  FrameString,
} from "../frames.ts";
import { EvalPipe } from "./eval-pipe.ts";
import { Lex } from "./lex.ts";
import { LexPipe } from "./lex-pipe.ts";
import { ParsePipe } from "./parse-pipe.ts";

export class HCEval {
  /**
   * Creates a lexical pipe for evaluating expressions.
   */
  public static make_pipe(out: Frame): LexPipe {
    const evaluator = new EvalPipe(out); // evaluate groups into results
    const parser = new ParsePipe(evaluator, FrameGroup); // parse tokens into groups of expressions
    const lexer = new LexPipe(parser); // lex characters into tokens
    return lexer;
  }

  protected pipe: LexPipe;
  protected lex: Frame;

  constructor(public out: Frame) {
    this.pipe = HCEval.make_pipe(this.out);
    this.lex = this.pipe;
  }

  /**
   * @param input The input string to evaluate.
   * @returns
   */
  public call(input: string): Frame | null {
    if (!input) {
      return null;
    }
    const source = new FrameString(input);
    const result = source.reduce(this.lex);
    this.lex = (result instanceof Lex) ? result : this.pipe;
    return result;
  }
}
