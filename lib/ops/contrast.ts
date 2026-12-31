import { Frame } from "../frames/frame.ts";
import { FrameBits } from "../frames/frame-bits.ts";
import { FrameArray } from "../frames/frame-array.ts";
import { hasCharacterContent } from "../frames/frame-text.ts";
import { isPlainList } from "../frames/claim-state.ts";

/** One bit for each place, or the first error among them. */
const rowOf = (places: readonly Frame[]): Frame =>
  places.find((place) => place.isError()) ??
    FrameBits.fromLiteral(
      `0b${places.map((place) => place.denies() ? "1" : "0").join("")}`,
    );

/** The places that both sides have. Of the rest a contrast says nothing. */
const paired = <Each, Answer>(
  left: readonly Each[],
  right: readonly Each[],
  on: (left: Each, right: Each) => Answer,
): Answer[] =>
  left.slice(0, right.length).map((each, at) => on(each, right[at]));

/**
 * The elements of a list that is contrasted place by place. `[]` has none: it is
 * one state, as `<>` is. An object is one value too, whatever it holds.
 */
const elementsOf = (value: Frame): Frame[] | undefined => {
  if (!isPlainList(value)) return undefined;
  const elements = value.elements().map((each) => each.referent());
  return elements.length === 0 ? undefined : elements;
};

/** The characters of both sides, when they are two texts of one type. */
const charactersOf = (left: Frame, right: Frame): string[][] | undefined =>
  hasCharacterContent(left) && hasCharacterContent(right) &&
    // kind test: a text is no string of one base, though both have characters.
    left.valueType() === right.valueType()
    ? [left, right].map((each) => [...each.characterContent()])
    : undefined;

/** Whether two values are `=`, or the error of the first that is one. */
const sameness = (left: Frame, right: Frame): Frame =>
  [left, right].find((side) => side.isError()) ?? left.equals(right);

/**
 * The contrast at one place of a list that holds a list. Only two lists go on
 * place by place. A text or Bits in a list is one value, whatever is beside it.
 */
const placeOf = (left: Frame, right: Frame): Frame =>
  elementsOf(left) && elementsOf(right)
    ? Contrast(left, right)
    : rowOf([sameness(left, right)]);

/**
 * `+^`, the contrast of two values (#733): `0b0` when they are `=`, and `0b1`
 * when not. Two Bits, two texts or two lists are contrasted place by place. If
 * either list holds a list, the answer is a list, with the contrast at each
 * place. Otherwise it is one row of bits.
 */
export const Contrast = (source: Frame, block: Frame): Frame => {
  const left = source.referent();
  const right = block.referent();
  if (left.isError()) return left;
  if (right.isError()) return right;
  // kind test: only bits have a width to fill.
  if (left instanceof FrameBits && right instanceof FrameBits) {
    return left.contrast(right);
  }
  const texts = charactersOf(left, right);
  if (texts) {
    return rowOf(
      paired(texts[0], texts[1], (a, b) => a === b ? Frame.all : Frame.nil),
    );
  }
  const [ones, others] = [elementsOf(left), elementsOf(right)];
  if (!ones || !others) return rowOf([left.equals(right)]);
  return [...ones, ...others].some(elementsOf)
    ? new FrameArray(paired(ones, others, placeOf))
    : rowOf(paired(ones, others, sameness));
};
