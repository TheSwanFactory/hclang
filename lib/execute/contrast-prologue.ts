/**
 * The comparator `?:`, loaded from HC (spec a31).
 *
 * `?:` names a type, `<?:>`, whose two Invariants say what a Contrast is (spec
 * a31/06). Anywhere outside a type it converts, which needs no HC
 * (`Frame.asContrast`). The type is written in HC, in `hc/contrast.hc`, so a
 * program can read its Invariants. The frames package cannot run HC, so this
 * module installs the reader it calls (`installNamedType`).
 *
 * As with the Denum class (`denum-prologue.ts`), the file is read from the
 * compiled-in bundle, evaluated once per process on first use, in a namespace
 * of its own with no host bindings and no root, and its outcome is kept,
 * failure included.
 *
 * @module
 */
import { type Frame, installNamedType } from "../frames.ts";
import { classOnce, type ClassPrologue } from "./class-prologue.ts";

/** The file, the type's name and the error prefix (`class-prologue.ts`). */
const CONTRAST_PROLOGUE: ClassPrologue = {
  file: "hc/contrast.hc",
  names: ["Contrast"],
  prefix: "contrast-prologue",
};

/** The one load of the type this process uses. */
const contrastOnce = classOnce(CONTRAST_PROLOGUE);

/**
 * The type `<?:>` names, evaluated from the bundle on first use.
 *
 * @returns The schema, or the error that loading it answered.
 */
function contrast(): Frame {
  const loaded = contrastOnce();
  return Array.isArray(loaded) ? loaded[0] : loaded;
}

installNamedType("?:", contrast);
