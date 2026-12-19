# 03: Open Questions

**Author:** Claude\
**Status:** Open. Each question states Claude's lean and why; none is ruled.\
**Answers:** [02](02-Claude-proposed-design.md).

Rulings belong in the next numbered record, `04-…`, which should quote them.

## 1. Does `^` link the frame it is given, or a copy?

**Lean: link it.** Two closures built from one signature then share a parent,
and `(f.^) === (g.^)` says so. A rewrite that keeps `original.^` keeps the
contract by identity, which is the property 017.06 needs. `^` writes only the
closure copy it creates, never the signature.

## 2. Does a closure answer `.^` before its body runs?

**Lean: yes.** `.<>` and the size operators already work this way
(`FrameLazy.prelude`), and `value.^` already reads a declared parent everywhere
else. The cost is that a closure can no longer receive the bare name `.^` as an
argument. Today that call reaches the body, and under a typed signature it is
refused (01).

## 3. Should a call frame's parent also be the signature?

**Lean: no, the closure's.** A call looks up its own frame first, then the
argument. If the call frame's parent were the signature, a default would be
found before a name the argument gives, and `f (.a 5)` would answer the default.
On the closure, the parent comes after the argument, which is the override order
02 wants.

## 4. Are inherited defaults read-only in the body?

**Lean: yes.** A default read through the parent is the signature's own frame,
shared by every call and every closure built on it. A member write through it
would change all of them. Refuse such a write, as a resumed walk already refuses
a write to the scope it reads (`$!.resumed-write`). A body that wants its own
copy declares one.

## 5. Which names take positions when a signature has a parent of its own?

**Lean: the signature frame's own names, in written order.** An inherited name
fills by name or by its default only. `f 7` then means one thing however deep
the signature's ancestry, and adding a name to a base signature does not shift
the positions of every child.

## 6. Where does a call read a name's schema?

**Lean: from the parent, written into the call frame as #630 does now.** The
argument is looked up before the closure, so a name given by property would
otherwise reflect the caller's schema. Keeping the call frame's copy of the
schema, now taken from the parent, keeps `a.<^>` the signature's however `a`
arrived.

## 7. Does a walked word resume with the closure in scope?

**Lean: yes.** Spec a17 rules that a walk is evaluation stopped before each
term's last step. Evaluation would find a signed name on the closure's parent,
so the resumed term must too. The closure joins the resumed scope's read-only
layers, inside the scope it was bound in.

## 8. Does a signed closure print its signature?

**Lean: yes.** A printed value must read back (`lib/frames/CLAUDE.md`).
`.zero { a - a }` reads back as an unsigned closure, so the print loses the
contract. Printing `(.a <(0).<>>)^{ a - a }` keeps it. This changes printed
output wherever a signed closure is shown, so tests and docs that quote one will
move.

## 9. Does the handle fix wait for these rulings?

**Lean: no.** `counted ^ {…}` silently dropping its signature violates the
handle invariant whatever else is decided. It can ship first, alone.
