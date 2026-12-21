export { VERSION } from "./version.ts";
export { evaluate } from "./execute/evaluate.ts";
export { execute } from "./execute/execute.ts";
export { make_context } from "./execute/hc-eval.ts";
export { HCLang, type HistoryPair } from "./execute/hc-lang.ts";
export {
  type Context,
  contextString,
  type EvaluationRoots,
  type Flags,
  Frame,
  type IKeyValuePair,
  MetaFrame,
  type StringMap,
} from "./frames.ts";
export type { FrameArray } from "./frames/frame-array.ts";
export type { FrameList } from "./frames/frame-list.ts";
export type { EvaluationInput } from "./frames/evaluation-scope.ts";
export type { EffectPlace } from "./frames/effect-registry.ts";
export type { AtomFold } from "./frames/frame.ts";
