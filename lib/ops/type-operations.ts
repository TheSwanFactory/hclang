// Direct, not ../frames.ts, whose ../ops.ts needs this module loaded first.
import { Frame } from "../frames/frame.ts";
import { FrameHandle } from "../frames/frame-handle.ts";
import { FrameLazy } from "../frames/frame-lazy.ts";
import { ClosureSignature } from "../frames/closure-signature.ts";
import { isFrameMatcher } from "../frames/frame-match.ts";

/** Test whether a value belongs to a first-class type or schema. */
export const HasType = (source: Frame, type: Frame): Frame => {
  if (type === Frame.all) return Frame.all;
  if (type === Frame.nil) return Frame.nil;
  // kind test: only a matcher (a type or a schema) can match a value.
  if (isFrameMatcher(type)) {
    return type.match(source).matched ? Frame.all : Frame.nil;
  }
  return Frame.nil;
};

/**
 * `p ^ x` for an `x` that is no closure: the same parent write as `.x_.^ p`
 * (spec a25/13, F8). An aggregate reached through a marked name, or written
 * just now, is changed in place; one reached through an unmarked name is
 * copied, and the copy changed and answered. A value with no identity, such
 * as an atom, has nothing to share, so its copy is changed.
 */
const reparent = (parent: Frame, value: Frame): Frame => {
  const target = value.referent();
  const inPlace = target.ownsIdentity() &&
    // kind test: an unmarked name withholds the write (a25/13 F8, #639).
    !(value instanceof FrameHandle && !value.isMutable());
  const written = inPlace ? target : target.copy();
  const refused = written.setParent(parent.referent());
  if (refused) return refused;
  return inPlace ? value : written;
};

/**
 * `p ^ x`: `p` becomes the declared parent of `x` (spec a25/13, R4). For a
 * closure the parent is its signature, bound onto a copy of the closure, so a
 * closure that another name already holds keeps its own signature there
 * (#485).
 */
export const BindType = (source: Frame, body: Frame): Frame => {
  // kind test: a closure's parent is its signature, bound to a copy (#485).
  if (!(body instanceof FrameLazy)) return reparent(source, body);
  const twice = ClosureSignature.duplicateName(source);
  if (twice !== undefined) {
    return Frame.error(`$!.duplicate-argument-name .${twice}`);
  }
  // The signature binds to the closure (spec a21/17): `.n^{…}` and
  // `(.a, .b)^{…}` answer the closure with those argument names, a value a
  // name can then be bound to: `.f (.a, .b)^{…}` (spec a25/25b §3).
  return body.withSignature(source);
};

/**
 * `c ^^ s`: a copy of the closure `c` whose result must conform to the schema
 * `s`, the `^^` complement of the `^` input signature. The closure itself is
 * not changed, so any name already holding it keeps its behavior (#485); a
 * name holds the contract when it is bound to the answer, as in
 * `.f {…}^^<…>`. Anything but a closure is answered unchanged.
 */
export const BindReturn = (source: Frame, returnType: Frame): Frame =>
  // kind test: only a closure has a return contract.
  source instanceof FrameLazy ? source.withReturn(returnType) : source;
