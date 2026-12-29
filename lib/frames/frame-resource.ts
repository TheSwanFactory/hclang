/**
 * A resource identifier that has found its authority.
 *
 * `'…'` is the resource. There is no resolver protocol beside a resource
 * protocol: the reference a program wrote is the thing it acts on, once a root
 * binding is reachable in the invocation context. Both verbs reuse dispatch the
 * evaluator already has — application appends, and `|` and `&` read through the
 * enumerable protocol — so there is no I/O primitive to name and no separate
 * resolver Frame to construct.
 *
 * This extends `FrameURI` rather than replacing it because everything a03
 * promises about a resource identifier still has to hold. A resource prints as
 * the reference it was written as, compares by that reference, and publishes the
 * same RFC 3986 components. What it adds is the authority, and the authority is
 * private: the store and the handler table are TypeScript fields, never
 * metadata, so neither is reachable by property enumeration.
 *
 * Two planes, selected by whether the reference publishes a scheme. The path
 * plane extends the root binding and is bounded by normalization. The scheme
 * plane dispatches to a handler table entry, where an empty slot is the refusal.
 *
 * @module
 */
import { Frame } from "./frame.ts";
import { guardResource } from "./inquiry.ts";
import { FrameBits } from "./frame-bits.ts";
import { FrameCount } from "./frame-count.ts";
import { FrameList } from "./frame-list.ts";
import { FrameURI } from "./frame-uri.ts";
import { hasCharacterContent } from "./frame-text.ts";
import type { MetaFrame } from "./meta-frame.ts";
import { FrameCurry } from "../ops/frame-curry.ts";
import type { ResourceBinding } from "./resource-binding.ts";
import {
  contentElements,
  type FoldBody,
  ResourceHandlers,
  type SchemeHandler,
} from "./resource-handlers.ts";
import type { ResourceStore, StoreContent } from "./resource-store.ts";
import {
  decomposeReference,
  joinNormalized,
  normalizeReference,
  type ReferenceParts,
} from "./resource-reference.ts";

/** The reference a root binding prints and normalizes as itself. */
const ROOT_REFERENCE = ".";
/** The method that replaces content, written `.<`. */
const REPLACE = "<";
const encoder = new TextEncoder();
/** A `|` fold whose source held something that is not body content. */
const textRefusal: FoldBody = { ok: false, reason: "resource-request-shape" };
/** A `||` fold whose source held something that is not a form field. */
const formRefusal: FoldBody = { ok: false, reason: "resource-request-shape" };
/** A fold whose body would pass the grant's byte budget. */
const budgetRefusal: FoldBody = {
  ok: false,
  reason: "resource-budget request-size",
};

/**
 * Where a reference landed, decided before any access could happen.
 *
 * A refusal is a placement like the others, because evaluating a resource has to
 * stay inert: the refusal travels with the value and is spelled only when a verb
 * is applied to it.
 */
type Placement =
  | { readonly kind: "path"; readonly path: string }
  | {
    readonly kind: "scheme";
    readonly handler: SchemeHandler;
    readonly parts: ReferenceParts;
  }
  | { readonly kind: "refused"; readonly reason: string };

export class FrameResource extends FrameURI implements ResourceBinding {
  public static override readonly TAG: string = "FrameResource";
  /**
   * Creates the root binding a harness installs.
   *
   * The root is a resource at the empty path, which is what makes extension the
   * only operation and attenuation structural rather than checked: a child is a
   * longer path on the same store, and no path is shorter than the empty one.
   *
   * The handler table defaults to empty, so a harness that installs nothing
   * grants nothing: every scheme is an empty slot until one is bound.
   */
  public static root(
    store: ResourceStore,
    handlers: ResourceHandlers = ResourceHandlers.none,
  ): FrameResource {
    return new FrameResource(ROOT_REFERENCE, store, handlers, {
      kind: "path",
      path: "",
    });
  }

  /**
   * @param reference The reference as written, which stays the printed form.
   * @param store The host seam this resource and its path children share.
   * @param handlers The scheme table this resource dispatches through.
   * @param placement The plane and location decided before this frame existed.
   */
  private constructor(
    reference: string,
    private readonly store: ResourceStore,
    private readonly handlers: ResourceHandlers,
    private readonly placement: Placement,
  ) {
    super(reference);
  }

  /**
   * Extends this binding by one reference.
   *
   * Normalization runs here, before dispatch selects a handler, and it is pure:
   * a refused reference still yields a resource, carrying its refusal. Surfacing
   * the refusal at construction instead would make evaluating
   * `'https://example.com/x'` an error, and a03 requires evaluation to be inert.
   */
  public extend(reference: string): Frame {
    return new FrameResource(
      reference,
      this.store,
      this.handlers,
      this.locate(reference),
    );
  }

  /**
   * Whether `|` and `||` into this resource accumulate their whole source and
   * write it once (a20 record 20d): true for a scheme whose handler has `fold`.
   */
  public writesOnCompletion(): boolean {
    return this.placement.kind === "scheme" &&
      this.placement.handler.fold !== undefined;
  }
  /**
   * Completes a `|` fold into this resource: the elements are joined as text
   * and handed to the handler once. This is 20d decision 1's completion
   * session, scoped to completion-aware resources (a handler with `fold`):
   * the operator hands over the whole source when it is exhausted, and no
   * end note travels through the stream or reaches any other receiver. A
   * source with bits is binary instead: text is encoded as
   * UTF-8 and joined with the bytes in source order (20d decisions 9, 12 and
   * 13). An error element cannot be body content, so it ends the fold with
   * its refusal and nothing is sent.
   */
  public foldText(values: readonly Frame[]): Frame {
    const limit = this.foldLimit();
    let text = "";
    let size = 0;
    const parts: Uint8Array[] = [];
    let binary = false;
    const flushText = () => {
      if (text !== "") parts.push(encoder.encode(text));
      text = "";
    };
    for (const value of values) {
      if (value.is.error) return this.completeFold(textRefusal);
      // A name, alias or argument holding a value is that value.
      const item = value.referent();
      if (item instanceof FrameBits) {
        // Counted before it is copied, padding included, so a large
        // source is refused before it is accumulated (20d decision 6).
        size += item.byteLength();
        if (size > limit) return this.completeFold(budgetRefusal);
        flushText();
        binary = true;
        parts.push(item.bytes());
        continue;
      }
      const part = hasCharacterContent(item)
        ? item.characterContent()
        : value.toString();
      size += encoder.encode(part).length;
      if (size > limit) return this.completeFold(budgetRefusal);
      text += part;
    }
    if (!binary) return this.completeFold({ ok: true, mode: "text", text });
    flushText();
    const bytes = new Uint8Array(
      parts.reduce((sum, part) => sum + part.length, 0),
    );
    let offset = 0;
    for (const part of parts) {
      bytes.set(part, offset);
      offset += part.length;
    }
    return this.completeFold({ ok: true, mode: "bytes", bytes });
  }
  /**
   * Completes a `||` fold into this resource: named properties become form
   * fields in order. An indexed member, an error or an aggregate value cannot
   * be a field, so it ends the fold with its refusal and nothing is sent.
   */
  public foldForm(
    properties: readonly (readonly [string, Frame])[],
    elements: readonly Frame[],
  ): Frame {
    if (elements.length > 0) return this.completeFold(formRefusal);
    const limit = this.foldLimit();
    const fields: [string, string][] = [];
    let size = 0;
    for (const [name, value] of properties) {
      if (value.is.error || value.referent() instanceof FrameList) {
        return this.completeFold(formRefusal);
      }
      const field: [string, string] = [
        name,
        hasCharacterContent(value)
          ? value.characterContent()
          : value.toString(),
      ];
      // The encoded form's size, separators included, is what the budget
      // limits; it is checked as each field is added.
      size += (fields.length > 0 ? 1 : 0) +
        new URLSearchParams([field]).toString().length;
      if (size > limit) return this.completeFold(budgetRefusal);
      fields.push(field);
    }
    return this.completeFold({ ok: true, mode: "form", fields });
  }
  /** The most body bytes the handler will send for this resource. */
  private foldLimit(): number {
    const placement = this.placement;
    return placement.kind === "scheme"
      ? placement.handler.foldLimit?.(placement.parts) ??
        Number.POSITIVE_INFINITY
      : Number.POSITIVE_INFINITY;
  }
  private completeFold(body: FoldBody): Frame {
    guardResource();
    const placement = this.placement;
    if (placement.kind !== "scheme" || !placement.handler.fold) {
      return this.storeRefusal("resource-request-shape");
    }
    const written = placement.handler.fold(placement.parts, body);
    return written.ok
      ? FrameCount.for(written.count.toString())
      : this.storeRefusal(written.reason);
  }
  /** A resource is a value, and evaluating one performs no access. */
  public override in(): Frame {
    return this;
  }

  /**
   * Application appends, and answers this resource (#651).
   *
   * Answering the receiver is what lets a resource carry a fold: `|` applies
   * the next element to the last answer, so `“abc” | './f'` appends all three
   * characters through the ordinary fold. A refused write is itself the answer,
   * so no failure hides behind the receiver.
   *
   * A scheme handler with an `exchange` is not a store, so for it application
   * is that exchange instead: a REST resource applied to a request record
   * answers a response record (`rest-handler.ts`).
   */
  public override apply(argument: Frame, _parameter: Frame = Frame.nil): Frame {
    guardResource();
    const placement = this.placement;
    if (placement.kind === "scheme" && placement.handler.exchange) {
      const exchanged = placement.handler.exchange(placement.parts, argument);
      return exchanged.ok
        ? exchanged.response
        : this.storeRefusal(exchanged.reason);
    }
    return this.put("append", argument);
  }

  /**
   * `resource .< content` replaces what the resource holds (#651). It is a
   * method of the resource, found before the global ordering operator, so that
   * operator needs no case for resources.
   */
  protected override lookup_here(key: string, origin: MetaFrame): Frame {
    return key === REPLACE
      ? new FrameCurry((_source, content) => this.replace(content), this, key)
      : super.lookup_here(key, origin);
  }

  /** An error is not content, so it is answered and the old content stays. */
  private replace(argument: Frame): Frame {
    const content = argument.referent();
    return content.is.error ? content : this.put("write", content);
  }

  /**
   * Stores bits as the bytes they are, a text as its characters, and any other
   * value as its spelling. Bits that end inside a byte are refused: a fold
   * hands them over piece by piece, so padding each one would change them.
   */
  private put(verb: "append" | "write", argument: Frame): Frame {
    guardResource();
    const placement = this.placement;
    if (placement.kind === "refused") {
      return this.storeRefusal(placement.reason);
    }
    const value = argument.referent();
    let content: StoreContent;
    // kind test: bits are stored as bytes (#651).
    if (value instanceof FrameBits) {
      if (value.bitLength() % 8 !== 0) {
        return this.storeRefusal("resource-partial-byte");
      }
      content = value.bytes();
    } else {
      content = hasCharacterContent(argument)
        ? argument.characterContent()
        : argument.toString();
    }
    const written = placement.kind === "scheme"
      ? placement.handler[verb](placement.parts, content)
      : this.store[verb](placement.path, content);
    return written.ok ? this : this.storeRefusal(written.reason);
  }

  /**
   * Reading pushes elements, and for a store the element is the character, or
   * the whole content as one byte value when it is not UTF-8.
   *
   * No part of the reading is a property of the source: a receiver accepts the
   * characters and decides whether they are whole content, a list, chunks, or HC
   * code. A scheme handler answers its own elements instead, because a handler
   * is not required to be a byte store — a clock knows the instant it read, and
   * spelling it as characters would only make the reader parse it back.
   *
   * A refusal arrives as the single element, so it flows back through the
   * reduce as an ordinary value rather than raising.
   */
  public override elements(): Array<Frame> {
    guardResource();
    const placement = this.placement;
    if (placement.kind === "refused") {
      return [this.storeRefusal(placement.reason)];
    }

    if (placement.kind === "scheme") {
      const read = placement.handler.read(placement.parts);
      return read.ok ? [...read.elements] : [this.storeRefusal(read.reason)];
    }

    const read = this.store.read(placement.path);
    if (!read.ok) return [this.storeRefusal(read.reason)];
    return contentElements(read.content);
  }

  /**
   * A stream iterates content, so its properties are not members.
   *
   * The RFC 3986 components are derived from the reference this value *is*,
   * rather than declared into contents it holds, so a doubled read answers
   * indexed characters and identity metadata never leaks into a content stream.
   * They stay readable by name, where reading one still performs no access.
   */
  public override visibleKeys(): string[] {
    return [];
  }

  /** The root's identity, for a harness or a test, never for a program. */
  public describeRoot(): string {
    return this.store.describe();
  }

  /**
   * The schemes this binding can reach, for a harness or a test.
   *
   * Not reachable from HC. The adapter surface is enumerable so a harness can
   * audit it, and a program that could enumerate it could probe its host.
   */
  public boundSchemes(): readonly string[] {
    return this.handlers.schemes();
  }

  /**
   * Locates a child, keeping a refused parent refused.
   *
   * A refusal is inherited before the child's own reference is even consulted,
   * because attenuation has no meaning below a location that was never reached.
   * Extending a refusal must not launder it into an allowed path.
   *
   * A handler's resource is a leaf: what lies below `'https://host/a'` is the
   * handler's business, not a path this binding may compose, so extending one is
   * refused rather than guessed at.
   */
  private locate(reference: string): Placement {
    if (this.placement.kind === "refused") return this.placement;
    if (this.placement.kind === "scheme") {
      return { kind: "refused", reason: "resource-not-extensible" };
    }

    const parts = decomposeReference(reference);
    if (parts.scheme !== undefined) return this.dispatch(parts);

    const normal = normalizeReference(reference);
    if (!normal.ok) return { kind: "refused", reason: normal.reason };
    return {
      kind: "path",
      path: joinNormalized(this.placement.path, normal.path),
    };
  }

  /**
   * Selects the handler a scheme names, or refuses without a host call.
   *
   * The empty slot is the refusal. Nothing here consults a policy, and nothing
   * reaches a host: an unbound scheme is decided by a table read.
   */
  private dispatch(parts: ReferenceParts): Placement {
    const scheme = parts.scheme ?? "";
    const handler = this.handlers.handler(scheme);
    return handler === undefined
      ? { kind: "refused", reason: "resource-scheme-unbound" }
      : { kind: "scheme", handler, parts };
  }

  private storeRefusal(reason: string): Frame {
    return Frame.error(`$!.${reason} ${this.toString()}`);
  }
}
