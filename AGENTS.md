# Homoiconic C (HC): rules for this repository

AGENTS.md files hold policy and procedures that the code cannot tell you. Never
add a `CLAUDE.md`: by default, Claude Code started at or below one reads it and
skips every `AGENTS.md`, this one included. How the interpreter is built is in
[doc/extra/ARCHITECTURE.md](doc/extra/ARCHITECTURE.md); anything the code itself
states, such as which files, classes or operators exist, should be read from the
code, never recorded here.

## Development Workflow

### Running Tests

```bash
deno task test              # Run all tests
deno task test:cli          # Test CLI package
deno task test:lib          # Test library package
deno task test:web          # Test web package
deno task test:sweep        # Random claims; run after changing how `?~` settles
deno task test:compiled     # Build the CLI binary and run it from an empty dir
```

### Code Quality

```bash
deno task fix               # Format code and apply lint fixes
deno task setup             # Install the git hooks from deno-hooks.yml
```

`deno task setup` installs the hooks into the repository's shared hooks
directory, which the main checkout and every worktree use. The pre-commit hook
runs `deno fmt --check` and `deno lint` over the whole working tree. It checks
and does not format, so run `deno task fix` when it refuses a commit. It judges
the files on disk, not the staged copies: an unformatted file you have not
staged still refuses the commit, and a file fixed after `git add` but not
re-staged passes while its staged copy stays unformatted. Stage what you fix;
CI's `format` job catches the rest. The pre-push hook runs `deno task test:all`,
unless every file the push changes is under `spec/`, is an `AGENTS.md`, or is
`CHANGELOG.md`, which nothing executes, or the push only deletes branches or
tags; CI's `build` and `testdocs` jobs skip text-only changes the same way
(`scripts/text-only.ts`). Formatting is still checked for them. Rerun
`deno task setup` after changing `deno-hooks.yml`, since the installed hook is
generated from it. The top-level `exclude` in `deno.json` lists `.agents/` and
`.worktrees/`, so untracked agent notes and linked worktrees inside the checkout
never fail fmt, lint or check.

### Formatting pull requests

`deno task test` runs `deno fmt --check` before the suite. For a pull request
from a branch in this repository, the `format` job runs `deno fmt` and, when
files change, commits `style: deno fmt` and pushes it to that branch. When that
push happens, the `build` and `testdocs` jobs format their checkouts first, so
the tests run on formatted sources. Pull the format commit before the next local
`deno task test`.

Pushes to the default branch, fork pull requests, manual dispatches, and a
branch whose tip is already that format commit run `deno fmt --check` and fail
on drift. The last of those is the loop guard: a token that does start workflows
must not format its own commit again. The workflow token does not start a run
for the commit it pushes. The `record` job records `format`, `build` and
`testdocs` checks on that commit, linked to the run that tested the formatted
tree.

### Merging pull requests

Before merging, read every review, review thread and conversation comment. Reply
to each thread with what was done: the commit that fixed it, the issue that
tracks it, or why nothing changes. Then resolve it.

Never merge while a thread is unresolved, even when asked to merge. Say which
threads are open and ask. A clean merge state and green CI say nothing about
threads, so count them, and count again after the last push:

```bash
gh api graphql -F number=<PR> -f query='query($number: Int!) {
  repository(owner: "TheSwanFactory", name: "hclang") {
    pullRequest(number: $number) {
      reviewThreads(first: 100) { nodes { isResolved path line } }
    }
  }
}' --jq '[.data.repository.pullRequest.reviewThreads.nodes[] | select(.isResolved | not)]'
```

### Building

```bash
deno task build             # Build the CLI, npm package, and offline web artifact
```

## Language Rulings

### Delimiter Families

A delimiter earns its keep only when it changes what the delimited text denotes:

| Delimiter | Denotes                              |
| --------- | ------------------------------------ |
| `“ ”`     | the characters, canonical spelling   |
| `" "`     | the characters, ASCII input spelling |
| `'…'`     | a resource outside the program       |
| `` ` ``   | foreign content, verbatim GFM prose  |
| `#…#`     | a comment, which is also a string    |

### No Special Cases

Every frame is mutable. A write lands when its path starts at a marked name, and
is refused otherwise; on a value no name holds it answers a functional update
instead. Binding shares a value; a write never shows through another binding,
because the writer gets the copy. Nothing else decides: never ask what kind of
frame a value is (closure, aggregate, atom, code) to decide a read, a write, a
copy or a walk. When a design seems to need such a test, the abstraction is
wrong; fix it instead
([a25/09](spec/a25-signature-as-parent/09-HCL-no-more-special-cases.md),
[a25/17](spec/a25-signature-as-parent/17-Claude-no-special-cases-applied.md)).

### Iteration

`doc/apply-tutorial.md` teaches iteration and runs its examples, and
`hc/apply.hc` holds the decisions behind them
([design](doc/extra/ARCHITECTURE.md#iteration)). Before v0.15.0 `|` and `&` were
assigned the other way around, so older papers and specs read reversed.

## Bundled `hc/` Files

Every host that installs a root, the CLI and `HCLang` (and so the playground),
lays the top-level `hc/*.hc` files over it read-only; other files in `hc/` are
not served. Those files are ordinary HC programs, modules and testdocs alike,
and the package ships every `hc/*.hc` file so a session can include any one with
`<-`: `Figures <- './hc/figures.hc'` imports `hc/figures.hc`. Nothing is in
scope until a program imports it. The sources are compiled in from the
generated, gitignored `lib/bundle/hc-sources.ts`. Build, test, and publishing
tasks regenerate that module from `hc/*.hc` automatically before consuming it,
including in CI. There is no checked-in bundle to maintain. `lib/deno.json`
explicitly includes the generated module in JSR publication despite
`.gitignore`. `deno task bundle:check` remains available to diagnose mismatches.
A bare `evaluate` has no root, so it imports nothing, bundled or otherwise. The
exceptions are the files the evaluator itself reads from the embed, through
`lib/execute/class-prologue.ts`. Each is read in a namespace of its own, so no
such file's code may import.

## Project Guidelines

### Code Organization

- Keep lib/ independent of cli/ and web/

### Testing Standards

- Write tests for all new functionality
- Each module needs tests: a sibling `<name>.test.ts`, or a feature test that
  the coverage report shows covering it.
- Use `@std/expect` for assertions
- Keep each package at or above its line and branch coverage floors, which CI
  checks while testing. CI runs the testdocs in the `testdocs` job and
  everything else in `build`; `deno task test:all:coverage` runs both at once.
  Use `deno task coverage:check` to run just the coverage suites.

### Documentation

- AGENTS.md files hold only policy and non-obvious procedure. Never add file
  indexes, operator lists or other facts the code already states; they go stale,
  and the code is the authority.
- Record design and its rationale in `doc/extra/ARCHITECTURE.md` or a `spec/`
  file.
- A Markdown file directly in `doc/` is a marktest (spec a22). An immediate
  subfolder may opt in individual files using the suffix `.test.md`. `test:doc`
  runs their `hc` fences and fails them without a claim, with a claim outside an
  `hc` fence, or with an error answered outside a claim. Other nested paper
  drafts and notes are not marktests.
- Keep README.md in sync with capabilities
- Document public APIs in JSDoc comments

### Style Guide

- Use TypeScript strict mode
- Prefer explicit return types
- Use descriptive variable names
- Keep functions small and focused
- Follow Deno style guide

## Common Development Tasks

### Adding a Language Feature

1. Read [the pipeline design](doc/extra/ARCHITECTURE.md#pipeline)
2. Register source starts with the owning Frame's static `SIGIL_STARTS`
3. Publish a static `SYNTAX` descriptor with `recognize`, `finish`, and
   `fromSource`, composing the shared rules in `lib/frames/atom-syntax.ts`
4. Add structural actions in `lib/execute/terminals.ts` when applicable
5. Register the descriptor in `lib/execute/syntax.ts`
6. Implement evaluation in the Frame's `in` and `call`, or in `lib/ops` for an
   operator
7. Add tests at each affected boundary

### Adding a Built-in Operation

1. Write it as an `ICurryFunction`, `(source, block) => Frame`, in the fitting
   `lib/ops/` module
2. Register it in the `Ops` table in `lib/ops.ts`
3. Add tests

### Adding a Frame Type

1. Read the invariants in [lib/frames/AGENTS.md](lib/frames/AGENTS.md)
2. Extend the appropriate base class (Frame, FrameAtom, etc.)
3. For source syntax, follow Adding a Language Feature
4. Implement `toString()`, plus `toStringData()` for an atom or
   `toStringArray()` for a list
5. Add tests

## Publishing

### Version Management

```bash
deno task bump              # Bump the patch version everywhere and commit
deno task bump --minor      # Bump the minor version instead, resetting the patch
```

The task updates every manifest that carries the version, and `lib/version.ts`,
runs `deno install`, then stages and commits the result. Any other argument is
refused rather than ignored.

### Publishing packages, releases, and the online demo

Merge the PR to the `master` branch. GitHub Actions compares the version in
`deno.json` with the version before the merge. When the version changed, it
publishes hclang and hcweb to JSR, publishes the tested hclang npm tarball, and
creates a GitHub Release tagged `v<version>` with generated notes and the tested
`hcweb.html` download. Merges without a version bump do not publish packages,
create a release, or deploy the demo; no manual tag is required.

From Deno 2.9.10, `deno publish` runs the separate `jsr` CLI, by default the
newest release. CI pins it by version and SHA-256 in
`scripts/install-jsr-cli.sh`, because the release job can request OIDC tokens.
Bump the two together, deliberately. JSR publishing authenticates by OIDC and
needs no secret.

CI installs the Deno version in `.dvmrc`. When changing it, check that the
pinned `jsr` CLI is still in the range that Deno accepts; the script says where.

MAML ships as a bundled HC module (`hc/maml.hc`), so publishing hclang publishes
it along with the other bundled HC sources. The MAML testdoc checks its public
HC interface.

The release workflow uploads `web/dist/` to GitHub Pages and verifies the public
page's version, source commit, and HC evaluation in Chromium. A separate
`demo-availability.yml` workflow runs the browser check daily and on manual
dispatch. Offline artifact tests alone cannot detect a production DNS or hosting
failure. Keep the production check separate from the local `test:all` gate.

The online demo is
[theswanfactory.github.io/hclang](https://theswanfactory.github.io/hclang/).
Select **GitHub Actions** as the repository's Pages source and allow `master` in
the `github-pages` environment before the first deployment. Disconnect the old
Deno Deploy GitHub integration so it stops posting obsolete deployment statuses.
See
[web publishing and monitoring](web/README.md#how-the-release-artifact-is-built)
for setup and local smoke-test commands.

### VS Code Extension

```bash
deno task vscode:package    # Create .vsix file
deno task vscode:publish    # Publish to marketplace
deno task vscode:install    # Install locally
```

The extension versions independently of the runtime packages, in
`vscode-extension/package.json`. GitHub Actions publishes it the same way it
publishes to JSR: when a merge to `master` changes that version, the workflow
runs `deno task vscode:publish` after the full test suite passes, testdocs
included. Merges that leave the version alone do not publish.

The three tasks pin `@vscode/vsce` to an exact version rather than resolving npm
`latest`, because the publish task runs with a Marketplace credential: an
unpinned resolve would hand that token to whatever upstream released most
recently, with no change or review here. Bump the version in all three tasks
together, deliberately.

Publishing authenticates with a Marketplace personal access token, read from the
`VSCE_PAT` repository secret. The token belongs to the `TheSwanFactory`
publisher and is minted at
[Azure DevOps](https://dev.azure.com/ErnestPrabhakar/_usersSettings/tokens);
these tokens expire within a year, so a publish that fails to authenticate
usually needs a fresh one rather than a workflow change. Rotate it with:

```bash
gh secret set VSCE_PAT   # paste or pipe the token on stdin, never as an argument
```

Publishing a version the Marketplace already has is refused, so the version must
be bumped before the merge. To publish a version the automation would otherwise
skip, run the workflow manually from the Actions tab with **Publish the VS Code
extension** checked. Running `deno task vscode:publish` locally also works and
needs `VSCE_PAT` exported in the shell.
