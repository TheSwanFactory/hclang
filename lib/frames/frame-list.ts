import { Frame } from "./frame.ts";
import { type Context, NilContext } from "./context.ts";
import { type EvaluationInput, EvaluationScope } from "./evaluation-scope.ts";
import { FrameCount } from "./frame-count.ts";
import { REPETITION_ELEMENT_LIMIT } from "./frame-numeric.ts";
import { isStackOverflow } from "./stack-overflow.ts";
import { renderNested } from "./stringify.ts";
import { isRuntimeClass } from "./runtime-class.ts";

/**
 * A term of a source statement, as it was written: a tight expression, terms
 * that abut as `o.x` does, in parentheses, since the spacing that bound them
 * cannot be restored and `(o .x)` means the same; anything else as itself.
 */
export const renderSourceTerm = (term: Frame): string =>
  renderNested(
    term,
    () =>
      term.isPlainExpression()
        ? `(${term.asArray().map(renderSourceTerm).join(" ")})`
        : term.toString(),
  );

/**
 * The `IArrayConstructor` interface defines a constructor for creating
 * `Frame` objects from an array of `Frame` objects and a `Context`.
 */
export interface IArrayConstructor {
  new (data: Array<Frame>, meta: Context): Frame;
}

/** A term's text, or `$!.recursion-limit` when printing it exhausts the host stack. */
const renderTerm = (render: () => string): string => {
  try {
    return render();
  } catch (error) {
    if (isStackOverflow(error)) return "$!.recursion-limit";
    throw error;
  }
};

const stripLastComma = (result: Array<string>): Array<string> => {
  if (!result || result.length < 1) {
    return result;
  }
  const n = result.length - 1;
  const last = result[n];
  const n_last = last.length - 1;
  if (last[n_last] === ",") {
    result[n] = last.substring(0, n_last);
  }
  return result;
};

/**
 * A frame built from an ordered list of terms, its data plane, beside its
 * properties: the base of aggregates, groups, schemas and parsed expressions.
 */
export class FrameList extends Frame {
  /** A list holding `data` as its terms and `meta` as its properties. */
  constructor(protected data: Array<Frame>, meta: Context = NilContext) {
    super(meta);
  }

  /** A list begins with `(`. */
  public override string_open(): string {
    return Frame.BEGIN_EXPR;
  }

  /** A list ends with `)`. */
  public override string_close(): string {
    return Frame.END_EXPR;
  }

  /**
   * Each printed term with its separator: `;` after a statement and `,` after
   * anything else.
   */
  public toStringDataArray(): Array<string> {
    // A declared parent prints from the field, where its declaration was
    // written or else first, however it was set (spec a25/11, R1-5). A class
    // the runtime attached, such as a Denum's, does not print (a25/13, R1-5a).
    const parent = this.hasDeclaredParent() && !isRuntimeClass(this.parent)
      ? `.^ ${renderNested(this.parent, () => this.parent.toString())};`
      : undefined;
    const result = this.data.map((obj) => this.termString(obj));
    if (parent) result.unshift(parent);
    return result;
  }

  /** One term as this list prints it, with its separator. */
  private termString(obj: Frame): string {
    const sep = (obj.is.statement) ? ";" : ",";
    // A source aggregate prints as it was written: each statement bare,
    // with a tight expression nested in it parenthesised (spec a16). A
    // value's terms print as themselves.
    const text = this.is.source === true && obj.isPlainExpression()
      ? obj.asArray().map(renderSourceTerm).join(" ")
      : renderNested(obj, () => obj.toString());
    return text + sep;
  }

  /**
   * Properties first, then elements, which is the order iteration uses too.
   *
   * Print order and the order the doubled operators walk a value are one order,
   * so a reader who has seen either has seen both.
   */
  public toStringArray(): string[] {
    const elements = stripLastComma(this.toStringDataArray());
    if (this.meta_length() > 0) {
      return [this.meta_string(), ...elements];
    }
    return elements;
  }

  /** Whether the data plane holds no terms. */
  public isEmpty(): boolean {
    return (this.data.length === 0);
  }

  /** The printed form: `toStringArray()` between the list's brackets. */
  public override toString(): string {
    return this.string_open() + this.toStringArray().join(" ") +
      this.string_close();
  }

  /**
   * One level of this list, with a term the host cannot print replaced by
   * `$!.recursion-limit`. Deeper terms are not walked again, so display itself
   * cannot overflow.
   */
  protected override renderOverflow(): string {
    const parts: string[] = [];
    if (this.meta_length() > 0) {
      parts.push(renderTerm(() => this.meta_string()));
    }
    for (const term of this.data) {
      const sep = term.is.statement ? ";" : ",";
      const text = this.is.source === true && term.isPlainExpression()
        ? renderTerm(() =>
          term.asArray().map((item) => item.toString()).join(" ")
        )
        : renderTerm(() => renderNested(term, () => term.toString()));
      parts.push(text + sep);
    }
    return this.string_open() + stripLastComma(parts).join(" ") +
      this.string_close();
  }

  /** The data plane as data equality reads it: each term's `dataString`. */
  public override dataString(): string {
    return this.string_open() +
      this.data.map((item) => renderNested(item, () => item.dataString()))
        .join(",") +
      this.string_close();
  }

  /** The data plane itself, not a copy: every term, in order. */
  public override asArray(): Array<Frame> {
    return this.data;
  }

  /**
   * A list written in a body evaluates its terms where it stands, so it writes
   * what they write (spec a25/25b §7).
   */
  public override writesIn(
    _statement: readonly Frame[],
    _at: number,
    declared: Set<string>,
  ): boolean {
    return Frame.writesAmong(this.elements(), declared);
  }

  /**
   * The elements, which are the terms that answered a value of their own.
   *
   * A statement answers nothing, so it is not an element; a declaration
   * answers its value, so an unterminated one is (spec a25/24f). That is what
   * makes properties and elements two planes rather than one list with
   * configuration mixed into it, and it is why a value written with only
   * terminated declarations has nothing to iterate.
   */
  public override elements(): Array<Frame> {
    if (this.is.source === true && FrameList.walkSource) {
      return FrameList.walkSource(this.data);
    }
    return this.data.filter((item) => this.isElement(item)).map((item) =>
      item.walked()
    );
  }

  /**
   * How a source aggregate walks: as a closure body does, its statements'
   * atoms with `;` and `,` kept (spec a16). Installed by `frame-expr.ts`,
   * which this module cannot import without closing a cycle.
   */
  public static walkSource?: (terms: readonly Frame[]) => Frame[];
  /**
   * How a size operator walks a source aggregate: the same words as
   * `walkSource`, without recording scope sites or binding names. Also
   * installed by `frame-expr.ts`.
   */
  public static sizeSource?: (terms: readonly Frame[]) => Frame[] | Frame;

  /** Quantity walks must not record evaluation sites or bind source words. */
  protected sizeElements(): Frame[] | Frame {
    return this.is.source === true && FrameList.sizeSource
      ? FrameList.sizeSource(this.data)
      : this.countedElements();
  }

  /**
   * The elements a size operator counts: `elements()`, unless a kind can
   * count them more cheaply, as a closure does without its scope (a17).
   */
  protected countedElements(): Array<Frame> {
    return this.elements();
  }

  /** Whether this term is one of the elements, as `elements()` reads them. */
  protected isElement(term: Frame): boolean {
    return term.is.statement !== true;
  }

  /**
   * Immediate count is unchanged; Size and the raw Denum's loads share native
   * child sizes.
   */
  public override sizeFor(key: string): Frame {
    const failure = this.observationError();
    if (failure && Frame.SIZE_OPERATORS.includes(key)) return failure;
    if (key === Frame.kCOUNT) {
      const elements = this.sizeElements();
      return elements instanceof Frame
        ? elements
        : new FrameCount(BigInt(elements.length));
    }
    return super.sizeFor(key);
  }

  /**
   * The same branch boundary is used by Size and native path readings. Both
   * callers, `nativeSize` and the weighted-path walk, have already refused an
   * observation error.
   */
  public override nativeSizeShape(): bigint | Frame[] | Frame {
    const elements = this.sizeElements();
    return elements instanceof Frame || elements.length > 0 ? elements : 1n;
  }

  /** Empty aggregates retain one terminal; shared descendants count per occurrence. */
  public override nativeSize(path: Set<Frame>): bigint | Frame {
    const failure = this.observationError();
    if (failure) return failure;
    if (path.has(this)) return Frame.error("$!.cyclic-aggregate .##");
    path.add(this);
    try {
      const shape = this.nativeSizeShape();
      if (!Array.isArray(shape)) return shape;
      let size = 0n;
      for (const element of shape) {
        const below = element.referent().nativeSize(path);
        if (typeof below !== "bigint") return below;
        size += below;
      }
      return size;
    } finally {
      path.delete(this);
    }
  }

  /**
   * `n x` for an aggregate concatenates (v0.22.0). The answer is a fresh
   * aggregate of x's kind holding the terms x keeps once, its properties and
   * statements, followed by the terms it repeats, its elements, n times in
   * order. The repeated terms are shared, as a collect shares what it
   * collects, so each keeps its identity. x itself is never answered or
   * written, so repeating a value builds no cycle. Properties stay once, as a
   * reduce keeps only its receiver's: `[3, 4] | xs` concatenates into a copy
   * of `xs`.
   *
   * An aggregate that declares its own application (#375) answers none, so
   * repetition runs that application, as before. No application is performed
   * here, so the answer is bounded by its size, at `REPETITION_ELEMENT_LIMIT`
   * repeated terms, and refused with the error repeated text uses.
   */
  public override repetitionFor(count: bigint): Frame | undefined {
    if (this.applicationMethod() !== undefined) return undefined;
    const repeated = this.data.filter((term) => this.repeatsTerm(term));
    if (BigInt(repeated.length) * count > REPETITION_ELEMENT_LIMIT) {
      return Frame.error(`$!.repetition-size ${REPETITION_ELEMENT_LIMIT}`);
    }
    const result = this.copy();
    const terms = result.data.filter((term) => !result.repeatsTerm(term));
    // Within the limit, the loop runs at most that many times, and an
    // aggregate with nothing to repeat skips it however large the count is.
    const times = repeated.length === 0 ? 0 : Number(count);
    for (let time = 0; time < times; time += 1) {
      for (const term of repeated) terms.push(term);
    }
    result.adoptData(terms);
    return result.finishRepetition();
  }

  /**
   * Whether repetition repeats this term, rather than keeping it once. An
   * aggregate repeats its elements and keeps its properties and statements
   * once, as a reduce into it would.
   */
  protected repeatsTerm(term: Frame): boolean {
    return this.isElement(term);
  }

  /**
   * What a repetition answers once its terms are in place: this aggregate,
   * unless its kind has no value of that shape.
   */
  protected finishRepetition(): Frame {
    return this;
  }

  /** The number of terms in the data plane. */
  public size(): number {
    return this.data.length;
  }

  /**
   * The name each term declared as it was evaluated, aligned with the data
   * plane, when this list was evaluated from source (spec a25/25c §3). A
   * declaration answers its value, so `(.a, .b 2)` holds `.a` and `2`; this is
   * how a signature still knows that `2` is `b`'s, in the position it was
   * written. Undefined once the terms are replaced by anything else.
   */
  protected declaredNames?: readonly (string | undefined)[];

  /** The name the term at `index` declared, if it declared one. */
  public declaredNameAt(index: number): string | undefined {
    return this.declaredNames?.[index];
  }

  /**
   * The elements a call fills a signature's names from, in order: every
   * element but one that declared a name, which gives that name by name, so
   * `(1, .b 2)` gives `1` by position and `b` by name (spec a25/25c §3).
   */
  public positionalElements(): Frame[] {
    return this.data.filter((term, index) =>
      this.isElement(term) && this.declaredNameAt(index) === undefined
    ).map((term) => term.walked());
  }

  /** A held copy copies its elements as well as its members. */
  protected override copyMembers(seen: Map<Frame, Frame>): void {
    super.copyMembers(seen);
    this.data = this.data.map((term) => term.heldCopy(seen));
  }

  /** The plumbing copy, holding the same terms. */
  public override copy(): this {
    const clone = super.copy();
    clone.adoptData([...this.data]);
    clone.declaredNames = this.declaredNames;
    return clone;
  }

  /**
   * Replaces the whole data plane. The one assignment point, so an aggregate
   * can observe the elements it stops and starts holding (`FrameArray`).
   */
  protected adoptData(data: Array<Frame>): void {
    this.data = data;
    this.declaredNames = undefined;
  }

  /**
   * Evaluates `terms` in `scope`, declaring into `target`, and notes the name
   * each one declared there: a key it added, or one whose value it replaced.
   * A schema declaration, `.n <s>`, declares `n`.
   */
  protected static evaluateDeclaring(
    terms: readonly Frame[],
    scope: EvaluationScope,
    target: FrameList,
  ): { answers: Frame[]; names: (string | undefined)[] } {
    const names: (string | undefined)[] = [];
    const answers = terms.map((term) => {
      const before = new Map<string, Frame>(
        target.meta_pairs().map(([key, value]) => [key, value]),
      );
      const answer = term.in(scope);
      const written = target.meta_pairs().find(([key, value]) =>
        before.get(key) !== value
      )?.[0];
      names.push(written?.endsWith(".<>") ? written.slice(0, -3) : written);
      return answer;
    });
    return { answers, names };
  }

  /**
   * Holds what `evaluateDeclaring` answered, without the statements that answered
   * nothing, and the names the kept terms declared.
   */
  protected adoptAnswered(
    answers: readonly Frame[],
    names: readonly (string | undefined)[],
  ): void {
    const kept = answers.map((_, index) => index).filter((index) =>
      !FrameList.answersNothing(answers[index])
    );
    this.adoptData(kept.map((index) => answers[index].forBinding()));
    this.declaredNames = kept.map((index) => names[index]);
  }

  /** Evaluate source items with an explicit innermost declaration target. */
  protected array_eval(
    input: EvaluationInput,
    out: FrameList = this,
  ): { answers: Frame[]; names: (string | undefined)[] } {
    const scope = EvaluationScope.from(input).withWriteTarget(
      out,
      "construction",
    );
    return FrameList.evaluateDeclaring(this.data, scope, out);
  }

  /**
   * Whether `term` is what a successful statement left behind: a wrapper that
   * records the terminator, and holds a value nothing may read (#635).
   *
   * A failed statement still answers its failure, so it is not nothing.
   */
  public static answersNothing(term: Frame): boolean {
    return term.is.statement === true && term.is.error !== true;
  }
}
