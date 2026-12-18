import { expect } from "@std/expect";
import {
  Frame,
  FrameArray,
  FrameCount,
  FrameInt,
  FrameString,
} from "../frames.ts";
import {
  type DenumConstructor,
  installDenumConstructor,
  installRouterRecognizer,
  observeDenum,
} from "./fourth-hash.ts";

/**
 * The raw Denum observation's refusals that HC cannot reach (#524). This file
 * never loads the evaluator, so neither the Denum class's constructor nor the
 * router recognizer is installed until a test installs one, and each test
 * leaves them uninstalled again.
 */

/** No constructor, as before the evaluator installs one. */
const NO_CONSTRUCTOR = undefined as unknown as DenumConstructor;

/** A constructor that answers its loads, or `[rank, [loads]]`, no Denum. */
const record: DenumConstructor = (loads, rank) =>
  rank === undefined
    ? new FrameArray([...loads])
    : new FrameArray([rank, new FrameArray([...loads])]);

/** Runs `body` with `constructor` installed, then uninstalls it. */
const withConstructor = (
  constructor: DenumConstructor,
  body: () => void,
): void => {
  installDenumConstructor(constructor);
  try {
    body();
  } finally {
    installDenumConstructor(NO_CONSTRUCTOR);
  }
};

/** Runs `body` with `router` recognized as a router of `channels`. */
const withRouter = (
  router: Frame,
  channels: Frame[],
  body: () => void,
): void => {
  installRouterRecognizer((source) => source === router ? channels : undefined);
  try {
    body();
  } finally {
    installRouterRecognizer(() => undefined);
  }
};

/** A Frame whose Size is the Int -1, not a Count. */
class NegativeSize extends Frame {
  public override sizeFor(key: string): Frame {
    return key === Frame.kLEAVES ? new FrameInt(-1n) : super.sizeFor(key);
  }
}

/** An aggregate whose Count is a string, not a Count. */
class TextCounted extends FrameArray {
  public override sizeFor(key: string): Frame {
    return key === Frame.kCOUNT ? new FrameString("two") : super.sizeFor(key);
  }
}

Deno.test("without a Denum constructor, a Denum observation is $!.denum-unavailable", () => {
  const three = new FrameArray([new FrameCount(3n)]);
  expect(observeDenum(three).toString()).toEqual("$!.denum-unavailable");
  const router = new FrameArray([]);
  withRouter(router, [], () => {
    expect(observeDenum(router).toString()).toEqual("$!.denum-unavailable");
  });
  withRouter(router, [three, three], () => {
    expect(observeDenum(router).toString()).toEqual("$!.denum-unavailable");
  });
});

Deno.test("a router recognized with no channels answers the empty Denum", () => {
  const router = new FrameArray([]);
  withConstructor(record, () => {
    withRouter(router, [], () => {
      expect(observeDenum(router).toString()).toEqual("[]");
    });
  });
});

Deno.test("a router answers the Denum of its routed Sizes, in routing order", () => {
  const router = new FrameArray([]);
  const routed = new FrameArray([new FrameCount(3n)]);
  withConstructor(record, () => {
    withRouter(router, [routed, new FrameArray([])], () => {
      expect(observeDenum(router).toString()).toEqual("[1, [3]]");
    });
    const second = new FrameArray([new FrameCount(5n), new FrameCount(7n)]);
    withRouter(router, [second, routed], () => {
      expect(observeDenum(router).toString()).toEqual("[1, [5, 3, 7]]");
    });
    withRouter(router, [routed, routed, routed], () => {
      // Three channels have a cycle no rank states: rank zero, no rank given.
      expect(observeDenum(router).toString()).toEqual("[3, 3, 3]");
    });
  });
});

Deno.test("a failed source is its own raw Denum", () => {
  const refused = Frame.error("$!.refused");
  expect(observeDenum(refused)).toBe(refused);
});

Deno.test("a Count or a load that is not an exact Count refuses the raw Denum", () => {
  expect(observeDenum(new TextCounted([])).toString())
    .toEqual("$!.denum-count");
  withConstructor(record, () => {
    expect(observeDenum(new FrameArray([new NegativeSize()])).toString())
      .toEqual("$!.denum-observations");
  });
});

Deno.test("raw observation passes through the installed constructor", () => {
  const three = new FrameArray([new FrameCount(3n)]);
  withConstructor(record, () => {
    expect(observeDenum(three).toString()).toEqual("[3]");
  });
});
