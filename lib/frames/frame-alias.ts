import { Frame } from "./frame.ts";
import { FrameAtom } from "./frame-atom.ts";
import { FrameNote } from "./frame-note.ts";
import { FrameArray } from "./frame-array.ts";
import { FrameHandle } from "./frame-handle.ts";
import { FrameLazy } from "./frame-lazy.ts";
import { FrameOperator, FrameSymbol } from "./frame-symbol.ts";
import { NilContext } from "./context.ts";
import {
  type EvaluationInput,
  EvaluationScope,
  isReadOnlyLookup,
  isResumedLookup,
} from "./evaluation-scope.ts";
import { completeAtEnd, includeOrReserve } from "./atom-syntax.ts";
import { authorizedReceiverWriteTarget } from "./bound-method.ts";
import {
  type AtomSyntax,
  ScanDisposition,
  type ScanResult,
  type SigilStart,
} from "../scan.ts";
import type { ReceiverState } from "./bound-method.ts";

/**
 * After `@`, as after a dot, `#` is an operator character, so `@#` names the
 * Count as `.#` does. Elsewhere `#` opens a comment.
 */
const isOperatorChar = (char: string): boolean =>
  char === Frame.kCOUNT || FrameOperator.Accepts(char);

/**
 * An alias spells any name a dot can: an identifier, an element key or an
 * operator run. As for a dot name, the spelling stays one kind, so `@x+1` is
 * `@x` before an operator, and `@+1` is `@+` before a number.
 */
const recognizeAlias = (symbol: Frame, source = ""): ScanResult => {
  const char = symbol.toString();
  const identifier = FrameSymbol.SYMBOL_CHAR.test(char);
  if (!identifier && !isOperatorChar(char)) {
    return includeOrReserve(char, false, `${FrameAlias.ALIAS_BEGIN}${source}`);
  }
  if (source.length === 0) return { disposition: ScanDisposition.Consume };
  const startsWithOperator = isOperatorChar(source[0]);
  const continuesIdentifier = char === "-" && !startsWithOperator;
  const sameKind = (!identifier) === startsWithOperator;
  return {
    disposition: continuesIdentifier || sameKind
      ? ScanDisposition.Consume
      : ScanDisposition.CompleteRedispatch,
  };
};

/**
 * What `@name` evaluates to: the name, and the binding it stands for where it
 * was written (spec a21/15).
 *
 * An alias is a name, not a setter, and it is resolved when it is used. Given
 * a value, it finds the binding it stands for and writes it, and a name that
 * stands for none answers the failure then. Handed to a setter, it is a
 * value: `.k @x` stores the name, whether or not an `x` is bound. Applied by a
 * receiver it reads that member, `o @x`. Naming something is not writing it,
 * so an alias that is never given a value looks nothing up and fails nothing.
 */
export class AliasName extends FrameSymbol {
  /**
   * Finds the binding's setter, or why the alias stands for none. It runs
   * when a value arrives, so an alias that is only named reads nothing.
   */
  private readonly findSetter: () => Frame;

  constructor(key: string, findSetter: () => Frame) {
    super(key);
    this.findSetter = findSetter;
    this.is.address = true;
  }

  public override call(
    argument: Frame,
    parameter: Frame = Frame.nil,
    receiverState?: ReceiverState,
  ): Frame {
    const setter = this.findSetter();
    // A failure is the answer as it is: calling it would collect the value.
    return setter.isFailedResult()
      ? setter
      : setter.call(argument, parameter, receiverState);
  }

  public override string_prefix(): string {
    return FrameAlias.ALIAS_BEGIN;
  }
}

export class FrameAlias extends FrameAtom {
  public static override readonly TAG: string = "FrameAlias";
  public static readonly ALIAS_BEGIN = "@";
  public static readonly SIGIL_STARTS = [
    { key: FrameAlias.ALIAS_BEGIN, mode: "atom" },
  ] as const satisfies readonly SigilStart[];

  public static readonly SYNTAX: AtomSyntax = {
    NAME: "FrameAlias",
    SIGIL_STARTS: FrameAlias.SIGIL_STARTS,
    recognize: recognizeAlias,
    finish: completeAtEnd,
    fromSource: (source: string): Frame => new FrameAlias(source),
  };

  protected data: FrameSymbol;

  constructor(source: string, meta = NilContext) {
    super(meta);
    this.data = FrameSymbol.for(source);
  }

  /** The alias as a name, with the binding it stands for in this scope. */
  public override in(input: EvaluationInput = []): Frame {
    const scope = EvaluationScope.from(input);
    // A bare `@` names nothing, so there is no name to keep or to resolve.
    if (this.data.toString() === "") return FrameNote.key("", this);
    return new AliasName(
      this.data.toString(),
      () => this.bindingSetter(scope),
    );
  }

  /**
   * The setter of the binding this alias stands for in `scope`, or the
   * failure when it stands for none or may not write the one it found.
   */
  private bindingSetter(scope: EvaluationScope): Frame {
    const key = this.data.toString();
    const receiverState = scope.receiverState;
    const receiver = receiverState?.receiver;
    if (Frame.isIndexKey(key)) return this.elementSetter(key, receiverState);
    const origin = receiver ?? scope.closure ??
      scope.lookupFrames().find((context) => context instanceof FrameLazy) ??
      scope.argument;

    // Receiver and declared-parent hits are writes to object state, so they
    // require the method capability. A miss searches the method's own scope and
    // the scope it was written in, never the scope its receiver was read from
    // (#400) and never caller-owned argument or parameter values.
    const receiverFound = receiver
      ? this.find(receiver, key, origin, new Set(), false)
      : undefined;
    if (receiverFound instanceof Frame) {
      return receiverFound;
    }
    if (receiverFound) {
      if (!authorizedReceiverWriteTarget(receiverState)) {
        return Frame.error(`$!.method-not-mutating @${key}`);
      }
      return this.setterFor(receiverFound, key, receiverState?.copyOnWrite);
    }

    if (receiver) {
      const seen = new Set<Frame>();
      for (const context of scope.lookupFrames()) {
        if (
          context === scope.argument || context === scope.parameter ||
          context.referent() === receiver
        ) continue;
        const lexicalFound = this.find(context, key, origin, seen);
        if (lexicalFound instanceof Frame) return lexicalFound;
        if (lexicalFound) {
          return this.setterFor(lexicalFound, key, receiverState?.copyOnWrite);
        }
      }
      return FrameNote.key(key, this);
    }

    for (const context of scope.lookupFrames()) {
      const found = this.find(context, key, origin);
      if (found instanceof Frame) {
        return found;
      }
      if (found) {
        return this.setterFor(found, key, receiverState?.copyOnWrite);
      }
    }
    return FrameNote.key(key, this);
  }

  /**
   * The setter of the receiver's element `@0` stands for (spec a21/16).
   *
   * Only an aggregate has elements, and only a method has a receiver, so
   * anywhere else the key stands for nothing. An alias never creates, so a
   * position with no element stands for nothing either. Replacing one is a
   * write to object state, with the gates every receiver write has.
   */
  private elementSetter(key: string, state?: ReceiverState): Frame {
    const receiver = state?.receiver.referent();
    if (
      !(receiver instanceof FrameArray) ||
      Number(key) >= receiver.elements().length
    ) {
      return FrameNote.key(key, this);
    }
    if (!authorizedReceiverWriteTarget(state)) {
      return Frame.error(`$!.method-not-mutating @${key}`);
    }
    if (state?.copyOnWrite && !state.copyOnWrite.has(receiver)) {
      return Frame.error(`$!.copy-on-write-boundary .${key}`);
    }
    return FrameSymbol.for(key).elementSetter(receiver);
  }

  public override resolvesInScope(): boolean {
    return true;
  }

  public override string_prefix(): string {
    return FrameAlias.ALIAS_BEGIN;
  }

  protected override toData(): FrameSymbol {
    return this.data;
  }

  protected find(
    context: Frame,
    key: string,
    origin: Frame,
    seen: Set<Frame> = new Set(),
    followLexical = true,
    followInheritedLexical = followLexical,
  ): { out: Frame; key: string } | Frame | undefined {
    if (
      context === Frame.missing || context === undefined || seen.has(context)
    ) {
      return undefined;
    }
    seen.add(context);

    // A handle created by a read reaches its target and declared parents only:
    // neither the target's historical `up`, which belongs to neither this
    // receiver nor this invocation, nor the scope of the read (#400).
    if (context instanceof FrameHandle && context.readContextFrame()) {
      return this.find(context.unwrap(), key, origin, seen, false, true);
    }

    const binding = context.resolve_here(key, origin);
    if (binding?.value.is.error) {
      return binding.value;
    }
    if (binding) {
      return { out: context, key: binding.key };
    }
    const here = context.get_here(key, origin);
    if (!here.is.missing) {
      return { out: context, key };
    }

    if (context.hasDeclaredParent()) {
      const inherited = this.find(
        context.parent,
        key,
        origin,
        seen,
        followInheritedLexical,
        followInheritedLexical,
      );
      if (inherited) return inherited;
    }
    return followLexical
      ? this.find(context.up, key, origin, seen, followLexical)
      : undefined;
  }

  private setterFor(
    found: { out: Frame; key: string },
    key: string,
    copyOnWrite?: WeakSet<Frame>,
  ): Frame {
    if (copyOnWrite && !copyOnWrite.has(found.out)) {
      return Frame.error(`$!.copy-on-write-boundary .${key}`);
    }
    // A resumed walk reads its closure's scope and never writes it: a walk
    // can be recombined, so a resumed write would be one the closure itself
    // never makes (spec a17).
    if (isResumedLookup(found.out)) {
      return Frame.error(`$!.resumed-write @${key}`);
    }
    // A named import reads its caller and never writes it. The write used to
    // land on the read-only projection, answering as though it had written
    // while nothing read it again (#441).
    if (isReadOnlyLookup(found.out)) {
      return Frame.error(`$!.read-only-scope @${key}`);
    }
    return FrameSymbol.for(found.key).setter(found.out);
  }
}
