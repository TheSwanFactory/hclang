// Direct, not ../frames.ts, whose ../ops.ts needs this module loaded first.
import { Frame } from "../frames/frame.ts";
import { FrameHandle } from "../frames/frame-handle.ts";
import { FrameLazy } from "../frames/frame-lazy.ts";
import { ClosureSignature } from "../frames/closure-signature.ts";
import { declaredBinding, FrameLiteral } from "../frames/frame-symbol.ts";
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

/** The closure a declaration's answer now names, if it names one. */
const boundClosure = (source: Frame): FrameLazy | undefined => {
  const binding = declaredBinding(source);
  if (!binding) return undefined;
  const bound = binding.target.get(binding.key);
  return bound instanceof FrameLazy ? bound : undefined;
};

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
  if (!(body instanceof FrameLazy)) return reparent(source, body);
  // A declaration on the left names the closure when what it declares is a
  // signature: `.f (.a, .b) ^ {…}` binds `f`. A group of one declaration,
  // `(.n 1)^{…}`, is a group like any other, so it is itself the signature:
  // one name with a default (spec a27/03).
  const naming = source instanceof FrameLiteral && source.binding &&
      ClosureSignature.from(source.binding.value)
    ? source.binding
    : undefined;
  const declared = naming ? naming.value : source;
  const twice = ClosureSignature.duplicateName(declared);
  if (twice !== undefined) {
    return Frame.error(`$!.duplicate-argument-name .${twice}`);
  }
  if (naming) {
    const { target, key, value } = naming;
    const signed = body.withSignature(value);
    if (signed.is.error) return signed;
    target.set(key, signed);
    return source;
  }
  // The signature binds to the closure (spec a21/17): `.n^{…}` and
  // `(.a, .b)^{…}` answer the closure with those argument names, a value a
  // name can then be bound to.
  return body.withSignature(source);
};

/**
 * Attach an output-type contract to a declared closure, the `^^` complement of
 * the `^` input signature. The left operand is the declaration's answer: the
 * echo produced by `^` or by the declaration itself, or the closure a
 * redeclaration such as `.f f` answers. The right operand is the schema the
 * closure's result must conform to. The contract is bound onto a copy of the
 * closure the name holds, and the name is rebound to that copy, so any other
 * name holding the original keeps its behavior (#485). Binding a return
 * contract neither freezes nor rewrites the closure beyond recording the schema
 * it will check at call time, and the left operand is returned unchanged so a
 * `^^` can follow a `^` in one left-associative expression. A `^^` with no
 * closure to bind, or a left operand that is not a live declaration, is left
 * alone rather than erroring, matching how `^` ignores a shape it cannot bind.
 */
export const BindReturn = (source: Frame, returnType: Frame): Frame => {
  const binding = declaredBinding(source);
  const closure = boundClosure(source);
  if (binding && closure) {
    binding.target.set(binding.key, closure.withReturn(returnType));
    return source;
  }
  // A closure no declaration names yet, `.n^{…}^^<…>`: the contract binds to
  // the closure, as its signature did (spec a21/17).
  return source instanceof FrameLazy ? source.withReturn(returnType) : source;
};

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
