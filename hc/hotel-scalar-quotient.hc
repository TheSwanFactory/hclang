#!/usr/bin/env hc
```
# Hotel scalar quotient under changes of representative

[Stress 010.05](https://nightly.quilttest.com/b/protology/packages/math/shtuka/tree/189f6550831ef39b2236152b32037197709a1ce3048b192ba947a7fa620f9763/issues/010-stress-testing-final-results/010.05-Stress-Figure-017-verdict.md)

This is a complementary bounded check using an independent integer
oracle against the shared constructors. The independent clean rerun
of the existing testdocs requested in Stress 010.05 is a separate task.

Construct Stay and Return on one binary refinement. Label the fixtures
by hand before reading any action. Native signed arithmetic on these
labels supplies the oracle. The implementation under test supplies
the histories and their normal forms.
```
Hotel <- './hc/hotel-constructors.hc';
.a <“affirmed”, “opposed”>;
.dirs (Hotel.directionRows [{a}]);
.home (dirs .0);
.stay (Hotel.historyLeaf home);
.away (Hotel.historyLeaf (dirs .1));
.ret (Hotel.historyJoin [away, away]);
.balance {Hotel.destinationBalance [home, _]};
; [balance [away], balance [away, stay]]
# [[], [id]]
; [balance [], balance [stay], balance [ret], balance [stay, ret]]
# [[], [id], [con], []]
; balance (Hotel.historyCart [[ret], [ret]])
# [id]
```
Read the surviving kinds directly. A signed total alone would miss
incomplete cancellation. Check that every survivor is recognized
and that no opposite pair remains. Also count raw occurrences at
home so that losing a balanced pair cannot silently pass.
```
.inspectScalar {.hs _;
  .ks (balance hs);
  .p ((ks &| {(_ = Hotel.idCell) ? {[1]}}).#);
  .m ((ks &| {(_ = Hotel.conCell) ? {[1]}}).#);
  [(Hotel.destinationKinds [home, hs]).#, (p - m), ((p + m) = ks.#), ((p * m) = 0)]
};
.fixtures [[[], 0], [[stay], 1], [[ret], (0 - 1)],
  [[stay, stay], 2], [[stay, ret], 0], [[ret, stay], 0], [[ret, ret], (0 - 2)],
  [[ret, stay, stay], 1], [[stay, ret, ret], (0 - 1)]];
.checkPair (.x, .y)^{
  .xs (x .0);
  .ys (y .0);
  .u (x .1);
  .v (y .1);
  .got [(inspectScalar (xs + ys)), (inspectScalar (Hotel.historyCart [xs, ys])),
    (Hotel.sameBalance [(Hotel.destinationKinds [home, xs]), (Hotel.destinationKinds [home, ys])])];
  .want [[(xs.# + ys.#), (u + v), <>, <>], [(xs.# * ys.#), (u * v), <>, <>], (u = v)];
  got = want
};
.pairs (fixtures &|& fixtures);
; pairs.#
# 81
; (pairs &| {(checkPair _) ? {[]} : {[1]}}).#
# 0
```
## Negative controls

Give Return the wrong label +1. Both the self-pair and its pairing
with Stay must fail the combined oracle check. Inspect the product
and sum separately: the square reads +1 under either sign hypothesis,
whereas the sum with Stay reads zero and the wrong label predicts +2.
Then replace a balanced product by the empty list. Its signed value
survives while the raw count fails.
```
.wrong [[ret], 1];
; [(checkPair [wrong, wrong]), (checkPair [wrong, [[stay], 1]])]
# [(), ()]
; [inspectScalar (Hotel.historyCart [[ret], [ret]]), inspectScalar ([ret] + [stay])]
# [[1, 1, <>, <>], [2, 0, <>, <>]]
.zeroCart (Hotel.historyCart [[stay, ret], [ret]]);
; [inspectScalar zeroCart, inspectScalar []]
# [[2, 0, <>, <>], [0, 0, <>, <>]]
; (inspectScalar zeroCart) = (inspectScalar [])
# ()
