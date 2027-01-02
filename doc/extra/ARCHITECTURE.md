# HC Architecture

How the interpreter is built, and why. Each `spec/` file records a decision as
it was made; this document describes the design as it stands now. Rules an
editor must not break are in the AGENTS.md files, which link back here.

## Pipeline

HC processes code through a stateless lexical boundary before its familiar
Lex/Parse/Eval stages:

1. **Symbolicate** - String → `FrameSymbol`
2. **Sigilize** - Symbol + active lexical Frame → routed scan decision
3. **Lex** - Syntax-owned lexical state → Token or structural action
4. **Parse** - Tokens/actions → Frames (AST)
5. **Eval** - Frames → Results

Sigilizer holds no input state. Registered families advertise an immutable
static `SYNTAX` descriptor carrying their `SIGIL_STARTS` metadata and their own
recognition decisions through the neutral protocol in `lib/scan.ts`. Recognition
is class-side and stateless, so `Lex` never constructs a value to ask a question
about syntax; construction happens only through the descriptor's explicit value
factory.

A Sigil start selects one of two lexical paths. `atom` mode reads a
single-delimiter atom, where asymmetric delimiters nest by matching pairs. `run`
mode reads a family whose maximal run length selects nesting depth: an odd run
opens, an equal run closes, an even run is empty, and a longer interior run is
an error. Documents (`` ` ``) and ASCII-quoted strings (`"`) share that one
rule, so run length never selects a type.

Sigilizer is a stateless phase driver. Input-dependent state remains in the
active `Lex` or syntax-specific Frame. Those Frames return the neutral scan
decisions defined in `lib/scan.ts`; Sigilizer alone routes consume, completion,
redispatch, transition, and lexical failure.

Families that participate in source recognition publish an immutable static
`SYNTAX` descriptor instead of exposing a constructor to the lexer:

- `SIGIL_STARTS` advertises the source characters and lexical modes the family
  owns;
- `recognize(symbol, source, context)` decides what one source Symbol does to
  the lexeme accumulated so far;
- `finish(source)` completes or rejects the lexeme at physical EOF; and
- `fromSource(source)` builds the runtime value, or throws for a family whose
  values never come from source.

Recognition is a property of the family, not of a value: it is stateless, so
`lib/frames/atom-syntax.ts` supplies the shared rules and no family needs a
receiver class. A family that genuinely accumulates lexical state, such as
`FrameBytePayload`, is installed by a `Transition` and keeps instance
`scan()`/`finishInput()` methods. `Frame.scan()` therefore means runtime double
dispatch everywhere else.

The lexer finds what reads a character by looking the character up in its syntax
table. A key of that table is a character, or a class of characters written as a
pattern between slashes, such as `/[1-9]/`. Reading a key as a pattern is the
lexer pipe's own lookup, `LexPipe.get_here`. On every other frame a name spelled
with slashes is a name (spec a32/01, 6.1): until v0.82.0 each frame tried every
such key against every name it did not hold, so one binding named `/|/` answered
for every unbound name in its scope.

### Parse pipe

The parser builds the Concrete Semantics Graph (`spec/a16`): Frames that are the
program's own executable nodes, with no node the parser alone needed.

A whitespace starts a bind pipe, whose `FrameBind` factory names the pipe and
never reaches the graph: the pipe emits its one term bare, or several abutting
terms, as `o.x` in `f o.x`, as one tight `FrameExpr` that evaluates before its
neighbour applies.

A tight expression that begins with an operator, as `-3+2` in `5 -3+2`, or with
its dotted name, as `.-3+2` (#674), depends on what is on its left when it runs
(`spec/a30`, 07g). After a value its terms stand where it stood, so they go on
from that value. After a frame that `awaitsValue`, such as a name being bound,
it evaluates alone and is that value. The parser cannot decide this, since only
evaluation knows which one is there.

### Host bindings

The context passed to `evaluate` supplies the explicit `$$` host namespace. Host
bindings do not participate in bare-name lookup.

## Iteration

Iteration is application, twice. Both operators apply each streamed value to the
right operand and differ only in what becomes of each answer: `&` keeps the
answers apart, one per element, while `|` keeps each answer as the receiver for
the next element. What a reduce starts from is therefore the combining rule —
text joins, an aggregate collects, a numeric multiplies — so no operator carries
a rule of its own. An aggregate supplies any other rule by declaring `apply`
(`apply_` when it writes), which applying the aggregate calls (#375). Doubling
either one widens the stream from values to `[key, value]` tuples, over the
visible properties in declaration order and then the elements by index. A third
operator, `&|`, maps and then splices each answer's elements into one fresh
array, so it concatenates and, with a conditional, filters (#421). The filter
that keeps its elements is a fourth, `|&`: `xs |& f` is `xs &| {(f _) ? {[_]}}`
while no test errors (#655). A no drops an element, nil or `[]`, by the rule of
`?`; an element stays whole; and a test that errors has said neither yes nor no,
so which elements belong is not known, and the filter answers its error, where
`&` and `&|` list one. There is no operator for "keep unless" or for counting,
since `-` turns a test round and `.#` counts what is kept. Inside a claim, a
test whose answer turns on a name with no value leaves the claim unsettled, as
`?` does. Integer repetition `n x` is likewise decided by x: `3 “ab”` joins
three copies, `3 [1, 2]` concatenates the elements into a fresh aggregate of the
same kind with its properties once (v0.22.0), and a closure, or an aggregate
that declares `apply`, is applied repeatedly.

A resource pushes characters, so what a read answers is decided downstream by
composition rather than declared by the source. `doc/apply-tutorial.md` teaches
this and `hc/apply.hc` is the executable corpus. Before v0.15.0 `|` and `&` were
assigned the other way around.

Both operators take the right operand as the receiver and hand it the element as
the argument. Neither inspects what it was handed, so a text or aggregate
receiver is as ordinary as a closure, and no operator carries a second calling
convention. The stream itself comes from `Frame.elements`, and the widened one
from `Frame.visibleKeys` followed by those elements by index.

## Statements

`;` is what answers nothing (#635). A statement runs for its effect, and its
value is never an element, a closure's result or an operand. Three places
enforce it, and each reads the terminator the parser recorded rather than
testing for nil, because a written `()` is data: `[(), 1]` keeps it.

- `FrameExpr.in` still answers a wrapper for a statement, since the wrapper is
  how a list learns the term was terminated. `FrameList.answersNothing` reads
  it: a statement that did not fail.
- `FrameList.adoptAnswered`, for an array and a group, collects nothing for such
  a term. A group left with one value answers that value, as a group written
  with one term does, so `(1; 2)` is `2`; left with no term and no property it
  is `()`.
- `FrameExpr.evaluateBody` answers nil when the last statement of a body was
  terminated, so `{1; 2}` is how a body returns a value.

One thing is deliberately not nothing. A failed statement answers its failure,
so a handler can catch it and a sequence stops at it; a group that still holds
another term beside it collected it (a13/10 §4.2).

A declaration answers the value it binds (spec a25/24f), so an unterminated
declaration is an element as well as a property: `(2, .a 1)` is `(.a 1; 2, 1)`,
and a terminated one, `[.a 1;]`, is a property only. A member is a member and an
element is an element: no list remembers which element a declaration answered
(spec a25/27e T2). A signature's positions are its bare names, in written order,
and a name with a default is a member, given by name, so `(.b, .c 0)` has one
position and `(.c 0; .b, .c)` gives `c` both (`ClosureSignature`). A call's
argument gives names as members and fills the open positions from its elements.
With no position open, an argument that gives names is read by name: its
elements are what its declarations answered, one for each member, and any beyond
them is refused (`answeredBeyond`). So `f (.b 1, .c 7)` gives both and
`f (.a 1, .b 2, 7)` refuses the `7`; a REST request record is read the same way.

## Operations

Every operation is a frame. A fresh `FrameCurry` is created for every operation
lookup. When lookup occurs inside a bound closure, built-in conditionals and
iterators capture that invocation's typed receiver state. They pass the exact
object only to callback literals marked as evaluated in the same invocation;
matching by state identity preserves nested language control flow while
excluding unrelated named helpers and ordinary helper calls.

Each arithmetic operator defers to `FrameNumeric`, which promotes along the
[Numeric Ladder](#numeric-ladder), so mixed operands answer the higher rung:
`2 + (0 - 3)` is a FrameInt and `2 * 1.5` a FrameDecimal. Division and modulo by
zero are `$!.division-by-zero /` and `$!.modulo-by-zero %%`. An operand that is
already an error, `$!.name-missing` included, is the answer of `+`, `-`, `*`,
`/`, `%%`, `**`, ordering and all three equalities, left first, rather than nil
(#467). Diagnostic failures carry `is.error`, so expression and closure
sequencing, imports and conditionals propagate them like other errors.

Denum pairs dispatch `+`, `-` and `*` to `hc/denum.hc`. Otherwise, when the
operands are not a numeric pair, three of them have a structural meaning
(`lib/ops/math.ts`): `+` Flops (the left operand's `gather` says how it takes
the right one's children in: a list holds them, a closure is called with them,
and a type lists them as members, spec a36/09c), `*` repeats the right immediate
children of ordinary array pairs, and `/` by a positive count deals an array or
group into a `RotorRouter`. Other nonnumeric products refuse unless a declared
operator handles them. Any other pair is an error (#361): `-` answers
`$!.flop-domain -`, `/` answers `$!.division-domain /`, and `%%`, `**` and
ordering answer `$!.numeric-domain <op> <left> <right>`, except that two strings
order by code point (#568). In the `Ops` table (`lib/ops.ts`), `|&|` is child
Zip and `&|&` child Cart, and `&&&` and `|||` map and reduce terminal
occurrences. [FRAME-DENUM](FRAME-DENUM.md),
[native Cart and Zip](../../spec/a23-criss-cross/02-Ernie-native-cart-zip.md)
and [FOIST 19a](../../spec/foist-19a/README.md) describe them.

## Resource Imports

`ParsePipe` recognizes `. <- resource` and `name <- resource` before ordinary
expression evaluation. Both forms use `makeSourcePipe` to run resource
characters through the same Lex/Parse/Eval stages as other HC source, with
completed top-level forms emitted incrementally and unclosed structures checked
at physical EOF rather than at logical newlines.

`FrameImport` represents the reserved `. <- resource` and `name <- resource`
expressions while receiving its source evaluator as a callback, so the frames
package does not depend on the execution pipeline. A local import evaluates in
the exact current `EvaluationScope`. A named import evaluates and validates its
right side, then evaluates source in one fresh, unbound child namespace; only
complete success commits that exact child through the ordinary `FrameSymbol`
setter. Any right-side, read, parse, evaluation, or setter failure leaves the
previous target binding (or its absence) unchanged.

The child namespace owns imported declarations and falls through to the caller's
ordered live lookup graph. `LiveLookupContext` exposes that graph read-only,
withholds receiver/write authority, and resolves values and binding schema
metadata through the same physical declaration owners. An alias that finds a
caller binding through it is refused, `$!.read-only-scope @a` (#441), so the
import fails rather than answering as though it had written. Immutable identity
projections may be reused while their target is unchanged; rebinding a caller
name produces a projection for the new target. Closures derived from the child
retain this lookup without a parallel metadata scope list. The live caller
lookup and its binding resolution both stop before `Frame.globals`, so a caller
layer that shadows a global supplies both its value and its schema. An operator,
or any other global no caller layer declares, is reached once through the outer
lookup's single global tier, which curries an operator with its own operand.

`FrameResource.elements()` is the only read path and is called once per import
evaluation. Nested imports carry an invocation-local active resource chain;
re-entering the same host namespace and resource spelling returns
`$!.resource-import-cycle` before another read. The chain is neither a module
registry nor a persistent cache, and a later independent import starts clean.

Importing a testdoc runs its code and not its examples. A line that begins with
a semicolon and a space outside prose, the line `HCEval.checkInput` reads as an
example, is dropped with the lines its structure or text stays open over, and an
expectation line (`# …`) is already a comment, so none of its claims is counted
and none of its examples' names is bound. A name the module exports is therefore
declared in code, not in an example. Because the first failed form fails the
whole import, an error in a testdoc's code would pass when that file runs
directly and break every importer; the `HCLang` bundle test in `hc-lang.test.ts`
imports Figures to catch it.

**Quoting a file**, `'./f.hc' | {}` (#443, `spec/a18`), is the import stopped
before evaluation. `quoteResourceSource` feeds the file's characters through the
same `ExampleFilter`, lexer and parser, between `{` and `}`, into a sink that
keeps the parsed closure instead of evaluating it. It binds that closure where
the fold is written. `<-` in the file parses to an inert `FrameImport`, so
quoting reads no other file and runs nothing. The file's lines are the comma
terms of one body, so calling the quote answers the group of their values. It
installs itself as `FrameLazy.quote`, which `ReduceElements` calls when a
resource is folded into the empty closure, since `lib/frames` and `lib/ops`
cannot import the parser.

**Denum, RotorRouter and the prover** (`denum-prologue.ts`, 011.20,
`router-prologue.ts`, 007.27, and `prover-prologue.ts`, a36/10) are the three
bundled files the evaluator reads without a root, all through
`class-prologue.ts`. `.###` derives its Count and loads natively in
`lib/frames/fourth-hash.ts` and constructs a `Denum` from `hc/denum.hc`, which
implements all signed load arithmetic. List division constructs a `RotorRouter`
from `hc/rotor-router.hc`. `hc-eval.ts` imports the three modules, which install
them; the first use of each evaluates its file once per process through
`evaluateSourceText`, the import front end with example lines dropped, in an
isolated namespace with no host bindings and no root, and keeps the result,
failure included. So none of the three may import anything.

**Denum, Zenum and Anum** (`numeral-prologue.ts`, spec a14) are what `.#+`,
`.#-` and `.#=` answer. `Frame.sizeFor` takes the three names with the size
operators, asks the receiver for a declared reading first, and otherwise calls
the constructor in `hc/denum.hc`, `hc/zenum.hc` or `hc/anum.hc`, which load the
same way. Since none of them can import, each reaches the others through these
readings: a Denum checks a sign rule by reading it with `.#-`, when a rule is
supplied and not while its file loads. What a frame declares for a reading is
read by the same constructor, so the answer is of the class or a refusal. HC has
no hook on a write, so each class checks a value that may have been written over
before it reads one (a14/10f, 10g).

**Invariants** (spec a31/06, `lib/frames/invariants.ts`) are two ordinary
properties, `.?+` and `.?-`, that any object may hold. `FrameSchema.match` and
`~` check them after what the schema lists has matched, so every place that
matches a type checks them. A term declared inside `<…>` lands on the schema
being built, as one inside `[…]` lands on the aggregate. A law is judged by
`admits`, the same rule as a term of a schema. A list of bit literals drops the
literals that break an Invariant when a layout is compiled; any other layout
that declares one is not used as a field, because a layout has no place to check
it. A test is called with `FrameLazy.test`, which binds a name as a value, where
applying a name to a closure reads the closure. A law with several names is
called with the one value for each. A law may name its own type, as in
`.?+ {_.! ~ Side}`, so `brokenInvariant` does not ask again what is being asked.

### Claims

`{…} ?~ (names)` judges a claim (spec a31/18). `?~` is an ordinary operator in
the global table. The names become the signature of a copy of the closure, as
`^` would make them.

**The prover in HC is asked first** (spec a36/10). `settle`, in `hc/prover.hc`,
calls the claim on every value its types list, or steps it over rows of bits of
any length, and has no rule for any operation. `prover-prologue.ts` reads it
from the bundle as the Denum's class is read, and installs it in
`claim-settler.ts`. Its `<>` and `()` are the answer of `?~`. Anything else it
answers is dropped, and the claim goes on to `claim.ts`, which also finds the
two examples of a claim that is sometimes so. `settle` runs the claim many
times, so it runs under the guards of an example: a claim that reads a resource,
asks a claim or writes what it did not make is left to `claim.ts`. So is one
that walks a closure with a `^^` contract, which a walk does not hand out, and
one that overflowed the host's stack, since `settle` calls the claim from deeper
in it.

What `settle` leaves, `claim.ts` calls. There is no second evaluator: the
ordinary one runs the body, on **stand-ins**, frames that stand for any value of
a type. An `Inquiry` (`inquiry.ts`) is in force while it runs, and the evaluator
asks it at two places: where an operator is applied (`FrameCurry.call`), and
where a type matches. Definitions unfold because they are called.

An operator given a stand-in builds a **term** (`claim-term.ts`). A stand-in
overrides every way of asking a frame about itself, and throws `Unsettled` for
what has no rule. The exception matters: an error frame could be caught by `$!`
in the claim, or taken for an answer, and either would be a guess.

**What a constructor makes.** `<^C>` is a `FrameParentType`, which compares the
value's immediate parent with `C`. It cannot say how such a value behaves, since
anything may name a parent. So a name of that type is not a stand-in. It is what
`C` answers when called on stand-ins for its own arguments, an ordinary object
whose operators run as they are written. A claim is then about all that `C`
makes. If that call answers anything whose parent is not `C`, or `C` has an
argument with a default, the claim is not settled. Two objects are compared as
`=` compares them, part by part (`wholeTerm`): what is code is told apart by a
value of its own, and the rest are parts of a term.

**Lists.** `p & f` runs `f` once, on a stand-in for any one element of `p`. The
term records where the elements come from: `p`, a zip, a spread or a cart. Two
of these are `=` when their bodies are, for one element taken as given. A name
of type `<[T]>` is such a list from the start, a `FrameListType` saying what `T`
is. Its elements are drawn from a source for each name in one of them, so a list
of what `C` makes is a list of `C`'s arguments, mapped. An element that is an
object holds code, which cannot be renumbered for another depth, so it is made
again.

**Joined lists** (spec a35/11, a35/11b). `xs + ys` is a `StandInJoined`: its
segments in order, each a list with no length or a run of known elements. `&` is
done to each segment. `&|&` goes through what is joined on its left one segment
after another. Any one element on the left goes through all of what is joined on
its right, so those pairs are in an order that is not known: a
`StandInShuffled`, told apart from every other list, of which only what does not
depend on the order is settled. Two joined lists are compared, and zipped, while
they are **in step**: segments are as long when their elements come from one
source, or when both are known. `=` compares what is in step from the start,
then from the end, and asks one question of what is left between. A fold goes on
from one segment to the next. Nil on the right of `+` is dropped, so a list that
may hold nil is not joined there.

**Rows of Bits** (spec a35/02, a35/02b). A name whose schema is a type of Bits
with a digit grain, 1 to 5, is a `StandInRow`: the list of its pieces, with no
length, and its grain. A piece is a `StandInPiece`, and the type has one law,
`pieceLaw`: any piece is one of the pieces of that grain. It is the law
`listTypeTerm` states of a list, so the solver takes a piece each way as it
takes an element of `<[T]>`. `&`, `|&|` and `&|&` hand out a row's pieces as
they do a list's elements, and answer a list. Three rules tie a row to its
pieces, in `opposite`, `operateOnRow` and `gathered`. The opposite of a row is
the row of its pieces' opposites. `+&` and `+|` of a row and one bit, or of two
rows of one grain, are the row of that operator on each piece. So is `+^` of two
rows known to be as wide. A list of pieces and rows of one grain, folded into
the empty Bits of that grain, is the row with those pieces, one after another;
anything else folded into Bits is a term nothing is known of. When each element
is a row, the pieces come from a `cart` of the list and that row, and each row
must then be made from the same list. `+` of two rows of one grain joins their
pieces, and a row folded into an object hands it its pieces. An element need not
be made as a piece. For the empty Bits of grain 1, `isPiece` asks the solver
whether each element is always one bit, as the contrast of two states is
(a35/06). That is a question asked inside the one being settled. It is asked of
grain 1 only: `=` ignores the grain, so `0b01` is `=` to a piece of grain 2 and
is two pieces of grain 1. For the same reason a name whose type lists pieces is
a `StandInPiece` at grain 1 only (`listedPiece`). Two rows of one grain are `=`
when their pieces are. A row is of its own type, of no other grain's, and is `=`
to no list. What `.!` and the three operators answer for a piece is a piece, so
a list of them folds to a row too. Grain 5, spelled `0v`, sets two limits: a
claim about two of its rows takes 1057 graphs (`MAX_GRAPHS`), and its 32 pieces
are all among the examples (`MAX_VALUES`)
([a29/07](../../spec/a29-frame-bits/07-Claude-grain-five.md)). Grain 6, spelled
`0s`, is past both, so a claim about two of its rows is not settled where the
pieces are taken pair by pair. `0d` has no such row, since not every piece of
its grain is a digit (`hasDigits`).

**Contrast** (#733, `lib/ops/contrast.ts`). `x +^ y` has an answer for any two
values, so its term is never a fault, and an object is contrasted by whether the
other is `=` to it. That `+^` fills the shorter row is said by the operator
alone. It is not said again here, so `+^` of rows is worked on only when they
are as wide (`asWide`), and a claim about others is not settled (#738).

**Counts** (spec a35/11, a35/11c, `claim-count.ts`). `.#` of a list with no
length is a `StandInCount`, and holds a `Count`: a sum of products of
occurrences. An occurrence is a term, `occurs`, of a source and one value for
each element drawn from it, and stands for a whole number that is not below 0.
Where a source has two values it is a Denum, `p` of one and `m` of the other,
and a `Count` holds its two readings, `p + m` and `p - m` (the term `apart`), in
place of `p` and `m`. Each reading multiplies apart from the other, so
`(p - m) * (q - n)` is one product and not four: a Denum is resolved before it
is multiplied (#729). `p` is half the sum of the two, so a `Count` is over a
power of 2. `p - m` may be below 0, so whether a count is never 0 is asked in
`p` and `m`. What `|&` keeps is a `StandInFilter`, of which only the count is
known: each way that the elements may be is given to the solver with the test,
and the occurrences of those it keeps are added. A cart multiplies. A source
whose type lists no values, or lists none that can be given, is counted whole.
Two counts have one term when they are one sum, and `=` asks whether their
difference is 0. An occurrence is a leaf of the graph, since lists that are `=`
need not have the same elements. No count is taken while a law is read.

**Settling.** `claim-solver.ts` decides whether a term is always `<>` or always
`()`. `claim-graph.ts` holds what is known to be `=`, and closes it under equal
parts, operators on values, and the laws of each type. What stays undecided is
taken each way: an answer is `<>` or `()`, and what has a type that lists its
values is one of them. A way that the types refuse is passed over. Work is
bounded, and running out leaves the claim unsettled.

**Examples.** An open case of the solver is not known to be possible, so it does
not show that a claim fails. `claim-examples.ts` therefore calls a claim that is
not settled on real values: those a schema lists, what `C` makes of such values
for `<^C>`, short lists of them for `<[T]>`, short rows for a type of Bits, the
empty row first, and a few plain values where a schema lists none. The first for
which it answers `<>` and the first for which it answers `()` make the answer
`$!.sometimes` (spec a31/19). Values that agree show nothing, so the claim is
then `$!.unsettled`. The calls are bounded, write nothing that was there before
them, and may not use a resource or ask a claim. When a step of `&` errors for
any one element, the claim is not settled, since a call answers a list with that
error in it. If every call that was tried then errors, the first of those errors
is the answer (spec a31/20).

**Errors** (spec a35/02d and 02e, `claim-faults.ts`). A stand-in is a value, but
an operator on it may error for some of the values it stands for. A claim is not
about values for which it errors itself. A list, `&` or a fold's state may keep
the error, though, and the claim then answers for those values. So an operator
that may error is a **fault**, and `everyWay` runs the claim again for each way
that some of its faults error. Each run must answer an error, or what the claim
answered without one. Nothing lists what keeps an error: whatever does, does so
when it is run. The error is a `FaultError`, of which only its operator is
known.

A step of `&`, `|&|` or `&|&` errors for some elements and not for others, so
its faults are its own. A list that may hold an error is a `StandInKept`, whose
term holds what the step answers in every way. Two are `=` when they are alike
in each. Folding one into Bits answers its error, so that is a fault of the
fold.

An operator is no fault where it is known to answer a value: its types list
values and it answers for each, or a law speaks of it, and a law of several
names is trusted between any two (a31/08). A law may keep an error too, so it is
read every way, and is not read at all if one way admits a value of which it
says nothing (a35/02e). For the state of a fold, induction finds the types of
the parts first (`Induction.facts`), and the operators in a step are asked with
those. More than 64 ways leaves the claim unsettled.

**What is known without asking.** Three things are known of a term by how it was
made, and need no law. A name is of the type it was declared with, so whether it
is of that type is `<>` though one of the type's laws cannot be read; a
signature and `~` ask that one question, `membership` (a32/01, 9.4). A list with
nothing appended is the list it was. And what `&`, `|&|` or `&|&` answers, a
list made longer, and a list written with elements are each a list, which is
never nil: the graph answers `()` for one compared with `()`, so `?`, `??`, `:`
and whatever else asks whether a value is nil are settled for it (a32/01, 9.5).
They ask that one question of whatever is on their left, an answer included
(a32/01, 9.7).

**Folds** (spec a31/09). Folding a list with no length into an object answers
the object with a fresh stand-in for each **part** of its state
(`claim-state.ts`). The object's own `apply_` is run once, on those stand-ins
and any one element, to see what a step makes of each part. A claim about the
parts is then settled by induction (`claim-induction.ts`): on what each part is
for the empty list, and on what one step makes of it. Whether two lists from
that source are the same is a part too, which starts as `<>` and stays so while
their elements are.

A claim is often too weak to pass by itself. So facts are supposed with it: the
types of the parts, parts that never change, parts that are the same, and parts
that are the same just when something the claim says is so. All that a step can
break are dropped until none is left to drop, and what remains is proved
together. `claim-runs.ts` runs a few short lists of real values first. It may
only discard a fact or a claim, never support one.

These are deliberately not concluded:

- Equal values do not have equal elements, since `0x0 = 0b0000` and `&` hands
  out one of the first and four of the second. Elements are told apart by the
  list they come from, as it is written.
- Equal lists say something of an element only when there is one. Both may be
  empty.
- An operator on two rows of grain 1 is not the zip of their pieces. A row of
  one bit is spread over every bit of the other, so `0b01 +| 0b1` is `0b11`: the
  answer is as long as the longer row, where a zip is as long as the shorter.
  The pairs therefore come from a `spread` of the two rows, which is another
  source than their `zip`, and nothing says the two are as long. At another
  grain no row is one bit, two rows are as wide or the step errors, and the
  pairs are a zip's.
- Two rows are not known to be as wide. `+&` or `+|` of two rows of two widths
  errors, and is a fault, as said above. `+^` never errors: it fills the shorter
  with zeros on the left (#733).
- Rows of two grains are not paired, though `0b0110 +| 0c12` answers: their
  pieces are not as wide. Nor is a row tied to a list name. A name of `<[T]>` is
  a list and not Bits (a31/18), so it is of no type of Bits and is `=` to no
  row.
- Rows of two grains are not joined, since `+` cuts one of them again. Nor is a
  row joined to a list.
- Nothing is known of a row of bytes, whose pieces are one of 256.
- An operator is a function of `=` only if it is listed as `PURE`. `~` is one
  only for a type whose terms are plain values and whose laws were all read.
- A law about a whole list need not hold of a shorter one, so a type with one
  settles nothing about a fold. Nor does a list made with what the whole list
  was folded into, since that is another list at each step.
- A step is followed only when it writes the object it is run on, keeps the
  shape of its state, and answers no error. The write guard refuses any other
  write.
- A fold into a marked name settles nothing, whatever the list ends in. The fold
  writes what the name holds, and the step is run on something else, so the name
  would be read as it was before the fold. An unmarked name withholds the write,
  so a fold through one is a fold into the object it holds.

`evaluate.claims.sweep.test.ts` asks random claims and calls each one that is
settled on every listed member of its types. Its seeds are fixed, so it says
something new only when the code has changed, and it is slow. So `test:lib`
leaves it out, and CI runs it only before publishing a release.

`hostNamespace` in `lib/execute/host-namespace.ts`, shared by the CLI and
`HCLang`, lays the bundled `hc/` files of `lib/bundle/hc-bundle.ts` over the
root: `HCLang`'s in-memory session root and the CLI's temp root.
`HCLang.reset()` reinstalls them with the fresh root.

## Text Values and Character Content

`FrameString`, `FrameDoc`, `FrameComment`, and `FrameURI` all hold a string body
and render it through their own delimiters, so `FrameText` holds that body once
and they are siblings rather than subclasses of one another. A document is not a
kind of string: `` ` `` denotes foreign content while `“ ”` denotes characters.

Storage is not coercion. Contributing raw characters to a larger string is the
`CharacterContent` capability, advertised only by `FrameString` and `FrameDoc`,
and juxtaposition tests for that capability rather than for a class. A comment
or a resource identifier therefore keeps its delimiters when it joins a string,
which is why `“a” #b#` yields `“a#b#”`.

What a value contributes is first asked of `Frame.toText()`, which answers the
value itself. An aggregate that declares `toText`, on itself or along its `.^`,
answers what that closure answers instead (#398), found the way `apply` is
(#375) and never in the surrounding scope. The answer then follows the same
rule: characters if it has character content, its spelling otherwise. The
printer never asks, so a printed value still reads back.

Two families stay out. `FrameBits` holds bits, and only its byte grain has a
printable form. `FrameNote` holds a string, but that string is a label key
resolved through `LABELS`, and a note renders through `toString()` rather than
the shared `toStringData()` path.

A document publishes its characters as a computed `body` property rather than
stored metadata, because stored metadata would switch the shared atom renderer
to its braced form and break fence round-tripping. Reading `.body` does not
change what a document denotes: it still evaluates to itself and still prints
its fences.

## Resources

A resource identifier is inert until a root binding is reachable in the
invocation context. Applying a text-store resource appends, and answers the
resource; `.<` on it replaces. A scheme handler with an exchange instead
interprets a request. Enumeration reads the elements the implementation
supplies. A completion-aware scheme can also write once when a fold finishes.
Relative path extension attenuates within the path plane; the installed scheme
table is a separate authority surface. See
[a10](../../spec/a10-resource-primitive.md) for the resource primitive and
[a11](../../spec/a11-resource-iteration.md) for resource iteration.

`FrameResource` is the built-in family for mediated resource access, and it
extends `FrameURI` rather than replacing it. `'…'` lexes to the inert identity;
when a root binding is reachable in the invocation context, `FrameURI.in`
returns a `FrameResource` extending that binding, and when none is it returns
itself. Evaluating or printing the designation does not perform access. The
bound resource retains its host-supplied authority; ordinary methods and
host-created Frames may have other effects, so this mechanism alone does not
establish complete mediation.

Three modules stand behind the primitive, in dependency order:

- `resource-reference.ts` decides what a reference means. Pure, total, and free
  of `Frame`, so it is testable without an evaluator and callable before any
  dispatch. It names normalization refusals in the `$!.…` vocabulary without the
  sigil. Stores, scheme handlers, policy and transport may refuse later.
- `resource-store.ts` is the host seam for path stores, and the reason `lib/`
  can use a store without Deno filesystem access. `MemoryStore` is the
  browser-safe default and the vehicle for deterministic fixtures. The Deno
  CLI's filesystem store lives in `cli/resource-store.ts`. `ResourceMapStore`
  lays fixed entries under canonical keys over another store, read-only, so a
  harness can serve package-owned source without widening its root;
  `lib/bundle/hc-bundle.ts` uses it to serve the bundled `hc/` files in the CLI
  and `HCLang`.
- `resource-binding.ts` names the capability structurally, because a root
  binding is a `FrameResource` and `FrameURI` has to ask one to extend itself.

The host installs a scheme table alongside the path store. Unbound schemes
refuse without host access; a bound scheme leaf delegates its operations to the
handler. For REST, a read or completed write fold selects the longest containing
installed grant, while request-record application requires its exact base. The
live worker checks current grant scope, budgets and revocation before dispatch
and applies its configured credential. Binding a Frame makes an interpretation
available, not a preapproval of every future operation. See
[REST Grants](rest-resource.md) and the
[authorization audit](../../spec/a24-transparent-authorization/01-hclang-auth-audit.md).

A resource answers itself from a write so that it can carry a fold (#651): `|`
applies each element to the last answer, and a count, which a10 had it answer,
ended the fold after one element. This reverses a10's two reasons for the count.
A refused write is itself the answer, so the receiver hides no failure; and a
write now appends, so there is something to chain. `.<` is found on the
resource, ahead of the global ordering operator, which therefore has no case for
resources. A REST resource keeps its whole-source fold (a20/20d), because two
POSTs are not one longer POST.

A store holds bytes. Text is encoded as UTF-8 and `FrameBits` are stored as the
bytes they are, as in a REST body (a20/20d decisions 9 and 12). A file has no
content type, so `storedContent` decides a read by the bytes alone: UTF-8 is
text, and anything else is one `FrameBits` of grain eight, as a REST binary body
is. Nothing is replaced, so a read never alters content. REST pads bits to a
whole byte (decision 13), but it sees the whole source; a file takes one element
at a time, and padding each nibble of `0x5f` would store `50 f0`. So a file
refuses bits that end inside a byte.

Three protocol points are load-bearing. Reads go through `elements()`, which
supplies characters for a text store and scheme-specific elements for other
resources (for example, an instant or a bytestring). The receiver shapes the
result; reading is not property lookup. `asArray()` stays the structural view
and performs no access, which is what lets `isFailedResult()` be inherited
rather than overridden: `FrameExpr` calls it on every term of every statement,
and consulting the reading view there would read once per mention.
`visibleKeys()` answers none, so a doubled read yields indexed elements — the
RFC 3986 components describe the reference the value _is_ rather than contents
it holds. The store, handler table and placement are host fields, not HC
metadata; ordinary property access and iteration do not expose them.

## Walking a Closure

A closure is an aggregate of its body's atoms, so `&` walks it without
evaluating anything, and `.#` counts the atoms (#429, `spec/a15`). `atomsOf` in
`frame-expr.ts` walks a body statement by statement: a tight expression,
abutting terms, is one atom (`spec/a16`); the parser emits no `FrameBind` into
the graph, wrappers, keeps a `;` statement terminator as the word `;`, and turns
every symbol, operator and name into a `FrameWord`: a lookup yields `a`, a
declaration `.a`. A word never resolves, however it is carried, so a program can
hold, compare and re-collect the names of a body. Every other atom, a count, a
string, a nested closure or an aggregate written in the body, is yielded as the
template's own frame, and `Frame.walked()` is what lets an aggregate written in
a body walk by the same rule. The walk never copies and never writes, so two
walks yield the same frames and a call in between changes nothing. A size
operator reaches a closure as its argument, where the body would run, so
`FrameLazy.call` answers it first. A walk is evaluation stopped before each
term's last step (`spec/a17`), so a bound closure's walk holds each atom with
the scope the closure was bound in: a word carries it, and a compound atom,
which is a tight expression, an aggregate or a nested closure, is a transparent
`FrameScoped`, as is an alias. A fold is the one place words turn back into
code, and it resumes them: `|` over a closure evaluates its body with the
receiver as the first running answer (`FrameLazy.foldFrom`), and `|` over a
stream that holds a word or a held term reassembles the body from its atoms
(`foldAtoms` in `reread.ts`) and folds it the same way where the `|` is written,
with no closure rebuilt around it. A fold is not a call
([a25/25b §5](../../spec/a25-signature-as-parent/25b-Claude-rulings-on-25a.md)):
nothing binds `_`, the receiver is not a scope, and no signature or return
contract applies. So `{+ 1} | 5` is `5 + 1`, and `{_ + 1} | 5` reads as
`5 _ + 1` does. The body evaluates where the closure was bound, with a fresh
frame for what it declares (`EvaluationScope.foldedIn`), and the ordinary
reduction of its first statement begins from the receiver instead of nil
(`FrameExpr.startingFrom`). A bound closure folds the same way: it reads its
receiver, never writes it, and answers what the body answers. A collected `;`
ends a statement there as in the body, so `({1; 2;} & {_}) | ()` answers what
`{1; 2;} | ()` does. Each held term is rebuilt as its own class, a fresh symbol
or a plumbing copy, and registered with its scope (`resumeAt` in
`frame-expr.ts`), which `FrameExpr.evaluateTerms` consults. A held term resolves
in the fold's fresh frame, then its own scope read-only, with that scope as the
enclosing one for `__` and carets (`EvaluationScope.resumedIn`), never the
fold's site; any other term resolves at the site. A resumed alias that would
write the closure's scope is refused, `$!.resumed-write`. So atoms from two
closures folded together each resume where their own closure was bound. The
evaluator hands the scope an operator was written in to the fresh curry it
answers (`Frame.atSite`), which only a fold reads. Folding the atoms one at a
time would apply each word without evaluating it, so the fold reassembles the
body and evaluates it: the evaluator's own fold, from the receiver. `reread.ts`
is its own module because it needs `FrameArg`, a subclass of `FrameSymbol`, and
`frame-symbol.ts` imports `frame-lazy.ts`. Before v0.25.0 the walk yielded
parsed terms, dropped statements and declarations, and `.#` called the closure.

What waits for a call shows what it holds when it is walked
([a36/09](../../spec/a36-a-small-agnostic-prover/09-Executive-step-the-claim-and-the-language-allows-both.md)).
A curry, the answer of `1 +`, walks as its left operand and its operator
(`FrameCurry.elements`): `(1 +) & {_}` is `[1, +]`, the operator a word that
resumes where it was written, so a fold of the two is the curry again. It still
counts and joins as the one value it is. A closure under a scope is walked under
it (`FrameLazy.walkedScope`): the names its signature gives a value are read
first, as a call reads them, so a piece of `(.r 5) ^ {r + 1}` resumes with `r`
as 5, and the walk of a closure whose every name is given folds to what its call
answers. A fold also resumes a name in hand as the word that spells it
(`heldName` in `reread.ts`,
[a36/09a](../../spec/a36-a-small-agnostic-prover/09a-Ed-what-was-built-from-09.md)):
the names that `&&` reads from a signature, `(f.^) && {_ .1}`, each followed by
a value and a `;`, declare those values in the fold's own frame, and the
closure's atoms after them fold as a call does. After a receiver such a name
selects a member, as the word does.

Pieces are made into one piece by the empty closure
([a36/09b](../../spec/a36-a-small-agnostic-prover/09b-Ed-pieces-into-one-piece.md)).
`{}` has always codified its argument: a list becomes an expression that waits.
When the list holds walked code, a word or a held term, `FrameLazy.join` answers
a `FrameJoined` instead (`reread.ts`): the group that the parser holds for
`(…)`, built from the pieces as they are, so it prints, compares, counts and
says its kind as a walked group does, and walks as the pieces it was made from.
It is a `FrameScoped` with no one scope. When a fold takes it, it assembles the
group again with each piece resumed where that piece was walked (`assemble`,
which `foldAtoms` shares), so pieces of two closures can be made into one.
Applied to a value it answers as a walked group does, and runs nothing.

A word says its kind (a36/09). The walk records what each word was in the
source: a name, `.a`; a word that is looked up, `a`; an operator, `+`; or an
end, `;` or `,`. `FrameWord.valueType` answers a token for the kind, so `.<>` of
a word is the type of its kind, `~` asks it, and `==` holds only within a kind,
while `=` still compares the spelling alone. A fold resumes an operator by the
kind that the walk recorded, and no longer by its first character.

A word is a name (v0.26.0): `=` compares spellings with any other name, the
address `.x` included, and `===` compares the declaration each walked word
resolves to. `atomsOf` resolves them as it walks, statement by statement, so
shadowing is kept; a name at the head of an expression declares, a member name
after a receiver (`o .a`) declares nothing, and a name declared nowhere in view
is free and resolves per call. An aggregate written in a body is scoped inside
it (`spec/a16`): its names keep their bindings, and its own declarations shadow.
A nested closure's enclosing declarations are recorded when its outer closure
walks past it, or when the outer's call binds it (`noteEnclosing`, from
`FrameLazy.bind`), keyed by the body's first term, which a bound copy shares.
There are two kinds of thing, fixed by how they are written: `foo` is a value
and `.foo` is a name (v0.63.0,
[`a21/17`](../../spec/a21-hc-ergonomics/17-Claude-names-and-values.md)). What
happens when one is applied to the other is decided by dispatch alone, in
`FrameSymbol.called_by`. No rule in the term fold looks at how terms were
written, and parentheses only group.

- **A name applied to a value binds.** `.foo 5`.
- **A value applied to a name selects a member.** `o .foo`, and `o @foo` alike.
  Text without that member takes the spelling, so `“” .x` is `“.x”`.
- **A name applied to a name is a path.** `.k .x` is the name of member `x` of
  what `k` holds, so `.k .x v` binds that member and leaves `k` bound.
- **A name that a value holds is a value.** `k`, after `@k .x`, evaluates to the
  name it holds, which a name can bind: `.j k`. It carries no authority to bind
  anything itself.

`FrameSymbol.memberSetter` owns the path. A name records the scope it was
written in (`FrameName.in` passes it), and reads its own first name there as
`k.x` is read, holding the handle that read answered. It asks for authority only
when a value arrives (`memberRefusal`), so a longer path merely reads through
the steps before its last. The first name of a path sets that authority
([`a21/18`](../../spec/a21-hc-ergonomics/18-Claude-first-name-and-computed-names.md)):
`FrameSymbol.projectRead` grades a name read from a scope by its marker, and
gives a member read through a handle the handle's own authority, whatever the
member is called. Storing turns a place into a value (spec a25/27e T1): a name
or an element stores what a handle refers to (`Frame.forBinding`), a closure
bound to a receiver and then to a name holds that receiver without authority,
and a closure a call answers is rebound to its captured scope without write
authority (`FrameLazy.withoutAuthority`). A call's argument read directly in the
call keeps the caller's place, so `{@key 113} base_` writes `base_`; an `@`
alias is the one way to keep a place. Key arithmetic on a written name answers a
name (`FrameSymbol.keyAt`), so `.xs_ (.0 + i) v` is a path like any other. In a
bound closure `FrameName.in` answers `FrameSymbol.receiverName` for `.`, a name
whose path goes through the receiver with the authority the call was given
([`a21/19`](../../spec/a21-hc-ergonomics/19-Claude-dot-begins-a-receiver-path.md)).
A write lands on the handle's `writeTarget` ([Copy Contract](#copy-contract)).
An element key binds through `FrameArray.writeElement`, a tracked commit that
replaces the element or appends at the position one past the end. Any other name
commits through the declaration path it always used, with visibility graded from
the scope the path was written in.

An alias `@name` is a name that refers to the `name` defined earlier.
`FrameAlias.in` answers an `AliasName`, which looks that definition up only when
something is applied to it. Applied to a value it sets the earlier definition
and never makes one. Applied to a name it holds that name, which is the one
thing a dot name cannot do; since nothing else can, it defines itself in the
scope it was written in when no earlier definition exists. `@plus .+` is how a
name comes to hold an operator's name (#566).

A pending declaration also takes nil as its value (v0.63.0,
[`a21/03`](../../spec/a21-hc-ergonomics/03-Claude-names-bind-nil.md)): `.x ()`
and `@x ()` bind `x` to nil, so a test result can be named and a nil argument
named in a closure hides an outer name of the same spelling. Nil applied to any
other receiver but a closure still answers the receiver, because `Frame.call`
asks the argument and nil answers what it was applied to. The declaration
decides on its own side, in `FrameSymbol.call`, as `FrameLazy.call` does for a
closure, so nil's rule has no exception written into it. Only `Frame.nil` is
taken: a comment is void without being nil, and leaves the declaration pending.
A name bound to nil is not a missing name, and a schema judges nil like any
value.

Nil is a receiver of an operator's name, as every value is (v0.82.0, spec
a32/01, 3.1). Nil answers what is applied to it, so a dotted operator applied to
nil arrived as a name and was declared: `() .+ 1` bound `+` in the enclosing
scope. The term fold already told an explicit nil receiver from its own initial
accumulator, to answer a size (#411). There it asks `FrameSymbol.askedOfNil`,
which answers for a size operator and for each name the global operator table
holds, by `called_by` as for any receiver, and leaves every other name to nil's
rule. That table is all nil can find a name in, since nil holds nothing and was
read from no scope. A name that opens a statement meets only the accumulator, so
`.+ {…}` in an aggregate still declares.

`.!` is not in the table. It takes one value, the one on its left, so
`FrameSymbol.called_by` asks that value for its `opposite()`. Nil, `<>` and Bits
each answer their own. There are two nos
([a35/04](../../spec/a35-hotel-review/04-Ternary-the-empty-list-is-a-no.md)):
nil, which a list drops, and the empty list `[]`, which a list holds. `<>.!` is
`[]`, built by `Frame.no()`, and both nos answer `<>`. `Frame.denies()` is the
one test for a no, true of nil and of a list with no element, no member and no
declared parent; `?`, `??`, `|&`, a schema's test, `-` between answers and the
claim engine ask it. `:` asks for nil alone, so a branch that answers `[]` has
answered. `?` relies on that: it answers `[]` for a branch that answers nil, so
nil from `?` means only that the condition was a no, and `c ? t : e` runs one
branch with no memory passed between the two operators. What is lost is which no
the branch answered. `??` keeps it, and was the meaning of `?` before v0.101.0.
An aggregate answers the member `!` found on it or along its `.^`, run with no
argument when it is a closure, as a declared size is. A value with none is asked
for a member of that name, which is how an observation's `$#.!` stays its
original error. A statement starts from nil, which is no receiver there, so
`asksReceiver` keeps a leading `.!` an address, as it keeps a leading size
(#411). Before this, nil answered it: `[.! {7}; 3]` declared nothing and said
nothing.

A bare operator is the dotted name with the dot left out (#674), and two places
keep the spellings one. The term fold asks each term `operatesOn` the value on
its left, and hands a term that does to its own `called_by`, so the left operand
never takes it as an argument. A bare operator always does, and so does a name
that the global operator table holds, unless the left is a name that waits for
its value, where a dotted name is a path or the name an alias holds. Before this
`<>`, a waiting operator and a closure each took a dotted operator as an
argument, and answered differently from the bare spelling. `.^` is not asked
this way: it reads the next frame, and the bare `^` writes it. The parser and
the fold ask the source name the same question, so terms that touch a dotted
operator are its operand as they are a bare one's.

The second place is `operatorDeclaredBy`, which finds what a left operand holds
under an operator's name, in the operand or along its `.^`. It once knew only
`+ - * /` and only a closure, and now takes any spelling and whatever is held,
as the dotted name's lookup always did: a closure runs with the operand as `_^`,
and any other value is read. So a name that is an operator's cannot hold
anything else. A Denum kept its rank in `.~` and asked `d ~ T` of itself, and
its rank is now `.*%`, which is no operator's name.

An element key has a position (v0.63.0,
[`a21/07`](../../spec/a21-hc-ergonomics/07-Claude-key-arithmetic.md)).
`FrameSymbol.elementPosition` is the one place that says whether a symbol is an
element key, and `FrameSymbol.elementKey` the one that makes one. `Add`,
`Subtract` and the ordering operators in `lib/ops/math.ts` ask it before their
numeric rule, so `.0 + n` is the key of position `n`, `.2 - .0` is `2` and
`.1 .< .2` holds, while `+` on numbers and frames is unchanged. A key is still
not a number: equality does not cross, and a key against a number does not
order. Because an element key can never be declared, it is not a pending
declaration for the address rule above, so the dotted operator in `.1 .< .2`
reaches it instead of being stored.

## Errors and Catch

Failure labels `!`, `>` and `-` on a `FrameNote` carry `is.error`, while test
progress and summary notes do not. The `!` and `>` notes render as system
errors, `$!.name-missing` and `$!.bounds-exceeded`. `$!!.reason` constructs a
named user error independently of name lookup (#467). Errors the interpreter
makes are system errors, `$!.reason`; source that writes `$!.reason` raises the
user error with that reason, and a schema holding it names the system kind
(`error-kind.ts`, spec a13/14).

An error's text is its kind and then its subject, and the subject never names
the host (spec a32/01, section 1). A class has one name in the library and
another in a minified build, and two equal numbers may be held by two classes,
so a text that named a class differed between hosts and between equal operands.
Three owners write the subject:

- `subjectOf` in `error-subject.ts` prints an operand as the operand alone
  prints. Past `SUBJECT_LIMIT` characters it prints the operand's beginning, its
  end and its Count, `([7, 7, …7, 7] .# 300)`, so an error about a million
  elements still shows its reason. The limit is on the printed text, never on
  the kind of value. Every error that carries a value asks it.
- `FrameNote.key` takes a missing name as the name is written, `.x` or `@x`, and
  prints `$!.name-missing .x`. The frame that was asked is kept on the note as
  `where`, and is not printed: its id counted every frame made so far, so the
  same program printed a different text after another.
- `lexFailure` in `scan.ts` writes a lexical failure as `$!.lex-<reason>` and
  the source it was met in. A structure error names the bracket character its
  class registers in `SIGIL_STARTS`.

An operator waiting for its right operand (`FrameCurry`) prints as it is
written, `(1 +)`. `FrameOperator.written` spells an operator that would start
something else as a name, `(2 .<)`. Two that print alike are `=`, as two
closures are, since `equals` compares what prints.

A catch handler receives `$#`, a `FrameObservation`: a non-error view of one
error, with `.!` the original and `.#` its reason. `frame-observation.ts`
installs `Frame.catchWith`, which `FrameExpr` calls late-bound so that
expression reduction need not import it. The catch operator `$!` (`FrameCatch`)
and the `$#` anchor live in `frame-scope-anchor.ts`; the `$!` boundary is in
`FrameExpr.evaluateTerms`.

## Visibility

A leading underscore grades a declaration, and `Frame.resolve_here` in
`frame.ts` is the one place that answers the question. The answer depends only
on where the access originates:

| Accessor origin              | public | protected | private |
| ---------------------------- | ------ | --------- | ------- |
| the owner itself             | yes    | yes       | yes     |
| a descendant via parent link | yes    | yes       | no      |
| an unrelated peer            | yes    | no        | no      |

Two rules make that table hold no matter how the access arrives:

- **Descendant means along `.^`.** `isAncestorOf` walks the `parent` chain only,
  never the lexical `up` pointer. Lexical nesting and syntactic containment
  confer nothing, so an aggregate nested inside another is an unrelated peer for
  visibility, and so is the body of a closure a peer holds. `up` is rewritten as
  lookup learns context, and access control must not depend on lookup history.
- **Origin is the receiver.** A bound closure's body resolves against the frame
  it runs against, so the owner reaches all three of its own grades, including
  from a scope nested inside the body. A refusal is an error value, not a miss,
  so it never falls through to an ancestor that happens to share the name.

Wrapping and copying must not bend the table. A handle grades against its
target, and an instance copy is its own owner, with full access to its own
fields and no residual claim on its source's private ones.

## Next Frame

`.^ base` names the frame a lookup goes to next. The code calls it `parent`, and
`.^` writes that link rather than an ordinary binding. Its position determines
which object it targets:

- **Construction position declares.** On an aggregate under construction, `.^`
  sets that new aggregate's link. It may name any frame: an atom simply has no
  names to find.
- **A bound closure sets it again.** On an existing receiver, `.^` requires the
  same receiver-write capability as `@name`. An unmarked closure returns
  `$!.method-not-mutating .^`. A marked closure reached through a mutable handle
  updates the receiver itself; through an immutable handle it updates only the
  functional instance copy selected by `BoundMethod`, so the original keeps its
  link.
- **Everywhere else refuses.** With neither an aggregate under construction nor
  an active receiver, `.^` returns `$!.parent-not-declarable .^`.

`setParent` remains the only path that attaches a parent, and it rejects any
direct or indirect cycle before changing the link; a plumbing copy
(`FrameArray.in`, `Frame.copy()`) carries the source's existing link. A parent
is one more binding of its value, so `.^` shares it (spec a25/27a §1), and a
frame given itself as parent is refused as a cycle. A write to a slot found
along `.^` copies each shared frame on the way into the link that reaches it
(`FrameAlias`'s `ownParents`, `FrameHandle.place`), so it lands in the writer's
own chain and never in one other values share. A copy of a frame the runtime
attaches, such as `Denum`, is marked as one, so it still does not print
(`copyRuntimeClass`).

The complete lookup graph is broader than that chain: lexical `up` links are
rewritten freely, and handles add target links, so either can cycle.
`MetaFrame.get` therefore owns one guarded traversal for every built-in frame.
It checks the starting frame's `lookup_start` first, then follows the links from
`lookup_links` with `parent` before lexical `up`, asking each linked frame's
`lookup_here` and sharing one seen-set. `lookup_start` is `lookup_here` plus the
frame's own elements under an index key: elements belong to the frame that holds
them, so a lookup along `.^` finds names but never elements (spec a28/10h). A
revisit is a miss for that branch rather than an error or recursive overflow,
and `Frame.globals` is consulted once as the final tier after the non-global
graph is exhausted. An operator found there takes the frame the lookup started
at as its left operand, and not `origin`, which only grades visibility.

Specialized frames customize the template through protected hooks instead of
recursing through public `get`: `lookup_here` supplies computed local values,
`lookup_start` adds what only the starting frame answers, `lookup_links`
supplies structural links such as a handle target, and `lookup_result`
transforms a successful value, such as binding a closure to its handle target.
Keeping traversal and cycle state in `MetaFrame.get` prevents a specialization
from accidentally resetting the guard.

### Looking Further

`..` goes on looking (#677). Inside a closure that a name found, `.. .x` looks
for `x` from the next place along, and what it finds runs with the same `_^`. It
is the same walk and not a second one, in two parts:

- **Where a closure was found.** The traversal tells `lookup_result` which frame
  answered, and every site that binds a found closure counts how many steps
  along `.^` that is (`placeAlong`). The count is the `place` of the
  `BoundMethod` and of the `ReceiverState` its call runs with. It is a place and
  not a frame, because a write to a member held along `.^` copies that frame
  into the link that reaches it, and a functional update copies the frame that
  was asked: the copy has the same place and is another frame. It is counted
  when the closure is found and not when it is called, because an argument, or
  whatever runs while a name holds the closure, may write in between.
- **Where the walk goes on from.** A starting frame may answer `lookup_passes`
  with a number of frames to pass. The traversal then visits the same frames in
  the same order, and that many are silent. HC's own table still comes last,
  with the starting frame as an operator's left operand, and it is asked even
  when the walk has fewer frames than it was to pass. A frame the walk has
  passed is never asked again, so a chain of `..` only moves forward and cannot
  loop.

`..` itself is a value, `FrameOnward`, and adds no kind of name. A name applied
to it reads through `followed()`, as a path through any value does, and that
answers a handle on the running call's frame whose lookup passes that place. It
asks on behalf of that frame, so a `_name` further along answers as its bare
name would, and a `__name` is refused. The handle has the authority the call was
given and no more, so a marked closure reached from an unmarked one answers a
functional update. An operator asks the same handle through `declaredOperator`,
so `.. + _` is `.. .+ _`. Whatever else is asked of `..`, and whatever would
store it, gets `$!.name-missing ..`: it reads and calls, and binds nothing. Only
the frame's `.^` is followed, never the scope the frame was written in, which is
the rule for every dotted name (#400).

A size is looked for the same way, and then HC's own rule answers (#685). A size
operator asked of a frame never goes through the name walk (#411): `sizeFor`
answers both who declares the size and what the native rule is. `..` needs the
two apart, so it reads `.#` as any name, and with none further along asks
`ownSizeFor`, the native rule past whatever the frame declares. The guard
against a size that reads itself needs no change. A `.#` further along that asks
`_^ .#` comes back to the frame, which is being observed, and is
`$!.cyclic-observation`. A loop that never asks the frame itself is
`$!.recursion-limit`, as one through any name is. A step of `..` is not a nested
observation and does not count toward `OBSERVATION_DEPTH_LIMIT`, since it only
moves forward along `.^`.

A run of dots was once a ladder of call parameters, `.` for this call's and `..`
for the enclosing call's. No operator has supplied a parameter since v0.15.0, so
no program could reach it, and it is gone: `.` and `..` are the two names above,
and a longer run is `$!.name-missing`.

## Effect Marker

One spelling rule covers the whole effect axis: a trailing underscore on a key
means the key touches identity. `counter_` names a mutable handle on its value,
and `.set_ {…}` declares a closure that may write the receiver it runs against.
Because the two halves share a marker, the lexer needs no rule to carve a
mutating marker out of an operator character, and `:` denotes if-else alone.

`effect-marker.ts` is the only place that reads the marker. `FrameSymbol.in`
asks `touchesIdentity` for handle mutability, and every `BoundMethod` is built
from a `MethodEffect` produced by `methodEffect` where the closure meets its
receiver, so the effect engine receives a graded fact instead of testing a key's
spelling itself. `MethodEffect.name` is the key without its marker, which is how
a diagnostic names its subject. A marker alone is not a marked key: `_` and the
longer underscore runs `FrameArg` uses are keys of length one and up whose whole
text is the marker, and they grade as non-mutating so that a diagnostic never
loses its subject.

Nothing distinguishes a mutable field from a marked closure at the spelling
level; the value's own type does. A `FrameArray` found under such a key becomes
a handle, and a `FrameLazy` becomes a `BoundMethod`. That is also why the marker
is not purely additive: a block-valued field spelled with a trailing underscore
before v0.11.0 is a marked closure now. Leading underscores are a separate axis,
graded by `resolve_here` for visibility, so `.__secret_` is a private mutable
binding.

## Handles

A handle is a name's effect-qualified reference to a value, and nothing more.
Two rules define it:

- **Transparency.** Wrapping does not change what a value prints, equals,
  exposes, or answers when applied; rendering, data, metadata, array views, and
  application delegate to the target, and assignment unwraps, so a mutation
  lands where it would have without the wrapper. Application never writes
  through the name: a collect lands on the target's `collectingCopy()`, a fresh
  aggregate sharing its elements, whether or not the name is mutable.
- **Target lookup.** `get_here` answers missing by design, so explicit dotted
  lookup resolves against the caller's origin rather than the wrapper. A handle
  created by a read records the scope of that read for its evaluation roots
  only: lookup through it reaches the target and its `.^` chain, never that
  scope, so `o.k` misses when `o` has no `k` (#400).

Finding a closure through a handle or by bare name on the active raw receiver
yields a `BoundMethod`, and so does reading one by dot from a value no name
holds, which binds it immutably because such a value may still be shared
(v0.23.0). Only a field is bound: a closure found under an element index is data
the aggregate holds, so a handle answers it as itself, and `xs.0 === C` holds
for `.xs [C]`. The `BoundMethod` owns the effect rules for that pairing: a
marked closure acts on the receiver itself through a mutable handle, and on an
instance copy through an immutable one. An unmarked closure retains receiver
read access but receives no receiver-write capability, so a receiver-targeted
`@name` returns `$!.method-not-mutating @name` through either kind of handle. A
bare marked sibling called from such a closure is rebound functionally instead
of escalating the outer one to an in-place write. Handle mutability selects
original identity versus functional copy only after the marker authorizes
mutation.

The receiver is also reachable by caret. `EvaluationScope.lexicalAt` answers the
receiver at the level that reaches the scope a closure was written in, `_^` from
its body and `_^^` from a block one level in, reading it through the same
`receiverLayer` that bare-name lookup pushes. The count stays lexical (spec
a06), and the receiver keeps exactly the authority the call was granted, so a
closure found along `.^` reads the receiver's fields, a functional copy reads
its own, and `_^.m_ ()` in an unmarked closure is a functional update.

One immutable `ReceiverState` carries the exact receiver, copy provenance, bare
sibling binding mode, and private write brand from `BoundMethod` to the
invocation frame. Syntax nested on the explicit evaluation stack reads that same
object. A closure literal evaluated in that invocation receives a plumbing copy
marked with the state object's identity. Fresh built-in conditional and iterator
curries forward authority only when the callback bears that matching marker, so
nested inline blocks retain the decision while unrelated named helpers and
ordinary helper calls cannot acquire it.

An alias first searches the receiver and its `.^` chain. A hit consumes the
write brand; a miss searches the closure's own scope and the scope it was
written in, never the prepared argument or parameter supplied by the caller and
never the scope its receiver was read from. Reads and writes therefore agree: a
closure's free names are lexical (#400).

## Equality

The three operators are a ladder, each strictly stronger than the last, and
`Frame` owns one method per rung:

- `equals` (`=`): the same value. Atom families override it, and `FrameArray`
  compares its complete view, visible properties then elements, by `=`.
- `typeEquals` (`==`): `equals` plus the same class at every node, so the
  numeric rung counts. The class is the exact constructor, so a subclass is a
  type of its own: a `FrameCount` is never `==` a `FrameInt`.
- `identical` (`===`): the same frame. A frame that `ownsIdentity()`, which is
  every `FrameArray`, compares by reference; anything else falls back to
  `typeEquals`, because the copy contract makes sharing it unobservable.

`referent()` is how a handle stays transparent: every rung unwraps through it,
so a handle is equal, type-equal and identical to its target. No id is ever
returned by a comparison. See
[`a14/01`](../../spec/a14-bfg/01-equality-ladder.md).

## Declared Application

Applying an aggregate collects, unless it declares `apply`, or `apply_` when the
rule writes the receiver (#375). `FrameArray.applicationMethod` finds it on the
aggregate and along its `.^` only, never in the lexical scope, and `apply` runs
it as a `BoundMethod`, so a handle's mutability decides whether `apply_` writes
the target or answers an updated copy, exactly as for any marked closure. A step
answering nil leaves the receiver unchanged. An aggregate with a declared
application no longer `collects()`, so a refusal applied to it stays a refusal
instead of being held.

Observation can be declared the same way (011.20). An aggregate observes its
elements, so one that keeps state in fields observes as Count 0 and Size 1,
unless it declares a member named `#` or `##` (`OBSERVATION_KEYS` in
`lib/frames/declared-protocol.ts`), which `FrameArray.sizeFor` and `nativeSize`
answer in place of the list rule. A member holding a value is the answer; a
closure is run immutably
([`a21/20`](../../spec/a21-hc-ergonomics/20-Claude-a-size-member-holds-a-value.md)).
Every declared answer must be a Count, else `$!.declared-observation`; a closure
that observes its own receiver and key already being observed is
`$!.cyclic-observation`, and nesting past `OBSERVATION_DEPTH_LIMIT` (32) is
`$!.observation-depth`. A closure declared under `#+`, `#-`, `#=` or `*-` is run
the same way, and answers a value of any kind: a Zenum declares `#+` to answer
the Denum it was read from, and each class declares `*-` to compute the default
sign rule. The closure runs on every observation and cannot write its receiver,
but may act on other state it reaches. `.###` is the raw Denum, built from each
element's Size. Declared Size supplies a terminal weight. Raw Denumeration is
native; `.##*`, `.##^` and `.####` are no longer native observers. A constructed
Denum has the `Denum` of `hc/denum.hc` as its `.^`: an array of Counts, its
loads, that may state a rank, `[.^ denum-class; .*% r; w0,
…]`, and stores no
Count, so its Count is its number of children
([`a21/23`](../../spec/a21-hc-ergonomics/23-Claude-denum-child-of-its-class.md)).
A ranked Denum's child at position i adds to address i mod 2 ** r. Denum
arithmetic acts on the loads only in HC; `fourth-hash.ts` recognizes a Denum by
type alone: an array whose `.^` is the shipped `Denum`, with Counts as elements
and no rank or a Count rank under `*%`. Members such an array adds or overrides
are its own, and `.###` answers a copy of it. Anything else takes the derived
path. A router answers the Denum of its routed children's Sizes in routing
order: of rank r when it has 2 ** r channels, since that Denum's address rule is
the router's channel rule, and of rank zero otherwise.

The interpreter's own output is not application. The evaluator's output array is
also the file scope, so a top-level `.apply` lands on it; `Frame.collect` is the
plumbing path that `EvalPipe` and `evaluate` use, and an aggregate collects
there unconditionally.

Integer repetition asks first (v0.22.0). `FrameInt.repeat` refuses a negative
count, then asks the argument's `repetitionFor(count)`, which `Frame` answers
`undefined`. Text and `FrameBits` answer their content joined n times, so zero
of either is its own empty value, `“”` or `\0\`, and never nil (a32/01, 2.3).
`FrameList` answers a plumbing `copy()` holding the terms it keeps once, its
properties and statements, followed by the terms it repeats, its elements, n
times and shared. Each refuses an answer over the size budget with
`$!.size-budget`, naming the count. `repeatsTerm` decides which terms repeat:
`FrameSchema` repeats every term it does not hold as a property, statements
included, because a schema's terms are all type terms, and it recompiles a
compiled matcher from the repeated terms. A result left with no term at all is
the literal's empty value: nil for a `FrameGroup` and `Frame.all` for a
`FrameSchema`. An aggregate with a declared application answers `undefined`, so
repetition applies it from nil, within the size budget. A value with neither a
repetition rule nor a declared application has nothing to repeat, and
`FrameInt.repeat` refuses it with `$!.repetition-domain` (a32/01, 2.2): a
closure and `<>` are such values, and the count was dropped for them before.

One size budget bounds every answer (a32/01, 5.1). `size-budget.ts` holds
`SIZE_BUDGET`, 1,000,000 elements, and `overBudget(asked)`, the one error,
`$!.size-budget`, which names the operator that asked or the count of a
repetition. Repetition, `&|&`, `&|`, the deal of `/`, the occurrence product and
the weighted walk all ask it. A splice and a deal refuse only an answer that is
also longer than their source, so a filter is never refused. The weighted walk
has two bounds that are not sizes, and each has a reason of its own:
`$!.branch-depth` past 128 levels and `$!.branch-width` past 65,536 branches.
The joint product of `*` answers the same error at a lower bound of its own,
262,144 records, because a joint record is about 2 KB where an element is a
pointer: 250,000 records measured 575 MB, and a million exhaust a 4 GB heap
before the check can refuse them.

What an operation is handed is read-only (#419). `Frame.readOnly()` answers the
frame itself, `FrameArray` an immutable handle on itself, and `FrameHandle`
itself, so a handle the caller passed keeps its mutability. `_` and deeper
argument levels read through `EvaluationScope.argumentRead`, and
`FrameInt.repeat` applies through the operand's read-only view, so a map's
element, a closure's argument and a repetition's operand are never written in
place. Only what the operation created is written in place: a fresh literal, and
a reduce's accumulator after the step that copied it.

## Copy Contract

Copying is two operations, not one, and every call site belongs to exactly one
of them:

- **Plumbing copy** — `Frame.copy()`. A shallow clone with an independent
  metadata map, flags, and a fresh id, for interpreter internals that need those
  and nothing more. It promises no object semantics; nested aggregates are
  shared.
- **Instance copy** — `Frame.instanceCopy()`. The object-semantic operation a
  write takes, through `Frame.writeCopy()`, when the frame it writes is shared.
  It gives the frame fresh identity and shares its members and `.^`; a closure's
  copy keeps the scope it was bound in (`FrameLazy.boundCopy`).

Binding never copies (spec a25/27a §1). Every binding counts: a name, an
element, a member, a parent. A frame counts its bindings up to two
(`Frame.noteBound`, `isShared`), and the count never goes down, so over-counting
can only copy more than needed, never let a write show through. A write goes
through a place, the handle it was read by, which records the frame holding its
target and the key (`FrameHandle.heldBy`). Every check a write makes, its
permission, the slot's schema and the write guard, reads the slot as it is, and
only a write that passes them copies anything (spec a25/27e F2). Then
`FrameHandle.writeTarget` resolves that holder the same way, top-down, owning
each shared frame along `.^` on the way to the slot, and when the target is
shared puts a `writeCopy` of it in the exact slot it was read from
(`Frame.installCopy`, which names the slot by its key: a member, an element
index, or `^` for the parent; spec a25/27e F1). The writer's place holds the
copy and every other binding keeps what it had, another slot of the same holder
included. A write copy holds each of its members a second time, so a later write
below it copies them in turn. Installing a copy is no commit: the copy equals
what it replaces, and the write that follows is the commit.

A marked closure reached through an unmarked name is a functional update:
`p.set_ 2` leaves `p` alone and evaluates to the new value. Bodies are never
copied — a `BoundMethod` passes its receiver as an explicit argument rather than
rewriting a copied closure. The copy is lazy (#401). `BoundMethod` takes a write
copy of the receiver only, so whatever the call never writes keeps its identity:
a Figure the receiver holds is still the same Figure in the result, and the
original is untouched at any depth, because everything under the copy is shared
and so copied before it is written. A slot found along `.^` is reached through
the copy's link, so it is copied into that link too.

The place decides every write, inside a functional update too (spec a25/27e T4).
The receiver is the call's own copy, and any other write the body makes lands
where its own name's place says: `.c_.n 1` writes `c_`, and `@count 5` writes
the `count` it finds. A functional result is an ordinary value, so bound through
a mutable name it is written like any other.

Isolation wins where the two effect rules meet. A nested `inner_` declares a
mutable identity, yet reaching it through an **immutable** outer receiver still
forks it, because the outer handle governs the whole aggregate it reaches:
"untouched at any depth" would otherwise be false, and a caller holding the
outer value immutably would observe a write through it. A trailing underscore
declares how a name may be used, not a promise that an enclosing copy will share
its target. Reach the inner identity through a mutable outer handle when sharing
is the point.

## The Write Guard

The effect arrow `A -> B` is out of the language until it is redesigned
([a25/30](../../spec/a25-signature-as-parent/30-HCL-arrows-out-handles-next.md)).
The lexer still reads `->` as one operator, so `a -> b` cannot be misread as
`a -` and an unterminated schema, but no operator answers to it.

`write-guard.ts` makes a piece of work read-only towards everything it did not
make. While a `WriteGuard` is active, every frame constructed notes itself as
created (`noteCreated`, in the `MetaFrame` constructor and in `copy`), and every
commit point calls `guardWrite` before the write lands: `MetaFrame.set`,
`setParent`, the lexer pipe's `get_here` when it rewrites a receiver's source,
`FrameArray.collect`, `reset` and `writeElement`, and a write's copy in
`FrameHandle.writeTarget`. It refuses a write to any frame the guard's work did
not create, throwing `RefusedWrite` before the write lands. Whether a frame was
created is a fact about when it was made, never about what kind of frame it is.

Schema predicates are the guard's one user (`schema-predicate.ts`, spec #536,
[a25/25b §7](../../spec/a25-signature-as-parent/25b-Claude-rulings-on-25a.md)):

- **When a schema is built,** a predicate is refused with
  `$!.schema-predicate-effect` if the atoms `&` collects from it establish a
  write by themselves. `Frame.writesAmong` reads the atoms one statement at a
  time, and each term answers `writesIn` for itself: a dotted word that begins
  its statement declares its name, an alias given a value writes the name it
  stands for unless the predicate declared it, a marked member given a value
  writes its receiver unless the statement begins with a declared name, a list
  written in the body writes what its terms write, and a closure written in the
  body writes nothing, since it runs only when called. What a call will do is
  not predicted.
- **While it matches,** each call and each evaluated schema term runs under a
  `WriteGuard`, so a write the build could not see, through the matched value or
  a closure held in an aggregate, is refused before it lands and the match fails
  with the same reason. The frames the call creates, its own bindings included,
  stay writable.

## Numeric Ladder

Ranked numerics promote along one ladder, root first:

```text
FrameCount → FrameInt → FrameDecimal → FrameRational → FrameNumber
```

`NUMERIC_RANK` in `frame-numeric.ts` is the only place that orders the rungs, so
inserting one below the root, such as a future `FrameBit`, renumbers that table
and nothing else. `+`, `-`, `*`, `%%`, ordering, and `=` promote both operands
to the higher rank; `/` and `**` choose their rung as before.

`FrameCount` is the root and the value of every digit literal, `0` included: a
negative number is a FrameInt because it is an operation's result, the lexer
having no signed literal. It extends `FrameInt`, so whatever accepts an integer
(repetition, ranges, byte lengths, bit widths, `exactInt`) accepts a count. A
count prints exactly as the same integer does. Counts are closed under `+`, `*`,
`%%`, and a nonnegative integral `**`, which answer counts through
`FrameInt.sameRung`. The operations that can leave the domain answer the rung
that holds the result whatever its sign: unary minus and `-` answer a FrameInt
(`5 - 3` included), and `/` answers a ratio, which collapses to a FrameInt,
never a count, when it is whole. The decimal-digit `SYNTAX` descriptor belongs
to `FrameCount`, and `FrameBits` routes zero-led digits to it. An integer prints
its value (a32/01, 6.2): `FrameInt.spelling` is the digits of the value, so
`0123` and `+5` print `123` and `5`. The form it was written in is kept apart,
and a value never prints it. A fraction or a sign written next to the integer
reads it, because a decimal and a sequence keep what they were written with:
`-0.5` is negative though `-0` is zero, and `007.5` and `01.02.03` keep their
zeros. The printer of source reads it too. A term a closure holds is not yet a
value, so `renderSourceTerm` and an expression's own printer ask
`Frame.sourceString()`, which is `toString()` for every frame but an integer,
and an integer answers the form it was written in. So `{0123}` prints
`{ 0123 }`, which reads back as the closure it is, and `{01.2.3}` is not
`{1.2.3}`, as what they answer is not; `[0123]` is a value and prints `[123]`.
Where an operator wants a count, it asks `Frame.countValue()`, which an integer
that is not negative answers with its value, whichever operation answered it
(a32/01, 2.1): the deal of `/`, a key's offset and a declared size all ask it,
and repetition is `FrameInt.repeat`. No other rung is a count, so a whole
decimal is refused as a fraction is: `2.0` is not cast to `2` (a32/07, 5). The
Count type is the rung itself, and is asked of the class, as a Denum's loads
are. No numeric type casts implicitly; a program casts a number by applying it
to a type ([a34](../../spec/a34-a-value-applied-to-a-type-is-cast.md)). The
value's `apply` asks the argument `Frame.castOf`, which only a `FrameType`
answers, by asking its representative `castFrom`. `FrameNumeric.castFrom`
promotes up the ladder and comes down through `castRatio` and the rung's
`ofRatio`; `castRatio` is `exactRatio`, except that `FrameNumber` answers the
exact value of a finite host number, which arithmetic never asks for;
`FrameBits.castFrom` keeps the bits and takes the grain. An answer of `null` is
`$!.cast-domain`, and `undefined` leaves the application to what it was, so no
receiver asks what kind its argument is. `FrameTypedZero` exposes the five bare
scalar typed zeroes (`0n`, `0z`, `0f`, `0q`, `0r`, #746) acting as converters,
routed from `FrameBits.SYNTAX`: each holds the canonical `FrameType` for its
rung, decodes Bits through the shared `Frame.decodedNumber()` protocol (also
used by `0d` when encoding non-decimal Bits), and delegates to
`FrameType.castOf`, refusing any non-numeric or unrepresentable value with
`$!.cast-domain`. An aggregate that declares its own application, such as a
Denum, asks `castOfDeclared` in place of `castOf`: there a type answers the
value when it has that type and `$!.cast-domain` otherwise, so the declared rule
never receives a type
([a33/12d](../../spec/a33-shannons-hotel/12d-Ternary-the-denum-fixed.md)). The
same record has the one exception to the floor of a declared Size: a receiver
that states a positive rank, `.*%`, may have the Size 0. A count is also what
the language answers when it counts: a scheme handler's completed fold answers
what it wrote, and `make_context` turns a host's digit string into a count.

A count and a FrameInt are distinct types, as a FrameInt and a FrameDecimal are.
`=` and ordering compare values across rungs, so `2 = (5 - 3)` holds, while `==`
and `===` compare exact types: `2 == (5 - 3)` is nil. Subclassing only lets
integer consumers accept a count; `typeEquals` compares exact constructors.
`FrameType.match` asks membership, which is directional on the ladder only: a
type whose representative has a non-null `rank` admits a numeric value whose
`rank` is at most its own, and binds it unchanged (#410). So `(5 - 3).<>`
matches a `2`, but `2.<>` does not match `5 - 3`, whatever its value. Unranked
numerics (`FrameSequence`, `FrameTypedNumber`) and every other subclass pair,
such as `FrameResource` and `FrameURI`, compare exact constructors.

## Type Matching

First-class types implement the `FrameMatcher` protocol. A pure match returns
either failure or success evidence. Binding validation and the `~` operator use
only membership, while applying a type returns the evidence. `FrameSchema`
delegates equality, structural, and bit-layout behavior to separate immutable
matchers so adding a domain does not add domain logic to schema storage or
binding resolution.

Bit capture application has a separate constructor path: `<w@Bit>` applied to a
nonnegative integer pads it to an exact-width binary blob, while `<[@Bit]>` uses
the minimum width (one bit for zero). Integers remain outside bit-schema
membership, including binding validation. Fixed widths must be positive safe
integers; allocating a constructed blob is bounded by the size budget, as
repetition is. `FrameBits` hands out pieces of its own grain, first piece first,
retaining leading zeros, while structural `asArray()` continues to treat it as
one atom. All element consumers use those pieces: map, reduce, structural
Flop/Cart/Zip, and raw Denumeration, whose loads are the widths of the pieces. A
value's base is how it is cut and written: a grain, a prefix, its digits, and
where it fills. Two bases may share a grain, as `0x` and `0d` do. A join
converts the right side to the receiver's base and fills its last piece with
zeros, on the left in every base but `0s` (a29/08). `0d` is a pure BCD receiver
(`0d 0x1b` is `0d27`), and reading Bits as a Count belongs to `0n`. The bitwise
operators have no receiver, so they take the greatest common divisor of the two
grains, at the base whose every piece is a value. `+^` is not one of them: it
answers in the base of its left side, filled as a join fills (#733). Applied to
any other value, `FrameBits.apply` takes in what has bits (#663): text as one
byte for each character, a list as each element applied in turn, and a
nonnegative integer in as many digits of the receiver's base as it needs. A
sigil alone spells the empty Bits of its base (`0c`). What has no bits is
refused with `$!.bit-domain`, where the receiver once answered itself and
dropped the argument. `orderAgainst` orders two Bits bit by bit over their
shared width, the shorter first, so the grain does not count (a32/01, 4.1); the
ordering operators ask it of any left operand, and `Frame` answers that it has
no order. `=` compares bits and width; the base is `valueType()`, so `==`
compares it too ([a29](../../spec/a29-frame-bits/02-HCL-design.md)).

Every bit layout has one whole match, `matchWhole`: the blob, start to end,
against the layout. A layout applied alone, an option of a choice and a field
being built all ask it, so each answers what the others do. `applyWhole` adds
only what application alone adds, a width or a remainder building a blob from a
number, and a choice asks each option for it in turn, so a width in a choice
answers as the width does alone (a32/01, 8.4). Membership asks the match and
never the builder, so a number is no member.

Reducing a bit layout into an object selects its named captures in layout order
and ignores extra object fields. Each field is built by matching its blob whole
against the field's layout, under the field's name (a32/01, 8.7), so building
has no checks of its own and refuses with the layout's own reason: a width that
is short is `$!.insufficient-bits .field 0`, and one that is long is
`$!.unconsumed-bits .field n`. A width answers the blob as the object spelled
it, and a literal the blob as declared.

A build answers bits alone, a list at every depth (a32/08). A nested sequence or
repetition answers the list of its bits and never the object it parsed, because
a named member gives Bits nothing, and the bits would be lost when the list is
joined. A field also takes what its layout parsed: a sequence or a choice takes
an object and builds it by its own rule, and a repetition takes a list and
builds each element. Each takes what it asks for and passes over the rest
(a32/09): a sequence the fields it names, and a repetition the elements, so a
named member is passed over as Bits pass over one. So a layout with no choice in
it rebuilds every blob it parses: `(S | (S v)) | \0\` has the bits of `v`. A
choice builds by its first option that has every field, each option asked as it
answers alone. An option whose build passes over no field, at any depth, goes
ahead of the rest (a32/12, a32/13): it is the one that undoes a parse, as the
whole match is the one that uses every bit. So a choice of sequences rebuilds a
blob whichever option parsed it, where an earlier option that has those fields
and fewer used to build it and drop the rest. Only the build can say what it
passed over, so it answers that too, and nothing predicts it. The exception is
options that name the same fields in another order: a field is asked for by its
name, so the first that builds answers, whichever parsed. An option that names
no fields refuses a build alone, and so takes only a blob.
`BitLayout.buildField` is the one owner. It answers a `BitBuild`: what a match
would capture, which the fields after it read, the bits, and whether it passed
over no field. A layout with no fields to select, a width, a remainder or a
repetition, still answers `$!.unsupported-bit-construct` when it is reduced
alone (a32/01, 8.5). A build deliberately answers the ordered capture list;
joining that list is ordinary application.

Deferred capture closures receive a fresh object of earlier capture values and
return a bit schema. The schema may be any layout a written capture could be
(a32/01, 8.6): the capture keeps the closure and asks it for its layout at each
match and each build, so a sequence has one kind of capture. They run through
the same read-only guard as schema predicates. A width is the value of the terms
before the unit, resolved in that call's scope under the same guard, including
during compilation and repetition, so `<h.n@Bit>` and `<(2 * n)@Bit>` are
widths. A blob width supplies its unsigned value. `@Bit` is reserved as the
single-bit unit; `@Byte` uses an explicitly bound exact `Byte` schema when
present and otherwise defaults to eight bits. A non-schema Byte binding is
refused. Remainders are terminal and nonempty, and matching must consume the
entire input. No partially matched evidence escapes on failure.

What the compiler can see is refused where the schema is written (a32/01, 8.9).
The compiler answers an error in place of a matcher, the schema answers that
error as its value, and so no name is ever bound to a layout that could admit
nothing. That covers a width that is no positive whole number, always
`$!.bit-width` with the width (`$!.bit-width 0` while empty blobs remain
deferred, #375), a literal field of no bits, a capture named twice, a remainder
or repetition that is not last, a field that is no layout, and a schema that
spells the bit unit in a form that is none of these
(`$!.unsupported-schema-match`). A candidate written in place that is refused
refuses the schema that holds it. What only a match can know is refused at the
match: what a deferred capture answers, and a capture its closure reads.

Inside a bit layout, captures can also be literal fields, ordered choices and
repetitions (#311). Each such layout matches at a cursor in the input. A capture
schema of blobs (`<0xa>`) consumes the width of the blob it matches, compares
bits rather than spellings, and answers the declared blob. A schema of bit
layouts (`<parse-x, parse-y>`) tries its options in order and keeps the first
that matches, with no backtracking once one has. When every option fails, it
reports the first failure that happened after an option's opening field matched,
and `$!.no-bit-alternative` otherwise. A nested choice whose options all failed
at their opening fields counts as not applying, so the rule holds through
nesting. `<[element]>` repeats a layout until the input ends; each element must
consume a bit, and any mismatch fails the whole repetition. An element written
with bit syntax that fails to compile refuses the repetition with its reason
(`<[<0@Bit>]>` is `$!.bit-width 0`). Repetitions are terminal like remainders.
Outside a bit layout these schemas keep their enumeration meaning. One parse
keeps a capture scope of every named capture made so far, and a deferred capture
receives that scope, so a width captured by an earlier repeated element sizes a
later one. A name the deferred capture needs that neither the parse nor the
enclosing scope binds is reported as `$!.capture-missing .field name`. The scope
belongs to the match: a failed option's captures are discarded with it, and no
caller or ancestor binding is written. Construction builds a literal field, a
nested choice and a nested repetition alike, each from its blob or from what it
parsed; a repetition on its own has no fields and refuses with
`$!.unsupported-bit-construct`.

Outside a bit layout, a schema whose evaluated candidates are all compiled bit
layouts is a top-level choice (#312), such as `<Register, Immediate>`. A
candidate written in place means what a named one means (a32/01, 8.3), since the
choice is made from what the candidates evaluate to and never from how they are
spelled: `<<8@Bit>, <16@Bit>>` is a choice of two widths. It asks each option
what it answers alone (a choice option's own options too), so it admits exactly
the blobs its enumeration admitted, and answers the first match's captures.
Failures follow the nested rule, with `$!.no-bit-alternative 0` when no option
got past its opening field. Construction answers the capture list of the first
option that builds the whole object, passing over no field at any depth, else of
the first that builds from it. Fields are checked before building, and an option
missing a field does not apply, so the reason reported is the first refusal, as
the options are written, of one that had every field. When no option had every
field, it is the missing field of the first option whose literal fields (such as
an opcode) the object does not contradict, else the first option's missing
field. Membership, binding validation and `.#` (the option count) are unchanged,
and a repeated choice is rebuilt from its repeated options. Inside a layout it
is the ordinary cursor-based choice, and a one-option choice is that option.
Schemas of blobs, or of blobs mixed with layouts, stay enumerations.

## Context

The public `Context` map supplies initial bindings. Runtime evaluation uses an
immutable `EvaluationScope` with named argument, parameter, receiver, and
write-target roles plus an enclosing-scope link. Syntax derives scopes rather
than pushing positional frames, and closure literals capture a per-evaluation
scope without rewriting shared closure or body ancestry. Reading a closure that
is already bound answers that closure, and the read leaves its `up` alone, so a
closure handed on through another closure's name still resolves its free names
where it was made (#424). Evaluating an array or group literal never writes the
parsed form, which is source a closure evaluates again on every call. Each
evaluation declares into a fresh copy (#404). No name can rewrite a closure's
body, captures or contracts, whether or not its key carries the effect marker;
on a closure-valued key the marker only lets the closure write its receiver. The
`^` signature and `^^` return contract are therefore bound onto a copy
(`FrameLazy.withSignature` and `withReturn`, through `boundCopy`, which keeps
the captured scope), and `BindType` and `BindReturn` answer that copy. A name
holds it when the name is bound to the answer: `.f (.a, .b)^{…}` and `.f f^^<…>`
bind `f`. Every other name holding the original keeps its signature and
contract, whether the closure was declared on that line or long before (#485).
Neither operator knows about names: a bare read such as `g ^^ <…>` answers a
refined copy that nothing holds (spec a25/25b §3).

`ClosureSignature` (`lib/frames/closure-signature.ts`) owns a `^` signature: the
names it declares, and how a call's argument supplies them (spec a21/08). `^`
hands it whatever value the declaration bound, and it reads the names from a
group, an array or a single name. The signature binds to the closure: `BindType`
answers the closure with those names when its left operand is a signature, so
`.double .n^{n + n}`, which groups as `.double (.n ^ {…})`, binds `double` to a
value. Spaced, `.f (.a, .b) ^ {…}` binds `f` to the group and answers the signed
closure, which nothing holds, so the tight spelling is the canonical one (spec
a25/25b §3). A value that declares no name is no signature. A closure takes one
argument, so a signature with one name binds that argument whole, and a
signature with several names fills them, in written order, from the elements of
a group or an array, refusing an element left over. It asks whether a name was
given through `getOwn`, as the call itself reads its argument, so an argument
held under a name, which arrives as a handle, supplies its target's properties
and elements. The names it supplies are declared in a fresh frame that
`EvaluationScope.call` takes as the call's own, found ahead of the argument. The
argument is never copied or written, so the body's `_` is what the caller passed
and a write through it reaches a mutable argument (spec a21/09).

A call reads its explicit argument through `Frame.getOwn`: the argument's own
properties and those along its `.^`, never its lexical scope, so the scope that
built an argument cannot bind a closure's names (spec 7, layer 2). A block
nested in a bound closure runs with the receiver state that closure forwarded,
and `EvaluationScope.call` does not push those receiver layers again, so that
closure's locals stay ahead of the scope its receiver was read from.

Context bindings remain homoiconic Frames and are created with `make_context`
when entering through the public evaluator.
