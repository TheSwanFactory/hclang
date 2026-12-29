/**
 * Watching the lists written in a schema while it is built (spec a31/21).
 *
 * A list holds an error like any other element, so what a schema is made of may
 * have failed though no term of the schema did, as in `<.?- [nope, 1]; 0>`. Only
 * the list knows which term gave which answer, since it drops the statements
 * that succeeded. So it reports them here before it does.
 *
 * What is watched is the lists as they are written, and not every list built
 * meanwhile. One that a closure builds when it is called is not the schema's.
 *
 * @module
 */
import type { Frame } from "./frame.ts";

/** Told the terms of a watched list, and what each of them answered. */
type OnTerms = (written: readonly Frame[], answers: readonly Frame[]) => void;

let watched: { lists: ReadonlySet<Frame>; onTerms: OnTerms } | undefined;

/** Runs `work`, and tells `onTerms` of each of `lists` that it evaluates. */
export function watchLists<T>(
  lists: ReadonlySet<Frame>,
  onTerms: OnTerms,
  work: () => T,
): T {
  const outer = watched;
  watched = { lists, onTerms };
  try {
    return work();
  } finally {
    watched = outer;
  }
}

/** Reports what the terms of `list` answered, one answer to each. */
export function reportTerms(
  list: Frame,
  written: readonly Frame[],
  answers: readonly Frame[],
): void {
  if (watched?.lists.has(list)) watched.onTerms(written, answers);
}
