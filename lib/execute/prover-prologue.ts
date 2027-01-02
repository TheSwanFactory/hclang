/**
 * The prover written in HC, which `?~` asks before its own (spec a36/10).
 *
 * `settle` in `hc/prover.hc` is given a claim, its names and their types. It
 * steps the claim itself and has no rule for any operation, so where it answers
 * `<>` or `()` that is the answer of `?~`. Anything else it answers is not
 * taken: `$!.unsettled`, an error, and what it shows for a claim that is
 * sometimes so. `claim.ts` then asks the claim as it did before.
 *
 * As with the Denum class (`denum-prologue.ts`), the file is read from the
 * compiled-in bundle, evaluated once per process on first use, in a namespace
 * of its own with no host bindings and no root.
 *
 * @module
 */
import {
  type ClaimSettler,
  Frame,
  FrameArray,
  FrameExpr,
  FrameGroup,
  FrameSymbol,
  installClaimSettler,
} from "../frames.ts";
import { classOnce, type ClassPrologue } from "./class-prologue.ts";

/** The file, the one name read from it, and the error prefix. */
const PROVER_PROLOGUE: ClassPrologue = {
  file: "hc/prover.hc",
  names: ["settle"],
  prefix: "prover-prologue",
};

/** The `settle` closure, evaluated from the bundle on first use. */
const proverNames = classOnce(PROVER_PROLOGUE);

/**
 * A settler that asks the closure `load` answers.
 *
 * @param load Answers `settle`, or the error that loading it answered.
 * @returns The settler, which answers nothing where `settle` does not settle.
 */
export function settlerFrom(load: () => Frame[] | Frame): ClaimSettler {
  return () => {
    const loaded = load();
    if (!Array.isArray(loaded)) return undefined;
    const [settle] = loaded;
    return (claim, names) => {
      const keys = names.map(({ key }) => FrameSymbol.address(key));
      const types = names.map(({ schema }) => schema ?? Frame.nil);
      const answer = FrameExpr.answeredValue(
        settle.call(
          new FrameArray([
            claim,
            keys.length === 1 ? keys[0] : new FrameGroup(keys),
            new FrameArray(types),
          ]),
        ),
      ).referent();
      return answer === Frame.all || answer === Frame.nil ? answer : undefined;
    };
  };
}

installClaimSettler(settlerFrom(proverNames));
