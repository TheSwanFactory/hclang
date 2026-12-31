/**
 * The terms a claim is made of, once the names in it stand for anything of
 * their types (spec a31/08). A term is built once, so equal terms are the same
 * object.
 *
 * **Elements.** `p & f` calls `f` on `elem:0` of `p`, which stands for any one
 * element of `p`, and answers `each:0`. Its first part is where the elements
 * come from: `p` itself, a `zip`, a `spread` or a `cart`. The number is how many such
 * calls it is written inside, so an inner call never takes an outer one's
 * element for its own. Each side of a `cart` adds a letter, because the two
 * sides are chosen independently even when they come from the same list.
 *
 * @module
 */
import { Frame } from "./frame.ts";

/** One term: an operator and its parts, a value, or a name. */
export interface Term {
  readonly id: number;
  readonly op: string;
  readonly parts: readonly Term[];
  /** The value, when this is one. */
  readonly value?: Frame;
  /** The type a name was declared with. */
  readonly type?: Term;
}

const TAGGED = /^(each|elem):(\d+)([LR]*)$/;

/**
 * The terms that are always `<>` or `()`. `answer` holds a name and is nothing
 * HC runs: it stands for an answer that is not known yet. Neither is `value?`,
 * which asks whether its part is a value and not an error.
 */
const ANSWERS: ReadonlySet<string> = new Set(["=", "~", "answer", "value?"]);

/** Builds and keeps the terms of one inquiry. */
export class Terms {
  private readonly built = new Map<string, Term>();
  private count = 0;

  /** The term for `op` applied to `parts`. */
  public of(op: string, ...parts: readonly Term[]): Term {
    const ordered = op === "=" || op === "zip" || op === "spread" ||
        op === "fill"
      ? [...parts].sort((a, b) => a.id - b.id)
      : parts;
    const key = `${op}(${ordered.map((part) => part.id).join()})`;
    // What is filled has elements of the same type.
    const type = op === "filled" ? parts[0].type : undefined;
    return this.keep(key, { op, parts: ordered, type });
  }

  /** The term for a value that `key` tells apart from every other. */
  public value(key: string, value: Frame): Term {
    return this.keep(`value ${key}`, { op: "value", parts: [], value });
  }

  /** A new name, which stands for anything of `type`. */
  public name(type?: Term): Term {
    return this.keep(`name ${this.count}`, { op: "name", parts: [], type });
  }

  /** Where the elements of two lists paired in lockstep come from. */
  public zip(left: Term, right: Term): Term {
    const sources = new Set(
      [left, right].flatMap((from) => from.op === "zip" ? from.parts : [from]),
    );
    return sources.size === 1 ? left : this.of("zip", ...sources);
  }

  /**
   * Where the pieces of two rows of bits come from, when an operator works on
   * them bit by bit (spec a35/02b). One bit is spread over every bit of the
   * other row, so the answer is as long as the longer, where a zip is as long
   * as the shorter. Both draw one element of each row, and both are empty when
   * either row is.
   */
  public spread(left: Term, right: Term): Term {
    const sources = new Set(
      [left, right].flatMap((from) =>
        from.op === "spread" ? from.parts : [from]
      ),
    );
    return sources.size === 1 ? left : this.of("spread", ...sources);
  }

  /**
   * Where the pieces of two rows come from when the shorter is filled with
   * zeros on the left, as `+^` fills it (#733). It is as long as the longer.
   * Each side is `filled`, so what is known of an element of a row is not taken
   * to be so of a zero that stands where the row has none.
   */
  public fill(left: Term, right: Term): Term {
    const sources = new Set(
      [left, right].map((from) => this.filled(from)).flatMap((from) =>
        from.op === "fill" ? from.parts : [from]
      ),
    );
    return this.of("fill", ...sources);
  }

  /** `source` with each list it draws on filled. */
  public filled(source: Term): Term {
    if (source.op === "filled") return source;
    return ["zip", "spread", "fill", "cart"].includes(source.op)
      ? this.of(source.op, ...source.parts.map((from) => this.filled(from)))
      : this.of("filled", source);
  }

  /**
   * One element of each list that `source` draws on, which are together what
   * one call of a body is given. They exist only if `source` holds something.
   *
   * @param tag The tag of the `each` that draws them.
   */
  public drawn(source: Term, tag: string): Term[] {
    if (source.op === "zip" || source.op === "spread" || source.op === "fill") {
      return source.parts.flatMap((from) => this.drawn(from, tag));
    }
    if (source.op === "cart") {
      return ["L", "R"].flatMap((side, at) =>
        this.drawn(source.parts[at], tag + side)
      );
    }
    return [this.of(`elem:${tag}`, source)];
  }

  /**
   * `term` with every element at depth `from` or deeper moved to `to` or
   * deeper. The elements at `from` itself are given the side `side` of a cart.
   */
  public moved(term: Term, from: number, to: number, side = ""): Term {
    if (from === to && side === "") return term;
    const parts = term.parts.map((part) => this.moved(part, from, to, side));
    const tag = TAGGED.exec(term.op);
    if (!tag || Number(tag[2]) < from) {
      return term.parts.length === 0 ? term : this.of(term.op, ...parts);
    }
    const depth = Number(tag[2]);
    const suffix = depth === from ? side + tag[3] : tag[3];
    return this.of(`${tag[1]}:${depth + to - from}${suffix}`, ...parts);
  }

  /** `term` with each name in `reading` replaced by what it is read as. */
  public bound(term: Term, reading: ReadonlyMap<Term, Term>): Term {
    const read = reading.get(term);
    if (read) return read;
    return term.parts.length === 0 ? term : this.of(
      term.op,
      ...term.parts.map((part) => this.bound(part, reading)),
    );
  }

  private keep(key: string, made: Omit<Term, "id">): Term {
    const known = this.built.get(key);
    if (known) return known;
    const term: Term = { ...made, id: this.count++ };
    this.built.set(key, term);
    return term;
  }
}

/** Whether `term` can only be `<>` or a no, which is `()` or `[]`. */
export function isAnswer(term: Term): boolean {
  if (term.value) return term.value === Frame.all || term.value.denies();
  if (term.op === "list") return term.parts.length === 0;
  return ANSWERS.has(term.op) || (term.op === "!" && isAnswer(term.parts[0])) ||
    (term.op === "choice" && term.parts.slice(1).every(isAnswer));
}

/** The depth of an `each` or `elem`, with its side, or undefined. */
export function tagOf(term: Term): string | undefined {
  const tag = TAGGED.exec(term.op);
  return tag ? `${tag[2]}${tag[3]}` : undefined;
}

/** `term` and everything in it, outermost first, without repeats. */
export function subterms(
  term: Term,
  enter: (term: Term) => boolean = () => true,
  seen: Set<Term> = new Set(),
): Set<Term> {
  if (seen.has(term)) return seen;
  seen.add(term);
  if (enter(term)) {
    for (const part of term.parts) subterms(part, enter, seen);
  }
  return seen;
}

/** The elements `each` calls its body on, among those in the body. */
function elementsOf(each: Term): Term[] {
  const depth = parseInt(tagOf(each)!);
  return [...subterms(each.parts[1])].filter((term) =>
    term.op.startsWith("elem:") &&
    parseInt(tagOf(term)!) === depth
  );
}

/** The elements in `term` that no `each` in it chooses. */
export function freeElements(term: Term): Set<Term> {
  const free = new Set<Term>();
  for (const part of term.parts) {
    for (const element of freeElements(part)) free.add(element);
  }
  if (term.op.startsWith("elem:")) free.add(term);
  if (term.op.startsWith("each:")) {
    for (const element of elementsOf(term)) free.delete(element);
  }
  return free;
}
