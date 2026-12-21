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

`readSchema` folds a walked word beside the walked `.<^>` from nil, which is
no holder, so it reads the schema the word's own scope declares for it,
whatever the word is named (spec a25/31a).
```
.Orientation <“affirmed”, “opposed”>;
.a <“affirmed”, “opposed”>;
.b <“affirmed”, “opposed”>;
.idCell ({id} .0);
.conCell ({con} .0);
.wordType (({a} .0).<>);
.schemaMark ({a .<^>} .1);
.bang ({!a} .0);
.doubleBang ({!!a} .0);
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
.compareOrientations (.left, .right)^{
  (left.# = 2) ? {
    (right.# = 2) ? {
      ((left .0) === (right .0)) ? {
        ((left .1) = (right .1)) ? {[left .0, idCell]} : {[left .0, conCell]}
      } : {[]}
    } : {[]}
  } : {[]}
};
.cell (.left, .right)^{compareOrientations [(orientation left), (orientation right)]};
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
Precondition: each position of a Room refines an independent refinement.
The strip checks only that each Cell compares one refinement, so a Room
that repeats a refinement is admitted, not refused; the last claim
below shows one.
```
.compareRooms (.tube, .compare)^{
  .left (tube .0);
  .right (tube .1);
  (left.# = right.#) ? {
    .cells ((left |&| right) & {compare _});
    .validCount ((cells &| {(_.# = 2) ? {[1]}}).#);
    (validCount = left.#) ? {cells} : {$!!.incompatible-refinements}
  } : {$!!.unequal-floors}
};
.xorridor {compareRooms [_, cell]};
.strip {(xorridor _) & {_.1}};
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
; xorridor [[{a}, {a}], [{!a}, {a}]]
# [[a, con], [a, id]]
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
# Execute with concrete orientation values

The schema declared above admits two explicit values. The same parsed
orientation descriptor supplies the lexical word and relative opposition.
Call the refinement's base closure, its lone word, with a concrete
argument environment; check the actual value belongs to Orientation, then apply the explicit
involution to that value if opposed. Compare the resulting values using
the very same compareOrientations and compareRooms closures used by
the symbolic path. No truthiness negation of text is assumed.

A walked word folds where its closure was written, so `[word] | env` reads
the declaration there, not the environment. The base closures are listed
once, `bases`, and a word finds its own by identity.
```
.bases [{a}, {b}];
.baseOf {
  .word _;
  bases &| {((_ .0) === word) ? {[_]}}
};
.opposeValue {
  (_ = “affirmed”) ? {“opposed”} : {“affirmed”}
};
.evaluateOrientation (.form, .env)^{
  .descriptor (orientation form);
  (descriptor.# = 2) ? {
    .word (descriptor .0);
    .read [((baseOf word) .0) env];
    ((read .0) ~ Orientation) ? {
      .value (read .0);
      .actual (((descriptor .1) = conCell) ? {opposeValue value} : {value});
      [word, actual]
    } : {[]}
  } : {[]}
};
.defaultValues (.a “affirmed”, .b “opposed”);
; evaluateOrientation [{a}, defaultValues]
# [a, “affirmed”]
; evaluateOrientation [{!a}, defaultValues]
# [a, “opposed”]
; evaluateOrientation [{!!a}, defaultValues]
# [a, “affirmed”]
; evaluateOrientation [{b}, defaultValues]
# [b, “opposed”]
; evaluateOrientation [{!b}, defaultValues]
# [b, “affirmed”]
; evaluateOrientation [{a}, (.a 7)]
# []
; evaluateOrientation [{a}, (.b “opposed”)]
# []
.evaluatedCell (.pair, .env)^{
  compareOrientations [(evaluateOrientation [pair .0, env]), (evaluateOrientation [pair .1, env])]
};
.evaluatedXorridor (.tube, .env)^{
  compareRooms [tube, {evaluatedCell [_, env]}]
};
; evaluatedXorridor [[[{a}, {b}], [{!!a}, {!b}]], defaultValues]
# [[a, id], [b, con]]
; evaluatedXorridor [[[{a}], [{b}]], defaultValues]
# $!!.incompatible-refinements
; evaluatedXorridor [[[{a}], [{!a}]], (.a 7)]
# $!!.incompatible-refinements
```
Independently assign both refinements either admissible value.
For each of the four assignments, compare every ordered pair of
Floor 2 Rooms through the value-reading path and the symbolic path.
The actual orientations change under reversal of the supplied base;
the labelled comparative strip does not. The matrix agreeing is not
enough by itself, since it would also hold if every assignment read
alike, so the second claim reads the Room a, !b directly under each.
```
.assignments [(.a “affirmed”, .b “affirmed”), (.a “affirmed”, .b “opposed”), (.a “opposed”, .b “affirmed”), (.a “opposed”, .b “opposed”)];
.symbolicMatrix (rooms & {.l _; rooms & {xorridor [l, _]}});
; assignments & {.env _; (rooms & {.l _; rooms & {evaluatedXorridor [[l, _], env]}}) = symbolicMatrix}
# [<>, <>, <>, <>]
; assignments & {.env _; (rooms .1) & {(evaluateOrientation [_, env]) .1}}
# [[“affirmed”, “opposed”], [“affirmed”, “affirmed”], [“opposed”, “opposed”], [“opposed”, “affirmed”]]
```
The Count observations count structure; they are not the representation
of orientation. The opposition and independence assumptions are explicit.
This is not a general symbolic evaluator or a change to HC's native
negation. Concrete input is checked at evaluation, not guaranteed by
the original closure's declaration alone.
```
```
# 017.08 — Where does order four live?

Each window has two observations of ONE refinement. Form the Cell of
each window, then compare those Cells with the same comparator. CORE
Re-Entry preserves this comparative Orientation (Recurrence), or changes
it (Recursion). The caller chooses a branch; CORE does not privilege one.
For comparison, include the two constant-label rules as controls.

Keep the middle occurrence and search both admissible continuations.
The rule sees the old and proposed windows; it never supplies the next
endpoint or a table of quarter-turns. The options supply readings, not
reused occurrences. A new final observation is a fresh descriptor array
(the HC repetition of one array copies its container).
```
.windowCell {compareOrientations _};
.windowLabel {(windowCell _) .1};
.reentryCell (.previous, .proposed)^{
  compareOrientations [(windowCell previous), (windowCell proposed)]
};
.recurrence {((reentryCell _) .1) = idCell};
.recursion {((reentryCell _) .1) = conCell};
.alwaysId {(windowLabel (_ .1)) = idCell};
.alwaysCon {(windowLabel (_ .1)) = conCell};
.reentryRules [alwaysId, recurrence, recursion, alwaysCon];
.advanceWindow (.pair, .accept, .options)^{
  .middle (pair .1);
  .matches (options &| {(accept [pair, [middle, _]]) ? {[_]}});
  (matches.# = 1) ? {[middle, 1 (matches .0)]} : {$!!.nonunique-continuation}
};
.windowProbe {
  .options _;
  .initial ((options &|& options) & {.pair _; [1 (pair .0), 1 (pair .1)]});
  .advanceAll (.windows, .rule)^{windows & {advanceWindow [_, rule, options]}};
  .endpoints {_ & {.pair _; [((pair .0) .1), ((pair .1) .1)]}};
  .images (reentryRules & {advanceAll [initial, _]});
  .twiceS (advanceAll [images .1, recurrence]);
  .twiceI (advanceAll [images .2, recursion]);
  .thirdI (advanceAll [twiceI, recursion]);
  .fourthI (advanceAll [thirdI, recursion]);
  [images & {endpoints _}, endpoints twiceS, endpoints twiceI, endpoints fourthI,
    initial & {windowLabel _}, (images .2) & {windowLabel _}, twiceI & {windowLabel _}]
};
.symbolicOptions ([{a}, {!a}] & {orientation _});
.symbolicProbe (windowProbe symbolicOptions);
```
In input order aa, a!a, !aa, !a!a, inspect each image. The constant
rules repeat rows. Preservation and exchange each permute four rows.
```
; symbolicProbe .0
# [[[id, id], [con, con], [id, id], [con, con]], [[id, id], [con, id], [id, con], [con, con]], [[id, con], [con, con], [id, id], [con, id]], [[id, con], [con, id], [id, con], [con, id]]]
; symbolicProbe .1
# [[id, id], [id, con], [con, id], [con, con]]
; symbolicProbe .2
# [[con, con], [con, id], [id, con], [id, id]]
; symbolicProbe .3
# [[id, id], [id, con], [con, id], [con, con]]
```
Project the same windows at ticks zero, one and two of exchange.
```
; symbolicProbe .4
# [id, con, con, id]
; symbolicProbe .5
# [con, id, id, con]
; symbolicProbe .6
# [id, con, con, id]
```
Read actual values first. Reverse the option order for the opposed base
to compare both concrete runs in absolute affirmed-first order.
```
.oppositeValues (.a “opposed”, .b “opposed”);
.upOptions [(evaluateOrientation [{a}, defaultValues]), (evaluateOrientation [{!a}, defaultValues])];
.downOptions [(evaluateOrientation [{a}, oppositeValues]), (evaluateOrientation [{!a}, oppositeValues])];
; upOptions
# [[a, “affirmed”], [a, “opposed”]]
; downOptions
# [[a, “opposed”], [a, “affirmed”]]
.upProbe (windowProbe upOptions);
.downProbe (windowProbe [downOptions .1, downOptions .0]);
; downProbe = upProbe
# <>
; upProbe .2
# [[“opposed”, “opposed”], [“opposed”, “affirmed”], [“affirmed”, “opposed”], [“affirmed”, “affirmed”]]
; upProbe .6
# [id, con, con, id]
; upProbe .0
# [[[“affirmed”, “affirmed”], [“opposed”, “opposed”], [“affirmed”, “affirmed”], [“opposed”, “opposed”]], [[“affirmed”, “affirmed”], [“opposed”, “affirmed”], [“affirmed”, “opposed”], [“opposed”, “opposed”]], [[“affirmed”, “opposed”], [“opposed”, “opposed”], [“affirmed”, “affirmed”], [“opposed”, “affirmed”]], [[“affirmed”, “opposed”], [“opposed”, “affirmed”], [“affirmed”, “opposed”], [“opposed”, “affirmed”]]]
; upProbe .3
# [[“affirmed”, “affirmed”], [“affirmed”, “opposed”], [“opposed”, “affirmed”], [“opposed”, “opposed”]]
; upProbe .5
# [con, id, id, con]

```
# 017.08c — Re-Entry retains an occurrence

A descriptor array owns identity. Two fresh descriptors may have equal
readings (=) yet different identities (===). The overlap is the original
middle descriptor, not just a matching reading. The new endpoint is
fresh even when Recurrence reads the same orientation again.
Four recursive advances restore readings, not the original occurrences.

The five groups below observe (1) equal-valued distinct initial
occurrences; (2) Recurrence retaining the middle and adding a fresh
equal-valued occurrence; (3) the four successive overlaps under
Recursion; (4) the first new reading differing in identity from its
candidate exemplar; and (5) the fourth window equal in readings but
distinct in both endpoint identities.
```
.occurrenceProbe {
  .options _;
  .first (1 (options .0));
  .middle (1 (options .0));
  .initial [first, middle];
  .s (advanceWindow [initial, recurrence, options]);
  .i1 (advanceWindow [initial, recursion, options]);
  .i2 (advanceWindow [i1, recursion, options]);
  .i3 (advanceWindow [i2, recursion, options]);
  .i4 (advanceWindow [i3, recursion, options]);
  [[first = middle, first === middle],
    [(s .0) === middle, (s .0) === first, (s .1) = first, (s .1) === first, (s .1) === middle],
    [(i1 .0) === middle, (i2 .0) === (i1 .1), (i3 .0) === (i2 .1), (i4 .0) === (i3 .1)],
    [(i1 .1) = (options .1), (i1 .1) === (options .1)],
    [i4 = initial, (i4 .0) === first, (i4 .1) === middle]]
};
; occurrenceProbe symbolicOptions
# [[<>, ()], [<>, (), <>, (), ()], [<>, <>, <>, <>], [<>, ()], [<>, (), ()]]
; occurrenceProbe upOptions
# [[<>, ()], [<>, (), <>, (), ()], [<>, <>, <>, <>], [<>, ()], [<>, (), ()]]
; occurrenceProbe downOptions
# [[<>, ()], [<>, (), <>, (), ()], [<>, <>, <>, <>], [<>, ()], [<>, (), ()]]
```
The continuation must be unique, not just the first candidate.
```
.sampleWindow [1 (symbolicOptions .0), 1 (symbolicOptions .0)];
; advanceWindow [sampleWindow, recursion, []]
# $!!.nonunique-continuation
; advanceWindow [sampleWindow, recursion, [symbolicOptions .1, symbolicOptions .1]]
# $!!.nonunique-continuation

```
# 017.09c — Transport comparison actions and observe a balance

For a differing pair, Recurrence swaps the readings, but does not
swap the two original occurrences.
```
.differingWindow [1 (symbolicOptions .0), 1 (symbolicOptions .1)];
.differingReturn (advanceWindow [differingWindow, recurrence, symbolicOptions]);
; [(differingReturn .0) === (differingWindow .1), (differingReturn .1) = (differingWindow .0), (differingReturn .1) === (differingWindow .0)]
# [<>, <>, ()]
```
A Cell carries the binding of its refinement and the observed action
kind. Two independent binary refinements need not have a shared origin.
Directly comparing their Cells is still refused.

Transport only a preserve/reverse action into the target refinement:
choose the target's first admissible reading as a witness, compare it
with both alternatives, and select the unique Cell of the source kind.
The witness's choice of orientation does not affect the action kind.
Inputs here are Cells produced by the comparator and a pair of
admissible orientations of the target refinement. For Cartesian
encounters choose the left refinement as target. The output is a fresh
Cell together with named references to both source Cells: cell, left,
and right. This is a strip of comparison occurrences, not a claim of
independent Floor refinements.

The Cart follows the ordered encounter policy of
hc/hotel-xorridor-arithmetic.hc. It reuses the typed comparator at both
steps, with no XOR lookup, signed numbers or comparison across bindings.
```
.bOptions ([{b}, {!b}] & {orientation _});
.cellOptions {
  .options _;
  options & {compareOrientations [options .0, _]}
};
.aCells (cellOptions symbolicOptions);
.bCells (cellOptions bOptions);
.transportCell (.source, .options)^{
  .origin (options .0);
  .matches (options &| {
    .seen (compareOrientations [origin, _]);
    ((seen .1) = (source .1)) ? {[seen]}
  });
  (matches.# = 1) ? {matches .0} : {$!!.nonunique-transport}
};
.composeEncounter (.pair, .options)^{
  .leftCell (pair .0);
  .rightCell (pair .1);
  .transported (transportCell [rightCell, options]);
  .result (compareOrientations [leftCell, transported]);
  (result.# = 2) ? {[.cell result; .left leftCell; .right rightCell;]} : {$!!.incompatible-action-target}
};
.actionProduct (.leftCells, .rightCells, .options)^{
  (leftCells &|& rightCells) & {composeEncounter [_, options]}
};
.encounterCells {_ & {_.cell}};
.cellKinds {_ & {_.1}};
; aCells
# [[a, id], [a, con]]
; bCells
# [[b, id], [b, con]]
; compareOrientations [aCells .0, bCells .0]
# []
; compareOrientations [aCells .1, bCells .1]
# []
; bCells & {transportCell [_, symbolicOptions]}
# [[a, id], [a, con]]
; bCells & {transportCell [_, [symbolicOptions .1, symbolicOptions .0]]}
# [[a, id], [a, con]]
; composeEncounter [[aCells .0, bCells .0], bOptions]
# $!!.incompatible-action-target
.crossPairs (aCells &|& bCells);
.crossProduct (actionProduct [aCells, bCells, symbolicOptions]);
; encounterCells crossProduct
# [[a, id], [a, con], [a, con], [a, id]]
; encounterCells (actionProduct [bCells, aCells, bOptions])
# [[b, id], [b, con], [b, con], [b, id]]
.crossProvenance ((crossProduct |&| crossPairs) & {
  .e (_.0);
  .pair (_.1);
  [(e.left) === (pair .0), (e.right) === (pair .1), (e.cell) === (pair .0), (e.cell) === (pair .1)]
});
; crossProvenance
# [[<>, <>, (), ()], [<>, <>, (), ()], [<>, <>, (), ()], [<>, <>, (), ()]]
; [((crossProduct .0).cell) = ((crossProduct .3).cell), ((crossProduct .0).cell) === ((crossProduct .3).cell)]
# [<>, ()]
.aForms [forms .0, forms .1];
.bForms [{b}, {!b}];
.assignmentReads (assignments & {
  .env _;
  [aForms & {evaluateOrientation [_, env]}, bForms & {evaluateOrientation [_, env]}]
});
; assignmentReads & {.opts _; [(opts .0) & {_.1}, (opts .1) & {_.1}]}
# [[[“affirmed”, “opposed”], [“affirmed”, “opposed”]], [[“affirmed”, “opposed”], [“opposed”, “affirmed”]], [[“opposed”, “affirmed”], [“affirmed”, “opposed”]], [[“opposed”, “affirmed”], [“opposed”, “affirmed”]]]
.concreteAgreement (assignmentReads & {
  .opts _;
  .aRead (opts .0);
  .bRead (opts .1);
  (encounterCells (actionProduct [(cellOptions aRead), (cellOptions bRead), aRead])) = (encounterCells crossProduct)
});
; concreteAgreement
# [<>, <>, <>, <>]
```
Now observe the balance of comparison kinds. Keep the raw typed strip
and the Cart records; cancellation only operates on the projected
kind list. Partition by kind, Zip the two partitions to identify all
opposed pairs, then retain the unmatched tails. Zip truncates at the
shorter partition, so the tails contain at most one kind. The remaining
kind and its multiplicity are the proposed normal form. The cross-sum
relation from the existing Hotel arithmetic testdoc checks equality
of signed classes without performing signed subtraction.

These finite probes do not certify an integer ring or a universal
property. They exercise the typed action bridge and a structural
balance observation, including provenance of a balanced product.
```
.kindParts {
  .ks _;
  [(ks &| {(_ = idCell) ? {[_]}}),
    (ks &| {(_ = conCell) ? {[_]}})]
};
Basics <- './hc/basics.hc';
.from (Basics.from);
.dropHead {from [_, 1]};
; kindParts [idCell, conCell, idCell]
# [[id, id], [con]]
; [dropHead [], dropHead [idCell], dropHead [idCell, conCell]]
# [[], [], [con]]
; [from [[idCell, conCell], 0], from [[idCell, conCell], 2], from [[idCell, conCell], 3]]
# [[id, con], [], []]
.cancelKinds (.es, .cs)^{
  .paired ((es |&| cs).#);
  (from [es, paired]) + (from [cs, paired])
};
.normalizeKinds {
  .ks _;
  .parts (kindParts ks);
  (((parts .0).# + (parts .1).#) = ks.#) ? {cancelKinds parts} : {$!!.unknown-action}
};
.kindCounts {(kindParts _) & {_.#}};
.sameBalance (.leftKinds, .rightKinds)^{
  .l (kindCounts leftKinds);
  .r (kindCounts rightKinds);
  (((l .0) + (r .1)) = ((r .0) + (l .1)))
};
.balancedById (actionProduct [aCells, [bCells .0], symbolicOptions]);
.balancedByCon (actionProduct [aCells, [bCells .1], symbolicOptions]);
.balanceById (cellKinds (encounterCells balancedById));
.balanceByCon (cellKinds (encounterCells balancedByCon));
; [balanceById, balanceByCon]
# [[id, con], [con, id]]
; [normalizeKinds [], normalizeKinds balanceById, normalizeKinds balanceByCon]
# [[], [], []]
; [normalizeKinds [idCell], normalizeKinds [conCell], normalizeKinds [idCell, conCell, idCell], normalizeKinds [conCell, idCell, conCell]]
# [[id], [con], [id], [con]]
; normalizeKinds [idCell, 7]
# $!!.unknown-action
; [sameBalance [balanceById, []], sameBalance [balanceByCon, []], sameBalance [[idCell], []]]
# [<>, <>, ()]
; [balancedById.#, balancedByCon.#, (normalizeKinds balanceById).#, (normalizeKinds balanceByCon).#]
# [2, 2, 0, 0]
.balancedProvenance ((balancedByCon |&| aCells) & {
  .e (_.0);
  [(e.left) === (_.1), (e.right) === (bCells .1), (e.cell) === (e.left)]
});
; balancedProvenance
# [[<>, <>, ()], [<>, <>, ()]]
; cellKinds (encounterCells (actionProduct [[aCells .1], [bCells .1], symbolicOptions]))
# [id]
; [normalizeKinds (balanceById + [conCell]), normalizeKinds (balanceByCon + [idCell])]
# [[con], [id]]
; [balanceById, balanceByCon, balanceById + [idCell], balanceByCon + [conCell], [], [idCell], [conCell]] & {.ks _; sameBalance [ks, normalizeKinds ks]}
# [<>, <>, <>, <>, <>, <>, <>]

```
# 017.11b–c — The ordered Re-Entry Twist

Compose two ordered Xorridor strips on the same independent binary
Refinements. Their co-bound Cell comparisons give the destination.
In an active column precisely one of left, right and destination has
Identity; all three have Identity in an inactive column.

This is the additional selector proposed by 017.11b, not a consequence
of CORE alone. The first different stationary role marks the birth of
independence. Its cyclic order (left → right → destination → left)
chooses Recursion for a successor and Recurrence for a predecessor.
After birth each active column chooses Recursion. Without birth only
a nonempty Return (destination stationary throughout) advances once.
The tail rule is an explicit parameter for the sterile control.

Select an existing Refinement as a witness (the oldest); start with
two fresh occurrences of either admissible reading. Every step uses
advanceWindow, carrying its actual shared middle occurrence. No Twist
table, numeric Room addresses, signed product or extra axis enters the
constructor. At Floor zero the Identity reading is a convention.

Distinct lexical bindings are checked here. Independence of their
admissible choices is a contract of the symbolic Hotel, not a theorem
about arbitrary schemas just because the bindings differ.
```
.validTwistCell {
  .candidate _;
  (candidate.# = 2) ? {
    ((acceptOrientation candidate).# = 2) ? {
      ((candidate .1) = idCell) ? {<>} : {(candidate .1) = conCell}
    } : {()}
  } : {()}
};
.validDirection {
  .xs _;
  .valid ((xs &| {(validTwistCell _) ? {[1]}}).#);
  (valid = xs.#) ? {
    .unique ((xs &| {
      .binding (_.0);
      ((xs &| {((_.0) === binding) ? {[1]}}).# = 1) ? {[1]}
    }).#);
    unique = xs.#
  } : {()}
};
.twistColumn (.leftCell, .rightCell)^{
  .result (compareOrientations [leftCell, rightCell]);
  [.cell result; .left leftCell; .right rightCell;]
};
.stationaryRoles {
  .col _;
  [[“left”, col.left], [“right”, col.right], [“destination”, col.cell]] &| {
    (((_ .1) .1) = idCell) ? {[_ .0]}
  }
};
.activeTwistColumns {
  _ &| {
    .col _;
    .roles (stationaryRoles col);
    (roles.# = 1) ? {[[.role (roles .0); .source col;]]}
  }
};
.successorRole {
  (_ = “left”) ? {“right”} : {(_ = “right”) ? {“destination”} : {“left”}}
};
.twistStep (.previousWindow, .rule, .opts, .sourceCols, .why)^{
  .nextWindow (advanceWindow [previousWindow, rule, opts]);
  [.previous previousWindow; .next nextWindow; .sources sourceCols; .reason why;]
};
.emptyTrace {.win _; [.window win; .steps [];]};
.prependTrace (.step, .rest)^{
  [.window rest.window; .steps ([step] + rest.steps);]
};
.tailSteps (.pending, .win, .opts, .tailRule)^{
  (pending.# = 0) ? {emptyTrace win} : {
    .current (pending .0);
    .step (twistStep [win, tailRule, opts, [current.source], “tail”]);
    prependTrace [step, (tailSteps [(dropHead pending), step.next, opts, tailRule])]
  }
};
.birthSteps (.first, .pending, .win, .opts, .tailRule)^{
  (pending.# = 0) ? {
    (first.role = “destination”) ? {
      .step (twistStep [win, recursion, opts, [first.source], “return”]);
      prependTrace [step, (emptyTrace step.next)]
    } : {emptyTrace win}
  } : {
    .current (pending .0);
    .remaining (dropHead pending);
    (current.role = first.role) ? {birthSteps [first, remaining, win, opts, tailRule]} : {
      .step ((current.role = (successorRole first.role)) ?
        {twistStep [win, recursion, opts, [first.source, current.source], “birth”]} :
        {twistStep [win, recurrence, opts, [first.source, current.source], “birth”]});
      prependTrace [step, (tailSteps [remaining, step.next, opts, tailRule])]
    }
  }
};
.twistRead (.cols, .opts, .tailRule)^{
  .startWindow [1 (opts .0), 1 (opts .0)];
  .active (activeTwistColumns cols);
  .trace ((active.# = 0) ? {emptyTrace startWindow} :
    {birthSteps [active .0, (dropHead active), startWindow, opts, tailRule]});
  [.initial startWindow; .window trace.window; .steps trace.steps; .kind (windowLabel trace.window);]
};
.twistEncounter (.leftStrip, .rightStrip, .tailRule, .reverseWitness)^{
  (leftStrip.# = rightStrip.#) ? {
    (validDirection leftStrip) ? {
      (validDirection rightStrip) ? {
        .cols ((leftStrip |&| rightStrip) & {twistColumn _});
        .valid ((cols &| {((_.cell).# = 2) ? {[1]}}).#);
        (valid = leftStrip.#) ? {
          .reading ((cols.# = 0) ? {[.initial []; .window []; .steps []; .kind idCell;]} : {
            .binding ((leftStrip .0) .0);
            .witness [(acceptOrientation [binding, idCell]), (acceptOrientation [binding, conCell])];
            .opts (reverseWitness ? {[witness .1, witness .0]} : {witness});
            twistRead [cols, opts, tailRule]
          });
          [.left leftStrip; .right rightStrip; .columns cols; .destination (encounterCells cols);
            .initial reading.initial; .window reading.window; .steps reading.steps; .kind reading.kind;]
        } : {$!!.incompatible-refinements}
      } : {$!!.invalid-direction}
    } : {$!!.invalid-direction}
  } : {$!!.unequal-floors}
};
.faithfulTwist (.leftStrip, .rightStrip)^{twistEncounter [leftStrip, rightStrip, recursion, ()]};
.twistKind {(faithfulTwist _).kind};
; twistKind [[], []]
# id
; [twistKind [[aCells .0], [aCells .0]], twistKind [[aCells .0], [aCells .1]], twistKind [[aCells .1], [aCells .0]], twistKind [[aCells .1], [aCells .1]]]
# [id, id, id, con]
.directions2 (rooms & {xorridor [rooms .0, _]});
; directions2 & {.l _; directions2 & {twistKind [l, _]}}
# [[id, id, id, id], [id, con, con, id], [id, id, con, con], [id, con, id, con]]
; faithfulTwist [[aCells .0], []]
# $!!.unequal-floors
; faithfulTwist [[aCells .0], [bCells .0]]
# $!!.incompatible-refinements
; faithfulTwist [[aCells .0, aCells .1], [aCells .1, aCells .0]]
# $!!.invalid-direction
; faithfulTwist [[aCells .0], [[({a} .0), 7]]]
# $!!.invalid-direction
```
The third Refinement is an independent symbolic declaration, not an
address. The control replaces only the post-birth continuation, not
the destination, first turn, or operand histories.
```
.r <“affirmed”, “opposed”>;
.zero3 [{a}, {b}, {r}];
.p3 (xorridor [zero3, [{!a}, {b}, {r}]]);
.q3 (xorridor [zero3, [{a}, {!b}, {r}]]);
.pr3 (xorridor [zero3, [{!a}, {b}, {!r}]]);
.zeroDir3 (xorridor [zero3, zero3]);
.birthOnly (faithfulTwist [p3, q3]);
.twisted (faithfulTwist [pr3, q3]);
.sterile (twistEncounter [pr3, q3, recurrence, ()]);
.reversedWitness (twistEncounter [pr3, q3, recursion, <>]);
.ret (faithfulTwist [pr3, pr3]);
.stay (faithfulTwist [zeroDir3, zeroDir3]);
; [birthOnly.kind, twisted.kind, sterile.kind, twisted.destination = sterile.destination, reversedWitness.kind]
# [id, con, id, <>, con]
; [twisted.kind, twistKind [q3, pr3], cellKinds twisted.destination]
# [con, id, [con, con, con]]
; [ret.kind, stay.kind, ret.destination = stay.destination, ret.steps.#, stay.steps.#]
# [con, id, <>, 1, 0]
; [birthOnly.steps.#, twisted.steps.#, twisted.steps & {_.reason}, ret.steps & {_.reason}]
# [1, 2, [“birth”, “tail”], [“return”]]
; [birthOnly.kind = (twistKind [(directions2 .2), (directions2 .1)]), cellKinds birthOnly.destination]
# [<>, [con, con, id]]
```
Provenance: the input Cells and computed columns are retained; birth
holds both source columns, and each Re-Entry retains the middle
endpoint by identity but freshens the destination.
```
.birthRecord (twisted.steps .0);
.tailRecord (twisted.steps .1);
.twistProvenance ((twisted.columns |&| (pr3 |&| q3)) & {
  .col (_.0);
  .pair (_.1);
  [(col.left) === (pair .0), (col.right) === (pair .1), (col.cell) === (pair .0), (col.cell) === (pair .1)]
});
; twistProvenance
# [[<>, <>, (), ()], [<>, <>, (), ()], [<>, <>, (), ()]]
; [(twisted.left) === pr3, (twisted.right) === q3, (birthRecord.sources .0) === (twisted.columns .0), (birthRecord.sources .1) === (twisted.columns .1), (tailRecord.sources .0) === (twisted.columns .2)]
# [<>, <>, <>, <>, <>]
; [(birthRecord.previous) === (twisted.initial), (birthRecord.next .0) === (birthRecord.previous .1), (birthRecord.next .1) === (birthRecord.previous .0), (tailRecord.previous) === (birthRecord.next), (tailRecord.next .0) === (tailRecord.previous .1), (tailRecord.next .1) === (tailRecord.previous .0), (twisted.window) === (tailRecord.next)]
# [<>, <>, (), <>, <>, (), <>]
```
Execute the same Floor-2 experiment with concrete orientation assignments.
The directions are made by the concrete evaluation path already used
above, rather than filling pre-written Cell kinds.
```
.twistMatrix {.ds _; ds & {.l _; ds & {twistKind [l, _]}}};
.symbolicTwists (twistMatrix directions2);
.concreteTwists (assignments & {
  .env _;
  .ds (rooms & {evaluatedXorridor [[rooms .0, _], env]});
  (twistMatrix ds) = symbolicTwists
});
; concreteTwists
# [<>, <>, <>, <>]
```
The finite native probes are an implementation check. The selector's
all-Floor correspondence to the doubling law uses the induction in
017.11b, not extrapolation from the Floor-2 matrix. The uniform history
Cart and destination-wise balance are the next step.
