# 24i. Ruling on question 4: the marker belongs to the name

**Author:** Claude, at Ernie's request of 2026-12-20\
**Status:** Ruling on [24a](24a-Claude-questions-on-24.md) question 4. No
interpreter change yet.

**Ernie, 2026-12-20: `frame-handle` does not come back. A marker is a property
of the name. To share a value, hold its name with `@`. All five parts below are
accepted.**

24a leaned to restoring the handle, because the No Special Cases rule (17) is
written in terms of it. Asked why the marker is not simply a property of the
name, the answer was that it can be. The handle exists only to carry the marker
past the read, after the name is gone. On master it does not even stop the leak
it was meant to stop:

| On master                                        | Answer            |
| ------------------------------------------------ | ----------------- |
| `.x_ [1]; .y x_; .x_.0 9; y`                     | `[9]`             |
| `.x_ [1]; .s [x_]; .x_.0 9; s`                   | `[[9]]`           |
| `.o_ [.v 1; .set_ {@v _;}]; @c .o_; c.set_ 9; …` | `$!.name-missing` |

## 1. The handle is not restored

`frame-handle.ts` stays out. A marker is a property of the name. The call
carries the marker of the name its receiver and its argument were reached
through, next to the receiver in the contexts array, so a mutating method writes
its receiver and a closure writes its caller's argument only when that name was
marked. `{@key 113} base_` still sets `base_.key`, and `{@key 113} fixed` still
answers `$!.not-mutable @key` (`doc/GRAMMAR.md`). This amends
[24g §4](24g-Claude-ruling-on-question-3.md#4-receiver-state-lives-on-the-handle):
receiver state is carried by the call, not by a handle.

## 2. A write is decided by the name its path starts from

`.x [1]; .x.0 9` is refused with `$!.not-mutable`, because the path starts at
the unmarked `x`. `.x_ [1]; .x_.0 9; x_` answers `[9]`. The core today answers
`$!.name-missing` and `[1]`; both are bugs to fix.

## 3. Binding a value a second time copies; holding a name shares

A value bound a second time, to another name or into an aggregate, is a copy.
`.y x_` and `.s [x_]` keep `[1]` when `x_` is later written. A value an unmarked
name holds never changes, which is a26's thesis, and nothing asks what type the
value is to decide it.

Two names for one value are spelled by holding a name: `@c .owner_` makes `c`
hold the name `owner_`. A path through `c` now follows the name it holds, so
`c.set_ 9` writes `owner_`'s value in place, and the arrow registered on it
fires. The held name's marker decides: through `@c .owner` the same write is
refused. An alias still selects when applied to a value: `o k` with `@k .x` is
still `o.x`.

Only tests relied on two marked names sharing a value: two arrow tests and the
schema re-check test in `lib/execute/evaluate.effect-boundaries.test.ts`
(`.c_ owner_`, `.a_ owner_; .b_ owner_`, `.alias_ box_`). They are rewritten
with `@`. `hc/art-dispatch-vact.hc` also shared values, but only to set up the
dispatch claims that [24h](24h-Claude-ruling-on-question-5.md) drops.

## 4. Nothing is left for a handle to carry

24a's part on what the handle carries falls away with the handle.

## 5. `$!.not-an-aggregate` is removed

As 24b found, it names the wrong condition.

## 6. The No Special Cases wording follows

The rule stands: never ask what kind of frame a value is to decide a read, a
write, a copy or a walk. Its wording in `CLAUDE.md` and `lib/frames/CLAUDE.md`
names the handle, so when the code changes it is restated in terms of the name:
a write lands in place when its path starts at a marked name and is refused
otherwise, and binding a value a second time copies it.
