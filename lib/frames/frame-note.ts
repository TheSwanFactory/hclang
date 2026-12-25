import { Frame } from "./frame.ts";
import { FrameArray } from "./frame-array.ts";
import { FrameAtom } from "./frame-atom.ts";
import { FrameString } from "./frame-string.ts";
import { FrameSymbol } from "./frame-symbol.ts";
import { NilContext, type StringMap } from "./context.ts";

export type LanguageBinding = { [key: string]: StringMap };

export class FrameNote extends FrameAtom {
  public static readonly NOTE_BEGIN = "$";
  public static readonly NOTE_END = ";";
  public static readonly NOTE_EXTRAS = "++";

  public static readonly LABELS: LanguageBinding = {
    en: {
      "!": "name-missing",
      "+": "test-pass",
      "-": "test-fail",
      "~": "test-unimplemented",
      "=": "test-summary",
      ">": "bounds-exceeded",
    },
  };

  /**
   * Note labels that render as a system error, `$!.<label name>` (spec a13/14
   * §3). Every failure the interpreter reports starts with `$!`; only the
   * testdoc report labels keep their own sigils.
   */
  private static readonly SYSTEM_ERROR_LABELS = new Set(["!", ">"]);

  public static test(data: string, source: string, sum: string): FrameNote {
    const note = new FrameNote(data, source);
    const result = new FrameString(sum);
    note.set("n", result);
    return note;
  }

  /**
   * The failure of a name that is not there. It prints as its reason and the
   * name as the name is written, `$!.name-missing .nosuch`, so one program
   * answers one text in every host (spec a32/01, 1.2).
   *
   * @param name The name as it is written, with its sigil: `.x`, `@x`, `^^`.
   * @param where The frame that was asked for it.
   */
  public static key(name: string, where: Frame): FrameNote {
    return new FrameNote("!", name, where);
  }

  public static index(source: string): FrameNote {
    return new FrameNote(">", source);
  }

  public static pass(source: string, sum: string): FrameNote {
    return FrameNote.test("+", source, sum);
  }

  public static fail(source: string, sum: string): FrameNote {
    return FrameNote.test("-", source, sum);
  }

  public static unimplemented(source: string, sum: string): FrameNote {
    return FrameNote.test("~", source, sum);
  }

  public static summary(source: string, sum: string): FrameNote {
    return FrameNote.test("=", source, sum);
  }

  constructor(
    protected data: string,
    private readonly source: string = "",
    public where: Frame = Frame.nil,
  ) {
    super(NilContext);
    this.up = where;
    this.is.note = true;
    this.is.error = this.isDiagnosticFailure();
    this.setLabel(data, source);
    this.id += this.data;
  }

  /** Diagnostic notes that represent failures, rather than test progress. */
  public isDiagnosticFailure(): boolean {
    return ["!", ">", "-"].includes(this.data);
  }

  public override in(_contexts = [Frame.nil]): Frame {
    return this;
  }

  public override call(argument: Frame, parameter = Frame.nil): Frame {
    if (argument !== FrameSymbol.end()) {
      const result = this.addExtra(argument, parameter);
      return result;
    }
    const output = this.get(Frame.kOUT);
    output.call(this);
    output.call(FrameSymbol.end());
    return this.up;
  }

  public override string_prefix(): string {
    return FrameNote.NOTE_BEGIN;
  }

  public override string_suffix(): string {
    return FrameNote.NOTE_END;
  }

  /**
   * The name that was missing when `asked` was asked for it, as it is
   * written, or undefined for any other note and any other frame.
   */
  public missingNameIn(asked: Frame): string | undefined {
    return this.data === "!" && this.where === asked ? this.source : undefined;
  }

  public override toString(): string {
    // A missing name carries the name alone: the key of the host that was
    // asked changed from run to run (spec a32/01, 1.2).
    if (this.data === "!") {
      return ["$!.name-missing", this.source].filter(Boolean).join(" ");
    }
    const label = FrameNote.SYSTEM_ERROR_LABELS.has(this.data)
      ? "!"
      : this.data;
    return this.string_prefix() + label + this.meta_string();
  }

  protected setLabel(data: string, source: string): void {
    const label = FrameNote.LABELS.en[data];
    let value = new FrameString(data);
    let key = "!";
    if (label) {
      key = label;
      value = new FrameString(source);
    }
    if (key === "!") {
      this.is.missing = true;
    }
    this.set(key, value);
  }

  protected addExtra(argument: Frame, parameter: Frame): FrameNote {
    let extras = this.get(FrameNote.NOTE_EXTRAS);
    if (extras.is.missing) {
      extras = new FrameArray([]);
      this.set(FrameNote.NOTE_EXTRAS, extras);
    }
    extras.apply(argument, parameter);
    return this;
  }
}
