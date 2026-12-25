import { Frame } from "../frames/frame.ts";
import { isFrameMatcher } from "../frames/frame-match.ts";
import { brokenInvariant } from "../frames/invariants.ts";
import { HasType } from "./type-operations.ts";

type Comparison = (candidate: Frame, element: Frame) => Frame;

/**
 * A member is one of the elements `&` hands out, for every value (spec
 * a28/10 §2): a text's characters, the pieces of bits, a resource's characters,
 * read as `&` reads them, and the positions a number counts (a28/11).
 */
const member = (candidate: Frame, host: Frame, same: Comparison): Frame => {
  let unread: Frame | undefined;
  for (const element of host.referent().elements()) {
    // An element that is an error, such as a resource's refused read, is one
    // the host could not hand out, so the candidate may be it (a28/10c §2).
    if (element.is.error === true) {
      unread ??= element;
      continue;
    }
    const compared = same(candidate, element);
    // A comparison that exhausted the host stack is not "absent".
    if (compared.is.recursionLimit === true) return compared;
    if (compared === Frame.all) return Frame.all;
  }
  return unread ?? Frame.nil;
};

/**
 * `~` uses its right side as a schema: a matcher matches, and any other value
 * admits its members, of which its Invariants hold (spec a31/06).
 */
export const Member = (candidate: Frame, host: Frame): Frame => {
  const right = host.referent();
  // kind test: a matcher on the right tests a type, not membership (a28/10 §2).
  if (right === Frame.all || right === Frame.nil || isFrameMatcher(right)) {
    return HasType(candidate.referent(), right);
  }
  const found = member(
    candidate,
    right,
    (left, element) => left.equals(element),
  );
  return found === Frame.all && brokenInvariant(right, candidate.referent())
    ? Frame.nil
    : found;
};

/** `~~` compares immediate elements by the existing typed equality. */
export const TypedMember = (candidate: Frame, host: Frame): Frame =>
  member(candidate, host, (left, element) => left.typeEquals(element));

/** `~~~` compares immediate elements by the existing identity rule. */
export const IdenticalMember = (candidate: Frame, host: Frame): Frame =>
  member(candidate, host, (left, element) => left.identical(element));
