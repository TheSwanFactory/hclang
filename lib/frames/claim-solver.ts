/**
 * Settles a claim from the Invariants of the types in it (spec a31/08).
 *
 * A claim is always so, never so, or not settled. What the graph does not
 * decide is taken each way it can go: an answer such as `a = b` is `<>` or it is
 * `()`, and what has a type that lists its values is one of them. A claim that
 * holds each way holds. A way that contradicts an Invariant cannot happen, and
 * is passed over.
 *
 * A question about one element is taken both ways only while that one element
 * is spoken of. Two elements of a list may answer it differently.
 *
 * @module
 */
import { freeElements, subterms, tagOf, type Term } from "./claim-term.ts";
import { ClaimGraph, type Knowledge } from "./claim-graph.ts";

/** How often a claim may be taken more than one way, one inside another. */
const MAX_DEPTH = 10;
/**
 * How many graphs one question may build. A claim about two rows of grain 5
 * takes 1057: one for each of the 32 * 32 pairs of pieces, and 33 on the way.
 */
const MAX_GRAPHS = 1100;

/** What each of some terms is taken to be `=` to. */
type Assumed = ReadonlyMap<Term, Term>;

export class ClaimSolver {
  private graphs = 0;
  /** How much of what is assumed was given with the claim. */
  private supposed = 0;

  constructor(private readonly known: Knowledge) {}

  /**
   * Whether `claim`, which is `<>` or `()`, is always `<>` or always `()`.
   *
   * @param claim The claim.
   * @param elements The elements the claim is about, chosen outside it.
   * @returns True, false, or undefined when it is not settled.
   */
  public settle(claim: Term, elements: ReadonlySet<Term>): boolean | undefined {
    const always = this.follows(claim, [], elements);
    const opposite = this.known.terms.of("!", claim);
    const never = this.follows(opposite, [], elements);
    // Both are so when nothing has the types, and then there is no answer.
    return always === never ? undefined : always;
  }

  /**
   * Whether `fact` is `<>` whenever everything `given` is. What is given may
   * not be able to be so together, and then anything follows.
   *
   * @param elements The elements both speak of.
   */
  public follows(
    fact: Term,
    given: readonly Term[],
    elements: ReadonlySet<Term>,
  ): boolean {
    this.graphs = 0;
    this.supposed = given.length;
    const assumed = new Map(given.map((term) => [term, this.known.yes]));
    return this.holds(fact, assumed, elements);
  }

  /** Whether `claim` is `<>` in every way that is possible. */
  private holds(
    claim: Term,
    assumed: Assumed,
    elements: ReadonlySet<Term>,
  ): boolean {
    if (this.graphs++ > MAX_GRAPHS) return false;
    const graph = this.graphOf(claim, assumed, elements);
    if (graph.impossible) return true;
    const value = graph.valueOf(claim);
    if (value && !value.denies()) return true;
    if (assumed.size - this.supposed >= MAX_DEPTH) return false;

    // Where it is `()`, what was assumed may yet turn out to be impossible.
    const { term, values } = this.question(claim, graph, elements) ?? {};
    return term !== undefined &&
      values!.every((taken) =>
        this.holds(claim, new Map(assumed).set(term, taken), elements)
      );
  }

  /**
   * What to take each way next: what the claim speaks of before what it does
   * not, and there what has a type that lists its values before an answer,
   * which is `<>` or `()`.
   */
  private question(
    claim: Term,
    graph: ClaimGraph,
    elements: ReadonlySet<Term>,
  ): { term: Term; values: readonly Term[] } | undefined {
    const either = [this.known.yes, this.known.no];
    const ways = new Map<Term, readonly Term[]>([
      ...graph.listed(),
      ...graph.undecided().map((term) => [term, either] as const),
    ]);
    const open = [...ways.keys()].filter((term) =>
      [...freeElements(term)].every((element) => elements.has(element))
    );
    const within = subterms(claim);
    const term = open.find((each) => within.has(each)) ?? open[0];
    return term && { term, values: ways.get(term)! };
  }

  /** What follows from the Invariants and what was assumed. */
  private graphOf(
    claim: Term,
    assumed: Assumed,
    elements: ReadonlySet<Term>,
  ): ClaimGraph {
    const graph = new ClaimGraph(this.known, elements);
    graph.place(claim);
    for (const [term, way] of assumed) {
      graph.equate(term, way);
    }
    graph.settle();
    while (
      !graph.impossible && this.joinLists(graph, claim, assumed, elements)
    ) {
      graph.settle();
    }
    return graph;
  }

  /**
   * Two answers of `&` over one source are `=` when any one element's are. The
   * element is taken as given for that question, and for no other.
   */
  private joinLists(
    graph: ClaimGraph,
    claim: Term,
    assumed: Assumed,
    elements: ReadonlySet<Term>,
  ): boolean {
    const outside = (term: Term): boolean => !term.op.startsWith("each:");
    const lists = [...subterms(claim, outside)].filter((term) =>
      !outside(term)
    );
    for (const [at, left] of lists.entries()) {
      for (const right of lists.slice(at + 1)) {
        if (
          left.op !== right.op || left.parts[0] !== right.parts[0] ||
          graph.equal(left, right)
        ) continue;
        const chosen = new Set([
          ...elements,
          ...this.known.terms.drawn(left.parts[0], tagOf(left)!),
        ]);
        const same = this.known.equal(left.parts[1], right.parts[1]);
        if (this.holds(same, assumed, chosen)) {
          graph.equate(left, right);
          return true;
        }
      }
    }
    return false;
  }
}
