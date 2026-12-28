import { Frame } from "./frame.ts";
import {
  type FrameMatcher,
  matchFailure,
  type MatchResult,
  matchSuccess,
} from "./frame-match.ts";
import { inquiry, Unsettled } from "./inquiry.ts";
import { subjectOf } from "./error-subject.ts";

/**
 * `^ C`: the type of whatever has `C` as its immediate parent, so `<^C>` is
 * what the constructor `C` makes when it writes `.^ C` in its body (spec
 * a31/18). It tests the parent alone. It is not a contract about behaviour: a
 * value may name any parent and answer as it likes.
 */
export class FrameParentType extends Frame implements FrameMatcher {
  /** @param maker The parent a value must have. */
  public constructor(public readonly maker: Frame) {
    super();
  }

  public match(value: Frame): MatchResult {
    const referent = value.referent();
    if (inquiry()?.standsIn(referent)) {
      const admitted = inquiry()!.admits(this, referent);
      if (admitted === undefined) throw new Unsettled("its parent");
      if (admitted) return matchSuccess(value);
    } else if (
      referent.hasDeclaredParent() &&
      referent.parent.referent().identical(this.maker) === Frame.all
    ) {
      return matchSuccess(value);
    }
    return matchFailure(
      Frame.error(`$!.type-error ${subjectOf(this)} ${subjectOf(value)}`),
    );
  }

  public override apply(argument: Frame): Frame {
    const result = this.match(argument);
    return result.matched ? result.evidence : result.error;
  }

  public override toString(): string {
    return `^ ${this.maker}`;
  }

  public override dataString(): string {
    return this.toString();
  }
}
