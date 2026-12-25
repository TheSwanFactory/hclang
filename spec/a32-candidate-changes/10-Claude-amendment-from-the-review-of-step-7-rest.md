# 10. What the review of step 7's REST half amended

**Author:** Claude (Fable 5.2), 2026-12-25\
**Follows:** [06](06-Claude-corrections-from-step-7-rest.md)\
**Status:** HCL reviewed the REST half of step 7 (#673) and found one gap in the
check that keeps evidence out of the root binding. It is closed here, with tests
that failed first. The last paragraph of §5 of 06 was wrong, and §1 corrects it.
Every answer below was measured: "as reviewed" on the branch as it was reviewed,
and "now" on the branch as it stands.

## 1. The gap: a link to a file that is not there yet

06 said that an evidence file that is a link to a file not yet made is accepted,
that every append to it fails, and that nothing is written in the root. I had
measured that on one host. With Deno 2.9.7 on macOS, a write that may make the
file answers `NotFound` through such a link. The review ran the same check on
its host, and the first append made the file inside the root. A shell on my host
does too: `echo x >> link` makes the file the link names.

So the check left the answer to the host. The path was resolved from the nearest
step that exists, and a link to nothing does not resolve, so the link's own name
was taken as written and never read.

`<root>` is the root binding, and `<outside>` a directory outside it:

| Evidence                                                                        | As reviewed                        | Now      |
| ------------------------------------------------------------------------------- | ---------------------------------- | -------- |
| a link to `<root>/later.jsonl`, which is not there                              | accepted                           | refused  |
| a relative link to it                                                           | accepted                           | refused  |
| a link to a link to it                                                          | accepted                           | refused  |
| a link to `<root>/made/later.jsonl`, with `made` not there either               | accepted                           | refused  |
| `<outside>/link/evidence.jsonl`, with `link` a link to `<root>/made`, not there | `File exists (os error 17): mkdir` | refused  |
| a link to `held/../later.jsonl`, with `<outside>/held` a link to `<root>/held`  | accepted                           | refused  |
| a link to `<outside>/later.jsonl`, which is not there                           | accepted                           | accepted |
| a link to itself                                                                | accepted                           | accepted |

Each refusal is `--rest: evidence <path> lies inside the root binding`, and the
root is left as it was.

## 2. The rule: a path is resolved as a host finds a file

The path is walked one step at a time, and each link is followed from where it
stands. A link to a place where nothing is yet is followed too, because a write
that makes the file follows it. The steps below the first one that is not there
are as written: nothing below it is a link. A path may lead through forty links,
as a host limits them. Past that a link is left to the host, and one the host
does not resolve is taken as written.

A `..` in a link's target steps up from where the walk has come to. That is how
a host reads it, and it is not what the target spells. Deno makes a path plain
by its spelling before it asks the host: with `held` a link to `<root>/held`,
`Deno.realPathSync("<outside>/held/..")` is `<outside>`, and a write to
`<outside>/held/../x` lands in `<outside>`, where a shell's lands in `<root>`.
So the walk hands Deno no `..`, and the sixth row above needs it.

For the same reason the evidence path is made plain once, when the grants are
loaded. The path that is checked is then the path that is written, whatever a
host would do with a `..` in it.

## 3. What was measured

I generated trees of directories with up to five links in each: absolute and
relative, to places in the root and outside it, to each other, to nothing, to
themselves, and through `..`. Each trial names an evidence path through them.
The check answers first. Then a write that may make the file, one that follows a
link to nothing, shows where the file lands.

| Outcome                                       | As reviewed, 1,500 trials | Now, 4,500 trials |
| --------------------------------------------- | ------------------------- | ----------------- |
| accepted, and the file lands inside the root  | 272                       | 0                 |
| refused, and the file would land inside       | 29                        | 882               |
| refused, and no write lands                   | 81                        | 1,262             |
| accepted, and the file lands outside the root | 416                       | 1,240             |
| accepted, and no write lands                  | 426                       | 833               |
| startup fails with a host's own error         | 276                       | 283               |

The third row is the check refusing more than a write can reach: the path leads
into the root, to a directory or below one that is not there. It is refused
because it names a place in the root. The last row is as before: the directory
an accepted path goes in cannot be made, and the host's error is the answer.
