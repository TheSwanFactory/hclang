import type { EvaluationInput } from "./evaluation-scope.ts";
import { Frame } from "./frame.ts";
import { FrameList } from "./frame-list.ts";
import { inquiry, Unsettled } from "./inquiry.ts";
import {
  type FrameMatcher,
  isFrameMatcher,
  matchFailure,
  type MatchResult,
  matchSuccess,
} from "./frame-match.ts";
import { subjectOf } from "./error-subject.ts";

/** Domain-specific interpretation delegated to by a general FrameSchema. */
export interface SchemaMatcher {
  match(schema: FrameList, value: Frame, origin: Frame): MatchResult;
  format?(): string;
  /** Application may construct while membership remains a pure match. */
  apply?(schema: FrameList, value: Frame, origin: Frame): Frame;
  /** Ordered capture values for the constructor direction of reduction. */
  construct?(value: Frame): Frame;
}

/** A name a call must give a value, and the type it is declared with. */
export interface OpenName {
  readonly key: string;
  readonly schema?: Frame;
}

/**
 * How a schema recognizes and grades a predicate candidate: a closure inside
 * the schema (#536). The implementation needs closure and footprint machinery
 * that imports frame.ts, which imports this module through frame-schema.ts, so
 * schema-predicate.ts installs it from lib/frames.ts.
 */
export interface SchemaPredicates {
  /** The callable a candidate denotes when it is a closure, else undefined. */
  predicateOf(candidate: Frame): Frame | undefined;
  /** The names a call of the predicate must give, with their types. */
  openNames(predicate: Frame): readonly OpenName[];
  /** Whether calling the predicate may write (its footprint has a write). */
  hasEffect(predicate: Frame): boolean;
  /** Calls the predicate with `value`, refusing any write to shared state. */
  call(predicate: Frame, value: Frame): Frame;
  /** Evaluates a schema term without writing shared state. */
  evaluate(term: Frame, input: EvaluationInput): Frame;
}
let predicates: SchemaPredicates | undefined;
export function installSchemaPredicates(p: SchemaPredicates): void {
  predicates = p;
}
/** The predicate a schema candidate denotes; undefined before install. */
export function schemaPredicateOf(candidate: Frame): Frame | undefined {
  return predicates?.predicateOf(candidate);
}
/** The names a call of `predicate` must give; none when it reads `_`. */
export function openNamesOf(predicate: Frame): readonly OpenName[] {
  return predicates?.openNames(predicate) ?? [];
}
export function schemaPredicateHasEffect(predicate: Frame): boolean {
  return predicates?.hasEffect(predicate) ?? false;
}
export function callSchemaPredicate(predicate: Frame, value: Frame): Frame {
  return predicates
    ? predicates.call(predicate, value)
    : predicate.call(value, Frame.nil);
}
/** Resolve a schema term through the same read-only guard as predicates. */
export function evaluateSchemaTerm(term: Frame, input: EvaluationInput): Frame {
  return predicates
    ? predicates.evaluate(term, input)
    : Frame.error("$!.schema-evaluator-unavailable");
}
/** Whether one term of a schema admits a value, and the error if it met one. */
export interface Admission {
  readonly admitted: boolean;
  readonly reason?: Frame;
}

/**
 * Whether `candidate`, standing in a schema, admits `value`: a type matches it,
 * a test is called with it, and any other value is equal to it or is its kind.
 */
export function admits(
  candidate: Frame,
  value: Frame,
  origin: Frame,
): Admission {
  if (isFrameMatcher(candidate)) {
    return { admitted: candidate.match(value, origin).matched };
  }
  const predicate = schemaPredicateOf(candidate);
  if (predicate) {
    const answer = callSchemaPredicate(predicate, value);
    if (inquiry()?.isOpen(answer)) throw new Unsettled("a test's answer");
    return answer.is.error === true
      ? { admitted: false, reason: answer }
      : { admitted: !answer.denies() };
  }
  return {
    admitted: candidate.isEqualTo(value) || value.matchesKind(candidate),
  };
}

/**
 * Finite equality type with delegation to nested first-class types and
 * predicate candidates. A closure candidate is called with the value and
 * admits it unless it answers a no, `()` or `[]`, or an error; when no candidate matches, the
 * first error a predicate answered is the failure's reason (#536). The call
 * runs under a guard that refuses writes to shared state, so a predicate that
 * writes through its argument answers `$!.schema-predicate-effect` instead.
 */
export class EnumerationSchemaMatcher implements SchemaMatcher {
  public match(
    schema: FrameList,
    value: Frame,
    origin: Frame,
  ): MatchResult {
    const candidates = schema.asArray();
    if (candidates.length === 0) return matchSuccess(value);

    let reason: Frame | undefined;
    for (const candidate of candidates) {
      if (Object.is(candidate, schema)) continue;
      const answer = admits(candidate, value, origin);
      if (answer.admitted) return matchSuccess(value);
      reason ??= answer.reason;
    }

    return matchFailure(
      reason ??
        Frame.error(`$!.type-error ${subjectOf(schema)} ${subjectOf(value)}`),
    );
  }
}

/**
 * Explicit capability boundary for a schema shape without a matcher. It has
 * one reason: a bit layout the compiler cannot build is refused where the
 * schema is written and carries no refusal here (spec a32/01, 8.9).
 */
export class UnsupportedSchemaMatcher implements SchemaMatcher {
  public match(
    _schema: FrameList,
    _value: Frame,
    _origin: Frame,
  ): MatchResult {
    return matchFailure(Frame.error("$!.unsupported-schema-match"));
  }
}

export type SchemaFrame = FrameList & FrameMatcher;

export function isSchemaFrame(value: Frame): value is SchemaFrame {
  return value instanceof FrameList && isFrameMatcher(value) &&
    value.string_open() === "<" && value.string_close() === ">";
}

export function unwrapSchemaSyntax(frame: Frame): Frame {
  let result = frame;
  while (
    result instanceof FrameList && !isSchemaFrame(result) &&
    !result.isClosure() &&
    result.string_open() !== "[" && result.size() === 1
  ) {
    result = result.asArray()[0];
  }
  return result;
}
