/**
 * The errors a claim may meet (spec a35/02d).
 *
 * A stand-in is a value, and an operator given one answers a term, which is a
 * value too. For some of the values it stands for, the operator may error
 * instead. A claim is not about values for which it errors itself, but a list
 * keeps an error and goes on, and then the claim answers for those values.
 *
 * So each operator that may error is a **fault**, and what is run is run again
 * for each way that some of them error and the others do not. No list of what
 * keeps an error is written down, so none can be incomplete: whatever keeps one
 * does so when it is run.
 *
 * @module
 */
import { Frame } from "./frame.ts";
import { Unsettled } from "./inquiry.ts";
import type { Term } from "./claim-term.ts";

/** How many ways one thing may be run. */
const MAX_WAYS = 64;

/**
 * The error of one operator. Which error it is depends on the values, so
 * nothing is known of it but that it is one, and that it is itself. It is not
 * an error frame that code could read: asking its text or its kind settles
 * nothing.
 */
export class FaultError extends Frame {
  /** @param key Tells the operator, on what it was given, from every other. */
  constructor(public readonly key: string) {
    super();
    this.is.error = true;
  }

  public override call(): Frame {
    return this;
  }

  /** As for any error: an operation answers it, and a list collects it. */
  public override called_by(context: Frame, parameter: Frame): Frame {
    return context.collects() ? context.apply(this, parameter) : this;
  }

  public override equals(other: Frame): Frame {
    const value = other.referent();
    if (value === this) return Frame.all;
    if (value instanceof FaultError && value.key === this.key) return Frame.all;
    if (value.isError()) throw new Unsettled("which error it is");
    return Frame.nil;
  }

  public override typeEquals(other: Frame): Frame {
    return this.equals(other);
  }

  public override identical(other: Frame): Frame {
    return this.equals(other);
  }

  public override toString(): string {
    throw new Unsettled("which error it is");
  }

  public override dataString(): string {
    return this.toString();
  }
}

/** Which of the faults met do error: their places, counted from 0, in order. */
export type Way = readonly number[];

/** The faults met while one thing is run, of which those in `way` error. */
export class Faults {
  private readonly met = new Map<string, number>();
  private readonly known: Term[] = [];

  constructor(private readonly way: Way = []) {}

  /**
   * Whether the fault `key` errors here. It does each time it is met.
   *
   * @param term The operator on what it was given, when it is a term.
   */
  public fails(key: string, term?: Term): boolean {
    let place = this.met.get(key);
    if (place === undefined) {
      this.met.set(key, place = this.met.size);
      if (term) this.known.push(term);
    }
    return this.way.includes(place);
  }

  /** A key for a fault that is taken to be like no other met here. */
  public apart(): string {
    return `apart ${this.met.size}`;
  }

  /** The operators met, in the order they were. */
  public get terms(): readonly Term[] {
    return this.known;
  }

  /**
   * The ways that add one fault to this one. Only one met after the last that
   * errors is added: up to there the run is the same, and a way in which an
   * earlier one errors too is reached from that one.
   */
  public next(): Way[] {
    const last = this.way.at(-1) ?? -1;
    return Array.from(
      { length: Math.max(0, this.met.size - last - 1) },
      (_, at) => [...this.way, last + 1 + at],
    );
  }
}

/** What a run answered, and the faults it met. */
export interface Outcome<T> {
  readonly way: Way;
  readonly faults: readonly Term[];
  readonly answer: T;
}

/**
 * Runs `run` once with no fault erroring, and then for every way that some do.
 * A way is run when it is asked for, so none is run where the first run is
 * enough.
 */
export function* everyWay<T>(
  run: (faults: Faults) => T,
): Generator<Outcome<T>, void> {
  const ways: Way[] = [[]];
  for (const [at, way] of ways.entries()) {
    if (at === MAX_WAYS) throw new Unsettled("so many errors");
    const faults = new Faults(way);
    const answer = run(faults);
    ways.push(...faults.next());
    yield { way, faults: faults.terms, answer };
  }
}
