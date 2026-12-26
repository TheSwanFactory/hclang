#!/usr/bin/env bash
# Install the pinned jsr CLI on a Linux x86_64 GitHub runner and point
# `deno publish` at it. Without JSR_BIN_PATH, Deno 2.9.10 and later download
# whichever jsr CLI is newest, and run it where it can request an OIDC token.
# Bump the version and the hash together, deliberately.
# Deno does not check the version of a CLI it is given this way, so when bumping
# Deno, check that this version satisfies JSR_CLI_VERSION_REQ in its
# cli/tools/jsr_cli.rs.
set -euo pipefail

version=0.16.1
sha256=e04a13e271d1aa26f04597433cf60ac2ab868cb1fb79c921d85225643ef63d82

archive=jsr-x86_64-unknown-linux-gnu.zip
dir="$RUNNER_TEMP/jsr-cli-$version"

mkdir -p "$dir"
curl --fail --silent --show-error --location --retry 3 \
  --output "$dir/$archive" \
  "https://github.com/jsr-io/cli/releases/download/v$version/$archive"
echo "$sha256  $dir/$archive" | sha256sum --check
unzip -oq "$dir/$archive" -d "$dir"
chmod +x "$dir/jsr"
"$dir/jsr" --version
echo "JSR_BIN_PATH=$dir/jsr" >> "$GITHUB_ENV"
