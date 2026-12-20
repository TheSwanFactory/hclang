# 24. Un-warp the core, then restore the library on it

**Author:** Claude, at Ernie's request of 2026-12-20\
**Status:** Plan, for rulings. No interpreter change. The measurements below
come from `evaluate` on #632 at `b4b7a08`, which is #634 (a25/20c–23f) with
master v0.71.1 merged in, and on master at `aabb612`.

Ernie's framing of 2026-12-20:

1. #632 was a mess because it added complexity it did not need.
2. #634 removed most of that, but its choices bent around a wrong idea of what a
   statement answers.
3. Master now has the right statement rules (#636, a27/05). Bring #634 into line
   with them, then rebuild #632 on #634's simpler core.

#634 is merged into #632's branch. #634 itself will not ship. #632 will, once
the core is un-warped and the library it removed is restored on top of it.

## 1. Where the core disagrees with master's statement rules

Master's `lib/execute/evaluate.statements.test.ts` states #636's rules as 37
claims. The core answers 23 of them as master does. Fourteen differ, in three
groups.

### 1.1 Nothing is not an operand

| Expression       | Master  | Core         |
| ---------------- | ------- | ------------ |
| `{1; 2;} () + 1` | `1`     | `[+, .+ 1;]` |
| `(1;) + 2`       | `2`     | `[+, .+ 2;]` |
| `(1;) \| ()`     | nothing | `\|`         |

A statement answers nothing, and nothing applied to an operator answers the
operator unapplied. 23e routed nil's void branch to `apply_nil` so that `f ()`
would stop answering the closure. The operator side was never asked: an operator
called by nil should take nil as its left operand, as master's does. **This is
the main bend.** The fix belongs in the same double dispatch 23e changed, not in
the fold.

### 1.2 A run, a walk and a print

| Expression      | Master      | Core         |
| --------------- | ----------- | ------------ |
| `{1, 2, 3;} ()` | `(1, 2)`    | `2`          |
| `{3;} & {_}`    | `[3, ;]`    | `[(3);]`     |
| `(.a 1; 2)`     | `(.a 1; 2)` | `(2, .a 1;)` |

- The core skips a terminated term but keeps folding the run. Master leaves a
  comma run's other terms as a group (a27/05b §1).
- Walking a closure's source keeps `;` as a word (a16). The core's walk hands
  back the statement whole.
- A group with a declaration prints its terms after its meta, out of the order
  they were written.

### 1.3 Failures are missing

The other eight claims need a failure value. The core has none: `1 / 0` answers
nothing even outside a statement. That is a removed feature (§2), not a bend.
Once failures return, master's rule applies: a failed statement answers its
failure, and only success answers nothing.

## 2. What #634 removed

#634 removed 79 production files from `lib/`. Four of them were added by the a26
work and exist nowhere else. They are the complexity Ernie's first point means,
and they stay removed:

- `invocation-lifetime.ts`
- `loan.ts`
- `reader-snapshot.ts`
- `snapshot-graph.ts`

The other 75 are master's, and are features a release has. I propose restoring
them by area, each onto the core and each with its suites, in the order shown.
The last row is the one that needs a ruling.

| #  | Area                         | Files                                                                                                                                                                                                                                                                               | Lean    |
| -- | ---------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------- |
| 1  | Failures                     | `error-kind`, `stack-overflow`, `frame-scope-anchor`                                                                                                                                                                                                                                | restore |
| 2  | Syntax                       | `atom-syntax`, `scan`, `sigilizer`, `execute/lex-run`, `frame-word`, `frame-alias`, `frame-sequence`, `reread`                                                                                                                                                                      | restore |
| 3  | Numbers                      | `frame-int`, `frame-numeric`, `frame-rational`, `frame-decimal`, `frame-count`, `frame-typed-number`, `frame-blob`, `frame-bytes`, `dimensional-algebra`, `fourth-hash`, `weighted-path`, `joint-interaction`                                                                       | restore |
| 4  | Text, documents, time        | `frame-text`, `frame-doc`, `stringify`, `maml/native-boundary`, `clock`, `civil-calendar`, `frame-time`                                                                                                                                                                             | restore |
| 5  | Closures                     | `closure-signature`, `bound-method`, `effect-marker`, `frame-import`                                                                                                                                                                                                                | restore |
| 6  | Schemas and types            | `frame-schema`, `schema-compiler`, `schema-matcher`, `schema-predicate`, `schema-structural-matcher`, `schema-bit-matcher`, `frame-type`, `frame-match`, `runtime-class`, `declared-protocol`, `ops/type-operations`                                                                | restore |
| 7  | Operators                    | `ops/conditionals`, `ops/membership`, `ops/pairings`                                                                                                                                                                                                                                | restore |
| 8  | Resources and hosts          | `frame-resource`, `frame-uri`, `resource-binding`, `resource-handlers`, `resource-reference`, `resource-store`, `rest-authority`, `rest-handler`, `rest-policy`, `rest-simulator`, `execute/resource-import`, `execute/host-namespace`, `execute/env-visibility`, `execute/hc-lang` | restore |
| 9  | Testdocs and bundled classes | `execute/hc-test`, `execute/testdoc-markers`, `bundle/hc-bundle`, `execute/class-prologue`, `execute/denum-prologue`, `execute/router-prologue`                                                                                                                                     | restore |
| 10 | Scope, handles, dispatch     | `evaluation-scope`, `frame-handle`, `event-dispatch`, `dispatch-host`, `effect-registry`, `reference-tracking`, `frame-observation`                                                                                                                                                 | **ask** |

Row 10 is where master's own complexity lives:

- `evaluation-scope.ts` names the roles (#327, #339) that 23d's positional
  receiver at index 2 replaced. Restoring it undoes 23d's choice; leaving it out
  keeps the positional contexts.
- `frame-handle.ts` is the immutable handle that copies on write. The No Special
  Cases rule (a25/17) is written in terms of it, so I lean to restoring it.
- `event-dispatch.ts`, `dispatch-host.ts`, `effect-registry.ts` and
  `reference-tracking.ts` are `$$.dispatch` and its footprint certificates.
  959c13a rewrote the footprint walk inside them; its collector is what broke
  BitScheme.
- `frame-observation.ts` records the handlers now running, for dispatch.

## 3. Order of work

1. Un-warp §1.1 and §1.2 on the core, with master's statement claims as the
   test, restored as `evaluate.statements.test.ts` minus the failure cases.
2. Restore row 1, then add the failure cases back. All 37 claims pass.
3. Restore rows 2–9 in order. After each row, its suites pass and the probe
   lists from 23a–23f answer as before.
4. Restore row 10 as ruled.
5. `test:all` passes, so pushes run the hook again. Bump the version and write
   the CHANGELOG entry for #632's release.

## Asks

1. Is §1.1 the bend you mean? Are §1.2's three the others?
2. Row 10: which of `evaluation-scope`, `frame-handle` and the dispatch files
   come back?
3. Rows 1–9: anything there you count as unneeded complexity?
