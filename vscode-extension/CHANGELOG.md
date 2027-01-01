# Change Log

All notable changes to the Homoiconic C VS Code extension will be documented in
this file.

## [0.2.9] - 2026-12-31

### Added

- Highlight `0c`, the quaternary spelling of Bits, as a number (#705).
- Highlight `0v`, the base-32 spelling of Bits, as a number (#715).
- Highlight `0d`, the decimal spelling of Bits, as a number (#727).
- Highlight `??`, which answers exactly what its branch does, as one operator
  (#740).
- Highlight the modulo operator `%%`, which had no color, and could be read as
  the start of a time literal.

### Changed

- Highlight `0s`, the base-64 spelling of Bits, as a number like the others,
  with the URL-safe digits `-` and `_` (#717).
- Highlight every operator of several characters, such as `+^`, `?~`, `>=` and
  `|&|`, as one operator.
- `0X5` is no longer highlighted as a number, since the lexer refuses it (#705).

## [0.2.8] - 2026-11-09

### Changed

- Highlight a dot, a hash and any following run of hashes and operator
  characters as one name, as the lexer reads it: the Count binding `.#%`, the
  geometric observers `.##%` … `.###%%%` and unbound spellings such as `.#####`
  or `.#+` are each one name, never split (007.41b, 007.41d).
- A fifth hash no longer opens a comment; `.#+1` is `.#+` before `1`.

## [0.2.7] - 2026-11-02

### Changed

- Highlight the effect arrow `->` as one operator (#475).

## [0.2.6] - 2026-11-02

### Changed

- Highlight the catch operator `$!`, the observation anchor `$#` and user error
  literals `$!!.reason` (#360).
- Flag the removed `$!word;`, `$>…;` and `$<>…;` note forms as malformed, and
  highlight only the testdoc report notes as notes (#360).

## [0.2.5] - 2026-11-02

### Changed

- Highlight `$!.reason` error literals through their identifier boundary,
  keeping surrounding statements and closure braces separate (#467).
- Recognize `.####` as a native observer name; a fifth hash starts a comment.
  Existing `.###` immediately followed by a hash comment changes tokenization.

## [0.2.4] - 2026-10-30

### Changed

- Highlight the `.###` signed-residual size operator as a name, not a comment
  start (occurrence/figure 010.04).

## [0.2.3] - 2026-10-20

### Changed

- Highlight the `.#` and `.##` size operators as names, not comment starts
  (#411).

## [0.2.2] - 2026-09-07

### Added

- Highlight a typed number as `constant.numeric.quantity`, including a composite
  unit, so `9.8.m`, `0.10.USD`, `9.8.m2`, and `9.8.kg.m.s-2` all paint as one
  literal. An inert numeric sequence such as `1.408.055.1212` highlights as
  `constant.numeric.sequence`. Both match HC v0.13.0.

### Removed

- Drop the scientific (`123.456.E.-10`) and semantic-version (`123.456.p123`)
  patterns. Neither spelling has been a literal since HC v0.12.0, so both were
  painting an error as a number. The letters-only part of the old scientific
  form now highlights as the quantity it is: `123.456.E` is a magnitude with
  unit `E`.

## [0.2.1] - 2026-08-21

### Changed

- Highlight `$` as the current file or module namespace and `$$` as the explicit
  host namespace, matching HC v0.11.2. An anchor is highlighted only where it
  stands at a token boundary, so no part of a malformed run is painted as one.

### Added

- Mark every dollar spelling the HC lexer rejects as an error, rather than
  leaving it unstyled: malformed runs such as `$word`, `$$$`, and `$$HOME`, and
  anchors abutting an identifier such as `name$`, `1$`, `0b101$`, `@ctl$`,
  `.set$`, `_$`, and `-$`. Diagnostic notes (`$!…;`, `$+…;`, `$<>…;`) and
  boundary-legal anchors (`+$`, `<=$`, `@$`, `.$`, `.+$`, `_^$`) are unaffected.

### Fixed

- Ship the `.hc` file icon the manifest has always declared. `images/icon.png`
  was referenced but never added, so the language contributed a path that
  resolved to nothing and files fell back to the generic icon.

## [0.2.0] - 2026-08-21

### Changed

- Highlight a mutating method as `method_`, matching HC v0.11.0, where a
  trailing underscore is the one marker for the whole effect axis. A trailing
  colon is no longer part of a name, so `:` highlights as the if-else operator
  everywhere.
- Scope a trailing-underscore name followed by a block as a mutating method
  declaration, dotted or not, and every other trailing-underscore name as a
  mutable name. A mutating method and a mutable name share a spelling now, so
  the following block is the only distinction available to a grammar.

## [0.1.0] - 2025-01-12

### Added

- Initial release of comprehensive HC syntax highlighting
- Support for all HC syntax elements from grammar specification:
  - Special values: `()`, `<>`, `^`, `_`, `.`
  - Comments: inline `#...#` and end-of-line
  - All numeric formats: decimal, binary, octal, hex, float, rational,
    scientific, semver
  - Time literals: `%date%`, `%time%`, `%datetime%`
  - BLOB literals: raw bytes and base64
  - Identifiers with semantic prefixes: `.name`, `@control`, `$reference`
  - Effect typing: `CONST`, `variable`, `mutable_`, `method:`
  - Access modifiers: public, `_protected`, `__private`
  - All operators: arithmetic, comparison, logical, functional
  - Frame delimiters: `{}`, `[]`, `()`
- Language configuration for bracket matching and auto-closing pairs
- Extension integrated into main hclang repository (replaces standalone
  language-hclang repo)

### Changed

- Migrated from standalone repository to monorepo structure in main hclang
  project
- Complete rewrite of TextMate grammar based on comprehensive grammar
  specification

### Deprecated

- Old standalone repository at TheSwanFactory/language-hclang is now deprecated
  in favor of this integrated extension
