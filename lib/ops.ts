import { FrameNote } from "./frames/frame-note.ts";
import { FrameOps } from "./ops/frame-ops.ts";
import {
  MapEnumerable,
  ReduceEnumerable,
} from "./ops/iterators.ts";
import { Add, Multiply, Subtract } from "./ops/math.ts";

export { FrameCurry } from "./ops/frame-curry.ts";
export type { ICurryFunction } from "./ops/frame-curry.ts";

export const Ops = new FrameOps({
  "^": (parent, child) => {
    if (child.is.void) return child;
    for (let p: typeof child | undefined = parent; p; p = p.parent) {
      if (p === child) return FrameNote.type("cyclic parent");
    }
    child.parent = parent;
    return child;
  },
  "&": MapEnumerable,
  "|": ReduceEnumerable,
  "+": Add,
  "-": Subtract,
  "*": Multiply,
});
