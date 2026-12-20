import { declaredChain, Frame } from "./frame.ts";
import { FrameAtom } from "./frame-atom.ts";
import { hasCharacterContent } from "./frame-text.ts";
import { FrameWord } from "./frame-word.ts";
import { FrameNote } from "./frame-note.ts";
import { FrameHandle } from "./frame-handle.ts";
import { FrameArray } from "./frame-array.ts";
import type { FrameSchema } from "./frame-schema.ts";
import { FrameType } from "./frame-type.ts";
import { FrameLazy } from "./frame-lazy.ts";
import {
  authorizedReceiverWriteTarget,
  BoundMethod,
  type ReceiverState,
} from "./bound-method.ts";
import { methodEffect, touchesIdentity } from "./effect-marker.ts";
import { FrameCurry } from "../ops/frame-curry.ts";
import { isFrameMatcher } from "./frame-match.ts";
import { type Context, NilContext } from "./context.ts";
import {
  type EvaluationInput,
  EvaluationScope,
  isResumedLookup,
} from "./evaluation-scope.ts";
import {
  activeLookupProbe,
  nameRootRole,
  noteNameRoot,
  versionOf,
} from "./reference-tracking.ts";
import { Loan } from "./loan.ts";
import {
  completeAtEnd,
  includeOrEnd,
  includeOrReserve,
  TIME_DELIMITER,
} from "./atom-syntax.ts";
import {
  type AtomSyntax,
  ScanDisposition,
  type ScanResult,
  type SigilStart,
} from "../scan.ts";

/**
 * What a declaration echo records: the scope it wrote, the key and the value.
 *
 * The scope is held directly. A `WeakRef` would look lighter, but every one an
 * evaluation creates is kept alive until the host's current job ends, and the
 * CLI runs a whole file as one job, so each call scope a closure declared into
 * outlived the program's use of it (#426). The echo and its scope form an
 * ordinary cycle, which the collector frees once neither is reachable.
 */
export type FrameBinding = {
  target: Frame;
  key: string;
  value: Frame;
};

/**
 * The echo a declaration answers, which is a declaration and not an element.
 *
 * An aggregate retains this in its data plane so the source it was built from
 * still prints, but a declaration wrote a property: counting it as an element
 * too would put one value in both planes and iterate it twice.
 */
export class FrameLiteral extends FrameAtom {
  constructor(
    protected data: string | (() => string),
    public readonly binding?: FrameBinding,
  ) {
    super(NilContext);
    this.is.declaration = true;
  }

  /**
   * The echo's text, rendered the first time it is asked for. Rendering it at
   * declaration spelled out the whole declared value every time, and the echo
   * is rarely printed: a Figure built from 16,384 children rendered all of
   * them, each with its methods, and spent most of its time there (#435).
   */
  protected override toData(): string {
    if (typeof this.data !== "string") this.data = this.data();
    return this.data;
  }

  /**
   * The same echo, held by `owner`. A copy of the declaring aggregate holds
   * the copied property, so it needs an echo that names it as the holder.
   */
  public reownedBy(owner: Frame): FrameLiteral {
    if (!this.binding) return this;
    return new FrameLiteral(this.data, {
      ...this.binding,
      target: owner,
    });
  }
}

/**
 * The echo a `.^ p` declaration leaves in the aggregate it built. A frame
 * prints its declared parent from its parent field, in the place of its first
 * echo, so a parent set or changed later by a write prints as it is now (spec
 * a25/11, R1-5). A copy keeps the class, so the echo stays one.
 */
export class ParentEcho extends FrameLiteral {
  /** Read by `FrameList`'s printer, which cannot import this module. */
  public readonly parentEcho = true;
}

/**
 * The declaration each closure answered by a redeclaration records.
 *
 * Redeclaring a name answers the new value rather than an echo, so `.f f`
 * still prints as the closure. A closure answer still has to name its binding,
 * so that `.f f ^^ <…>` rebinds `f` (#485). The answer is a copy of the
 * closure the name now holds: keyed by that one, the entry would also answer
 * for every other name that holds it, and `g ^^ <…>` would rebind `f`.
 */
const redeclarations = new WeakMap<Frame, FrameBinding>();

/** A copy of `closure`, the answer of a redeclaration recorded as `binding`. */
const redeclaredClosure = (
  closure: FrameLazy,
  binding: FrameBinding,
): FrameLazy => {
  const answer = closure.boundCopy();
  redeclarations.set(answer, binding);
  return answer;
};

/**
 * The declaration `answer` records: its echo's binding, or the binding of the
 * redeclaration that answered it.
 */
export const declaredBinding = (answer: Frame): FrameBinding | undefined =>
  answer instanceof FrameLiteral ? answer.binding : redeclarations.get(answer);

/**
 * Where a declaration writes: the key it assigns, and the value bound there
 * now when the name already resolves to a binding.
 */
type DeclarationSlot = { key: string; bound?: Frame };

/**
 * What a member setter writes through (spec a21/14): the handle its path was
 * read by, the name that read it, and the frame the write is made on behalf
 * of, which grades visibility.
 */
type MemberPath = {
  readonly holder: FrameHandle;
  /** The name the holder was read by. */
  readonly via: string;
  /** The first name of the path, which carries the authority. */
  readonly head: string;
  readonly origin: Frame;
  /** The scope the path was written in, which a longer path reads through. */
  readonly scope: EvaluationScope;
};

/**
 * Whether a dot name can extend a declaration's path. A run of dots is the
 * parameter ladder and the schema observers `.<>` and `.<^>` are reserved, so
 * none of them names a member.
 */
export const namesMember = (source: string): boolean =>
  !/^\.*$/.test(source) && source !== "<>" && source !== "<^>";

/**
 * Whether the dot name `source` at the head of an expression can start a
 * member path. An element key cannot: it is never declared, so `.1 .< .2`
 * compares two keys.
 */
export const headsMemberPath = (source: string): boolean =>
  namesMember(source) && !Frame.isIndexKey(source);

/** One successful read of a bare name, before it is projected. */
export interface NameRead {
  /** The value lookup answered, an error included. */
  readonly value: Frame;
  /** The lookup frame the value was found through. */
  readonly context: Frame;
  /** The frame the lookup asked on behalf of, which grades visibility. */
  readonly origin: Frame;
}

/**
 * What a bare name reads through: the scope's lookup layers, which of them is
 * the argument layer, and the receiver a method body runs on.
 * `EvaluationScope` is one.
 */
export interface NameScope {
  lookupFrames(): readonly Frame[];
  isArgumentLayer(layer: Frame): boolean;
  readonly receiverState?: { readonly receiver: Frame };
}

export class FrameSymbol extends FrameAtom {
  public static override readonly TAG: string = "FrameSymbol";
  public override isSymbol(): this is FrameSymbol {
    return true;
  }

  public static readonly SYMBOL_BEGIN = /[a-zA-Z]/;
  public static readonly SYMBOL_CHAR = /[-\w]/;
  public static readonly OPERATOR_CHARS = /[&|?:+\-/*%=<>!~^]/;
  /** The prefix that makes a printed symbol read back as the same symbol. */
  public static readonly ADDRESS_BEGIN = ".";
  public static readonly SIGIL_STARTS: readonly SigilStart[] = [
    { key: FrameSymbol.SYMBOL_BEGIN.toString(), mode: "atom" },
  ];

  public static readonly SYNTAX: AtomSyntax = {
    NAME: "FrameSymbol",
    SIGIL_STARTS: FrameSymbol.SIGIL_STARTS,
    recognize: (symbol: Frame, source = ""): ScanResult => {
      const char = symbol.toString();
      return includeOrReserve(
        char,
        FrameSymbol.SYMBOL_CHAR.test(char),
        source,
      );
    },
    finish: completeAtEnd,
    fromSource: (source: string): Frame => new FrameSymbol(source),
  };

  public static for(symbol: string): FrameSymbol {
    const exists = FrameSymbol.symbols[symbol];
    return exists || (FrameSymbol.symbols[symbol] = new FrameSymbol(symbol));
  }

  public static end(): FrameSymbol {
    return FrameSymbol.for(Frame.kEND);
  }

  /**
   * A symbol in value position: an address rather than a pending lookup.
   *
   * Iteration synthesizes one per member, because a tuple key has to be the
   * thing that addresses the member rather than a description of it. This is
   * deliberately not interned: `for` hands back the shared symbol the front end
   * uses as a source character, and marking that one would dot every lexeme.
   */
  public static address(key: string): FrameSymbol {
    const symbol = new FrameSymbol(key);
    symbol.is.address = true;
    return symbol;
  }

  /** The key that addresses the element at `position`, `.3` for 3. */
  public static elementKey(position: bigint): FrameSymbol {
    return FrameSymbol.address(position.toString());
  }

  /**
   * The position an element key addresses, 3 for `.3`, or undefined when this
   * symbol is not an element key.
   */
  public elementPosition(): bigint | undefined {
    return this.is.address === true && /^\d+$/.test(this.data)
      ? BigInt(this.data)
      : undefined;
  }

  /**
   * The name `position` places from the start, as key arithmetic answers it
   * (spec a21/18). A name written in a program stays one, `.0 + n`, so a name
   * applied to it is a path. A path stays a path through the same holder, so
   * `.xs_ .0 + n` names element n of `xs_` (spec a21/22). A name some value
   * holds stays a value.
   */
  public keyAt(position: bigint): FrameSymbol {
    const key = FrameSymbol.elementKey(position);
    if (!this.isPendingDeclaration()) return key;
    const moved = FrameSymbol.for(key.data).setter(
      this.get_here(Frame.kOUT),
      this.writtenIn,
    );
    moved.member = this.member;
    return moved;
  }

  protected static symbols: { [key: string]: FrameSymbol } = {};

  /** Set on a member setter: what `.name.member` writes through. */
  private member?: MemberPath;

  /**
   * Set on the name `.` in a method: the receiver a path that begins with it
   * goes through (spec a21/19).
   */
  private receiverPath?: ReceiverState;

  /**
   * Set on a name that may only continue a path, `.^` outside an aggregate:
   * what a value applied to it directly answers.
   */
  private refusal?: string;

  /**
   * The scope a setter was written in. A setter that takes another setter
   * reads its own name there, to find what the member belongs to.
   */
  private writtenIn?: EvaluationScope;

  constructor(protected data: string, meta: Context = NilContext) {
    super(meta);
  }

  public override in(input: EvaluationInput = []): Frame {
    const scope = EvaluationScope.from(input);
    const read = this.lookupIn(scope);
    if (read === undefined) {
      const first = scope.argument;
      return FrameNote.key(first.id + "." + this.data, first);
    }
    if (read.value.is.error) return read.value;
    return this.projectRead(read.value, read.context, read.origin, scope);
  }

  /**
   * The one bare-name read: each lookup layer in turn, the argument layer by
   * `getOwn` and the others by `get`, with visibility graded from the
   * receiver when there is one. It answers the first value that is not
   * missing, an error included, or undefined when every layer misses.
   *
   * The footprint walk (`access-footprint.ts`) runs this same read under a
   * lookup probe, so a certificate lists exactly the frames it consults.
   */
  public lookupIn(scope: NameScope): NameRead | undefined {
    // A method body resolves against its receiver, so visibility asks the same
    // question no matter which path the access arrives by.
    const receiver = scope.receiverState?.receiver;
    const probe = activeLookupProbe();
    for (const context of scope.lookupFrames()) {
      // A probe's answer comes from the layer that answers, not from an
      // earlier one that found a value and then missed.
      probe?.startLayer();
      const explicitOrigin = this.get_here(Frame.kOUT);
      const origin = receiver ??
        (context instanceof FrameHandle && !explicitOrigin.is.missing
          ? explicitOrigin
          : context);
      const value = scope.isArgumentLayer(context)
        ? context.getOwn(this.data, origin)
        : context.get(this.data, origin);
      if (!value.is.missing) return { value, context, origin };
    }
    return undefined;
  }

  /**
   * The projection one successful read of this name answers for `value`. It
   * chooses between binding, copying and wrapping in a handle, and binds a
   * method to the receiver it was found on.
   *
   * @param value The value found, neither missing nor an error.
   * @param context The lookup frame the value was found through.
   * @param origin The frame the lookup asked on behalf of.
   * @param scope The scope the read evaluates in, which holds the receiver.
   * @returns What the read answers.
   */
  private projectRead(
    value: Frame,
    context: Frame,
    origin: Frame,
    scope: EvaluationScope,
  ): Frame {
    const receiverState = scope.receiverState;
    const receiver = receiverState?.receiver;
    // Every successful read gets its own lexical projection. Closures bind
    // a scoped copy, aggregates keep their exact identity behind a handle,
    // and immutable values use a plumbing copy. The shared binding is never
    // re-parented for the benefit of one reader, so only a projection this
    // read created takes the read site as its `up`: a closure that is
    // already bound answers itself and keeps the scope it was made in.
    const isCanonicalBoolean = value === Frame.nil || value === Frame.all;
    const continuation = context instanceof FrameHandle
      ? context
      : context.projectionContext();
    // Through a handle, the path's first name sets authority (spec a21/18),
    // so a projection stored in a slot lends its target, not its own grade.
    if (context instanceof FrameHandle && value instanceof FrameHandle) {
      value = value.unwrap();
    }
    const resolved = value instanceof FrameLazy
      ? value.bind(scope.captureScope())
      : value instanceof FrameArray || isCanonicalBoolean
      ? value
      : value.copy();
    if (resolved !== value) {
      resolved.up = continuation;
    }

    // Built-in control flow receives the exact active capability only for
    // callbacks it invokes; ordinary closure calls do not inherit it.
    if (resolved instanceof FrameCurry && receiverState) {
      resolved.withReceiverState(receiverState);
    }
    if (resolved.is.immediate === true) {
      return resolved.call(context);
    }
    // A bare method found through the active raw receiver must obey the same
    // effect and copy rules as dotted lookup through a handle.
    if (
      resolved instanceof FrameLazy && receiverState &&
      context === receiver &&
      this.isReceiverPathValue(receiver, value, origin)
    ) {
      return new BoundMethod(
        resolved,
        receiver,
        receiverState.mutable,
        methodEffect(this.data),
        receiverState.copyOnWrite,
        receiverState.lexicalContext,
      );
    }
    // A method read by dot from a value no name holds binds to that value
    // as a name would, immutably: it may still be shared, so a mutating
    // method answers a functional update rather than writing it.
    if (
      resolved instanceof FrameLazy && this.is.address === true &&
      !(context instanceof FrameHandle) && context.ownsIdentity() &&
      this.isReceiverPathValue(context, value, origin)
    ) {
      return new BoundMethod(
        resolved,
        context,
        false,
        methodEffect(this.data),
      );
    }
    const copyOnWrite = context instanceof FrameHandle
      ? context.copyOnWriteScope() ?? receiverState?.copyOnWrite
      : receiverState?.copyOnWrite;
    if (!(resolved instanceof FrameArray)) return resolved;
    // The first name of a path sets its authority (spec a21/18): a member
    // read through a handle has that handle's authority, whatever its own
    // spelling, and only a name read from a scope is graded by its marker.
    const handle = new FrameHandle(
      resolved,
      context instanceof FrameHandle
        ? context.isMutable()
        : touchesIdentity(this.data),
      copyOnWrite,
      continuation,
      context instanceof FrameHandle
        ? context.loan ?? this.slotLoan(context, resolved)
        : this.scopeLoan(context, origin, resolved),
    );
    return copyOnWrite ? handle.heldBy(context) : handle;
  }

  /**
   * The loan of the lexical slot this name was read from, if it belongs to
   * one. A lookup frame may answer a name it does not hold, as a closure
   * answers its enclosing scope's names, so the loan is asked of the frame
   * that owns the slot.
   */
  private scopeLoan(
    context: Frame,
    origin: Frame,
    value: Frame,
  ): Loan | undefined {
    if (Object.hasOwn(context.meta, this.data)) {
      return Loan.at(context, this.data, value);
    }
    const binding = context.resolve(this.data, origin);
    return binding?.owner instanceof Frame
      ? Loan.at(binding.owner, binding.key, value)
      : undefined;
  }

  /**
   * The loan of the structural slot this name read through a marked handle,
   * if the slot belongs to one (Q21). Through an unmarked handle the slot
   * lends no authority, so it carries none.
   */
  private slotLoan(context: FrameHandle, value: Frame): Loan | undefined {
    if (!context.isMutable()) return undefined;
    const owner = context.unwrap();
    if (Frame.isIndexKey(this.data) && owner instanceof FrameArray) {
      const slot = owner.physicalElementSlot(Number(this.data));
      return slot < 0
        ? undefined
        : Loan.atSlot(owner, "element", String(slot), value);
    }
    return Loan.atSlot(owner, "member", this.data, value);
  }

  /** Whether a method was found on the receiver or its declared parents. */
  private isReceiverPathValue(
    receiver: Frame,
    value: Frame,
    origin: Frame,
  ): boolean {
    if (receiver.is.missing) return false;
    for (const frame of declaredChain(receiver)) {
      const local = frame.get_here(this.data, origin);
      if (!local.is.missing) return local === value;
    }
    return false;
  }

  /**
   * Resolve the schema belonging to this binding, not to its bound value. A
   * lookup frame that declares a schema for the name governs it there, as a
   * call frame does for the names a `^` signature declares, even when the
   * value itself is read from the argument behind it.
   */
  public bindingSchema(input: EvaluationInput = []): Frame {
    const scope = EvaluationScope.from(input);
    const first = scope.argument;
    for (const context of scope.lookupFrames()) {
      const declared = Object.hasOwn(context.meta, `${this.data}.<>`)
        ? context.meta[`${this.data}.<>`]
        : undefined;
      if (declared) return declared;
      const binding = context.resolve(this.data, context);
      if (!binding) continue;
      if (binding.value.is.error) return binding.value;
      const schema = binding.owner.meta[`${binding.key}.<>`];
      return schema ?? Frame.error(`$!.schema-missing .${this.data}`);
    }
    return FrameNote.key(first.id + "." + this.data, first);
  }

  public override apply(argument: Frame, _parameter: Frame): Frame {
    const loan = this.member?.holder.loan;
    if (loan && this.member?.holder.isMutable()) {
      const prepared = loan.prepare(this.member.holder.unwrap());
      if (!prepared) {
        return Frame.error("$!.copy-on-write-boundary ." + this.data);
      }
      const version = versionOf(prepared.copy);
      let published = false;
      try {
        // A parent read through this loan follows its mark into the fork.
        // Validate the actual link before publishing, including self-links.
        // An operand read through this loan denotes its identity in the
        // fork (Q16), for every key: lender and independent-loan operands
        // keep theirs. The parent link is validated against the fork too.
        const operand = argument instanceof FrameHandle &&
            argument.loan === loan
          ? prepared.remap(argument.unwrap())
          : argument;
        const answer = this.applyToTarget(prepared.copy, operand);
        if (versionOf(prepared.copy) !== version) {
          prepared.publish();
          published = true;
        }
        return answer;
      } finally {
        if (!published) prepared.discard();
      }
    }
    const out = this.member
      ? this.memberTarget(this.member)
      : this.get(Frame.kOUT);
    if (this.member && out.is.error === true) return out;
    return this.applyToTarget(out, argument);
  }

  private applyToTarget(out: Frame, argument: Frame): Frame {
    if (this.receiverPath) return Frame.error("$!.not-declarable .");
    if (this.refusal) return Frame.error(this.refusal);
    const source = argument instanceof FrameHandle ? argument : undefined;
    if (source) argument = source.unwrap();
    // `.0` already addresses the first element, so declaring it would give one
    // address two meanings, and would put two members under one key in a
    // doubled stream. Refusing it is what makes one key slot well-formed,
    // whether or not the index exists yet.
    //
    // The refusal is marked, because this one is the aggregate's rather than the
    // write's: the key collides with the addresses the aggregate itself assigns,
    // so the value cannot be well-formed at all. A schema mismatch, a constant,
    // or a visibility grade refuses one write to a slot that was fine, and
    // leaves a well-formed value with that write undone.
    //
    // A member setter is the exception, `.xs_.1 5`: its path already names
    // the aggregate, so the key addresses that aggregate's element and the
    // write replaces it (spec a21/14).
    if (Frame.isInteger(this.data)) {
      // The element keeps the lineage of the name it came from (Q21).
      if (this.member) {
        return this.writeElement(out, argument, Loan.lineage(source));
      }
      const refusal = Frame.error(`$!.numeric-key .${this.data}`);
      refusal.is.addressTaken = true;
      return refusal;
    }
    // `.^` declares the structural parent without visibility grading.
    if (this.data === "^") {
      const previous = out.hasDeclaredParent() ? out.parent : Frame.missing;
      const refused = out.setParent(argument);
      if (refused) return refused;
      return previous.is.missing && !this.member
        ? new ParentEcho(() => `.^ ${argument.toString()}`)
        : argument;
    }
    const slot = this.declarationSlot(out);
    if (slot instanceof Frame) return slot;
    const schemaKey = `${slot.key}.<>`;

    if (argument.isSchema()) {
      out.set(schemaKey, argument);
      return this;
    }

    const schema = out.get(schemaKey);
    if (!schema.is.missing && !this.matchesSchema(schema, argument)) {
      return Frame.error(
        `$!.type-error .${this.data} ${schema.toString()} ${argument.toString()}`,
      );
    }

    const prior = this.priorValue(out, slot);
    if (prior instanceof Frame) return prior;

    const declaresName = !this.member &&
      this.writtenIn?.writeTargetRole === "statement";
    // The slot's role and lineage publish with the write, before any
    // subscriber runs (Q17): a callback that reenters, or one that throws,
    // must find the new value already in its loan.
    out.set(slot.key, argument, () => {
      Loan.clear(out, slot.key);
      if (declaresName) {
        noteNameRoot(out, slot.key, touchesIdentity(slot.key));
      }
      // A lexical name and a structural member take the same lineage from
      // the projection they were bound from (Q13, Q21). @name setters reuse
      // an existing slot without a declaration scope. A read-only lexical
      // root starts nothing: only a marked one can write.
      if (nameRootRole(out, slot.key) !== false) {
        Loan.lineage(source)?.bind(out, slot.key, argument);
      }
    });
    const binding = { target: out, key: slot.key, value: argument };
    // A member write declares nothing in the frame it was written in, so it
    // answers its value as a redeclaration does, new member or not.
    if (prior.previous.is.missing && !this.member) {
      return new FrameLiteral(
        () => `.${this.data} ${argument.toString()}`,
        binding,
      );
    }
    return argument instanceof FrameLazy
      ? redeclaredClosure(argument, binding)
      : argument;
  }

  /**
   * The slot a declaration of this name writes in `out`: the key of the
   * binding the name resolves to there, with its value, or the name itself
   * when it resolves to none.
   *
   * @returns The slot, or the error the binding resolves to.
   */
  private declarationSlot(out: Frame): DeclarationSlot | Frame {
    const binding = out.resolve_here(this.data, this.member?.origin ?? out);
    if (binding?.value.is.error) return binding.value;
    return { key: binding?.key ?? this.data, bound: binding?.value };
  }

  /**
   * The value a declaration into `slot` replaces, missing when there is
   * none. Replacing a constant's value is refused.
   *
   * @returns The prior value, or `$error{$is-constant .name}`.
   */
  private priorValue(
    out: Frame,
    slot: DeclarationSlot,
  ): { previous: Frame } | Frame {
    const previous = slot.bound ??
      out.get_here(this.data, this.member?.origin ?? out);
    if (!previous.is.missing && this.isConstant(slot.key)) {
      return Frame.error(`$error{$is-constant .${this.data}}`);
    }
    return { previous };
  }

  /**
   * Replaces the element this member setter addresses, or appends when the
   * position is one past the last element.
   *
   * @returns The value written, or `$!.bounds-exceeded` further out.
   */
  private writeElement(out: Frame, value: Frame, lineage?: Loan): Frame {
    const written = out instanceof FrameArray &&
      out.writeElement(
        Number(this.data),
        value,
        (slot) => lineage?.bind(out, String(slot), value, "element"),
      );
    return written ? value : Frame.error(`$!.bounds-exceeded .${this.data}`);
  }

  /**
   * Whether this is a setter: a declaration waiting for its value, which
   * something handed to it can still be stored in or composed with.
   *
   * An element key at the head of a statement can never be declared, so it is
   * not one, and `.1 .< .2` compares two keys. As a member, `.xs_.1`, it
   * addresses an element and is a setter like any other.
   */
  private isSetter(): boolean {
    return this.isPendingDeclaration() &&
      (this.member !== undefined || this.elementPosition() === undefined);
  }

  /**
   * The setter of `member` on what this setter's path holds, so
   * `.name.member value` writes that member and leaves `name` bound as it was
   * (spec a21/17).
   *
   * The path is read as `name.member` is read. Nothing is authorized or
   * copied here: a longer path only reads through this step, so the setter
   * asks for its authority when a value arrives (`memberTarget`).
   *
   * @returns The member's setter, or the failure the path read answered.
   */
  private memberSetter(member: string): Frame {
    const scope = this.member?.scope ?? this.writtenIn ??
      EvaluationScope.from([this.get(Frame.kOUT)]);
    const read = this.pathRead(scope);
    if (read.is.error === true || read.isFailedResult()) return read;
    const held = this.closureHolder(read);
    if (!(held instanceof FrameHandle)) {
      return Frame.error(`$!.not-an-aggregate .${this.data}`);
    }
    const setter = FrameSymbol.for(member).setter(held.unwrap());
    setter.member = {
      holder: held,
      via: this.data,
      head: this.member?.head ?? this.data,
      origin: scope.accessOrigin(),
      scope,
    };
    return setter;
  }

  /**
   * A closure is a frame like any other (spec a25/11, R1-2), so a path may
   * write its members and parent. A read answers the closure itself rather
   * than a handle, so the path's first name gives the handle its authority
   * here, as `projectRead` does for an aggregate.
   */
  private closureHolder(read: Frame): Frame {
    if (!read.isClosure() || read instanceof FrameHandle) return read;
    const mutable = this.member
      ? this.member.holder.isMutable()
      : touchesIdentity(this.data);
    return new FrameHandle(read, mutable);
  }

  /**
   * The aggregate a member setter may write, or the refusal.
   *
   * The first name of the path sets the authority (spec a21/18): it must
   * carry the effect marker, and no later name grants or withholds any.
   * A functional update forks what the write lands on, as it does for a
   * method (`FrameHandle.copyOnWriteTarget`).
   */
  private memberTarget(path: MemberPath): Frame {
    if (!path.holder.isMutable()) {
      // A marked name read without authority was read through a scope that
      // withholds it, as a named import's view of its caller does (#441).
      if (path.head === "") return Frame.error("$!.method-not-mutating .");
      return Frame.error(
        touchesIdentity(path.head)
          ? `$!.read-only-scope .${path.head}`
          : `$!.not-mutable .${path.head}`,
      );
    }
    return path.holder.copyOnWriteTarget() ??
      Frame.error(`$!.copy-on-write-boundary .${this.data}`);
  }

  /** What this pending declaration's path holds now, read as a name is. */
  private pathRead(scope: EvaluationScope): Frame {
    if (this.receiverPath) {
      // The receiver's authority is what the call was given: the receiver
      // itself or its functional copy in a mutating method, and none else.
      const state = this.receiverPath;
      return new FrameHandle(
        state.receiver.referent(),
        authorizedReceiverWriteTarget(state) !== undefined,
        state.copyOnWrite,
      );
    }
    if (this.member) {
      return FrameSymbol.for(this.data).setter(scope.writeTarget)
        .called_by(this.member.holder);
    }
    const name = new FrameSymbol(this.data);
    const read = name.lookupIn(scope);
    if (read === undefined || read.value.is.error) return name.in(scope);
    // A resumed walk reads its closure's scope and never writes it (a17).
    if (isResumedLookup(read.context)) {
      return Frame.error(`$!.resumed-write .${this.data}`);
    }
    return name.projectRead(read.value, read.context, read.origin, scope);
  }

  /**
   * The name `.^` where no aggregate is being built and no method may write
   * its receiver. A value applied to it is refused with `refusal`, but it is still a name, so a path may end
   * in it: `.d_.^ base` declares the parent of what `d_` holds (spec a21/21).
   */
  public static parentName(
    out: Frame,
    scope: EvaluationScope,
    refusal: string,
  ): FrameSymbol {
    const name = FrameSymbol.for("^").setter(out, scope);
    name.refusal = refusal;
    return name;
  }

  /**
   * The name `.` in a method: the first name of a path through the receiver,
   * so `. .x v` binds the receiver's member `x` (spec a21/19). It names no
   * binding of its own, so a value applied to it binds nothing.
   */
  public static receiverName(
    state: ReceiverState,
    scope: EvaluationScope,
  ): FrameSymbol {
    const name = FrameSymbol.for("").setter(state.receiver, scope);
    name.receiverPath = state;
    return name;
  }

  /**
   * The setter of this name in `out`, a declaration waiting for its value.
   * `scope` is where it was written, when it was written in a program.
   */
  public setter(out: Frame, scope?: EvaluationScope): FrameSymbol {
    const meta: Context = {};
    if (!out.is.void) {
      meta[Frame.kOUT] = out;
    }
    const setter = new FrameSymbol(this.data, meta);
    setter.writtenIn = scope;
    // An evaluated `.name` is in value position, so it prints as the address it
    // is rather than as the lookup its spelling alone would re-read as.
    setter.is.address = true;
    return setter;
  }

  /** Complete a statement whose declared value is the schema itself. */
  public defineSchema(schema: FrameSchema): Frame {
    // A name that only continues a path declares nothing, so it has no
    // schema to define.
    if (this.refusal || this.receiverPath) {
      return Frame.error("$!.unsupported-schema-definition");
    }
    const out = this.get(Frame.kOUT);
    const slot = this.declarationSlot(out);
    if (slot instanceof Frame) return slot;
    const prior = this.priorValue(out, slot);
    if (prior instanceof Frame) return prior;
    out.set(slot.key, schema);
    out.set(`${slot.key}.<>`, schema);
    return new FrameLiteral(() => `.${this.data} ${schema.toString()}`, {
      target: out,
      key: slot.key,
      value: schema,
    });
  }

  /**
   * A pending declaration takes nil as its value, so `.x ()` and `@x ()` bind
   * the name to nil (spec a21/03). Nil applied to most receivers leaves them
   * as they were, because `Frame.call` asks the argument and nil answers the
   * receiver. A declaration decides for itself instead, as a closure does
   * when it is called with nil. Only nil itself is taken: a comment is void
   * too, and `.x #note#` is still a declaration waiting for its value.
   */
  public override call(
    argument: Frame,
    parameter: Frame = Frame.nil,
    receiverState?: ReceiverState,
  ): Frame {
    if (argument === Frame.nil && this.isPendingDeclaration()) {
      return this.apply(argument, parameter);
    }
    return super.call(argument, parameter, receiverState);
  }

  public override called_by(context: Frame): Frame {
    // `foo` is a value and `.foo` is a name, and this is where a name is
    // applied to another name (spec a21/17). Nothing here depends on how the
    // two were written. A name applied to a name written in the program,
    // `.x` or `@x`, is a path: `.k .x` is member `x` of what `k` holds, so
    // `.k .x v` binds it. A name that a value holds, as `k` does after
    // `@k .x`, is a value, so the name binds it: `.j k`. It is bound as a
    // fresh address, which carries no authority to bind anything itself.
    // An element key at the head, `.1`, is never bound, so it takes neither:
    // `.1 .< .2` compares two keys (spec a21/07).
    if (
      this.is.address === true && context instanceof FrameSymbol &&
      context.isSetter()
    ) {
      return this.isWrittenName() && namesMember(this.data)
        ? context.memberSetter(this.data)
        : context.apply(FrameSymbol.address(this.data), Frame.nil);
    }
    if (this.is.address === true && this.data === "<>") {
      return FrameType.of(context);
    }
    // The explicit parent is a read in receiver position. Declaration
    // paths were handled above; an ordinary unparented value answers nil.
    if (this.is.address === true && this.data === "^") {
      const receiver = context.referent();
      return receiver.hasDeclaredParent()
        ? receiver.parent.readOnly()
        : Frame.nil;
    }
    // A size operator answers for the receiver itself rather than looking a
    // name up, so the scope a value was read from never answers for it (#411).
    const sizeKey = this.sizeOperatorKey();
    if (sizeKey !== undefined) return context.referent().sizeFor(sizeKey);
    if (this.is.address === true && this.data === "####") {
      const ranked = Frame.diaphoric?.(context.referent());
      if (ranked !== undefined) return ranked;
    }
    // A dotted arithmetic operator is the operator itself: `xs ./ 3` is
    // `xs / 3` (GRAMMAR "Mathematical Operators"). Resolved as a name, it
    // missed a named aggregate and was found in the scope the name was read
    // in, so `xs .* 2` answered for that scope (007.27).
    if (
      this.is.address === true &&
      FrameSymbol.DOTTED_OPERATORS.includes(this.data)
    ) {
      return new FrameOperator(this.data).called_by(context);
    }
    // An address applied by a receiver reads that member, `o .x`. A pending
    // declaration takes the name itself instead (above), and so does text
    // with no such member (#429), which is all text but a document's `.body`:
    // `“” .x` is `“.x”`.
    if (
      this.is.address === true && FrameSymbol.isIdentifier(this.data) &&
      hasCharacterContent(context) && context.get(this.data).is.missing
    ) {
      return context.apply(this, Frame.nil);
    }
    return this.in([context]);
  }

  /**
   * An address is a name, and equals a walked word with its spelling (#429).
   * Anything else compares as it prints, as for every frame.
   */
  public override equals(other: Frame): Frame {
    if (this.is.address === true) {
      const right = other.referent();
      if (right instanceof FrameWord) {
        return right.spelling() === this.data ? Frame.all : Frame.nil;
      }
    }
    return super.equals(other);
  }

  /**
   * Whether this is a name as a program writes one, `.k` or `@k`, and not a
   * name some value holds. A name applied to a name is a path.
   */
  protected isWrittenName(): boolean {
    return this.isPendingDeclaration();
  }

  /** Whether this is a declaration still waiting for its value, `.k`. */
  public isPendingDeclaration(): boolean {
    return this.is.address === true && !this.get_here(Frame.kOUT).is.missing;
  }

  /**
   * The size operator this symbol is, `#` through `####` (#411), or
   * undefined when it is none. Only an address is one, since the lexer looks
   * a bare `#` up as the comment.
   */
  public sizeOperatorKey(): string | undefined {
    return this.is.address === true && Frame.SIZE_OPERATORS.includes(this.data)
      ? this.data
      : undefined;
  }

  /**
   * The arithmetic operators a dot may prefix and still mean the operator,
   * `.+ .- .* ./ .%% .**`. They dispatch as the bare operator does: the left
   * operand's declared method, then the global operation.
   */
  public static readonly DOTTED_OPERATORS: readonly string[] = [
    "+",
    "-",
    "*",
    "/",
    "%%",
    "**",
  ];

  /** Whether a spelling is an ordinary name rather than an operator or key. */
  public static isIdentifier(spelling: string): boolean {
    return /^[a-zA-Z][-\w]*$/.test(spelling);
  }

  /**
   * An address renders with its dot, so canonical output re-reads as input.
   *
   * Only a symbol in value position takes one, and that distinction is the whole
   * rule. An unevaluated symbol is a pending lookup, and `a` is exactly how a
   * lookup is written, so dotting it would print a declaration instead. An
   * evaluated symbol is an address a caller can apply, and printing `meta` for
   * one yields a lookup when re-read rather than the symbol `.meta` — which is
   * the re-readability that properties-first rendering was chosen for, and what
   * makes a stream of `[key, value]` tuples round-trip.
   */
  public override string_prefix(): string {
    return this.is.address === true ? FrameSymbol.ADDRESS_BEGIN : "";
  }

  /**
   * The name itself, which is the key this symbol addresses.
   *
   * Rendering decorates a symbol in value position with its address dot, so
   * anything deciding meaning from the name asks for this rather than comparing
   * printed forms.
   */
  public spelling(): string {
    return this.data;
  }

  protected override toData(): string {
    return this.data === "$$" ? "\n" : this.data;
  }

  private matchesSchema(schema: Frame, value: Frame): boolean {
    return !isFrameMatcher(schema) || schema.match(value).matched;
  }

  private isConstant(key = this.data): boolean {
    return /^_*\p{Lu}/u.test(key);
  }
}

/**
 * A source character held as data, not a pending lookup. Its spelling is the
 * same character the lexer consumes; its value-position projection must never
 * resolve a name or execute an operator. Display it as character text, just
 * as resource reads have always done, rather than as executable source.
 *
 * No new literal syntax: a one-character string remains a FrameString;
 * enumerating it answers a FrameCharacter. Both contribute character content.
 */
export class FrameCharacter extends FrameSymbol {
  public static override readonly TAG: string = "FrameCharacter";

  public characterContent(): string {
    return this.spelling();
  }

  public override in(): Frame {
    return this;
  }

  public override called_by(context: Frame, parameter = Frame.nil): Frame {
    return context.apply(this, parameter);
  }

  public override apply(argument: Frame): Frame {
    return argument;
  }

  public override string_prefix(): string {
    return "“";
  }

  public override string_suffix(): string {
    return "”";
  }

  /** The original lexical protocol consumes UTF-16 units, including across
   * transport chunk boundaries. Do not expose the quoted data spelling to it.
   */
  public sourceSymbols(): FrameSymbol[] {
    return this.spelling().split("").map((unit) => FrameSymbol.for(unit));
  }
}

/** The shared character stream of strings and text-backed resources.
 * Enumerate Unicode code points (not UTF-16 units or grapheme clusters).
 */
export const characterElements = (content: string): FrameCharacter[] =>
  Array.from(content, (character) => new FrameCharacter(character));

export class FrameOperator extends FrameSymbol {
  /**
   * Characters that begin an operator lexeme.
   *
   * `%` is absent because the time family registers it as an exact key, which
   * wins dispatch over this pattern. Listing it here would claim a start the
   * operator never receives, and the doubled spelling reaches this class from
   * `FrameTime.recognize` rather than from a sigil start of its own.
   */
  public static readonly OPERATOR_START = /[&|?:+\-/*=!~^]/;
  public static override readonly SIGIL_STARTS: readonly SigilStart[] = [
    { key: FrameOperator.OPERATOR_START.toString(), mode: "atom" },
  ];

  public static override readonly SYNTAX: AtomSyntax = {
    NAME: "FrameOperator",
    SIGIL_STARTS: FrameOperator.SIGIL_STARTS,
    recognize: (symbol: Frame, source = ""): ScanResult => {
      const char = symbol.toString();
      // `->` is one operator, the effect-boundary arrow (006.17 §3-4). The
      // hyphen that opens it is an ordinary operator start; the `>` that would
      // otherwise redispatch to schema syntax is swallowed here so `a -> b`
      // lexes as subject, arrow, callback rather than `a -` then an
      // unterminated `<...>`. Only a lone trailing `-` claims the `>`; a longer
      // operator run ending in `-` keeps the old boundary.
      if (char === ">" && source === "-") {
        return includeOrEnd(true);
      }
      // Comparison brackets belong to the schema syntax, not to an operator.
      if (char === "<" || char === ">") {
        return { disposition: ScanDisposition.CompleteRedispatch };
      }
      // So does a time delimiter. Without this an operator would swallow the
      // sigil that opens the literal beside it, and `2*%PT1H%` would lex as an
      // operator `*%` followed by an unterminated one — making the family
      // whitespace-sensitive, which nothing else in the language is. `%` stays
      // an operator *continuation* character for names, because `.%%` is how
      // modulo is spelled as a property.
      if (char === TIME_DELIMITER) {
        return { disposition: ScanDisposition.CompleteRedispatch };
      }
      // A hyphen is the one operator character that also continues an
      // identifier, so it reserves an abutting anchor exactly as `name-` does.
      // Every other operator ends at a boundary and leaves `+$` legal.
      return includeOrReserve(char, FrameOperator.Accepts(char), source);
    },
    finish: completeAtEnd,
    fromSource: (source: string): Frame => new FrameOperator(source),
  };

  public readonly operator: string;

  constructor(source: string, meta: Context = NilContext) {
    super(source, meta);
    this.operator = source;
    this.is.operator = true;
  }

  public static Accepts(char: string): boolean {
    return FrameOperator.OPERATOR_CHARS.test(char);
  }

  public override in(input: EvaluationInput = []): Frame {
    const receiverState = EvaluationScope.from(input).receiverState;
    if (!receiverState) return this;
    const bound = this.copy();
    bound.receiverState = receiverState;
    return bound;
  }

  public override called_by(context: Frame): Frame {
    // An operator resolves against its left operand and the global table only,
    // never the lexical scope the operand was read from (015.02). A class may
    // answer an operator on its own instances by declaring a method under the
    // operator's name, found on the operand and its declared parents, the chain
    // its other methods come from. Resolving nothing else keeps an operator
    // written inside a method body meaning the global operation rather than
    // recurring into the class that is running, which a lexical walk would do
    // for a load read back from the receiver.
    const left = context.referent();
    if (left instanceof FrameArray) {
      const declared = left.declaredOperator(this.data);
      if (declared) return declared;
    }
    const globals = Frame.globals as unknown as {
      operation?: (key: string, origin: Frame) => Frame;
    };
    const resolved = typeof globals.operation === "function"
      ? globals.operation(this.data, context)
      : Frame.missing;
    const value = resolved.is.missing
      ? FrameSymbol.for(this.data).called_by(context)
      : resolved;
    return value instanceof FrameCurry && this.receiverState
      ? value.withReceiverState(this.receiverState)
      : value;
  }
}
