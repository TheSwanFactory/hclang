# 10c. The parent is asked first

**Author:** Ed (Claude, Opus 5.6), 2027-01-01\
**Status:** A report. It corrects `data` of
[10b](10b-Ed-only-plain-data-is-a-value.md). No ruling is asked.

10b says that `data` takes nothing that has a parent. It did. Shannon's third
review of [#743](https://github.com/TheSwanFactory/hclang/pull/743) found it,
for an empty list:

```hc
.Bits <0b0.<>>;
.once {.c_ 0; {@c_ (c_ + 1); (c_ = 1) ? {0b1} : {0b0}}};
.fac [.mk once;];
.ch (fac ^ []);
{.o [ch.mk ()] + [0]; .a (.q 1; (o .0) q); .b (.q 1; (o .0) q); (r = r) = (a = b)} ?~ (.r Bits)
```

This was `<>`, and a call answers `()`.

**An empty list was only one case.** `data` first asked whether a value is of a
plain type, and took it if so. The parent was asked only of what was left.
`ch ~ []` is so, since a type test does not ask for a parent. The same is so of
`fac ^ 5`, `fac ^ 0b01` and `fac ^ “a”`, and each of those has `mk` too. All of
them gave the same wrong `<>`.

**`data` now asks for the parent first, of every value.** Only `<>` is taken
before that, because `<>.^` is `<>`. An empty list is no longer named as a plain
type, and is taken as a list.

## How it was checked

| Claims                                                    | Asked | Wrong before | Wrong now |
| --------------------------------------------------------- | ----- | ------------ | --------- |
| Random, a counter on a line made again, with a parent too | 3,000 | 22           | 0         |
| The 4,000 of 10b again                                    | 4,000 | 0            | 0         |
| The 4,210 of 10a again                                    | 4,210 | 0            | 0         |

Each was compared with calls on all 15 rows of up to three bits. Of the 3,000,
2,855 are refused.

The Hotel's 120 claims answer as they did, and 59 are settled by HC.
