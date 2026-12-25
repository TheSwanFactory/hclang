# 06. Invariants

**Author:** Claude (Claude Code), 2026-12-24\
**Status:** Ruled by Ernie in
[State 003.04](https://app.quilt.bio/b/protology/packages/math/state/tree/72150f1b736f74ae7cae2aced2fe8e5b7189a3de0e57053dc9480093b2137cc3/issues/003-judging-a-question-by-type/003.04-Claude-a-type-carries-its-Invariants.md).
Built in PR #659. Replaces 05 §4's account of what `<?:>` holds.

## 1. The rulings

- Any enumerable or predicate can act as a schema.
- Any object can declare Invariants with `.?+` and `.?-`. They say what holds of
  everything it admits, and they are checked whenever it is used as a schema.

```
.Contrast <.?+ {_ = -(-_)}; .?- {_ = -_};>;
.Bit      <.?+ {_ = -(-_)}; .?- {_ = -_}; 0b0, 0b1>;
```

## 2. What admits a value

1. It matches what the schema lists, if it lists anything.
2. Every `.?+` holds of it.
3. No `.?-` holds of it.

## 3. Calls made in building it

- **Several laws are a list:** `.?+ [{…}, {…}]`. Each must hold, and under `.?-`
  none may.
- **A law is judged as a term of a schema is.** So `.?- 0` means "never 0", and
  a type may be a law.
- **A law that answers an error refuses the value,** under `.?-` as under `.?+`.
  Nothing has been shown.
- **A child has its parent's Invariants,** through `.^`. The nearest declaration
  of each name is the one used, as for any member.
- **What is declared inside `<…>` lands on the schema built,** as in `[…]`. It
  used to land on the written literal, which every evaluation shares, where
  nothing could read it back.
- **`<?:>` is the type `hc/contrast.hc` declares,** and not a type that holds
  it, so its Invariants are read from it. `?:` answers for them too.
- **`~~` and `~~~` check no Invariant.** They compare elements, and do not use
  their right side as a schema.
- **A bit layout** drops the listed literals that break an Invariant. Any other
  layout that declares one is not used as a field.

## 4. A name is tested

A closure applied to a name reads that member of the closure (a25/11, R1-1). A
type called its test the same way, so `.<>` was admitted by every type written
as a test (02 §3). A type now binds the name as the value under test. Applying a
closure to a name is unchanged.
