import {
  EvaluationScope,
  Frame,
  FrameExpr,
  FrameGroup,
  FrameLazy,
  FrameResource,
  FrameString,
  FrameSymbol,
  hasCharacterContent,
} from "../frames.ts";
import { EvalPipe, makeSourcePipe } from "./eval-pipe.ts";
import { LexPipe } from "./lex-pipe.ts";
import { ParsePipe } from "./parse-pipe.ts";
import { sigilizer } from "../sigilizer.ts";
import { SOURCE_PREFIX } from "./testdoc-markers.ts";
import { subjectOf } from "../frames/error-subject.ts";

/** Private output state for one imported source evaluation. */
class ImportProgress extends Frame {
  public lastResult: Frame = Frame.nil;
  public firstFailure?: Frame;

  public override collect(value: Frame): Frame {
    // A statement that succeeded answered nothing, so it is no result.
    if (FrameExpr.answersNothing(value)) return value;
    const answer = FrameExpr.answeredValue(value);
    if (this.firstFailure === undefined) {
      if (answer.isFailedResult()) {
        this.firstFailure = answer;
      } else {
        this.lastResult = answer;
      }
    }
    return value;
  }
}

/**
 * Reads one testdoc example and evaluates nothing, to find the line it ends
 * on: the first that leaves no structure or text open, as when the file runs
 * as a testdoc.
 */
class ExampleReader {
  private readonly lexer = new LexPipe(
    new ParsePipe(new Frame(), FrameGroup, { strictStructure: true }),
  );
  private receiver: Frame = this.lexer;
  private failed = false;

  /** Scans one character of a line. A line that fails to scan ends there. */
  public scan(character: string): void {
    if (this.failed) return;
    this.settle(sigilizer.scan(this.receiver, FrameSymbol.for(character)));
  }

  /** Ends a line, answering whether the example ends with it. */
  public endLine(): boolean {
    if (this.failed) return true;
    this.settle(this.lexer.endLine(this.receiver));
    if (this.receiver.is.lexical !== true) this.receiver = this.lexer;
    return this.failed ||
      (this.receiver === this.lexer && this.lexer.level === 0);
  }

  private settle(result: Frame): void {
    this.receiver = result;
    this.failed = result.isFailedResult();
  }
}

/**
 * Drops a testdoc's examples from imported source, so importing a file runs
 * its code and not its examples.
 *
 * A line starts an example when it begins with `; ` outside prose, the same
 * test `HCEval.checkInput` applies when the file runs as a testdoc. The example
 * goes on until its structure closes, and its expectation line (`# …`) is
 * already a comment, so dropping its lines leaves the rest of the source as
 * written.
 */
class ExampleFilter {
  private head = "";
  private atLineStart = true;
  private example?: ExampleReader;

  /**
   * Answers the characters to scan for one character of source.
   *
   * @param character The next character of the source.
   * @param prose Whether the lexer is inside a document, where `; ` is text.
   * @returns The characters to scan now, possibly none.
   */
  public filter(character: string, prose: boolean): string[] {
    if (this.example) {
      if (character !== "\n") {
        this.example.scan(character);
        return [];
      }
      if (this.example.endLine()) this.example = undefined;
      this.atLineStart = true;
      return [character];
    }
    if (!this.atLineStart || prose) {
      this.atLineStart = character === "\n";
      return [character];
    }
    this.head += character;
    if (this.head === SOURCE_PREFIX) {
      this.head = "";
      this.atLineStart = false;
      this.example = new ExampleReader();
      return [];
    }
    if (SOURCE_PREFIX.startsWith(this.head)) return [];
    const kept = this.head.split("");
    this.head = "";
    this.atLineStart = character === "\n";
    return kept;
  }

  /** Answers any characters still held when the source ends. */
  public flush(): string[] {
    const kept = this.head.split("");
    this.head = "";
    return kept;
  }
}

type ActiveImport = {
  readonly hostNamespace: Frame;
  readonly resource: string;
};

const sourceTypeFailure = (value: Frame): Frame =>
  Frame.error(`$!.resource-import-source-type ${subjectOf(value)}`);

/**
 * Scans a source's character elements, example lines dropped, stopping at the
 * first failure. The loop an import and a quoted read share: each element must
 * be a non-failed Frame with character content, and each character passes
 * through the example filter, which is told whether the lexer is in prose,
 * before the kept characters reach `scan`. The caller flushes the filter and
 * finishes the lexer.
 *
 * @param elements The source's elements, in order.
 * @param examples The filter that drops example lines.
 * @param prose Whether the lexer is inside a document, asked once per
 *   character.
 * @param scan Scans one kept character, answering a failure or undefined.
 * @returns The first failure, or undefined when every character scanned.
 */
function scanSource(
  elements: Iterable<Frame>,
  examples: ExampleFilter,
  prose: () => boolean,
  scan: (character: string) => Frame | undefined,
): Frame | undefined {
  for (const element of elements) {
    if (element.isFailedResult()) return element;
    if (!hasCharacterContent(element)) return sourceTypeFailure(element);
    for (const character of element.characterContent().split("")) {
      for (const kept of examples.filter(character, prose())) {
        const failure = scan(kept);
        if (failure) return failure;
      }
    }
  }
  return undefined;
}

/** Evaluate a resource's character elements through the existing HC pipeline. */
export function evaluateResourceSource(
  resource: FrameResource,
  scope: EvaluationScope,
): Frame {
  return evaluateResourceSourceWithChain(resource, scope, []);
}

function evaluateResourceSourceWithChain(
  resource: FrameResource,
  scope: EvaluationScope,
  activeImports: readonly ActiveImport[],
): Frame {
  const spelling = resource.toString();
  if (
    activeImports.some((active) =>
      active.hostNamespace === scope.hostNamespace &&
      active.resource === spelling
    )
  ) {
    return Frame.error(`$!.resource-import-cycle ${spelling}`);
  }

  const nextActiveImports = [
    ...activeImports,
    { hostNamespace: scope.hostNamespace, resource: spelling },
  ];
  return evaluateElements(resource.elements(), scope, nextActiveImports);
}

/**
 * Evaluates HC source text as an import would: example lines dropped, the first
 * failed form failing the whole, and the last answer returned. Declarations
 * land in the scope's write target. Used for source the program carries rather
 * than reads, such as the Denum class (`denum-prologue.ts`).
 *
 * @param source The source text.
 * @param scope The scope it evaluates in.
 * @returns The last answer, or the first failure.
 */
export function evaluateSourceText(
  source: string,
  scope: EvaluationScope,
): Frame {
  return evaluateElements([new FrameString(source)], scope, []);
}

function evaluateElements(
  elements: Iterable<Frame>,
  scope: EvaluationScope,
  nextActiveImports: readonly ActiveImport[],
): Frame {
  const progress = new ImportProgress();
  const lexer = makeSourcePipe(EvalPipe.scoped(progress, scope), {
    importSource: (nestedResource, nestedScope) =>
      evaluateResourceSourceWithChain(
        nestedResource,
        nestedScope,
        nextActiveImports,
      ),
    emitCompletedForms: true,
    strictStructure: true,
  });
  let receiver: Frame = lexer;
  const scan = (character: string): Frame | undefined => {
    receiver = sigilizer.scan(receiver, FrameSymbol.for(character));
    if (receiver.isFailedResult()) return receiver;
    return progress.firstFailure;
  };
  const examples = new ExampleFilter();
  const scanned = scanSource(
    elements,
    examples,
    () => receiver.is.document === true,
    scan,
  );
  if (scanned) return scanned;
  for (const kept of examples.flush()) {
    const failure = scan(kept);
    if (failure) return failure;
  }

  if (receiver !== lexer) {
    receiver = sigilizer.finish(receiver, FrameSymbol.end());
    if (receiver.isFailedResult()) return receiver;
    if (progress.firstFailure) return progress.firstFailure;
  }

  const finished = lexer.finish(Frame.nil);
  if (finished.isFailedResult()) return finished;
  return progress.firstFailure ?? progress.lastResult;
}

/** Holds what the parser emits for a quoted source, evaluating nothing. */
class QuoteSink extends Frame {
  public parsed: Frame[] = [];

  public override call(value: Frame): Frame {
    // The root pipe passes its terminal, nil, after the parsed form.
    if (!value.is.immediate && value !== Frame.nil) this.parsed.push(value);
    return this;
  }
}

/**
 * A resource read as an unevaluated closure (#443): the import, stopped
 * before evaluation.
 *
 * The characters pass through the import's own front end, so a testdoc's
 * example lines are dropped and `<-` becomes an inert import, between `{` and
 * `}`. A file's lines are therefore the comma terms of one body, as its lines
 * are one comma expression at top level, and calling the closure answers what
 * running the file answers. Nothing in the file runs until it is called. The
 * closure is bound at `site`, where the read was written, as any closure
 * written there would be.
 */
function quoteResourceSource(
  resource: Frame,
  site?: EvaluationScope,
): Frame {
  if (!(resource instanceof FrameResource)) return sourceTypeFailure(resource);
  const sink = new QuoteSink();
  const lexer = new LexPipe(
    new ParsePipe(sink, FrameGroup, {
      importSource: evaluateResourceSource,
      strictStructure: true,
    }),
  );
  let receiver: Frame = lexer;
  const scan = (character: string): Frame | undefined => {
    receiver = sigilizer.scan(receiver, FrameSymbol.for(character));
    return receiver.isFailedResult() ? receiver : undefined;
  };
  const examples = new ExampleFilter();
  const opened = scan("{");
  if (opened) return opened;
  const scanned = scanSource(
    resource.elements(),
    examples,
    () => receiver.is.document === true,
    scan,
  );
  if (scanned) return scanned;
  for (const kept of [...examples.flush(), "\n", "}"]) {
    const failure = scan(kept);
    if (failure) return failure;
  }
  receiver = sigilizer.finish(receiver, FrameSymbol.end());
  if (receiver.isFailedResult()) return receiver;
  const finished = lexer.finish(Frame.nil);
  if (finished.isFailedResult()) return finished;

  const closure = quotedClosure(sink.parsed);
  if (!closure) {
    return Frame.error(`$!.resource-quote-syntax ${resource.toString()}`);
  }
  return site ? closure.bind(site) : closure;
}

/** The one closure a quoted source parses to, through its wrappers. */
function quotedClosure(parsed: readonly Frame[]): FrameLazy | undefined {
  let found: Frame | undefined = parsed.length === 1 ? parsed[0] : undefined;
  while (
    found && !(found instanceof FrameLazy) && found.asArray().length === 1
  ) {
    found = found.asArray()[0];
  }
  return found instanceof FrameLazy ? found : undefined;
}

FrameLazy.quote = quoteResourceSource;
