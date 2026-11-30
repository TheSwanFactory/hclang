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
   * single name, as in `.n^{…}`. Anything that declares no name is not a
   * signature.
   */
  /**
   * The name `written` declares twice, if it does (spec a21/22). Two
   * arguments cannot share a name, so `^` refuses such a signature.
   */
  public static duplicateName(written: Frame): string | undefined {
    const terms = isList(written) ? written.asArray() : [written];
    const seen = new Set<string>();
    for (const term of terms) {
      const name = declaredName(term);
      if (!name) continue;
      if (seen.has(name.key)) return name.key;
      seen.add(name.key);
    }
    return undefined;
  }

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
   * The names this signature supplies for a call, declared in a fresh frame
   * that becomes the call's own, or the refusal that lists what the call left
   * missing or passed beyond the names.
   *
   * The argument is never copied or written: a name it carries is read from
   * it, and only the names it did not give are declared here. It is read as a
   * call reads it, through `getOwn`, because a value held under a name arrives
   * as a handle whose properties are its target's.
   */
  public supply(argument: Frame): Frame {
    const local = new Frame();
    const open = this.names.filter((name) =>
      argument.getOwn(name.key).is.missing
    );
    const single = this.names.length === 1;
    const supplied = single
      ? ClosureSignature.wholeArgument(argument)
      : ClosureSignature.positions(argument);
    supplied.slice(0, open.length).forEach((value, index) =>
      local.set(open[index].key, value)
    );

    const missing: string[] = [];
    for (const name of open.slice(supplied.length)) {
      if (name.fallback) local.set(name.key, name.fallback);
      else missing.push(name.key);
    }
    // Whatever else the signature holds, such as a name's schema, rides along.
    for (const [key, value] of this.written.meta_pairs()) {
      const given = !argument.getOwn(key).is.missing ||
        !local.get_here(key).is.missing;
      if (!given) local.set(key, value);
    }

    const unexpected = single ? [] : supplied.slice(open.length);
    if (missing.length === 0 && unexpected.length === 0) return local;
    return ClosureSignature.refusal(argument.referent(), missing, unexpected);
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
  private static positions(argument: Frame): Frame[] {
    const list = argument.referent();
    return isList(list) ? list.elements() : [];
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
