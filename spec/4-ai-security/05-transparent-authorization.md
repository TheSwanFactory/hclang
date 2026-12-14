# Transparent Authorization of Implicit I/O

**Status:** conceptual architecture; scoped REST realization implemented. See
the [source audit](../a24-transparent-authorization/01-hclang-auth-audit.md) for
the implementation boundary, existing tests, assumptions and gaps. This refines
[`03-dynamic-total-resource-effect-typing.md`](03-dynamic-total-resource-effect-typing.md).

## Thesis

> **Transparent authorization of implicit I/O is HC's proposed route to total
> isolation; the scoped REST implementation realizes part of that model.**

- **Implicit I/O:** HC code applies Frames without knowing or caring whether an
  application is pure, simulated, or connected to an external resource.
- **Transparent authorization:** the enclosure supplies bounded authority;
  the resource implementation authorizes individual effects against current
  grant state. The mechanism is transparent to ordinary use and explicit to
  the enclosure and verifier.
- **Total isolation:** the intended conditional guarantee is that HC code
  cannot affect anything outside the authority supplied to its measured
  context, assuming complete mediation and non-amplification.

## The HC execution model

HC programs are executable Frame structures. Evaluation is a left fold using
uniform double dispatch. These forms are equivalent:

```hc
resource request
(resource request)
resource(request)
```

There is no special call syntax and no I/O instruction. Every application
returns a value, and every top-level value becomes output.

Literals evaluate to themselves. An HCSV file containing only constants
therefore outputs itself: it quines. Code and data do not pass through separate
execution models; operations merely cause some Frames in the same structure to
evaluate differently.

Conceptually:

```text
application : Frame × Frame → Frame
program     : fold-left(application, Frames) → output Frames
```

The caller decides where to assign or emit the returned value. A callee receives
non-mutable values, may read them and perform arbitrarily complex computation,
then returns a value. Mutation requires the caller to supply an explicit mutable
Frame on which assignment is possible.

Application is always double dispatch, so behavior belongs to the interaction
between the participating Frames rather than to special syntax or a privileged
I/O operator.

## Bind authority, authorize each effect

An ordinary designation carries no external authority. A trusted enclosure
supplies the root and bounded grants; resolving a designation binds a resource
Frame to an available interpretation. Individual operations are then checked
against the applicable grant and current state:

```text
bind(enclosure, designation) → ResourceFrame
authorize(ResourceFrame, operation, current-grant-state) → decision
```

This is conceptual notation, not HC syntax. Binding does not perform I/O or
guarantee that an operation will be admitted.

The constructed Frame is a **capability closure**. In the conceptual model it
encapsulates the following (a stable designation need not itself be hidden):

- resource identity and its binding to authority;
- the permission bound to this handle;
- any credential or host handle needed to exercise it;
- lifetime, budget, and revocation state;
- the resource-specific implementation; and
- mandatory evidence production.

In the intended enclosure, the resource interface supplies a Frame rather
than its backing credential. Preventing forged provenance, widened permissions
and recovery of a more powerful host interface is an assurance obligation.

After construction, use is ordinary HC application:

```hc
resource request
```

There is no authorization operation in that expression. The caller need not
invoke a policy engine or distinguish a live resource from a compatible pure
substitute. The authorization decision is not expressed by the caller; it is
enforced by the resource implementation at the point of effect. In live REST,
the worker checks the selected grant, operation, ancestry, revocation,
lifetime and budgets before dispatch.

## Designation, authorization and authentication

The implemented resource model distinguishes an inert URI from a bound Resource
Frame. A URI literal is ordinary, printable data; evaluation extends the root
binding supplied by the invocation. The resource's spelling is not a credential
and does not authorize access in another invocation. A bound Frame does carry
authority as reachability.

For REST, the harness installs grants and workers. Reads and completed write
folds select the longest installed base containing the requested URL; applying a
request record selects an exact installed base. The worker enforces scope and
applies the configured authentication material. Code can select among installed
grants by naming resources, but cannot independently change the credential
backing a grant. A different harness configuration can authorize the identical
program differently.

Credential blindness here means the resource interface does not hand the guest
the backing credentials. It does not mean that credentials cannot be represented
as ordinary data, that an embedder cannot explicitly disclose them, or that a
server cannot reflect them in its response. The actual REST contract depends on
trusted, non-reflecting providers and the supported enclosure. This is
compatible with object-capability security, not a rejection of capability
closures.

## Transparent does not mean ambient

Transparent authorization is invisible to the computation but not absent.

| Perspective                     | What is visible                                                                               |
| ------------------------------- | --------------------------------------------------------------------------------------------- |
| HC code or an LLM generating HC | Frames, application, and returned values                                                      |
| Enclosure                       | resource construction, authority, credentials, lifetime, and effect implementation            |
| Verifier                        | measured constructors and dispatch implementations, authority provenance, and effect evidence |

In the proposed fully mediated model, authority remains explicit as
reachability: a computation can exercise a resource only through a supplied
authorized capability. Ordinary strings, paths, URLs and identifier spellings
do not acquire authority merely by being interpreted as designations.

The concise rule is:

> **Transparent to code; legible to the verifier.**

## Implicit I/O

From the program's perspective, there is no I/O distinction:

```text
left-fold(resource, request)
    → ordinary result Frames       # pure resource
    → deterministic result Frames  # simulated resource
    → ordinary result Frames       # live external resource
```

With compatible resource interfaces, the same byte-identical HC program can
run in all three cases. The enclosure supplies the interpretation; results
and authorization outcomes need not agree.

Resource-specific mechanics may remain hidden. A database Frame may encapsulate
transport, pooling, retry, serialization, and credentials. Its construction and
measured implementation must still bound the security-relevant envelope:
resource identity, permitted operations, direction, reversibility, scope,
authority, lifetime, and budget.

Implicit therefore describes the programming model, not the audit model. The
proposed assurance model requires every in-scope external consequence to be
attributable to a constructed Frame in the measured composition.

## Effective purity

HC is not strictly referentially transparent. A resource Frame may mutate the
world, consume a budget, observe changing state, or return different values when
applied twice.

The intended relationship of code to authority is nevertheless effectively
pure, conditional on complete mediation and non-amplification:

- authority cannot be created by computation;
- effects cannot occur without a reachable authorized Frame;
- raw backing credentials are not provided by the ordinary resource interface
  under the stated enclosure and provider assumptions;
- replacing a live Frame with a compatible pure Frame need not require a code
  change; and
- the only thing returned to the computation is another value.

Useful descriptions are:

- **effect-opaque:** the effect mechanism is hidden from HC code;
- **authority-oblivious:** the code does not know what permission backs a Frame;
- **effect-parametric:** the same code works with pure, simulated, or live
  Frames; and
- **ambientless:** authority exists only through reachable constructed Frames.

## Attenuation is construction

Delegation does not mutate a resource Frame to make it broader or narrower. It
constructs a new Frame whose authority is a subset:

```text
attenuate(ResourceFrame, narrower-authority)
    → NarrowerResourceFrame
```

The construction mechanism enforces:

```text
authority(child) ⊆ authority(parent)
```

A restricted enclosure must supply only the narrower authority and control
which pre-bound Frames, closures and other references cross its boundary.
Ordinary lexical nesting or importing is not by itself attenuation.
REST grant installation supports private ancestors and shared limits; general
restricted sub-evaluations remain proposed in
[03a R4](../a24-transparent-authorization/03a-prioritized-recommendations.md).

Expiry and revocation may be enforced behind the Frame, but they do not become
policy decisions made by HC code. An expired or revoked capability simply no
longer produces the authorized external interpretation.

## The isolation invariant

Assume complete mediation of the declared consequence classes and
non-amplification of supplied authority. Let `reachable(context)` be the Frames
an HC computation can obtain from its initial context and ordinary Frame
results. The proposed conditional bound is:

```text
effects(program, context)
    ⊆ union(authority(frame)
             for frame in reachable(context)
             if frame was constructed as a resource)
```

In plain language:

> An HC computation can affect only the resources represented by authorized
> Frames made reachable by its enclosure.

Under those assumptions, unknown HC code need not be understood to establish
an authorization ceiling. Its actual effects may remain unknown until
execution; the bound is not a predicted trace.

The enclosure must establish that:

1. HC code cannot construct or recover authority beyond what is supplied;
2. every host-backed double-dispatch path belongs to the measured composition;
3. no ambient host operation bypasses those Frames; and
4. constructed Frames cannot exercise authority beyond what construction bound.

## Evidence remains outside program output

Every HC program emits values. Those values are the program's result, not
trusted testimony about how they were obtained.

The assurance model requires a live resource Frame or its enclosure to emit
evidence as an unavoidable consequence of exercising authority. HC code must
not be able to suppress, forge or redirect that record. The REST implementation
records effect intent and completion, but universal coverage is not established.
This keeps two streams conceptually distinct:

```text
program output : values returned by Frame evaluation
effect evidence: records emitted by the authorized enclosure
```

An HCSV program may quine exactly while its enclosure separately records which
resource Frames were exercised to produce or transmit it.

## Consequence for the `03` model

`03` describes a separate effect request Frame and general runtime gateway. That
is one possible implementation, but it is not fundamental to HC and may be
unnecessary.

In the more native model:

- the enclosure supplies and binds available authority;
- the constructed Frame is the capability;
- its bounded dispatch behavior is the effect type;
- its hidden implementation is the effect handler and per-effect gate;
- ordinary application requests behavior subject to current authorization; and
- its enclosure emits the evidence.

A separate gateway remains useful only where multiple resource Frames share a
credential boundary or enforcement mechanism. It is an implementation choice,
not part of HC's programming model.

## Non-negotiable conditions

Transparent authorization provides total isolation only if:

1. Resource Frames with new authority cannot be constructed from HC source or
   serialized data alone; resolution must bind only authority already installed
   by the enclosure.
2. Credentials and raw host handles are absent from HC-visible Frame metadata.
3. All host-backed dispatch implementations are fixed by the measured
   composition.
4. No general host callback, dynamic loader, process primitive, or ambient
   global recreates external authority.
5. Mutable Frames grant only the mutation authority explicitly bound at their
   construction.
6. Attenuated Frames cannot recover or widen their parent authority.
7. Effect evidence is produced below the HC program and cannot be disabled by
   it.
8. The construction mechanism and hidden effect implementation are small enough
   to isolate, measure, and audit.

Under those conditions, an LLM may generate arbitrary HC structures without
participating in authorization and without gaining a path around it.

## Final formulation

> HC is an executable Frame data structure evaluated by uniform left-fold double
> dispatch. Programs emit values and contain no intrinsic I/O. A trusted
> enclosure introduces external authority only by constructing opaque resource
> Frames. Their authorization is transparent during ordinary use and enforced
> at the point of effect; their provenance and evidence must remain explicit to
> the verifier. Under the conditions above, computation cannot exceed its
> supplied authority.

See [a24.03](../a24-transparent-authorization/03-analysis.md) for the integrated
contribution and prior-art lessons, and
[a24.03a](../a24-transparent-authorization/03a-prioritized-recommendations.md)
for the remaining assurance work.
