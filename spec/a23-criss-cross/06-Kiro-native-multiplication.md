# 06. Native Multiplication: Criss and Cross

**Author:** Kiro, recording Ernie's conjecture and answers.\
**Status:** Open. States the conjecture, records Ernie's answers to the open
questions of record 03, and lists what the conjecture must decide.\
**Answers:** [03](03-Kiro-leaf-enumeration.md) and
[05](05-Kiro-two-kinds-of-leaf.md).

## Conjecture

> To get true native multiplication, we need three things:
>
> - unary `&&&` and/or `|||` for leaf iteration;
> - binary `|&|` "criss" and `&|&` "cross" as the zip and Cartesian
>   constructions, on leaves, not children;
> - `.##` as the linear multiplication, and new Cayley–Dickson observables for
>   higher dimensions, across both criss and cross.

## Answers to record 03

- **Question 2, what the body receives.** The leaf alone. `&&&` is unary: it
  walks one value, and each leaf already answers its weight as `.##`, so the
  entry needs neither a weight nor a path. A path would only matter to rebuild a
  tree.
- **Question 3, the result.** A flat list, the natural shape for an iterator.
- **Question 6, a leaf reduce.** Yes, `|||`.

## Criss and cross

The conjecture names the folder. `|&|` is criss, a Zip, and `&|&` is cross, a
Cartesian product. Both pair the leaves `&&&` visits, not immediate children:

- `A |&| B` pairs the i-th leaf of `A` with the i-th leaf of `B`.
- `A &|& B` pairs every leaf of `A` with every leaf of `B`.

Today both operators mean something else. `|&|` zips immediate children (record
02, `hc/native-cart-zip.hc`). `&|&` is FOIST 19a's KD multiplication: it answers
a Denum, not a Frame (`doc/FRAME-DENUM.md` §4, `hc/foist-19a.hc`). Both changes
break existing claims.

## `.##` as the linear multiplication

If a pair of leaves weighs the product of their weights, `.##` multiplies:

- `(A &|& B).##` is `A.## × B.##`.
- `(A |&| B).##` is the sum of `aᵢ.## × bᵢ.##`, an inner product.

Measured at `eb11ad11`, today's `&|&` already has the cross's size.
`[1, [2, 3]]` weighs 6 and `[10, 20]` weighs 30. Their KD product is
`[.# 4; 110, 70]`, whose loads total 180, or 6 × 30. Its Count, 4, is the
product of the counts. Cart `*` has the same count, but its `.##` is 72. That is
the sum of its pairs' sizes, because a list `[a, b]` weighs `a.## + b.##`.

Record 05's ruling 2 already supplies a pair that weighs the product. An
aggregate that declares `.##` is one weighted leaf, so a pair can be
`[.## w; a, b]` with `w` the product. This works today:
`[[.## 30; 5, 6], [.## 12; 2, 6]].##` is 42, and `[.## 30; 5, 6] & {_}` is
`[5, 6]`. It is also the shape Ernie first suggested for an entry, without the
path.

## Higher dimensions

`.###` and `.####` are the Cayley–Dickson observables today. `.###` reads a
Denum whose loads are the sizes of the immediate children, and `.####` reads KD
coordinates from it. The conjecture moves KD multiplication from the `&|&`
operator into observables of the criss and cross constructions. The natural law
is that an observable of `A &|& B` equals the KD product of the same observable
of `A` and `B`.

## To decide

Each item is a question for Ernie, with the candidate answers it knows of.

1. **Pair weight.** Is a criss or cross pair `[.## w; a, b]`, with `w` the
   product of the leaves' weights? Or is it an ordinary list `[a, b]`, with the
   product read only by an observable?
2. **Shape of cross.** Is `A &|& B` a flat list of pairs, or `A` with each leaf
   replaced by its pairings, as Foliation built a tree? A flat list has no
   immediate children for `.###` to read loads from.
3. **Unequal leaf counts in criss.** When `A` and `B` have different numbers of
   leaves, does `A |&| B` truncate, refuse, or fill in missing values? This is
   #498's question at leaf level.
4. **Today's observables.** Must `(A &|& B).###` equal today's KD product
   `A &|& B` exactly, or only in total weight? An exact match requires the cross
   to arrange its leaves so that its loads land where the signed XOR of
   positions puts them. Nothing checks this yet.
5. **New observables.** Which new Cayley–Dickson observables does the conjecture
   need, what does each read, and what are they called? Do criss and cross share
   them? Today four hashes are the limit: `.#####` lexes as one unbound name
   (`doc/GRAMMAR.md:201`).
6. **Cart `*`.** Does `*` keep pairing immediate children, or does cross replace
   it?
7. **`&&&` and `|||`.** The conjecture says "and/or". Are both needed, or only
   one, and which?
8. **Today's operators.** Do `|&|` and `&|&` change meaning in one breaking
   release, or do criss and cross land first under new spellings? Either way
   `hc/native-cart-zip.hc` and `hc/foist-19a.hc` assert the current meanings,
   and `lib/frames/kd-signed-xor.ts` computes the KD product that question 4
   would move into an observable.
