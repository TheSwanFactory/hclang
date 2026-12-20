import { Frame } from "./frame.ts";
import { FrameArray } from "./frame-array.ts";
import { FrameGroup } from "./frame-group.ts";
import { isFrameMatcher } from "./frame-match.ts";
import type { FrameBinding } from "./frame-symbol.ts";

/**
 * One declared argument: its key, its default when it was written with one,
 * and the frame that holds its default and schema. That is the signature
 * itself, or a group of one declaration nested in it, as in `[(.a 1), .b]`.
 */
type SignatureName = {
  readonly key: string;
  readonly fallback?: Frame;
  readonly holder: Frame;
};

/** The declaration a term echoes, read structurally as `frame-list.ts` reads it. */
const echoedBinding = (term: Frame): FrameBinding | undefined =>
  (term as unknown as { readonly binding?: FrameBinding }).binding;

/** Whether a value is a group or an array. */
const isList = (value: Frame): boolean =>
  value instanceof FrameArray || value instanceof FrameGroup;

/** The terms of a signature: a list's elements, or the one name it is. */
const termsOf = (written: Frame): Frame[] =>
  isList(written) ? written.asArray() : [written];

/**
 * The argument a term of `written` declares, if it declares one. A name in a
 * list was declared into the frame it names as its out frame, which is a
 * nested group when it was written as `(.a <s>)`.
 */
const declaredName = (
  term: Frame,
  written: Frame,
): SignatureName | undefined => {
  const binding = echoedBinding(term);
  if (binding) {
    return {
      key: binding.key,
      fallback: binding.value,
      holder: binding.target,
    };
  }
  if (!term.isSymbol()) return undefined;
  const out = term === written ? undefined : term.meta[Frame.kOUT];
  return { key: term.spelling(), holder: out && isList(out) ? out : written };
};

/**
 * The arguments a closure declares with `^`, and the one place that decides
 * how a call's argument supplies them (spec a21/08).
 *
 * A closure takes one argument. A signature with one name names that argument;
 * a signature with several names names its elements. Either way a name the
 * caller gave as a property wins, a name left open takes its default, and a
 * name with neither is reported missing. A name declared with a schema, as in
 * `(.n <0.<>>) ^ {…}`, admits only a value that matches it, however the value
 * arrived: by position, by name or as the default. Inside the call that
 * schema is the name's, so `n.<^>` reads it either way.
 */
export class ClosureSignature {
  private constructor(
    private readonly written: Frame,
    private readonly names: readonly SignatureName[],
  ) {}

  /**
   * The name `written` declares twice, if it does (spec a21/22). Two
   * arguments cannot share a name, so `^` refuses such a signature.
   */
  public static duplicateName(written: Frame): string | undefined {
    const signature = written.referent();
    const terms = termsOf(signature);
    const seen = new Set<string>();
    for (const term of terms) {
      const name = declaredName(term, signature);
      if (!name) continue;
      if (seen.has(name.key)) return name.key;
      seen.add(name.key);
    }
    return undefined;
  }

  /**
   * The signature `written` declares: a group or an array of names, or a
   * single name, as in `.n^{…}`, read through a handle. Anything that
   * declares no name is not a signature.
   */
  public static from(written: Frame): ClosureSignature | undefined {
    // A signature held under a name arrives as a handle, which is transparent:
    // the signature is the frame it refers to.
    const signature = written.referent();
    const names = new Map<string, SignatureName>();
    for (const term of termsOf(signature)) {
      const name = declaredName(term, signature);
      if (name) names.set(name.key, { ...names.get(name.key), ...name });
    }
    return names.size > 0
      ? new ClosureSignature(signature, [...names.values()])
      : undefined;
  }

  /**
   * `parent` as a signature is written: its names in written order, each with
   * the default or schema it holds now, so a closure signed with it prints as
   * `(P ^ {…})` and reads back with the same positions (spec a25/13, R1-5b).
   * A list prints its members before its elements, which would move a bare
   * name behind a name with a default. Undefined when `parent` holds anything
   * but names, which then prints as any frame does.
   */
  public static render(parent: Frame): string | undefined {
    const written = parent.referent();
    // A group of one declaration answers what the declaration answered: the
    // echo of `(.a 1)`, which names the group it wrote into, or the name of
    // `(.a <s>)`, which holds it as the frame it declared into.
    const echo = isList(written) ? undefined : echoedBinding(written)?.target ??
      (written.isSymbol() ? written.meta[Frame.kOUT] : undefined);
    const holder = echo ?? written;
    if (!isList(holder) || holder.hasDeclaredParent()) return undefined;
    const names = (echo ? [written] : holder.asArray()).map((term) =>
      declaredName(term, holder)
    );
    const keys = new Set(names.map((name) => name?.key));
    if (names.some((name) => !name) || keys.size !== names.length) {
      return undefined;
    }
    const memberOf = (key: string): string =>
      key.endsWith(".<>") ? key.slice(0, -3) : key;
    if (holder.meta_keys().some((key) => !keys.has(memberOf(key)))) {
      return undefined;
    }
    const terms = (names as SignatureName[]).map((name) => {
      const { key } = name;
      const value = name.holder.getOwn(key);
      const schema = name.holder.meta[`${key}.<>`];
      return [`.${key}`, schema, value.is.missing ? undefined : value]
        .filter((part) => part !== undefined).join(" ");
    });
    const [open, close] = holder instanceof FrameArray
      ? ["[", "]"]
      : ["(", ")"];
    return open + terms.join(", ") + close;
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
   *
   * @param lookup Finds an open name's default as the closure reads it: its
   *   own member first, then its parents. A name it misses is read from the
   *   frame that holds its default.
   */
  public supply(
    argument: Frame,
    lookup: (key: string) => Frame = () => Frame.missing,
  ): Frame {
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

    // A name left open with a default is bound in the call's own frame to
    // the value lookup finds now: the closure's member, then its signature
    // (spec a25/13, R4). The name is the call's, so `@name` reassigns it
    // there (a25/16). A name with no default is missing.
    const defaulted = open.slice(supplied.length);
    for (const name of defaulted.filter((name) => name.fallback)) {
      const found = lookup(name.key);
      const value = found.is.missing ? name.holder.getOwn(name.key) : found;
      if (!value.is.missing) local.set(name.key, value);
    }
    const missing = defaulted
      .filter((name) => !name.fallback)
      .map((name) => name.key);
    // A name's schema is the signature's contract, so it governs the call
    // frame however the value arrived, even past a schema the caller declared
    // for it.
    for (const { key, holder } of this.names) {
      const schema = holder.meta[`${key}.<>`];
      if (schema) local.set(`${key}.<>`, schema);
    }

    const unexpected = single ? [] : supplied.slice(open.length);
    const mismatched = this.mismatches(argument, local);
    if (
      missing.length === 0 && unexpected.length === 0 &&
      mismatched.length === 0
    ) return local;
    return ClosureSignature.refusal(
      argument.referent(),
      missing,
      unexpected,
      mismatched,
    );
  }

  /**
   * The names whose value does not match the schema the signature declares
   * for it, each as the `$!.type-error` a schema-declared binding refuses
   * with. A name given by property is read from the argument; any other from
   * the call's frame. A name with no value is missing, not mismatched.
   */
  private mismatches(argument: Frame, local: Frame): string[] {
    const errors: string[] = [];
    for (const { key, holder } of this.names) {
      const schema = holder.meta[`${key}.<>`];
      if (!schema || !isFrameMatcher(schema)) continue;
      const given = argument.getOwn(key);
      const value = given.is.missing ? local.get_here(key) : given;
      if (value.is.missing || schema.match(value).matched) continue;
      errors.push(`$!.type-error .${key} ${schema} ${value};`);
    }
    return errors;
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
    mismatched: readonly string[],
  ): Frame {
    const problems = [
      ...subject.meta_pairs().map(([key, value]) => `.${key} ${value}`),
      ...missing.map((key) => `$!missing-required-argument .${key};`),
      ...unexpected.map((value) => `$!unexpected-argument ${value};`),
      ...mismatched,
    ];
    return Frame.error(`$!invalid-argument-list (${problems.join(", ")})`);
  }
}
