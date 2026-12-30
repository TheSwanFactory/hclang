/**
 * What a list decides, on some short lists of real values (spec a31/09).
 *
 * A fact that one of them breaks is not worth trying to prove, and a claim that
 * is so of one and not of another is not settled. That is all they are for.
 * **Nothing is ever concluded to be so because no list here breaks it.**
 *
 * @module
 */
import type { Frame } from "./frame.ts";
import type { Term } from "./claim-term.ts";
import type { Knowledge } from "./claim-graph.ts";

/** Something a list decides, for the list so far. */
export interface Part {
  /** What stands for it. */
  readonly now: Term;
  /** What it is for the empty list. */
  readonly empty: Term;
  /** What it is after one more element. */
  readonly next: Term;
}

/** How many states to look at, and how many elements to try after each. */
const MAX_STATES = 64;
const MAX_ELEMENTS = 64;

/** What each name and element is, by the term for it. */
type Values = ReadonlyMap<Term, Term>;

export class Runs {
  private readonly states: readonly Values[];

  constructor(
    private readonly known: Knowledge,
    private readonly parts: readonly Part[],
    elements: ReadonlySet<Term>,
  ) {
    this.states = this.reached(this.choices([...elements]));
  }

  /** What `fact` is on these lists: each of `<>` and `()` that it ever is. */
  public seen(fact: Term): ReadonlySet<boolean> {
    const seen = new Set<boolean>();
    for (const state of this.states) {
      const value = this.valueOf(fact, state)?.value;
      if (value) seen.add(!value.denies());
    }
    return seen;
  }

  /** What one more element may be, on every list it is drawn from. */
  private choices(elements: readonly Term[]): Values[] {
    let choices: Values[] = [new Map()];
    for (const element of elements) {
      const values = this.known.someElements(element.parts[0]);
      choices = choices.flatMap((choice) =>
        values.map((value) => new Map(choice).set(element, value))
      ).slice(0, MAX_ELEMENTS);
    }
    return choices;
  }

  /** The states that short lists reach, shortest first. */
  private reached(choices: readonly Values[]): Values[] {
    const empty = this.after((part) => part.empty, new Map());
    if (!empty) return [];
    const states = [empty];
    const met = new Set([this.keyOf(empty)]);
    for (const state of states) {
      for (const choice of choices) {
        if (states.length >= MAX_STATES) return states;
        const next = this.after(
          (part) => part.next,
          new Map([...state, ...choice]),
        );
        if (!next || met.has(this.keyOf(next))) continue;
        met.add(this.keyOf(next));
        states.push(next);
      }
    }
    return states;
  }

  private keyOf(state: Values): string {
    return this.parts.map(({ now }) => state.get(now)!.id).join();
  }

  /** Every part as `read` says, or undefined when one has no value. */
  private after(
    read: (part: Part) => Term,
    values: Values,
  ): Values | undefined {
    const after = new Map<Term, Term>();
    for (const part of this.parts) {
      const value = this.valueOf(read(part), values);
      if (!value) return undefined;
      after.set(part.now, value);
    }
    return after;
  }

  /** The value of `term`, or undefined when it has none here. */
  private valueOf(
    term: Term,
    values: Values,
    worked: Map<Term, Term | undefined> = new Map(values),
  ): Term | undefined {
    if (term.value) return term;
    if (worked.has(term)) return worked.get(term);
    const value = this.workedOut(
      term,
      (part) => this.valueOf(part, values, worked),
    );
    worked.set(term, value);
    return value;
  }

  private workedOut(
    term: Term,
    valueOf: (part: Term) => Term | undefined,
  ): Term | undefined {
    if (term.parts.length === 0) return undefined;
    if (term.op === "choice") {
      const question = valueOf(term.parts[0])?.value;
      return question && valueOf(term.parts[question.denies() ? 2 : 1]);
    }
    const parts: Frame[] = [];
    for (const part of term.parts) {
      const value = valueOf(part)?.value;
      if (!value) return undefined;
      parts.push(value);
    }
    const isElement = term.op.startsWith("elem:") ||
      term.op.startsWith("each:");
    return isElement ? undefined : this.known.compute(term.op, parts);
  }
}
