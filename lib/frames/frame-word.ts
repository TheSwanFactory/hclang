import { type AtomFold, Frame } from "./frame.ts";
import { FrameAtom } from "./frame-atom.ts";
import { NilContext } from "./context.ts";
import { touchesIdentity } from "./effect-marker.ts";
import type { EvaluationScope } from "./evaluation-scope.ts";

/**
 * A word: an atom of source held as data, which never resolves (#429).
 *
 * Walking a closure with `&` yields its body as syntax. A symbol in that body
 * cannot be yielded as the symbol itself, because a symbol in value position
 * is a pending lookup: the moment it is indexed, compared, or collected into
 * an aggregate it is looked up again, in whatever scope it happens to be in.
 * A word is the name instead. It prints as it was written, `a` for a lookup
 * and `.a` for a declaration, so the walk's text re-reads as the same source.
 *
 * A word is a name, so `=` compares the name: a lookup `x`, a declaration
 * `.x` and the written name `.x` are all equal. `===` also compares which
 * declaration the name resolves to, so in `{.a 1; {.a 2; a}}` the inner `a`
 * is identical to the inner `.a` and not to the outer one. A free name, one
 * declared nowhere its body can see, resolves per call, so two free words are
 * identical when they are spelled alike.
 *
 * A word answers nothing about the value its spelling would name, and it is
 * not an operator, so a walked `+` is an element like any other. A walk is
 * evaluation stopped before each term's last step, so a word also carries the
 * scope its closure was bound in. The one place words turn back into code is
 * a fold, which resumes them: `|` over a stream that holds a word calls the
 * body it spells with the receiver, and each word resolves after the receiver
 * where its closure would have, so `{x + 1} | (.x 5)` is `6` (spec a17).
 */
export class FrameWord extends FrameAtom {
  /**
   * The four kinds of word (spec a36/09): a name, `.a`; a word that is looked
   * up, `a`; an operator, `+`; and an end, `;` or `,`. The source fixes the
   * kind, and the walk records it, so a word's type, `.<>`, says it.
   */
  private static readonly KINDS = {
    name: { kind: "name" },
    lookup: { kind: "lookup" },
    operator: { kind: "operator" },
    end: { kind: "end" },
  } as const;

  constructor(
    protected data: string,
    private readonly dotted: boolean,
    private readonly site?: Frame,
    /** The scope the word's closure was bound in, where it resumes (a17). */
    public readonly scope?: EvaluationScope,
    meta = NilContext,
    private readonly operator = false,
  ) {
    super(meta);
  }

  /** The word for a lookup, `a`, or, when `operator` is set, `+`. */
  public static word(
    spelling: string,
    site?: Frame,
    scope?: EvaluationScope,
    operator = false,
  ): FrameWord {
    return new FrameWord(spelling, false, site, scope, NilContext, operator);
  }

  /** The word for a declaration or address, `.a`. */
  public static address(spelling: string, site?: Frame): FrameWord {
    return new FrameWord(spelling, true, site);
  }

  /**
   * How a word resumes in a fold, as the atom it spells: installed by
   * `reread.ts`, which can import the symbol classes this module cannot.
   */
  public static resume?: (word: FrameWord, site?: EvaluationScope) => Frame;

  /**
   * A `;` word ends a statement and a `,` word a term; any other word
   * resumes as the atom it spells (spec a25/27e F3).
   */
  public override foldInto(fold: AtomFold): void {
    if (this.data === ";") return fold.endStatement();
    if (this.data === ",") return fold.endElement();
    fold.push(FrameWord.resume?.(this, fold.site) ?? this);
  }

  /** A word is walked code. */
  public override resumes(): boolean {
    return true;
  }

  /** The spelling without its dot. */
  public spelling(): string {
    return this.data;
  }

  /** Whether this word was written with a dot, as a declaration or address. */
  public isAddress(): boolean {
    return this.dotted;
  }

  /** Whether this word was an operator where it was written. */
  public isOperator(): boolean {
    return this.operator;
  }

  /**
   * A word compares as its kind, so `.<>` of one tells a name, a lookup, an
   * operator and an end apart, and `==` holds only within a kind.
   */
  public override valueType(): unknown {
    if (this.dotted) return FrameWord.KINDS.name;
    if (this.operator) return FrameWord.KINDS.operator;
    return this.endsStatement() ? FrameWord.KINDS.end : FrameWord.KINDS.lookup;
  }

  public override string_prefix(): string {
    return this.dotted ? "." : "";
  }

  /**
   * A dotted word that begins its statement declares its name. One later in
   * the statement selects a member, and a marked member given a value writes
   * the path's receiver, unless the statement begins with a declared name:
   * `x_.set_ 5` writes `x_` (spec a25/25b §7).
   */
  public override writesIn(
    statement: readonly Frame[],
    at: number,
    declared: Set<string>,
  ): boolean {
    if (!this.dotted) return false;
    if (at === 0) {
      declared.add(this.data);
      return false;
    }
    return touchesIdentity(this.data) && at + 1 < statement.length &&
      !statement[0].declaredIn(declared);
  }

  /** The words `;` and `,` separate a collected body's statements. */
  public override endsStatement(): boolean {
    return !this.dotted && (this.data === ";" || this.data === ",");
  }

  /** A word reads the binding its spelling names. */
  public override declaredIn(declared: ReadonlySet<string>): boolean {
    return !this.dotted && declared.has(this.data);
  }

  protected override toData(): string {
    return this.data;
  }

  /** A word equals any name with its spelling: a word, or an address `.x`. */
  public override equals(other: Frame): Frame {
    return nameOf(other.referent()) === this.data ? Frame.all : Frame.nil;
  }

  /** Two words are one name when they resolve to one declaration. */
  public override identical(other: Frame): Frame {
    const right = other.referent();
    return right instanceof FrameWord && right.data === this.data &&
        right.site === this.site
      ? Frame.all
      : Frame.nil;
  }
}

/**
 * The name a frame is, if it is one: a word, or an address symbol, which
 * prints with its dot. Structural, because the symbol module cannot be
 * imported here without closing a cycle through its own base classes.
 */
const nameOf = (frame: Frame): string | undefined => {
  if (frame instanceof FrameWord) return frame.spelling();
  const named = frame as Frame & { spelling?: () => string };
  return frame.is.address === true && typeof named.spelling === "function"
    ? named.spelling()
    : undefined;
};
