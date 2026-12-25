/**
 * Settles a claim from the Invariants of the types in it (spec a31/08).
 *
 * A claim is always so, never so, or not settled. What the graph does not
 * decide is taken both ways: an answer such as `a = b` is `<>` or it is `()`,
 * and a claim that holds either way holds. A way that contradicts an Invariant
 * cannot happen, and is passed over.
 *
 * A question about one element is taken both ways only while that one element
 * is spoken of. Two elements of a list may answer it differently.
 *
 * @module
 */
import { freeElements, subterms, tagOf, type Term } from "./claim-term.ts";
import { ClaimGraph, type Knowledge } from "./claim-graph.ts";

/** How often a claim may be taken both ways, one inside another. */
const MAX_DEPTH = 7;
/** How many graphs one claim may build. */
const MAX_GRAPHS = 600;

/** One way the undecided answers could go. */
type Assumed = ReadonlyMap<Term, boolean>;

/** What became of a claim under one set of assumptions. */
type Outcome = "always" | "never" | "open" | "impossible";

export class ClaimSolver {
  private graphs = 0;

  constructor(private readonly known: Knowledge) {}

  /**
   * Whether `claim`, which is `<>` or `()`, is always `<>` or always `()`.
   *
   * @param claim The claim.
   * @param elements The elements the claim is about, chosen outside it.
   * @returns True, false, or undefined when it is not settled.
   */
  public settle(claim: Term, elements: ReadonlySet<Term>): boolean | undefined {
    this.graphs = 0;
    const outcome = this.outcome(claim, new Map(), elements);
    return outcome === "always"
      ? true
      : outcome === "never"
      ? false
      : undefined;
  }

  private outcome(
    claim: Term,
    assumed: Assumed,
    elements: ReadonlySet<Term>,
  ): Outcome {
    if (this.graphs++ > MAX_GRAPHS) return "open";
    const graph = this.graphOf(claim, assumed, elements);
    if (graph.impossible) return "impossible";
    const value = graph.valueOf(claim);
    if (value) return value.is.void ? "never" : "always";
    if (assumed.size >= MAX_DEPTH) return "open";

    const undecided = this.question(claim, graph, elements);
    if (!undecided) return this.lastWays(claim, assumed, elements);
    return this.bothWays(claim, undecided, assumed, elements);
  }

  /**
   * What to take both ways next: an answer within the claim, innermost first,
   * and then one that an Invariant spoke of.
   */
  private question(
    claim: Term,
    graph: ClaimGraph,
    elements: ReadonlySet<Term>,
  ): Term | undefined {
    const within = subterms(claim);
    const open = graph.undecided().filter((term) =>
      term !== claim &&
      [...freeElements(term)].every((element) => elements.has(element))
    );
    return [...within].reverse().find((term) => open.includes(term)) ??
      open[0];
  }

  /** The claim itself is a question too: one way may be impossible. */
  private lastWays(
    claim: Term,
    assumed: Assumed,
    elements: ReadonlySet<Term>,
  ): Outcome {
    if (assumed.has(claim)) return "open";
    return this.bothWays(claim, claim, assumed, elements);
  }

  private bothWays(
    claim: Term,
    undecided: Term,
    assumed: Assumed,
    elements: ReadonlySet<Term>,
  ): Outcome {
    const either: Outcome[] = [];
    for (const way of [true, false]) {
      const outcome = this.outcome(
        claim,
        new Map(assumed).set(undecided, way),
        elements,
      );
      if (outcome === "open") return "open";
      if (outcome !== "impossible" && !either.includes(outcome)) {
        either.push(outcome);
      }
      if (either.length > 1) return "open";
    }
    return either[0] ?? "impossible";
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
      graph.equate(term, way ? this.known.yes : this.known.no);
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
        const same = this.known.terms.of("=", left.parts[1], right.parts[1]);
        const outcome = this.outcome(same, assumed, chosen);
        if (outcome === "always" || outcome === "impossible") {
          graph.equate(left, right);
          return true;
        }
      }
    }
    return false;
  }
}
