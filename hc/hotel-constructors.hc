#!/usr/bin/env hc
```
# Shared symbolic Hotel constructors

Construct from caller-bound binary Refinements. The ordered faithful
selector is an explicit choice, not a CORE axiom. No fixtures or claims
run when this library is imported.
```
.Orientation <“affirmed”, “opposed”>;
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
.isKind {(_ = idCell) ? {<>} : {_ = conCell}};
.comparePayloads (.left, .right)^{(left = right) ? {idCell} : {conCell}};
.compareKinds (.left, .right)^{
  (isKind left) ? {(isKind right) ? {comparePayloads [left, right]} : {$!!.unknown-action}} : {$!!.unknown-action}
};
.compatibleReadings (.left, .right)^{
  (isKind left) ? {isKind right} : {(left ~ Orientation) ? {right ~ Orientation} : {()}}
};
.compareOrientations (.left, .right)^{
  (left.# = 2) ? {
    (right.# = 2) ? {
      ((left .0) === (right .0)) ? {
        ((acceptOrientation left).# = 2) ? {
          (compatibleReadings [left .1, right .1]) ? {[left .0, (comparePayloads [left .1, right .1])]} : {[]}
        } : {[]}
      } : {[]}
    } : {[]}
  } : {[]}
};
.cell (.left, .right)^{compareOrientations [(orientation left), (orientation right)]};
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
.opposeValue {
  (_ = “affirmed”) ? {“opposed”} : {“affirmed”}
};
.windowCell {compareOrientations _};
.windowLabel {(windowCell _) .1};
.reentryCell (.previous, .proposed)^{
  compareOrientations [(windowCell previous), (windowCell proposed)]
};
.recurrence {((reentryCell _) .1) = idCell};
.recursion {((reentryCell _) .1) = conCell};
.advanceWindow (.pair, .accept, .options)^{
  .middle (pair .1);
  .matches (options &| {(accept [pair, [middle, _]]) ? {[_]}});
  (matches.# = 1) ? {[middle, 1 (matches .0)]} : {$!!.nonunique-continuation}
};
.cellOptions {
  .options _;
  options & {compareOrientations [options .0, _]}
};
.transportCell (.source, .options)^{
  (validTwistCell source) ? {
    .origin (options .0);
    .matches (options &| {
      .seen (compareOrientations [origin, _]);
      ((seen .1) = (source .1)) ? {[seen]}
    });
    (matches.# = 1) ? {matches .0} : {$!!.nonunique-transport}
  } : {$!!.invalid-action}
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
.kindParts {
  .ks _;
  [(ks &| {(_ = idCell) ? {[_]}}),
    (ks &| {(_ = conCell) ? {[_]}})]
};
Basics <- './hc/basics.hc';
.from (Basics.from);
.dropHead {from [_, 1]};
.cancelKinds (.es, .cs)^{
  .paired ((es |&| cs).#);
  (from [es, paired]) + (from [cs, paired])
};
.normalizeKinds {
  .ks _;
  .parts (kindParts ks);
  (((parts .0).# + (parts .1).#) = ks.#) ? {cancelKinds parts} : {$!!.unknown-action}
};
.validKinds {.ks _; .parts (kindParts ks); (((parts .0).# + (parts .1).#) = ks.#)};
.kindCounts {.ks _; (validKinds ks) ? {(kindParts ks) & {_.#}} : {$!!.unknown-action}};
.sameBalance (.leftKinds, .rightKinds)^{
  .answer ((validKinds leftKinds) ? {
    (validKinds rightKinds) ? {
      .l (kindCounts leftKinds);
      .r (kindCounts rightKinds);
      [(((l .0) + (r .1)) = ((r .0) + (l .1)))]
    } : {[$!!.unknown-action]}
  } : {[$!!.unknown-action]});
  answer .0
};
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
      .rule ((current.role = (successorRole first.role)) ? {recursion} : {recurrence});
      .step (twistStep [win, rule, opts, [first.source, current.source], “birth”]);
      prependTrace [step, (tailSteps [remaining, step.next, opts, tailRule])]
    }
  }
};
.twistRead (.cols, .opts, .tailRule)^{
  .startWindow [1 (opts .0), 1 (opts .0)];
  .active (activeTwistColumns cols);
  .trace ((active.# = 0) ? {emptyTrace startWindow} : {birthSteps [active .0, (dropHead active), startWindow, opts, tailRule]});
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
.baseOf (.word, .bases)^{
  bases &| {((_ .0) === word) ? {[_]}}
};
.evaluateOrientation (.form, .env, .bases)^{
  .descriptor (orientation form);
  (descriptor.# = 2) ? {
    .word (descriptor .0);
    .matches (baseOf [word, bases]);
    (matches.# = 1) ? {
      .read [((matches .0) env)];
      ((read .0) ~ Orientation) ? {
        .value (read .0);
        .actual (((descriptor .1) = conCell) ? {opposeValue value} : {value});
        [word, actual]
      } : {[]}
    } : {[]}
  } : {[]}
};
```
A direction is an ordered, independent strip of typed Cells. The same
projected comparison kernel also serves the finite display-only arithmetic.
A history is an occurrence-bearing record, constructed on a nonempty Floor;
the scalar subcarrier is Return on Floor 1, not a Floor-0 action.
```
.witnessOptions {.binding _; [(acceptOrientation [binding, idCell]), (acceptOrientation [binding, conCell])]};
.directionRows {.bases _;
  (bases.# = 0) ? {[[]]} : {
    .opts (witnessOptions ((bases .0) .0));
    .rest (directionRows (dropHead bases));
    opts &| {.o _; rest & {[o] + _}}
  }
};
.historyLeaf {.dir _;
  (dir.# = 0) ? {$!!.empty-history-floor} : {
    (validDirection dir) ? {
      [.destination dir; .action ((witnessOptions ((dir .0) .0)) .0); .source dir;]
    } : {$!!.invalid-direction}
  }
};
.sameDirection (.left, .right)^{
  (left.# = right.#) ? {
    ((left |&| right) &| {.p _; (((p .0) .0) === ((p .1) .0)) ? {(((p .0) .1) = ((p .1) .1)) ? {[1]}}}).# = left.#
  } : {()}
};
.historyJoin (.left, .right)^{
  .a left.destination;
  .b right.destination;
  (a.# = b.#) ? {
    (a.# = 0) ? {$!!.empty-history-floor} : {
      .twist (faithfulTwist [a, b]);
      .opts (witnessOptions ((a .0) .0));
      .first (composeEncounter [[left.action, right.action], opts]);
      .turn [((a .0) .0), twist.kind];
      .combined (composeEncounter [[first.cell, turn], opts]);
      [.left left; .right right; .destination twist.destination; .action combined.cell; .twist twist; .inherited first; .combined combined;]
    }
  } : {$!!.unequal-floors}
};
.historyCart (.left, .right)^{(left &|& right) & {historyJoin _}};
.destinationKinds (.targetDirection, .histories)^{
  histories &| {.h _; (sameDirection [targetDirection, h.destination]) ? {[h.action .1]}}
};
.destinationBalance (.targetDirection, .histories)^{normalizeKinds (destinationKinds [targetDirection, histories])};
```
Display adapters: existing literate witnesses present the two Cell kinds
as 0 and 1. The numeric spelling is not the comparison law. In these
finite examples an address is an index in the generated direction list.
```
.kindForBit {(_ = 0) ? {idCell} : {(_ = 1) ? {conCell} : {$!!.unknown-action}}};
.bitForKind {(_ = idCell) ? {0} : {(_ = conCell) ? {1} : {$!!.unknown-action}}};
.displayKinds {_ & {kindForBit _}};
.displayBits {_ & {bitForKind _}};
.compareBits (.left, .right)^{bitForKind (compareKinds [(kindForBit left), (kindForBit right)])};
.pointwiseBits (.left, .right)^{
  (left.# = right.#) ? {(left |&| right) & {compareBits _}} : {$!!.unequal-floors}
};
.pairRows (.left, .right)^{left & {.x _; right & {[x, _]}}};
.composeRows {_ & {.row _; row & {compareBits _}}};
.flatten {_ &| {_}};
.productBits {flatten (composeRows (pairRows _))};
.tallyBits {kindCounts (displayKinds _)};
.sameBits (.left, .right)^{sameBalance [(displayKinds left), (displayKinds right)]};
.at (.xs, .i)^{xs (.0 + i)};
.range {.n _; (n = 0) ? {[]} : {(range ((n - 1).#)) + [((n - 1).#)]}};
.prefix (.xs, .n)^{(range n) & {at [xs, _]}};
.displayDirections {.bases _; (directionRows bases) & {displayBits (cellKinds _)}};
.addressFor (.directions, .direction)^{
  .matches ((range directions.#) &| {.i _; (sameDirection [(at [directions, i]), direction]) ? {[i]}});
  (matches.# = 1) ? {matches .0} : {$!!.unknown-direction}
};
.compareDirections (.left, .right)^{
  .cols ((left |&| right) & {twistColumn _});
  (left.# = right.#) ? {(((cols &| {((_.cell).# = 2) ? {[1]}}).#) = left.#) ? {encounterCells cols} : {$!!.incompatible-refinements}} : {$!!.unequal-floors}
};
.directionTriads {.dirs _;
  (range dirs.#) &| {.i _; (range dirs.#) &| {.j _;
    (i .< j) ? {
      .k (addressFor [dirs, (compareDirections [(at [dirs, i]), (at [dirs, j])])]);
      (j .< k) ? {[[i, j, k]]}
    }
  }}
};
