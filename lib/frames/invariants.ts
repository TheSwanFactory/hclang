/**
 * Invariants: what holds of everything an object admits (spec a31/06).
 *
 * Any object declares them as two properties. `.?+` holds what is always so,
 * and `.?-` what is never so. Each is one law or a list of laws, and a law is
 * whatever can stand in a schema: a test, a type, or a value to equal.
 *
 * They are checked wherever the object is used as a schema, which is on the
 * right of `~` and inside `<…>`, after what it lists has matched. An object
 * that declares none, on itself or a declared parent, is not changed by this.
 *
 * @module
 */
import { declaredChain, Frame } from "./frame.ts";
import { FrameList } from "./frame-list.ts";
import { isFrameMatcher } from "./frame-match.ts";
import { type Admission, admits, schemaPredicateOf } from "./schema-matcher.ts";

/** The property that holds what is always so. */
export const ALWAYS = "?+";
/** The property that holds what is never so. */
export const NEVER = "?-";

/** The laws `holder` declares under `key`, on itself or a declared parent. */
function lawsOf(holder: Frame, key: string): readonly Frame[] {
  for (const frame of declaredChain(holder)) {
    const held = frame.resolve_here(key, holder)?.value.referent();
    if (held === undefined) continue;
    // kind test: a list states several laws; a test or a type is one, though
    // both are lists of words.
    return held instanceof FrameList && !isFrameMatcher(held) &&
        schemaPredicateOf(held) === undefined
      ? held.elements()
      : [held];
  }
  return [];
}

/** Whether `holder` declares any Invariant, on itself or a declared parent. */
export function declaresInvariants(holder: Frame): boolean {
  return [ALWAYS, NEVER].some((key) => lawsOf(holder, key).length > 0);
}

/**
 * The Invariant of `holder` that `value` breaks, as the refusal it answers. A
 * law that answers an error has not been shown to hold or to fail, so it
 * refuses the value under either property, with that error.
 *
 * @param holder The object used as a schema.
 * @param value The value it is asked to admit.
 * @returns The refusal, or undefined when every Invariant holds.
 */
export function brokenInvariant(
  holder: Frame,
  value: Frame,
): Frame | undefined {
  const refusal = (answer: Admission): Frame =>
    answer.reason ??
      Frame.error(`$!.type-error ${holder.toString()} ${value.toString()}`);
  for (const law of lawsOf(holder, ALWAYS)) {
    const answer = admits(law, value, holder);
    if (!answer.admitted) return refusal(answer);
  }
  for (const law of lawsOf(holder, NEVER)) {
    const answer = admits(law, value, holder);
    if (answer.admitted || answer.reason) return refusal(answer);
  }
  return undefined;
}
