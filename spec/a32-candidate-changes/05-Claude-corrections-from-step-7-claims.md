# 05. Corrections to 01, found by building the claims of step 7

**Author:** Claude (Fable 5.2), 2026-12-25\
**Follows:** [01](01-Claude-candidate-changes.md),
[02](02-HCL-rulings-and-sequence.md),
[04](04-Claude-corrections-from-step-6.md)\
**Status:** The claims half of step 7 is built: 9.4, the two parts of 9.5 that
02 ruled, and 9.7. Each is built as ruled. Two reach further than 01's examples
(§1, §2), and this record says how far. Every answer below was measured, on the
branch of step 6 for "before" and of this step for "now". The REST half of step
7 is a pull request of its own.

The names are those of 01's section 9, with `.Sized` for a type one of whose
laws a claim cannot read, `.s Sized`, `.g (.x Pairs)^{<>}` and `.ys Pairs`.

## 1. 9.4: a signature is settled for a list of names

01: "`~` takes the same shortcut a signature takes. Code that goes: one of the
two paths, and a refusal only the second can reach."

| Claim            | Before         | Now  |
| ---------------- | -------------- | ---- |
| `s ~ Sized`      | `$!.unsettled` | `<>` |
| `(-s) ~ Sized`   | `$!.unsettled` | same |
| `g [a, a]`       | `$!.unsettled` | `<>` |
| `[a, a] ~ Pairs` | `<>`           | same |

The first row is the change. The third follows from how it was built. A
signature and `~` now ask one question, and the path that went was the
signature's, which refused every list that held a name before it asked. So a
signature is settled for a list of names wherever `~` already was.

A signature that refuses is still unsettled, as before: `f [a]`, where `f` takes
a `Two`, is.

A type written again in place is another type, to `~` as to a signature:
`s ~ <.?+ [{_ .# = 1}, {_ = -(-_)}];>` is unsettled, as a call through a
signature written that way was and is.

## 2. 9.5: the nil question is answered once, for everything that asks it

01 gives one row for it, `(L ? {1} : {2}) = 1`. The rule is in the claim's
graph: what `&`, `|&|` or `&|&` answers, a list made longer and a list written
with elements are each a list, and a list compared with `()` is `()`. So
everything that asks whether a value is nil is settled for a list:

| Claim, with `L` for `xs & {_}` and `M` for `ys & {_}` | Before         | Now  |
| ----------------------------------------------------- | -------------- | ---- |
| `(L ? {1} : {2}) = 1`                                 | `$!.unsettled` | `<>` |
| `(L : {2}) = L`                                       | `$!.unsettled` | `<>` |
| `L = ()`                                              | `$!.unsettled` | `()` |
| `(L + [M]) = (L + [M])`                               | `$!.unsettled` | `<>` |
| `(L + []) = L`                                        | `$!.unsettled` | `<>` |
| `(L + [0b1]) = L`, not ruled                          | `$!.unsettled` | same |

The fourth row is `+` refusing "what may be nil": a list may not be, so it is
appended as an element. A name is still not known to be a list, since what it
holds may be Bits: `(xs + []) = xs` is unsettled.

## 3. 9.7: as 01 measured

`?` and `:` ask one question of what is on their left, whether it is `=` to
`()`, of an answer as of anything else. No answer changed in the claims suite,
its sweeps, or the claims of the bundled files.

## 4. The sweep

`evaluate.claims.test.ts` gains three cases, and `Sized` among its types.

| Case                                          | Settled before | Settled now | Wrong |
| --------------------------------------------- | -------------- | ----------- | ----- |
| a name asked whether it is of an unread type  | 12 of 120      | 34          | 0     |
| a list of names handed to a signature         | 0 of 80        | 17          | 0     |
| a list with nothing appended, or asked if nil | 20 of 160      | 124         | 0     |

The second case counts an error as an answer. The other sweeps pass over a call
that answers an error, which is right for a claim about values and would miss a
claim that says a call is admitted when it is refused.
