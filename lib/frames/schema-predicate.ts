/**
 * Installs predicate schema candidates (#536): a closure inside a schema, a
 * `FrameLazy` or a `BoundMethod` (a closure read by dot), possibly behind a
 * handle, is a predicate. Matching is read-only (spec a25/25b §7).
 *
 * - **When the schema is built,** a predicate is refused if the atoms `&`
 *   collects from it establish a write by themselves: a setter or a marked
 *   member call on a name the predicate did not declare
 *   (`Frame.writesAmong`). What a call inside it will do is not predicted.
 * - **While it matches,** each call runs under a write guard, which refuses a
 *   write to any frame the call did not create before it lands
 *   (write-guard.ts). That covers what the build could not see, such as a
 *   write through the matched value or through a closure held in an
 *   aggregate.
 *
 * It lives here because schema-matcher.ts is imported by frame.ts and cannot
 * import the closure machinery.
 */
import { FrameLazy } from "./frame-lazy.ts";
import { Frame } from "./frame.ts";
import { BoundMethod } from "./bound-method.ts";
import { RefusedWrite, withWriteGuard, WriteGuard } from "./write-guard.ts";
import { installSchemaPredicates } from "./schema-matcher.ts";

/** Both schema construction and matching refuse writes to existing state. */
function readOnlySchema(action: () => Frame): Frame {
  const guard = new WriteGuard();
  try {
    return withWriteGuard(guard, action);
  } catch (error) {
    // A refusal by an enclosing guard belongs to whoever installed it.
    if (!(error instanceof RefusedWrite) || error.guard !== guard) {
      throw error;
    }
    return Frame.error("$!.schema-predicate-effect");
  }
}

installSchemaPredicates({
  predicateOf: (candidate) => {
    const target = candidate.referent();
    return target instanceof FrameLazy || target instanceof BoundMethod
      ? target
      : undefined;
  },
  openNames: (predicate) => {
    const closure = predicate instanceof BoundMethod
      ? predicate.methodBody()
      : predicate;
    return closure instanceof FrameLazy ? closure.openNames() : [];
  },
  hasEffect: (predicate) => Frame.writesAmong(predicate.elements()),
  // A name is a value to test here, not a member to read (spec a31/06).
  call: (predicate, value) =>
    readOnlySchema(() =>
      predicate instanceof FrameLazy || predicate instanceof BoundMethod
        ? predicate.test(value)
        : predicate.call(value, Frame.nil)
    ),
  evaluate: (term, input) => readOnlySchema(() => term.in(input)),
});
