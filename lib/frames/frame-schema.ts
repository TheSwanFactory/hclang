import { Frame, propagatedRecursionLimit } from "./frame.ts";
import { isStackOverflow } from "./stack-overflow.ts";
import { FrameExpr } from "./frame-expr.ts";
import { FrameList } from "./frame-list.ts";
import { FrameNote } from "./frame-note.ts";
import { compileSchemaMatcher } from "./schema-compiler.ts";
import { compileBitChoice, isBitChoice } from "./schema-bit-matcher.ts";
import {
  type FrameMatcher,
  matchFailure,
  type MatchResult,
  matchSuccess,
} from "./frame-match.ts";
import { inquiry } from "./inquiry.ts";
import { brokenInvariant } from "./invariants.ts";
import {
  EnumerationSchemaMatcher,
  isSchemaFrame,
  type SchemaMatcher,
  schemaPredicateHasEffect,
  schemaPredicateOf,
  unwrapSchemaSyntax,
} from "./schema-matcher.ts";
import { NilContext } from "./context.ts";
import { watchLists } from "./written-lists.ts";
import { type EvaluationInput, EvaluationScope } from "./evaluation-scope.ts";
import type { ReceiverState } from "./bound-method.ts";
import type { SigilStart } from "../scan.ts";
import { subjectOf } from "./error-subject.ts";

/**
 * Whether `value` is the error note that `written` begins with, and not an
 * error that happened. `<$!.name-missing>` lists the kind of error to match,
 * and so does the form such a schema prints as, `<$!.name-missing .x>`. A
 * literal evaluates to itself, so one that something else raised is not it.
 */
function isErrorNote(written: Frame, value: Frame): boolean {
  const syntax = unwrapSchemaSyntax(written);
  return Object.is(value, syntax) ||
    (syntax.isPlainExpression() && Object.is(value, syntax.asArray()[0]));
}

/** The first of `answers` that is an error, and not a note in `written`. */
function failedTerm(
  written: readonly Frame[],
  answers: readonly Frame[],
): Frame | undefined {
  return answers.map((answer) => FrameExpr.answeredValue(answer)).find(
    (value, at) => value.is.error === true && !isErrorNote(written[at], value),
  );
}

/**
 * `schema` and every list or group written in it, wherever that is: a term, a
 * law, or part of an expression. A closure's are not, as its body has not run,
 * and a schema's are its own, since it fails by itself.
 */
function listsWrittenIn(schema: Frame): ReadonlySet<Frame> {
  const lists = new Set<Frame>([schema]);
  const visit = (term: Frame): void => {
    if (!(term instanceof FrameList) || term.isClosure()) return;
    if (isSchemaFrame(term) || lists.has(term)) return;
    lists.add(term);
    term.asArray().forEach(visit);
  };
  schema.asArray().forEach(visit);
  return lists;
}

export class FrameSchema extends FrameList implements FrameMatcher {
  public override isSchema(): this is FrameSchema {
    return true;
  }

  public static readonly BEGIN_SCHEMA = "<";
  public static readonly END_SCHEMA = ">";
  public static readonly SIGIL_STARTS = [
    { key: FrameSchema.BEGIN_SCHEMA, mode: "push" },
    { key: FrameSchema.END_SCHEMA, mode: "pop" },
  ] as const satisfies readonly SigilStart[];

  private matcher: SchemaMatcher;
  private compilationScope?: EvaluationScope;

  constructor(
    data: Array<Frame>,
    meta = NilContext,
    matcher: SchemaMatcher = new EnumerationSchemaMatcher(),
  ) {
    super(data, meta);
    this.matcher = matcher;
  }

  public override string_open(): string {
    return FrameSchema.BEGIN_SCHEMA;
  }

  public override string_close(): string {
    return FrameSchema.END_SCHEMA;
  }

  /**
   * A schema holding a predicate that may write is refused when built; a
   * write the footprint cannot see is refused at the call (schema-predicate.ts),
   * so matching stays read-only, as BitScheme requires (#536).
   *
   * What the terms declare lands on the schema they build, as in `[…]`, so its
   * Invariants can be read back from it (spec a31/06).
   */
  public override in(input: EvaluationInput = []): Frame {
    try {
      const scope = EvaluationScope.from(input);
      const matcher = compileSchemaMatcher(this.data, scope);
      if (matcher instanceof Frame) return matcher;
      if (matcher) {
        const result = new FrameSchema([...this.data], NilContext, matcher);
        result.compilationScope = scope;
        return result;
      }
      const built = new FrameSchema([]);
      built.declares = true;
      // A schema with a part that failed is malformed, and is not made (spec
      // a31/21).
      let failed: Frame | undefined;
      const answers = watchLists(
        listsWrittenIn(this),
        (written, answers) => failed ??= failedTerm(written, answers),
        () => this.array_eval(input, built),
      );
      built.declares = false;
      const limit = propagatedRecursionLimit(answers);
      if (limit) return limit;
      if (failed) return failed;
      const array = answers.filter((term) => !FrameList.answersNothing(term))
        .map((term) => term.asTypeTerm());
      if (
        array.some((term) => {
          const predicate = schemaPredicateOf(term);
          return predicate !== undefined && schemaPredicateHasEffect(predicate);
        })
      ) {
        return Frame.error("$!.schema-predicate-effect");
      }
      // A schema of bit layouts parses and constructs as their choice (#312).
      built.adoptData(array);
      built.matcher = compileBitChoice(array) ?? built.matcher;
      return built;
    } catch (error) {
      if (isStackOverflow(error)) return Frame.recursionLimit();
      throw error;
    }
  }

  public override apply(argument: Frame, parameter: Frame): Frame {
    if (this.matcher.apply) {
      const broken = brokenInvariant(this, argument);
      if (broken) return broken;
      return this.matcher.apply(this, argument, parameter);
    }
    const result = this.match(argument, parameter);
    return result.matched ? result.evidence : result.error;
  }

  /**
   * A type takes values in as more members: `<0> + [1, 2]` is `<0, 1, 2>`, as
   * `[0] + [1, 2]` is `[0, 1, 2]` (spec a36/09c). The terms are in place as if
   * they had been written, so it answers what a repetition of them answers.
   */
  public override gather(values: readonly Frame[]): Frame {
    if (values.length === 0) return this;
    const result = this.copy();
    result.adoptData([
      ...this.data,
      ...values.map((value) => value.asTypeTerm()),
    ]);
    return result.finishRepetition();
  }

  /** Reduce a bit layout to its ordered constructor captures. */
  public override reduce(
    receiver: Frame,
    receiverState?: ReceiverState,
  ): Frame {
    // A name's handle holds none of the fields, so the object it refers to is
    // read (spec a32/01, 8.1).
    return this.matcher.construct?.(receiver.referent()) ??
      super.reduce(receiver, receiverState);
  }

  /** Inspect the immutable domain matcher without coupling storage to a domain. */
  public compiledMatcher(): SchemaMatcher {
    return this.matcher;
  }

  /**
   * A schema's terms are all type terms, so repetition repeats every one, a
   * statement too: `<.x; .y;>` and `<.x, .y>` are one type and repeat alike.
   */
  protected override repeatsTerm(_term: Frame): boolean {
    return true;
  }

  /**
   * A repeated schema matches what the literal with its terms written n times
   * matches. With no term left that literal is `<>`, the total type. An
   * enumeration matches by its terms, so it keeps its matcher. A compiled
   * matcher was built from the terms, so it is rebuilt from the repeated ones;
   * otherwise the schema would print and match as the one it repeated.
   * `2 <.x, .y>` is `<.x, .y, .x, .y>`.
   */
  protected override finishRepetition(): Frame {
    if (this.size() === 0) return Frame.all;
    if (isBitChoice(this.matcher)) {
      // A choice's terms are its compiled options, so it repeats as one.
      this.matcher = compileBitChoice(this.data) ?? this.matcher;
    } else if (!(this.matcher instanceof EnumerationSchemaMatcher)) {
      const matcher = compileSchemaMatcher(this.data, this.compilationScope);
      if (matcher instanceof Frame) return matcher;
      this.matcher = matcher ?? new EnumerationSchemaMatcher();
    }
    return this;
  }

  /** A schema is a weighted terminal, never a walk through its candidates. */
  public override nativeSizeShape(): bigint {
    return this.nativeSize();
  }

  public override nativeSize(): bigint {
    // Empty enumeration means the total type, not an empty finite domain.
    // Inspect the installed matcher only; never traverse/compile candidates.
    // A choice of bit layouts counts its options, as its enumeration did.
    return (this.matcher instanceof EnumerationSchemaMatcher ||
        isBitChoice(this.matcher)) &&
        this.data.length > 0
      ? BigInt(this.data.length)
      : 1n;
  }

  public match(value: Frame, origin = Frame.nil): MatchResult {
    const open = inquiry()?.admits(this, value);
    if (open !== undefined) {
      return open ? matchSuccess(value) : matchFailure(
        Frame.error(`$!.type-error ${subjectOf(this)}`),
      );
    }
    const result = this.matcher.match(this, value, origin);
    const broken = result.matched ? brokenInvariant(this, value) : undefined;
    return broken ? matchFailure(broken) : result;
  }

  /**
   * The schema between its brackets. `<-` reads as the import arrow unless a
   * digit follows it (`LexPipe.scan`), so a schema whose first term begins
   * with a minus sign no digit follows opens with a space: an unevaluated
   * `<-5>` holds the terms `-` and `5`, and prints as `< - 5>`.
   */
  public override toString(): string {
    const text = this.matcher.format?.() ?? super.toString();
    return /^<-(?!\d)/.test(text) ? `< ${text.slice(1)}` : text;
  }

  public override dataString(): string {
    return this.matcher.format ? this.toString() : super.dataString();
  }

  public override at(index: number): Frame | FrameNote {
    if (index >= this.size() || -index > this.size()) {
      const source = "[0.." + this.size() + "]." + index;
      return FrameNote.index(source);
    }
    if (index >= 0) {
      return this.data[index];
    }
    const n = this.data.length;
    return this.data[n + index];
  }

  /** Whether matching succeeds when its evidence is discarded. */
  public matches(value: Frame): boolean {
    return this.match(value).matched;
  }
}

Frame.typeOf = (values: readonly Frame[]): Frame =>
  new FrameSchema([]).gather(values);
