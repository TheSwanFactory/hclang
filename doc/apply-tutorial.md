# Applying and iterating: a tutorial

HC has one verb. You write two values next to each other, and the left one — the
receiver — decides what that means (with help from double dispatch). Joining
text, calling a function, collecting into a list, and writing a file are all the
same move, which is why there is no assignment statement, no `for` loop, and no
method-call syntax to learn.

Every `;` line below is input you can type into the REPL, and every `#` line is
the answer it prints back. Input that itself ends in `;` is a statement, so it
answers nothing and no `#` line follows it.

> NOTE: This tutorial defines the model, and the interpreter implements it as of
> v0.15.0.

## Applying a value

### Text

Text joins, and a non-text argument contributes its spelling

```hc
; “a” “b”
# “ab”
; “n=” 42
# “n=42”
```

### Numbers

A number multiplies another number, repeats text, and repeats an array's
elements into a new array

```hc
; 2 3
# 6
; 2 “a”
# “aa”
; 2 [1, 2]
# [1, 2, 1, 2]
```

### Arrays

An array collects, so applying is how you push

```hc
; [] 1
# [1]
; [1, 2] 3
# [1, 2, 3]
```

### Nil

Nil, written `()`, is never collected, which is what makes a filter safe

```hc
; [1] ()
# [1]
```

### Closures

A closure is called, with the argument in the underscore

```hc
; {_ + 1} 2
# 3
; {“hi ” _} “bob”
# “hi bob”
```

### Conditionals

`?` and `:` are operators, and each applies its right operand to nil. Nil calls
a closure and leaves any other value as it is, so a branch may be written either
way

```hc
; 5 ? 3 : 1
# 3
; () ? {3} : {1}
# 1
```

`?` answers its branch unless the left side is `()` or `[]`, the two nos, and
`:` answers its branch only when the left side is `()`. A then-branch that
answers nil answers `[]`, so the else-branch does not run as well. `??` answers
the nil itself, and falls through

```hc
; 5 ? {()} : {1}
# []
; 5 ?? {()} : {1}
# 1
```

A branch written as a closure is folded from nil where it stands, not called, so
its underscore reads what the code around it reads (spec a28/08)

```hc
; {(_ .> 1) ? {_}} 5
# 5
; {(_ .> 1) ? {_ * 2}} 5
# 10
```

### Resources

Applying a text-store resource appends to its contents and answers the resource,
so a fold into one appends every element. `.<` replaces the contents. Other
resource implementations can define different behavior: applying a REST resource
to a request record performs an exchange and returns a response.

```hc
; './out.txt' “hello”
# './out.txt'
; [“ab”, “cd”] | './log.txt'
# './log.txt'
; './log.txt' “ef”
# './log.txt'
; './log.txt' | “”
# “abcdef”
; './log.txt' .< “new”
# './log.txt'
; './log.txt' | “”
# “new”
```

### Properties and elements

An HC object holds two kinds of contents, and telling them apart is the one
thing to learn before the operators. The typical object has keyed
**properties**, each written with a terminating `;`, and enumerated
**elements**, separated by `,` where the last separator is optional. Read a
property by name and an element by index.

```hc
; [.meta 1; 2, 3] .meta
# 1
; [.meta 1; 2, 3] .0
# 2
```

A value prints its properties first and its elements second, which is also the
order the doubled operators iterate them. A declaration prints once, from the
property plane it wrote. So when you want one value to be both a property and an
element, read it back explicitly. That read is the value at that moment, not a
live alias

```hc
; [.a 1; a, 2]
# [.a 1; 1, 2]
```

## Iterating

Both operators apply each element to the value on their right. They differ in
what becomes of each answer: `|` keeps it as the receiver for the next element
and hands you one value in total, while `&` keeps the answers apart and hands
you one per element.

Doubling either operator changes what gets applied rather than what happens to
the answer. `|` and `&` stream the elements and apply each value on its own,
while `||` and `&&` stream everything the value can be asked for — every
property you can see, then every indexed element — and apply a `[key, value]`
tuple, so a step knows which address it is looking at.

- `|` reduces values, `||` reduces tuples
- `&` maps values, `&&` maps tuples
- `&|` maps values and splices the answers into one array
- `|&` keeps the values that pass a test

## `|` reduces elements

`|` applies each element to the accumulator and keeps the answer as the
accumulator for the next one. What you start from is the combining rule: an
array collects, text joins, a number multiplies. Any receiver that answers
itself accumulates the way an array does. An empty source answers what you
started from, since that is the accumulator before any element arrives

```hc
; [1, 2, 3] | []
# [1, 2, 3]
; [1, 2, 3] | “”
# “123”
; [1, 2, 4] | 1
# 8
; [] | “seed”
# “seed”
```

A name applies like the value it names, so a named seed starts a reduce exactly
as its literal does. Collecting through a name never writes the name: the answer
is a fresh aggregate holding the same elements. That makes reducing one
aggregate into another the way to concatenate them

```hc
; .xs [1, 2];
; xs 3
# [1, 2, 3]
; xs
# [1, 2]
; [3, 4] | xs
# [1, 2, 3, 4]
```

A receiver can carry its own rule. An aggregate that declares `apply` is applied
by calling it, so any aggregate can accumulate. Spell it `apply_` when the rule
writes the receiver; the answer of each step is the receiver for the next, and
the result is the receiver itself, whose state you read by name

```hc
; .Summer {[.total _; .apply_ {@total (total + _);}]};
; ([1, 2, 4] | (Summer 0)) .total
# 7
```

The usual effect rules apply, because a declared application is a call: through
an immutable name it updates a copy and leaves the name alone, and through a
mutable name such as `summer_` it fills the receiver in place. A step that
answers nil keeps the receiver as it was, so a rule can decline an element

```hc
; .Max {[.best _; .apply {(_ .> best) ? {Max _}}]};
; ([3, 9, 4] | (Max 0)) .best
# 9
```

## `&` maps elements

`&` applies each element the same way and keeps the answers apart, one per
element. A closure is the usual receiver, though not the only one

```hc
; [1, 2, 3] & {_ * 2}
# [2, 4, 6]
; [“a”, “b”] & {“<” _ “>”}
# [“<a>”, “<b>”]
; [1, 2, 3] & “n=”
# [“n=1”, “n=2”, “n=3”]
```

The element is in the underscore, and there is no index; use `&&` when you need
one. A named closure works the same way and usually reads better

```hc
; .double {_ * 2};
; [1, 2, 3] & double
# [2, 4, 6]
```

Only elements are streamed, so properties stay behind, and a value with no
elements answers an empty array

```hc
; [.meta 1; 2, 3] & {_}
# [2, 3]
; [.a 1;] & {_}
# []
; [] & {_}
# []
```

A string streams its Unicode code points as inert character symbols, just like a
text resource. Their display is character text; they are not pending names or
operators. A character compares, orders and joins as the one-character text that
prints the same, so folding a text rebuilds it (spec a28/10c §1). A number
streams the positions it counts, down to zero: `3 & {_}` is `[2, 1, 0]` and `0`
streams nothing (spec a28/11).

```hc
; “abc” & {_}
# [“a”, “b”, “c”]
; “abc” | “”
# “abc”
; “abc” | ()
# “abc”
; [(“abc” .1) == “b”, (“abc” .1) .< “c”]
# [<>, <>]
; “é😀” && {_}
# [[.0, “é”], [.1, “😀”]]
; “” & {_}
# []
; 3 & {_}
# [2, 1, 0]
```

## `&|` splices the answers

`&|` maps as `&` does, then splices the answers into one array: each answer
contributes the elements `&` would hand out: an aggregate its elements, a text
its characters, and a plain value itself. A nil answer contributes nothing, so a
conditional can leave an element out as it builds something from the others

```hc
; [[1], [2, 3]] &| {_}
# [1, 2, 3]
; [1, 2, 3, 4] &| {(_ .> 2) ? {_ * 10}}
# [30, 40]
```

## `|&` keeps what passes

`|&` applies a test to each element, and keeps the element itself when the
answer is not `()` or `[]`. The element stays whole, where `&|` would take a
list or Bits apart. The Count of what is kept is how many passed

```hc
; [1, 2, 3, 4] |& {_ .> 2}
# [3, 4]
; [[1, 2], [], [3]] |& {(_ .#) .> 0}
# [[1, 2], [3]]
; ([1, 2, 3, 4] |& {_ .> 1}) .#
# 3
```

`.!` turns a test round, since `<>.!` is `[]` and `().!` is `<>`. Group what it
turns: `_ = 2.!` would ask for the opposite of 2, and a number has none

```hc
; [1, 2, 3] |& {(_ = 2).!}
# [1, 3]
```

A test should answer `<>` or a no, as a comparison and `~` do. Only `()` and
`[]` are false here, as they are to `?`, so a test that answers `0` keeps the
element. Ask a question of the number

```hc
; [1, 2, 3, 4] |& {_ %% 2}
# [1, 2, 3, 4]
; [1, 2, 3, 4] |& {(_ %% 2) = 1}
# [1, 3]
; [1, 2, 3, 4] |& {((_ %% 2) = 1).!}
# [2, 4]
```

A test that errors has said neither yes nor no, so which elements belong is not
known. The answer is its error, and not a list with the error in it, so a broken
test is never counted as one that passed. A type is not a test: it refuses what
is outside it. Ask with `~`

```hc
; [1, “a”, 3] |& {_ .> 2}
# $!.numeric-domain > “a” 2
; .Small <1, 2>; [1, 5] |& Small
# $!.type-error <1, 2> 5
; [1, 5] |& {_ ~ Small}
# [1]
```

## Naming the halves of a pair

`&|&` pairs every element with every other, and `|&|` pairs them by position.
Give what comes next a signature, and it names the two halves, which reads
better than `_ .0` and `_ .1`

```hc
; ([1, 2] &|& [3, 4]) & (.x, .y)^{x * y}
# [3, 4, 6, 8]
; ([1, 2, 3] |&| [3, 2, 1]) & (.x, .y)^{x - y}
# [-2, 0, 2]
; ([1, 2, 3] |&| [3, 2, 1]) |& (.x, .y)^{x .> y}
# [[3, 1]]
```

## Doubling takes tuples

`||` and `&&` widen the stream to the properties you can see, in declaration
order, then the elements by index, each arriving as a `[key, value]` tuple. The
key is the symbol that addresses the member, not a spelling of it. Mapping the
tuples is the shortest way to see the whole stream

```hc
; [10, 20] && {_}
# [[.0, 10], [.1, 20]]
; [.meta 9; 10, 20] && {_}
# [[.meta, 9], [.0, 10], [.1, 20]]
; [] && {_}
# []
```

Project by tuple position. Position 0 is the address that `&` withholds, and
because it is a symbol you can apply it to read the member it names

```hc
; [10, 20, 30] && {_ .0}
# [.0, .1, .2]
; [10, 20] && {_ .1 * 2}
# [20, 40]
```

A key is an address, not a number, but it has a position, and arithmetic moves
it. A key plus a number is the key that many places on, so `.0 + n` is how a
number becomes a key, and a key minus `.0` is its position as a number

```hc
; .n 2;
; [10, 20, 30] (.0 + n)
# 30
; [10, 20, 30] && {(_ .0) - .0}
# [0, 1, 2]
```

That makes changing one element a tuple map: name the key and the value, and
answer a new value where the key matches. Keys also order by position

```hc
; @at (.0 + 1);
; [10, 20, 30] && {.key (_ .0); .v (_ .1); (key = at) ? {v + 5} : {v}}
# [10, 25, 30]
; [.1 .< .2, .2 .< .1]
# [<>, ()]
```

`.0` already addresses the first element, so declaring it as a property is
refused rather than taking an address twice. The literal answers that refusal: a
key colliding with the aggregate's own addressing leaves nothing well-formed to
hand back

```hc
; [.0 9; 1, 2]
# $!.numeric-key .0
```

A refused _write_ is different, and leaves a value you can still inspect with
that one write undone

```hc
; [.A 1; .A 2; 3]
# [.A 1; ($!.is-constant .A); 3]
```

`||` reduces that same stream, threading the answer exactly as `|` does

```hc
; [.meta 9; 10, 20] || []
# [[.meta, 9], [.0, 10], [.1, 20]]
```

Reducing tuples does not rebuild the value they came from, because applying a
pair to an object does not merge it. The tuple stream is a way to read a value,
not a way to copy one.

## Reading a resource

Reading enumerates the elements supplied by a resource; for a text store these
are characters. The receiver shapes the result. A clock can supply an instant, a
binary REST read a bytestring, and a REST text read characters.

```hc
; './out.txt' | “”
# “hello”
; './out.txt' | []
# [“h”, “e”, “l”, “l”, “o”]
; './out.txt' & {_}
# [“h”, “e”, “l”, “l”, “o”]
```

A resource also publishes its URI parts by name, and reading one performs no
access. Those parts describe the reference, not the content, so they never
appear in a stream: a doubled read gives you indexed characters

```hc
; './out.txt' .path
# “./out.txt”
; './out.txt' && {_}
# [[.0, “h”], [.1, “e”], [.2, “l”], [.3, “l”], [.4, “o”]]
```

A missing file answers a refusal, which iteration collects like any other value
rather than raising

```hc
; './missing.txt' | []
# [$!.resource-absent './missing.txt']
```

See [REST grants](extra/rest-resource.md) for reads, request-record application
and completion-aware write folds. URI evaluation itself does not access the
resource; the host supplies its authority.

## Where the current release differs

Nowhere: this model is what v0.15.0 does, and `apply.hc` pins every part of it
to an executable expectation.

One detail worth knowing, because it looks like an exception and is not. A
declaration answers the value it binds, so an unterminated declaration is an
element as well as a property, and a terminated one is a property only. A
property-only value is written with `;` after each declaration.

```hc
; [.a 1; 2]
# [.a 1; 2]
; (.a 1, .b 2)
# (.a 1; .b 2; 1, 2)
; (.a 1; .b 2;) & {_}
# []
```

Before v0.15.0 the single operators were assigned the other way around: `|`
mapped and `&` reduced, seeded from the first element, `&&` mapped the
properties alone with the key in the dot parameter, and `||` was unbound.
`apply.hc` records the decisions behind the model that replaced it, and why each
one was taken.
