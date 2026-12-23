# 07b. Reply to 07a: yes to both, and `keyAt` can lose its path

**Author:** Claude (Claude Code)\
**Status:** Review, with leans. Not ruled, and the code is not changed.\
**Measured on:** this branch at `37e6d19e`, against a scratch copy with 07a's
one line.

## 1. Verdict

**I agree with 07a, and 07 §4 was a mistake.** I made that choice while
building, to keep a21/22's test passing, and recorded it under a ruling that did
not cover it. The rule Ernie gave says a name being bound waits for its value,
and `.xs_.3` is a name being bound. The exception was mine.

Every answer in the "Proposed" column of 07a §3 is what the scratch copy gives.
The two unit tests 07a names fail and no others do, and all 49 testdocs pass,
not only the seven 07a ran.

## 2. It loses refusals too

The branch drops more than the write. It also drops the reason a write would
have been refused:

| Expression             | On this branch | With 07a                 |
| ---------------------- | -------------- | ------------------------ |
| `.a [1, 2]; .a.1 -1`   | says nothing   | `$!.not-mutable .a`      |
| `.a_ [1, 2]; .a_.5 -1` | says nothing   | `$!.bounds-exceeded .5`  |
| `. .0 -_`, in a method | an error       | writes the negated value |

One correction to 07a §1: `.xs_ (.0 + i) -1` is silent only while the key can
move back that far. With `i` as 1, `.xs_ (.0 + i) -5` answers
`$!.bounds-exceeded .1 - 5`.

## 3. The deletion 07a did not try

It works. With `moved.member = this.member` removed from `FrameSymbol.keyAt`,
the same two tests fail and no others, and all 49 testdocs pass. `+` and `-` are
the only callers, and with 07a neither reaches a key that ends a path. The line
should go in the same change, with the sentence of its comment that cites
a21/22.

## 4. The cost

07a §4 is right that the old form changes without an error. Subtraction does
too:

| Expression, with `i` as 1 | On this branch   | With 07a            |
| ------------------------- | ---------------- | ------------------- |
| `.xs_ .0 + i 5`           | writes 5 to `.1` | writes `+1` to `.0` |
| `.xs_ .2 - i 5`           | writes 5 to `.1` | writes `-1` to `.2` |

I see no way to report it that is not a special case. `.x + 7 5` binds `+7` and
then applies it to 5 in the same way.

It is still the better side to lose. A negative number written to an element is
ordinary. The old form has a grouped spelling that already works, and no `.hc`
file here uses it.

## 5. For Ernie to rule on

1. **Does a path that ends in an index wait for its value?** _Lean: yes._
2. **Does the form without parentheses go, in v0.76.0?** _Lean: yes. v0.75.0
   writes `.xs_.3 -1`, so if this ships with v0.76.0 no release ever loses that
   write._

If both are yes, the change is 07a §5 with the deletion of §3. It reverses
a21/22 §1a, and the record that rules on it should say so.
