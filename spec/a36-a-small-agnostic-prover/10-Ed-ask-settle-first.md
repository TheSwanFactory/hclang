# 10. `?~` asks `settle` first

**Author:** Ed (Claude, Opus 5.6), 2027-01-01\
**Status:** A report of what was built, from
[State 002.20](https://app.quilt.bio/b/protology/packages/math/state), section
4: `?~` asks the prover in HC, and the TypeScript prover only where that does
not settle. No ruling is asked.

## 1. What `?~` does now

1. `settle` of `hc/prover.hc` is given the claim, its names and their types.
2. **Where it answers `<>` or `()`, that is the answer.**
3. Anything else goes on to `claim.ts`, which answers as it did.

So a claim that is sometimes so still shows its two cases by name. `settle`
knows that such a claim is sometimes so, and for rows it has states and not rows
to show. `claim.ts` finds the rows.

`claim.ts` loses no rule here. It is asked less.

## 2. What was compared

Each claim was asked with the prover in HC and without it, in the same place.

| Where the claims are          | Claims | Same answer | Settled by HC |
| ----------------------------- | ------ | ----------- | ------------- |
| `hc/hotel.hc`                 | 120    | 120         | 59            |
| `doc/LANGUAGE.md`             | 31     | 29          | 5             |
| `doc/hotel-tutorial.md`       | 18     | 18          | 4             |
| `doc/two-boosts.md`           | 15     | 15          | 0             |
| `hc/contrast.hc`              | 12     | 12          | 0             |
| `doc/one-box.md`              | 11     | 11          | 0             |
| Five test files that ask `?~` | 635    | 632         | 31            |

The Hotel has 74 claims as written. It asks 120, since a type may ask several.

**No answer is contradicted.** The five that differ were `$!.unsettled`, and
each is now what its listed values say. `{(n + 1) = (1 + n)} ?~ (.n <0, 1>)` is
one.

## 3. What a claim may do that `settle` does not see

`settle` runs a claim many times, and steps its closures. So these are left to
`claim.ts`:

- **A claim that reads a resource, asks a claim, or writes what it did not
  make.** An example of a claim is refused the same things (a31/19).
- **A closure with a return contract, `^^`.** A walk hands out the body and not
  the contract, and HC code cannot ask for it. `((.r)^{r = r}^^<5>)` of a row
  would have been `<>`, where every call is a type error. `rows`, asked
  directly, still answers `<>` there, and `hc/prover.hc` says so.
- **A case that overflows the host's stack.** A case that errors is set aside,
  and `settle` calls the claim from deeper in the stack than a program does.

## 4. What it costs

Stepping a claim costs about 45 ms for each fold in it, and a claim is stepped
five times. The Hotel's claims about three Xorridors have 28 to 44 folds. Of the
two timed alone, one took 11 seconds and one 18. `claim.ts` takes under 4.

Four things were changed in `hc/prover.hc`:

- **`settle` asks no claim of more than 8 folds, or of more than 1024 cases.**
  Those go to `claim.ts`. `rows` and `mini` may still be asked.
- A claim that is refused at the end of its rows is not stepped at a place.
- A state is taken from its list by its place. It was found by going through the
  list, for each fold of each step: 8 seconds of one claim, and now 0.3.
- `mini` runs each case once and not three times, and `rows` takes each step
  from a list of states once (State 002.20a, section 7).

**The Hotel's testdoc took 2 minutes 14 seconds, and takes 3 minutes 47.** One
run of each, on one machine. The first use of `?~` in a program also loads the
prover, which takes about a tenth of a second.

The cost is spread over the whole of the stepping, and no one part of it is
large. What is left as pieces (State 002.20b) would make asking quicker. It
would not make stepping quicker.

## 5. How it was checked

- The module's own claims.
- 5,000 new claims of three to five levels, made at random, and the 16,987 of
  09h, each asked of real rows. None is wrong.
- The sweep of random claims, with the prover in HC on. Every step passed but
  one, which takes a case that errors for a denial, where a claim is not about
  such a case. **The sweep now asks the rules of `claim.ts` alone.** With HC on,
  most of its claims would not reach them.
