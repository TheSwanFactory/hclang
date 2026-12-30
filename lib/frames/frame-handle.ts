import { type EvaluationRoots, Frame, placeAlong } from "./frame.ts";
import type { FrameLazy } from "./frame-lazy.ts";
import { BoundMethod } from "./bound-method.ts";
import { guardWrite } from "./write-guard.ts";
import { methodEffect } from "./effect-marker.ts";
import { inquiry, Unsettled } from "./inquiry.ts";
import type { MetaFrame } from "./meta-frame.ts";
import type { Context } from "./context.ts";

/**
 * A name's effect-qualified reference to a value.
 *
 * The handle's charter is that reference and nothing more. Two rules define it:
 *
 * - **Transparency.** Wrapping must not change what a value prints, equals,
 *   exposes, or answers when applied, so rendering, data, metadata, array
 *   views, and application all delegate to the target. A handle is invisible to
 *   comparison, and assignment unwraps it, so a mutation lands on the same
 *   frame it would have without the wrapper.
 * - **Target lookup.** A handle created by symbol lookup records the scope it
 *   was read in, for that read's evaluation roots only. Lookup stays live on
 *   the target and its declared parents and never falls back to that scope, so
 *   the path a value was reached by supplies no names (#400). Legacy
 *   programmatic handles without a read context retain their original target
 *   traversal.
 *
 * Discovering a method here yields a `BoundMethod`; the effect rules for that
 * pairing belong to it, not to the handle.
 */
export class FrameHandle extends Frame {
  constructor(
    private target: Frame,
    private readonly mutable: boolean,
    private readonly readContext?: Frame,
  ) {
    super();
    // Preserve the historical programmatic link. Contextual lookup overrides
    // traversal below, so a shared target never needs to acquire this context.
    this.up = target;
  }

  /** The frame this handle was read from, and the key it was read under. */
  private holder?: Frame;
  private key?: string;

  public unwrap(): Frame {
    return this.target;
  }

  /**
   * An aggregate stores what a name refers to, never the name's handle:
   * authority belongs to the place a write goes through (spec a25/27a).
   */
  public override forBinding(): Frame {
    return this.target;
  }

  /**
   * Records where this handle's target is held, `holder` under `key`, so a
   * write through it can put a copy of a shared target there (spec a25/27a).
   */
  public heldBy(holder: Frame, key?: string): this {
    this.holder = holder;
    this.key = key;
    return this;
  }

  /**
   * The target a write through this handle lands on (spec a25/27a §1).
   *
   * A target only one binding holds is written in place. A shared one is
   * copied first, and the copy put in the exact slot this handle read it from,
   * so the write never shows through another binding: the writer gets the
   * copy. Its holder is resolved the same way first, so a path copies
   * top-down. The place decides every write, inside a functional update too
   * (spec a25/27e T4), and the write guard is asked of the target before any
   * copy is made (spec a25/27e F2).
   */
  public writeTarget(): Frame {
    // The holder first: a holder copied for this write holds the target a
    // second time, so the target is then shared and copied too.
    const holder = this.holder instanceof FrameHandle
      ? this.holder.writeTarget()
      : this.holder;
    const key = this.key;
    if (!holder || key === undefined) return this.target;
    const owner = FrameHandle.ownSlot(holder, this.target, key);
    if (!this.target.isShared()) return this.target;
    guardWrite(this.target);
    const copy = this.target.writeCopy();
    const placed = owner
      ? owner.frame.installCopy(this.target, copy, owner.key)
      : FrameHandle.placeAtOwner(holder, this.target, copy, key);
    if (!placed) return this.target;
    this.target = copy;
    return copy;
  }

  /**
   * The frame whose own slot holds `member` under `key`, `holder` or one of
   * its declared parents, with the slot's key, or undefined when the name was
   * found in no slot of theirs. Each shared parent on the way is first copied
   * into the link that reaches it, top-down, so the slot the write changes is
   * the writer's own (spec a25/27a §1).
   */
  private static ownSlot(
    holder: Frame,
    member: Frame,
    key: string,
  ): { frame: Frame; key: string } | undefined {
    const chain: Frame[] = [];
    let slot: string | undefined;
    for (let frame = holder;; frame = frame.parent) {
      chain.push(frame);
      slot = FrameHandle.slotKey(frame, member, key);
      if (slot !== undefined) break;
      if (!frame.hasDeclaredParent() || chain.includes(frame.parent)) {
        return undefined;
      }
    }
    let owner = chain[0];
    for (const parent of chain.slice(1)) {
      if (!parent.isShared()) {
        owner = parent;
        continue;
      }
      guardWrite(parent);
      const copy = parent.writeCopy();
      owner.installCopy(parent, copy, "^");
      owner = copy;
    }
    return { frame: owner, key: slot };
  }

  /** The key `frame` holds `member` under for the name `key`, by visibility. */
  private static slotKey(
    frame: Frame,
    member: Frame,
    key: string,
  ): string | undefined {
    return [key, `_${key}`, `__${key}`].find((slot) =>
      frame.holdsAt(slot, member)
    );
  }

  /**
   * Puts `copy` in the binding `key` resolves to from `holder`, when the name
   * was found in a scope that encloses it rather than in its own slots or
   * declared parents: a closure reads the names it was written among.
   */
  private static placeAtOwner(
    holder: Frame,
    member: Frame,
    copy: Frame,
    key: string,
  ): boolean {
    const binding = holder.resolve(key);
    return binding !== undefined &&
      (binding.owner as Frame).installCopy(member, copy, binding.key);
  }

  /** A handle already says whether its reader may write; keep it as it is. */
  public override readOnly(): Frame {
    return this;
  }

  /** A handle is transparent to equality: it compares as its target. */
  public override referent(path: Set<Frame> = new Set<Frame>()): Frame {
    return this.referenceThrough(this.target, path);
  }

  /** In a type, a name of a list means what the list means there. */
  public override asTypeTerm(): Frame {
    const referent = this.referent();
    const term = referent.asTypeTerm();
    return term === referent ? this : term;
  }

  public override sizeFor(key: string): Frame {
    return this.referent().sizeFor(key);
  }

  public override nativeSize(path: Set<Frame>): bigint | Frame {
    return this.referent().nativeSize(path);
  }

  public override equals(other: Frame): Frame {
    return this.target.equals(other);
  }

  public override typeEquals(other: Frame): Frame {
    return this.target.typeEquals(other);
  }

  /** Whether the name that produced this handle carried the effect marker. */
  public isMutable(): boolean {
    return this.mutable;
  }

  /** An answer reached through this handle keeps it, read-only. */
  public override withoutAuthority(): Frame {
    return this.withoutWriteAuthority();
  }

  /** Retains this live reference while withholding its write capability. */
  public withoutWriteAuthority(): FrameHandle {
    return this.mutable
      ? new FrameHandle(
        this.target,
        false,
        this.readContext,
      )
      : this;
  }

  /** The scope this read happened in, which supplies roots but never names. */
  public readContextFrame(): Frame | undefined {
    return this.readContext;
  }

  public override evaluationRoots(): EvaluationRoots | undefined {
    return this.readContext?.evaluationRoots();
  }

  /** Resolve target-local array and metadata values without following target.up. */
  protected override lookup_here(key: string, origin: MetaFrame): Frame {
    return this.readContext
      ? this.lookup_here_on(this.target, key, origin)
      : super.lookup_here(key, origin);
  }

  /**
   * Where a lookup starts at a projection, its target answers as a start: a
   * number composes a key and an aggregate reads its elements (spec a28/10h).
   */
  protected override lookup_start(key: string, origin: MetaFrame): Frame {
    return this.readContext
      ? this.lookup_start_on(this.target, key, origin)
      : super.lookup_start(key, origin);
  }

  protected override lookup_links(): Frame[] {
    if (!this.readContext) return [this.target];

    const links: Frame[] = [];
    if (this.target.hasDeclaredParent()) links.push(this.target.parent);
    return links;
  }

  /**
   * A closure found under a field is a method of the target, so it answers
   * bound to it. One found under an element index is data the target holds,
   * so it answers as itself, as it does when read from a literal or by
   * iteration: `xs.0 === C` holds for `.xs [C]`.
   */
  protected override lookup_result(
    value: Frame,
    key: string,
    owner: MetaFrame = this,
  ): Frame {
    if (value.isClosure() && !Frame.isIndexKey(key)) {
      const effect = methodEffect(key);
      const place = owner === this
        ? 0
        : placeAlong(this.target, owner as Frame);
      if (effect.mutating && this.mutable) this.writeTarget();
      return new BoundMethod(
        value,
        this.target,
        this.mutable,
        effect,
        this.readContext,
        place,
      );
    }
    return value;
  }

  /** Keeps explicit dotted lookup tied to the caller, not this wrapper. */
  public override get_here(_key: string, _origin: MetaFrame = this): Frame {
    return Frame.missing;
  }

  public override called_by(context: Frame, parameter: Frame): Frame {
    return context.apply(this.target, parameter);
  }

  /** Transparency covers application: a named aggregate collects like its literal. */
  public override collects(): boolean {
    return this.target.collects();
  }

  /**
   * Applying through a name answers what applying the value would, without
   * writing through the name. A collect lands on a fresh aggregate, so `xs 3`
   * answers a new array and `xs` is unchanged, whether or not the name is
   * mutable: a write goes through a mutating method or `@`, never a collect.
   * An aggregate that declares its own application (#375) is the exception
   * by declaration: its `apply_` method writes like any mutating method.
   */
  public override apply(argument: Frame, parameter: Frame): Frame {
    const declared = this.target.applicationMethod();
    if (!declared) {
      return this.target.collectingCopy().apply(argument, parameter);
    }
    // A declared application is a method, so this name's mutability decides
    // whether it writes the target or answers an updated copy, and a nil
    // answer leaves the accumulator as it was (`applyDeclared`, in
    // `declared-protocol.ts`).
    // A value applied to a type is cast to it (spec a34), and writes nothing.
    const cast = argument.referent().castOfDeclared(this.target);
    if (cast !== undefined) return cast;
    const effect = methodEffect(declared.key);
    if (effect.mutating && this.mutable) this.writeTarget();
    const result = new BoundMethod(
      declared.method as FrameLazy,
      this.target,
      this.mutable,
      effect,
      this.readContext,
      declared.place,
    ).call(argument, parameter);
    if (inquiry()?.standsIn(result)) throw new Unsettled("apply");
    return result.is.void ? this : result;
  }

  public override toString(): string {
    return this.target.toString();
  }

  public override sourceString(): string {
    return this.target.sourceString();
  }

  public override dataString(): string {
    return this.target.dataString();
  }

  public override metadataView(): Context {
    return this.target.metadataView();
  }

  public override asArray(): Frame[] {
    return this.target.asArray();
  }

  public override elements(): Frame[] {
    return this.target.elements();
  }

  public override operands(): Frame[] {
    return this.target.operands();
  }

  public override visibleKeys(): string[] {
    return this.target.visibleKeys();
  }
}
