import { Frame, FrameArray, FrameNote } from "../frames.ts";
import { parse } from "./parse-pipe.ts";

export function evaluate(input: string): FrameArray {
  const out = new FrameArray();
  try {
    for (const expression of parse(input)) {
      const result = expression.in(out);
      if (!expression.statement && result !== Frame.nil) out.items.push(result);
    }
  } catch (error) {
    if (!(error instanceof Error && error.message.startsWith("$!"))) {
      throw error;
    }
    out.items.push(new FrameNote(error.message));
  }
  return out;
}
