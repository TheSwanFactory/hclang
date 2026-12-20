import { Frame } from "./frame.ts";
import { FrameArray } from "./frame-array.ts";
import { FrameGroup } from "./frame-group.ts";
import { isFrameMatcher } from "./frame-match.ts";
import type { FrameList } from "./frame-list.ts";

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

/** Whether a value is a group or an array. */
const isList = (value: Frame): value is FrameList =>
  value instanceof FrameArray || value instanceof FrameGroup;

/**
 * A term of a signature, the frame that holds what it declares, and the name
 * it declared as the signature was evaluated, if it declared one.
 */
type SignatureTerm = {
  readonly term: Frame;
  readonly holder: Frame;
  readonly declared?: string;
};

/** The terms of a list, each with the name it declared there. */
const listTerms = (list: FrameList): SignatureTerm[] =>
  list.asArray().map((term, index) => ({
    term,
    holder: list,
    declared: list.declaredNameAt(index),
  }));

/**
 * A group that only declares, `(.a 1)` or `(.a <s>)`: it holds properties, and
 * each of its terms declares a name, so they are names of the list it is
 * written in.
 */
const declaresOnly = (term: Frame): term is FrameGroup =>
  term instanceof FrameGroup && term.meta_length() > 0 &&
  term.size() > 0 &&
  listTerms(term).every((inner) =>
    inner.declared !== undefined || inner.term.isSymbol()
  );

/**
 * The terms of a signature: a list's elements, or the one name it is. A group
 * in a list that only declares contributes its own terms, which it holds
 * (spec a27/03): `[(.a 1), .b]` declares `a` and `b`.
 */
const termsOf = (written: Frame): SignatureTerm[] => {
  if (!isList(written)) return [{ term: written, holder: written }];
  return listTerms(written).flatMap((entry) =>
    declaresOnly(entry.term) ? listTerms(entry.term) : [entry]
  );
};

/**
 * The argument a term declares, if it declares one, and where it is held. A
 * term that declared a name with a value, as `.b 2` does, gives it that
 * default; one that declared only a schema, as `.n <s>` does, gives none.
 */
const declaredName = (
  { term, holder, declared }: SignatureTerm,
): SignatureName | undefined => {
  if (declared !== undefined) {
    const value = holder.getOwn(declared);
    return value.is.missing
      ? { key: declared, holder }
      : { key: declared, fallback: value, holder };
  }
  return term.isSymbol() ? { key: term.spelling(), holder } : undefined;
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
      const name = declaredName(term);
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
      const name = declaredName(term);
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
    const holder = parent.referent();
    if (!isList(holder) || holder.hasDeclaredParent()) return undefined;
    const names = termsOf(holder).map(declaredName);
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
   * argument, and a group with properties and no element, such as `(.m 5)`,
   * gives its names only by name (spec a27/04, a25/25c §3), so neither supplies anything
   * and the name falls to its default or is missing. An array is a value, so
   * an object such as `[.name “x”]` is bound whole.
   */
  private static wholeArgument(argument: Frame): Frame[] {
    if (argument === Frame.nil) return [];
    const list = argument.referent();
    const byNameOnly = list instanceof FrameGroup && list.meta_length() > 0 &&
      list.positionalElements().length === 0;
    return byNameOnly ? [] : [argument];
  }

  /**
   * What a several-name signature fills its open names from, in order: the
   * elements of a group or an array. A value that is not a list has none.
   */
  private static positions(argument: Frame): Frame[] {
    const list = argument.referent();
    return isList(list) ? list.positionalElements() : [];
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
