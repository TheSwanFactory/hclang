#!/usr/bin/env bash
# Package the optional Recount curriculum, independently of the HC runtime.
# Linux release tooling: GNU tar, gzip, sha256sum, jq, Node 24 and npm.
# The candidate npm tarball has already passed test:npm.
set -euo pipefail
cd "$(dirname "$0")/.."
version=$(jq -er '.version' deno.json)
[[ "$version" =~ ^[0-9]+\.[0-9]+\.[0-9]+$ ]]
commit=$(git rev-parse HEAD)
dirty=false
if [[ -n "$(git status --porcelain --untracked-files=no)" ]]; then
  dirty=true
fi
name="recount-$version"
mkdir -p dist
out="$(pwd)/dist"
npm_archive="$out/hclang-$version.tgz"
test -f "$npm_archive"

work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
root="$work/$name"
mkdir -p "$root/hc/math"
shopt -s nullglob
files=(hc/math/*.hc)
(( ${#files[@]} > 0 ))
for file in "${files[@]}"; do
  # Keep a flat, canonical list of witness paths; no symlinks or extra assets.
  test -f "$file" && test ! -L "$file"
  [[ "${file##*/}" =~ ^[A-Za-z0-9][A-Za-z0-9_-]*\.hc$ ]]
  cp "$file" "$root/$file"
done
cp hc/math/README.md "$root/README.md"
cp LICENSE "$root/LICENSE"
printf '%s\n' "${files[@]}" | LC_ALL=C sort > "$root/witnesses.txt"
jq -n --arg version "$version" --arg commit "$commit" --argjson dirty "$dirty" \
  --rawfile witnesses "$root/witnesses.txt" \
  '{name:"recount",version:$version,requires:{hclang:$version},sourceCommit:$commit,dirty:$dirty,witnesses:($witnesses|split("\n")|map(select(length>0)))}' \
  > "$root/manifest.json"

# Publish the exact archive inspected and tested below, not a release-time
# reconstruction. Normalize tar metadata and omit the gzip timestamp.
archive="$out/$name.tar.gz"
tar --sort=name --mtime=@0 --owner=0 --group=0 --numeric-owner \
  -C "$work" -cf - "$name" | gzip -n > "$archive"
(cd "$out" && sha256sum "$name.tar.gz" > "$name.tar.gz.sha256")

# Exercise the extracted artifact using only the candidate npm package.
# In particular, the current directory has no repo, bundled library sources,
# or Deno task runner. The CLI must resolve imports from its own HC bundle.
mkdir "$work/consumer"
tar -xzf "$archive" -C "$work/consumer"
cd "$work/consumer/$name"
jq -e --arg version "$version" '.requires.hclang == $version' manifest.json >/dev/null
jq -r '.witnesses[]' manifest.json | cmp - witnesses.txt
while IFS= read -r file; do
  test -f "$file"
done < witnesses.txt
test "$(find hc/math -type f -name '*.hc' | wc -l)" -eq "$(wc -l < witnesses.txt)"
npx --yes "file:$npm_archive" --testdoc hc/math/dimensional-quantities.hc > "$work/smoke.log"
cat "$work/smoke.log"
grep -F '$=.test-summary' "$work/smoke.log"
echo "Verified extracted $name against hclang@$version"
