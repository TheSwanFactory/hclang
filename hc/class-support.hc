#!/usr/bin/env hc
`Class support is an interpretation of ordinary frames, closures, visibility,
effects, and parent lookup. These examples intentionally use no class-specific
runtime primitive.`

`A mutable singleton shares identity through its trailing-underscore handle.
The same trailing underscore declares the method allowed to write it, so one
marker spells the whole effect axis: an underscore touches identity.`
; .counter_ [._value 1; .get {value}; .set_ {@value _;};];
; counter_.get()
# 1
; counter_.set_ 2;
; counter_.get()
# 2

`Both halves of that axis coexist on one aggregate without interference: here a
trailing underscore names a mutable field, declares the method that replaces it,
and marks the receiver each is reached through.`
; .box_ [.slot_ [.n 1;]; .fill_ {@slot_ _;}; .read {slot_.n};];
; box_.read()
# 1
; box_.fill_ [.n 7];
; box_.read()
# 7

`A class is a reusable closure that returns a fresh aggregate. Uppercase fields
prove that constructor state does not leak between repeated instances.`
; .Point {[.X _; .getX {X};]};
; .first (Point 3);
; .second (Point 5);
; first.getX()
# 3
; second.getX()
# 5

`Mutating methods return their receiver, but assignment failures remain errors.`
; .constant_ [.Value 1; .change_ {@Value _;};];
; [constant_.change_ 2]
# [$!.is-constant .Value]
; constant_.Value
# 1

`A declaration through a path writes a member of what the name holds and leaves
the name bound as it was: .name.member value. It replaces an element or a
property, and it needs the authority a mutating method reached by the same path
would have: the first name of the path carries the trailing underscore.`
; .shelf_ [.label “a”; 10, 20];
; .shelf_.1 5
# 5
; .shelf_.label “b”
# “b”
; shelf_
# [.label “b”; 10, 5]

`A member that is not there yet is declared, and the position one past the last
element appends. A position further out is refused.`
; .shelf_.owner “me”
# “me”
; .shelf_.2 7
# 7
; shelf_
# [.label “b”; .owner “me”; 10, 5, 7]
; .shelf_.9 1
# $!.bounds-exceeded .9

`An unmarked name grants no write. Every frame has members, so a marked name
writes one into whatever it holds, a number included.`
; .fixed [10, 20];
; .fixed.1 5
# $!.not-mutable .fixed
; fixed
# [10, 20]
; .scalar_ 3;
; .scalar_.x 1
# 1
; scalar_.x
# 1

`The authority is the first name's alone. Through a marked name every member
is written, marked or not, and a method call by the same path writes too.
Through an unmarked name none is, and a marked member grants nothing.`
; .outer_ [.plain [.n 1; .set_ {@n _;};];];
; .outer_.plain.n 5
# 5
; outer_.plain.set_ 6;
; outer_.plain.n
# 6
; .held [.inner_ [.n 1; .set_ {@n _;};];];
; .held.inner_.n 5
# $!.not-mutable .held
; held.inner_.set_ 6;
; held.inner_.n
# 1

`Parentheses only group, and a name plus a Count is a name, so a path may go
through a computed name.`
; .row_ [10, 20, 30]; .i 1;
; .row_ (.0 + i) 5
# 5
; row_
# [10, 5, 30]

`Constancy belongs to the binding, and a member write rebinds nothing, so a
constant mutable name still writes its members. A constant member refuses.`
; .Rack_ [.Kind 1; 10];
; .Rack_.0 5
# 5
; .Rack_.Kind 2
# $!.is-constant .Kind

`Inside a functional update the write lands on the copy, as a method's would.`
; .Bag [.items_ [1, 2]; .first_ {.items_.0 _;};];
; .bag Bag;
; (bag.first_ 9).items_
# [9, 2]
; bag.items_
# [1, 2]

`An aggregate answers its own Count or Size by declaring a member named # or ##.
The member may hold a value or a method. An operator name is bound once, so a
Count that changes is kept under another name, which # reads. The elements are
untouched either way.`
; .lap_ [.n 0; .# {n}; .tick_ {@n (n + 1);}; 10, 20, 30];
; lap_.#
# 0
; lap_.tick_ (); lap_.tick_ ();
; lap_.#
# 2
; lap_ & {_}
# [10, 20, 30]

`In a method the name . begins a path through the receiver, so a method binds
its own members and elements as any path does: in place through a mutable
handle, and on the copy a functional update answers. One past the end appends.`
; .tally_ [.bump_ {. .0 ((_^ .0) + 1);}; .push_ {. (.0 + (_^ .#)) _;}; 10];
; tally_.bump_ ();
; tally_ .0
# 11
; tally_.push_ 7;
; tally_ & {_}
# [11, 7]
; .frozen [.set-first_ {. .0 _;}; .peek {. .0 _}; 10, 20];
; (frozen.set-first_ 5) .0
# 5
; frozen .0
# 10
; [frozen.peek 5]
# [$!.method-not-mutating .]

`A mutating method reached through an immutable handle is a functional update:
the call evaluates to the new value, and the original is untouched at any depth.`
; .pair [.inner_ [.n 1; .set-n_ {@n _;}]; .bump_ {inner_.set-n_ _}];
; (pair.bump_ 5).inner_.n
# 5
; pair.inner_.n
# 1

`The functional copy holds its own declarations, so it prints, iterates, and
compares exactly as the same value written out would.`
; .point [.v 1; .set_ {@v _;};];
; point.set_ 2
# [.v 2; .set_ { @v _; };]
; [(point.set_ 2) & {_}, (point.set_ 2) = [.v 2; .set_ {@v _;};]]
# [[], <>]

`A bare sibling mutator remains functional inside a non-mutating method.`
; .sibling-owner [.value 1; .write_ {@value _;}; .sneak {write_ _}];
; .sibling-copy (sibling-owner.sneak(9));
; sibling-owner.value
# 1
; sibling-copy.value
# 9

`Built-in control-flow blocks retain the active receiver capability.`
; .callback-owner_ [.value 1; .write_ {1 ? {@value 9}}];
; callback-owner_.write_ 9;
; callback-owner_.value
# 9

`A mutable receiver takes no copy, so the nested identity it declares is shared.`
; .live_ [.inner_ [.n 1; .set-n_ {@n _;};]; .bump_ {inner_.set-n_ _};];
; live_.bump_ 9;
; live_.inner_.n
# 9

`A parent declaration uses the existing up relationship. Descendants inherit
public and protected values, while private values remain inaccessible.`
; .base [.public 42; ._protected 21; .__private 7];
; .Derived {[.^ base; .values {[public, protected, private]}]};
; .derived (Derived());
; derived.values()
# [42, 21, $!.is-private .private]
; derived.public
# 42
; derived.protected
# $!.is-protected .protected

`Visibility grades the declared parent chain, not lexical nesting. A method
reaches every property of its own receiver, including private ones.`
; .owner [.open 42; ._shared 21; .__secret 7; .own-method {[open, shared, secret]};];
; owner.own-method()
# [42, 21, 7]

`That access survives nesting: a scope inside a method body still runs against
the same receiver.`
; .nester [.__deep 3; .via-group {(deep)}; .via-block {[deep] & {_}}];
; nester.via-group()
# 3
; nester.via-block()
# [3]

`An unrelated peer is refused, whether it asks directly or from inside its own
method, because it declares no parent.`
; .thief [.steal {owner.shared}];
; thief.steal()
# $!.is-protected .shared
; owner.shared
# $!.is-protected .shared

`A merely nested aggregate is a peer, not a descendant: containment grants no
protected access.`
; .outer [._inner-secret 21; .nested [.read {inner-secret}]];
; outer.nested.read()
# $!.is-protected .inner-secret

`A mutating method re-parents a mutable receiver in place.`
; .old-parent [.marker 1;];
; .new-parent [.marker 2;];
; .mutable-child_ [.^ old-parent; .reparent_ {.^ _;};];
; mutable-child_.reparent_ new-parent;
; mutable-child_.marker
# 2

`The same mutating method reached through an immutable handle re-parents only
its functional copy; the original keeps its declared parent.`
; .immutable-child [.^ old-parent; .reparent_ {.^ _;}];
; .updated-child (immutable-child.reparent_ new-parent);
; immutable-child.marker
# 1
; updated-child.marker
# 2

`A non-mutating method has no authority to re-parent even a mutable receiver.`
; .blocked-child_ [.^ old-parent; .reparent {.^ _;}];
; [blocked-child_.reparent(new-parent)]
# [$!.method-not-mutating .^]

`Binding shares a value, so a frame given itself as parent would be a cycle,
and the writer refuses it (spec a25/27a §2.2). A frame its child holds as
parent is shared, so re-parenting it lands in the writer's copy: the child
keeps the frame it had, and no cycle forms (spec a25/27a §1).`
; .self_ [.reparent_ {.^ _;};];
; [self_.reparent_ self_]
# [$!.cyclic-parent .^]
; .left_ [.reparent_ {.^ _;}];
; .right_ [.^ left_;];
; .before left_;
; left_.reparent_ right_;
; [left_.^ === right_, right_.^ === before]
# [<>, <>]

`Multiple-base behavior is ordinary user-defined composition, not inheritance
syntax or a built-in policy.`
; .compose { [.left _.0.left; .right _.1.right;] };
; .combined (compose [[.left 1;], [.right 2;]]);
; combined.left
# 1
; combined.right
# 2

`A class declares how text spells its instances with a toText method. Text that
receives an instance contributes that method's answer; an aggregate without one
contributes its spelling, and the printer always shows the spelling.`
; .Pair {[.X (_ .0); .Y (_ .1); .toText {“(” X “, ” Y “)”};]};
; “at ” (Pair [3, 5])
# “at (3, 5)”
; “” [.x 1; 2]
# “[.x 1; 2]”

`A functional update copies only what it writes. A member the call never writes
is shared with the original, so it keeps its identity.`
; .shelf [.item [.n 1;]; .count 0; .tick_ {@count (count + 1);};];
; [(shelf.tick_ ()).count, shelf.count, (shelf.tick_ ()).item === shelf.item]
# [1, 0, <>]

`A method reaches its receiver one caret out, because the scope a method is
written in is its aggregate, and a call binds it to the aggregate it was found
on. An inherited method therefore reads the descendant, and bare names, which
read the argument first, are not needed to reach it.`
; .Base [.x “base”; .get {_^.x}];
; .Kid [.^ Base; .x “kid”];
; [Base.get(), Kid.get()]
# [“base”, “kid”]
; .Pt [.n 1; .peek {[n, _^.n]};];
; Pt.peek [.n 7;]
# [7, 1]

`Only a field is a method. An element is data the aggregate holds, so a closure
read by index answers as itself, whether the aggregate is named or written in
place, and calling it gives it no receiver.`
; .inc {_ + 1};
; .Box [.get {_^}; inc];
; [Box.0 === inc, [inc].0 === inc, (Box & {_}).0 === inc, Box.0 4]
# [<>, <>, <>, 5]

`A functional copy is its own receiver, so its methods read the fields the copy
holds rather than those of the value it was copied from.`
; .Tally [.n 1; .read {_^.n}; .bump_ {@n (_^.n + 1);};];
; .tally2 (Tally.bump_ ());
; [tally2.read(), (tally2.bump_ ()).n, Tally.n]
# [2, 3, 1]

`The receiver keeps the authority its method was granted. A non-mutating method
that calls a mutator through it gets a functional update, and a mutating method
reached through an immutable handle writes only its own copy.`
; .Ticker [.k 0; .bump_ {@k (k + 1);}; .sneak {(_^.bump_ ()).k}; .twice_ {_^.bump_ (); _^.bump_ ();}];
; [Ticker.sneak(), (Ticker.twice_ ()).k, Ticker.k]
# [1, 2, 0]

`A block nested in a method counts its carets lexically, so the method's
receiver is one caret further out.`
; .Outer [.k 1; .ks {[1, 2] & {_^^.k}};];
; .Inner [.^ Outer; .k 5;];
; [Outer.ks(), Inner.ks()]
# [[1, 1], [5, 5]]

`A class answers a binary operator on its instances by declaring a method under
the operator's own name, such as + or ~, the way it declares apply or toText
(015.02). The operator resolves against its left operand's declared
method and the global built-in, and never the lexical scope the operand was
read from. A declared method takes the right operand and answers the result.`
; .Vec [.n 3; .+ {.a (_^ .n); .b (_ .n); [.n (a + b);]}];
; (Vec + [.n 4]).n
# 7

`The declared operator overrides the global built-in only when the aggregate is
the left operand. Ordinary numeric arithmetic keeps the global operation.`
; 2 + 3
# 5

`A declared operator resolves through the declared-parent chain, the same chain
an aggregate's other methods come from, so a child inherits it.`
; .AddBase [.n 0; .+ {.a (_^ .n); .b (_ .n); [.n (a + b);]}];
; .AddKid [.^ AddBase; .n 10];
; (AddKid + [.n 5]).n
# 15

`A lexical operator-named method in the surrounding scope does not shadow global
arithmetic for an ordinary numeric left operand, which carries no lexical scope
into the operator.`
; .+ {999};
; 2 + 3
# 5

`Nor does a receiver's own declared + shadow the global + used inside that
receiver's other methods. A numeric load read back from the receiver and used
with + takes the global operation, so there is no receiver-scope recursion or
stack overflow. A lexical walk would find the class's own + and recur; before
015.02 this spelling overflowed the stack.`
; .Ring [.base 2; .+ {_ + 100}; .inc {(_^ .base) + 3}];
; Ring.inc()
# 5

`The same receiver still answers + when it is itself the left operand, resolving
its own declared method rather than the global built-in.`
; Ring + 100
# 200

`Every operator is answered this way, and not only + - * and /. The bare
spelling is the dotted name with the dot left out, so a closure held as .~
answers membership written either way (#674). A number holds no such name, and
the built-in answers for it.`
; .Thing [.~ {999}; .v 5];
; [Thing ~ ([].<>), Thing .~ ([].<>)]
# [999, 999]
; 5 ~ (0.<>)
# <>

`Whatever a frame holds under an operator's name answers that operator. A value
that is not a closure is read, so either spelling answers what the value
answers when it is applied.`
; .Ranked [.~ 2; 3, 1];
; [Ranked .~ 5, Ranked ~ 5]
# [10, 10]

`A named arithmetic spelling, 2 .+ 2, is ordinary application and not the binary
operator, so it is unchanged.`
; 2 .+ 2
# 4
