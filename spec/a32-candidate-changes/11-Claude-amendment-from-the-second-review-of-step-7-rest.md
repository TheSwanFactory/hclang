# 11. What the second review of step 7's REST half amended

**Author:** Claude (Fable 5.2), 2026-12-25\
**Follows:** [10](10-Claude-amendment-from-the-review-of-step-7-rest.md)\
**Status:** HCL reviewed #673 again after 10 and found three things. One was new
in this change, and the other two were gaps in rows it set out to close. All
three are closed here, with tests that failed first. §2 of 10 said that nothing
below a missing step is a link, which was wrong, and §3 corrects it. Every
answer below was measured: "as reviewed" on the branch as it was reviewed, and
"now" on the branch as it stands.

## 1. A cookie's pair is not redacted in an address

[06](06-Claude-corrections-from-step-7-rest.md) redacted each cookie the jar
holds as its `name=value` pair, in every released header. In an address a pair
often reads as a query's pair does, so a server that sets an ordinary cookie had
its paging links rewritten. That was new in this change.

A server set `lang=en`, a `page` cookie with no value, and `sid=…`. The root's
configured cookie is `session=…`:

| Header                                               | As reviewed                     | Now                            |
| ---------------------------------------------------- | ------------------------------- | ------------------------------ |
| `link`, with target `…/list?lang=en&page=2`          | `…/list?[redacted]&[redacted]2` | `…/list?lang=en&page=2`        |
| `content-location`, `/cookie/list?lang=en&session=…` | `…?[redacted]&[redacted]`       | `…?lang=en&[redacted]`         |
| `etag`, echoing the `cookie` header sent             | four `[redacted]`               | `page=` and three `[redacted]` |

The rule, in two parts:

- In `location`, `content-location` and `link`, the configured credential and
  the other secrets the worker holds are redacted, and a cookie's pair is not. A
  cookie is sent as a pair in a `cookie` header and never in an address, so an
  address is not a place its sent form is echoed. The second row shows what
  stays: the configured cookie is redacted there as it is written, which is how
  it was before this change.
- A cookie with no value is no pair to redact. It keeps nothing secret, and its
  pair, `page=`, would match wherever that name is given any value.

What this leaves: a server that puts a cookie it set into an address has that
pair released, as before this change.

## 2. A cookie the response replaces, and a secret that starts with another

Both are older than this change, and 10.1 is the row that set out to close them.

The headers were redacted against the jar as it stood after the response's
cookies were kept. So a cookie that was sent with the request, and replaced or
cleared by its response, was no longer held, and an echo of it was released. A
server that renews its session on each response does that every time. The jar is
now read when the request leaves as well, and both sets are redacted.

The secrets were also redacted in the order they were held, so a short one could
be redacted out of a longer one that starts with it, leaving the rest. They are
now redacted longest first.

The server echoes the `cookie` header it was sent into `etag`:

| Case                                                                     | As reviewed, that cookie's echo | Now          |
| ------------------------------------------------------------------------ | ------------------------------- | ------------ |
| `sid=fake-learned` sent, and `sid=fake-next` set by the same response    | `sid=fake-learned`              | `[redacted]` |
| `sid=fake-next` sent, and cleared with `Max-Age=0` by the same response  | `sid=fake-next`                 | `[redacted]` |
| `session=fake-seeded` configured, `session=fake-seeded-and-more` learned | `[redacted]-and-more`           | `[redacted]` |

## 3. An evidence link that steps back out of a missing directory

10 walked an evidence path one step at a time and stopped at the first step that
is not there, taking the rest as written. It said nothing below a missing step
is a link. That holds only until a `..`: after one the walk is no longer below
the missing step, and a link may stand there.

`<outside>/held` is a link to the root, and the evidence file is a link to
`later/../held/later.jsonl`, with `later` not there. As the tree stands, a write
through it fails, since `later` is missing. Once `later` is made, the host
follows `held` into the root. Another grant whose evidence is
`<outside>/later/b.jsonl` makes it: its directory is prepared at startup.

| Evidence                                                    | As reviewed | Now     |
| ----------------------------------------------------------- | ----------- | ------- |
| a link to `later/../held/later.jsonl`, with `later` missing | accepted    | refused |

The walk now goes on past a step that is not there, taking it as written. A `..`
after it comes back to where the walk was, and the next step is read as a host
would read it.

The trees of 10 could not find this, because each names one evidence path and
nothing makes a directory afterwards. I generated 1,500 trees of a second kind:
up to three links to directories, in the root and outside it, and an evidence
link whose target steps into missing directories and back out. The check answers
first. Then a write is tried, the missing directories are made outside the root,
and a write is tried again.

| Outcome                                                  | As reviewed, 1,500 trees | Now, 4,500 trees |
| -------------------------------------------------------- | ------------------------ | ---------------- |
| accepted, and written inside the root once they are made | 55                       | 0                |
| refused, and it would be written inside the root         | 5                        | 167              |
| refused, and never written inside the root               | 83                       | 458              |
| accepted, and never written inside the root              | 1,086                    | 3,143            |
| startup fails with a host's own error                    | 271                      | 732              |

The third row is the check refusing more than these writes reach, as in 10: the
path leads into the root, to a place no write here lands. The trees of 10, run
again on this walk, still have no evidence accepted that lands inside the root:
882 of 4,500 land inside and each is refused.
