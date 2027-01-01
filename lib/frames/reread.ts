// Loaded by the reduce operator only. Re-reading needs FrameArg, a subclass of
// FrameSymbol, and frame-symbol.ts itself imports frame-lazy.ts, so this cannot
// live on FrameLazy without loading the subclass before its base.
import { type AtomFold, Frame } from "./frame.ts";
import { FrameArg } from "./frame-arg.ts";
import { FrameExpr, resumeAt } from "./frame-expr.ts";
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
 * it. Each atom puts itself into the fold (`Frame.foldInto`): a word becomes
 * the atom it spells, a lookup, an operator, a parameter or a name, and a `;`
 * word ends a statement, so the body is a sequence when one was walked. Every
 * other atom is kept as it is, a nested closure or aggregate included. A lookup or compound atom the walk held with its closure's scope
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
  const fold: AtomFold = {
    site,
    endStatement: () => {
      sequence = true;
      close(true);
    },
    endElement: () => close(false),
    push: (term) => terms.push(term),
  };
  for (const atom of atoms) {
    const name = heldName(atom);
    if (name) fold.push(name);
    else atom.foldInto(fold);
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

/**
 * The name a fold resumes for a name in hand, as it does for the word `.x`
 * (spec a36/09a). A word is a name, and the two are `=`, so they fold alike:
 * at the head of a statement the name declares, into the fold's own frame,
 * and after a receiver it selects a member. Before this a name that `&&`
 * handed over was applied as a value, and declared nothing.
 */
const heldName = (atom: Frame): FrameName | undefined => {
  const held = atom.referent();
  return held instanceof FrameSymbol && held.is.address === true
    ? new FrameName(held.spelling())
    : undefined;
};

/** The atom a walked word spells, resumed where its closure was bound. */
FrameWord.resume = (word: FrameWord, site?: EvaluationScope): Frame => {
  const spelling = word.spelling();
  if (word.isAddress()) return new FrameName(spelling);
  if (FrameOperator.Accepts(spelling[0])) return new FrameOperator(spelling);
  // A fresh term, never an interned one, so the resumption it is marked for
  // belongs to this body alone.
  const term = /^_+$/.test(spelling)
    ? new FrameArg(spelling)
    : new FrameSymbol(spelling);
  return word.scope ? resumeAt(term, word.scope, site) : term;
};
