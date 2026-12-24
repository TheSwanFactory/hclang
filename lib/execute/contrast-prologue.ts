/**
 * The comparator `?:`, loaded from HC (spec a31).
 *
 * In a type `?:` is a test: the one that makes `<?:>` the type of a Contrast.
 * Anywhere else it converts, which needs no HC (`Frame.asContrast`). The test is
 * an HC closure in `hc/contrast.hc`, so a program can read its laws as words. The
 * frames package cannot run HC, so this module installs the reader it calls
 * (`installTypeTest`).
 *
 * As with the Denum class (`denum-prologue.ts`), the file is read from the
 * compiled-in bundle, evaluated once per process on first use, in a namespace
 * of its own with no host bindings and no root, and its outcome is kept,
 * failure included.
 *
 * @module
 */
import { type Frame, installTypeTest } from "../frames.ts";
import { classOnce, type ClassPrologue } from "./class-prologue.ts";

/** The file, the test's name and the error prefix (`class-prologue.ts`). */
const CONTRAST_PROLOGUE: ClassPrologue = {
  file: "hc/contrast.hc",
  names: ["Contrast"],
  prefix: "contrast-prologue",
};

/** The one load of the test this process uses. */
const contrastOnce = classOnce(CONTRAST_PROLOGUE);

/**
 * The test `<?:>` holds, evaluated from the bundle on first use.
 *
 * @returns The closure, or the error that loading it answered.
 */
function contrast(): Frame {
  const loaded = contrastOnce();
  return Array.isArray(loaded) ? loaded[0] : loaded;
}

installTypeTest("?:", contrast);
