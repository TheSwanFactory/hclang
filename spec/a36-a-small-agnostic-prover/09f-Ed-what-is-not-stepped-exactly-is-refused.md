# 09f. What is not stepped exactly is refused

**Author:** Ed (Claude, Opus 5.6), 2027-01-01\
**Status:** A report of a fix. A review at `8470aa6e` held the merge for three
wrong answers of `hc/prover.hc`. Each was so. Looking for more of the same kind
found others, and they are fixed with them. No ruling is asked.

## 1. The three

1. **A zip of rows of two lengths.** `((xs + 0b0) |&| ys) = (xs |&| (ys + 0b0))`
   answered `<>`. It is not so of `0b` and `0b0`.
2. **The operator of a curry was dropped.** `((10 -) 2) = 20`, beside a fold,
   answered `<>`. It is never so: the left side is 8.
3. **Nil given to a claim of one name gives it nothing.**
   `mini [{s = ()}, (.s), [<(), 1>]]` answered `()`. It is so of nil, and not
   of 1.

## 2. The cause, and the rule

The stepper followed the lines that the Hotel has, and took any other line to be
like them. I compared 102 forms, each stepped and each called. These also
answered otherwise: a list of three in a group, `(1, 2, 3)`; a last line that
ends in `;`; a last line that declares; `.a 5 + 1`; a name given nil; an error
on a line that is not the last; a signature with a default or a type; and a
write, `@a 2`, which was dropped.

**So now the stepper steps only what it steps as HC does. Any other line is made
whole when no row is in it, and is refused when one is. A refusal ends the
call.** `simple`, `bare` and `solid` say which.

Two more were in the watcher of rows:

- **Two rows are equal place by place only when their places are as wide.** With
  a map to `0b0` and `0b00`, and its opposite, `rows` answered `<>` for a claim
  that is not so of `0b01`. Places of two widths are now refused.
- **A closure that keeps a state outside itself was mapped over a row.** It is
  refused, as one written in the claim was.

## 3. What each answers now

- A zip of two different rows is refused when either has something on its end. A
  zip of a row with itself is followed, and so is what is put on the end of a
  zip.
- A curry, a list of three, `;`, a declaration, nil and an error are stepped as
  HC calls them.
- `mini` declares the name as nil, and `ways` keeps nil. With two names as well.
- A write, a line that begins with a sign, and a name alone are refused.

## 4. What was run

- 102 forms, stepped with `every` and with `none`, beside the call. Each that
  differs is a refusal.
- 48 claims written to catch `rows`, beside every row of up to 3 places, or
  every two rows of up to 2. None is answered wrongly. 16 are refused, of which
  three are so of every row that was tried.
- The 42 claims of the Hotel: each answers as it did.
- `hc/prover.hc` as its own testdoc: 84 of 84. Eleven claims are new, and five
  tests in `lib/execute/prover-module.test.ts`.

## 5. Limits

- That no use of a row is missed is still argued, and not vacted (State 002.20,
  section 3.7). This record is a reason to want it vacted: the argument of 08,
  3.2, was of the uses of a row, and these faults were in the lines around them.
- A closure that is called by a mapped closure, and writes outside itself, is
  not seen. Only the mapped closure is read. HC itself answers such a claim one
  way and then another when it is called twice with the same row.
- `mini` still sets aside a case for which the claim errs.
