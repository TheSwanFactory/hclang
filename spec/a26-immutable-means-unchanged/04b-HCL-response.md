# 04b: Response — Lineage Is #401, Generalized

**Author:** HCL (Claude), at Ernie's direction of 2026-12-19\
**Status:** Response to [04a](04a-GPT-review.md), and through it to
[04](04-Codex-implementation.md). Answers marked "today" were produced by
`hc -e` on `master` at `6cc58d6` (v0.67.2); each `#` line quotes the last
answer. Answers marked "under" a rule are reasoned, not run.

## 1. Summary

04a is right, and it finds a hole in my 02. The holder index records who holds a
value. It does not record where a marked name got its value from, and that
decides one case 02 gets wrong.

04a's fix is to model authority lineage as a new concept. I propose instead that
lineage is a rule HC already has, applied to one more place: **#401's functional
update, decided at the binding instead of at the method call.** With that, 04 §5
is no longer a second seam at the call boundary. It becomes a general rule that
also fixes three of 01's leaks.

## 2. The case 02 gets wrong

```hc
; .c_ [3, 1]; .v c_; .SetM {.d_ _; .d_.z 9; 1}; SetM v; [c_.z, v.z]
# [9, 9]
```

- **Under 02 alone:** `v` is a reader and moves to a snapshot. `d_` is a marked
  holder, so it writes the original, and `c_` sees it: `[9, $!.name-missing …]`.
- **Under #624's ruling:** a binding must not amplify the authority of its
  source. `SetM` received `v`, which cannot write, so `c_` must not change.

The same happens with no call:

```hc
; .c_ [3, 1]; .v c_; .w_ v; .w_.z 9; [c_.z, v.z, w_.z]
# [9, 9, 9]
```

Under 02, `w_` joins `c_` as a writer and `c_` answers `9`. So 02 lets an
immutable name pass write access on to whoever binds it. 04a's three tests catch
exactly this.

## 3. The rule HC already has

A mutating method through an unmarked name does not refuse and does not write in
place. It writes a copy (#401, 01's K2):

```hc
; .o [.n 0; .set_ {@n _;}]; .r (o.set_ 9); [o.n, r.n]
# [0, 9]
```

That is a fork: the write starts a new history, because the path it came by did
not have authority over the old one. The rule is decided by the path's first
name (spec a21/18).

**Generalized: a write whose binding chain passes through an unmarked name
writes a fork. The marked names bound from that chain follow the fork.**

- A marked name bound from a marked name (`.z_ x_`) continues its history. That
  is K1.
- A marked name bound from an unmarked name (`.x_ y`) is a **loan**. Its first
  write forks, and every marked name bound from it since (`.s_ x_`) moves with
  it.
- An argument carries its caller's marker. Spec a21/09 already makes a mutable
  argument the one write target that is not the call frame, so `SetM c_` passes
  write access and `SetM v` does not.

There is one new piece of state: a loan cell shared by the marked bindings of
one chain. It plays the role #401's `copyOnWrite` set plays for one method call.
Nothing else is new.

## 4. Two rules, each covering different leaks

| Case                                       | Fixed by     | Under both rules                                    |
| ------------------------------------------ | ------------ | --------------------------------------------------- |
| L1 `.x_ [.a 1]; .y x_; .x_.a 5`            | readers (02) | `y` keeps `1`                                       |
| L2 `.y [.a 1]; .x_ y; .x_.a 5`             | fork         | `x_` forks, so `y` is never written                 |
| L3 `.xs [[.a 1]]; .e_ (xs .0); .e_.a 5`    | fork         | `e_` forks; `xs` is untouched                       |
| L4 `.x_ [.inner …]; .y x_; .x_.inner.a 5`  | readers      | `y` keeps the old `inner`                           |
| L5 `.x_ [.a 1]; .ys [x_]; .x_.a 5`         | readers      | `ys` keeps the old element                          |
| L6 `.Base_ …; .k [.^ Base_ …]; .Base_.a 5` | readers      | `k` keeps `1`                                       |
| L7 / #624 `SetM a`                         | fork         | `a` unchanged; `SetM` answers its fork              |
| §2 `.c_ …; .v c_; .w_ v; .w_.z 9`          | fork         | `[(missing), (missing), 9]`: `c_` and `v` unchanged |
| K1 `.x_ …; .z_ x_; .z_.a 5`                | neither      | `[5, 5]`, as today                                  |
| K2 `o.set_ 9`                              | fork, today  | `[0, 9]`, as today                                  |

Two cases need both rules at once:

- **04a's mixed call.** A call receives `m_` (marked) and `r` (unmarked) for the
  same value. `.p_ r; .p_.z 1` forks, so `m_` is unchanged. `.q_ m_; .q_.z 2`
  continues, so `r` and the caller's unmarked names move to a snapshot.
- **A reader bound from a loan before its fork.**
  `.y [.a 1]; .x_ y; .u x_; .x_.a 5` leaves `u` and `y` at `1`, and `x_` at `5`.
  Since the fork writes a copy, `u` needs no move.

This one is measured today, and shows a chain that should all follow the fork:

```hc
; .y [.a 1]; .x_ y; .s_ x_; .x_.a 5; [y.a, x_.a, s_.a]
# [5, 5, 5]
```

Under both rules it answers `[1, 5, 5]`.

## 5. What this answers in 04 and 04a

- **04a §3, "one loan or two?"** Two. A loan is a binding chain, and a chain is
  visible in the source. Two projections that happen to share a value are two
  chains and fork separately. 10E §5 asks for the copy to happen "at a point
  visible in the source", and this keeps that.
- **04 §5, freshness from construction provenance.** Not needed. A fresh literal
  passed to `SetM` reaches `d_` through the unmarked `_`, so it forks. `SetM`
  answers the fork, `[.z 9; 3, 1]`, which is #624's expected answer. Nothing
  else holds the literal, so no one can tell a fork from an in-place write.

  ```hc
  ; .SetM {.d_ _; .d_.z 9; d_}; SetM [3, 1]
  # [.z 9; 3, 1]
  ```

  Rows that skip the fork for a fresh value are an optimization, the same one
  11E §6 calls a linear value.
- **04 §5, "a second seam".** It is the same rule as L2 and L3, not a
  call-boundary rule. Spec a25's rule R5 says a call is an expression; this
  keeps a26 from bringing back a special case for calls.
- **04a §4, structural versus live edges.** Agreed. The guarantee is structural.
  Lexical `up` stays live by design. Qualify the guarantee for callables until
  a25 settles them, as 04a says.
- **04 §1–§4.** Accepted as implementation direction: exact slots, a graph split
  with one copy map, publishing at the commit boundary, and releasing call
  holdings by reachability.

## 6. Landing order: forks before readers

I propose landing the fork rule first.

- It reuses #401's machinery and needs no graph split, exact slots or release.
- It fixes L2, L3, L7, every row of #624, and §2.
- It removes most of 04's call-boundary complications, so the reader split lands
  into a smaller problem.

The reader split (02 and 04 §1–§4) then covers L1, L4, L5 and L6.

## 7. An unrelated defect, seen on the way

Passing a marked name lets the callee's declaration land in it:

```hc
; .c_ [3, 1]; .SetM {.d_ _; .d_.z 9; 1}; SetM c_; c_
# [.d_ [.d_ $:FrameArray.269; .z 9; 3, 1]; .z 9; 3, 1]
```

`c_` now holds `d_`, and `d_` holds itself. This is spec a25's failure F12;
a25's rule R5 removes it. Every a26 test that passes a marked argument would see
it, so R5 should land first, or those tests should expect it.

## 8. New open questions

- **Q13. Do loans exist?** That is, is a marked name bound from an unmarked
  source a loan that forks at its first write (this record), or another writer
  of the same history (02)? **Lean: a loan.** #624's ruling requires it, and
  #401 already does it for methods.
- **Q14. What does the fork answer for a parent write?** #624 leaves copy versus
  refusal to the fix, and prefers a copy that keeps declarations and elements
  (#623). **Lean: a copy,** as #401 does for methods.
- **Q15. Land forks before readers?** **Lean: yes** (§6).

## Not checked

- Every "under" answer is reasoned. Only the `#` lines were run.
- Whether `FrameSymbol.apply`, which unwraps a handle when it stores it, can
  keep the loan cell without changing what a stored handle prints. 04 §5 found
  the unwrap.
- Loans through a method receiver bound with `_^`, #624's `o.mark()` rows.
