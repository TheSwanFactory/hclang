import { Frame } from "./frame.ts";
import { FrameArray } from "./frame-array.ts";
import { FrameGroup } from "./frame-group.ts";
import type { FrameBinding } from "./frame-symbol.ts";

/** One declared argument: its key, and its default when it was written with one. */
type SignatureName = { readonly key: string; readonly fallback?: Frame };

/** The declaration a term echoes, read structurally as `frame-list.ts` reads it. */
const echoedBinding = (term: Frame): FrameBinding | undefined =>
  (term as unknown as { readonly binding?: FrameBinding }).binding;

/** Whether a value is a group or an array. */
const isList = (value: Frame): boolean =>
  value instanceof FrameArray || value instanceof FrameGroup;

/** The argument a term of a signature declares, if it declares one. */
const declaredName = (term: Frame): SignatureName | undefined => {
  const binding = echoedBinding(term);
  if (binding) return { key: binding.key, fallback: binding.value };
  return term.isSymbol() ? { key: term.spelling() } : undefined;
};

/**
 * The arguments a closure declares with `^`, and the one place that decides
 * how a call's argument supplies them (spec a21/08).
 *
 * A closure takes one argument. A signature with one name names that argument;
 * a signature with several names names its elements. Either way a name the
 * caller gave as a property wins, a name left open takes its default, and a
 * name with neither is reported missing.
 */
export class ClosureSignature {
  private constructor(
    private readonly written: Frame,
    private readonly names: readonly SignatureName[],
  ) {}

  /**
   * The signature `written` declares: a group or an array of names, or a
   * single name, since parentheses around one term are that term. Anything
   * that declares no name is not a signature.
   */
  public static from(written: Frame): ClosureSignature | undefined {
    const terms = isList(written) ? written.asArray() : [written];
    const names = new Map<string, SignatureName>();
    for (const term of terms) {
      const name = declaredName(term);
      if (name) names.set(name.key, { ...names.get(name.key), ...name });
    }
    return names.size > 0
      ? new ClosureSignature(written, [...names.values()])
      : undefined;
  }

  /**
   * A copy of `argument` carrying every declared name, or the refusal that
   * lists what the call left missing or supplied beyond the names.
   *
   * The argument is read as a call reads it, through `getOwn`: a value held
   * under a name arrives as a handle, and its properties are its target's.
   */
  public prepare(argument: Frame): Frame {
    const subject = argument.referent();
    const prepared = subject.copy();
    const open = this.names.filter((name) =>
      prepared.getOwn(name.key).is.missing
    );
    const single = this.names.length === 1;
    const supplied = single
      ? ClosureSignature.wholeArgument(argument)
      : ClosureSignature.positions(argument, subject);
    supplied.slice(0, open.length).forEach((value, index) =>
      prepared.set(open[index].key, value)
    );

    for (const name of open.slice(supplied.length)) {
      if (name.fallback) prepared.set(name.key, name.fallback);
    }
    // Whatever else the signature holds, such as a name's schema, rides along.
    for (const [key, value] of this.written.meta_pairs()) {
      if (prepared.getOwn(key).is.missing) prepared.set(key, value);
    }

    const missing = this.names
      .map((name) => name.key)
      .filter((key) => prepared.getOwn(key).is.missing);
    const unexpected = single ? [] : supplied.slice(open.length);
    if (missing.length === 0 && unexpected.length === 0) return prepared;
    return ClosureSignature.refusal(subject, missing, unexpected);
  }

  /**
   * What a one-name signature binds: the whole argument, as it was passed, so
   * an object or a mutable handle reaches the body under that name. Nil is no
   * argument, and a lone declaration such as `(.m 5)` is an argument given by
   * name, so neither supplies anything and the name falls to its default or
   * is missing.
   */
  private static wholeArgument(argument: Frame): Frame[] {
    return argument === Frame.nil || echoedBinding(argument) ? [] : [argument];
  }

  /**
   * What a several-name signature fills its open names from, in order: the
   * elements of a group or an array. A value that is not a list has none.
   */
  private static positions(argument: Frame, subject: Frame): Frame[] {
    return isList(subject) ? argument.elements() : [];
  }

  private static refusal(
    subject: Frame,
    missing: readonly string[],
    unexpected: readonly Frame[],
  ): Frame {
    const problems = [
      ...subject.meta_pairs().map(([key, value]) => `.${key} ${value}`),
      ...missing.map((key) => `$!missing-required-argument .${key};`),
      ...unexpected.map((value) => `$!unexpected-argument ${value};`),
    ];
    return Frame.error(`$!invalid-argument-list (${problems.join(", ")})`);
  }
}
