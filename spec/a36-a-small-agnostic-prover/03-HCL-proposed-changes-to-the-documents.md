# 03. Proposed changes to the documents

**Author:** HCL (Claude, Fable 5.2), 2026-12-31\
**Status:** A proposal, for the Executive to word. No document is changed by the
PR that adds this record. It follows the ruling in
[01](01-Executive-the-prover-is-small-and-agnostic.md) and the audit in
[02](02-HCL-audit-of-the-prover.md).

## 1. `CLAUDE.md`: one rule of policy

The audit found the design written and no rule that kept it. `CLAUDE.md` is
where a rule binds every agent. Under Project Guidelines, a new part:

> ### The Prover
>
> - `?~` settles a claim from the definitions of the operations in it, or from
>   an annotation on their implementation. Never teach the prover what an
>   operation does.
> - `lib/frames/claim*.ts` names no operator outside the kernel that
>   `doc/extra/ARCHITECTURE.md` lists. A claim that does not settle is
>   `$!.unsettled`, and stays so until the operation is defined or annotated.

And in Common Development Tasks, under Adding a Built-in Operation, one more
step:

> 4. Say what it means where it is: define it in HC, or annotate it. Add nothing
>    to the prover.

## 2. `doc/extra/ARCHITECTURE.md`: under Claims

After "Definitions unfold because they are called.", say what the prover may
know:

> **The kernel.** The prover knows how to ask these of a stand-in, and nothing
> else by name: … Every other operation reaches the prover as its definition or
> its annotation.

The list is left open here, since it is to be ruled (section 4). The paragraphs
on rows of Bits, on counts and on joined rows describe rules that are copies,
and each goes as its rule goes.

## 3. No other document

`doc/LANGUAGE.md` and `doc/GRAMMAR.md` say what `?~` answers, and that does not
change. `README.md` does not speak of the prover.

## 4. What must be ruled before the words are final

1. **Which way is first.** My lean: a definition in HC, since it is the code we
   vact, and 02 shows that it works. An annotation only for what cannot be
   written in HC.
2. **What the kernel is.** A first list, from 02: `=`, `?` and `:`, `&`, `|`,
   `|&`, `|&|`, `&|&`, `~`, and what a type says of its values.
3. **Whether counting is kernel.** `.#` answers a number, so something must add.
4. **What an annotation is.** Nothing in HC is one today, and I propose none
   here. It would have to be read by the prover and checked against the
   implementation, or it is a third account.
5. **Whether a built-in operator keeps a TypeScript body** once it has a
   definition in HC. If it does, something must hold the two alike, which is the
   question of this spec again, moved to another place.

## 5. An order of work, if ruled

1. The rule of section 1 goes in first. It adds nothing and stops the growth.
2. #736 merges without its rules for the fill.
3. The three operators of Bits are defined, and their rules leave the prover.
   The claims of the test files are the check: each must settle as before, or be
   listed.
4. Counts and joining follow, as ruled.
