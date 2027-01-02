/**
 * Asking a claim of the prover written in HC (spec a36/10).
 *
 * That prover is `settle` in `hc/prover.hc`. The frames package cannot run HC
 * source, so the evaluator installs how it is asked
 * (`lib/execute/prover-prologue.ts`), as it installs the Denum's constructor.
 *
 * @module
 */
import type { Frame } from "./frame.ts";
import { FrameLazy } from "./frame-lazy.ts";
import { asStepped, onlyWritingWhatItMakes, Unsettled } from "./inquiry.ts";
import type { OpenName } from "./schema-matcher.ts";
import { overflowsMet } from "./stack-overflow.ts";

/**
 * Answers how to ask the prover in HC, loading it on first use, or nothing
 * where it cannot be loaded. What it is asked answers `<>` or `()` for a claim
 * that is always or never so, and nothing for any other.
 */
export type ClaimSettler = () =>
  | ((claim: Frame, names: readonly OpenName[]) => Frame | undefined)
  | undefined;

let settler: ClaimSettler | undefined;

/**
 * Installs how the prover in HC is asked, or that it is not.
 *
 * @returns What was installed before.
 */
export function installClaimSettler(
  installed: ClaimSettler | undefined,
): ClaimSettler | undefined {
  const before = settler;
  settler = installed;
  return before;
}

/**
 * What the prover in HC settles of `claim`: `<>`, `()`, or nothing.
 *
 * It calls the claim on values, and many times. So it is asked as an example is
 * (`claim-examples.ts`). A claim that reads a resource, asks a claim, writes
 * what it did not make, or steps a closure that has a return contract is left to
 * `claim.ts`.
 *
 * A case that errors is set aside. The prover calls the claim from deeper in
 * the host's stack than a program does, so a case may overflow here and not
 * there. What was answered then is not taken.
 *
 * @param claim The claim as written, without the names it is about.
 * @param signed The claim with those names as its signature.
 */
export function settledInHC(claim: Frame, signed: Frame): Frame | undefined {
  if (!(claim instanceof FrameLazy) || !(signed instanceof FrameLazy)) {
    return undefined;
  }
  const names = signed.openNames();
  const typed = names.length > 0 && names.every(({ schema }) => schema);
  if (!typed || signed.hasDefaults()) return undefined;
  const settle = settler?.();
  if (!settle) return undefined;
  const before = overflowsMet();
  try {
    const answer = asStepped(() =>
      onlyWritingWhatItMakes(() => settle(claim, names))
    );
    return overflowsMet() === before ? answer : undefined;
  } catch (error) {
    if (!(error instanceof Unsettled)) throw error;
    return undefined;
  }
}
