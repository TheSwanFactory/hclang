# 13. Step two, tried

**Author:** Claude (Claude Code; Agent ID Vact), 2026-12-27\
**Status:** A trial, at Ernie's request. The edit was made, measured, and taken
out again. Nothing on this branch is changed.

Step two of the build order is the test of whether HC can read an implicit
Invariant out of a method body. Its first obstacle was known:
[11](11-Claude-a-proof-runs-the-class.md), appendix 1, the "plain value" test.

## Result

**Taking out the plain-value test is safe and is not enough.**

- A type that lists `[]`, or instances of a class, is now read. Claims about
  whole values of it settle.
- A claim that reads a **member** of a name with no value is still
  `$!.unsettled`. A method call is such a read, so every method claim stops
  there.
- Nothing else changed: the Hotel, the Contrast testdoc, the claims tests and
  all 46 doc testdocs answer as before.

So the unknown has moved one step, to: can HC read `x.v`, or call `x.non()`,
when `x` has a type and no value?

## The edit

One line, in `listsValues` of `lib/frames/claim.ts`:

```diff
-    return listed &&
-      schema.asArray().every((term) => isPlainValue(term.referent()));
+    return listed;
```

## What was asked

```hc
.Bool [.non {((_^ .v) = <>) ? no : yes};];
.yes [.^ Bool; .v <>;];
.no [.^ Bool; .v [];];
.Side <yes, no>;
.nn (.a)^{(a = yes) ? no : yes};
.nv (.a)^{((a.v) = <>) ? no : yes};
.T <<>, []>;
; .x Side; .p T;
```

| Claim                          | Before         | After          |
| ------------------------------ | -------------- | -------------- |
| `(p = <>) ? <> : (p = [])`     | `$!.unsettled` | `<>`           |
| `(x = yes) ? <> : (x = no)`    | `$!.unsettled` | `<>`           |
| `x = (nn (nn x))`              | `$!.unsettled` | `<>`           |
| `x = (nn x)`                   | `()`           | `()`           |
| `p = <>`                       | `$!.unsettled` | `$!.unsettled` |
| `x = y`, with `y` a `Side` too | `$!.unsettled` | `$!.unsettled` |
| `(x.v) = (x.v)`                | `$!.unsettled` | `$!.unsettled` |
| `x = (nv (nv x))`              | `$!.unsettled` | `$!.unsettled` |
| `(x.non()) = (x.non())`        | `$!.unsettled` | `$!.unsettled` |
| `x = ((x.non()).non())`        | `$!.unsettled` | `$!.unsettled` |
| the `diff` claims of 11 §3     | `$!.unsettled` | `$!.unsettled` |

- **Rows 1 to 3** are what the edit earns. `nn` is the opposite, written as a
  function that compares whole values with `=`. Its claim about a built `Side`
  now settles.
- **Rows 5 and 6** are rightly unsettled: they are so of some values and not of
  others.
- **Rows 7 to 11** all read a member of `x`. Even `(x.v) = (x.v)` is unsettled.
  `nv` is `nn` with `a.v` in place of `a`, and that one change loses the answer.

## What still passed with the edit

| Check                                 | Result                                           |
| ------------------------------------- | ------------------------------------------------ |
| `lib/execute/evaluate.claims.test.ts` | 3 tests, 63 steps, all pass                      |
| `hc/hotel.hc`                         | 140 claims: 139 pass, 1 unimplemented, as before |
| `hc/contrast.hc`                      | 34 of 34                                         |
| `deno task test:doc`                  | 46 testdocs, 0 failed                            |

## What this does and does not show

- **It does not show deriving.** I did not read how the solver settled rows 1
  to 3. Before the edit it takes a name of a listed type each way (09a §2), and
  I assume it still does. That is enumeration over two values.
- **It shows the plain-value test was not load-bearing** for anything these
  checks cover.
- **It shows where the next obstacle is,** and that it is one thing: a member
  read on a name with no value. A built Contrast whose opposite compares whole
  values can be asked about today, with this edit. One whose methods live on the
  class cannot.

## Not done

- The full suite (`deno task test:all`) was not run with the edit.
- I did not try the member read. That is the next trial.
- The edit is not on this branch.
