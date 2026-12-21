// Direct, not ../frames.ts, whose ../ops.ts needs this module loaded first.
import { Frame } from "../frames/frame.ts";
import { FrameHandle } from "../frames/frame-handle.ts";
import { FrameLazy } from "../frames/frame-lazy.ts";
import { ClosureSignature } from "../frames/closure-signature.ts";
import { isFrameMatcher } from "../frames/frame-match.ts";
import {
  installEffectInvoker,
  registerEffect,
} from "../frames/effect-registry.ts";

// Install the one strategy the effect registry uses to invoke a registered
// callback. A callback is an ordinary closure, so a committed mutation calls it
// with the managed value as its argument — a *new invocation*, never an
// alteration of a value it returned earlier. Installed here, where FrameLazy is
// already imported, so `frame.ts` need not depend on closure machinery.
installEffectInvoker((callback: Frame, managed: Frame): Frame =>
  callback.call(managed, Frame.nil)
);

/** Test whether a value belongs to a first-class type or schema. */
export const HasType = (source: Frame, type: Frame): Frame => {
  if (type === Frame.all) return Frame.all;
  if (type === Frame.nil) return Frame.nil;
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
    !(value instanceof FrameHandle && !value.isMutable());
  const written = inPlace ? target : target.copy();
  // Binding a value as a parent binds a copy of it (spec a25/25b §6).
  const refused = written.setParent(parent.referent().heldCopy());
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
  source instanceof FrameLazy ? source.withReturn(returnType) : source;

/**
 * Register an effect boundary: `A -> B` (occurrence/history 006.17 §3-4).
 *
 * `A` is the managed value on the left; `B` is the callback on the right. This
 * records `B` as an observer of `A`'s managed referent so that a *subsequent
 * committed mutation of that value, by any actor through any alias*, is a new
 * invocation of `B`. The arrow is an effect boundary, not a write-authority
 * boundary: registration neither grants nor withholds write permission, does
 * not freeze/copy/convert `A`, and is independent of whether any handle to `A`
 * is mutable.
 *
 * The managed identity is `A`'s referent — the same frame a mutating write
 * lands its `set`/`replaceMember` on — so a handle (`a_`) and the value it
 * wraps register one and the same subscription. The arrow answers `A`
 * unchanged, so it composes left-associatively like `^`/`^^` and leaves the
 * one-shot/return spellings untouched. A left operand with no mutable identity
 * (a bare scalar) registers against its own frame; nothing fires until that
 * frame is actually mutated, which a scalar never is.
 */
export const Arrow = (source: Frame, callback: Frame): Frame => {
  const managed = source.referent();
  registerEffect(managed, callback);
  return source;
};
