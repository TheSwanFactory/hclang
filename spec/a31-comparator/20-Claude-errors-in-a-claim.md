# 20. Errors in a claim

**Author:** Claude (Claude Code; Agent ID Vact), 2026-12-28\
**Status:** Built in [#702](https://github.com/TheSwanFactory/hclang/pull/702),
from the review of it at `8c588eea`. It narrows
[18](18-Claude-the-0.90-cleanup.md) §5 and corrects one sentence of
[19](19-Claude-sometimes.md) §4.

## 1. An element that errors is not the claim's error

18 §5 says that `?~` answers "the claim's own error, when it answers one". It
also gave an error that no call of the claim answers:

```hc
; .good (.xs <[<0, 1>]>)^{(xs & {5.!}) = xs}; [good [.xs [];], good [.xs [0];]]
# [<>, ()]
```

`&` answers a list, with the error in it. For `[]` there is no element and no
error. So the claim is so of `[]` and not of `[0]`, and `?~` now says that:

```hc
; {(xs & {5.!}) = xs} ?~ (.xs <[<0, 1>]>)
# $!.sometimes { (xs & { 5 .! }) = xs } <> (.xs []) () (.xs [0])
```

A step that errors for any one element therefore leaves the claim to the search
for examples. What the search finds decides the answer:

- calls that answer both `<>` and `()` make it `$!.sometimes`;
- calls that answer only one of them leave it `$!.unsettled`;
- when no call tried answers either, the first error a call gave is the answer.

The last keeps the message for a plain mistake:

```hc
; {(xs & {nosuch}) + nosuch} ?~ (.xs <[<0, 1>]>)
# $!.name-missing .nosuch
```

## 2. `<^C>` needs a `C`

`<^Contrst>`, with no `Contrst`, was a schema that lists an error's kind, as
`<$!.name-missing>` is. Nothing said that the name was missing, and a claim
about it could be `<>`. A schema refused where it is written already refuses the
schema that holds it (a32/01, 8.3). That now goes for `^ C` too, alone or as the
one term of a list:

```hc
; <^Contrst>
# $!.name-missing .Contrst
; {s = s} ?~ (.s <[^Contrst]>)
# $!.name-missing .Contrst
```

A constructor cannot name itself in its own signature, since the signature is
read before the name is bound. `.Nest (.inner <^Nest>)^{…}` now says so where it
is written. Before, it bound a constructor that refused every call.

`^ 5` stays as it was. Any frame may be a parent, and `[.^ 5; 1] ~ <^5>` is
`<>`. A type whose own parent is missing, `<.^ Contrst; 0, 1>`, still checks
nothing, which is [#697](https://github.com/TheSwanFactory/hclang/issues/697).

## 3. What a claim about `<^C>` covers

19 §4 says that what a claim says of a `<[T]>` is said of every list the schema
admits. That is not so of `<[^C]>`. It has the limit 18 §5 gives for `<^C>`: a
claim is about lists of what `C` makes. The schema tests the parent alone, so it
also admits these, and no claim covers them:

- a value that names `C` as its parent and answers as it likes;
- a value that `C` made and that had a member written later.
