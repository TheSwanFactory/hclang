# 14. Conjecture: an unset name answers a promise

**Author:** Claude (Claude Code; Agent ID Vact), 2026-12-27\
**Status:** Ernie's conjecture, written up by Claude. §1 is his words. §3 and §5
are measured. The rest is Claude's reading. Nothing is built or ruled.

## 1. Ernie's words

Of the question that [13](13-Claude-step-two-tried.md) ended on, whether HC can
read `x.v` or call `x.non()` when `x` has a type and no value:

> Read, yes. Call, not successfully. But we can trace it with sufficiently
> self-aware error...

Then:

> Conjecture: evaluating a symbol that is typed but has no value returns a
> promise

## 2. What it means

`.x Side;` then `x` does not fail. It answers a value that stands for "a `Side`,
not yet known". An operation on a promise does not fail either. It answers a new
promise that remembers what was asked.

| Code              | Today              | Under the conjecture                  |
| ----------------- | ------------------ | ------------------------------------- |
| `x`               | `$!.name-unset .x` | a promise: `x`, a `Side`              |
| `x.v`             | `$!.name-unset .x` | a promise: `.v` of that               |
| `x.non()`         | `$!.name-unset .x` | a promise: `non` of that              |
| `(x.non()).non()` | `$!.name-unset .x` | a promise: `non` of `non` of that     |
| `x = x`           | `$!.name-unset .x` | a promise: that, compared with itself |

**The promise is the trace.** It carries the name, the type, and what is
pending. That is the self-awareness the error lacks: today six different
attempts answer one identical error, which names the name and nothing else.

So a name with a type and no value needs no second kind of evaluation. Ordinary
evaluation runs, and what it answers is enough to reason from. `?:` becomes the
operator that reads a promise.

## 3. The promise is already there

One line raises the error, in `lib/frames/frame-symbol.ts`:

```ts
return inquiry()?.standsFor(unset.owner, this.data, unset.schema) ??
  Frame.error(`$!.name-unset .${this.data}`);
```

While a claim is asked, a typed and unset name answers a stand-in for anything
of its type (08). Otherwise it answers the error. **The conjecture drops the
"while a claim is asked".**

The stand-in and the terms built on it are the solver's own, in
`lib/frames/claim*.ts`. They are private to `?:`, and a member read was never
taught to them, which is where 13 stopped.

Reading through the type does work today, as Ernie says:

```hc
; Side & {_.v}
# [<>, []]
; Side & {_.non()}
# [no, yes]
```

## 4. What it explains

- **The Frame on the right of `?:`** ([12](12-Claude-hc-vacts.md) §2, and State
  003.07). `[.a yes]` gives a value, and the observation runs. `[.a Side]`
  leaves a promise, and `?:` asks what holds of it however it resolves. One
  observation, different Frames, and no rule added.
- **Where a split comes from.** `p ? a : b` on a promise cannot choose, so it
  answers a promise that holds both branches. The split is on the test the code
  makes. It is not on the values the type lists. That is deriving as against
  enumerating (12, appendix 2).
- **Why a signature matters.** A promise of `x.non()` needs to know what comes
  back. What the method declares is where that would come from.
- **Member reads and method calls** stop being a gap. Every operation on a
  promise leaves its mark the same way.

## 5. What rests on `$!.name-unset` today

Everything that raises, reads or expects it:

| Where       | Count              | What it is                         |
| ----------- | ------------------ | ---------------------------------- |
| Interpreter | 1 line             | where it is raised (§3)            |
| `hc/` files | 2 lines            | `contrast.hc`, `hotel.hc`          |
| `doc/`      | 3 lines            | `LANGUAGE.md`, `hotel-tutorial.md` |
| Tests       | 8 lines in 2 files | each asserts the text of the error |

No program branches on it and nothing catches it to do work. Every use shows, or
tests, that a name declared and unset is not a name never declared (04). A
promise keeps that distinction: one answers a value, and the other answers
`$!.name-missing`.

## Appendix: not known

1. **A name with no type.** It has nothing to promise. Whether it stays an error
   is not said.
2. **Effects.** If code under a promise writes, did the write happen? 08a ruled
   on this for a claim.
3. **When a promise resolves.** If `x` is given a value later, whether a promise
   already built from it resolves, or stays as it was made.
4. **What a promise prints as,** and what `=` between two promises answers
   outside `?:`.
5. **The trace or the error.** Ernie first spoke of a "self-aware error", then
   of a promise. Whether these are one thing is not said.
6. **How much of the solver this replaces.** It builds the same trace privately.
   I have not measured what would be left of it.
7. **Whether it can be built** is not known. The line in §3 suggests the first
   step is small. What follows it is not.
