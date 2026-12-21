import { Frame } from "../frames/frame.ts";
import { isFrameMatcher } from "../frames/frame-match.ts";
import { HasType } from "./type-operations.ts";

type Comparison = (candidate: Frame, element: Frame) => Frame;

/**
 * A member is one of the elements `&` hands out, for every value (spec
 * a28/10 §2): a text's characters, a blob's bits, and a plain value, which is
 * its one element.
 */
const member = (candidate: Frame, host: Frame, same: Comparison): Frame => {
  for (const element of host.referent().elements()) {
    const compared = same(candidate, element);
    // A comparison that exhausted the host stack is not "absent".
    if (compared.is.recursionLimit === true) return compared;
    if (compared === Frame.all) return Frame.all;
  }
  return Frame.nil;
};

/** `~` preserves rich type/schema matching on matcher hosts. */
export const Member = (candidate: Frame, host: Frame): Frame => {
  const right = host.referent();
  if (right === Frame.all || right === Frame.nil || isFrameMatcher(right)) {
    return HasType(candidate.referent(), right);
  }
  return member(candidate, right, (left, element) => left.equals(element));
};

/** `~~` compares immediate elements by the existing typed equality. */
export const TypedMember = (candidate: Frame, host: Frame): Frame =>
  member(candidate, host, (left, element) => left.typeEquals(element));

/** `~~~` compares immediate elements by the existing identity rule. */
export const IdenticalMember = (candidate: Frame, host: Frame): Frame =>
  member(candidate, host, (left, element) => left.identical(element));
