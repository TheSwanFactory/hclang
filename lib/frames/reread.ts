// Loaded by the reduce operator only. Re-reading needs FrameArg, a subclass of
// FrameSymbol, and frame-symbol.ts itself imports frame-lazy.ts, so this cannot
// live on FrameLazy without loading the subclass before its base.
import { Frame } from "./frame.ts";
import { FrameArg } from "./frame-arg.ts";
import { FrameExpr, FrameScoped, resumeAt } from "./frame-expr.ts";
import { FrameName } from "./frame-name.ts";
import { FrameOperator, FrameSymbol } from "./frame-symbol.ts";
import { FrameWord } from "./frame-word.ts";
import { EvaluationScope } from "./evaluation-scope.ts";
import type { ReceiverState } from "./bound-method.ts";
import { isStackOverflow } from "./stack-overflow.ts";

/**
 * `atoms | receiver` for a walk (#429, spec a17): the body the atoms spell,
 * folded from `receiver` where the fold is written, as any body folds (spec
 * a25/25b §5). Resuming is the inverse of `FrameLazy.elements`, and no closure
 * is rebuilt to run it (spec a25/27a §2.7).
 *
 * A walk is evaluation stopped before each term's last step, so this finishes
 * it. A word becomes the atom it spells, a lookup, an operator, a parameter or
 * a name, and a `;` word ends a statement, so the body is a sequence when one
 * was walked. Every other atom is kept as it is, a nested closure or aggregate
 * included. A lookup or compound atom the walk held with its closure's scope
 * resolves there, after the resumption's own frame and the receiver; anything
 * else resolves at `site`, as a name written there would.
 */
export function foldAtoms(
  atoms: readonly Frame[],
  receiver: Frame,
  site?: EvaluationScope,
  receiverState?: ReceiverState,
): Frame {
  const statements: FrameExpr[] = [];
  let terms: Frame[] = [];
  let sequence = false;
  const close = (statement: boolean): void => {
    if (terms.length === 0 && !statement) return;
    const expr = new FrameExpr(terms);
    expr.is.statement = statement;
    statements.push(expr);
    terms = [];
  };
  for (const atom of atoms) {
    if (atom instanceof FrameWord && atom.spelling() === ";") {
      sequence = true;
      close(true);
    } else if (atom instanceof FrameWord && atom.spelling() === ",") {
      close(false);
    } else {
      terms.push(atomOf(atom, site));
    }
  }
  close(false);
  // Statements stay statements, as the parser holds them, so a statement's
  // own forms, such as `x .<^>`, resume as they run.
  const scope = (site ?? EvaluationScope.from([])).foldedIn(
    new Frame(),
    new Frame(),
    receiverState,
  );
  try {
    return FrameExpr.evaluateBody(statements, scope, sequence, receiver);
  } catch (error) {
    if (isStackOverflow(error)) return Frame.error("$!.recursion-limit");
    throw error;
  }
}

function atomOf(atom: Frame, site?: EvaluationScope): Frame {
  if (atom instanceof FrameScoped) {
    return resumeAt(atom.term.copy(), atom.scope, site);
  }
  if (!(atom instanceof FrameWord)) return atom;
  const spelling = atom.spelling();
  if (atom.isAddress()) return new FrameName(spelling);
  if (FrameOperator.Accepts(spelling[0])) return new FrameOperator(spelling);
  // A fresh term, never an interned one, so the resumption it is marked for
  // belongs to this body alone.
  const term = /^_+$/.test(spelling)
    ? new FrameArg(spelling)
    : new FrameSymbol(spelling);
  return atom.scope ? resumeAt(term, atom.scope, site) : term;
}
