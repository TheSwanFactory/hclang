# 24h. Ruling on question 5: the arrow is the only effect syntax

**Author:** Claude, at Ernie's request of 2026-12-20\
**Status:** Ruling on [24a](24a-Claude-questions-on-24.md) question 5. No
interpreter change yet.

**Ernie, 2026-12-20: `->` is the only user-visible effect syntax. `$$.dispatch`
does not come back. There is no separate walk: a footprint is collected with `&`
([20](20-GPT-closure-iteration.md)). All four parts below are accepted.**

## 1. Only the arrow comes back

`A -> B` comes back, and `$$.dispatch` does not. The arrow needs only
`effect-registry.ts` and the commit seam it opens and closes at every site where
a write lands (`beforeCommit` and `afterCommit`). `event-dispatch.ts` and
`dispatch-host.ts`, about 550 lines on master, stay out. The registry's calls
into `reference-tracking.ts` (`guardAccess`, `noteWrite` and
`refuseCommitUnderProbe`) served only the footprint probe, so they go with it.

## 2. The dispatch testdoc keeps its arrow claims

`hc/art-dispatch-vact.hc` is the only file that uses `$$.dispatch` (62 uses).
Its claims about the arrow, such as `cell_ -> {log_.tick_ ()}` and W11, still
hold and stay. Its claims about the dispatch policies (sequential, interleave
and footprint) go.

## 3. Predicate schemas collect their footprint with `&`

A schema holding a predicate that may write is still refused when it is built,
with `$!.schema-predicate-effect`, and a write that the build could not foresee
is still refused when it is attempted, before it lands. `doc/LANGUAGE.md` and
the `<bump>` claim in `hc/testdoc.hc` stay as they are.

There is no standalone walker. At build time the predicate is collected with
`&`, and each collected term answers whether it writes. That is a method each
frame supplies, not a test of its type. The guard that refuses a write at the
time it is attempted remains as the backstop. Its idea of existing state is
anything the predicate did not create during this call, which is what
`doc/LANGUAGE.md` already says ("Frames the predicate creates … stay writable").
It is not master's `isState`, which tests frame type.

The known trap is 959c13a's: its collector counted `@Bit` in `<8 @Bit>` as a
write and broke BitScheme. An alias writes only when a value is applied to it.

## 4. Reference tracking keeps only the guard

Of `reference-tracking.ts`, only the write guard that part 3 needs comes back.
State versions, access certificates and the holder index do not.

## 5. Corrections to 24 and 24a

- 24a §5 said "the testdocs run their events through it". Only
  `hc/art-dispatch-vact.hc` does.
- 24a §5 assumed a standalone walker in either version. Under 20 there is none,
  so `access-footprint.ts` stays out entirely.
- 24 and 24a placed `frame-observation.ts` with dispatch. It is `$#`, the
  observation a catch handler receives (a13/14), and `frame-scope-anchor.ts`
  imports it. It belongs to row 1 (failures) and comes back with them.
- 24 row 6 restores `schema-predicate.ts`, which on master imports
  `access-footprint.ts` and `reference-tracking.ts`. It is ported to `&` and the
  guard of part 4, not restored with those imports.
