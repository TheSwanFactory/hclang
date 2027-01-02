/**
 * The numerical classes, loaded from HC for `.#+`, `.#-` and `.#=`.
 *
 * `.#+` answers a Denum, `.#-` a Zenum and `.#=` an Anum (spec a14/09). Each
 * is an HC class, in `hc/denum.hc`, `hc/zenum.hc` and `hc/anum.hc`, and each
 * reading is one call of a closure in that file. The frames package cannot run
 * HC, so this module installs what it asks (`Frame.numeral`).
 *
 * As with the Denum class (`denum-prologue.ts`), a file is read from the
 * compiled-in bundle, evaluated once per process on first use, in a namespace
 * of its own with no host bindings and no root. So none of the three may
 * import another. Each reaches the next through these readings instead.
 *
 * @module
 */
import { Frame, FrameExpr } from "../frames.ts";
import { classOnce } from "./class-prologue.ts";
import { denumReader } from "./denum-prologue.ts";

/** The one closure a file declares for its reading, or the failure to load. */
function readerOf(file: string, name: string, prefix: string): () => Frame {
  const load = classOnce({ file, names: [name], prefix });
  return () => {
    const loaded = load();
    return Array.isArray(loaded) ? loaded[0] : loaded;
  };
}

const zenum = readerOf("hc/zenum.hc", "Zenum", "zenum-prologue");
const anum = readerOf("hc/anum.hc", "Anum", "anum-prologue");

/**
 * Reads `source` as the numerical class that `key` names.
 *
 * @param key One of `Frame.NUMERALS`.
 * @param source The frame observed.
 * @returns The value of the class, or its refusal.
 */
export function observeNumeral(key: string, source: Frame): Frame {
  const reader = key === "#+" ? denumReader() : key === "#-" ? zenum() : anum();
  if (reader.isFailedResult() || reader.observationError()) return reader;
  return FrameExpr.answeredValue(reader.call(source)).referent();
}

Frame.numeral = observeNumeral;
