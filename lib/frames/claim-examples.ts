/**
 * Looks for two examples of a claim that is not settled: one for which it is
 * so, and one for which it is not (spec a31/19).
 *
 * An example is a value of each name, and the claim is called on them as any
 * closure is. So two of them show that the claim is so of some values and not
 * of others. Values that agree show nothing, however many were tried, and then
 * the claim stays unsettled.
 *
 * @module
 */
import { Frame } from "./frame.ts";
import { FrameArray } from "./frame-array.ts";
import { FrameBits } from "./frame-bits.ts";
import { FrameCount } from "./frame-count.ts";
import { isFrameMatcher } from "./frame-match.ts";
import { FrameListType } from "./frame-list-type.ts";
import { FrameParentType } from "./frame-parent-type.ts";
import { FrameSchema } from "./frame-schema.ts";
import { FrameType } from "./frame-type.ts";
import { asExample } from "./inquiry.ts";
import { RepetitionBitLayout } from "./schema-bit-layout.ts";
import {
  admits,
  callSchemaPredicate,
  EnumerationSchemaMatcher,
  type OpenName,
  openNamesOf,
  schemaPredicateOf,
} from "./schema-matcher.ts";

/** How many times one claim may be called. */
const MAX_CALLS = 300;
/**
 * How many values of one schema are tried. The 32 pieces of grain 5 are among
 * them, with the empty row and a few rows of two pieces.
 */
const MAX_VALUES = 40;
/** The most elements a list that is tried has. */
const MAX_LENGTH = 3;

/** A value, and how it is written. */
interface Example {
  readonly value: Frame;
  readonly text: string;
}

/** What may be of a schema that lists no value, or of none. */
const ANYTHING = (): readonly Frame[] => [
  Frame.all,
  new FrameArray([]),
  FrameCount.for("0"),
  FrameCount.for("1"),
  FrameBits.fromLiteral("0b0"),
  FrameBits.fromLiteral("0b1"),
];

/** What the calls of a claim showed. */
export interface Examples {
  /** `<> (.s 1) () (.s 2)`: one for which it is so, and one for which not. */
  readonly both?: string;
  /** The first error a call answered, when none answered `<>` or `()`. */
  readonly failure?: Frame;
}

/**
 * Looks for two examples of `claim`.
 *
 * @param claim The claim, with the names it is about as its signature.
 */
export function examplesOf(claim: Frame): Examples {
  return asExample(() => {
    const names = openNamesOf(claim);
    const found = new Map<Frame, string>();
    let failure: Frame | undefined;
    let calls = 0;
    for (const given of drawn(names)) {
      if (calls++ === MAX_CALLS) break;
      const answer = callSchemaPredicate(claim, argumentOf(names, given))
        .referent();
      // An error says neither, and nothing else is an answer to a claim.
      if (answer !== Frame.all && !answer.denies()) {
        if (answer.isError()) failure ??= answer;
        continue;
      }
      // `[]` is a no, and is reported as one (spec a35/04).
      const said = answer.denies() ? Frame.nil : answer;
      if (!found.has(said)) found.set(said, written(names, given));
      if (found.size === 2) {
        return {
          both: `<> ${found.get(Frame.all)} () ${found.get(Frame.nil)}`,
        };
      }
    }
    return found.size === 0 ? { failure } : {};
  });
}

/** A value for each name, given by name, so no list is read as several. */
const argumentOf = (
  names: readonly OpenName[],
  given: readonly Example[],
): Frame =>
  new FrameArray(
    [],
    Object.fromEntries(names.map(({ key }, at) => [key, given[at].value])),
  );

const written = (
  names: readonly OpenName[],
  given: readonly Example[],
): string =>
  `(${names.map(({ key }, at) => `.${key} ${given[at].text}`).join(", ")})`;

/** Values for each of `names`. */
const drawn = (names: readonly OpenName[]): Iterable<Example[]> =>
  together(names.map(({ schema }) => valuesOf(schema)));

/** One of each of `choices`, in every way, the earliest of each first. */
function* together<T>(choices: readonly (readonly T[])[]): Iterable<T[]> {
  // With none of one there is no way, and looking for it would try all others.
  if (choices.some((each) => each.length === 0)) return;
  const most = choices.reduce((sum, each) => sum + each.length - 1, 0);
  for (let sum = 0; sum <= most; sum++) yield* summing(choices, sum);
}

/** The ways whose places in `choices` add up to `sum`. */
function* summing<T>(
  choices: readonly (readonly T[])[],
  sum: number,
): Iterable<T[]> {
  if (choices.length === 0) {
    if (sum === 0) yield [];
    return;
  }
  const [first, ...rest] = choices;
  for (let at = 0; at <= sum && at < first.length; at++) {
    for (const others of summing(rest, sum - at)) yield [first[at], ...others];
  }
}

/** The first `count` of `from`. */
function firstOf<T>(from: Iterable<T>, count: number): T[] {
  const taken: T[] = [];
  for (const each of from) {
    if (taken.length === count) break;
    taken.push(each);
  }
  return taken;
}

/** Some values that `schema` admits, the simplest first. */
function valuesOf(schema: Frame | undefined): readonly Example[] {
  if (!schema) return ANYTHING().map(plain);
  const type = schema.referent();
  return candidatesOf(type)
    .filter(({ value }) => admits(type, value, type).admitted)
    .slice(0, MAX_VALUES);
}

function candidatesOf(type: Frame): readonly Example[] {
  if (type instanceof FrameParentType) return madeBy(type.maker);
  if (type instanceof FrameListType) return listsOf(type.element);
  if (type instanceof FrameType) {
    const sample = type.sample();
    if (sample instanceof FrameBits && sample.hasDigits()) {
      return rowsOf(sample);
    }
  }
  if (type instanceof FrameSchema) {
    const matcher = type.compiledMatcher();
    // A name of it stands for a list and not for Bits (spec a31/18).
    if (matcher instanceof RepetitionBitLayout) {
      return listsOf(matcher.listed.element);
    }
    const listed = type.asArray().map((each) => each.referent());
    if (matcher instanceof EnumerationSchemaMatcher && listed.length > 0) {
      return listed.flatMap((each) =>
        isFrameMatcher(each) || schemaPredicateOf(each)
          ? valuesOf(each)
          : [plain(each)]
      );
    }
  }
  return ANYTHING().map(plain);
}

/** Lists of what `element` admits, the shortest first. */
function listsOf(element: Frame): readonly Example[] {
  const values = valuesOf(element);
  const lists: Example[] = [];
  for (let length = 0; length <= MAX_LENGTH; length++) {
    const choices = Array.from({ length }, () => values);
    for (const each of firstOf(together(choices), MAX_VALUES - lists.length)) {
      lists.push({
        value: new FrameArray(each.map(({ value }) => value)),
        text: `[${each.map(({ text }) => text).join(", ")}]`,
      });
    }
  }
  return lists;
}

/**
 * Rows of Bits at the grain of `sample`, the shortest first and the empty row
 * before any other (spec a35/02, 4.3), as lists are tried for `<[T]>`.
 */
function rowsOf(sample: FrameBits): readonly Example[] {
  const { grain } = sample;
  const pieces = Array.from(
    { length: 2 ** grain },
    (_, value) => BigInt(value),
  );
  const rows: Example[] = [];
  for (let length = 0; length <= MAX_LENGTH; length++) {
    const choices = Array.from({ length }, () => pieces);
    for (const each of firstOf(together(choices), MAX_VALUES - rows.length)) {
      const value = each.reduce(
        (bits, piece) => (bits << BigInt(grain)) | piece,
        0n,
      );
      rows.push(plain(new FrameBits(value, length * grain, grain)));
    }
  }
  return rows;
}

/** What `maker` answers for some of the arguments it takes. */
function madeBy(maker: Frame): readonly Example[] {
  const closure = schemaPredicateOf(maker);
  if (!closure) return [];
  const names = openNamesOf(closure);
  const called = nameOf(closure) ?? closure.toString();
  // A maker that names no argument reads `_`, which may be anything.
  const given = names.length > 0
    ? firstOf(drawn(names), MAX_VALUES).map((each) => ({
      argument: argumentOf(names, each),
      text: each.length === 1
        ? each[0].text
        : `[${each.map(({ text }) => text).join(", ")}]`,
    }))
    : valuesOf(undefined).map(({ value, text }) => ({ argument: value, text }));
  return given.map(({ argument, text }) => ({
    value: callSchemaPredicate(closure, argument).referent(),
    text: `(${called} ${text})`,
  }));
}

/**
 * The name that holds `maker` where it was written. What it makes prints as
 * all it can do, and an example says how to make it again.
 */
function nameOf(maker: Frame): string | undefined {
  const met = new Set<Frame>();
  for (let at = maker.up; at instanceof Frame && !met.has(at); at = at.up) {
    met.add(at);
    const held = at.referent();
    const name = held.meta_keys().find((key) =>
      held.meta[key].referent().identical(maker) === Frame.all
    );
    if (name !== undefined) return name;
  }
  return undefined;
}

const plain = (value: Frame): Example => ({ value, text: value.toString() });
