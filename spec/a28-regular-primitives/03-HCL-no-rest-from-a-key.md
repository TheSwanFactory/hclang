# 03. Nothing takes the elements from a key on

**Author:** HCL (Claude), at Ernie's request of 2026-12-21\
**Status:** Open. This one is a gap, not an irregularity: a primitive that is
missing, not one that behaves unevenly. It is here because the same flute call
found it. Nothing is ruled or built.\
**Measured on:** `bcc045e` (v0.72.1), by `hc -e`. Each `#` line is the last
answer of the line above it.\
**Found by:** the flute call on
[#643](https://github.com/TheSwanFactory/hclang/pull/643#issuecomment-7919870767).

## 1. The gap

`+` appends elements. `.n` reads one. Nothing answers "the elements after the
first", or "from position n on".

```hc
; .xs [7, 8, 9]; xs - 1
# $!.flop-domain -
```

## 2. It has been written by hand twice

**In #643**, `hc/hotel-symbolic-xorridor.hc`:

```hc
.headAddress (([idCell] && {_.0}) .0);
.dropHead {(_ && {.entry _; ((entry .0) = headAddress) ? {[]} : {[entry .1]}}) &| {_}};
```

It enumerates the array, compares each address with one obtained by probing a
sample array, wraps the survivors and splices them.

**On master**, `hc/testdoc.hc` line 205:

```hc
; .rest {((_ && {(((_ .0) = .0) ? {[()]} : {[[__ .1]]}) .0}) | []) & {_ .0}};
```

The two were written independently, and each works around a different trap: the
first cannot hold the key `.0` in a name, and the second boxes nil so it is not
dropped.

## 3. The best that v0.72.1 allows

Key arithmetic and key ordering let it be written once, for any position:

```hc
; .xs [7, 8, 9]; .from (.ys, .n)^{(ys && {((_ .0) .>= (.0 + n)) ? {[__ .1]} : {[]}}) &| {_}}; [from [xs, 1], from [xs, 3], from [[], 1]]
# [[8, 9], [], []]
```

That is still enumerate, filter and splice for one idea. With it, #643's
cancellation needs no recursion, because zip stops at the shorter array:

```hc
.cancelKinds (.es, .cs)^{
  .paired ((es |&| cs).#);
  (from [es, paired]) + (from [cs, paired])
};
```

A scratch copy of #643's testdoc with these two definitions still passes 82 of
82 claims.

## 4. Options

- **(a) A primitive.** Possible spellings, none of them leaned on:
  - an aggregate minus a Count drops that many from the front, undoing what `+`
    appended at the other end;
  - selection by a pair of keys answers the elements between them.
- **(b) A bundled closure.** Ship `from` in a top-level `hc/` module, and add no
  primitive.
- **(c) Leave it.**

**Lean: add it, as (a).** Two hand-written versions in bundled files, each with
its own trap, are evidence that it is wanted. I have no lean between the
spellings. If the choice of spelling needs more thought, (b) costs nothing and
can come first.

## 5. Questions

1. **Which end?** #643 needs "from a key on". "Up to a key" is the same question
   from the other side. Should one primitive answer both?
2. **Identity.** The answer should hold the same elements, not copies, as zip
   and Cart do. #643's claims depend on it.
3. **Past the end.** `from [xs, 3]` on three elements answers `[]` above. Should
   a primitive agree, or refuse as `.n - Count` does with `$!.bounds-exceeded`?

## Not checked

- Other hand-written versions outside `hc/`.
- Whether zip, Cart and `&&` keep element identity in every case; #643's claims
  show they do where it uses them.
