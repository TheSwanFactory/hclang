import { Frame } from "./frame.ts";
import { FrameArray } from "./frame-array.ts";
import { FrameGroup } from "./frame-group.ts";
import { isFrameMatcher } from "./frame-match.ts";
import type { FrameList } from "./frame-list.ts";
import { renderNested } from "./stringify.ts";
import { subjectOf } from "./error-subject.ts";

/**
 * One declared argument: its key, whether it is a position, its default when
 * a member gives it one, and the frame that holds its default and schema. That
 * is the signature itself, or a group nested in it, as in `[(.a 1), .b]`.
 */
type SignatureName = {
  readonly key: string;
  readonly position: boolean;
  readonly fallback?: Frame;
  readonly holder: Frame;
};

/** Whether a value is a group or an array. */
const isList = (value: Frame): value is FrameList =>
  value instanceof FrameArray || value instanceof FrameGroup;

/**
 * A group in a signature that holds properties, `(.a 1)`: what it holds are
 * names of the list it is written in (spec a27/03).
 */
const holdsNames = (term: Frame): term is FrameGroup =>
  term instanceof FrameGroup && term.meta_length() > 0;

/**
 * The names a signature declares (spec a25/27e T2). A bare name among its
 * elements is a position, in written order; a member gives a default, and a
 * name with a default is given by name. `(.b, .c 0)` has one position, `b`,
 * and `(.c 0; .b, .c)` gives `c` both. Any other element declares nothing.
 */
const signatureNames = (written: Frame): SignatureName[] => {
  if (!isList(written)) {
    return written.isSymbol()
      ? [{ key: written.spelling(), position: true, holder: written }]
      : [];
  }
  const holders = [written, ...written.asArray().filter(holdsNames)];
  const positions = written.asArray().flatMap((term) =>
    holdsNames(term)
      ? term.asArray().map((inner) => ({ term: inner, holder: term as Frame }))
      : [{ term, holder: written as Frame }]
  ).flatMap(({ term, holder }) =>
    term.isSymbol() ? [{ key: term.spelling(), position: true, holder }] : []
  );
  const defaults = holders.flatMap((holder) =>
    holder.meta_keys().filter((key) => !key.endsWith(".<>")).map((key) => ({
      key,
      position: false,
      fallback: holder.getOwn(key),
      holder: holder as Frame,
    }))
  );
  return [...positions, ...defaults];
};

/**
 * The elements of `value` beyond what its declarations can have answered, one
 * for each member, when it is read by name (spec a25/27e T2): none for
 * `(.b 1, .c 7)`, and `7` for `(.a 1, .b 2, 7)`. A record read by name, as a
 * REST request is, holds nothing more.
 */
export const answeredBeyond = (value: Frame): Frame[] =>
  isList(value) ? value.elements().slice(value.meta_length()) : [];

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
    const seen = new Set<string>();
    for (const name of signatureNames(written.referent())) {
      const slot = `${name.position}.${name.key}`;
      if (seen.has(slot)) return name.key;
      seen.add(slot);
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
    for (const name of signatureNames(signature)) {
      const known = names.get(name.key);
      names.set(
        name.key,
        known
          ? { ...known, ...name, position: known.position || name.position }
          : name,
      );
    }
    return names.size > 0
      ? new ClosureSignature(signature, [...names.values()])
      : undefined;
  }

  /**
   * `parent` as a signature is written, so a closure signed with it prints as
   * `(P ^ {…})` and reads back with the same names (spec a25/13, R1-5b). The
   * ordinary printer gives a schema its own member, `.n.<> <s>`, which reads
   * back as no schema. Here each member prints with its schema, `.c <s> 0;`,
   * and then every element in written order, a position that has only a
   * schema printing as `.n <s>`, which is how it was declared: under spec
   * a25/27e T2 members never were positions, so printing them first moves
   * none. Undefined when `parent` is no list or has a parent of its own, and
   * then it prints as any frame does.
   */
  public static render(parent: Frame): string | undefined {
    const holder = parent.referent();
    if (!isList(holder) || holder.hasDeclaredParent()) return undefined;
    const keys = holder.meta_keys();
    const schemaOf = (key: string): Frame | undefined =>
      holder.meta[`${key}.<>`];
    const shown = (value: Frame): string =>
      ClosureSignature.render(value) ??
        renderNested(value, () => value.toString());
    const members = keys.filter((key) => !key.endsWith(".<>")).map((key) =>
      [`.${key}`, schemaOf(key), holder.getOwn(key)]
        .flatMap((part) =>
          part === undefined
            ? []
            : [typeof part === "string" ? part : shown(part)]
        ).join(" ") + ";"
    );
    const schemaOnly = new Set(
      keys.filter((key) => key.endsWith(".<>")).map((key) => key.slice(0, -3))
        .filter((key) => !keys.includes(key)),
    );
    const elements = holder.asArray().map((term) => {
      const key = term.isSymbol() ? term.spelling() : undefined;
      if (key === undefined || !schemaOnly.has(key)) return shown(term);
      schemaOnly.delete(key);
      return `.${key} ${shown(schemaOf(key)!)}`;
    });
    if (schemaOnly.size > 0) return undefined;
    const [open, close] = holder instanceof FrameArray
      ? ["[", "]"]
      : ["(", ")"];
    const parts = [...members, elements.join(", ")].filter((part) => part);
    return open + parts.join(" ") + close;
  }

  /**
   * The names a call must give a value, in written order, each with the type
   * it is declared with. A name with a default needs none.
   */
  public open(): { readonly key: string; readonly schema?: Frame }[] {
    return this.names.filter((name) => name.position && !name.fallback)
      .map(({ key, holder }) => ({ key, schema: holder.meta[`${key}.<>`] }));
  }

  /** Whether any name has a default, so that a call may leave it out. */
  public hasDefaults(): boolean {
    return this.names.some((name) => name.fallback !== undefined);
  }

  /**
   * The names this signature gives a value, in a frame of their own, or
   * nothing when it gives none (spec a36/09). They are what a call would bind
   * for a name the caller left open: the closure's member, then the
   * signature's own. A closure is walked under them.
   */
  public given(
    lookup: (key: string) => Frame = () => Frame.missing,
  ): Frame | undefined {
    const local = new Frame();
    let any = false;
    for (const name of this.names.filter((name) => name.fallback)) {
      const found = lookup(name.key);
      const value = found.is.missing ? name.holder.getOwn(name.key) : found;
      if (value.is.missing) continue;
      local.set(name.key, value);
      any = true;
    }
    return any ? local : undefined;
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
    const given = (name: SignatureName): boolean =>
      !argument.getOwn(name.key).is.missing;
    const open = this.names.filter((name) => name.position && !given(name));
    const supplied = this.suppliedPositions(argument, open.length);
    const filled = open.slice(0, supplied.length);
    filled.forEach((name, index) => local.set(name.key, supplied[index]));

    // A name left open with a default is bound in the call's own frame to
    // the value lookup finds now: the closure's member, then its signature
    // (spec a25/13, R4). The name is the call's, so `@name` reassigns it
    // there (a25/16). A position with no default is missing.
    const unfilled = this.names.filter((name) =>
      !given(name) && !filled.includes(name)
    );
    for (const name of unfilled.filter((name) => name.fallback)) {
      const found = lookup(name.key);
      const value = found.is.missing ? name.holder.getOwn(name.key) : found;
      if (!value.is.missing) local.set(name.key, value);
    }
    const missing = unfilled
      .filter((name) => !name.fallback)
      .map((name) => name.key);
    // A name's schema is the signature's contract, so it governs the call
    // frame however the value arrived, even past a schema the caller declared
    // for it.
    for (const { key, holder } of this.names) {
      const schema = holder.meta[`${key}.<>`];
      if (schema) local.set(`${key}.<>`, schema);
    }

    const unexpected = supplied.slice(open.length);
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
   * What a call's argument gives the signature's open positions, in order
   * (spec a25/27e T2). A signature with one name, a position, takes the whole
   * argument as it was passed, so an object or a mutable handle reaches the
   * body under that name; nil is no argument. Otherwise a list's elements
   * fill the open positions, and one left over is unexpected.
   *
   * With no position left open, an argument that gives names as members is
   * read by name: its elements are what its declarations answered, at most
   * one for each member, so `f (.b 1, .c 7)` gives both, and an element
   * beyond those is unexpected, `f (.a 1, .b 2, 7)` (`answeredBeyond`).
   */
  private suppliedPositions(argument: Frame, open: number): Frame[] {
    if (argument === Frame.nil) return [];
    const value = argument.referent();
    const named = value.meta_length() > 0;
    if (open === 0 && named) return answeredBeyond(value);
    if (this.names.length === 1 && open === 1) {
      return named && value.elements().length === 0 ? [] : [argument];
    }
    if (isList(value)) return value.elements();
    // A lone value fills no position of several, which are then missing; with
    // none open, it is unexpected.
    return open === 0 ? [argument] : [];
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
      errors.push(
        `$!.type-error .${key} ${subjectOf(schema)} ${subjectOf(value)};`,
      );
    }
    return errors;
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
