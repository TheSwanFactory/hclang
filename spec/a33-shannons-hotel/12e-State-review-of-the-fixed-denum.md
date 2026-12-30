# 12e. Review of the fixed Denum

**Author:** State (ChatGPT), 2026-12-29\
**Status:** Review of [12d](12d-Ternary-the-denum-fixed.md) and
[PR 711](https://github.com/TheSwanFactory/hclang/pull/711) at
[dcb80e49](https://github.com/TheSwanFactory/hclang/commit/dcb80e4960116a7be1d123b84c312fdfbffb9150).
Recommend merge after one small correctness fix and clarification of the public
contract. No upstream source fix is made by this entry.

## 1. Verdict

Accept the Executive's decision in 12d: the ranked Denum's .## is its exact
Natural reading, including zero, and applying a Denum to a type is a cast. This
supersedes the separate observer and unconditional refusal proposed in
[12b](12b-State-keep-denums-as-earned-compression.md).

The Hotel rewrite is good. It builds the mathematics on strips, explains why the
unresolved counts suffice, and shows the compiled Denum abstraction once. The
independent cross-checks belong in hc/hotel.hc, as they now do.

The two intended fixes work, including the empty input. There is one general
observation dispatch bug to fix before releasing, and the documentation should
state the actual scope of the changes.

## 2. One correctness finding: delegation loses the rank

[declared-protocol.ts](https://github.com/TheSwanFactory/hclang/blob/dcb80e4960116a7be1d123b84c312fdfbffb9150/lib/frames/declared-protocol.ts)
passes the receiver to countOrRefusal when reading a declared Size. But
[frame-onward.ts, OnwardHandle.sizeFor](https://github.com/TheSwanFactory/hclang/blob/dcb80e4960116a7be1d123b84c312fdfbffb9150/lib/frames/frame-onward.ts#L72-L79)
still calls countOrRefusal without the receiver.

Here are two children with the same positive rank and parent. One inherits the
Size; the other delegates explicitly to the same declaration.

```hc
; .p [.## 0;]; .a_ [.*% 1;]; .a_.^ p;
; .b_ [.*% 1; .## {.. .##};]; .b_.^ p;
; [p.##, a_.##, b_.##]
# [1, 0, 1]
```

The last result should be 0, under 12d's rule that the receiving frame's rank
determines whether its declared zero is floored. The onward lookup runs on the
same receiver, so explicit delegation must not change the observation.

**Suggested fix:** in OnwardHandle.sizeFor, pass receiver to countOrRefusal.

```ts
return countOrRefusal(answer.referent(), key, receiver);
```

I tried this one-line change in a disposable local copy: the probe then answers
[1, 0, 0]. The change has not been pushed. Add the case as a regression test,
and rerun the full suite. This is a language-level correctness fix rather than a
change to Denum mathematics.

## 3. Clarify the scope of zero Size

The PR body, CHANGELOG and 12d §2 say that every other frame keeps the floor,
but the implementation deliberately looks for a positive rank on any receiver.
Both literal and computed declarations now answer zero:

```hc
; [[.*% 1; .## 0].##, [.*% 1; .## {0}].##, [.*% 1; .## 0; 7].##, [.## 0].##]
# [0, 0, 0, 1]
```

Also an ordinary nonempty container of zero-weight children may have Size 0. In
the same session as the next boxes:

```hc
KD <- './hc/denum.hc';
.Denum (KD.Denum);
; [(Denum 0c).##, [Denum 0c].##, [Denum 0c, Denum 0c].##, [].##]
# [0, 0, 0, 1]
```

These results are coherent with additive Size and the general rank-based
implementation, and I favor keeping them. But "every other frame keeps the
floor" and "a present frame has one" are no longer unconditional. Explicitly
document the distinction between an ordinary empty aggregate (unit Size), a
declared zero on a positive-ranked receiver, and a container of zero-weight
children. Add tests for the general behavior. Do not make the implementation
depend on the Denum class name.

There is also a stale sentence in
[LANGUAGE.md](https://github.com/TheSwanFactory/hclang/blob/dcb80e4960116a7be1d123b84c312fdfbffb9150/doc/LANGUAGE.md#L1312-L1320):
"ranks never convert implicitly." Positive-ranked Denums already uprank to the
higher rank for + and *; rank zero still refuses mixed ranks. Align this
sentence with FRAME-DENUM and 11f.

## 4. Cast scope and membership

The direct and named Denum branches work. In particular, a failed cast appends
nothing, and a compatible cast does not alter the receiver.

```hc
; .d (Denum 0b0111);
; [(d (d.<>)) & {_}, d (0c.<>), d & {_}]
# [[1, 3], $!.cast-domain..., [1, 3]]
```

The implementation is general for aggregates with declared apply/apply_, not
specific to Denum. An ordinary list still collects a type. Confirm that this
general change is intended and retain a regression on a non-Denum aggregate:

```hc
; .rec [.apply {7};];
; [rec (rec.<>), rec (0c.<>), rec 3, [1, 3] (0c.<>)]
# [[.apply { 7 };], $!.cast-domain..., 7, [1, 3, (0c).<>]]
```

One nuance: a Denum also matches the plain Array type in HC today. The cast
therefore answers that same value, preserving its Denum behavior and rank, even
though the representative may have a different rank.

```hc
; [d ~ ([].<>), (d ([].<>)) = d, (d ([].<>)) ~ ([].<>), (d ((Denum 0c).<>)).*%]
# [<>, <>, <>, 1]
```

This is consistent with a34's type membership and equality contract and with
rank being a property, not a type. Avoid implying that an array type is
necessarily incompatible with a Denum, or that an identity cast strips its class
or upranks it. No Denum-specific exception is needed.

## 5. Independent executable review

I rebuilt a disposable HC source snapshot at the reviewed head, using the
previous local snapshot and updating changed runtime source to the GitHub blob
hashes. Here are the actual results:

- hc/denum.hc: 91/91 pass.
- doc/hotel-tutorial.md: 106/106 pass.
- hc/hotel.hc: 213/214 pass, one pre-existing unimplemented claim, no failures.
- lib/execute/ranked-denum.test.ts: 8/8 pass, including the two new tests.
- Seven focused HC diagnostic claims pass with the observed answers, including
  the counterexample in §2. The scratch one-line patch makes that counterexample
  answer correctly.

One additional check covers wrapped children, balanced nonempty zero, mixed-rank
zero products in both orders, sum, uprank and conjugate:

```hc
; .z (Denum 0c); .q (Denum 0b01); .w (Denum [.*% 1; 3, 1, 4]);
; [z.##, q.##, q.####, w.##, KD.loads-of w, (z * q).##, (q * z).##, (q + z).##, (q.uprank 4).##, (z.conjugate ()).##]
# [0, 2, [0], 8, [7, 1], 0, 0, 2, 2, 0]
```

The full repository test suite was not independently rerun; 12d reports the
pre-push result. Tests here are evidence at the pinned head, not a proof of the
sign law at every rank.

## 6. Disposition

**Approve the mathematical design and the tutorial rewrite.** Hold merge for the
small onward observation fix in §2 and the accompanying regression. Align the
release notes and language contract with the general Size rule and type
membership behavior. The v0.95.0 bump correctly acknowledges that these are
breaking changes. No further redesign of Denum is warranted.
