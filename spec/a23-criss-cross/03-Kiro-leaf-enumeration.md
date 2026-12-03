# 03. Leaf Enumeration: The `&&&` Conjecture

**Author:** Kiro, recording Ernie's conjecture.\
**Status:** Open. Measures the conjecture against v0.63.0 and lists what must be
decided before it can be built.\
**Answers:** [01](01-Ernie-cart-zip-design-pattern-tests.md) and
[02](02-Ernie-native-cart-zip.md).

## Conjecture

> The missing primitive is `&&&`, to enumerate over leaf elements.

## What exists

Every enumerating operator stops at a fixed depth. Measured at `eb11ad11`:

```hc
; [1, [2, 3]] & {_}
# [1, [2, 3]]
; [1, [2, 3]] && {_}
# [[.0, 1], [.1, [2, 3]]]
; [[1, 2], [3, [4]]] &| {_}
# [1, 2, 3, [4]]
; [1, [2, 3]] * [10, 20]
# [[1, 10], [1, 20], [[2, 3], 10], [[2, 3], 20]]
; [1, [2, 3]] |&| [10, [20, 30]]
# [[1, 10], [[2, 3], [20, 30]]]
```

- `&` visits immediate children.
- `&&` visits immediate address and value pairs, named properties included:
  `[.a 1; 2] && {_}` gives `[[.a, 1], [.0, 2]]`.
- `&|` splices exactly one level, so `[4]` survives above.
- `*` and `|&|` pair immediate elements as whole values. Record 02 says so on
  purpose, and names FOIST 13's Foliation, a Cartesian product of terminal leaf
  paths, as the operation they are not. FOIST 19a retired Foliation in v0.54.0
  (`doc/FRAME-DENUM.md`, `hc/constructed-state.hc`), so nothing public reaches
  leaves now.

`&&&` already lexes as one operator and nothing binds it:

```hc
; [1, [2, 3]] &&& {_}
# $!.name-missing “$:FrameArray.139.&&&”;
```

`|||` is unbound the same way.

## Prior meanings of `&&&`

Two older documents give `&&&` a different meaning:

- `doc/BitScheme.md:137` says `&` and `|` run over elements, `&&` and `||` over
  properties, and `&&&` and `|||` over both.
- The 2017 paper's operator table (`doc/onward2017/hc-paper-enp.mdk:630`, copied
  into `hc/white-paper.hc:750`) lists `&`, `&&` and `&&&` as the Fold tier and
  `|`, `||` and `|||` as Map, the reverse of today's roles.

Today's `&&` already visits both elements and properties, so the BitScheme
meaning has no remaining job. Reusing `&&&` for leaves contradicts both
documents, and they need a note or an edit if it ships.

## Why it would fill a gap

With `&&&`, the operators form a ladder: `&` visits children, `&&` visits
addressed children, and `&&&` visits leaves. Leaf Cart and leaf Zip then come
from the existing operators without new pairing rules:
`(A &&& {_}) * (B &&& {_})` and `(A &&& {_}) |&| (B &&& {_})`. Cart and Zip stay
immediate, as record 02 defines them.

Record 01's principle is that Cart, Zip and Flop need no new evaluator
primitive. The conjecture locates the one place where a primitive is needed:
depth. Whether a recursive closure in HC can already walk to the leaves is not
measured here. If one can, `&&&` is a convenience rather than a missing
primitive, and the conjecture should say which it claims.

## Questions to decide

1. **What is a leaf?** Candidates:
   - Any value whose `elements()` is not an aggregate. Record 02 notes that a
     non-aggregate counts as one positional element.
   - The empty array `[]`, which could be a leaf or contribute nothing.
     `[[], [1]] & {_}` keeps `[]` today.
   - A closure, which could be a leaf or be descended into. Its `elements()` are
     its code atoms (record 02).
   - A string or bytestring, which could be a leaf or a sequence of characters
     or bytes.
   - A Denum, which v0.63.0 makes an array of its loads.
2. **What does the body receive?** It could get the leaf value, as `&` gives
   values, or a path and value pair, as `&&` gives addresses. Foliation needed
   paths to rebuild a tree. v0.63.0 gave paths a meaning in names
   ([a21 records 18 to 21](../a21-hc-ergonomics/README.md)). Whether a leaf's
   path is one of those paths is open.
3. **What shape is the result?** It could be a flat sequence, as `&|` gives, or
   the input tree with each leaf replaced, as a structure-preserving map gives.
   These are different operators. The conjecture's "enumerate" suggests flat.
4. **Are named properties leaves?** `&` skips them, `&&` includes them, and
   records 01 and 02 both leave named properties out of Cart and Zip.
5. **What is the order?** Depth-first and left to right is the natural choice
   for a flat result. Nothing yet requires it.
6. **Is there a `|||`?** A leaf reduce would match today's `|` and `||`. The
   conjecture names only `&&&`.
7. **Does it settle #498?** Probably not by itself. Leaf Zip of two trees with
   different leaf counts still needs record 01's choice of truncation, refusal
   or explicit missing values, which `|&|` currently answers by truncating.
