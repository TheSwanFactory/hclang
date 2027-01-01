import { BitAnd, BitOr } from "./ops/bits.ts";
import { Contrast } from "./ops/contrast.ts";
import { AndThen, IfElse, IfThen } from "./ops/conditionals.ts";
import { CartElements, ZipElements } from "./ops/pairings.ts";
import { FrameOps } from "./ops/frame-ops.ts";
import {
  KeepElements,
  MapElements,
  MapLeaves,
  MapMembers,
  ReduceElements,
  ReduceLeaves,
  ReduceMembers,
  SpliceElements,
} from "./ops/iterators.ts";
import {
  Add,
  Divide,
  Equals,
  GreaterThan,
  GreaterThanOrEqual,
  Identical,
  LessThan,
  LessThanOrEqual,
  Modulo,
  Multiply,
  Power,
  Subtract,
  TypeEquals,
} from "./ops/math.ts";
import { Judge } from "./ops/judge.ts";
import { IdenticalMember, Member, TypedMember } from "./ops/membership.ts";
import { BindReturn, BindType } from "./ops/type-operations.ts";

import "./ops/frame-curry.ts";
export type { ICurryFunction } from "./ops/frame-curry.ts";

export const Ops = new FrameOps({
  "&": MapElements,
  "&&": MapMembers,
  "&&&": MapLeaves,
  "&|": SpliceElements,
  "&|&": CartElements,
  "|&": KeepElements,
  "|&|": ZipElements,
  ":": IfElse,
  "?": IfThen,
  "??": AndThen,
  "?~": Judge,
  "|": ReduceElements,
  "||": ReduceMembers,
  "|||": ReduceLeaves,
  "+": Add,
  "+&": BitAnd,
  "+|": BitOr,
  "+^": Contrast,
  "-": Subtract,
  "*": Multiply,
  "/": Divide,
  "%%": Modulo,
  "**": Power,
  "=": Equals,
  "==": TypeEquals,
  "===": Identical,
  ">": GreaterThan,
  ">>": GreaterThan,
  ">=": GreaterThanOrEqual,
  "<": LessThan,
  "<<": LessThan,
  "<=": LessThanOrEqual,
  "~": Member,
  "~~": TypedMember,
  "~~~": IdenticalMember,
  "^": BindType,
  "^^": BindReturn,
});
