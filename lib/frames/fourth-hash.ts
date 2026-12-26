import { Frame } from "./frame.ts";
import { FrameCount } from "./frame-count.ts";
import { FrameArray } from "./frame-array.ts";
import { FrameInt } from "./frame-int.ts";

/**
 * Builds a Denum from its children, each a Count, and the rank it states. A
 * Denum stores no Count: its Count is its number of children (#623). With no
 * rank the Denum states none and inherits the class's rank zero, so the
 * argument decides which of the two equal-looking writings is built.
 */
export type DenumConstructor = (
  loads: readonly FrameCount[],
  rank?: FrameCount,
) => Frame;

/**
 * A ranked Denum's loads by address: the child at position i adds to address
 * i mod 2 ** rank (#623). Rank zero has no cycle, so its loads are its
 * children.
 *
 * @param children The Denum's children, in order.
 * @param rank The Denum's rank.
 * @returns One load per address, or the children at rank zero.
 */
export function addressLoads(
  children: readonly bigint[],
  rank: bigint,
): bigint[] {
  if (rank === 0n) return [...children];
  const width = 2 ** Number(rank);
  const loads = new Array<bigint>(width).fill(0n);
  children.forEach((load, position) => {
    loads[position % width] += load;
  });
  return loads;
}

let construct: DenumConstructor | undefined;

/**
 * Installs the constructor for raw `.###`.
 * The Denum is an HC class,
 * `Denum` in `hc/denum.hc`, so the frames package, which cannot run HC, takes
 * its constructor from the evaluator (`lib/execute/denum-prologue.ts`).
 *
 * @param constructor The constructor, called once per present observation.
 */
export function installDenumConstructor(constructor: DenumConstructor): void {
  construct = constructor;
}

/**
 * Answers the channels of an instance of the shipped `RotorRouter` class, or
 * undefined for any other Frame. The router is an
 * HC class, so the evaluator installs this (`lib/execute/router-prologue.ts`).
 */
export type RouterRecognizer = (source: Frame) => Frame[] | undefined;

let recognizeRouter: RouterRecognizer | undefined;

/**
 * Installs how raw `.###` recognizes a channel router (007.27).
 *
 * @param recognizer Answers a channel router's channels, or undefined.
 */
export function installRouterRecognizer(recognizer: RouterRecognizer): void {
  recognizeRouter = recognizer;
}

/**
 * Whether a reconstruction shows its host to be an instance of a shipped HC
 * class (007.25e): the rebuilt instance neither fails nor has an observation
 * error, and it is `==` to the host, the same value and the same type at every
 * node, fields and methods included. The caller rebuilds the instance from the
 * host's own stored fields through the shipped constructor, so nothing of the
 * host runs and a forged or edited record is not an instance.
 *
 * @param host The observed Frame's referent.
 * @param rebuilt What the shipped constructor built from the host's fields.
 * @returns True when the host is an instance of the shipped class.
 */
export function isShippedInstance(host: Frame, rebuilt: Frame): boolean {
  return !rebuilt.isFailedResult() && !rebuilt.observationError() &&
    rebuilt.typeEquals(host) === Frame.all;
}

/** A Frame read as an exact nonnegative Count, or undefined. */
function exactCount(frame: Frame): FrameCount | undefined {
  const value = frame.referent();
  return value instanceof FrameCount && typeof value.data === "bigint" &&
      value.data >= 0n
    ? value
    : undefined;
}

/**
 * The stored loads of a Denum instance: its own elements (including none),
 * each an exact Count, or undefined.
 *
 * The elements are read as stored, so nothing runs.
 */
function storedLoads(source: FrameArray): FrameCount[] | undefined {
  const loads = source.elements().map(exactCount);
  return loads.every((load) => load !== undefined)
    ? loads as FrameCount[]
    : undefined;
}

/**
 * A Frame's Size `##` read as a load: an exact nonnegative Count. A failed Size
 * propagates unchanged, and any other answer is `$!.denum-observations`.
 *
 * @param frame The channel or child whose Size is the load.
 * @returns The load, or the failure to return.
 */
function sizeLoad(frame: Frame): FrameCount | Frame {
  const size = frame.sizeFor(Frame.kLEAVES);
  if (size.observationError()) return size;
  return exactCount(size) ?? Frame.error("$!.denum-observations");
}

/** A recognized Denum: a copy of it and the state it holds. */
interface DenumState {
  readonly denum: Frame;
  /** The number of children, which is the Denum's Count. */
  readonly count: bigint;
  readonly rank: bigint;
  /** The children as written, before any wrapping by rank. */
  readonly loads: readonly bigint[];
}

/** The shipped class, as the installed constructor's empty Denum names it. */
let shippedClass:
  | { from: DenumConstructor; parent: Frame | undefined }
  | undefined;

function denumClassFrame(): Frame | undefined {
  if (!construct) return undefined;
  if (shippedClass?.from !== construct) {
    const empty = construct([]).referent();
    shippedClass = {
      from: construct,
      parent: empty.hasDeclaredParent() ? empty.parent : undefined,
    };
  }
  return shippedClass.parent;
}

/**
 * The intrinsic Denum path (007.25e, spec a21/23, #623). A Denum is a child of
 * the shipped class: an array whose declared parent is that class, whose
 * children are all Counts, and which states no rank or a Count rank under `*%`;
 * the class supplies rank zero. That is the whole type. Any member the child
 * adds or overrides is the child's own, and is honoured like any child's: a
 * Denum that declares its own `.##` answers it. The answer is a copy, so an
 * Apply through it never writes the source.
 *
 * @param source The observed Frame.
 * @returns A copy of the Denum with the state it holds, or undefined.
 */
function recognizeDenum(source: Frame): DenumState | undefined {
  const host = source.referent();
  if (!(host instanceof FrameArray) || !host.hasDeclaredParent()) {
    return undefined;
  }
  const parent = denumClassFrame();
  if (!parent || host.parent.typeEquals(parent) !== Frame.all) {
    return undefined;
  }
  const statedRank = host.get_here("*%");
  const rank = statedRank.is.missing
    ? new FrameCount(0n)
    : exactCount(statedRank);
  const loads = storedLoads(host);
  if (!rank || !loads) return undefined;
  return {
    denum: host.instanceCopy(),
    count: BigInt(loads.length),
    rank: rank.data as bigint,
    loads: loads.map((load) => load.data as bigint),
  };
}

/**
 * The router path (007.27). A router of k channels routes its i-th child to
 * channel i mod k. A Denum of rank r puts its i-th child at address i mod
 * 2 ** r (#623), so a router of k = 2 ** r channels answers the rank-r Denum
 * of the Sizes of its routed children, in the order they were routed: its
 * Count is the router's, and its loads by address are the channel loads. Any
 * other number of channels has a cycle no rank states, so it answers the
 * rank-zero Denum of the same children, where no cycle is declared. Each
 * child's Size is read once and a failed Size propagates unchanged.
 *
 * @param source The observed Frame.
 * @returns The router's Denum, an error, or undefined when the source is not
 *   a channel router.
 */
function channelRouterDenum(source: Frame): Frame | undefined {
  const channels = recognizeRouter?.(source);
  if (!channels) return undefined;
  const width = Math.log2(channels.length);
  const rank = Number.isInteger(width) && width > 0 ? width : 0;
  const routed = channels.map((channel) => channel.elements());
  const count = routed.reduce((total, children) => total + children.length, 0);
  const history: FrameCount[] = [];
  for (let i = 0; i < count; i++) {
    const child = routed[i % routed.length][Math.floor(i / routed.length)];
    const load = sizeLoad(child.referent());
    if (!(load instanceof FrameCount)) return load;
    history.push(new FrameCount(load.data));
  }
  if (!construct) return Frame.error("$!.denum-unavailable");
  return construct(
    history,
    rank > 0 ? new FrameCount(BigInt(rank)) : undefined,
  );
}

/**
 * The third hash: constructive, ordered Denumeration. A genuine Denum keeps
 * its rank and children; an ordinary Frame answers the rank-zero Denum of the
 * Size of each immediate child. A Denum stores no Count (#623), so the
 * source's own Count is read only for its failures and its absence: a scalar
 * `5` answers `Denum [5]`.
 */
export function observeDenum(source: Frame): Frame {
  const failure = source.observationError();
  if (failure) return failure;
  const intrinsic = recognizeDenum(source);
  if (intrinsic) return intrinsic.denum;
  const routed = channelRouterDenum(source);
  if (routed) return routed;
  const count = source.sizeFor(Frame.kCOUNT);
  if (count.observationError()) return count;
  if (count === Frame.nil) return Frame.nil;
  if (!(count instanceof FrameCount)) {
    return Frame.error("$!.denum-count");
  }
  if (!construct) return Frame.error("$!.denum-unavailable");
  // Whether the source holds positional children is a question about what it
  // is, not about what applying to it does: an array that declares or
  // inherits an application no longer collects, and still has its children
  // (#625).
  const aggregate = source.referent() instanceof FrameArray;
  // A zero-valued scalar remains the empty seed. An array can declare Count
  // zero while still carrying positional children: raw Denumeration must not
  // discard those children.
  if (count.data === 0n && !aggregate) {
    return construct([]);
  }
  const loads: FrameCount[] = [];
  for (const child of source.referent().operands()) {
    // A scalar contributes itself as its sole load. That is a valid one-load
    // observation, not a cyclic aggregate. Only an array holding itself is
    // an invalid self-child.
    if (aggregate && child.referent() === source.referent()) {
      return Frame.error("$!.cyclic-aggregate .###");
    }
    const load = sizeLoad(child.referent());
    if (!(load instanceof FrameCount)) return load;
    loads.push(new FrameCount(load.data));
  }
  if (loads.length === 0 && count.data !== 0n) {
    return Frame.error("$!.denum-observations");
  }
  return construct(loads);
}

/** A recognized Denum's reading: Count and children at rank zero, phase and loads by address when ranked. */
export type DenumReading =
  | { count: bigint; loads: readonly bigint[] }
  | { phase: bigint; rank: bigint; loads: readonly bigint[] };

/**
 * An unforgeable Denum's reading, without reconstructing it. A rank-zero
 * Denum reads as its Count, the number of its children, and those children.
 * A ranked Denum reads as its phase, Count mod 2 ** rank, its rank, and its
 * loads by address (#623).
 *
 * @param source The observed Frame.
 * @returns The reading, or undefined when the source is no Denum.
 */
export function tryDenumState(source: Frame): DenumReading | undefined {
  const state = recognizeDenum(source);
  if (!state) return undefined;
  if (state.rank === 0n) return { count: state.count, loads: state.loads };
  return {
    phase: state.count % (2n ** state.rank),
    rank: state.rank,
    loads: addressLoads(state.loads, state.rank),
  };
}

/**
 * Ranked antipodal observation, on the loads by address. Leave other
 * fourth-hash lookups alone.
 */
export function observeDiaphoric(source: Frame): Frame | undefined {
  const state = recognizeDenum(source);
  if (!state || state.rank === 0n) return undefined;
  const loads = addressLoads(state.loads, state.rank);
  const d = loads.length / 2;
  return new FrameArray(
    loads.slice(0, d).map((w, i) => {
      const difference = w - loads[i + d];
      return difference >= 0n
        ? new FrameCount(difference)
        : new FrameInt(difference);
    }),
  );
}

Frame.denum = observeDenum;

Frame.diaphoric = observeDiaphoric;
