import { Frame } from "./frame.ts";
import { FrameAtom } from "./frame-atom.ts";
import { FrameNote } from "./frame-note.ts";
import { FrameHandle } from "./frame-handle.ts";
import { FrameLazy } from "./frame-lazy.ts";
import { FrameSymbol } from "./frame-symbol.ts";
import { NilContext } from "./context.ts";
import {
  type EvaluationInput,
  EvaluationScope,
  isReadOnlyLookup,
  isResumedLookup,
} from "./evaluation-scope.ts";
import { completeAtEnd, includeOrReserve } from "./atom-syntax.ts";
import { carryEffects } from "./effect-registry.ts";
import { authorizedReceiverWriteTarget } from "./bound-method.ts";
import type { AtomSyntax, ScanResult, SigilStart } from "../scan.ts";
import type { ReceiverState } from "./bound-method.ts";

/** The failures that mean an alias found no earlier definition at all. */
const undefinedNames = new WeakSet<Frame>();

/**
 * What `@name` evaluates to (spec a21/17): a name that refers to the `name`
 * defined earlier.
 *
 * Applied to a value it sets that earlier definition, and never makes one.
 * Applied to a name it holds that name, `@plus .+`, which is the one thing a
 * dot name cannot do, since a name applied to a name is a path. Holding a
 * name may define the alias for the first time, in `local`. The earlier
 * definition is looked up only when something is applied.
 */
export class AliasName extends FrameSymbol {
  constructor(
    key: string,
    private readonly findSetter: () => Frame,
    private readonly local: Frame,
  ) {
    super(key);
    this.is.address = true;
  }

  public override call(
    argument: Frame,
    parameter: Frame = Frame.nil,
    receiverState?: ReceiverState,
  ): Frame {
    const found = this.findSetter();
    if (argument instanceof FrameSymbol && argument.is.address === true) {
      const held = argument.held();
      const setter = undefinedNames.has(found)
        ? FrameSymbol.for(this.data).setter(this.local)
        : found;
      return setter.isFailedResult() ? setter : setter.apply(held, parameter);
    }
    // A failure is the answer as it is: calling it would collect the value.
    return found.isFailedResult()
      ? found
      : found.call(argument, parameter, receiverState);
  }

  /** An alias is written as a name, so a name applied to it is a path. */
  protected override isWrittenName(): boolean {
    return true;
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
    recognize: (symbol: Frame, source = ""): ScanResult => {
      const char = symbol.toString();
      return includeOrReserve(
        char,
        FrameSymbol.SYMBOL_CHAR.test(char),
        `${FrameAlias.ALIAS_BEGIN}${source}`,
      );
    },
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
      scope.writeTarget,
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
      return this.undefinedName(key);
    }

    for (const context of scope.lookupFrames()) {
      const found = this.find(context, key, origin);
      if (found instanceof Frame) {
        return found;
      }
      if (found) {
        // A name found through an immutable handle, such as an argument
        // passed by a plain name, grants no write (spec a25/11, R5-1): the
        // caller is written only through a name it marked.
        if (context instanceof FrameHandle && !context.isMutable()) {
          return Frame.error(`$!.not-mutable @${key}`);
        }
        return this.setterFor(found, key, receiverState?.copyOnWrite);
      }
    }
    return this.undefinedName(key);
  }

  /** The failure of an alias that no earlier definition answers. */
  private undefinedName(key: string): Frame {
    const failure = FrameNote.key(key, this);
    undefinedNames.add(failure);
    return failure;
  }

  public override resolvesInScope(): boolean {
    return true;
  }

  /**
   * An alias given a value sets the name it stands for, so it writes unless
   * the guarded work declared that name. One given nothing only names it, as
   * `@Bit` does in `<8 @Bit>` (spec a25/25b §7).
   */
  public override writesIn(
    statement: readonly Frame[],
    at: number,
    declared: Set<string>,
  ): boolean {
    return at + 1 < statement.length && !declared.has(this.data.toString());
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
  ): AliasSlot | Frame | undefined {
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
      if (inherited instanceof Frame || inherited?.lexical) return inherited;
      if (inherited) {
        return { ...inherited, via: [context, ...(inherited.via ?? [])] };
      }
    }
    if (!followLexical) return undefined;
    const lexical = this.find(context.up, key, origin, seen, followLexical);
    return lexical instanceof Frame || !lexical
      ? lexical
      : { ...lexical, via: undefined, lexical: true };
  }

  private setterFor(
    found: AliasSlot,
    key: string,
    copyOnWrite?: WeakSet<Frame>,
  ): Frame {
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
    const out = found.via && (!copyOnWrite || copyOnWrite.has(found.via[0]))
      ? ownParents(found.via, copyOnWrite)
      : found.out;
    if (copyOnWrite && !copyOnWrite.has(out)) {
      return Frame.error(`$!.copy-on-write-boundary .${key}`);
    }
    return FrameSymbol.for(found.key).setter(out);
  }
}

/**
 * Where an alias writes: the frame holding the slot and its key, and, for a
 * slot it inherits, the frames whose declared parents led there, nearest
 * first. A slot found through a lexical scope is no inherited slot.
 */
type AliasSlot = {
  out: Frame;
  key: string;
  via?: Frame[];
  lexical?: boolean;
};

/**
 * The parent at the end of `via`, as the writer's own (spec a25/27a §1): each
 * shared parent on the way is copied into the link that reaches it, top-down,
 * so a write to an inherited slot never shows through another binding of the
 * parent. A copy made for a marked writer keeps the parent's arrows; one made
 * during a functional update is that update's own.
 */
const ownParents = (via: Frame[], copyOnWrite?: WeakSet<Frame>): Frame => {
  let holder = via[0];
  for (let step = 0; step < via.length; step += 1) {
    const parent = holder.parent;
    if (!parent.isShared()) {
      holder = parent;
      continue;
    }
    const copy = parent.writeCopy();
    holder.installCopy(parent, copy);
    if (copyOnWrite) copyOnWrite.add(copy);
    else carryEffects(parent, copy);
    holder = copy;
  }
  return holder;
};
