import { Frame } from "./frame.ts";
import { FrameAtom } from "./frame-atom.ts";
import { FrameNote } from "./frame-note.ts";
import { FrameOnward } from "./frame-onward.ts";
import { FrameOperator, FrameSymbol } from "./frame-symbol.ts";
import type { ISourced } from "./meta-frame.ts";
import { NilContext } from "./context.ts";
import { type EvaluationInput, EvaluationScope } from "./evaluation-scope.ts";
import { completeAtEnd, includeOrReserve } from "./atom-syntax.ts";
import { authorizedReceiverWriteTarget } from "./bound-method.ts";
import {
  type AtomSyntax,
  ScanDisposition,
  type ScanResult,
  type SigilStart,
} from "../scan.ts";

/**
 * Inside a name, `#` is an operator character like `%`. Elsewhere it opens a
 * comment, but after the dot it spells the size operators, such as `.#`,
 * `.###`, so it joins the run. A spelling such as `.#%` is then one name, which nothing
 * binds.
 */
const isOperatorChar = (char: string): boolean =>
  char === Frame.kCOUNT || FrameOperator.Accepts(char);

/** A name accepts identifier and operator characters alike. */
const includes = (char: string): boolean =>
  FrameSymbol.SYMBOL_CHAR.test(char) || isOperatorChar(char);

/** A name continues while its spelling stays one kind of identifier. */
const recognizeName = (symbol: Frame, source = ""): ScanResult => {
  const char = symbol.toString();
  // The selecting dot plus any immediately repeated dots form one name, `.`
  // or `..`. Once a run has started, its first non-dot belongs to the next
  // atom.
  if (char === "." && (source === "" || /^\.+$/.test(source))) {
    return { disposition: ScanDisposition.Consume };
  }
  if (source.startsWith(".")) {
    return { disposition: ScanDisposition.CompleteRedispatch };
  }
  // Reserve observation spellings and leave a following schema closer alone.
  // The caret inside .<^> is not an effect suffix.
  if (
    source === "<>" || source === "<^>" ||
    (source.endsWith("^") && source !== "<^")
  ) {
    return { disposition: ScanDisposition.CompleteRedispatch };
  }
  // `.^` needs no rule of its own: `^` is an operator character, so it is
  // consumed and completed like any other name.
  if (!includes(char)) {
    // A bare `.` or an operator spelling ends at a boundary, so only an
    // identifier body reserves the anchor that would abut it.
    return includeOrReserve(char, false, `${FrameName.NAME_BEGIN}${source}`);
  }
  if (source.length === 0) {
    return { disposition: ScanDisposition.Consume };
  }

  // An operator run is never split: `.%%%%`, `.##%%%%` and `.#####` are each
  // one name, bound or not. An identifier ends where the kind changes, so
  // `.foo#bar#` is `.foo` before a comment.
  const startsWithOperator = isOperatorChar(source[0]);
  const continuesIdentifier = char[0] === "-" && !startsWithOperator;
  const sameKind = isOperatorChar(char[0]) === startsWithOperator;
  return {
    disposition: continuesIdentifier || sameKind
      ? ScanDisposition.Consume
      : ScanDisposition.CompleteRedispatch,
  };
};

export class FrameName extends FrameAtom implements ISourced {
  public override isName(): this is FrameName {
    return true;
  }

  public static readonly NAME_BEGIN = ".";
  /** The spelling that declares a parent, as `.^ base`. */
  public static readonly PARENT_DECLARATION = "^";
  public static readonly SIGIL_STARTS = [
    { key: FrameName.NAME_BEGIN, mode: "atom" },
  ] as const satisfies readonly SigilStart[];

  public static readonly SYNTAX: AtomSyntax = {
    NAME: "FrameName",
    SIGIL_STARTS: FrameName.SIGIL_STARTS,
    recognize: recognizeName,
    finish: completeAtEnd,
    fromSource: (source: string): Frame => new FrameName(source),
  };

  public source: string;
  protected data: FrameSymbol;

  constructor(source: string, meta = NilContext) {
    super(meta);
    this.data = FrameSymbol.for(source);
    this.source = source;
  }

  /** Resolves parameter reads or declarations through their named roles. */
  public override in(input: EvaluationInput = []): Frame {
    const scope = EvaluationScope.from(input);
    // A run of dots is a name of its own. Each means something only in a
    // closure that a name found, and names nothing anywhere else (#601).
    if (/^\.*$/.test(this.source)) {
      const state = scope.receiverState;
      // `.` is the first name of a path through the frame the closure runs
      // on (spec a21/19).
      if (this.source === "" && state) {
        return FrameSymbol.receiverName(state, scope);
      }
      // `..` goes on looking from the place after the one the closure was
      // found in (#677). A longer run is refused.
      if (this.source === "." && state?.place !== undefined) {
        return new FrameOnward(state, state.place);
      }

      return FrameNote.key(this.toString(), this);
    }

    // Construction declares the new aggregate's parent. Method-position `.^`
    // instead re-parents the exact original-or-copy target authorized by the
    // bound method's declared effect and receiver handle mutability.
    if (
      this.source === FrameName.PARENT_DECLARATION &&
      scope.writeTargetRole !== "construction"
    ) {
      if (!scope.receiverState) {
        return FrameSymbol.parentName(
          scope.writeTarget,
          scope,
          `$!.parent-not-declarable .${this.source}`,
        );
      }
      const target = authorizedReceiverWriteTarget(scope.receiverState);
      if (!target) {
        return FrameSymbol.parentName(
          scope.writeTarget,
          scope,
          `$!.method-not-mutating .${this.source}`,
        );
      }
      return this.data.setter(target);
    }
    return this.data.setter(scope.writeTarget, scope);
  }

  /**
   * A name spelled as an operator is that operator after a value, as the
   * name it reads as is (#674), so terms that touch it are its operand.
   */
  public override operatesOn(left: Frame): boolean {
    return FrameSymbol.namesOperatorAfter(left, this.source);
  }

  public override spelledBare(): Frame {
    return this.operatesOn(Frame.nil) ? new FrameOperator(this.source) : this;
  }

  public override string_prefix(): string {
    return FrameName.NAME_BEGIN;
  }

  protected override toData(): FrameSymbol {
    return this.data;
  }
}
