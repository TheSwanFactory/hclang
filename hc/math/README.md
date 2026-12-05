# Recount — executable curriculum witnesses

This optional archive is a consumer of HC, not a runtime component. It contains
the exact curriculum testdocs from the release source, without the HC interpreter,
standard library, repository history, or build tools.

## Inspect and run

Use Node.js 24 or later and npm. The archive's `manifest.json` pins the required
`hclang` version and records the source commit. `witnesses.txt` lists every
included testdoc. The archive is separately downloadable from the corresponding
[HC release](https://github.com/TheSwanFactory/hclang/releases).

After extracting the archive, change into its top-level `recount-<version>`
directory and run:

```bash
version=$(node -p "require('./manifest.json').requires.hclang")
npx --yes "hclang@$version" --testdoc hc/math/algebra.hc
```

To execute the entire collection, each document in a fresh CLI process:

```bash
version=$(node -p "require('./manifest.json').requires.hclang")
while IFS= read -r witness; do
  npx --yes "hclang@$version" --testdoc "$witness" || exit 1
done < witnesses.txt
```

The full suite can take several minutes and some constructive observations are
resource-intensive. It is deliberately opt-in. No repository checkout, GitHub
credentials or Deno installation is required. The npm package is fetched on
first use; its version must match the manifest, not an unpinned latest release.

## Independent grading

Read the HC source and its prose, which identify the constructions and admitted
premises. Make a copy of any testdoc and add adversarial source/expectation
claims, then run that copy using the same pinned CLI. The bundled libraries
resolve from the CLI's read-only HC root, not the archive. The author assertions
are executable evidence, not an independent curriculum grade. The rubric and
historical assessment are in
[Figure 017.17a](https://nightly.quilttest.com/b/protology/packages/occurrence/figure/tree/f68051d3fd5c7956f191eb7b8731acd91d18fa187931185d8fa7295717a59565/issues/017-stepsponential-conjecture/017.17a-Claude-What-Counting-Reaches-in-hc-math.md).
