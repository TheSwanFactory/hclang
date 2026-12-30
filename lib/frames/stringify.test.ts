import { expect } from "@std/expect";
import { describe, it } from "@std/testing/bdd";

import * as frame from "../frames.ts";
import { renderNested } from "./stringify.ts";

/** Any id substituted for a frame already being rendered. */
const anId = /\$:\w+\.\d+/;

/**
 * Cyclic frame graphs are representable, so rendering must terminate on them.
 * Each case builds the cycle directly rather than through source, because the
 * guarantee is about the formatter and must hold however the graph was built:
 * source input must never reach a host `RangeError`.
 */
describe("stringify cycle detection", () => {
  it("renders a metadata self-reference as an id", () => {
    const self = new frame.Frame();
    self.set("target", self);

    const result = self.toString();
    expect(result).toContain(".target");
    expect(result).toContain(self.id);
  });

  it("renders an aggregate that contains itself", () => {
    const array = new frame.FrameArray([]);
    array.asArray().push(array);

    expect(array.toString()).toContain(array.id);
    expect(array.dataString()).toContain(array.id);
  });

  it("renders the data plane of a cycle closed through a nested aggregate", () => {
    // `dataString` filters declaration echoes by rendering each item, and only
    // then renders the survivors. Both steps have to terminate when the cycle
    // closes below this frame rather than at it.
    const inner = new frame.FrameArray([]);
    const outer = new frame.FrameArray([inner]);
    inner.asArray().push(outer);

    expect(outer.dataString()).toMatch(anId);
    expect(inner.dataString()).toMatch(anId);
  });

  it("renders the data plane of a cycle that also passes through metadata", () => {
    const owner = new frame.FrameArray([]);
    const child = new frame.FrameArray([owner]);
    owner.asArray().push(child);
    owner.set("child", child);

    expect(owner.dataString()).toMatch(anId);
    expect(owner.toString()).toMatch(anId);
  });

  it("compares only the data plane, not the properties", () => {
    const array = new frame.FrameArray([]);
    array.set("x", new frame.FrameNumber("1"));
    array.asArray().push(new frame.FrameNumber("2"));

    expect(array.dataString()).toEqual("[2]");
  });

  it("renders a mutual metadata cycle between two frames", () => {
    const left = new frame.Frame();
    const right = new frame.Frame();
    left.set("right", right);
    right.set("left", left);

    expect(left.toString()).toMatch(anId);
    expect(right.toString()).toMatch(anId);
  });

  it("renders an aggregate reached through metadata and data", () => {
    const inner = new frame.FrameArray([new frame.FrameNumber("1")]);
    const outer = new frame.FrameArray([inner]);
    inner.set("owner", outer);

    const result = outer.toString();
    expect(result).toContain("1");
    expect(result).toContain(".owner");
    expect(result).toMatch(anId);
  });

  it("renders a closure body that contains the closure", () => {
    const body = new frame.FrameExpr([]);
    const lazy = new frame.FrameLazy([body]);
    body.asArray().push(lazy);

    expect(lazy.toString()).toMatch(anId);
  });

  it("still renders a repeated acyclic value in full", () => {
    // Only re-entrancy substitutes an id: the same value used twice in one
    // aggregate is not a cycle and must render both times.
    const shared = new frame.FrameNumber("7");
    const array = new frame.FrameArray([shared, shared]);

    expect(array.toString()).toEqual("[7, 7]");
  });

  it("restores the guard after a render throws", () => {
    const boom = new (class extends frame.Frame {
      public override toString(): string {
        throw new Error("boom");
      }
    })();
    const holder = new frame.FrameArray([boom]);

    expect(() => holder.toString()).toThrow("boom");
    expect(() => holder.toString()).toThrow("boom");

    const array = new frame.FrameArray([new frame.FrameNumber("7")]);
    expect(array.toString()).toEqual("[7]");
  });
});

/** The error V8 throws when the host stack is exhausted. */
const overflow = (): RangeError =>
  new RangeError("Maximum call stack size exceeded");

/** A term that exhausts the host stack the first time it prints, and prints `1` after. */
const overflowsOnce = (onOverflow: () => void): frame.Frame =>
  new (class extends frame.Frame {
    private printed = false;
    public override toString(): string {
      if (this.printed) return "1";
      this.printed = true;
      onOverflow();
      throw overflow();
    }
  })();

type Method = (...args: unknown[]) => unknown;

/** The methods a guard might call to forget a value it is leaving. */
const forgetting: Array<[Record<string, Method>, string]> = [
  [Set.prototype as unknown as Record<string, Method>, "delete"],
  [Map.prototype as unknown as Record<string, Method>, "delete"],
  [WeakSet.prototype as unknown as Record<string, Method>, "delete"],
  [WeakMap.prototype as unknown as Record<string, Method>, "delete"],
  [Array.prototype as unknown as Record<string, Method>, "pop"],
];

/**
 * Run `attempt` with no stack to spare once it calls `exhausted`: from then
 * until `attempt` ends, each method in `forgetting` throws the host overflow
 * instead of running. That is the host with too little stack left for one more
 * call, which is where a render that overflowed unwinds from.
 */
const withoutStackToUnwind = <T>(attempt: (exhausted: () => void) => T): T => {
  let exhausted = false;
  const originals = forgetting.map(([owner, name]) => owner[name]);
  forgetting.forEach(([owner, name], i) => {
    owner[name] = function (this: unknown, ...args: unknown[]): unknown {
      if (exhausted) throw overflow();
      return originals[i].apply(this, args);
    };
  });
  try {
    return attempt(() => {
      exhausted = true;
    });
  } finally {
    exhausted = false;
    forgetting.forEach(([owner, name], i) => {
      owner[name] = originals[i];
    });
  }
};

/**
 * A render that exhausts the host stack unwinds with almost none left, and
 * what the guard does on the way out runs there. If that could fail, the value
 * would stay marked as being rendered, and printing it again would show its id
 * although nothing cycles (#708).
 */
describe("the cycle guard after a host stack overflow", () => {
  it("prints the value in full when the printer tries again", () => {
    const answer = withoutStackToUnwind((exhausted) => {
      const term = overflowsOnce(exhausted);
      const nest = new frame.FrameArray([new frame.FrameArray([term])]);
      return nest.renderWithinStack();
    });
    expect(answer).toEqual("[[1]]");
  });

  it("prints the value in full in a later render", () => {
    let term: frame.Frame = new frame.Frame();
    const nest = withoutStackToUnwind((exhausted) => {
      term = overflowsOnce(exhausted);
      const holder = new frame.FrameArray([new frame.FrameArray([term])]);
      expect(() => holder.toString()).toThrow(RangeError);
      return holder;
    });
    expect(nest.toString()).toEqual("[[1]]");
    expect(new frame.FrameArray([term]).toString()).toEqual("[1]");
  });

  it("renders a value again inside the render that failed on it", () => {
    const outer = { id: "$:outer" };
    const inner = { id: "$:inner" };
    const answer = withoutStackToUnwind((exhausted) =>
      renderNested(outer, () => {
        expect(() =>
          renderNested(inner, () => {
            exhausted();
            throw overflow();
          })
        ).toThrow(RangeError);
        return renderNested(inner, () => "inner");
      })
    );
    expect(answer).toEqual("inner");
  });

  it("still finds a cycle after a render that overflowed", () => {
    const array = new frame.FrameArray([]);
    array.asArray().push(array);
    withoutStackToUnwind((exhausted) => {
      const term = overflowsOnce(exhausted);
      expect(() => new frame.FrameArray([term]).toString()).toThrow(RangeError);
    });
    expect(array.toString()).toContain(array.id);
  });
});
