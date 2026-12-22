import { expect } from "@std/expect";
import { describe, it } from "@std/testing/bdd";

import {
  containsResolved,
  Frame,
  FrameArray,
  FrameResource,
  FrameString,
  FrameURI,
  MemoryStore,
  RESOURCE_ROOT_KEY,
  ResourceHandlers,
  type ResourceStore,
  StoreHandler,
  type StoreResult,
} from "../frames.ts";
import { evaluate } from "../execute/evaluate.ts";

/** A store whose paths are symlinks, so textual containment is not enough. */
class LinkingStore implements ResourceStore {
  public reads: string[] = [];

  public constructor(
    private readonly root: string,
    private readonly links: Record<string, string> = {},
  ) {}

  public describe(): string {
    return this.root;
  }

  public read(path: string): StoreResult {
    this.reads.push(path);
    const escaped = this.resolve(path);
    return escaped ?? { ok: true, content: `bytes at ${path}` };
  }

  public write(path: string, content: string): StoreResult {
    const escaped = this.resolve(path);
    return escaped ?? { ok: true, content };
  }

  public append(path: string, content: string): StoreResult {
    return this.write(path, content);
  }

  /** Re-verifies containment against the resolved location, not the text. */
  private resolve(path: string): StoreResult | undefined {
    const resolved = this.links[path] ?? `${this.root}/${path}`;
    return containsResolved(this.root, resolved)
      ? undefined
      : { ok: false, reason: "resource-escaped-root" };
  }
}

/** Evaluates source with a root binding installed in the host namespace. */
const withRoot = (
  source: string,
  store: ResourceStore = new MemoryStore(),
  handlers: ResourceHandlers = ResourceHandlers.none,
) =>
  evaluate(source, {
    [RESOURCE_ROOT_KEY]: FrameResource.root(store, handlers),
  });

/** The rendered results of one source unit, one per line. */
const results = (
  source: string,
  store?: ResourceStore,
  handlers?: ResourceHandlers,
): string[] =>
  withRoot(source, store, handlers).toStringArray().map((line) =>
    line.endsWith(",") ? line.slice(0, -1) : line
  );

describe("FrameResource", () => {
  it("is exported", () => {
    expect(FrameResource).toBeTruthy();
  });

  it("is a resource identifier, so a03's promises still hold of it", () => {
    const root = FrameResource.root(new MemoryStore());
    const resource = root.extend("./hc/doc");

    expect(resource).toBeInstanceOf(FrameURI);
    expect(resource.toString()).toEqual("'./hc/doc'");
    expect(resource.get("path").toString()).toEqual("“./hc/doc”");
    expect(resource.isEqualTo(new FrameURI("./hc/doc"))).toEqual(true);
  });

  it("evaluates to itself rather than resolving again", () => {
    const resource = FrameResource.root(new MemoryStore()).extend("./a");

    expect(resource.in()).toBe(resource);
    expect(resource.in([new FrameString("context")])).toBe(resource);
  });

  it("prints the root as the reference it denotes, never the host path", () => {
    const root = FrameResource.root(new MemoryStore("/tmp/secret-xyz"));

    expect(root.toString()).toEqual("'.'");
    expect(root.describeRoot()).toEqual("/tmp/secret-xyz");
  });

  describe("as a root binding", () => {
    it("resolves an identifier only when one is reachable", () => {
      expect(evaluate("'./out.txt' “hello”").toStringArray()).toEqual([
        "“hello”",
      ]);
    });

    it("is reachable by name, so the perimeter is enumerable", () => {
      expect(results("$$.root")).toEqual(["'.'"]);
    });

    it("attenuates by path extension, never widening", () => {
      const root = FrameResource.root(new MemoryStore());
      const child = root.extend("./a") as FrameResource;
      const grandchild = child.extend("./b/c.txt");

      grandchild.apply(new FrameString("deep"), Frame.nil);
      expect(
        root.extend("./a/b/c.txt").reduce(new FrameString("")).toString(),
      ).toEqual("“deep”");
    });

    it("carries a refusal down every extension of it", () => {
      const refused = FrameResource.root(new MemoryStore())
        .extend("../escape") as FrameResource;

      expect(refused.extend("./child").elements()[0].toString()).toEqual(
        "$!.resource-parent-escape './child'",
      );
    });
  });

  describe("writing", () => {
    it("answers the resource, so a write can carry a fold", () => {
      const write = withRoot("'./out.txt' “hello”").at(0);

      expect(write.className()).toEqual("FrameResource");
      expect(write.toString()).toEqual("'./out.txt'");
    });

    it("contributes character content, and spelling from anything else", () => {
      expect(results("'./a.txt' “x”\n'./a.txt' | “”")).toEqual([
        "'./a.txt'",
        "“x”",
      ]);
      expect(results("'./b.txt' 'c/d'\n'./b.txt' | “”")).toEqual([
        "'./b.txt'",
        "“'c/d'”",
      ]);
    });

    it("appends rather than replaces", () => {
      expect(results("'./a.txt' “1st”\n'./a.txt' “2nd”\n'./a.txt' | “”").at(-1))
        .toEqual("“1st2nd”");
      expect(results("('./a.txt' “x” “y”) | “”")).toEqual(["“xy”"]);
    });

    it("folds a whole source into a file, through the ordinary fold (#651)", () => {
      const holds = (source: string, store = new MemoryStore()): string =>
        results(`${source}\n'./f' | “”`, store).at(-1)!;

      expect(holds("“abc” | './f'")).toEqual("“abc”");
      expect(holds("[“ab”, “cd”] | './f'")).toEqual("“abcd”");
      expect(holds("“abc” & './f'")).toEqual("“abc”");
      expect(holds("[“b”] | ([“a”] | './f')")).toEqual("“ab”");
      expect(holds("'./src' “xyz”\n'./src' | './f'")).toEqual("“xyz”");
      // A read is whole before the first element is applied, so this ends.
      expect(holds("'./f' “ab”\n'./f' | './f'")).toEqual("“abab”");
    });

    it("creates nothing for an empty source", () => {
      const store = new MemoryStore();

      expect(results("[] | './f'", store)).toEqual(["'./f'"]);
      expect(store.read("f")).toEqual({ ok: false, reason: "resource-absent" });
    });

    it("keeps what it appended before an error ended the fold", () => {
      const store = new MemoryStore();

      expect(results("[“a”, $!.boom, “b”] | './f'", store))
        .toEqual(["$!!.boom"]);
      expect(store.read("f")).toEqual({ ok: true, content: "a" });
    });

    it("replaces with `.<`, and answers the resource", () => {
      const store = new MemoryStore();

      expect(results("'./f' “old”\n'./f' .< “new”", store))
        .toEqual(["'./f'", "'./f'"]);
      expect(store.read("f")).toEqual({ ok: true, content: "new" });
      results(".xs [“a”, “b”]; './f' .< (xs | “”)", store);
      expect(store.read("f")).toEqual({ ok: true, content: "ab" });
      results("'./f' .< “”", store);
      expect(store.read("f")).toEqual({ ok: true, content: "" });
    });

    it("replaces through a name", () => {
      const store = new MemoryStore();
      results(".n './f'; .t “new”; n “old”; n .< t", store);

      expect(store.read("f")).toEqual({ ok: true, content: "new" });
    });

    it("keeps the old content when the replacement is an error", () => {
      const store = new MemoryStore();
      results("'./f' “old”", store);

      expect(results("'./f' .< ('./missing' | “”)", store)).toEqual([
        "$!.resource-absent './missing'",
      ]);
      expect(store.read("f")).toEqual({ ok: true, content: "old" });
    });

    describe("bytes (#651)", () => {
      const bytes = (...values: number[]) => ({
        ok: true,
        content: Uint8Array.from(values),
      });

      it("stores bits raw, by application, fold and replacement", () => {
        const store = new MemoryStore();

        results("'./f' \\3\\abc\n\\2\\de | './f'\n'./f' 0x66", store);
        expect(store.read("f")).toEqual({ ok: true, content: "abcdef" });
        results("'./f' .< 0x00ff", store);
        expect(store.read("f")).toEqual(bytes(0x00, 0xff));
        results(".t \\1\\q; './g' t", store);
        expect(store.read("g")).toEqual({ ok: true, content: "q" });
      });

      it("joins text and bytes in one file", () => {
        const store = new MemoryStore();

        results("'./f' “é”\n'./f' 0xff", store);
        expect(store.read("f")).toEqual(bytes(0xc3, 0xa9, 0xff));
      });

      it("reads what is not UTF-8 as one value, so a copy is exact", () => {
        const store = new MemoryStore();
        store.write("raw", Uint8Array.of(0, 255));

        expect(results("('./raw' | \\0\\) = 0x00ff", store)).toEqual(["<>"]);
        expect(results("('./raw' | []).#", store)).toEqual(["1"]);
        results("'./raw' | './copy'", store);
        expect(store.read("copy")).toEqual(bytes(0, 255));
      });

      it("refuses bits that end inside a byte, and writes nothing", () => {
        const store = new MemoryStore();

        expect(results("'./f' 0xabc\n0x5f | './f'\n'./f' .< 0b1", store))
          .toEqual(Array(3).fill("$!.resource-partial-byte './f'"));
        expect(store.read("f")).toEqual({
          ok: false,
          reason: "resource-absent",
        });
      });
    });

    it("refuses a replacement wherever it refuses an append", () => {
      expect(results("'../x' “a”\n'../x' .< “a”")).toEqual([
        "$!.resource-parent-escape '../x'",
        "$!.resource-parent-escape '../x'",
      ]);
      expect(results("'https://example.com/x' .< “no”")).toEqual([
        "$!.resource-scheme-unbound 'https://example.com/x'",
      ]);
    });

    it("leaves every other ordering of a resource an error", () => {
      expect(results("1 .< './f'\n'./f' .> 1")).toEqual([
        "$!.numeric-domain < FrameCount FrameResource",
        "$!.numeric-domain > FrameResource FrameCount",
      ]);
    });

    it("refuses a scheme before any host call", () => {
      const store = new MemoryStore();

      expect(results("'https://example.com/x' “no”", store)).toEqual([
        "$!.resource-scheme-unbound 'https://example.com/x'",
      ]);
      expect(store.read("")).toEqual({ ok: false, reason: "resource-absent" });
    });
  });

  describe("reading", () => {
    it("pushes characters, so the receiver decides what a read answers", () => {
      const store = new MemoryStore();

      // Nothing about the reading is a property of the source: text joins the
      // characters back into whole content, an aggregate collects them apart.
      expect(results("'./a.txt' “hi”\n'./a.txt' | “”", store)).toEqual([
        "'./a.txt'",
        "“hi”",
      ]);
      expect(results("'./a.txt' | []", store)).toEqual(["[“h”, “i”]"]);
      expect(results("'./a.txt' & {_}", store)).toEqual(["[“h”, “i”]"]);
    });

    it("indexes those characters under a doubled read", () => {
      const store = new MemoryStore();

      expect(results("'./a.txt' “hi”\n'./a.txt' && {_}", store)).toEqual([
        "'./a.txt'",
        "[[.0, “h”], [.1, “i”]]",
      ]);
    });

    it("keeps its URI components out of the stream", () => {
      const store = new MemoryStore();
      results("'./a.txt' “hi”", store);

      // The components describe the reference the value is, rather than
      // contents it holds, so they stay readable by name and never iterate.
      expect(results("'./a.txt'.path", store)).toEqual(["“./a.txt”"]);
      expect(results("'./a.txt' || []", store)).toEqual([
        "[[.0, “h”], [.1, “i”]]",
      ]);
    });

    it("reads an empty location as empty, which is not an absent one", () => {
      const store = new MemoryStore();
      const root = FrameResource.root(store);
      root.extend("./empty.txt").apply(new FrameString(""), Frame.nil);

      // Absent and empty are different facts, and only one is a failure. An
      // empty stream reduces to the receiver it started from, while a missing
      // location answers a refusal.
      const text = new FrameString("");
      expect(root.extend("./empty.txt").elements()).toEqual([]);
      expect(root.extend("./empty.txt").reduce(text)).toBe(text);
      expect(results("'./nope.txt' | “”", store)).toEqual([
        "$!.resource-absent './nope.txt'",
      ]);
    });

    it("reports an absent location as a value the iterator collects", () => {
      const collected = withRoot("'./nope.txt' | []").at(0);

      expect(collected).toBeInstanceOf(FrameArray);
      expect(collected.at(0).toString()).toEqual(
        "$!.resource-absent './nope.txt'",
      );
      expect(collected.isFailedResult()).toEqual(true);
    });

    it("re-verifies containment against the resolved location", () => {
      const store = new LinkingStore("/tmp/root", {
        "link.txt": "/etc/passwd",
      });

      expect(results("'./link.txt' | []", store)).toEqual([
        "[$!.resource-escaped-root './link.txt']",
      ]);
      expect(results("'./ordinary.txt' | “”", store)).toEqual([
        "“bytes at ordinary.txt”",
      ]);
    });

    it("refuses a symlinked write before any byte moves", () => {
      const store = new LinkingStore("/tmp/root", {
        "link.txt": "/etc/passwd",
      });

      expect(results("'./link.txt' “no”", store)).toEqual([
        "$!.resource-escaped-root './link.txt'",
      ]);
    });
  });

  describe("scheme dispatch", () => {
    /** A root whose `fixture` scheme resolves to a store of its own. */
    const fixtured = (
      fixtures = new MemoryStore("fixtures"),
    ): { root: FrameResource; fixtures: MemoryStore } => ({
      root: FrameResource.root(
        new MemoryStore("paths"),
        ResourceHandlers.of({ fixture: new StoreHandler(fixtures) }),
      ),
      fixtures,
    });

    it("appends to and replaces in a scheme's store as on a path", () => {
      const { root, fixtures } = fixtured();
      const file = root.extend("fixture:a.txt");

      expect(new FrameString("ab").reduce(file)).toBe(file);
      expect(fixtures.read("a.txt")).toEqual({ ok: true, content: "ab" });
      expect(file.get("<").call(new FrameString("new"))).toBe(file);
      expect(fixtures.read("a.txt")).toEqual({ ok: true, content: "new" });
    });

    it("dispatches a bound scheme to its entry", () => {
      const { root, fixtures } = fixtured();
      fixtures.write("a.txt", "hi");

      expect(
        root.extend("fixture:a.txt").reduce(new FrameString("")).toString(),
      )
        .toEqual("“hi”");
    });

    it("refuses an unbound scheme without a host call", () => {
      const paths = new MemoryStore("paths");
      const root = FrameResource.root(paths, ResourceHandlers.of({}));
      const reads: string[] = [];
      paths.read = (path: string): StoreResult => {
        reads.push(path);
        return { ok: false, reason: "resource-absent" };
      };

      expect(root.extend("https://example.com/x").elements().map(String))
        .toEqual(["$!.resource-scheme-unbound 'https://example.com/x'"]);
      expect(reads).toEqual([]);
    });

    it("never consults the colon, only the scheme a reference publishes", () => {
      const { root, fixtures } = fixtured();
      fixtures.write("a.txt", "scheme");

      // Same colon, two outcomes: one reference publishes a scheme and the
      // other does not, which is the whole discriminator.
      expect(root.extend("fixture:a.txt").elements().map(String)).toEqual([
        "“s”",
        "“c”",
        "“h”",
        "“e”",
        "“m”",
        "“e”",
      ]);
      expect(
        root.extend("./a:b.txt").apply(new FrameString("x"), Frame.nil)
          .toString(),
      ).toEqual("'./a:b.txt'");
    });

    it("keeps the path plane and a scheme's store apart", () => {
      const paths = new MemoryStore("paths");
      const fixtures = new MemoryStore("fixtures");
      const root = FrameResource.root(
        paths,
        ResourceHandlers.of({ fixture: new StoreHandler(fixtures) }),
      );

      root.extend("fixture:a.txt").apply(new FrameString("scheme"), Frame.nil);
      expect(paths.read("a.txt")).toEqual({
        ok: false,
        reason: "resource-absent",
      });
      expect(fixtures.read("a.txt")).toEqual({ ok: true, content: "scheme" });
    });

    it("resolves a scheme-less reference against the root binding", () => {
      const { root, fixtures } = fixtured();
      root.extend("./a.txt").apply(new FrameString("path"), Frame.nil);

      expect(fixtures.read("a.txt")).toEqual({
        ok: false,
        reason: "resource-absent",
      });
      expect(root.extend("a.txt").reduce(new FrameString("")).toString())
        .toEqual("“path”");
    });

    it("treats a handler's resource as a leaf rather than a root", () => {
      const { root } = fixtured();
      const resource = root.extend("fixture:a.txt") as FrameResource;

      expect(resource.extend("./b.txt").elements().map(String)).toEqual([
        "$!.resource-not-extensible './b.txt'",
      ]);
    });

    it("swaps live for simulated by swapping one entry", () => {
      const live = new MemoryStore("live");
      const simulated = new MemoryStore("simulated");
      live.write("a.txt", "from the host");
      simulated.write("a.txt", "from the fixture");
      const source = "'fixture:a.txt' | “”";

      // The program is byte-identical; only the entry changed.
      expect(results(
        source,
        new MemoryStore(),
        ResourceHandlers.of({
          fixture: new StoreHandler(live),
        }),
      )).toEqual(["“from the host”"]);
      expect(results(
        source,
        new MemoryStore(),
        ResourceHandlers.of({
          fixture: new StoreHandler(simulated),
        }),
      )).toEqual(["“from the fixture”"]);
    });

    describe("installation authority is harness-only", () => {
      it("does not publish the table to a program", () => {
        const { root } = fixtured();

        expect(root.visibleKeys()).toEqual([]);
        expect(root.get("handlers").is.missing).toBe(true);
        expect(root.get("fixture").is.missing).toBe(true);
      });

      it("leaves no HC spelling that binds a scheme", () => {
        const store = new MemoryStore();
        const handlers = ResourceHandlers.of({});

        // Declaring onto the root binding, and reaching for the table by name,
        // both leave the slot empty: there is no vocabulary for installing one.
        expect(
          results(
            "$$.root .https 1;\n'https://example.com/x' “no”",
            store,
            handlers,
          ).at(-1),
        ).toEqual("$!.resource-scheme-unbound 'https://example.com/x'");
        expect(results("$$.root .handlers", store, handlers)[0]).toContain(
          "$!.name-missing",
        );
        expect(handlers.schemes()).toEqual([]);
      });
    });
  });

  describe("only the enumerable path reads", () => {
    it("does not read the resource once per mention", () => {
      const store = new LinkingStore("/tmp/root");
      const resource = FrameResource.root(store).extend("./a.txt");

      // A control boundary checks every term of every statement through the
      // structural view, which is why that view must not be the reading one.
      expect(resource.isFailedResult()).toEqual(false);
      expect(resource.asArray()).toEqual([resource]);
      expect(store.reads).toEqual([]);

      resource.elements();
      expect(store.reads).toEqual(["a.txt"]);
    });

    it("mentions a resource in an expression without reading it", () => {
      const store = new LinkingStore("/tmp/root");
      results("'./a.txt'\n'./a.txt'", store);

      expect(store.reads).toEqual([]);
    });

    it("reads for `~` through the store, once, as `&` does (a28/10c §2)", () => {
      const store = new LinkingStore("/tmp/root");
      expect(results("[“b” ~ './a.txt', “z” ~ './a.txt']", store)).toEqual([
        "[<>, ()]",
      ]);
      // Every read goes through the store, which holds the grant and budget.
      expect(store.reads).toEqual(["a.txt", "a.txt"]);
    });

    it("answers a refused read from `~`, never absence (a28/10c §2)", () => {
      const refused = "$!.resource-absent './absent.txt'";
      expect(results("'./absent.txt' & {_}")).toEqual([`[${refused}]`]);
      expect(results("“a” ~ './absent.txt'")).toEqual([refused]);
      expect(results("“a” ~~ './absent.txt'")).toEqual([refused]);
    });
  });
});
