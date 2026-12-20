#!/usr/bin/env hc
```
The effect arrow (spec a25/24h)

`A -> B` registers the callback `B` on the value `A` holds. Every later
committed write of that value invokes `B` anew. Registering fires nothing, a
refused write fires nothing, and the arrow is the only effect syntax.

Run from the repository root: `deno task hc hc/effect-arrow.hc -t`.
```
; .log_ [.count 0; .tick_ {@count (count + 1);}; .set-count_ {@count _;};];
; .cell_ [.v 1; .put_ {@v _;};];
; cell_ -> {log_.tick_ ()};
; log_.count
# 0
```
Each committed write fires the callback once, however it is reached.
```
; cell_.put_ 2;
; log_.count
# 1
; .cell-twice {cell_.put_ 1; cell_.put_ 2; cell_.v};
; cell-twice ()
# 2
; log_.count
# 3
```
Registering the same callback twice registers it once. A closure written
twice is two callbacks.
```
; .cell3_ [.v 0; .put_ {@v _;};];
; .count3_ [.n 0; .tick_ {@n (n + 1);};];
; .tick3 {count3_.tick_ ()};
; cell3_ -> tick3;
; cell3_ -> tick3;
; cell3_.put_ 1;
; count3_.n
# 1
```
An arrow registered from inside a closure held in data registers like any
other, and fires on the next write.
```
; .fired_ [.n 0; .tick_ {@n (n + 1);}];
; .w_ [.n 0; .set_ {@n _;}];
; .armers [{w_ -> {fired_.tick_ ()}}];
; (armers & {_ ()}) .0;
; fired_.n
# 0
; w_.set_ 1;
; fired_.n
# 1
```
Two callbacks on one value both run, in registration order.
```
; .y_ [.n 10];
; .cell2_ [.v 0; .put_ {@v _;}];
; .log2_ [.count 0; .tick_ {@count (count + 1);}];
; .seen_ [.last 0; .set_ {@last _;}];
; cell2_ -> {seen_.set_ y_.n};
; cell2_ -> {log2_.tick_ ()};
; cell2_.put_ 1;
; [cell2_.v, seen_.last, log2_.count]
# [1, 10, 1]
```
Importing skips the examples and ends on a native true value.
```
[] = []
