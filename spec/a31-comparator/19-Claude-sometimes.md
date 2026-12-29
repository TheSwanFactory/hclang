# 19. Sometimes

**Author:** Claude (Claude Code; Agent ID Vact), 2026-12-28\
**Status:** Ruled by Ernie on 2026-12-28, and built in
[#702](https://github.com/TheSwanFactory/hclang/pull/702). It changes the last
answer in [18](18-Claude-the-0.90-cleanup.md) §5, and narrows §4.

## 1. One answer meant two things

By 18, `$!.unsettled` was the answer whenever a claim was neither always nor
never so. That covered two different findings:

- the claim is so of some values and not of others;
- HC has no rule that decides it.

The first is knowledge and the second is the lack of it. A reader could not tell
which one they had.

## 2. The answers of `?~`

| Answer                                | Means                               |
| ------------------------------------- | ----------------------------------- |
| `<>`                                  | it always holds                     |
| `()`                                  | it never holds                      |
| `$!.sometimes`, the claim, 2 examples | it holds of some values, not others |
| `$!.unsettled` and the claim          | HC cannot tell                      |

The errors in 18 §5 for what is not a claim are unchanged.

```hc
; {x = 0b0} ?~ (.x <0b0, 0b1>)
# $!.sometimes { x = 0b0 } <> (.x 0b0) () (.x 0b1)
; {(x + 1) = (1 + x)} ?~ (.x <0, 1>)
# $!.unsettled { (x + 1) = (1 + x) }
```

After `<>` is a value for each name for which the claim holds. After `()` is a
value for each name for which it does not. They are written as the list after
`?~` is, with values where that has schemas.

`$!.sometimes` is an error, so nothing takes it for a yes.

What a constructor makes prints as everything it can do, which is long and tells
two of them apart badly. So an example gives the call that makes it:
`(Contrast [])`. The constructor is called by the name that holds it where it
was written, or written whole when no name does.

## 3. An example is a value

HC calls the claim on real values and reports what the calls answered. It does
not report a case the solver left open. Such a case is one in which HC found no
contradiction, and it may still be impossible.

**Values that agree show nothing.** The second claim above holds of 0 and of 1,
and those are all the values its schema has. It is still `$!.unsettled`. HC
derives "always" and never counts up to it.

The values tried are:

- those a schema lists;
- for `<^C>`, what `C` makes when it is given such values;
- for `<[T]>`, `[]` and then lists of up to three;
- a few plain values, when a schema lists none or a name has none.

The simplest are tried first, so the examples are small. A value for which the
claim errors is passed over, since the claim is not about it.

The search is bounded, so it may miss an example that exists. `$!.unsettled`
then says that HC cannot tell, which is so.

A claim may be called many times here. It therefore writes nothing that was
there before the call, uses no resource, and asks no other claim. One that would
is `$!.unsettled`.

## 4. A list in `<[T]>` has only elements

The review of #702 found that `<[<0, 1>]>` admitted `[.foo 1; 0]`. Mapping that
list drops `.foo`, so `(v & {_}) = v` is `()` for it. But `{(s & {_}) = s}` was
`<>` for every `s` of that schema, which was false.

`<[T]>` now refuses a list with members or a parent of its own. That is an
object, and more than its elements. What a claim says of a `<[T]>` is then said
of every list the schema admits. Bits remain the exception that 18 §5 states.

The review also found that a list of what a constructor makes from a list,
`<[^Box]>` with `.Box (.items <[<0, 1>]>)^{…}`, raised an error of the host. It
is a list of lists, and is unsettled as 18 §5 says of those.
