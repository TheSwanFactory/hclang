/**
 * The state of an object a list is folded into, as parts that a claim can speak
 * of (spec a31/09). A part is a member that holds one value, or one element of a
 * member that holds a list of them. Every other member, such as a method, must
 * stay as it is, and so must the elements.
 *
 * @module
 */
import { Frame } from "./frame.ts";
import { FrameArray } from "./frame-array.ts";
import { FrameBits } from "./frame-bits.ts";
import { FrameNumeric } from "./frame-numeric.ts";
import { FrameText } from "./frame-text.ts";
import { inquiry, Unsettled } from "./inquiry.ts";
import type { Term } from "./claim-term.ts";

/** Whether a frame is a list of elements and nothing else. */
export const isPlainList = (frame: Frame): frame is FrameArray =>
  frame instanceof FrameArray && frame.meta_length() === 0 &&
  !frame.hasDeclaredParent();

/** Whether a frame is one value, which prints as nothing else does. */
export const isPlainValue = (frame: Frame): boolean =>
  frame === Frame.nil || frame === Frame.all ||
  (frame.meta_length() === 0 &&
    (frame instanceof FrameBits || frame instanceof FrameNumeric ||
      frame instanceof FrameText));

/** The shape of one member: a part, a list of shapes, or neither. */
type Shape = "part" | readonly Shape[] | undefined;

function shapeOf(held: Frame): Shape {
  const value = held.referent();
  if (isPlainValue(value) || inquiry()?.standsIn(value)) return "part";
  if (!isPlainList(value)) return undefined;
  const shapes = value.elements().map(shapeOf);
  return shapes.includes(undefined) ? undefined : shapes;
}

/** The parts of `held`, in the order `shape` has them. */
function partsIn(held: Frame, shape: Shape): Frame[] {
  const value = held.referent();
  if (shape === "part") {
    if (shapeOf(value) !== "part") throw new Unsettled("a part of a state");
    return [value];
  }
  const elements = isPlainList(value) ? value.elements() : [];
  if (elements.length !== shape!.length || !isPlainList(value)) {
    throw new Unsettled("a state that changes shape");
  }
  return elements.flatMap((element, at) => partsIn(element, shape![at]));
}

/** A value of `shape`, made from the next of `parts`. */
function built(shape: Shape, parts: Frame[]): Frame {
  return shape === "part"
    ? parts.shift()!
    : new FrameArray(shape!.map((each) => built(each, parts)));
}

export class ObjectState {
  private constructor(
    private readonly object: FrameArray,
    private readonly shapes: ReadonlyMap<string, Shape>,
    private readonly termOf: (part: Frame) => Term,
  ) {}

  /** The state of `object`, which must decide what applying it does. */
  public static of(object: Frame, termOf: (part: Frame) => Term): ObjectState {
    const held = object.referent();
    if (!(held instanceof FrameArray) || !held.applicationMethod()) {
      throw new Unsettled("|");
    }
    const shapes = new Map(
      Object.keys(held.meta).map((key) => [key, shapeOf(held.meta[key])]),
    );
    return new ObjectState(held, shapes, termOf);
  }

  /** What each part is in the object as it was given. */
  public get parts(): Term[] {
    return this.partsOf(this.object);
  }

  /** What each part is in `after`, which must be this object otherwise. */
  public partsOf(after: Frame): Term[] {
    const held = after.referent();
    const elements = this.object.asArray();
    if (
      !(held instanceof FrameArray) || held.parent !== this.object.parent ||
      Object.keys(held.meta).length !== this.shapes.size ||
      held.asArray().length !== elements.length ||
      held.asArray().some((element, at) => element !== elements[at])
    ) throw new Unsettled("what a step answers");
    return [...this.shapes].flatMap(([key, shape]) => {
      // Own members only: a member may be named as the host's objects name
      // theirs, and `constructor` would otherwise be found in any object.
      const member = Object.hasOwn(held.meta, key) ? held.meta[key] : undefined;
      if (member === undefined) throw new Unsettled("a member");
      if (shape !== undefined) return partsIn(member, shape).map(this.termOf);
      if (member.referent() !== this.object.meta[key].referent()) {
        throw new Unsettled("a member that changes");
      }
      return [];
    });
  }

  /** The object, fresh, with `parts` as its state. */
  public holding(parts: readonly Frame[]): Frame {
    const copy = this.object.instanceCopy();
    const left = [...parts];
    for (const [key, shape] of this.shapes) {
      if (shape !== undefined) copy.set(key, built(shape, left));
    }
    return copy;
  }
}
