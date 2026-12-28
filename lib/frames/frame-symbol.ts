import { declaredChain, Frame } from "./frame.ts";
import type { MetaFrame } from "./meta-frame.ts";
import { FrameAtom } from "./frame-atom.ts";
import { hasCharacterContent } from "./frame-text.ts";
import { concatenateText, FrameString, repeatText } from "./frame-string.ts";
import { FrameWord } from "./frame-word.ts";
import { FrameNote } from "./frame-note.ts";
import { inquiry } from "./inquiry.ts";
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
import { subjectOf } from "./error-subject.ts";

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
 * Whether a dot name can extend a declaration's path. A run of dots is `.`
 * or `..`, and the schema observers `.<>` and `.<^>` are reserved, so none of
 * them names a member.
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

  /**
   * This name as a value another name holds, `@c .o_`: a fresh address with
   * no authority to bind, that remembers where it was written, so a path
   * through the name holding it can follow it there (spec a25/24i §3).
   */
  public held(): FrameSymbol {
    const held = FrameSymbol.address(this.spelling());
    held.heldFrom = this.writtenIn;
    return held;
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
   * applied to it is a path, and `.xs_ (.0 + n)` names element n of `xs_`. A
   * name some value holds stays a value.
   */
  public keyAt(position: bigint): FrameSymbol {
    const key = FrameSymbol.elementKey(position);
    if (!this.isPendingDeclaration()) return key;
    return FrameSymbol.for(key.data).setter(
      this.get_here(Frame.kOUT),
      this.writtenIn,
    );
  }

  protected static symbols: { [key: string]: FrameSymbol } = Object.create(
    null,
  );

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

  /** For a name another name holds, where the held name was written. */
  private heldFrom?: EvaluationScope;

  constructor(protected data: string, meta: Context = NilContext) {
    super(meta);
  }

  public override in(input: EvaluationInput = []): Frame {
    const scope = EvaluationScope.from(input);
    const read = this.lookupIn(scope);
    if (read === undefined) {
      // Declared with a type and given no value is not the same failure as
      // never declared (spec a31/04). While a claim is asked, such a name
      // stands for anything of its type (spec a31/08).
      const unset = this.unsetIn(scope);
      if (!unset) {
        return FrameNote.key(`.${this.data}`, scope.argument);
      }
      return inquiry()?.standsFor(unset.owner, this.data, unset.schema) ??
        Frame.error(`$!.name-unset .${this.data}`);
    }
    if (read.value.is.error) return read.value;
    return this.projectRead(read.value, read.context, read.origin, scope);
  }

  /**
   * The frame that declares this name with a type, and the type, for a name no
   * layer gives a value. A handle answers for its target and declared parents,
   * as a dotted read does, and never for the scope the target was written in.
   */
  private unsetIn(
    scope: EvaluationScope,
  ): { owner: MetaFrame; schema: Frame } | undefined {
    for (const context of scope.lookupFrames()) {
      const slot = `${this.data}.<>`;
      const owner = context instanceof FrameHandle
        ? [...declaredChain(context.referent())].find((frame) =>
          Object.hasOwn(frame.meta, slot)
        )
        : context.schemaOwner(this.data, context);
      const schema = owner?.meta[slot];
      if (owner && schema?.isSchema()) return { owner, schema };
    }
    return undefined;
  }

  /**
   * The one bare-name read: each lookup layer in turn, the argument layer by
   * `getOwn` and the others by `get`, with visibility graded from the
   * receiver when there is one. It answers the first value that is not
   * missing, an error included, or undefined when every layer misses.
   */
  public lookupIn(scope: NameScope): NameRead | undefined {
    // A method body resolves against its receiver, so visibility asks the same
    // question no matter which path the access arrives by.
    const receiver = scope.receiverState?.receiver;
    for (const context of scope.lookupFrames()) {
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
    const onReceiver = resolved instanceof FrameLazy && receiverState &&
        context === receiver
      ? this.receiverPathPlace(receiver, value, origin)
      : undefined;
    if (onReceiver !== undefined) {
      return new BoundMethod(
        resolved as FrameLazy,
        receiver as Frame,
        (receiverState as ReceiverState).mutable,
        methodEffect(this.data),
        (receiverState as ReceiverState).lexicalContext,
        onReceiver,
      );
    }
    // A method read by dot from a value no name holds binds to that value
    // as a name would, immutably: it may still be shared, so a mutating
    // method answers a functional update rather than writing it.
    const onValue = resolved instanceof FrameLazy && this.is.address === true &&
        !(context instanceof FrameHandle) && context.ownsIdentity()
      ? this.receiverPathPlace(context, value, origin)
      : undefined;
    if (onValue !== undefined) {
      return new BoundMethod(
        resolved as FrameLazy,
        context,
        false,
        methodEffect(this.data),
        undefined,
        onValue,
      );
    }
    // The first name of a path sets its authority (spec a21/18): a member
    // read through a handle has that handle's authority, whatever its own
    // spelling, and only a name read from a scope is graded by its marker.
    const mutable = context instanceof FrameHandle
      ? context.isMutable()
      : touchesIdentity(this.data);
    if (!(resolved instanceof FrameArray)) return resolved;
    // The handle is the place a write goes through: it records where the
    // value is held, so a write can copy it there first (spec a25/27a §1).
    return new FrameHandle(resolved, mutable, continuation)
      .heldBy(context, this.data);
  }

  /**
   * How many steps along the receiver's `.^` a method was found, or undefined
   * when it was not found there.
   */
  private receiverPathPlace(
    receiver: Frame,
    value: Frame,
    origin: Frame,
  ): number | undefined {
    if (receiver.is.missing) return undefined;
    let place = 0;
    for (const frame of declaredChain(receiver)) {
      const local = frame.get_here(this.data, origin);
      if (!local.is.missing) return local === value ? place : undefined;
      place++;
    }
    return undefined;
  }

  /**
   * Resolve the schema belonging to this binding, not to its bound value. A
   * lookup frame that declares a schema for the name governs it there, as a
   * call frame does for the names a `^` signature declares, even when the
   * value itself is read from the argument behind it. A name declared with no
   * value yet is found the same way, through every scope around the read.
   */
  public bindingSchema(input: EvaluationInput = []): Frame {
    const scope = EvaluationScope.from(input);
    const first = scope.argument;
    for (const context of scope.lookupFrames()) {
      const schema = context.resolveSchema(this.data, context);
      if (schema) return schema;
    }
    return FrameNote.key(`.${this.data}`, first);
  }

  /**
   * A held name is followed by a path through the name holding it: after
   * `@c .o_`, `c.v` reads `o_.v` (spec a25/24i §3). It is read where it was
   * written, so its own marker decides whether a write through it lands.
   */
  public override followed(): Frame {
    const scope = this.heldScope();
    return scope ? FrameSymbol.for(this.data).in(scope) : this;
  }

  /**
   * What a path through the name holding this one writes: this name's own
   * path, read where it was held, so its marker decides.
   */
  public override heldPath(): Frame | undefined {
    const scope = this.heldScope();
    return scope && new FrameSymbol(this.data).pathRead(scope);
  }

  /**
   * The scope this held name is read in when a path follows it, or undefined
   * when it is not followed. An element key is an address, never a member's
   * name: `@k .1` then `o k` selects element 1, and `k` compares as the key
   * (spec a21/07).
   */
  private heldScope(): EvaluationScope | undefined {
    return namesMember(this.data) && this.elementPosition() === undefined
      ? this.heldFrom
      : undefined;
  }

  public override apply(argument: Frame, _parameter: Frame): Frame {
    const member = this.member;
    const refused = member && this.memberRefusal(member);
    if (refused) return refused;
    // Every check reads the slot where it is now, and only a write that
    // passes them copies a shared target (spec a25/27e F2), so a refused
    // write leaves every binding sharing what it shared.
    const out = member ? member.holder.unwrap() : this.get(Frame.kOUT);
    const target = (): Frame => member ? member.holder.writeTarget() : out;
    if (this.receiverPath) return Frame.error("$!.not-declarable .");
    if (this.refusal) return Frame.error(this.refusal);
    // A name stores a value, never the place it was read through (spec
    // a25/27a §2.3): a handle stores its target, a method its receiver as a
    // value.
    argument = argument.forBinding();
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
      if (member) return this.writeElement(target(), argument);
      const refusal = Frame.error(`$!.numeric-key .${this.data}`);
      refusal.is.addressTaken = true;
      return refusal;
    }
    // `.^` declares the structural parent without visibility grading.
    if (this.data === "^") {
      // Binding a value as a parent shares it (spec a25/27a §1).
      return target().setParent(argument) ?? argument;
    }
    const slot = this.declarationSlot(out);
    if (slot instanceof Frame) return slot;
    const schemaKey = `${slot.key}.<>`;

    if (argument.isSchema()) {
      target().set(schemaKey, argument);
      return this;
    }

    const schema = out.get(schemaKey);
    if (!schema.is.missing && !this.matchesSchema(schema, argument)) {
      return Frame.error(
        `$!.type-error .${this.data} ${subjectOf(schema)} ${
          subjectOf(argument)
        }`,
      );
    }

    const prior = this.priorValue(out, slot);
    if (prior instanceof Frame) return prior;

    // A declaration answers the value it binds (spec a25/24f).
    target().set(slot.key, argument);
    return argument;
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
   * @returns The prior value, or `$!.is-constant .name`.
   */
  private priorValue(
    out: Frame,
    slot: DeclarationSlot,
  ): { previous: Frame } | Frame {
    const previous = slot.bound ??
      out.get_here(this.data, this.member?.origin ?? out);
    if (!previous.is.missing && this.isConstant(slot.key)) {
      return Frame.error(`$!.is-constant .${this.data}`);
    }
    return { previous };
  }

  /**
   * Replaces the element this member setter addresses, or appends when the
   * position is one past the last element.
   *
   * @returns The value written, or `$!.bounds-exceeded` further out.
   */
  private writeElement(out: Frame, value: Frame): Frame {
    const written = out instanceof FrameArray &&
      out.writeElement(Number(this.data), value);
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
   * A name being bound waits for its value, so `.x -7` binds `-7`. An element
   * key alone is a value, so `.3 - 1` is `.2`, but one that ends a path is
   * being bound, so `.xs_.3 -1` writes `-1` (spec a30/07c).
   */
  public override awaitsValue(): boolean {
    return this.isSetter();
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
    const held = this.pathRead(scope);
    // What is not a handle is the failure the path read answered.
    if (!(held instanceof FrameHandle) || held.isFailedResult()) return held;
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
   * The handle a path writes through: `value` as the path holds it, with the
   * authority of the path's first name. Every frame is mutable (spec a25/09),
   * so any value a name holds has members to write, and only the marker
   * decides whether the write lands (spec a25/24i §5).
   */
  private holderOf(
    value: Frame,
    mutable: boolean,
    holder: Frame,
  ): FrameHandle {
    return new FrameHandle(value.referent(), mutable).heldBy(holder, this.data);
  }

  /**
   * The refusal of a member setter's write, if its path grants none.
   *
   * The first name of the path sets the authority (spec a21/18): it must
   * carry the effect marker, and no later name grants or withholds any.
   */
  private memberRefusal(path: MemberPath): Frame | undefined {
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
    return undefined;
  }

  /**
   * What this pending declaration's path holds now, read as a name is, as the
   * handle a member write goes through.
   */
  private pathRead(scope: EvaluationScope): Frame {
    if (this.receiverPath) {
      // The receiver's authority is what the call was given: the receiver
      // itself or its functional copy in a mutating method, and none else.
      const state = this.receiverPath;
      return new FrameHandle(
        state.receiver.referent(),
        authorizedReceiverWriteTarget(state) !== undefined,
      );
    }
    if (this.member) {
      const read = FrameSymbol.for(this.data).setter(scope.writeTarget)
        .called_by(this.member.holder);
      if (read.is.error === true || read instanceof FrameHandle) return read;
      // The read answered a copy, so the write goes to what the member holds.
      const holder = this.member.holder;
      return this.holderOf(
        holder.unwrap().get(this.data, this.member.origin),
        holder.isMutable(),
        holder,
      );
    }
    const name = new FrameSymbol(this.data);
    const read = name.lookupIn(scope);
    if (read === undefined || read.value.is.error) return name.in(scope);
    // A path through a name that holds a name writes what that name holds,
    // with that name's marker (spec a25/24i §3).
    const followed = read.value.heldPath();
    if (followed) return followed;
    // A resumed walk reads its closure's scope and never writes it (a17).
    if (isResumedLookup(read.context)) {
      return Frame.error(`$!.resumed-write .${this.data}`);
    }
    const projected = name.projectRead(
      read.value,
      read.context,
      read.origin,
      scope,
    );
    if (projected instanceof FrameHandle || projected.is.error === true) {
      return projected;
    }
    // A read projects a copy of a value it hands out no handle for, and a
    // write must land in what the name holds.
    return this.holderOf(
      read.value,
      read.context instanceof FrameHandle
        ? read.context.isMutable()
        : touchesIdentity(this.data),
      read.context,
    );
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

  /**
   * The setter of this name in what `holder` holds, written through it as a
   * member setter is: every check reads the slot as it is, and only a write
   * that passes them copies a shared target into its place (spec a25/27e F2).
   */
  public setterThrough(holder: FrameHandle, origin: Frame): FrameSymbol {
    const setter = this.setter(holder.unwrap());
    setter.member = {
      holder,
      via: this.data,
      head: this.data,
      origin,
      scope: EvaluationScope.from([holder.unwrap()]),
    };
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
    return schema;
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
    // The explicit parent is a read in receiver position, whatever kind of
    // frame it is, so a path through it writes nothing. Declaration paths
    // were handled above; an ordinary unparented value answers nil.
    if (this.readsNextFrame()) {
      const receiver = context.referent();
      return receiver.hasDeclaredParent()
        ? new FrameHandle(receiver.parent.referent(), false)
        : Frame.nil;
    }
    // A sign is unary while its left side waits for a value, written with a
    // dot or without one (spec a30/07). A name that waits was a path, above.
    if (
      this.is.address === true && FrameOperator.hasPrefix(this.data) &&
      context.awaitsValue()
    ) {
      return new PendingSign(context, new FrameOperator(this.data));
    }
    // The comparator takes one value, the one on its left (spec a31/05).
    if (this.is.address === true && FrameOperator.takesOne(this.data)) {
      return context.asContrast();
    }
    // So does `.!`, which answers the other side of that value. One with no
    // other side is asked for a member of that name, below.
    if (this.asksOpposite()) {
      const opposite = context.opposite();
      if (opposite) return opposite;
    }
    // A size operator answers for the receiver itself rather than looking a
    // name up, so the scope a value was read from never answers for it (#411).
    const sizeKey = this.sizeOperatorKey();
    if (sizeKey !== undefined) return context.referent().sizeFor(sizeKey);
    if (this.is.address === true && this.data === "####") {
      const ranked = Frame.diaphoric?.(context.referent());
      if (ranked !== undefined) return ranked;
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
    return this.in([context.followed()]);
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
   * What nil answers when this name is applied to it as a receiver, or
   * undefined when nil knows no such name and so answers the name itself.
   * Nil looks a size and a dotted operator up as every receiver does (#411,
   * spec a32/01, 3.1): `() .+ 1` is `() + 1`, where it once bound a name `+`.
   * The global table is all nil can find a name in, since it holds nothing
   * and was read from no scope.
   */
  public askedOfNil(): Frame | undefined {
    if (this.is.address !== true) return undefined;
    const known = this.sizeOperatorKey() !== undefined ||
      !globalOperation(this.data, Frame.nil).is.missing;
    return known ? this.called_by(Frame.nil) : undefined;
  }

  /**
   * A name spelled as an operation of HC's own table is that operator, `.&`,
   * so it takes the value on its left as the bare spelling does (#674). After
   * a name that waits for its value it is a name: a path, `.o .+ {…}`, or the
   * name an alias holds, `@plus .+`.
   */
  public override operatesOn(left: Frame): boolean {
    return this.is.address === true &&
      FrameSymbol.namesOperatorAfter(left, this.data);
  }

  /**
   * Whether the name spelled `.spelling`, written after `left`, is the
   * operator of that spelling. The source name asks this before it is read,
   * and the name it reads as asks it again.
   */
  public static namesOperatorAfter(left: Frame, spelling: string): boolean {
    const named = left.isSymbol() && left.is.address === true &&
      left.awaitsValue();
    return !named && spelling !== FrameSymbol.NEXT_FRAME &&
      (FrameOperator.takesOne(spelling) ||
        !globalOperation(spelling, Frame.nil).is.missing);
  }

  /** Whether this is `.!`, which reads the other side of the value before it. */
  private asksOpposite(): boolean {
    return this.is.address === true && this.data === FrameSymbol.OPPOSITE;
  }

  /**
   * Whether this is a name nil answers for when it is a receiver, so that a
   * statement which opens with it declares it and does not ask nil: a size
   * operator (#411), or `.!`.
   */
  public asksReceiver(): boolean {
    return this.sizeOperatorKey() !== undefined || this.asksOpposite();
  }

  /**
   * Whether this is `.^`, which reads the next frame. The bare `^` writes it,
   * so this one name is not the operator of its spelling.
   */
  private readsNextFrame(): boolean {
    return this.is.address === true && this.data === FrameSymbol.NEXT_FRAME;
  }

  /** The spelling of `.^`. */
  private static readonly NEXT_FRAME = "^";

  /** The name that reads the other side of a value, as `.!`. */
  private static readonly OPPOSITE = "!";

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
 * enumerating it answers a FrameCharacter. Both contribute character content,
 * and a program cannot tell them apart: a character compares, orders and joins
 * as the one-character text that prints the same (spec a28/10c §1).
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

  /** A character joins what follows it as its one-character text would. */
  public override apply(argument: Frame): Frame {
    return concatenateText(this, argument);
  }

  /** A character repeats as its one-character text would. */
  public override repetitionFor(count: bigint): Frame {
    return repeatText(this, count);
  }

  /** HC's character type compares as text (spec a28/10c §1). */
  public override valueType(): unknown {
    return FrameString;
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

/**
 * A sign whose left side was still waiting for a value: `5 - -` or `.x -`
 * before its number. The value it is given is signed, then handed on, so
 * another sign may follow it (spec a30/07).
 */
class PendingSign extends Frame {
  constructor(private readonly left: Frame, private readonly sign: Frame) {
    super();
  }

  public override awaitsValue(): boolean {
    return true;
  }

  public override call(argument: Frame, parameter: Frame = Frame.nil): Frame {
    // Nil has no plus, and applied to that operator would answer the operator.
    const answer = this.sign.call(argument, parameter);
    const signed = answer === this.sign
      ? this.sign.apply(argument, parameter)
      : answer;
    return signed.is.error === true ? signed : this.left.call(signed);
  }

  public override toString(): string {
    return `${this.left} ${this.sign}`;
  }
}

/** The types some operator spellings name, by spelling. */
const namedTypes = new Map<string, () => Frame>();

/**
 * The global operation under `key`, with `origin` as its left operand, or
 * missing when the table has none (015.02).
 */
const globalOperation = (key: string, origin: Frame): Frame => {
  const globals = Frame.globals as unknown as {
    operation?: (key: string, origin: Frame) => Frame;
  };
  return typeof globals.operation === "function"
    ? globals.operation(key, origin)
    : Frame.missing;
};

/**
 * Gives the operator spelling `operator` a type to stand for in `<…>`, as
 * `<?:>` is the type of a Contrast (spec a31). The spelling carries the
 * type's members too, so `?:.?+` is `<?:>.?+` (a31/06). The evaluator installs
 * it, because the type is written in HC, which this package cannot run.
 *
 * @param operator The spelling, such as `?:`.
 * @param type Reads the type, or the failure of loading it.
 */
export function installNamedType(operator: string, type: () => Frame): void {
  namedTypes.set(operator, type);
}

export class FrameOperator extends FrameSymbol {
  /** The comparator, which answers a value as a contrast (spec a31/05). */
  private static readonly COMPARATOR = "?:";

  /** The operators that have a prefix meaning. */
  private static readonly PREFIXES: readonly string[] = [
    "+",
    "-",
    FrameOperator.COMPARATOR,
  ];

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
      // `->` is one operator, reserved for the effect arrow, which is out of
      // the language until it is redesigned (spec a25/30). The hyphen that
      // opens it is an ordinary operator start; the `>` that would otherwise
      // redispatch to schema syntax is swallowed here so `a -> b` lexes as
      // subject, operator, operand rather than `a -` then an unterminated
      // `<...>`. Only a lone trailing `-` claims the `>`; a longer operator run
      // ending in `-` keeps the old boundary.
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

  /** Whether this spelling is the comparator, which takes one value. */
  public static takesOne(spelling: string): boolean {
    return spelling === FrameOperator.COMPARATOR;
  }

  /** Whether an operator of this spelling has a prefix meaning, as `-` has. */
  public static hasPrefix(spelling: string): boolean {
    return FrameOperator.PREFIXES.includes(spelling);
  }

  constructor(source: string, meta: Context = NilContext) {
    super(source, meta);
    this.operator = source;
    this.is.operator = true;
  }

  public static Accepts(char: string): boolean {
    return FrameOperator.OPERATOR_CHARS.test(char);
  }

  /**
   * How an operator of this spelling is written after its left operand: as
   * it is when the spelling starts an operator, and as a name, `.<`, when it
   * would start something else (spec a32/01, 1.4).
   */
  public static written(spelling: string): string {
    return FrameOperator.OPERATOR_START.test(spelling.charAt(0))
      ? spelling
      : `.${spelling}`;
  }

  public override in(input: EvaluationInput = []): Frame {
    const receiverState = EvaluationScope.from(input).receiverState;
    if (!receiverState) return this;
    const bound = this.copy();
    bound.receiverState = receiverState;
    return bound;
  }

  /**
   * An operator applied to a value has no left operand, so it is refused rather
   * than dropped (a30/05). `+` and `-` have a prefix meaning only for a value
   * that answers them before this is asked, and `?:` has one for every value.
   */
  public override apply(argument: Frame, _parameter: Frame): Frame {
    if (this.operator === FrameOperator.COMPARATOR) {
      return argument.asContrast();
    }
    return Frame.error(`$!.operator-operand-missing ${this.operator}`);
  }

  public override operatesOn(_left: Frame): boolean {
    return true;
  }

  /** An operator that opens an expression waits for the value it applies to. */
  public override awaitsValue(): boolean {
    return true;
  }

  /**
   * Nil is one side of a Contrast, so minus in front of it answers the other
   * and `?:` answers nil (spec a31/04, a31/05). Applied to any other operator
   * nil answers the operator.
   */
  public override call(
    argument: Frame,
    parameter: Frame = Frame.nil,
    receiverState?: ReceiverState,
  ): Frame {
    if (argument === Frame.nil) {
      if (this.operator === "-") return Frame.all;
      if (this.operator === FrameOperator.COMPARATOR) return Frame.nil;
    }
    return super.call(argument, parameter, receiverState);
  }

  /** In a type, a spelling that names a type is that type. */
  public override asTypeTerm(): Frame {
    return namedTypes.get(this.operator)?.() ?? this;
  }

  /** Whether this spelling already names a type, as `?:` does. */
  public namesType(): boolean {
    return namedTypes.has(this.operator);
  }

  /** A spelling that names a type answers for what the type declares. */
  protected override lookup_here(key: string, origin: MetaFrame): Frame {
    const own = super.lookup_here(key, origin);
    if (!own.is.missing || !this.namesType()) return own;
    const type = this.asTypeTerm();
    return type.is.error ? own : this.lookup_here_on(type, key, origin);
  }

  public override called_by(context: Frame): Frame {
    // A sign is unary while its left side waits for a value, whatever the
    // spacing, and binary once there is one (spec a30/07).
    if (FrameOperator.hasPrefix(this.operator) && context.awaitsValue()) {
      return new PendingSign(context, this);
    }
    // The comparator takes one value, so it answers the same for the value on
    // its left as for one on its right.
    if (this.operator === FrameOperator.COMPARATOR) return context.asContrast();
    // A bare operator is the dotted name with the dot left out (#674), so
    // what the left operand holds under the operator's name answers it,
    // whichever operator it is. It is found in the operand and along its
    // `.^`, and never in the scope the operand was read from, so an operator
    // written in a closure's body does not find the frame that is running by
    // way of a load read back from it (015.02). `..` as the left operand goes
    // on looking the same way (#677). Otherwise HC's own table answers.
    const declared = context.declaredOperator(this.data);
    if (declared) return declared;
    const resolved = globalOperation(this.data, context);
    const value = resolved.is.missing
      ? FrameSymbol.for(this.data).called_by(context)
      : resolved;
    return value instanceof FrameCurry && this.receiverState
      ? value.withReceiverState(this.receiverState)
      : value;
  }
}
