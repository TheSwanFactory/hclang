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

/** The highest rank a Denum may state: 2 ** 5 = 32 addresses. */
export const MAX_DENUM_RANK = 5n;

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

/**
 * The intrinsic Denum path (007.25e, spec a21/21, #623). A constructed Denum
 * is an array of Counts, its children, with the shipped class as its declared
 * parent: `[.^ denum-class; .~ r; w0, w1, …]`. It may state its rank under
 * `~`; otherwise it inherits the class's rank zero. It stores no Count.
 * Recognizing the shipped class preserves the rank, which the derived path
 * does not read.
 *
 * A source is a Denum exactly when it is an array with a declared parent, it
 * states no rank or a Count rank, its elements are all Counts, and it is `==`
 * (same value and same type at every node) to the Denum the shipped
 * constructor builds from them, with a parent `==` to that Denum's. A Denum
 * stores nothing else (007.40). The answer is then that fresh
 * reconstruction, never the source and never anything the source computed. No observer, method or closure of the source
 * runs, so a forged `#`, `##`, `###` or `####` cannot steer it, and
 * comparison is the language's own typed equality, not a spelling. Anything
 * else, a foreign aggregate, an array under another parent, an edited
 * instance, or a reconstruction that fails, is undefined, and the source
 * takes the derived path like every other Frame.
 *
 * @param source The observed Frame.
 * @returns A fresh Denum equal to the source, with the state it was built
 *   from, or undefined.
 */
/** A recognized Denum: its fresh reconstruction and the state it was built from. */
interface DenumState {
  readonly denum: Frame;
  /** The number of children, which is the Denum's Count. */
  readonly count: bigint;
  readonly rank: bigint;
  /** The children as written, before any wrapping by rank. */
  readonly loads: readonly bigint[];
}

/**
 * The rebuilt Denum as the host's own scope would hold it. Binding a closure
 * parameter, `{.x _; …}`, names the argument inside itself, so a Denum read
 * through a parameter carries `.x` referring to itself. Such a member is no
 * edit: it adds no state and, since the class declares no such name, shadows
 * no method. A fresh copy of the rebuild carries the same self-references, so
 * the typed comparison still refuses any other member. The rebuild itself is
 * left unchanged.
 */
function withSelfBindings(host: Frame, rebuilt: Frame): Frame {
  const own = new Set(rebuilt.visibleKeys());
  const extra = host.visibleKeys().filter((key) => !own.has(key));
  if (extra.length === 0) return rebuilt;
  const selfOnly = extra.every((key) =>
    host.get_here(key).referent() === host &&
    host.parent.get_here(key).is.missing
  );
  if (!selfOnly) return rebuilt;
  const probe = rebuilt.copy();
  for (const key of extra) probe.set(key, probe);
  return probe;
}

/**
 * Reconstructs a shipped Denum with its stored Count and loads.
 */
function recognizeDenum(source: Frame): DenumState | undefined {
  if (!construct) return undefined;
  const host = source.referent();
  if (!host.ownsIdentity()) return undefined;
  if (!(host instanceof FrameArray) || !host.hasDeclaredParent()) {
    return undefined;
  }
  const statedRank = host.get_here("~");
  const stated = !statedRank.is.missing;
  const rank = stated ? exactCount(statedRank) : new FrameCount(0n);
  const loads = storedLoads(host);
  if (!rank || !loads) return undefined;
  const candidate = construct(
    loads.map((load) => new FrameCount(load.data)),
    stated ? new FrameCount(rank.data) : undefined,
  );
  // The parent and the stored loads alone are not enough: an instance edited
  // to carry another member, or to shadow one of the class's methods, has
  // both. Typed equality against the rebuild refuses it, since it compares
  // every member and element. The class is the declared parent, which typed
  // equality does not reach, so the parents are compared too: an array that
  // merely declares a Count under another parent is no Denum.
  const rebuilt = candidate.referent();
  const sameClass = rebuilt.hasDeclaredParent() &&
    rebuilt.parent.typeEquals(host.parent) === Frame.all;
  return sameClass && isShippedInstance(host, withSelfBindings(host, rebuilt))
    ? {
      denum: candidate,
      count: BigInt(loads.length),
      rank: rank.data as bigint,
      loads: loads.map((load) => load.data as bigint),
    }
    : undefined;
}

/**
 * The router path (007.27). A router of k channels routes its i-th child to
 * channel i mod k, which is where a Denum of rank r puts its i-th child when
 * k is 2 ** r (#623). So a router of 2, 4, 8… channels answers the Denum of
 * that rank whose children are the Sizes of the routed children, in the order
 * they were routed: its Count is the router's, and its loads by address are
 * the channel loads. A router of no channels answers the empty Denum. Any
 * other number of channels has no Denum, and answers `$!.denum-router-width`.
 * Each child's Size is read once and a failed Size propagates unchanged.
 *
 * @param source The observed Frame.
 * @returns The router's Denum, an error, or undefined when the source is not
 *   a channel router.
 */
function channelRouterDenum(source: Frame): Frame | undefined {
  const channels = recognizeRouter?.(source);
  if (!channels) return undefined;
  if (channels.length === 0) {
    return construct?.([]) ?? Frame.error("$!.denum-unavailable");
  }
  const rank = Math.log2(channels.length);
  if (!Number.isInteger(rank) || rank < 1 || rank > Number(MAX_DENUM_RANK)) {
    return Frame.error("$!.denum-router-width");
  }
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
  return construct(history, new FrameCount(BigInt(rank)));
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
  // A zero-valued scalar remains the unsigned empty seed. A collecting
  // Frame can declare Count zero while still carrying positional children:
  // raw Denumeration must not discard those children.
  if (count.data === 0n && !source.referent().collects()) {
    return construct([]);
  }
  const loads: FrameCount[] = [];
  for (const child of source.elements()) {
    // A non-collecting scalar exposes itself as its sole element. That is
    // a valid one-load observation, not a cyclic aggregate. Only recursive
    // collection of an aggregate into itself is an invalid self-child.
    if (
      source.referent().collects() &&
      child.referent() === source.referent()
    ) {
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
