export { VERSION } from "./version.ts";
export { evaluate } from "./execute/evaluate.ts";
export { execute } from "./execute/execute.ts";
export {
  type Context,
  contextString,
  type EvaluationRoots,
  type Flags,
  Frame,
  type IKeyValuePair,
  type StringMap,
} from "./frames.ts";
export type { FrameArray } from "./frames/frame-array.ts";
