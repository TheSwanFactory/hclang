# 31a. A key found at run time

**Author:** Claude, 2026-12-21\
**Status:** Built on #641. Ernie pointed to HCL's
[comment on #641](https://github.com/TheSwanFactory/hclang/pull/641#issuecomment-7905082708)
in place of #642, and the comment's two leans are taken.

## 1. The finding

[31](31-Claude-reading-a-signature-from-outside.md) let `.<^>` read through a
path, `f.^.a.<^>`, but only for a key the source spells. #642 asked for a key
found at run time: a rule that walks `{x - x}` holds the word `x`, and nothing
turned that word into the key of a schema read.

HCL's comment found two small causes in `FrameExpr`, and neither needs the place
of a25/29 or a way to make a name from a word:

1. **The same terms answered differently written and folded.**
   `FrameExpr.evaluate` skipped `schemaRetrieval` whenever a fold supplied the
   first answer. So `(f.^) .a .<^>` read the schema and `{.a .<^>} | (f.^)` did
   not, although 27a §2.7 rules one evaluator: the fold accepts its first
   answer, as `{+ 1} | 5` is `5 + 1`.
2. **The key had to be written as a name after a holder.** `x.<^>` took the
   symbol `x` as its key, but `h.x.<^>` required the name `.x`. `.<^>` never
   evaluates that term in either position, since it asks about a name, not a
   value, so the `isName()` test was the only obstacle.

## 2. What was built

- **A.** `schemaRetrieval` is consulted for a fold too, before the fold's
  reduction. When no term precedes the key, the fold's running answer is the
  holder.
- **B.** The term before `.<^>` is the key, whether written `.x` or `x`. It is
  never evaluated.

So a rule asks a closure about its own walked words:

```hc
.g (.x <0.<>>, .s <(“”).<>>)^{x - s};
.mark (({a .<^>} & {_}) .1);
; (g & {_}) & {[_, mark] | g}
# [<(0).<>>, $!.name-missing .-, <(“”).<>>]
```

No `.^` is needed in the rule: `declaredSchema` reads declared parents, and a
closure's signature is its parent, so `g.x.<^>` is `<(0).<>>`.

## 3. The two choices

1. **`h x .<^>` written by hand reads `h`'s schema for `x`.** Before, with
   `.a 3` in scope, `h a .<^>` answered a missing `.<^>`, so no working program
   changes.
2. **Nil is no holder.** A fold from `()` reads the scope's schema for its key,
   since an unseeded reduction also starts from nil. HCL's lean covered the
   fold. The suite showed the written form must agree: a test claims that
   `(f & {_}) | ()` for `{x .<^>}` reads as `() x .<^>` written where the
   closure was. So a holder that evaluates to nil is no holder either, written
   or folded, as an operator decides what nil means as its left operand (25 §2).
   `() x .<^>`, `{x .<^>} | ()` and `x.<^>` all read the scope's schema for `x`.

## 4. What this leaves

- **`.<^>` is still read from how the statement is written,** as 31 §4 says.
  This case argues for that later design: a signature's `a` has a schema and no
  value, so only an expression can denote it. A wrapped value could not.
- **A declared schema prints as `.a.<> <s>;`, which does not read back:**
  `.h [.a.<> <0.<>>; .a 1;]; [h.a.<^>, h]` is `[$!.schema-missing .a, [.a 1;]]`.
  a25/28 §5 noted it for signatures, and it holds for any aggregate. It is not
  changed here.

#642 is closed by this record's build.
