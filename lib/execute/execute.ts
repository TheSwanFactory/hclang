import { evaluate } from "./evaluate.ts";

export function execute(input: string): string {
  return evaluate(input).toStringArray().join("\n");
}
