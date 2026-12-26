import { type AtomFold, Frame } from "./frame.ts";
import { FrameList, startsWithOperator } from "./frame-list.ts";
import type { FrameName } from "./frame-name.ts";
import { FrameWord } from "./frame-word.ts";
import { type EvaluationInput, EvaluationScope } from "./evaluation-scope.ts";
import { inquiry, Unsettled } from "./inquiry.ts";
import { renderNested } from "./stringify.ts";

/**
 * While a claim is asked, what stands for a value may fail for some values and
 * not for others, so whether its handler runs is not settled (spec a31/08).
 */
function refuseOpenCatch(guarded: Frame): void {
  if (inquiry()?.isOpen(guarded)) throw new Unsettled("$!");
}

/**
 * A parsed expression: an ordered list of terms evaluated against a scope.
 *
 * Constructing one establishes no ancestry over its terms. Syntax containment
 * is not lexical ancestry, and closure calls may evaluate these shared items
 * repeatedly, so re-parenting them here would make one call's scope visible to
 * the next (#329).
 */
export class FrameExpr extends FrameList {
  public override in(input: EvaluationInput = []): Frame {
    return this.asStatement(this.evaluate(input));
  }

  /** Evaluates this expression without exposing its statement wrapper. */
  public evaluate(input: EvaluationInput = []): Frame {
    const scope = EvaluationScope.from(input).withLayer(this);
    // A definition reads the statement's head, and a fold's running answer is
    // ahead of the head, so a fold is only the reduction of these terms.
    if (this.start !== undefined) {
      return FrameExpr.evaluateTerms(this.data, scope, this.start);
    }

    const definition = this.schemaDefinition(scope);
    if (definition) return definition;

    return FrameExpr.evaluateTerms(this.data, scope);
  }

  /**
   * The running answer a fold begins this expression's reduction from, when
   * a fold built it (spec a25/27a §2.7): the ordinary reduction, given its
   * first answer rather than nil.
   */
  private start?: Frame;

  /** The expression of `terms` whose reduction begins from `start`. */
  public static startingFrom(terms: Frame[], start: Frame): FrameExpr {
    const expr = new FrameExpr(terms);
    expr.start = start;
    return expr;
  }

  /**
   * Evaluates a closure body: `;` sequences, and `,` collects, as everywhere.
   *
   * `sequence` records that the author wrote `;` between terms, so intent comes
   * from the parser rather than from inspecting flags on the body's children.
   * Terms the source separated with `,`, or with a newline, which is the same
   * separator, form one comma expression, and a comma expression is the group
   * of its terms' values, as it is at top level and in a group (#443). So
   * `{3, 4} ()` answers `(3, 4)`, as `3, 4` does. The group does not declare,
   * so its declarations land in the call's own frame, as top level's land in
   * the file: `{.a 1, .b 2; a + b} ()` is `3`.
   *
   * A body assembled programmatically from bare atoms, or from statements with
   * no recorded `;`, stays one juxtaposed expression, which is what the Frame
   * API has always meant by a multi-item body. A body whose last statement
   * was terminated answers nothing (`bodyAnswer`), a one-term body included.
   *
   * A fold passes `start`, its receiver, as the running answer the body's
   * first term is applied to (spec a25/25b §5): `{+ 1} | 5` is `5 + 1`.
   */
  public static evaluateBody(
    written: readonly Frame[],
    input: EvaluationInput,
    sequence = false,
    start?: Frame,
  ): Frame {
    const scope = EvaluationScope.from(input);
    const body = start === undefined ? written : seeded(written, start);
    if (body.length === 1) {
      return FrameExpr.bodyAnswer(
        body,
        FrameExpr.evaluateTerms(body, scope),
      );
    }
    if (!sequence) {
      return isCommaExpression(body)
        ? FrameExpr.commaGroup(body, scope)
        : FrameExpr.evaluateTerms(body, scope);
    }

    let result = Frame.nil;
    let last: readonly Frame[] = [];
    for (const run of commaRuns(body)) {
      result = FrameExpr.evaluateRun(run, scope);
      // A sequence stops at the first failing statement, because later
      // statements were written to run after the earlier ones succeeded. A
      // statement fails when its value is an error, not when it holds one.
      if (result.isError()) return result;
      last = run;
    }
    return FrameExpr.bodyAnswer(last, result);
  }

  /**
   * What a body answers after its last run, `written`, gave `result`.
   *
   * A statement runs for its effect and answers nothing (#635), so a body
   * whose last run is one terminated statement answers nil: `{1; 2;} ()` is
   * `()`, and `{1; 2} ()` is how a body returns `2`. Only success answers
   * nothing. A failure is still the body's answer, so a caller can catch it.
   *
   * A run of several terms is a comma group, and `FrameGroup.in` already
   * decided what it answers by the one rule for a run of statements: its
   * `3;` answered nothing and its `2,` is the value, so `{2, 3;} ()` is `2`,
   * as `(2, 3;)` is.
   */
  private static bodyAnswer(written: readonly Frame[], result: Frame): Frame {
    if (written.length !== 1 || written[0].is.statement !== true) return result;
    // A terminated statement that failed answers its failure, not the
    // wrapper that recorded its terminator, so the caller's own statement
    // holds the failure as a value: `[{1 / 0;} (), 5]` holds the error.
    return result.isError() ? FrameExpr.answeredValue(result) : Frame.nil;
  }

  /** One statement of a sequenced body: a comma group, or a single term. */
  private static evaluateRun(
    run: readonly Frame[],
    scope: EvaluationScope,
  ): Frame {
    const [item] = run;
    return run.length > 1
      ? FrameExpr.commaGroup(run, scope)
      : item instanceof FrameExpr
      ? item.evaluate(scope)
      : item.in(scope);
  }

  /**
   * The value of a comma expression: a group of its terms' values that
   * declares nothing of its own. Installed by `frame-group.ts`, which this
   * module cannot import without closing a cycle.
   */
  public static commaGroup: (
    terms: readonly Frame[],
    scope: EvaluationScope,
  ) => Frame;

  public override call(argument: Frame, parameter = Frame.nil): Frame {
    return this.in(EvaluationScope.call(argument, parameter));
  }

  public override isPlainExpression(): boolean {
    return Object.getPrototypeOf(this) === FrameExpr.prototype;
  }

  /** A parsed expression walks as its atoms (#429). */
  public override elements(): Frame[] {
    return atomsOf(this.data, sitesAround(this.data));
  }

  protected override sizeElements(): Frame[] | Frame {
    return sizeAtomsOf(this.data);
  }

  /** A parsed expression of one atom is that atom; anything else is itself. */
  public override walked(): Frame {
    if (!isPlainExpr(this)) return this;
    const atoms = atomsOf([this], sitesAround(this.data));
    return atoms.length === 1 ? atoms[0] : this;
  }

  /**
   * An expression or a closure is called, not collected, so its terms are code
   * rather than elements to concatenate: repetition applies it, as before.
   */
  public override repetitionFor(_count: bigint): Frame | undefined {
    return undefined;
  }

  public override toStringDataArray(): string[] {
    // An expression's terms are held, so each prints as it was written.
    const body = this.data
      .map((obj: Frame) => renderNested(obj, () => obj.sourceString()))
      .join(" ");
    // Don't add separator here - let parent FrameList handle it
    return [body];
  }

  /**
   * Reduces an expression's terms left to right, with the catch operator `$!`
   * as its one boundary (spec a13/14 §5).
   *
   * Spaced, `E $! H₁ $! H₂` guards everything to its left: the expression
   * splits at each bare `$!`, and each handler part is evaluated only while
   * the result so far is an error. A tight catcher, `x $!{H}`, is one term
   * (a16) that handles the failure just before it: the preceding term's, or
   * else the expression so far.
   */
  private static evaluateTerms(
    terms: readonly Frame[],
    scope: EvaluationScope,
    start?: Frame,
  ): Frame {
    return terms.some(isCatch)
      ? FrameExpr.catchSpaced(terms, scope, start)
      : FrameExpr.reduceTerms(terms, scope, start);
  }

  /**
   * Reduces `terms` left to right from `start`, or from nil. A start is an
   * answer already, so every term is applied to it as a later term is
   * applied to the answer before it.
   */
  private static reduceTerms(
    terms: readonly Frame[],
    scope: EvaluationScope,
    start?: Frame,
  ): Frame {
    let sum = start ?? Frame.nil;
    const offset = start === undefined ? 0 : 1;
    for (let at = 0; at < terms.length; at++) {
      const index = at + offset;
      const item = terms[at];
      if (isCatcher(item)) {
        if (index === 0) return Frame.error("$!.catch-operand-missing");
        refuseOpenCatch(sum);
        // A catcher after a success has nothing to handle and is not run.
        if (sum.isError()) sum = FrameExpr.handle(sum, item, scope);
        continue;
      }
      // A failed term is the result of the expression. In particular, a
      // missing dot-parameter read must not be replaced by the operator or
      // operand that follows it. Only the value itself counts: an aggregate
      // that collected a failure is still an ordinary value its later terms
      // can read (`[E, 7] .1` is 7), as it was before #467 flagged notes.
      // Later terms are skipped; only a catcher can still handle it.
      if (sum.isError()) continue;

      // Terms that touch and begin with an operator go on from the value on
      // their left, as a fold does, so `5 -3+2` reads as `5 - 3 + 2`, and
      // `5 .-3+2` the same (#674). While the left still waits, they are the
      // value it waits for, and `.y -3+2` binds `-1` (spec a30/07g).
      if (index > 0 && !sum.awaitsValue() && startsWithOperator(item, sum)) {
        terms = [
          ...terms.slice(0, at),
          ...writtenTerms(item),
          ...terms.slice(at + 1),
        ];
        at--;
        continue;
      }

      if (isSchemaMark(terms[at + 1])) {
        const schema = FrameExpr.schemaRead(sum, item, scope);
        if (schema) {
          sum = schema;
          at++;
          continue;
        }
      }

      let value = awaitedBy(sum, item).in(resumedScope(item, scope));
      if (isCatcher(terms[at + 1])) refuseOpenCatch(value);
      while (value.is.error === true && isCatcher(terms[at + 1])) {
        value = FrameExpr.handle(value, terms[++at] as FrameExpr, scope);
      }
      if (value.is.error === true) {
        sum = value;
        continue;
      }
      const position = at + offset;
      if (
        position === 0 && value.isSymbol() &&
        value.sizeOperatorKey() !== undefined
      ) {
        sum = value;
        continue;
      }
      // An explicit nil receiver still has a Size, and looks a dotted
      // operator up as every receiver does, so `() .+ 1` is `() + 1` (#411,
      // spec a32/01, 3.1). The initial nil accumulator is not a receiver, so
      // a leading `.##` or `.+` remains an address.
      if (position > 0 && sum.is.void && value.isSymbol()) {
        const asked = value.askedOfNil();
        if (asked !== undefined) {
          sum = asked;
          continue;
        }
      }
      if (position > 0 && value.operatesOn(sum)) {
        sum = value.called_by(sum, Frame.nil).atSite(scope);
        continue;
      }
      sum = sum.call(value);
    }
    return sum;
  }

  /** `E $! H₁ $! H₂ …`: guard everything to the left of each handler. */
  private static catchSpaced(
    terms: readonly Frame[],
    scope: EvaluationScope,
    start?: Frame,
  ): Frame {
    const parts: Frame[][] = [[]];
    for (const term of terms) {
      if (isCatch(term)) parts.push([]);
      else parts.at(-1)!.push(term);
    }
    const [guarded, ...handlers] = parts;
    if (guarded.length === 0 && start === undefined) {
      return Frame.error("$!.catch-operand-missing");
    }
    if (handlers.some((part) => part.length === 0)) {
      return Frame.error("$!.catch-handler-missing");
    }
    let result = FrameExpr.reduceTerms(guarded, scope, start);
    for (const part of handlers) {
      refuseOpenCatch(result);
      if (!result.isError()) break;
      result = Frame.catchWith(
        result,
        () => FrameExpr.reduceTerms(part, scope),
      );
    }
    return result;
  }

  /**
   * A tight catcher `$!H` handles `failure` with the handler `H`. The handler
   * is evaluated only on failure, with the observation already current, so
   * `$#` reads it whether `H` is a closure or not.
   */
  private static handle(
    failure: Frame,
    catcher: FrameExpr,
    scope: EvaluationScope,
  ): Frame {
    const body = catcher.data.slice(1);
    if (body.length === 0) return Frame.error("$!.catch-handler-missing");
    return Frame.catchWith(
      failure,
      () => FrameExpr.evaluateTerms(body, scope),
    );
  }

  /**
   * One step of the reduction: `x.<^>` reads the schema the scope declares for
   * `x`, and `h.x.<^>` the one the value of `h` declares for `x`, through any
   * path, so a caller reads a signature's contract, `f.^.a.<^>`, without
   * calling `f` (spec a25/31). What follows goes on from the schema, wherever
   * the read is written: `[f.^.a.<^> & g]` maps over it (State 002.10a, A2).
   *
   * The term before `.<^>` is the key, written as a name or a symbol alike:
   * `.<^>` asks about a name, never a value, so the term is not evaluated. The
   * running answer is the holder, a fold's first answer included, so a rule
   * that walks a closure asks it about its own words: `[w, mark] | f` reads
   * `f`'s schema for the word `w`. Nil is no holder, as an unseeded statement
   * has none, so `() x .<^>` and a fold from nil read the scope's schema for
   * `x`, as `x.<^>` does (spec a25/31a).
   *
   * @param holder The running answer.
   * @param key The term before `.<^>`.
   * @param scope The scope the expression evaluates in.
   * @returns The schema or its refusal, or undefined when `key` is no key here.
   */
  private static schemaRead(
    holder: Frame,
    key: Frame,
    scope: EvaluationScope,
  ): Frame | undefined {
    if (!holder.is.void) {
      return key.isName()
        ? holder.declaredSchema(key.source)
        : key.isSymbol()
        ? holder.declaredSchema(key.spelling())
        : undefined;
    }
    return key.isSymbol()
      ? key.bindingSchema(resumedScope(key, scope))
      : undefined;
  }

  private schemaDefinition(scope: EvaluationScope): Frame | undefined {
    if (!this.is.statement || this.data.length !== 2) return undefined;
    const name = unwrapSingleton(this.data[0]);
    const schema = unwrapSingleton(this.data[1]);
    if (!name.isName() || !schema.isSchema()) {
      return undefined;
    }
    // A type that already has a name declares the name before it, whether the
    // name is a word, `.a Bit;`, or a symbol, `.a <?:>;` (spec a31/04).
    if (schema.namesType()) return undefined;
    const setter = name.in(scope);
    const value = schema.in(scope);
    if (value.is.error) return value;
    if (!setter.isSymbol() || !value.isSchema()) {
      return Frame.error("$!.unsupported-schema-definition");
    }
    return setter.defineSchema(value);
  }

  /**
   * What a statement answers: a wrapper that records the terminator.
   *
   * A statement that succeeded answers nothing (#635), so its wrapper is
   * empty and the value is nowhere for a reader to find. A failure keeps its
   * payload, so a handler can catch it. A statement fails when its value is an
   * error, not when it holds one: `.w [1 / 0, 1];` binds an aggregate that
   * collected a failure, which is an ordinary value (spec a25/25c §3).
   */
  private asStatement(result: Frame): Frame {
    if (!this.is.statement) return result;
    const failed = result.isError();
    const statement = new FrameExpr(failed ? [result] : []);
    statement.is.statement = true;
    statement.is.error = failed;
    return statement;
  }

  /** The value this frame answered, looking through a statement's wrapper. */
  public static answeredValue(term: Frame): Frame {
    return term.is.statement === true && term instanceof FrameExpr &&
        term.size() === 1
      ? term.asArray()[0]
      : term;
  }
}

/**
 * The parser's marker for a bind pipe, what one whitespace started. It names
 * the pipe only: a bind emits its one term bare, or several abutting terms as
 * a tight `FrameExpr`, so no `FrameBind` is ever a node of the graph (a16).
 */
export class FrameBind extends FrameExpr {
}

/** Whether `term` is `.<^>`, which reads the schema of the key before it. */
const isSchemaMark = (term: Frame | undefined): boolean =>
  term !== undefined && term.isName() && term.source === "<^>";

/** A parsed expression itself, not a closure or a bind. */
const isPlainExpr = (term: Frame): term is FrameExpr =>
  term instanceof FrameExpr &&
  Object.getPrototypeOf(term) === FrameExpr.prototype;

/**
 * A closure literal. `FrameLazy` is the one other subclass of `FrameExpr`, and
 * it cannot be imported here, because it extends this module's class.
 */
const isClosure = (term: Frame): term is FrameExpr =>
  term instanceof FrameExpr && !isPlainExpr(term);

/** The declarations a body can see, by spelling: each is its `FrameName` node. */
type Sites = ReadonlyMap<string, FrameName>;

/**
 * The declarations visible to each closure body a walk has passed through.
 *
 * A nested closure walks lazily, when a program walks the atom it is, so the
 * declarations around it are recorded as its enclosing body walks past it.
 * The key is the body's first term: a bound copy holds a fresh body array but
 * the same terms, and a body with no terms has no names to resolve.
 */
const enclosingSites = new WeakMap<Frame, Sites>();

/**
 * The atoms of parsed terms, in source order, as data (#429).
 *
 * The terms are a body's statements. Each statement's atoms are yielded in
 * order; a statement that ended in `;` is followed by the word `;`, and two
 * statements the source separated with `,` get the word `,` between them, so
 * the walk's text re-reads as the same source. A symbol, operator or name
 * becomes a word, so it never resolves. Every other atom is yielded itself,
 * unevaluated: a count, a string, a closure, an aggregate, or a tight
 * expression, terms that abut as `o.x` does, which is evaluated before its
 * neighbour applies and so is one atom that walks in turn (a16).
 *
 * Each word carries the declaration it resolves to, so `===` tells apart two
 * names with one spelling. A name at the head of a statement declares, and a
 * lookup resolves to the nearest declaration before it in its own body or in
 * a body around it, which is the order a call evaluates them in. A closure's
 * locals come ahead of its argument, so that is static. A name declared
 * nowhere it can see is free: it resolves per call, argument first (spec 7),
 * so its word carries no declaration.
 */
export function atomsOf(
  terms: readonly Frame[],
  sites: Sites = new Map(),
  resume?: EvaluationScope,
): Frame[] {
  const scope = new Map(sites);
  const atoms: Frame[] = [];
  const heads = new Set<Frame>();
  const declaredName = (expr: FrameExpr): FrameName | undefined => {
    const terms = expr.asArray();
    if (terms.length < 2) return undefined;
    const head = firstAtom(terms[0]);
    if (!head.isName() || /^\.*$/.test(head.source)) {
      return undefined;
    }
    heads.add(head);
    return head;
  };
  /** Records the declarations in view for a term that walks on its own. */
  const noteTerms = (held: readonly Frame[]): void => {
    if (held[0]) enclosingSites.set(held[0], scope);
    atomsOf(held, scope);
  };
  /** A compound atom resumes where its closure was bound, as a word does. */
  const scoped = (term: Frame): Frame =>
    resume ? new FrameScoped(term, resume) : term;
  const walkAtom = (term: Frame): void => {
    if (isPlainExpr(term)) {
      const held = term.asArray();
      if (held.length === 1) {
        walkAtom(held[0]);
      } else {
        noteTerms(held);
        atoms.push(scoped(term));
      }
    } else if (term.isName()) {
      atoms.push(
        FrameWord.address(term.source, heads.has(term) ? term : undefined),
      );
    } else if (term.isSymbol()) {
      const spelling = term.spelling();
      atoms.push(FrameWord.word(spelling, scope.get(spelling), resume));
    } else if (isClosure(term)) {
      const first = term.asArray()[0];
      if (first) enclosingSites.set(first, scope);
      atoms.push(scoped(term));
    } else if (resume && term.resolvesInScope()) {
      // An alias resolves its binding where it is evaluated, so it is held
      // with its closure's scope as a word is (spec a17).
      atoms.push(scoped(term));
    } else if (term instanceof FrameList) {
      // Keyed by its first element, which is how its own walk asks, and by
      // each element's first term, which is how a walked element asks.
      const [first] = term.asArray();
      if (first) enclosingSites.set(first, scope);
      for (const element of term.asArray()) {
        noteTerms(isPlainExpr(element) ? element.asArray() : [element]);
      }
      atoms.push(scoped(term));
    } else {
      atoms.push(term);
    }
  };
  // A statement's head is noted before its terms are walked and declared
  // after them, so a name in its own value resolves to an earlier one.
  let declared: FrameName | undefined;
  walkStatements(terms, atoms, walkAtom, {
    enter: (expr: FrameExpr): void => {
      declared = declaredName(expr);
    },
    leave: (): void => {
      if (declared) scope.set(declared.source, declared);
    },
  });
  return atoms;
}

/**
 * The same represented words as a syntax walk, without recording scope sites or
 * binding names. Compound atoms stay whole; only trivial wrappers are unwrapped.
 * A malformed cyclic wrapper is refused before it can recurse forever.
 */
function sizeAtomsOf(terms: readonly Frame[]): Frame[] | Frame {
  const atoms: Frame[] = [];
  let cyclic = false;
  const walkAtom = (term: Frame, path = new Set<Frame>()): void => {
    if (isPlainExpr(term) && term.size() === 1) {
      if (path.has(term)) {
        cyclic = true;
        return;
      }
      path.add(term);
      walkAtom(term.asArray()[0], path);
      path.delete(term);
    } else if (term.isName()) {
      atoms.push(FrameWord.address(term.source));
    } else if (term.isSymbol()) {
      atoms.push(FrameWord.word(term.spelling()));
    } else {
      atoms.push(term);
    }
  };
  walkStatements(terms, atoms, walkAtom);
  return cyclic ? Frame.error("$!.cyclic-aggregate .##") : atoms;
}

/**
 * The statement loop both atom walks share. Two plain expressions the source
 * separated with `,` get the word `,` between them, each expression's terms
 * go through `walkAtom`, and a statement that ended in `;` is followed by the
 * word `;`. Any other term goes through `walkAtom` whole.
 *
 * @param terms A body's statements.
 * @param atoms Where the punctuation words go, beside what `walkAtom` adds.
 * @param walkAtom Walks one term into `atoms`.
 * @param hooks Run around each plain expression's terms: `enter` before and
 * `leave` after.
 */
function walkStatements(
  terms: readonly Frame[],
  atoms: Frame[],
  walkAtom: (term: Frame) => void,
  hooks?: {
    enter?(expr: FrameExpr): void;
    leave?(expr: FrameExpr): void;
  },
): void {
  let previous: Frame | undefined;
  for (const term of terms) {
    if (
      isPlainExpr(term) && previous && isPlainExpr(previous) &&
      previous.is.statement !== true
    ) {
      atoms.push(FrameWord.word(","));
    }
    if (isPlainExpr(term)) {
      hooks?.enter?.(term);
      for (const inner of term.asArray()) walkAtom(inner);
      hooks?.leave?.(term);
      if (term.is.statement) atoms.push(FrameWord.word(";"));
    } else {
      walkAtom(term);
    }
    previous = term;
  }
}

/**
 * Whether a body's terms are one comma expression: two or more parsed terms
 * the source separated with `,`, rather than bare atoms or statements.
 */
function isCommaExpression(terms: readonly Frame[]): boolean {
  return terms.length > 1 &&
    terms.every((term) =>
      term.isPlainExpression() && term.is.statement !== true
    );
}

/**
 * The terms of a tight expression, to stand where it stood. When a walk is
 * resumed, each one resumes in the scope the expression would have.
 */
function writtenTerms(tight: Frame): Frame[] {
  const resumption = resumptions.get(tight);
  return resumption
    ? tight.asArray().map((term) =>
      resumeAt(term.copy(), resumption.scope, resumption.site)
    )
    : tight.asArray();
}

/**
 * A term as the value on its left waits for it. After an operator that waits,
 * terms that touch and begin with a dotted operator are read as the bare
 * spelling is, so `(2 *) .-3+2` is `(2 *) -3+2`, and the name is not declared
 * (#674). After a name that waits, a dotted name is a name.
 */
function awaitedBy(left: Frame, term: Frame): Frame {
  if (!left.awaitsValue() || !startsWithOperator(term, left)) return term;
  const [first, ...rest] = writtenTerms(term);
  const bare = first.spelledBare();
  return bare === first ? term : new FrameExpr([bare, ...rest]);
}

/** A body whose first term is applied to `start`, as a fold applies it. */
function seeded(body: readonly Frame[], start: Frame): Frame[] {
  const [first, ...rest] = body;
  const terms = first === undefined
    ? []
    : isPlainExpr(first)
    ? first.asArray()
    : [first];
  const head = FrameExpr.startingFrom(terms, start);
  if (first?.is.statement === true) head.is.statement = true;
  return [head, ...rest];
}

/**
 * A sequenced body split at its `;`s: each run is the terms of one statement,
 * a comma expression when it has more than one.
 */
function commaRuns(body: readonly Frame[]): Frame[][] {
  const runs: Frame[][] = [];
  let run: Frame[] = [];
  for (const term of body) {
    run.push(term);
    if (term.is.statement === true) {
      runs.push(run);
      run = [];
    }
  }
  if (run.length > 0) runs.push(run);
  return runs;
}

/** The atom a term begins with, through the parser's one-term wrappers. */
function firstAtom(term: Frame): Frame {
  let atom = term;
  while (isPlainExpr(atom) && atom.size() === 1) {
    atom = atom.asArray()[0];
  }
  return atom;
}

/**
 * Records the declarations around `inner`, a closure literal being evaluated
 * while `outer` is called. Walking `outer` records them for every closure it
 * holds, so a walk of `inner` sees the same names whether or not anything
 * walked `outer` first. It runs once per body.
 */
export function noteEnclosing(inner: FrameExpr, outer: FrameExpr): void {
  const first = inner.asArray()[0];
  if (first && !enclosingSites.has(first)) {
    // Walked for the sites it records, so without the scope wrappers.
    const body = outer.asArray();
    atomsOf(body, sitesAround(body));
  }
}

/**
 * A compound atom of a walk, a tight expression, an aggregate or a closure
 * written in a body, held with the scope its closure was bound in (spec a17).
 *
 * A walk is evaluation stopped before each term's last step, so what it holds
 * is what evaluation holds: the term, and where it would be evaluated. The term
 * is the template's own frame, so this is transparent. It prints, compares and
 * counts as the term, and walks as the term does with the scope passed on, so
 * a walk of a walk keeps resuming where the first closure was bound. Applying
 * it, or folding it, binds a closure there first.
 */
export class FrameScoped extends Frame {
  constructor(
    public readonly term: Frame,
    public readonly scope: EvaluationScope,
  ) {
    super();
  }

  /** A held term resumes in its closure's scope (spec a25/27e F3). */
  public override foldInto(fold: AtomFold): void {
    fold.push(resumeAt(this.term.copy(), this.scope, fold.site));
  }

  /** A term held with its closure's scope is walked code. */
  public override resumes(): boolean {
    return true;
  }

  /** The term, a closure bound where it would have been. */
  public live(): Frame {
    return isClosure(this.term) ? this.term.in(this.scope) : this.term;
  }

  public override referent(path: Set<Frame> = new Set<Frame>()): Frame {
    return this.referenceThrough(this.term, path);
  }

  /** A scoped term answers for the term it holds. */
  public override writesIn(
    statement: readonly Frame[],
    at: number,
    declared: Set<string>,
  ): boolean {
    return this.term.writesIn(statement, at, declared);
  }

  public override endsStatement(): boolean {
    return this.term.endsStatement();
  }

  public override declaredIn(declared: ReadonlySet<string>): boolean {
    return this.term.declaredIn(declared);
  }

  public override elements(): Frame[] {
    const terms = this.term.asArray();
    return atomsOf(terms, sitesAround(terms), this.scope);
  }

  public override asArray(): Frame[] {
    return this.term.asArray();
  }

  public override walked(): Frame {
    return this;
  }

  public override sizeFor(key: string): Frame {
    return this.referent().sizeFor(key);
  }

  public override nativeSize(path: Set<Frame>): bigint | Frame {
    return this.referent().nativeSize(path);
  }

  /** A held term runs as the live term does (spec a28/08 §1). */
  public override runHere(): Frame {
    const live = this.live();
    return (live === this.term ? live.readOnly() : live).runHere();
  }

  /**
   * Sizes as its term does, through every size operator, such as `.#`, `.##`,
   * `.###`; anything else is applied.
   */
  public override call(
    argument: Frame,
    parameter: Frame = Frame.nil,
  ): Frame {
    const key = argument.isSymbol() ? argument.sizeOperatorKey() : undefined;
    if (key !== undefined) return this.sizeFor(key);
    // Any other term is the template's own, which every call of its closure
    // shares, so it applies read-only, as a name does: an aggregate collects
    // onto a copy and the closure keeps its body (spec a17 §3, #549).
    const live = this.live();
    return (live === this.term ? live.readOnly() : live)
      .call(argument, parameter);
  }

  public override equals(other: Frame): Frame {
    return this.term.equals(other.referent());
  }

  public override isPlainExpression(): boolean {
    return this.term.isPlainExpression();
  }

  public override toString(): string {
    return this.term.toString();
  }

  public override sourceString(): string {
    return this.term.sourceString();
  }

  public override dataString(): string {
    return this.term.dataString();
  }
}

/** Where a resumed term finishes evaluating: its closure's scope, past a site. */
type Resumption = {
  readonly scope: EvaluationScope;
  readonly site?: EvaluationScope;
};

// Keyed by a term made for one resumption, a fresh symbol or a plumbing copy,
// never a shared template, so two resumptions cannot see each other's scope.
const resumptions = new WeakMap<Frame, Resumption>();

/**
 * Marks `term`, made for one resumption, to finish evaluating in `scope` past
 * `site` (spec a17). The term keeps its own class, so every structural check
 * the evaluator makes on it still holds.
 */
export function resumeAt(
  term: Frame,
  scope: EvaluationScope,
  site?: EvaluationScope,
): Frame {
  resumptions.set(term, { scope, site });
  return term;
}

/** The scope a body's term evaluates in: its resumption's, or the body's. */
function resumedScope(term: Frame, scope: EvaluationScope): EvaluationScope {
  const resumption = resumptions.get(term);
  return resumption
    ? scope.resumedIn(resumption.site, resumption.scope)
    : scope;
}

/** A source aggregate walks as a body does. */
FrameList.walkSource = (terms) => atomsOf(terms, sitesAround(terms));
FrameList.sizeSource = sizeAtomsOf;

/** The declarations around a closure body, as far as a walk has seen them. */
export function sitesAround(body: readonly Frame[]): Sites {
  return (body[0] && enclosingSites.get(body[0])) ?? new Map();
}

/**
 * Looks through the parse wrappers around one term: a group, or a plain
 * expression. A closure or an array of one term is a value, not a wrapper, so
 * `.c {<.x>}` declares the closure rather than the schema inside it (#428).
 */
function unwrapSingleton(frame: Frame): Frame {
  let result = frame;
  while (
    result instanceof FrameList &&
    (result.isClass("FrameGroup") || isPlainExpr(result)) &&
    result.size() === 1
  ) {
    result = result.asArray()[0];
  }
  return result;
}

/** The catch operator `$!`, as the lexer completes it (`FrameCatch`). */
function isCatch(term: Frame | undefined): boolean {
  return term?.isClass("FrameCatch") === true;
}

/** A tight expression that begins with `$!`: `$!{H}` written after a term. */
function isCatcher(term: Frame | undefined): term is FrameExpr {
  return term instanceof FrameExpr && term.constructor === FrameExpr &&
    isCatch(term.asArray()[0]);
}
