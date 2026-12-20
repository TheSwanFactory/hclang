/**
 * Pure lexical boundary for the native HC MAML module.
 *
 * Metadata names are addresses, not character data. This bridge projects
 * validated element names, attribute pairs and scalar text. Escaping,
 * serialization, tree traversal and document assembly live in hc/maml.hc.
 * Nothing here performs I/O or grants resource authority.
 * This is a serializer for trusted markup structure, not an HTML sanitizer.
 * @module
 */
import {
  Frame,
  FrameArray,
  FrameInt,
  FrameString,
  hasCharacterContent,
} from "../frames.ts";

const VOID = new Set([
  "area",
  "base",
  "br",
  "col",
  "embed",
  "hr",
  "img",
  "input",
  "link",
  "meta",
  "param",
  "source",
  "track",
  "wbr",
]);

// Text escaping is not sufficient in these HTML parsing contexts.
const RAW = new Set([
  "script",
  "style",
  "xmp",
  "iframe",
  "noembed",
  "noframes",
  "noscript",
  "plaintext",
]);

const TAG_NAME = /^[A-Za-z][A-Za-z0-9-]*$/;
const ATTRIBUTE_NAME = /^[A-Za-z][A-Za-z0-9_.:-]*$/;

function scalarText(argument: Frame): string | undefined {
  const value = argument.referent();
  if (hasCharacterContent(value)) return value.characterContent();
  if (value instanceof FrameInt) return value.data.toString();
  return undefined;
}

/** Project scalar text and refuse characters HTML cannot preserve. */
function textValue(argument: Frame): Frame {
  const text = scalarText(argument);
  if (text === undefined) return Frame.error("$!.maml-text");
  // Refuse forbidden controls; CR is preserved by the HC escape mapping.
  // deno-lint-ignore no-control-regex
  if (/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(text)) {
    return Frame.error("$!.maml-control-character");
  }
  return new FrameString(text);
}

/** Validated name, closing name (empty for void), and raw attribute pairs. */
function parts(argument: Frame): Frame {
  const node = argument.referent();
  if (!(node instanceof FrameArray)) return Frame.error("$!.maml-element");
  const tag = node.get_here("tag").referent();
  if (!(tag instanceof FrameString)) return Frame.error("$!.maml-tag-name");
  const name = tag.characterContent();
  if (!TAG_NAME.test(name)) return Frame.error("$!.maml-tag-name");
  const lower = name.toLowerCase();
  if (RAW.has(lower)) return Frame.error("$!.maml-raw-text");
  if (VOID.has(lower) && node.elements().length !== 0) {
    return Frame.error("$!.maml-void-children");
  }

  const attributes: Frame[] = [];
  for (const key of node.visibleKeys()) {
    if (key === "tag") continue;
    if (!ATTRIBUTE_NAME.test(key)) {
      return Frame.error("$!.maml-attribute-name");
    }
    const value = textValue(node.get_here(key));
    if (!(value instanceof FrameString)) return value;
    attributes.push(new FrameArray([new FrameString(key), value]));
  }
  return new FrameArray([
    new FrameString(name),
    new FrameString(VOID.has(lower) ? "" : name),
    new FrameArray(attributes),
  ]);
}

/** Callable host value; its invocation is a pure text projection. */
class Boundary extends Frame {
  constructor(
    private readonly name: string,
    private readonly project: (argument: Frame) => Frame,
  ) {
    super();
  }

  public override toString(): string {
    return `$$.maml.${this.name}`;
  }

  public override in(): Frame {
    return this;
  }

  public override call(argument: Frame): Frame {
    return this.project(argument);
  }
}

/** The standard hosts expose these two pure callables to the HC module. */
export function mamlNamespace(): Frame {
  return new Frame({
    text: new Boundary("text", textValue),
    parts: new Boundary("parts", parts),
    cr: new FrameString("\r"),
  });
}
