import * as frame from "../frames.ts";
import { type AtomFactory, Lex } from "./lex.ts";
import { terminals } from "./terminals.ts";

export const _syntax: frame.Context = { ...terminals };
export const atomClasses: Array<AtomFactory> = [
  frame.FrameArg,
  frame.FrameComment,
  frame.FrameName,
  frame.FrameNote,
  frame.FrameNumber,
  frame.FrameOperator,
  frame.FrameString,
  frame.FrameSymbol,
];

let has_syntax = false;
export function getSyntax(): frame.Context {
  if (has_syntax === true) {
    return _syntax;
  }
  has_syntax = true;
  atomClasses.forEach((Klass: AtomFactory) => {
    const sample: frame.FrameAtom = new Klass("");
    const key = sample.string_start();
    const lexee = new Lex(Klass);
    _syntax[key] = lexee;
    return true;
  });

  return _syntax;
}
