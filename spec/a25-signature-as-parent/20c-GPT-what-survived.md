# 20c. What survived deletion?

**Closure `|` evaluates. Closure `&` collects.** The three [examples](../../lib/execute/elliptical.test.ts)
run on both [#632](https://github.com/TheSwanFactory/hclang/pull/632) and this cut.
This is a destructive experiment on the library. It replaces much of the surviving
code and breaks the public API.

## 1. Which helper classes survived?

1. [Frame](../../lib/frames/frame.ts) holds names and lookup order. A call needs
   somewhere to bind `_` without changing the captured scope. An ordinary Frame
   does that. No separate context, event or dispatcher class survived.
2. [FrameNote](../../lib/frames/frame.ts) lets a caller distinguish a failed
   result from a string. The grouping tests observe this for malformed brackets
   and an out-of-range read. This is the only extra class beyond the base,
   syntactic Frames and expression evaluation. Its necessity depends on keeping
   that result contract.

[FrameOperator](../../lib/frames/frame-symbol.ts) is the borderline case.
It represents the parsed glyph and remembers its left operand while waiting for
the right. The operator table still chooses behavior by spelling.

## 2. Where is the remaining complexity?

Follow `({x + 1} & {_}) | (.x 5)`. Collection must expose `[x, +, 1]`
before x has a value. Folding that collection must yield 6.
[FrameLazy.map](../../lib/frames/frame-lazy.ts) currently slices the collected
atoms back into expressions and installs a fold method on the result. It carries
scope and boundaries, but assumes one output per input and unchanged separators.
This is still a second representation of the body. It is the first thing I
would challenge. Can the collection retain the expressions directly and expose
atoms only when iterated?

The [parser](../../lib/execute/parse-pipe.ts) still owns grouping, spacing,
separators and the literal `<>`. [FrameExpr](../../lib/frames/frame-expr.ts)
evaluates each term in the same scope and calls the running answer with it.

## 3. What broke?

1. Removed all 24 [20b A](20b-GPT-where-else-are-we-interpreting-HC.md)
   suspects and 28 unit suites. The 88 remaining production files had 81
   missing relative imports or exports in 29 files. Loan tracking first failed
   to load reference tracking.
2. Removed 70 more production files and 97 suites. Of 18 production files,
   17 had broken references, 159 in total. Frame itself imported the deleted
   context. Rebuilt the remaining subset around Frames. Zero unresolved
   relative TypeScript paths remain in that production inventory.
3. Ran five original suites before pruning individual cases. After restoring
   negative indexing and bounds diagnostics, 48 of 92 passed. Failures covered
   numbers (28), documents and fences (11), blobs, byte strings and currying
   (4), and one evaluator case. Kept 47 original tests and added three closure
   tests. All 50 passed under Node's TypeScript transform with a local BDD
   adapter. Deno, host applications and the full project suite were not run.

The [entry point](../../lib/mod.ts) now exports only VERSION, evaluate, execute,
Frame and FrameArray. Sessions, import machinery, host services and the a26
mutation machinery are gone. Host consumers and HC examples were left in place
to expose the losses.

## 4. Where does the cut disagree with the parent?

All 22 focused probes matched the final result on the parent. A separate,
overlapping set matched 24 of 30. These are the six differences. Run each
top-level statement on its own line.

1. `.f (.a, .b) ^ {a + b}; f [1, 2]` silently gives `[.a, .b, [1, 2]]`
   instead of 3. Positional signature binding is still missing.
2. `.x_ [.a 1]; .r x_; .x_.a 2; [r.a, x_.a]` loses member a instead of
   producing `[1, 2]`.
3. `.f_ {a}; .f_.^ (.a 1); f_ ()` fails as non-callable instead of yielding 1.
4. `1 / 2` rejects division instead of yielding `1/2`.
5. `2.###` looks up a missing member instead of yielding `[2]`.
6. `0b11` looks up b11 instead of preserving the blob.

The most important a25 counterexample is the first. Named defaults and explicit
overrides work in the grouped form `((.a 1) ^ {a})`. That alone does not
establish that a signature can bind positional arguments.
