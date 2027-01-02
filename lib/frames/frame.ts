import { type Context, type IKeyValuePair, NilContext } from "./context.ts";
import { isStackOverflow } from "./stack-overflow.ts";
import { renderNested } from "./stringify.ts";
import { guardWrite, noteCreated } from "./write-guard.ts";
import { copyRuntimeClass } from "./runtime-class.ts";
import type { FrameName } from "./frame-name.ts";
import type { FrameSymbol } from "./frame-symbol.ts";
import type { FrameSchema } from "./frame-schema.ts";
import type { FrameLazy } from "./frame-lazy.ts";
import type { ICurryFunction } from "../ops/frame-curry.ts";
import type { IArrayConstructor } from "./frame-list.ts";
import type { ScanResponse } from "../scan.ts";
import type { ReceiverState } from "./bound-method.ts";
import type { EvaluationInput, EvaluationScope } from "./evaluation-scope.ts";

/**
 * ISourced is a Frame with a source property.
 */
export interface ISourced extends Frame {
  /**
   * source is the source string.
   */
  source: string;
}

/**
 * An element whose evaluation exhausted the host stack, if `items` holds one.
 *
 * The mark is `Frame.recursionLimit`. An ordinary error, including the same
 * text answered by a closure, is a value and stays where it was written.
 */
export function propagatedRecursionLimit(
  items: readonly Frame[],
): Frame | undefined {
  for (const item of items) {
    if (item.is.recursionLimit === true) return item;
  }
  return undefined;
}

/** A logical lookup resolved to its physical declaration owner, key, and value. */
export type BindingResolution = {
  owner: MetaFrame;
  key: string;
  value: Frame;
};

/**
 * The binding a context itself holds under `key`, or undefined. A context is
 * a plain object, so an indexed read also answers for `Object.prototype`:
 * `constructor`, `toString` and `valueOf` would be found in every frame, as
 * host functions that are not Frames.
 */
function ownBinding(meta: Context, key: string): Frame | undefined {
  return Object.hasOwn(meta, key) ? meta[key] : undefined;
}

/** Visibility levels for logical frame bindings. */
enum Visibility {
  Public = "public",
  Protected = "protected",
  Private = "private",
}

/**
 * What one frame contributes to MetaFrame's guarded lookup traversal: its own
 * answer for a key, and how it passes on an answer found through its links.
 */
type LookupStep<T> = {
  /** The answer of the frame the lookup starts at, or undefined. */
  start(frame: MetaFrame, key: string, origin: MetaFrame): T | undefined;
  /** A linked frame's own answer for `key`, or undefined when it has none. */
  visit(frame: MetaFrame, key: string, origin: MetaFrame): T | undefined;
  /**
   * What `frame` answers for `found`, which `owner` answered: `frame` itself,
   * or a frame below it.
   */
  unwind(frame: MetaFrame, found: T, key: string, owner: MetaFrame): T;
};

/** What one traversal carries: its cycle guard, and where it goes on from. */
type LookupTrail = {
  readonly seen: Set<MetaFrame>;
  /** How many more frames the walk passes before any of them answers. */
  passing: number;
  /** The frame that answered, once one has. */
  owner: MetaFrame;
};

/** The trail of a walk that begins at `frame` and passes nothing. */
const freshTrail = (frame: MetaFrame): LookupTrail => ({
  seen: new Set<MetaFrame>(),
  passing: 0,
  owner: frame,
});

/**
 * MetaFrame is the parent class of Frame, providing methods for managing metadata.
 */
export class MetaFrame {
  /**
   * Checks if the given string is numeric
   * (to distinguish array indices from metadata keys)
   *
   * @param {string} value - The string to check.
   * @returns {boolean} `true` if the string is all numeric, `false` otherwise.
   */
  public static isInteger(value: string): boolean {
    return /^\p{N}+$/u.test(value);
  }

  /**
   * Whether a key addresses an element by index rather than naming a field.
   * An aggregate reads such a key as a position, so `xs.0` is its first
   * element, and an element is data, never a method of the aggregate.
   */
  public static isIndexKey(key: string): boolean {
    return /^\d+$/.test(key);
  }

  /**
   * id_count is a static counter, incremented to generate unique IDs.
   */
  public static id_count = 0;

  /**
   * up is the lexical parent carried by structurally nested frames and
   * per-read plumbing copies. Symbol lookup never rewrites it on a shared
   * value; identity-bearing values carry reader context in a FrameHandle.
   */
  public up: Frame = {} as Frame; // forward-declare Frame

  /**
   * parent is the declared parent: the explicit `.^` inheritance link.
   * setParent is the only path that attaches it, and it rejects cycles; a copy
   * (FrameArray.in, Frame.copy()) carries the source's existing link. It is
   * the only chain visibility authorizes against.
   */
  public parent: Frame = {} as Frame; // forward-declare Frame

  /**
   * Typed receiver capability installed only on an invocation frame.
   *
   * @ignore
   */
  public receiverState?: ReceiverState;

  /**
   * declares marks a frame that accepts declarations, so a name binds to the
   * innermost marked target instead of inferring one from context classes.
   */
  public declares = false;

  /**
   * id is a unique identifier for each Frame.
   */
  public id: string;

  /**
   * meta is a map of key-value pairs for the Frame.
   * _isNil is a flag indicating if the Frame is nil.
   */
  constructor(public meta: Context = NilContext, _isNil = false) {
    const name = this.constructor.name;
    const id = name + "." + MetaFrame.id_count++;
    this.id = "$:" + id;
    noteCreated(this as unknown as Frame);
  }

  /**
   * get_here retrieves a Frame by key from the current context.
   */
  public get_here(key: string, _origin: MetaFrame = this): Frame {
    const exact = this.resolve_here(key, _origin);
    return exact != null ? exact.value : Frame.missing;
  }

  /** Lets a projection perform another frame's local lookup without its links. */
  protected lookup_here_on(
    frame: MetaFrame,
    key: string,
    origin: MetaFrame,
  ): Frame {
    return frame.lookup_here(key, origin);
  }

  /** Lets a projection answer as another frame answers where a lookup starts. */
  protected lookup_start_on(
    frame: MetaFrame,
    key: string,
    origin: MetaFrame,
  ): Frame {
    return frame.lookup_start(key, origin);
  }

  /**
   * Lets a forwarding link search another frame's non-global lookup graph.
   *
   * `Frame.globals` stays the one final tier of the outer `get`, which
   * curries an operator with the frame that lookup started at; a forwarded
   * `get` would reach the globals early, from the wrong frame.
   */
  protected lookup_graph_on(
    frame: MetaFrame,
    key: string,
    origin: MetaFrame,
  ): Frame {
    return MetaFrame.walk(
      frame,
      MetaFrame.VALUE_STEP,
      key,
      origin,
      freshTrail(frame),
    ) ?? Frame.missing;
  }

  /**
   * Lets a forwarding link resolve a binding through another frame's
   * non-global graph.
   *
   * The binding counterpart of `lookup_graph_on`, with the same tiers, so a
   * forwarded value and its binding metadata come from the same declaration
   * owner. `Frame.globals` stays the one final tier of the outer `resolve`.
   *
   * @ignore
   */
  protected resolve_graph_on(
    frame: MetaFrame,
    key: string,
    origin: MetaFrame,
  ): BindingResolution | undefined {
    return MetaFrame.walk(
      frame,
      MetaFrame.BINDING_STEP,
      key,
      origin,
      freshTrail(frame),
    );
  }

  /**
   * Resolves a logical name to the declaration key visible from origin.
   *
   * @ignore
   */
  public resolve_here(
    key: string,
    origin: MetaFrame = this,
  ): BindingResolution | undefined {
    if (key.startsWith("__")) {
      return this.authorize(
        key,
        Visibility.Private,
        key.slice(2),
        origin,
      );
    }
    if (key.startsWith("_")) {
      return this.authorize(
        key,
        Visibility.Protected,
        key.slice(1),
        origin,
      );
    }

    const publicValue = ownBinding(this.meta, key);
    if (publicValue != null) {
      return { owner: this, key, value: publicValue };
    }
    return this.authorize(
      `_${key}`,
      Visibility.Protected,
      key,
      origin,
    ) ??
      this.authorize(
        `__${key}`,
        Visibility.Private,
        key,
        origin,
      );
  }

  /**
   * Resolves a binding through the same guarded graph as ordinary lookup.
   *
   * @ignore
   */
  public resolve(
    key: string,
    origin: MetaFrame = this,
  ): BindingResolution | undefined {
    try {
      return MetaFrame.traverse(this, MetaFrame.BINDING_STEP, key, origin);
    } catch (error) {
      // A declared-parent chain is a host recursion. Unwinding to this call
      // leaves room to answer the error instead of escaping evaluation.
      if (isStackOverflow(error)) {
        return { owner: this, key, value: Frame.recursionLimit() };
      }
      throw error;
    }
  }

  /**
   * What `.<^>` reads for a name looked up from this frame: the schema its
   * nearest declaration carries, that declaration's failure, or
   * `$!.schema-missing` for a name bound without one. Undefined when nothing
   * declares the name. A name with a schema and no value is declared, so it is
   * found wherever a bound name would be (State 002.10a, A1).
   *
   * @ignore
   */
  public resolveSchema(
    key: string,
    origin: MetaFrame = this,
  ): Frame | undefined {
    try {
      return MetaFrame.traverse(this, MetaFrame.SCHEMA_STEP, key, origin);
    } catch (error) {
      if (isStackOverflow(error)) return Frame.recursionLimit();
      throw error;
    }
  }

  /** What `.<^>` reads for a name this frame itself declares. */
  protected schema_here(key: string, origin: MetaFrame): Frame | undefined {
    const own = `${key}.<>`;
    if (Object.hasOwn(this.meta, own)) return this.meta[own];
    const binding = this.resolve_here(key, origin);
    if (!binding) return undefined;
    if (binding.value.is.error) return binding.value;
    return binding.owner.meta[`${binding.key}.<>`] ??
      Frame.error(`$!.schema-missing .${key}`);
  }

  /**
   * The frame whose own declaration `resolveSchema` reads for `key`, so two
   * names declared alike in two places are told apart (spec a31/08). Undefined
   * when the name has a value or nothing declares it.
   *
   * @ignore
   */
  public schemaOwner(
    key: string,
    origin: MetaFrame = this,
  ): MetaFrame | undefined {
    return MetaFrame.traverse(this, MetaFrame.OWNER_STEP, key, origin);
  }

  /** What `schemaOwner` finds in this frame itself. */
  protected owner_here(key: string, _origin: MetaFrame): MetaFrame | undefined {
    return Object.hasOwn(this.meta, `${key}.<>`) ? this : undefined;
  }

  /** The owner counterpart of `resolve_graph_on`, for a forwarding link. */
  protected owner_graph_on(
    frame: MetaFrame,
    key: string,
    origin: MetaFrame,
  ): MetaFrame | undefined {
    return MetaFrame.walk(
      frame,
      MetaFrame.OWNER_STEP,
      key,
      origin,
      freshTrail(frame),
    );
  }

  /** The schema counterpart of `resolve_graph_on`, for a forwarding link. */
  protected schema_graph_on(
    frame: MetaFrame,
    key: string,
    origin: MetaFrame,
  ): Frame | undefined {
    return MetaFrame.walk(
      frame,
      MetaFrame.SCHEMA_STEP,
      key,
      origin,
      freshTrail(frame),
    );
  }

  /**
   * Get a frame by key through one guarded lookup traversal.
   *
   * Subclasses customize only local lookup, links, and successful-result
   * transformation. The traversal itself stays here so a virtual override
   * cannot accidentally discard cycle state. Declared parents precede lexical
   * scope, and globals are consulted once after the complete scope graph.
   */
  public get(key: string, origin: MetaFrame = this): Frame {
    try {
      return MetaFrame.traverse(this, MetaFrame.VALUE_STEP, key, origin) ??
        Frame.missing;
    } catch (error) {
      if (isStackOverflow(error)) return Frame.recursionLimit();
      throw error;
    }
  }

  /** Local behavior used by the guarded lookup driver. */
  protected lookup_here(key: string, origin: MetaFrame): Frame {
    return this.get_here(key, origin);
  }

  /**
   * What the frame a lookup starts at answers itself. A linked frame answers
   * only `lookup_here`: a declared parent passes on its names, never its
   * elements, which belong to the frame that holds them (spec a28/10h).
   */
  protected lookup_start(key: string, origin: MetaFrame): Frame {
    return this.lookup_here(key, origin);
  }

  /**
   * What this frame answers for a name asked of it, as a call asks its
   * argument for a closure's bare names. A key selected with a dot may compose
   * a value, as a unit does in `9.8.m`; a name never does, so a frame that
   * composes keys answers only its bindings here (State 002.10a, A3).
   */
  protected lookup_own(key: string, origin: MetaFrame): Frame {
    return this.lookup_start(key, origin);
  }

  /** Non-global links in lookup precedence order. */
  protected lookup_links(): Frame[] {
    const links: Frame[] = [];
    if (this.parent && !this.parent.is.missing) {
      links.push(this.parent);
    }
    if (
      this.up && !this.up.is.missing && this.up !== Frame.globals
    ) {
      links.push(this.up);
    }
    return links;
  }

  /**
   * Allows wrappers to transform a value found anywhere below them.
   *
   * It never turns a found value into a miss. The traversal stops at the
   * first frame that answers, so a miss here would end the lookup instead of
   * trying the next link. The one override, `FrameHandle.lookup_result`,
   * answers a `BoundMethod` or the value.
   */
  protected lookup_result(
    result: Frame,
    _key: string,
    _owner: MetaFrame = this,
  ): Frame {
    return result;
  }

  /**
   * How many frames of the walk a lookup that starts at this frame passes
   * before any of them answers, this frame first (#677). None, unless this
   * frame stands for a place part-way along a walk, as `..` does.
   */
  protected lookup_passes(): number {
    return 0;
  }

  /**
   * The value step of the traversal: a frame answers what its local lookup
   * finds, and passes a value found below it through `lookup_result`.
   */
  private static readonly VALUE_STEP: LookupStep<Frame> = {
    start(frame, key, origin): Frame | undefined {
      const local = frame.lookup_start(key, origin);
      return local.is.missing ? undefined : local;
    },
    visit(frame, key, origin): Frame | undefined {
      const local = frame.lookup_here(key, origin);
      if (local.is.missing) return undefined;
      return local;
    },
    unwind(frame, found, key, owner): Frame {
      return frame.lookup_result(found, key, owner);
    },
  };

  /**
   * The binding step of the traversal: a frame answers the declaration that
   * `resolve_here` finds, and passes a binding found below it on unchanged.
   */
  private static readonly BINDING_STEP: LookupStep<BindingResolution> = {
    start(frame, key, origin): BindingResolution | undefined {
      return frame.resolve_here(key, origin);
    },
    visit(frame, key, origin): BindingResolution | undefined {
      return frame.resolve_here(key, origin);
    },
    unwind(_frame, found): BindingResolution {
      return found;
    },
  };

  /** The schema step of the traversal: `schema_here`, passed on unchanged. */
  private static readonly SCHEMA_STEP: LookupStep<Frame> = {
    start(frame, key, origin): Frame | undefined {
      return frame.schema_here(key, origin);
    },
    visit(frame, key, origin): Frame | undefined {
      return frame.schema_here(key, origin);
    },
    unwind(_frame, found): Frame {
      return found;
    },
  };

  /** The owner step of the traversal: `owner_here`, passed on unchanged. */
  private static readonly OWNER_STEP: LookupStep<MetaFrame> = {
    start(frame, key, origin): MetaFrame | undefined {
      return frame.owner_here(key, origin);
    },
    visit(frame, key, origin): MetaFrame | undefined {
      return frame.owner_here(key, origin);
    },
    unwind(_frame, found): MetaFrame {
      return found;
    },
  };

  /**
   * The one guarded lookup traversal, behind `get`, `resolve`,
   * `resolveSchema` and `schemaOwner`.
   *
   * It visits `start` and allocates its cycle guard only after that local
   * miss, so a local hit allocates nothing. It then walks `lookup_links()`
   * depth first, declared parents before lexical scope, and consults
   * `Frame.globals` once after the whole scope graph. Every answer unwinds
   * through `start`, and is told which frame answered.
   *
   * A start with `lookup_passes()` walks the same frames in the same order,
   * and that many are silent. So the walk only goes forward, and one that
   * passes every frame still asks HC's own table.
   */
  private static traverse<T>(
    start: MetaFrame,
    step: LookupStep<T>,
    key: string,
    origin: MetaFrame,
  ): T | undefined {
    const passes = start.lookup_passes();
    if (passes === 0) {
      const local = step.start(start, key, origin);
      if (local !== undefined) return step.unwind(start, local, key, start);
    }

    // Allocate traversal state only after an immediate local miss.
    const trail: LookupTrail = {
      seen: new Set<MetaFrame>([start]),
      passing: Math.max(passes - 1, 0),
      owner: start,
    };
    for (const link of start.lookup_links()) {
      const found = MetaFrame.walk(link, step, key, origin, trail);
      if (found !== undefined) {
        return step.unwind(start, found, key, trail.owner);
      }
    }

    // Globals are the final lookup tier, even when the lexical graph cycles.
    // An operator's left operand is the frame that was asked. `origin` is the
    // frame that asks, which only grades visibility.
    const globals = Frame.globals;
    if (globals && !globals.is.missing && !trail.seen.has(globals)) {
      // HC's own table comes after every frame, so it is never passed.
      trail.passing = 0;
      const found = MetaFrame.walk(globals, step, key, start, trail);
      if (found !== undefined) return step.unwind(start, found, key, globals);
    }
    return undefined;
  }

  /**
   * The depth-first part of the traversal, without the globals tier. `frame`
   * answers, or else its links do, in order, and no frame is visited twice.
   */
  private static walk<T>(
    frame: MetaFrame,
    step: LookupStep<T>,
    key: string,
    origin: MetaFrame,
    trail: LookupTrail,
  ): T | undefined {
    if (trail.seen.has(frame)) return undefined;
    trail.seen.add(frame);

    if (trail.passing > 0) {
      trail.passing--;
    } else {
      const local = step.visit(frame, key, origin);
      if (local !== undefined) {
        trail.owner = frame;
        return step.unwind(frame, local, key, frame);
      }
    }
    for (const link of frame.lookup_links()) {
      const found = MetaFrame.walk(link, step, key, origin, trail);
      if (found !== undefined) {
        return step.unwind(frame, found, key, trail.owner);
      }
    }
    return undefined;
  }

  /**
   * set adds a new key-value pair to the current context.
   *
   * This is the single commit point for a named-property mutation, so the
   * write guard checks it here before it lands. A write that does not change
   * the stored value is not a mutation and is not checked.
   */
  public set(key: string, value: Frame): MetaFrame {
    if (this.meta === NilContext) {
      this.meta = {};
    }
    const previous = ownBinding(this.meta, key);
    // Refused before the write lands, so a refusal changes nothing.
    if (previous !== value) guardWrite(this as unknown as Frame);
    if (key === "__proto__") {
      // Assigning this key would replace the context's prototype instead of
      // binding the name, so it is defined as the own property it is.
      Object.defineProperty(this.meta, key, {
        value,
        writable: true,
        enumerable: true,
        configurable: true,
      });
    } else {
      this.meta[key] = value;
    }
    if (previous !== value) value.noteBound();
    return this;
  }

  /** Whether this frame carries an explicitly declared parent. */
  public hasDeclaredParent(): boolean {
    return this.parent != null && !this.parent.is.missing;
  }

  /**
   * setParent is the only path that may attach a declared parent, so a cyclic
   * declared chain cannot be built by a caller that forgot to check. It returns
   * an error frame when the link is refused and undefined when it is accepted.
   */
  public setParent(parent: Frame): Frame | undefined {
    if (this.wouldCreateParentCycle(parent)) {
      return Frame.error("$!.cyclic-parent .^");
    }
    const previous = this.parent;
    // As in `set`, re-setting the parent already held is not a mutation.
    if (previous !== parent) guardWrite(this as unknown as Frame);
    this.parent = parent;
    if (previous !== parent) parent.noteBound();
    return undefined;
  }

  /** Whether assigning parent would attach this frame to a cyclic chain. */
  public wouldCreateParentCycle(parent: Frame): boolean {
    const seen = new Set<MetaFrame>([this]);
    let current: Frame | undefined = parent;
    while (current && !current.is.missing) {
      if (seen.has(current)) return true;
      seen.add(current);
      current = current.parent;
    }
    return false;
  }

  /**
   * meta_copy creates a shallow copy of the current context.
   */
  public meta_copy(): Context {
    return { ...this.meta };
  }

  /**
   * meta_keys returns an array of keys in the current context.
   */
  public meta_keys(): string[] {
    return Object.keys(this.meta);
  }

  /**
   * meta_length returns the number of keys in the current context.
   */
  public meta_length(): number {
    return this.meta_keys().length;
  }

  /**
   * meta_pairs returns an array of key-value pairs in the current context.
   */
  public meta_pairs(): Array<IKeyValuePair> {
    return Object.entries(this.meta);
  }

  /**
   * meta_string returns a string representation of the current context.
   *
   * Nested values render through the cycle guard, so metadata that reaches this
   * frame again yields an id rather than overflowing the host stack.
   */
  public meta_string(): string {
    return this.meta_pairs().map(([key, value]) => {
      if (key === Frame.kOUT) {
        return `.${key} ${value.id};`;
      }
      return `.${key} ${renderNested(value, () => value.toString())};`;
    }).join(" ");
  }

  /**
   * The binding stored under `physicalKey`, or undefined when there is none.
   * A public binding is visible from any origin, a protected one from this
   * frame or a frame whose declared parents include it, and a private one
   * from this frame only. An origin that may not see it gets
   * `$!.is-<visibility> .<key>` as the value.
   */
  private authorize(
    physicalKey: string,
    visibility: Visibility,
    key: string,
    origin: MetaFrame,
  ): BindingResolution | undefined {
    const value = ownBinding(this.meta, physicalKey);
    if (value == null) return undefined;
    const authorized = visibility === Visibility.Public ||
      (visibility === Visibility.Private
        ? origin === this
        : this.isAncestorOf(origin));
    if (authorized) {
      return { owner: this, key: physicalKey, value };
    }
    return {
      owner: this,
      key: physicalKey,
      value: Frame.error(`$!.is-${visibility} .${key}`),
    };
  }

  /**
   * isAncestorOf walks the declared parent chain only. Lexical nesting and
   * syntactic containment confer no protected access: an inner aggregate or an
   * unrelated peer's method is not a descendant.
   */
  private isAncestorOf(origin: MetaFrame): boolean {
    for (const frame of declaredChain(origin as Frame)) {
      if (frame === (this as MetaFrame)) return true;
    }
    return false;
  }
}

/**
 * A frame and its declared parents, nearest first: `start`, then each
 * `parent` while `hasDeclaredParent()` holds. It never follows a lexical `up`
 * link, and it never yields a frame twice, so a walk over it ends even if a
 * chain cycles.
 */
export function* declaredChain(
  start: Frame,
): Generator<Frame, void, undefined> {
  const seen = new Set<Frame>();
  let current: Frame | undefined = start;
  while (current && !seen.has(current)) {
    seen.add(current);
    yield current;
    current = current.hasDeclaredParent() ? current.parent : undefined;
  }
}

/**
 * How many steps along `.^` from `start` the frame `owner` is, 0 for `start`
 * itself, or undefined when it is not on that chain.
 *
 * A place and not a frame, because a write copies a shared frame into the
 * link that reaches it: the copy has the same place, and is another frame.
 */
export function placeAlong(start: Frame, owner: Frame): number | undefined {
  const target = owner.referent();
  let place = 0;
  for (const frame of declaredChain(start)) {
    if (frame.referent() === target) return place;
    place++;
  }
  return undefined;
}

/**
 * Flags map strings to booleans.
 */
export type Flags = { [key: string]: boolean };

/** Named evaluator roots carried by explicit scope references and projections. */
export type EvaluationRoots = {
  fileScope: Frame;
  hostNamespace: Frame;
};

/**
 * A method an aggregate declared as its application, with the key it used
 * and how many steps along the aggregate's `.^` it was found.
 */
export type DeclaredApplication = {
  readonly key: string;
  readonly method: Frame;
  readonly place: number;
};

/**
 * inspectFlags returns a string representation of the Flags.
 *
 * @param flags
 * @returns
 */
function inspectFlags(flags: Flags): string {
  const entries = Object.entries(flags);
  if (entries.length === 0) {
    return "{}";
  }
  const result = entries.map(([key, value]) => `  ${key}: ${value}`).join(
    ",\n",
  );
  return `{\n${result}\n}`;
}

/**
 * The `Any` type represents a value that can be primitives or Frames
 * (used primarily for parsing).
 */
export type Any =
  | null
  | string
  | number
  | bigint
  | boolean
  | Frame
  | Array<Frame>
  | Flags
  | ICurryFunction
  | IArrayConstructor;

/**
 * What a fold of walked atoms does with each atom it meets (spec a25/27e F3):
 * each atom calls the step it stands for.
 */
export interface AtomFold {
  /** Where a word that was walked resumes, when no scope of its own holds it. */
  readonly site?: EvaluationScope;
  /** Ends the statement being read, as `;` does. */
  endStatement(): void;
  /** Ends the term being read without ending a statement, as `,` does. */
  endElement(): void;
  /** Adds a term to the statement being read. */
  push(term: Frame): void;
}

/**
 * The `Frame` class represents a instantiable frame in the system.
 * It extends the `MetaFrame` class and provides methods for
 * manipulating and interacting with frames.
 */
export class Frame extends MetaFrame {
  /**
   * kOUT is where the Frame writes output when evaluated.
   */
  public static readonly kOUT = ">>";
  /**
   * kEND is the symbol for the end of a FrameList.
   */
  public static readonly kEND = "$$";
  /**
   * kCOUNT is the size operator `.#`, an aggregate's element count (#411).
   */
  public static readonly kCOUNT = "#";
  /**
   * kLEAVES is the size operator `.##`, an aggregate's terminal count (#411,
   * issue occurrence/figure 010.02).
   */
  public static readonly kLEAVES = "##";
  /** `.###` returns a constructive raw Denum, not a signed residual. */
  public static readonly kRAW_DENUM = "###";
  /**
   * The size operators, the only names spelled with `#` (#411). Each answers
   * for its receiver through `sizeFor`, never through name lookup.
   */
  public static readonly SIZE_OPERATORS: readonly string[] = [
    Frame.kCOUNT,
    Frame.kLEAVES,
    Frame.kRAW_DENUM,
  ];
  /**
   * The numerical readings (spec a14/09): `.#+` a Denum, `.#-` a Zenum and
   * `.#=` an Anum. Each answers a value of an HC class, where a size operator
   * counts. They are read as the size operators are, through `sizeFor`.
   */
  public static readonly NUMERALS: readonly string[] = ["#+", "#-", "#="];
  /** Every name that `sizeFor` answers for its receiver. */
  public static readonly OBSERVERS: readonly string[] = [
    ...Frame.SIZE_OPERATORS,
    ...Frame.NUMERALS,
  ];
  /** `.*-`, the sign rule of a numerical value's product (spec a14/09). */
  public static readonly kSIGN_RULE = "*-";
  /**
   * BEGIN_EXPR is the symbol for the beginning of an expression.
   */
  public static readonly BEGIN_EXPR = "(";
  /**
   * END_EXPR is the symbol for the end of an expression.
   */
  public static readonly END_EXPR = ")";
  /**
   * nil is the singleton Frame '()' that represents the empty expression (false)
   */
  public static readonly nil: Frame = new Frame(NilContext, true);
  /**
   * all is the singleton Frame '<>' that represents the total type (true).
   */

  public static readonly all: Frame = new (class extends Frame {
    override toString(): string {
      return "<>";
    }

    override dataString(): string {
      return "<>";
    }

    override sizeFor(key: string): Frame {
      if (key === Frame.kCOUNT) {
        return this.observationError() ?? Frame.count(0n);
      }
      return super.sizeFor(key);
    }

    override call(argument: Frame): Frame {
      const key = argument.isSymbol() ? argument.sizeOperatorKey() : undefined;
      if (key) return this.sizeFor(key);
      return Frame.isBooleanNegation(argument) ? Frame.no() : this;
    }

    override opposite(): Frame {
      return Frame.no();
    }

    override gather(values: readonly Frame[]): Frame {
      return values.length === 0 ? this : Frame.typeOf(values);
    }
  })();

  /**
   * Makes the type that lists these values. `frame-schema.ts` installs it,
   * since the total type is defined here and a type with terms is not.
   *
   * @ignore
   */
  public static typeOf: (values: readonly Frame[]) => Frame = () => Frame.all;

  /**
   * missing is the singleton Frame '()' that represents undefined values.
   */
  public static readonly missing: Frame = new Frame(NilContext, false, true);

  /**
   * globals is the top of the lookup chain.
   *
   * It will be set to the Ops object for global operators.
   */
  public static globals: Frame = Frame.missing;

  /** Creates a runtime error value without coupling MetaFrame to FrameNote. */
  public static error(source: string): Frame {
    const error = new (class extends Frame {
      public override toString(): string {
        return source;
      }

      public override dataString(): string {
        return source;
      }

      public override call(_argument: Frame): Frame {
        return this;
      }

      /**
       * An operation on an error is an error, but collecting is not an
       * operation on the value. A refusal is a value, so an aggregate holds it
       * and reports the failure through its own contents, exactly as it already
       * holds a missing-name note. Preempting a collect would drop the refusal
       * and let the reduce answer as though nothing had gone wrong.
       */
      public override called_by(context: Frame, parameter: Frame): Frame {
        return context.collects() ? context.apply(this, parameter) : this;
      }
    })();
    error.is.error = true;
    return error;
  }

  /**
   * The system error `$!.recursion-limit`, marked so an enclosing aggregate
   * answers it instead of storing a nest the host could not finish.
   *
   * A closure answers the unmarked error: that result is a value, and an
   * aggregate holds it the way it holds any other failure.
   */
  public static recursionLimit(): Frame {
    const error = Frame.error("$!.recursion-limit");
    error.is.recursionLimit = true;
    return error;
  }

  /**
   * is captures Flags for this Frame.
   */
  public is: Flags;

  /**
   * Frames are instantiated with a meta Context.
   * They can also be explicitly declared as nil or missing.
   */
  constructor(meta = NilContext, isNil = false, isMissing = false) {
    super(meta);
    this.up = Frame.missing;
    this.parent = Frame.missing;
    this.is = {};
    if (isNil) {
      this.is.void = true;
    }
    if (isMissing) {
      this.is.missing = true;
    }
  }

  /**
   * string_open tells the parser which string can begin this Frame.
   */
  public string_open(): string {
    return Frame.BEGIN_EXPR;
  }

  /**
   * string_close tells the parser which string can end this Frame.
   */
  public string_close(): string {
    return Frame.END_EXPR;
  }

  /**
   * An index key reads the element there, whatever the frame (spec a28/08
   * §2): every value hands out keys under `&&`, and each one selects what `&`
   * hands out for it. A binding under the key comes first, as the lexer's
   * characters are bound, and a key past the elements misses as any unbound
   * key does, for every value (spec a28/08a). Only the frame the lookup
   * starts at reads its elements; a declared parent passes on names, so a key
   * past the receiver's elements misses rather than reading the parent's
   * (spec a28/10h).
   */
  protected override lookup_start(key: string, origin: MetaFrame): Frame {
    const bound = this.lookup_here(key, origin);
    if (!bound.is.missing || !Frame.isIndexKey(key)) return bound;
    return this.at(Number(key));
  }

  /**
   * The element at `index`, counting from the end when negative, or missing
   * past the elements, as any unbound key is (spec a28/08a).
   *
   * An index addresses the element plane, the one `&` iterates, so declaring a
   * property never shifts an element's index: `[.k 1; 4, 5] .0` is `4`, and
   * `{a - b} .0` is the word `a` (spec a28/08 §2).
   */
  public at(index: number): Frame {
    const elements = this.elements();
    const n = elements.length;
    if (index >= n || -index > n) return Frame.missing;
    return elements[index >= 0 ? index : n + index];
  }

  /** Named roots carried by this frame, when it is a scoped projection. */
  public evaluationRoots(): EvaluationRoots | undefined {
    return undefined;
  }

  /** Lexical continuation for values projected through this frame. */
  public projectionContext(): Frame {
    return this;
  }

  /**
   * in determines how the Frame is evaluated in the given scope.
   *
   * @param _scope
   * @returns a Frame or Frame.nil
   */
  public in(_scope: EvaluationInput = []): Frame {
    return this;
  }

  /**
   * apply returns the Frame as the result of evaluation
   * with the given argument (and optional parameter)
   *
   * @param argument
   * @param _parameter
   * @returns a Frame
   */

  public apply(argument: Frame, _parameter: Frame): Frame {
    return argument;
  }

  /**
   * called_by defautls to reversing the double-dispatch
   * and just applies the original Frame to this argument.
   *
   * @param context
   * @param _parameter
   * @returns a Frame
   */

  public called_by(context: Frame, parameter: Frame): Frame {
    if (this.is.void) {
      return context;
    }
    return context.apply(this, parameter);
  }

  /**
   * call is used to perform double-dispatch
   * to allow arguments to specify how the Frame should be evaluated.
   *
   * @param argument
   * @param parameter
   * @returns a Frame
   * @ignore
   */
  public call(
    argument: Frame,
    parameter = Frame.nil,
    _receiverState?: ReceiverState,
  ): Frame {
    if (this.is.void) {
      return Frame.isBooleanNegation(argument) ? Frame.all : argument;
    }
    return argument.called_by(this, parameter);
  }

  /**
   * Runs this value where it stands, as a conditional's branch (spec a28/08
   * §1): a closure folds its body from nil, so `_` in it reads what it reads
   * where the body was written, and any other value answers as nil applied to
   * it does, which is the value itself.
   *
   * @ignore
   */
  public runHere(receiverState?: ReceiverState): Frame {
    return this.call(Frame.nil, Frame.nil, receiverState);
  }

  /**
   * Advances an active lexical receiver by one Symbol.
   *
   * Non-lexical Frames retain the historical double-dispatch behavior. The
   * optional source is supplied only to syntax participants adapted by Lex.
   *
   * @ignore
   */
  public scan(
    argument: Frame,
    _source = "",
    _context: Frame = Frame.nil,
  ): ScanResponse {
    return this.call(argument);
  }

  /**
   * Resolves this receiver at physical end-of-input.
   *
   * @ignore
   */
  public finishInput(_source = ""): ScanResponse {
    return this;
  }

  /**
   * toString returns the string representation of the Frame
   * The default implementation is to return the meta_string
   * inside the string_open and string_close.
   * @returns a string
   */
  public override toString(): string {
    return this.string_open() + this.meta_string() + this.string_close();
  }

  /**
   * This frame as a term of source, which is as it was written. A value prints
   * its value, and a term a closure holds prints what was written, so the
   * closure reads back as itself. The two differ only for a literal whose
   * value does not print what it was written with, as `0123` does not (spec
   * a32/01, 6.2).
   */
  public sourceString(): string {
    return this.toString();
  }

  /**
   * `toString`, or a shallow rendering when the value is nested deeper than
   * the host stack. The ordinary printer still throws, so equality can tell
   * an unfinished comparison from two strings that merely look alike.
   */
  public renderWithinStack(): string {
    try {
      return this.toString();
    } catch (error) {
      if (isStackOverflow(error)) return this.renderOverflow();
      throw error;
    }
  }

  /** What `renderWithinStack` shows when `toString` exhausts the host stack. */
  protected renderOverflow(): string {
    return "$!.recursion-limit";
  }

  /**
   * equals compares two Frames for equality.
   * The default implementation is to compare their string representation.
   * A value nested deeper than the host stack answers `$!.recursion-limit`
   * rather than a host exception.
   * @param other
   * @returns either Frame.all (true) or Frame.nil (false), or the limit error
   */
  public equals(other: Frame): Frame {
    try {
      return this.toString() === other.toString() ? Frame.all : Frame.nil;
    } catch (error) {
      if (isStackOverflow(error)) return Frame.recursionLimit();
      throw error;
    }
  }

  /**
   * typeEquals is `==`: the same value, and the same type at every node.
   * It is strictly stronger than `equals`, so `3 == 3.0` is nil while
   * `3 = 3.0` holds.
   */
  public typeEquals(other: Frame): Frame {
    const left = this.referent();
    const right = other.referent();
    return left.valueType() === right.valueType()
      ? left.equals(right)
      : Frame.nil;
  }

  /**
   * The type a value compares as, which `==` and the orderings ask. It is the
   * value's own class unless the value stands for another: a text's character
   * compares as the text that prints the same (spec a28/10c §1).
   *
   * @ignore
   */
  public valueType(): unknown {
    return this.constructor;
  }

  /**
   * identical is `===`: whether both references reach the same frame.
   *
   * Only a frame that owns identity can be told apart from an equal copy.
   * Atoms and closure bodies are shared by the copy contract, so sharing them
   * is unobservable and identity falls back to `typeEquals`, which keeps the
   * ladder monotone: `===` implies `==` implies `=`. No id is ever exposed.
   */
  public identical(other: Frame): Frame {
    const left = this.referent();
    const right = other.referent();
    if (left.ownsIdentity()) return left === right ? Frame.all : Frame.nil;
    return left.typeEquals(right);
  }

  /** The frame a reference reaches. A handle answers its target. */
  public referent(_path?: Set<Frame>): Frame {
    return this;
  }

  /** Reference ancestry is separate from aggregate containment ancestry. */
  protected referenceThrough(target: Frame, path: Set<Frame>): Frame {
    if (path.has(this)) {
      const refusal = Frame.error("$!.cyclic-reference");
      // This failed traversal is not a stored opaque error atom of Size 1.
      refusal.is.cyclicReference = true;
      return refusal;
    }
    path.add(this);
    try {
      return target.referent(path);
    } finally {
      path.delete(this);
    }
  }

  /**
   * Whether this is a plain parsed expression: a statement of a body or an
   * aggregate, or a tight expression nested in one (spec a16). A closure is
   * not, though it extends the same class. Asked here so an aggregate's
   * printer can tell, without importing the expression module.
   */
  public isPlainExpression(): boolean {
    return false;
  }

  /**
   * Whether this frame is a no: nil, or a list that holds nothing. `?`, `|&`
   * and a schema's test read it, and `<>` is the opposite of both. `:` asks for
   * nil alone (spec a35/04).
   *
   * @ignore
   */
  public denies(): boolean {
    if (this.is.void) return true;
    const referent = this.referent();
    return referent === this ? false : referent.denies();
  }

  /**
   * The other side of this frame, which is what `.!` answers, or undefined when
   * it has none. Nil's is `<>`, `<>`'s is the empty list and the empty list's
   * is `<>`. Bits exchange every bit, and an aggregate answers the member `!`
   * it declares.
   *
   * @ignore
   */
  public opposite(): Frame | undefined {
    if (this.is.void) return Frame.all;
    const referent = this.referent();
    return referent === this ? undefined : referent.opposite();
  }

  /**
   * What this frame is as a term of a type: itself, except a list that holds
   * one type, which is the type of a list of any length (spec a31/18).
   */
  public asTypeTerm(): Frame {
    return this;
  }

  /**
   * Whether this is still waiting for a value, so that a sign applied to it
   * belongs to that value: `5 - -3`, `.x -7` (spec a30/07). An operator, an
   * operation with its left operand and a name being bound wait; every other
   * frame is a value, and a sign after it is binary.
   *
   * @ignore
   */
  public awaitsValue(): boolean {
    return false;
  }

  /**
   * Whether this term, written after `left`, is an operator that takes it as
   * its left operand. `+` is one, and so is the name `.+`: the bare spelling
   * is the dotted one with the dot left out (#674).
   *
   * @ignore
   */
  public operatesOn(_left: Frame): boolean {
    return false;
  }

  /**
   * This term as the bare operator of its spelling: a name spelled as an
   * operator answers that operator, and every other term itself (#674).
   *
   * @ignore
   */
  public spelledBare(): Frame {
    return this;
  }

  /**
   * Records the scope an operation was written in, on the fresh value an
   * operator answered for it. Only a fold reads it, to resume a walk there
   * (spec a17); anything else is unchanged.
   *
   * @ignore
   */
  public atSite(_site: EvaluationScope): Frame {
    return this;
  }

  /**
   * Whether this is a name, asked without importing `FrameName`.
   *
   * @ignore
   */
  public isName(): this is FrameName {
    return false;
  }

  /**
   * Whether this is a symbol, asked without importing `FrameSymbol`.
   *
   * @ignore
   */
  public isSymbol(): this is FrameSymbol {
    return false;
  }

  /**
   * Whether this is a schema, asked without importing `FrameSchema`.
   *
   * @ignore
   */
  public isSchema(): this is FrameSchema {
    return false;
  }

  /**
   * Whether this is a closure, asked without importing `FrameLazy`.
   *
   * @ignore
   */
  public isClosure(): this is FrameLazy {
    return false;
  }

  /** Whether evaluating this atom resolves a binding in its evaluation scope. */
  public resolvesInScope(): boolean {
    return false;
  }

  /**
   * What a walk over an aggregate yields for this element (#429). A value is
   * itself. A parsed term is syntax, and answers the atom it wraps, so the
   * parser's trivial wrappers never reach a program.
   */
  public walked(): Frame {
    return this;
  }

  /**
   * Whether `atoms`, a body collected with `&`, write state it did not
   * declare (spec a25/25b §7). The atoms are read one statement at a time,
   * and each term answers for itself through `writesIn`. Only what the terms
   * establish by themselves counts: what a call will do is not predicted.
   */
  public static writesAmong(
    atoms: readonly Frame[],
    declared: Set<string> = new Set(),
  ): boolean {
    let statement: Frame[] = [];
    const ends = (): boolean => {
      const terms = statement;
      statement = [];
      return terms.some((term, at) => term.writesIn(terms, at, declared));
    };
    for (const atom of atoms) {
      if (!atom.endsStatement()) statement.push(atom);
      else if (ends()) return true;
    }
    return ends();
  }

  /**
   * Whether this term, at `at` in a collected `statement`, writes a binding
   * that is not in `declared`. A term that declares a name adds it. By default
   * a term writes nothing.
   */
  public writesIn(
    _statement: readonly Frame[],
    _at: number,
    _declared: Set<string>,
  ): boolean {
    return false;
  }

  /** Whether this collected term separates statements, as `;` and `,` do. */
  public endsStatement(): boolean {
    return false;
  }

  /** Whether this term reads a binding named in `declared`. */
  public declaredIn(_declared: ReadonlySet<string>): boolean {
    return false;
  }

  /** Installed by FrameCount without importing a subclass into its base. */
  public static count: (value: bigint) => Frame;

  /** Installed by `fourth-hash.ts`, avoiding a base-to-subclass import cycle. */
  public static denum: (source: Frame) => Frame;

  /**
   * Answers a numerical reading, one of `NUMERALS`, of a frame that declares
   * none of its own. The classes are HC, so the evaluator installs this
   * (`lib/execute/numeral-prologue.ts`).
   */
  public static numeral: (key: string, source: Frame) => Frame = (key) =>
    Frame.error(`$!.numeral-unavailable .${key}`);

  /**
   * A fresh empty list, the no that `<>.!` answers. A list can hold it, where
   * it cannot hold nil. Installed by the module that defines lists.
   *
   * @ignore
   */
  public static no: () => Frame = () => Frame.nil;

  /**
   * Installed by `fourth-hash.ts`: a ranked Denum's antipodal signed vector
   * for `.####`, or `undefined` to leave other fourth-hash lookups alone.
   */
  public static diaphoric?: (source: Frame) => Frame | undefined;

  /**
   * Whether this value is itself an error, flagged as such. A diagnostic
   * failure such as `$!.name-missing` is flagged when constructed (#467).
   * Unlike `isFailedResult`, it never looks inside an aggregate, and unlike
   * `observationError`, a non-finite number or a cycle is not one: those fail
   * to be measured, not to be computed (011.20).
   */
  public isError(): boolean {
    return this.is.error === true;
  }

  /** A failure carried by this value, without executing or enumerating it. */
  public observationError(): Frame | undefined {
    return this.is.error || this.is.cyclicReference ? this : undefined;
  }

  /**
   * Native `.#` Count, `.##` Size and `.###` raw Denum, and the numerical
   * readings `.#+`, `.#-` and `.#=`.
   * Missing Count falls back to Size; special Frame kinds
   * (lists, schemas, Denum, all) can supply their own Count/Size rules
   * (011.18k, 011.18m).
   * Nil has no Count or Denum observation.
   */
  public sizeFor(key: string): Frame {
    if (!Frame.OBSERVERS.includes(key)) return Frame.nil;
    const failure = this.observationError();
    if (failure) return failure;
    // The internal lookup sentinel is never a value: observing it is the
    // same failure HC reports for a missing name (011.18m).
    if (this.is.missing) return Frame.error("$!.name-missing");
    switch (key) {
      case Frame.kCOUNT:
        if (this.is.void) return Frame.nil; // nil has no Count (011.18k)
        return this.sizeFor(Frame.kLEAVES);
      case Frame.kLEAVES: {
        const size = this.nativeSize(new Set());
        return typeof size === "bigint" ? Frame.count(size) : size;
      }
      case Frame.kRAW_DENUM:
        return Frame.denum(this);
      default:
        // Nil has no numerical reading, as it has no Denum.
        return this.is.void ? Frame.nil : Frame.numeral(key, this);
    }
  }

  /**
   * What this frame declares under a name that is read with no value after it,
   * such as `.*-` on a numerical class, or undefined when it declares no
   * closure there. Only an aggregate declares one.
   *
   * @ignore
   */
  public declaredReading(_key: string): Frame | undefined {
    return undefined;
  }

  /**
   * HC's own answer to a size operator, whatever this frame declares under it
   * (#685). Only an aggregate declares one, so for any other frame this is
   * `sizeFor`.
   */
  public ownSizeFor(key: string): Frame {
    return this.sizeFor(key);
  }

  /** One step of the Size walk: a terminal weight, children, or a refusal. */
  public nativeSizeShape(): bigint | Frame[] | Frame {
    return this.nativeSize(new Set());
  }

  /** Nonnegative represented quantity; path tracks recursive containment only. */
  public nativeSize(_path: Set<Frame>): bigint | Frame {
    return this.observationError() ?? 1n;
  }

  /**
   * What integer repetition `n x` answers when this frame, x, has a rule of
   * its own, or undefined when it has none. An aggregate, a text and Bits each
   * have one: they concatenate, bound what they answer, and answer their own
   * empty self for zero. With no rule, x repeats only by an application it
   * declares: `FrameInt.repeat` then starts from nil and applies the running
   * answer to x, n times. The caller has already refused a negative count.
   */
  public repetitionFor(_count: bigint): Frame | undefined {
    return undefined;
  }

  /**
   * The cast of `value` that a value applied to this answers, when this is a
   * type: `2 (0.0.<>)` is `2.0` (spec a34). Undefined when this casts nothing
   * of that kind, so the value does with this what it does with any other.
   *
   * @ignore
   */
  public castOf(_value: Frame): Frame | undefined {
    return undefined;
  }

  /**
   * The cast of `value` that this answers when this is a type and `value`
   * declares its own application (spec a34). Undefined for anything but a
   * type, so the declared application runs.
   *
   * @ignore
   */
  public castOfDeclared(_value: Frame): Frame | undefined {
    return undefined;
  }

  /**
   * The value of this frame's type that equals `value`, as `=` compares them.
   * Null when no value of the type equals it, and undefined when this kind
   * casts nothing of that kind. A cast never changes what `=` answers.
   *
   * @ignore
   */
  public castFrom(_value: Frame): Frame | null | undefined {
    return undefined;
  }

  /**
   * The nonnegative integer these bits spell, when this frame is Bits (tens
   * for BCD, unsigned bits for every other base; #746). Undefined for anything
   * else.
   *
   * @ignore
   */
  public decodedNumber(): bigint | undefined {
    return undefined;
  }

  /**
   * The rank at which values of this frame's type are read, which its type
   * answers as `.*%` (#730). Undefined when the type has none: only Bits have,
   * and theirs is the grain.
   *
   * @ignore
   */
  public rankOfType(): bigint | undefined {
    return undefined;
  }

  /**
   * The count this value is, when it is an integer that is not negative, or
   * undefined when it is none. An operator that wants a count asks this, so
   * any integer is one, whichever operation answered it: `3 - 1` and `4 / 2`
   * are each the count 2 (spec a32/01, 2.1). A whole decimal is not cast to
   * one, so `2.0` is none (a32/07, 5). Whether a value is of the Count type
   * is another question, which `2 .<>` answers (a08).
   */
  public countValue(): bigint | undefined {
    return undefined;
  }

  /**
   * How this value orders against `other`, when the two have an order that
   * the value itself knows, as two Bits do: before, the same or after.
   * Undefined when they have none.
   */
  public orderAgainst(_other: Frame): -1 | 0 | 1 | undefined {
    return undefined;
  }

  /**
   * The schema this frame declares for `key`, read from its own slots and its
   * declared parents, never its lexical scope (#400). It answers what
   * `holder.key.<^>` reads: a signature declares a schema for a name it holds
   * no value for, `(.a <0.<>>)`, so the declaration is read even when the
   * name is not bound. A bound name with no schema answers
   * `$!.schema-missing`, and a name the frame does not know answers
   * `$!.name-missing`.
   */
  public declaredSchema(key: string): Frame {
    for (const frame of declaredChain(this.referent())) {
      const schema = Object.hasOwn(frame.meta, `${key}.<>`)
        ? frame.meta[`${key}.<>`]
        : undefined;
      if (schema) return schema;
      if (!frame.get_here(key, frame).is.missing) {
        return Frame.error(`$!.schema-missing .${key}`);
      }
    }
    return Frame.error(`$!.name-missing .${key}`);
  }

  /**
   * Get a frame by key from this frame's own properties and its declared
   * parents only, never its lexical scope.
   *
   * This is how a call reads its explicit argument (spec 7, layer 2). The
   * argument's lexical scope is wherever that value was built, which the
   * closure did not choose, so following it would let any scope that built an
   * argument bind the closure's names. A handle reads its target, and still
   * binds a method it finds to that target.
   */
  public getOwn(key: string, origin: MetaFrame = this): Frame {
    const own = this.referent();
    for (const frame of declaredChain(own)) {
      // The receiver reads its own elements; its declared parents, names only.
      const local = frame === own
        ? frame.lookup_own(key, origin)
        : frame.lookup_here(key, origin);
      if (!local.is.missing) {
        return this.lookup_result(local, key, frame);
      }
    }
    return Frame.missing;
  }

  /** Whether a write can land on this frame, so that identity is observable. */
  public ownsIdentity(): boolean {
    return false;
  }

  /**
   * This frame as a value its reader may not write (#419). Only an aggregate
   * owns identity a write can land on, so every other frame is its own
   * read-only view; `FrameArray` answers an immutable handle on itself.
   */
  public readOnly(): Frame {
    return this;
  }

  /** Compare only this frame's data plane, excluding metadata. */
  public dataEquals(other: Frame): Frame {
    try {
      return this.dataString() === other.dataString() ? Frame.all : Frame.nil;
    } catch (error) {
      if (isStackOverflow(error)) return Frame.recursionLimit();
      throw error;
    }
  }

  /** Compare only this frame's metadata plane, excluding data. */
  public metadataEquals(other: Frame): Frame {
    const leftMeta = this.metadataView();
    const rightMeta = other.metadataView();
    const keys = new Set([
      ...Object.keys(leftMeta),
      ...Object.keys(rightMeta),
    ]);
    for (const key of keys) {
      const left = leftMeta[key];
      const right = rightMeta[key];
      if (!left || !right || !left.isEqualTo(right)) {
        return Frame.nil;
      }
    }
    return Frame.all;
  }

  /** Returns the live metadata plane used by metadata equality. */
  public metadataView(): Context {
    return this.meta;
  }

  /** Stable representation of the data plane used by data equality. */
  public dataString(): string {
    return this.string_open() + this.string_close();
  }

  /**
   * isEqualTo compares two Frames for equality using 'equals'
   * It converts the result to a boolean.
   *
   * @param other
   * @returns true if the two Frames are equal, else false
   */

  public isEqualTo(other: Frame): boolean {
    return this.equals(other) === Frame.all;
  }

  /**
   * Whether this frame is an observed error of the kind `candidate` names
   * (spec a13/14 §7). Only a catch handler's observation answers yes; a
   * schema candidate written as `$!.reason` or `$!!.reason` names the kind.
   */
  public matchesKind(_candidate: Frame): boolean {
    return false;
  }

  /**
   * Handles `failure` with the catch handler that `handler` evaluates to
   * (spec a13/14 §5). The observation is current while the handler is both
   * evaluated and called. `frame-observation.ts` installs the real one when it
   * loads; it is late bound so that expression reduction need not import it
   * (load order).
   */
  public static catchWith: (failure: Frame, handler: () => Frame) => Frame = (
    failure,
  ) => failure;

  /**
   * className returns the name of the class as a string.
   * @returns a string
   */
  public className(): string {
    return this.constructor.name;
  }
  /**
   * The class's name, spelled out for `isClass`.
   *
   * Minification renames classes, so `className()` cannot recognize a class
   * in the bundled playground (#513). A class that is recognized from a module
   * that cannot import it (load order) declares its own tag.
   *
   * @ignore
   */
  public static readonly TAG: string = "Frame";
  /**
   * Whether this frame's own class declares `tag`: that class, never a
   * subclass, which inherits the tag but does not declare it.
   *
   * @ignore
   */
  public isClass(tag: string): boolean {
    const own = this.constructor as typeof Frame;
    return Object.hasOwn(own, "TAG") && own.TAG === tag;
  }

  /**
   * inspect returns a string representation of the Frame
   * suitable for debugging.
   * @returns a string
   */
  public inspect(): string {
    let result = `${this.className()}<${this.toString()}>`;
    const meta = this.meta_string();
    if (meta.length > 2) {
      result += meta;
    }
    if (Object.keys(this.is).length > 0) {
      result += `:${inspectFlags(this.is)}`;
    }
    return result;
  }

  /**
   * asArray returns this aggregate's own terms.
   *
   * This is structural access, not the enumerable protocol: the parser, lazy
   * frames, and the schema matchers ask a frame for the terms it is built from.
   * Iteration asks `elements`, which a stream answers by producing content it
   * does not hold. Keeping the two apart is what lets a resource enumerate
   * characters without every structural walk performing a read.
   *
   * The default implementation is to return this frame inside an Array.
   * @returns an array of Frames
   */
  public asArray(): Array<Frame> {
    // return _.castArray(this)
    return [this];
  }

  /**
   * Whether applying to this frame collects the argument rather than consuming it.
   *
   * Only an aggregate answers yes. The distinction matters for one argument: an
   * error preempts application everywhere else, because an operation on an error
   * is an error, and a collect is not such an operation.
   */
  public collects(): boolean {
    return false;
  }

  /**
   * The receiver a collect lands on when it must not write this frame.
   *
   * A literal is a fresh aggregate each time it is evaluated, so collecting
   * into it in place is unobservable. A value reached through a name is not,
   * so the name asks for this instead. Anything that does not collect is its
   * own receiver.
   */
  public collectingCopy(): Frame {
    return this;
  }

  /**
   * What `+` answers with this frame on its left: the values taken in, in
   * order, by a fresh copy of it. A list holds each, and a closure is called
   * with each. A type lists each (spec a36/09c), since a type is what lists
   * its members, and the total type `<>` with members listed is the type of
   * those members.
   */
  public gather(values: readonly Frame[]): Frame {
    return Frame.reduceInto(values, this.collectingCopy());
  }

  /**
   * Hands a result to this frame as the interpreter's output, not as an
   * application written in the program.
   *
   * The evaluator's output array is also the file scope, where top-level
   * declarations land, so a program can declare an application on it (#375).
   * Collecting output must not run that declaration, so an aggregate collects
   * here unconditionally. Any other output receiver, such as a test harness,
   * is applied as usual.
   */
  public collect(value: Frame, context: Frame = Frame.nil): Frame {
    return this.apply(value, context);
  }

  /**
   * What answers the operator `key` with this frame as its left operand,
   * before HC's own table is asked, or undefined when nothing does.
   *
   * A frame that stands for another answers as that one does, and only an
   * aggregate holds an operator of its own. See `FrameArray.declaredOperator`.
   *
   * @ignore
   */
  public declaredOperator(key: string): Frame | undefined {
    const referent = this.referent();
    return referent === this ? undefined : referent.declaredOperator(key);
  }

  /**
   * The method this frame declares as its own application, if any.
   *
   * Only an aggregate can declare one, so the base answers none. See
   * `FrameArray.applicationMethod` for the protocol.
   *
   * @ignore
   */
  public applicationMethod(): DeclaredApplication | undefined {
    return undefined;
  }

  /**
   * What this frame contributes when text receives it (#398).
   *
   * A frame contributes itself, so text takes its characters or its spelling.
   * An aggregate may declare `toText` to answer something more readable; see
   * `FrameArray.toText`.
   */
  public toText(): Frame {
    return this;
  }

  /**
   * The values this frame streams when it is iterated.
   *
   * The default is one element. Numbers count down to zero, strings stream
   * character symbols, aggregates
   * answer their elements, bits hand out their pieces, and resources answer
   * content they produce on demand.
   */
  public elements(): Array<Frame> {
    return [this];
  }

  /**
   * What this value contributes when it is joined to another: as the right
   * operand of `+`, as an answer `&|` splices, and as the loads of `.###`. That
   * is its elements, unless the value joins whole, as a number does (a28/11).
   *
   * @ignore
   */
  public operands(): Array<Frame> {
    return this.elements();
  }

  /**
   * Property names a caller can see, in declaration order.
   *
   * Only the doubled operators widen a stream to properties, so this is the one
   * place that decides what "visible" means for iteration: the public spellings
   * a program declared, without the interpreter's own plumbing, the schema
   * written beside a declaration, the lookup patterns, or the graded spellings
   * whose logical name is only reachable through authorization.
   */
  public visibleKeys(): string[] {
    return this.meta_keys().filter((key) =>
      key !== Frame.kOUT &&
      !key.startsWith("_") &&
      !key.endsWith(".<>") &&
      !/^\/.*\/$/.test(key)
    );
  }

  /**
   * Folds this frame's stream into a receiver, one element at a time.
   *
   * The receiver is supplied rather than fixed, and each element is applied to
   * the value accumulated so far, so what a reduce answers is decided by what
   * the receiver does when applied: text joins, an aggregate collects, a
   * numeric multiplies. Granularity is therefore a property of the composition
   * and never of the source, which is why no source has to declare an element
   * type. Nothing is materialized on the receiver's behalf.
   *
   * An empty stream answers the receiver it started from. The receiver is the
   * accumulator before any element arrives, so a fold over nothing is that
   * accumulator: an empty collect is `[]`, an empty join `“”`, an empty product
   * `1`. This is what keeps a reduce compositional, since folding a whole stream
   * must equal folding its first part and continuing from that answer, even
   * when the first part is empty.
   *
   * @ignore
   */
  public reduce(receiver: Frame, receiverState?: ReceiverState): Frame {
    return Frame.reduceInto(this.elements(), receiver, receiverState);
  }

  /**
   * Threads one stream through a receiver, answering the receiver for an
   * empty one.
   *
   * @ignore
   */
  public static reduceInto(
    values: readonly Frame[],
    receiver: Frame,
    receiverState?: ReceiverState,
  ): Frame {
    if (values.length === 0) {
      return receiver;
    }
    return values.reduce(
      (accumulator, value) => accumulator.call(value, Frame.nil, receiverState),
      receiver,
    );
  }

  /**
   * Whether this frame is a failed result at a control boundary.
   *
   * An aggregate of operation results fails when one immediate element is an
   * error. This is deliberately shallow: nested error-valued arrays remain
   * ordinary values unless they are themselves the result being controlled.
   *
   * This asks the structural view rather than the enumerable one, because a
   * control boundary checks every term of every statement: enumerating here
   * would make a stream perform its read once per mention.
   */
  public isFailedResult(): boolean {
    return this.is.error === true ||
      this.asArray().some((result) => result.is.error === true);
  }

  /**
   * How many bindings hold this frame, saturating at 2 (spec a25/27a §1): 0
   * is fresh, 1 held, 2 shared. Every binding counts, to a name, an element,
   * a member or a parent; the count never goes down.
   */
  private bindings = 0;

  /** Records one more binding of this frame. */
  public noteBound(): void {
    if (this.bindings < 2) this.bindings += 1;
  }

  /**
   * Whether more than one binding holds this frame, so a write through one of
   * them would show through another (spec a25/27a §1).
   */
  public isShared(): boolean {
    return this.bindings > 1;
  }

  /**
   * The copy a write installs for its writer when this frame is shared (spec
   * a25/27a §1): fresh, and holding each of this frame's members a second
   * time, so a later write below it copies them in turn.
   */
  public writeCopy(): Frame {
    const copy = this.instanceCopy();
    copy.bindings = 0;
    copy.bindMembers();
    copyRuntimeClass(this, copy);
    return copy;
  }

  /** Records the bindings a copy makes of what it shares with its source. */
  protected bindMembers(): void {
    for (const value of Object.values(this.meta)) value.noteBound();
    if (this.hasDeclaredParent()) this.parent.noteBound();
  }

  /**
   * This value as an answer, once it has left the name that reached it: a
   * group's term, a call's result. Authority comes only from the marked name
   * a path starts at, so an answer carries none (spec a25/25b §6).
   */
  public withoutAuthority(): Frame {
    return this;
  }

  /**
   * What a path through this value reads its members from: the value itself,
   * unless it is a name a value holds, when the path follows that name
   * (spec a25/24i §3).
   */
  public followed(): Frame {
    return this;
  }

  /**
   * What a member write writes when its path starts at a name holding this
   * value: undefined, so the write lands in this value, unless this is a name
   * a value holds, when the path follows it (spec a25/24i §3).
   */
  public heldPath(): Frame | undefined {
    return undefined;
  }

  /**
   * What an aggregate stores when this value becomes its element: the value
   * itself. A name's handle stores what it refers to, since authority belongs
   * to the place a write goes through, never to a stored value (spec a25/27a).
   */
  public forBinding(): Frame {
    return this;
  }

  /**
   * The plumbing copy: a shallow clone with an independent metadata map, flags,
   * and id, for interpreter internals that need those and nothing more. It
   * makes no object-semantic promise, so callers must not treat it as one;
   * `instanceCopy` is the operation with object semantics.
   */
  public copy(): this {
    const clone = Object.create(Object.getPrototypeOf(this)) as this;
    Object.assign(clone, this);
    clone.meta = this.meta_copy();
    clone.is = { ...this.is };
    clone.id = `$:${this.className()}.${MetaFrame.id_count++}`;
    clone.bindings = 0;
    // `Object.create` bypasses the constructor, so the clone registers its
    // construction here (write-guard.ts).
    noteCreated(clone as unknown as Frame);
    return clone;
  }

  /**
   * The instance copy: the object-semantic operation a write takes when the
   * frame it writes is shared (spec a25/27a §1). Every frame is mutable, so
   * every frame copies: a fresh frame whose members are still shared (#401).
   */
  public instanceCopy(): Frame {
    return this.copy();
  }

  /**
   * Puts `copy` in the one slot `key` of this frame, where `member` is held, as
   * a write's copy of a shared member (spec a25/27a §1). A write replaces the
   * exact slot it came by and no other that holds the same value (spec
   * a25/27e F1): `^` names the declared parent, an index key an element, and
   * any other key a binding. Arrows registered through that slot follow it to
   * the copy (spec a25/27e T3). The copy equals what it replaces, so this is
   * no commit: the write that follows is. Answers whether `member` was there.
   */
  public installCopy(member: Frame, copy: Frame, key: string): boolean {
    if (key === "^") {
      if (this.parent !== member) return false;
      this.parent = copy;
    } else if (ownBinding(this.meta, key) === member) {
      this.meta[key] = copy;
    } else if (!this.installElement(key, member, copy)) {
      return false;
    }
    copy.noteBound();
    return true;
  }

  /**
   * Puts this atom into a fold of walked atoms (spec a25/27e F3). An atom
   * kept as it was walked is a term of the statement being read; a separator
   * or a word supplies its own behavior.
   */
  public foldInto(fold: AtomFold): void {
    fold.push(this);
  }

  /**
   * Whether this atom is walked code a fold resumes, as a word or a term held
   * with its closure's scope is, rather than a value kept as it was.
   */
  public resumes(): boolean {
    return false;
  }

  /** Whether this frame's own slot `key` holds `member`. */
  public holdsAt(key: string, member: Frame): boolean {
    return key === "^"
      ? this.parent === member
      : ownBinding(this.meta, key) === member;
  }

  /** Puts `copy` in the element `key` names, where `member` is; a frame has none. */
  protected installElement(
    _key: string,
    _member: Frame,
    _copy: Frame,
  ): boolean {
    return false;
  }

  /**
   * Negation is decided by the symbol's name, never by how it prints.
   *
   * `().!` evaluates its name to a symbol in value position, which renders with
   * the address dot, so comparing printed forms would stop recognizing it. The
   * class check is what makes the structural read below safe; frame.ts cannot
   * import the symbol module without closing a cycle through its own base.
   */
  private static isBooleanNegation(argument: Frame): boolean {
    return argument.isClass("FrameSymbol") &&
      (argument as unknown as { spelling(): string }).spelling() === "!";
  }
}
