import { type EvaluationRoots, Frame } from "./frame.ts";
import type { FrameLazy } from "./frame-lazy.ts";
import { BoundMethod } from "./bound-method.ts";
import { carryEffects } from "./effect-registry.ts";
import { methodEffect } from "./effect-marker.ts";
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
    private readonly copyOnWrite?: WeakSet<Frame>,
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
   * copied first, and the copy put where this handle read it, so the write
   * never shows through another binding: the writer gets the copy. Its holder
   * is resolved the same way first, so a path copies top-down. A copy made
   * for a marked writer keeps the arrows registered on what it replaces.
   *
   * During a functional update (#401) only the call's own copies may be
   * written, so a target held outside them answers nothing and the write
   * meets `$!.copy-on-write-boundary`.
   */
  public copyOnWriteTarget(): Frame | undefined {
    const graph = this.copyOnWrite;
    if (graph ? graph.has(this.target) : !this.target.isShared()) {
      return this.target;
    }
    const holder = this.holder instanceof FrameHandle
      ? this.holder.copyOnWriteTarget()
      : this.holder;
    if (!holder || (graph && !graph.has(holder))) {
      return graph ? undefined : this.target;
    }
    const copy = this.target.writeCopy();
    if (
      !FrameHandle.place(holder, this.target, copy, this.key) &&
      !FrameHandle.placeAtOwner(holder, this.target, copy, this.key)
    ) {
      return graph ? undefined : this.target;
    }
    graph?.add(copy);
    if (!graph && this.mutable) carryEffects(this.target, copy);
    this.target = copy;
    return copy;
  }

  /**
   * Puts `copy` where `holder` holds `member`, under `key` or in its declared
   * parents, and answers whether it found the slot. A shared parent on the way
   * is copied into the link that reaches it first, so an inherited slot the
   * write changes is the writer's own.
   */
  private static place(
    holder: Frame,
    member: Frame,
    copy: Frame,
    key?: string,
  ): boolean {
    if (holder.installCopy(member, copy, key)) return true;
    if (!holder.hasDeclaredParent()) return false;
    const parent = holder.parent;
    if (!parent.isShared()) return FrameHandle.place(parent, member, copy, key);
    const parentCopy = parent.writeCopy();
    if (!FrameHandle.place(parentCopy, member, copy, key)) return false;
    return holder.installCopy(parent, parentCopy);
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
    key?: string,
  ): boolean {
    const binding = key === undefined ? undefined : holder.resolve(key);
    return binding !== undefined &&
      (binding.owner as Frame).installCopy(member, copy, binding.key);
  }

  /** A handle already says whether its reader may write; keep it as it is. */
  public override readOnly(): Frame {
    return this;
  }

  /** A handle is transparent to equality: it compares as its target. */
  public override referent(path = new Set<Frame>()): Frame {
    return this.referenceThrough(this.target, path);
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
        this.copyOnWrite,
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

  /** Copy provenance carried across dotted aggregate traversal. */
  public copyOnWriteScope(): WeakSet<Frame> | undefined {
    return this.copyOnWrite;
  }

  /** Resolve target-local array and metadata values without following target.up. */
  protected override lookup_here(key: string, origin: MetaFrame): Frame {
    return this.readContext
      ? this.lookup_here_on(this.target, key, origin)
      : super.lookup_here(key, origin);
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
  protected override lookup_result(value: Frame, key: string): Frame {
    if (value.isClosure() && !Frame.isIndexKey(key)) {
      const effect = methodEffect(key);
      if (effect.mutating && this.mutable) {
        this.copyOnWriteTarget();
      }
      return new BoundMethod(
        value,
        this.target,
        this.mutable,
        effect,
        this.copyOnWrite,
        this.readContext,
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
    const effect = methodEffect(declared.key);
    if (effect.mutating && this.mutable) this.copyOnWriteTarget();
    const result = new BoundMethod(
      declared.method as FrameLazy,
      this.target,
      this.mutable,
      effect,
      this.copyOnWrite,
      this.readContext,
    ).call(argument, parameter);
    return result.is.void ? this : result;
  }

  public override toString(): string {
    return this.target.toString();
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

  public override visibleKeys(): string[] {
    return this.target.visibleKeys();
  }
}
