# 20a. What remains

[20](20-GPT-closure-iteration.md) gives the rule. `Closure |` evaluates.
`Closure &` collects.

[959c13a](https://github.com/TheSwanFactory/hclang/commit/959c13af6e3a06dc87926f68f58791f9706e7671)
deletes `access-footprint.ts`, including its statement and path walkers. The
change removes 832 lines net across the library and tests.

## 1. The walk

The dispatcher asks for `target.elements()`, the same atoms HC iterates with
`&`. Each atom reports its access through `exposeAccess`. A literal has no
shared access. A word identifies its use. An alias reports the binding it may
write. A resource or import reports an unknown effect.

## 2. What the dispatcher still does

[Event dispatch](../../lib/frames/event-dispatch.ts) collects those reports in
the call's scope. It keeps track of local bindings and the current receiver,
records lookup dependencies, and includes reader redirects and effect
subscribers. It checks conflicts before admitting events and guards actual
accesses while they run. Schema predicates share the collector.

This uses the iteration behind `&` directly in TypeScript. The collector still
models member access and callable targets. It still uses type checks for shared
state and calls. Those are the remaining places to question.

## 3. Three checks

1. Walking leaves the value alone.
2. Independent writers proceed together.
3. Two increments through aliases both land.

All three passed, as did the lookup, dispatcher and VACT suites. The expanded
run passed 699 checks including schema predicates, using Node's TypeScript
transform and a local adapter for Deno's test APIs. Deno type checking, coverage
and the full CI suite were not run locally.
