#!/usr/bin/env hc
```
Resource references (#348)

These examples are the executable acceptance corpus for the `'…'` resource
primitive. A resource identifier is the resource: when a root binding is
reachable in the invocation context, applying the identifier appends and
enumerating it reads. There is no I/O primitive to name.

The Deno CLI installs a root binding at a fresh temp directory, so these
examples write and read real files without naming a real path anywhere.

Writing is application. It appends, and answers the resource, so the next write
can follow it. A refused write answers the refusal instead, so a failure cannot
hide behind the receiver
```
; './out.txt' “hello”
# './out.txt'
```
Reading is a reduce over characters, so what the read starts from is what shapes
them. Text joins them back into whole content; an aggregate keeps them apart. No
part of the reading is a property of the resource
```
; './out.txt' | “”
# “hello”
; './out.txt' | []
# [“h”, “e”, “l”, “l”, “o”]
; './out.txt' & {_}
# [“h”, “e”, “l”, “l”, “o”]
```
A second write adds to the first, and `.<` replaces the whole content
```
; './out.txt' “, world”
# './out.txt'
; './out.txt' | “”
# “hello, world”
; './out.txt' .< “goodbye”
# './out.txt'
; './out.txt' | “”
# “goodbye”
```
Because the answer is still the resource, a fold into it needs no rule of its
own: each element is appended in turn (#651). An empty source appends nothing,
so it creates no file
```
; “abc” | './fold.txt'
# './fold.txt'
; [“de”, “f”] | './fold.txt'
# './fold.txt'
; './fold.txt' | “”
# “abcdef”
; [] | './none.txt'
# './none.txt'
; './none.txt' | “”
# $!.resource-absent './none.txt'
```
To replace with a whole source, join it first. The source is read before the
file changes, so a source that fails leaves the old content
```
; './fold.txt' .< ([“x”, “y”] | “”)
# './fold.txt'
; './fold.txt' .< ('./none.txt' | “”)
# $!.resource-absent './none.txt'
; './fold.txt' | “”
# “xy”
```
Take care with `.<` between resources: it is the replacing write, not a
comparison, so a sort that orders by `.<` would overwrite files.

Bits are stored as the raw bytes they are, and text as UTF-8, so the two can
share a file. A file does not record which was written: one that holds UTF-8
reads as characters
```
; \2\hi | './bytes.txt'
# './bytes.txt'
; './bytes.txt' 0x21
# './bytes.txt'
; './bytes.txt' | “”
# “hi!”
```
Any other file reads as one value of bytes, so a copy is exact
```
; './raw.bin' 0x00ff
# './raw.bin'
; './raw.bin' | './copy.bin'
# './copy.bin'
; ('./copy.bin' | \0\) = 0x00ff
# <>
```
Bits that end inside a byte are refused rather than padded. A fold hands bits
over in pieces, and a hexadecimal piece is half a byte, so apply the file to
hexadecimal instead of folding into it
```
; './raw.bin' 0xabc
# $!.resource-partial-byte './raw.bin'
; 0x5f | './raw.bin'
# $!.resource-partial-byte './raw.bin'
```
Path extension is attenuation: a longer reference names a location inside the
root by construction, and intermediate directories are created on the way
```
; './notes/day/1.txt' “deep”
# './notes/day/1.txt'
; './notes/day/1.txt' | “”
# “deep”
```
`./`, `/`, and a bare path all name the same location. There is no ambient
working directory to make them differ, because that would be ambient authority
```
; '/out.txt' | “”
# “goodbye”
; 'out.txt' | “”
# “goodbye”
```
Evaluating an identifier still performs no access, so an identifier the root
binding could never reach is still an ordinary printable, decomposable value
```
; 'https://theswanfactory.com/hc?v=1'
# 'https://theswanfactory.com/hc?v=1'
; 'https://theswanfactory.com/hc'.authority
# “theswanfactory.com”
```
Those components describe the reference the value is rather than contents it
holds, so they are readable by name and never part of the stream. A doubled read
is therefore indexed characters, with no identity metadata mixed in
```
; './out.txt' .path
# “./out.txt”
; './out.txt' && {_}
# [[.0, “g”], [.1, “o”], [.2, “o”], [.3, “d”], [.4, “b”], [.5, “y”], [.6, “e”]]
```
Refusal is a value. A parent reference is refused at normalization, before any
host call
```
; '../escape' “no”
# $!.resource-parent-escape '../escape'
; './a/../b' “no”
# $!.resource-parent-escape './a/../b'
```
So is an escape that would reintroduce a separator or a dot segment
```
; './%2e%2e/escape' “no”
# $!.resource-encoded-separator './%2e%2e/escape'
; './a%2fb' “no”
# $!.resource-encoded-separator './a%2fb'
```
A scheme is dispatched through a handler table, and a scheme with no entry is an
empty slot, so it fails closed with a nameable refusal rather than reaching the
network. This harness binds one scheme, so every other one refuses
```
; 'https://example.com/x' “no”
# $!.resource-scheme-unbound 'https://example.com/x'
; 'jsr:@swanfactory/hclang' “no”
# $!.resource-scheme-unbound 'jsr:@swanfactory/hclang'
; 'file:///etc/passwd' | “”
# $!.resource-scheme-unbound 'file:///etc/passwd'
```
The bound one is the clock, which is a grant rather than a literal. Reading it
answers one instant; writing it is refused, because an observation is not a
setting; and no other location under the scheme names anything
```
; ('clock:now' | []) .0 .> %2000-01-01T00:00:00Z%
# <>
; 'clock:now' “2020-01-01”
# $!.clock-read-only 'clock:now'
; 'clock:tomorrow' | []
# [$!.clock-unreadable 'clock:tomorrow']
```
Presence of a scheme is the whole discriminator, and the colon is never
consulted: the same character inside a path is an ordinary path character
```
; 'clock:now' .scheme
# “clock”
; './a:b.txt' “colon”
# './a:b.txt'
; './a:b.txt' | “”
# “colon”
```
A single letter is a legal RFC 3986 scheme, and drive-letter heuristics do not
belong in the trusted base. RFC 3986 §4.2 already supplies the remedy: `./`
```
; 'C:/tmp/x' “no”
# $!.resource-scheme-unbound 'C:/tmp/x'
; './C:/tmp/x' “ok”
# './C:/tmp/x'
```
An absent location is a refusal the iteration collects like any other value, and
it stays distinguishable from an empty one: absent and empty are different facts,
and only one of them is a failure
```
; './missing.txt' | []
# [$!.resource-absent './missing.txt']
; './empty.txt' “”
# './empty.txt'
; './empty.txt' | []
# []
; './empty.txt' | “”
# “”
```
The root binding is reachable by name, which is what makes the perimeter
enumerable rather than ambient. It prints as the reference it denotes and never
as the host location behind it
```
; $$.root
# '.'
