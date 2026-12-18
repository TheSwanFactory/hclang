#!/usr/bin/env hc
```
# Shannon's Hotel — symbolic Xorridors

Sym 017.07. Construct a comparison from unexecuted HC words, not room
numbers. A refinement has two admissible orientations. Here its binding
declares that two-valued schema, without assigning either value.

The three source forms a, !a and !!a are retained as closures. The
opposition rule is explicit: ! reverses orientation and !! restores
it. !! is an operator lexeme in HC; we interpret it here as two
reversals in the symbolic language, not as a native HC operator call.
Neither expression nor the schema's value is evaluated to choose an
orientation. The strings in the schema are admissible value labels
only, not assigned bits. Labels id and con are inert HC words.
```
.Orientation <“affirmed”, “opposed”>;
.a <“affirmed”, “opposed”>;
.b <“affirmed”, “opposed”>;
.idCell (({id} & {_}) .0);
.conCell (({con} & {_}) .0);
.wordType ((({a} & {_}) .0).<>);
.schemaMark (({a .<^>} & {_}) .1);
.bang (({!a} & {_}) .0);
.doubleBang (({!!a} & {_}) .0);
.readSchema {[_, schemaMark] | ()};

.acceptOrientation {
  .p _;
  .word (p .0);
  (word ~ wordType) ? {
    (((readSchema word) = Orientation) $! {()}) ? {p} : {[]}
  } : {[]}
};
.orientation {
  .w (_ & {_});
  (w.# = 1) ? {acceptOrientation [w .0, idCell]} : {
    (w.# = 2) ? {
      ((w .0) = bang) ? {acceptOrientation [w .1, conCell]} : {
        ((w .0) = doubleBang) ? {acceptOrientation [w .1, idCell]} : {[]}
      }
    } : {[]}
  }
};
; {a} & {_}
# [a]
; {!a} & {_}
# [!, a]
; {!!a} & {_}
# [!!, a]
; orientation {a}
# [a, id]
; orientation {!a}
# [a, con]
; orientation {!!a}
# [a, id]
```
A Cell compares two orientations of the same refinement, using lexical
word identity, not equality of spelling or values. Its two fields retain
the refinement and the comparison. Invalid inputs yield no Cell.
The id/con tags inside the orientation representation are relative to
the supplied symbolic base a, not an absolute origin of the Hotel.
```
.cell {
  .p _;
  .left (orientation (p .0));
  .right (orientation (p .1));
  (left.# = 2) ? {
    (right.# = 2) ? {
      ((left .0) === (right .0)) ? {
        ((left .1) = (right .1)) ? {[left .0, idCell]} : {[left .0, conCell]}
      } : {[]}
    } : {[]}
  } : {[]}
};
; cell [{a}, {!a}]
# [a, con]
; cell [{!a}, {!!a}]
# [a, con]
; cell [{a}, {!!a}]
# [a, id]
; cell [{a}, {b}]
# []
; orientation {unbound}
# []
; orientation {a + a}
# []
.c <0.<>>;
; orientation {!c}
# []
.shadow ({.a <“affirmed”, “opposed”>; {a}} ());
; cell [{a}, shadow]
# []
```
A Room is an ordered array of symbolic orientation closures. A Tube
is an ordered pair of Rooms. A Xorridor is their ordered Cell strip;
the endpoints are not part of that quotient. Refuse unequal widths or
incompatible refinements rather than truncate or invent a comparison.
The empty strip is the unique Xorridor on Floor 0.
```
.xorridor {
  .tube _;
  .left (tube .0);
  .right (tube .1);
  (left.# = right.#) ? {
    .cells (left && {cell [_.1, right (_.0)]});
    .valid (cells &| {(_.# = 2) ? {[_]} : {[]}});
    (valid.# = left.#) ? {valid} : {$!!.incompatible-refinements}
  } : {$!!.unequal-floors}
};
.strip { (xorridor _) & { _ .1 } };
; xorridor [[], []]
# []
; xorridor [[{a}], [{!a}]]
# [[a, con]]
; xorridor [[{a}, {b}], [{!!a}, {!b}]]
# [[a, id], [b, con]]
; xorridor [[{a}, {!b}], [{!a}, {!b}]]
# [[a, con], [b, id]]
; xorridor [[{a}], [{b}]]
# $!!.incompatible-refinements
; xorridor [[{a}], []]
# $!!.unequal-floors
```
All nine comparisons of the three source forms. a and !!a are two
expressions for one orientation, not three Rooms on Floor 1.
```
.forms [{a}, {!a}, {!!a}];
; forms & {.l _; forms & {strip [[l], [_]]}}
# [[[id], [con], [id]], [[con], [id], [con]], [[id], [con], [id]]]
```
Floor 2: independently refine a and b. Generate the four Rooms by a
Cartesian encounter of symbolic alternatives, not a numeric index.
All 16 ordered comparisons produce exactly the two ordered Cells.
```
.rooms ([{a}, {!a}] &|& [{b}, {!b}]);
; rooms.#
# 4
; rooms & {.l _; rooms & {strip [l, _]}}
# [[[id, id], [id, con], [con, id], [con, con]], [[id, con], [id, id], [con, con], [con, id]], [[con, id], [con, con], [id, id], [id, con]], [[con, con], [con, id], [id, con], [id, id]]]
```
No numeric value was supplied for a or b. The Count observations
count structure; they are not the representation of orientation.
The opposition and independence assumptions are explicit. This
module is the symbolic comparison construction, not a general
symbolic algebra engine or a change to HC's native negation.
```
