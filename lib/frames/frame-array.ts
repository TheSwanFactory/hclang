import {
  type DeclaredApplication,
  Frame,
  propagatedRecursionLimit,
} from "./frame.ts";
import { BoundMethod } from "./bound-method.ts";
import { guardWrite } from "./write-guard.ts";
import { methodEffect } from "./effect-marker.ts";
import { FrameExpr } from "./frame-expr.ts";
import { FrameHandle } from "./frame-handle.ts";
import type { FrameLazy } from "./frame-lazy.ts";
import { FrameList } from "./frame-list.ts";
import { FrameListType } from "./frame-list-type.ts";
import { isFrameMatcher } from "./frame-match.ts";
import { schemaPredicateOf } from "./schema-matcher.ts";
import { NilContext } from "./context.ts";
import type { EvaluationInput } from "./evaluation-scope.ts";
import type { SigilStart } from "../scan.ts";
import { isStackOverflow } from "./stack-overflow.ts";
import {
  applicationDeclaredBy,
  applyDeclared,
  observationDeclaredBy,
  operatorDeclaredBy,
  oppositeDeclaredBy,
  signRuleDeclaredBy,
  textDeclaredBy,
} from "./declared-protocol.ts";

/** Where a member comparison stops the walk: an error, or inequality. */
function compared(result: Frame): Frame | undefined {
  if (result === Frame.all) return undefined;
  return result.is.error ? result : Frame.nil;
}

/**
 * An aggregate, written `[...]`: properties and elements in one value.
 *
 * Applying a value to an aggregate collects it, unless the aggregate declares
 * its own application. `evaluate` answers one, holding a source unit's results
 * and top-level declarations.
 */
export class FrameArray extends FrameList {
  /** The character that opens an aggregate. */
  public static readonly BEGIN_ARRAY = "[";
  /** The character that closes an aggregate. */
  public static readonly END_ARRAY = "]";
  /** How the lexer recognizes an aggregate: `[` opens one and `]` closes it. */
  public static readonly SIGIL_STARTS = [
    { key: FrameArray.BEGIN_ARRAY, mode: "push" },
    { key: FrameArray.END_ARRAY, mode: "pop" },
  ] as const satisfies readonly SigilStart[];

  /** An aggregate holding `data` as its terms and `meta` as its properties. */
  constructor(data: Array<Frame>, meta = NilContext) {
    super(data, meta);
  }

  /**
   * Assigning the element plane whole releases the elements held before and
   * holds the new ones, element i under the key `i`.
   */
  /** An aggregate begins with `[`. */
  public override string_open(): string {
    return FrameArray.BEGIN_ARRAY;
  }

  /** An aggregate ends with `]`. */
  public override string_close(): string {
    return FrameArray.END_ARRAY;
  }

  /**
   * Evaluates this literal's terms in `input` into a fresh aggregate, which
   * keeps the declared parent and accepts declarations while it is built. A
   * refusal that leaves it ill-formed is the answer instead (`illFormed`).
   */
  public override in(input: EvaluationInput = []): Frame {
    try {
      const result = new FrameArray([...this.data], this.meta_copy());
      // A declared parent is carried in its own field, so propagation is a copy
      // of that field rather than a flag dance over the lexical pointer.
      if (this.hasDeclaredParent()) {
        result.parent = this.parent;
      }
      // An aggregate accepts declarations while it is under construction, and
      // says so rather than leaving a name to infer it from the context stack.
      // The mark is scoped to that construction: once built, the aggregate is a
      // value, so appearing in a later context stack (as a method receiver, say)
      // does not make it absorb declarations.
      result.declares = true;
      try {
        const answers = this.array_eval(input, result);
        // A nest deeper than the host stack did not finish. Answer that error
        // rather than an array with a hole where the rest of the nest was.
        const limit = propagatedRecursionLimit(answers);
        if (limit) return limit;
        result.adoptAnswered(answers);
      } finally {
        result.declares = false;
      }
      return FrameArray.illFormed(result.data) ?? result;
    } catch (error) {
      if (isStackOverflow(error)) return Frame.recursionLimit();
      throw error;
    }
  }

  /**
   * The refusal that stopped this literal from being a well-formed value.
   *
   * Narrow on purpose. An aggregate whose element is an error is an ordinary
   * value — that is exactly what a collected refusal looks like, and what keeps
   * `'./nope.txt' | []` an array rather than a bare error — and a refused write
   * leaves a value a caller can still inspect, with that one write undone. Only
   * a declaration whose key collides with the addresses this aggregate itself
   * assigns makes the value unbuildable, so only that one is promoted.
   */
  private static illFormed(terms: readonly Frame[]): Frame | undefined {
    for (const term of terms) {
      const value = FrameExpr.answeredValue(term);
      if (value.is.addressTaken === true) return value;
    }
    return undefined;
  }

  /** Aggregates own identity, so `===` compares them by reference. */
  public override ownsIdentity(): boolean {
    return true;
  }

  /**
   * An immutable handle on this aggregate, as a name reads it: applying it
   * collects onto a copy and its mutating methods answer functional updates.
   */
  public override readOnly(): Frame {
    return new FrameHandle(this, false);
  }

  /**
   * `=` compares the complete view, the same one `&&` iterates: visible
   * properties in declaration order, then elements by index, each by `=`.
   * Spelling, private fields, the declared parent, and ids are not the value.
   */
  public override equals(other: Frame): Frame {
    try {
      return this.sameMembers(other, (left, right) => left.equals(right));
    } catch (error) {
      if (isStackOverflow(error)) return Frame.recursionLimit();
      throw error;
    }
  }

  /** `==` is the same walk with `==` at every node. */
  public override typeEquals(other: Frame): Frame {
    try {
      return this.sameMembers(other, (left, right) => left.typeEquals(right));
    } catch (error) {
      if (isStackOverflow(error)) return Frame.recursionLimit();
      throw error;
    }
  }

  /** Pairs under comparison, so a frame reachable from itself terminates. */
  private static readonly comparing = new Map<Frame, Set<Frame>>();

  /**
   * Compares this aggregate with `other` by `same` at every member: the
   * visible properties in order, then the elements by index. Aggregates of
   * different classes differ, and a pair already under comparison counts as
   * equal, so a cycle terminates.
   */
  private sameMembers(
    other: Frame,
    same: (left: Frame, right: Frame) => Frame,
  ): Frame {
    const right = other.referent();
    if (right === this) return Frame.all;
    if (right.valueType() !== this.valueType()) return Frame.nil;

    const inProgress = FrameArray.comparing.get(this) ?? new Set<Frame>();
    if (inProgress.has(right)) return Frame.all;
    inProgress.add(right);
    FrameArray.comparing.set(this, inProgress);
    try {
      const keys = this.visibleKeys();
      const rightKeys = right.visibleKeys();
      if (
        keys.length !== rightKeys.length ||
        keys.some((key, index) => key !== rightKeys[index])
      ) return Frame.nil;
      for (const key of keys) {
        const property = compared(
          same(this.get_here(key), right.get_here(key)),
        );
        if (property) return property;
      }
      const elements = this.elements();
      const rightElements = right.elements();
      if (elements.length !== rightElements.length) return Frame.nil;
      for (let index = 0; index < elements.length; index++) {
        const element = compared(same(elements[index], rightElements[index]));
        if (element) return element;
      }
      return Frame.all;
    } finally {
      inProgress.delete(right);
      if (inProgress.size === 0) FrameArray.comparing.delete(this);
    }
  }

  /** An index key names an element, so a write's copy can be put there. */
  protected override installElement(
    key: string,
    member: Frame,
    copy: Frame,
  ): boolean {
    if (!Frame.isIndexKey(key)) return false;
    const index = this.dataIndex(Number(key));
    if (index < 0 || this.data[index] !== member) return false;
    this.data[index] = copy;
    return true;
  }

  /** An element is a slot too, under its index. */
  public override holdsAt(key: string, member: Frame): boolean {
    return super.holdsAt(key, member) ||
      (Frame.isIndexKey(key) &&
        this.data[this.dataIndex(Number(key))] === member);
  }

  /** Where the element at `position` is in the terms, or -1. */
  private dataIndex(position: number): number {
    let seen = -1;
    return this.data.findIndex((item) =>
      this.isElement(item) && ++seen === position
    );
  }

  /**
   * Writes the element at `position` as one write to this aggregate. The
   * position one past the last element appends, and a position further out
   * answers false and writes nothing (spec a21/14).
   */
  public writeElement(position: number, value: Frame): boolean {
    const index = this.dataIndex(position);
    if (index < 0) {
      const count = this.data.filter((item) => this.isElement(item)).length;
      if (position !== count) return false;
      this.collect(value);
      return true;
    }
    guardWrite(this);
    this.data[index] = value;
    value.noteBound();
    return true;
  }

  /**
   * An aggregate collects, which is what makes applying to one a push, unless
   * it declares its own application. A declared application is an operation,
   * so a refusal applied to one stays a refusal rather than being held.
   */
  public override collects(): boolean {
    return this.applicationMethod() === undefined;
  }

  /**
   * The method this aggregate declares as its own application, `apply_` or
   * `apply`, on itself or a declared parent (#375, `applicationDeclaredBy`).
   *
   * @ignore
   */
  public override applicationMethod(): DeclaredApplication | undefined {
    return applicationDeclaredBy(this);
  }

  /**
   * What this aggregate holds under the operator `key`: a closure bound to it
   * as the left operand, or the value it holds there, or undefined when it
   * holds nothing (015.02, #674, `operatorDeclaredBy`).
   *
   * @ignore
   */
  public override declaredOperator(key: string): Frame | undefined {
    return operatorDeclaredBy(this, key);
  }

  /**
   * What this aggregate answers to `.!`: the member `!` it declares, or
   * undefined when it declares none (`oppositeDeclaredBy`).
   *
   * @ignore
   */
  public override opposite(): Frame | undefined {
    return oppositeDeclaredBy(this) ?? (this.denies() ? Frame.all : undefined);
  }

  /** A list that holds nothing, and declares nothing, is a no. */
  public override denies(): boolean {
    return this.data.length === 0 && this.meta_length() === 0 &&
      !this.hasDeclaredParent();
  }

  /**
   * In a type, a list that holds one type or one test is the type of a list of
   * any length, `<[T]>` (spec a31/18). Any other list is the value it is.
   */
  public override asTypeTerm(): Frame {
    if (this.meta_length() > 0 || this.hasDeclaredParent()) return this;
    const elements = this.elements();
    if (elements.length !== 1) return this;
    const element = elements[0].referent();
    return isFrameMatcher(element) || schemaPredicateOf(element)
      ? new FrameListType(element)
      : this;
  }

  /**
   * What this aggregate contributes when text receives it (#398): the answer
   * of the `toText` method it declares (`textDeclaredBy`), or else itself, so
   * text takes its spelling.
   */
  public override toText(): Frame {
    return textDeclaredBy(this) ?? this;
  }

  /** A declared Count or Size first; the list's own rule otherwise. */
  public override sizeFor(key: string): Frame {
    const failure = this.observationError();
    if (failure && Frame.OBSERVERS.includes(key)) return failure;
    if (key === "####") {
      const ranked = Frame.diaphoric?.(this);
      if (ranked !== undefined) return ranked;
    }
    return observationDeclaredBy(this, key) ?? super.sizeFor(key);
  }

  /**
   * The answer of a closure this aggregate declares under `.*-`
   * (`signRuleDeclaredBy`).
   *
   * @ignore
   */
  public override declaredReading(key: string): Frame | undefined {
    return key === Frame.kSIGN_RULE ? signRuleDeclaredBy(this) : undefined;
  }

  /** The list's own rule, past a size this aggregate declares (#685). */
  public override ownSizeFor(key: string): Frame {
    if (key !== Frame.kLEAVES) return super.sizeFor(key);
    const size = this.nativeSize(new Set(), () => super.nativeSizeShape());
    return typeof size === "bigint" ? Frame.count(size) : size;
  }

  /**
   * A declared Size is also what this aggregate contributes inside another,
   * so `[d, d].##` adds the declared Sizes rather than one terminal for each.
   */
  public override nativeSizeShape(): bigint | Frame[] | Frame {
    const failure = this.observationError();
    if (failure) return failure;
    const declared = observationDeclaredBy(this, Frame.kLEAVES);
    if (declared === undefined) {
      return super.nativeSizeShape();
    }
    // A declaration answers a Count, or the refusal of what was no count.
    return declared.countValue() ?? declared;
  }

  /**
   * A fresh aggregate holding the same elements. Only the outer aggregate is
   * new: the elements are shared, so collecting reuses them rather than
   * copying, and `===` still finds each one.
   */
  public override collectingCopy(): FrameArray {
    return this.copy();
  }

  /**
   * Runs the application this aggregate declares, if any, on `argument`
   * (`applyDeclared`), and otherwise collects `argument`.
   */
  public override apply(argument: Frame, _parameter: Frame): Frame {
    const declared = this.applicationMethod();
    if (declared) {
      // A value applied to a type is cast to it (spec a34). A list that
      // collects holds a type as it holds anything else.
      const cast = argument.referent().castOfDeclared(this);
      if (cast !== undefined) return cast;
      const bound = new BoundMethod(
        declared.method as FrameLazy,
        this,
        true,
        methodEffect(declared.key),
        undefined,
        declared.place,
      );
      return applyDeclared(bound, argument, this);
    }
    return this.collect(argument);
  }

  /** Pushes a non-nil value, whatever application this aggregate declares. */
  public override collect(
    value: Frame,
    _context: Frame = Frame.nil,
  ): FrameArray {
    if (!value.is.void) {
      guardWrite(this);
      this.data.push(value);
      value.noteBound();
    }
    return this;
  }

  /**
   * The number of terms in the data plane, statements and declaration echoes
   * included. `elements()` answers the elements alone.
   */
  public length(): number {
    return this.data.length;
  }

  /** Empties the data plane, as one write to this aggregate. */
  public reset(): void {
    guardWrite(this);
    this.adoptData([]);
  }
}

Frame.no = () => new FrameArray([]);
