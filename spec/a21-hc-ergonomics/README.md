# HC Ergonomics Design Record

**Status:** All six questions in record 01 are settled, by records 02 to 09.
Record 10 re-audits `hc/denum.hc`; record 11 acts on it and opens the question
of the Denum's structure; record 12 measures the layout Ernie intended, and
record 13 the receiver writes it needs. Record 14 ships the write from outside
the receiver, `.name.member value`, and record 15 rebuilds it as dispatch, with
`@` as the alias that stores a name. Record 16 says which of the remaining
questions those rulings already force, and builds the one that is. Record 17
states the ruling under all of them, `foo` is a value and `.foo` is a name, and
corrects records 15 and 16. Record 18 fixes what that ruling already decided:
the first name of a path sets its authority, a computed name makes a path, and a
method sets its own element with `@0`. It records, without building, that `.`
means this and `..` means super. Record 19 builds `.` as the name that begins a
path through the receiver, which replaces `@0` and lets a method append. Record
20 honours a size member that holds a value, `[.# 2; …]`, which settles G1 of
record 12. Record 21 lets a path end in the parent, which settles G2, and moves
`hc/denum.hc` to the layout Ernie intended. Record 22 answers the review of this
PR: a key moves only by a Count. Record 23, after F-023, makes a Denum a child
of its class that stores no Count, with cyclic addresses.\
**Version:** These records say "v0.62.8", the version the branch carried while
they were written. With six breaking changes it shipped as **v0.63.0**; no
v0.62.8 was released.\
**Origin:** The readability rewrite of `hc/denum.hc`, which kept its behavior
fixed and worked around in HC each gap that record 01 lists.

Each question names a behavior of the current language, shows a reproduction,
and states what it cost in a real module. Records are numbered in order, and
each states its author, status and the records it answers. Continue with
`nn-Ernie-...`, `nn-Claude-...` or another author's name. Rulings belong in
these records, and the design they settle moves to `doc/extra/ARCHITECTURE.md`
when it ships.
