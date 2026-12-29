/**
 * Invariants: what holds of everything an object admits (spec a31/06).
 *
 * Any object declares them as two properties. `.?+` holds what is always so,
 * and `.?-` what is never so. Each is one law or a list of laws, and a law is
 * whatever can stand in a schema: a test, a type, or a value to equal. In a
 * list, a law may itself be a list of laws.
 *
 * They are checked wherever the object is used as a schema, which is on the
 * right of `~` and inside `<…>`, after what it lists has matched. An object
 * that declares none, on itself or a declared parent, is not changed by this.
 *
 * @module
 */
import { declaredChain, Frame } from "./frame.ts";
import { FrameArray } from "./frame-array.ts";
import { FrameList } from "./frame-list.ts";
import { isFrameMatcher } from "./frame-match.ts";
import {
  type Admission,
  admits,
  openNamesOf,
  schemaPredicateOf,
} from "./schema-matcher.ts";
import { subjectOf } from "./error-subject.ts";

/** The property that holds what is always so. */
export const ALWAYS = "?+";
/** The property that holds what is never so. */
export const NEVER = "?-";

/** The laws `holder` declares under `key`, on itself or a declared parent. */
function lawsOf(holder: Frame, key: string): readonly Frame[] {
  for (const frame of declaredChain(holder)) {
    const held = frame.resolve_here(key, holder)?.value.referent();
    if (held === undefined) continue;
    return lawsIn(held);
  }
  return [];
}

/**
 * The laws `held` states. A law of a list may be a list of laws, so a child
 * adds to its parent's with `[(Odd.?-), {…}]`, however many those are (spec
 * a31/21).
 */
function lawsIn(held: Frame): readonly Frame[] {
  // kind test: a list states several laws; a test or a type is one, though
  // both are lists of words.
  return held instanceof FrameList && !isFrameMatcher(held) &&
      schemaPredicateOf(held) === undefined
    ? held.elements().flatMap((law) => {
      const inner = law.referent();
      return inner instanceof FrameList ? lawsIn(inner) : [law];
    })
    : [held];
}

/** The laws `holder` states: what is always so, and what is never so. */
export function invariantsOf(
  holder: Frame,
): { readonly always: readonly Frame[]; readonly never: readonly Frame[] } {
  return { always: lawsOf(holder, ALWAYS), never: lawsOf(holder, NEVER) };
}

/** Whether `holder` declares any Invariant, on itself or a declared parent. */
export function declaresInvariants(holder: Frame): boolean {
  return [ALWAYS, NEVER].some((key) => lawsOf(holder, key).length > 0);
}

/** What is being asked of which value now, innermost last. */
const asking: { readonly laws: readonly Frame[]; readonly value: Frame }[] = [];

/** Whether two lists hold the same laws. */
const sameLaws = (left: readonly Frame[], right: readonly Frame[]): boolean =>
  left.length === right.length && left.every((law, at) => law === right[at]);

/**
 * The Invariant of `holder` that `value` breaks, as the refusal it answers. A
 * law that answers an error has not been shown to hold or to fail, so it
 * refuses the value under either property, with that error.
 *
 * A law may ask whether something else is of the same type, as in "the opposite
 * of a side is a side". That can come back to the value it began with, and a
 * question already being asked is not asked again: nothing has broken it yet
 * (spec a31/08).
 *
 * @param holder The object used as a schema.
 * @param value The value it is asked to admit.
 * @returns The refusal, or undefined when every Invariant holds.
 */
export function brokenInvariant(
  holder: Frame,
  value: Frame,
): Frame | undefined {
  const { always, never } = invariantsOf(holder);
  const laws = [...always, ...never];
  if (laws.length === 0) return undefined;
  if (
    asking.some((asked) =>
      sameLaws(asked.laws, laws) &&
      asked.value.typeEquals(value) === Frame.all
    )
  ) return undefined;
  asking.push({ laws, value });
  try {
    return firstBroken(holder, value, always, never);
  } finally {
    asking.pop();
  }
}

/**
 * Whether `value` keeps `law`. A law of several names is about every choice of
 * them, and one value is one choice: it is asked with that value for each name
 * (spec a31/08).
 */
function keeps(law: Frame, value: Frame, holder: Frame): Admission {
  const predicate = schemaPredicateOf(law);
  const names = predicate ? openNamesOf(predicate).length : 0;
  return admits(
    law,
    names > 1 ? new FrameArray(new Array<Frame>(names).fill(value)) : value,
    holder,
  );
}

/** The refusal of the first law `value` breaks, if it breaks one. */
function firstBroken(
  holder: Frame,
  value: Frame,
  always: readonly Frame[],
  never: readonly Frame[],
): Frame | undefined {
  const refusal = (answer: Admission): Frame =>
    answer.reason ??
      Frame.error(`$!.type-error ${subjectOf(holder)} ${subjectOf(value)}`);
  for (const law of always) {
    const answer = keeps(law, value, holder);
    if (!answer.admitted) return refusal(answer);
  }
  for (const law of never) {
    const answer = keeps(law, value, holder);
    if (answer.admitted || answer.reason) return refusal(answer);
  }
  return undefined;
}
