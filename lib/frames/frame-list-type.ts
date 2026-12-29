import { Frame } from "./frame.ts";
import {
  type FrameMatcher,
  matchFailure,
  type MatchResult,
  matchSuccess,
} from "./frame-match.ts";
import { FrameList } from "./frame-list.ts";
import { inquiry } from "./inquiry.ts";
import { admits } from "./schema-matcher.ts";
import { subjectOf } from "./error-subject.ts";

/**
 * `[T]` in a schema, where `T` is a schema or a test: the type of a list of any
 * length whose every element `T` admits, and which has nothing but elements
 * (spec a31/18, a31/19). `FrameArray.asTypeTerm`
 * makes it.
 */
export class FrameListType extends Frame implements FrameMatcher {
  /** @param element What every element must be admitted by. */
  public constructor(public readonly element: Frame) {
    super();
  }

  /** It says what an element is, and lists no value of its own. */
  public override asArray(): Frame[] {
    return [];
  }

  public match(value: Frame): MatchResult {
    const open = inquiry()?.admits(this, value);
    if (open === true) return matchSuccess(value);
    const refusal = (): Frame =>
      Frame.error(`$!.type-error ${subjectOf(this)} ${subjectOf(value)}`);
    const list = value.referent();
    // kind test: only an array is a list of elements. Bits and text hand out
    // pieces of themselves. One with members or a parent is an object, which
    // is more than its elements (spec a31/19).
    if (
      open === false || !(list instanceof FrameList) ||
      list.string_open() !== "[" || list.meta_length() > 0 ||
      list.hasDeclaredParent()
    ) return matchFailure(refusal());
    for (const element of list.elements()) {
      const answer = admits(this.element, element, this);
      if (!answer.admitted) return matchFailure(answer.reason ?? refusal());
    }
    return matchSuccess(value);
  }

  public override apply(argument: Frame): Frame {
    const result = this.match(argument);
    return result.matched ? result.evidence : result.error;
  }

  public override toString(): string {
    return `[${this.element}]`;
  }

  public override dataString(): string {
    return this.toString();
  }
}
