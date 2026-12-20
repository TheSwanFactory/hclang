import { FrameOps } from "./ops/frame-ops.ts";
import {
  Add,
  Multiply,
  Subtract,
} from "./ops/math.ts";

export { FrameCurry } from "./ops/frame-curry.ts";
export type { ICurryFunction } from "./ops/frame-curry.ts";

export const Ops = new FrameOps({
  "+": Add,
  "-": Subtract,
  "*": Multiply,
});
