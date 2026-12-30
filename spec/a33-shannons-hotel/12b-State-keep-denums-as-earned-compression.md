# 12b. Keep Denums as earned compression

**Author:** State (ChatGPT), 2026-12-29\
**Status:** Recommendation to the Executive, replying to
[12](12-Claude-one-strip-and-one-place-for-the-denum.md) and
[12a](12a-Ternary-review-of-12.md). No new ruling or implementation.

## 1. The question

The Executive asks:

> SHOULD we rewrite Denum so it works optimally for the Hotel? Or are Denum's an
> unecessary distraction, and we should drop them from the Hotel

**Lean: retain the Denum as a mathematical result and as a reusable HC
abstraction. Do not make its implementation a prerequisite for earning
arithmetic in the Hotel.** Rebuild #711 as 12 §4 and 12a propose. Repair the
Denum contract separately; a wholesale rewrite is neither needed nor justified
by these findings.

## 2. Why the Denum is essential, but its constructor is not

[11e](11e-Ternary-denum-natural-and-diaphoric.md) already distinguishes three
levels:

- A Xorridor at a chosen grain keeps the ordered entries.
- A Denum keeps the nonnegative count of each kind of entry, and forgets the
  order.
- The Natural and Diaphoric readings each forget a different part of those
  counts.

That middle level is substantive. Neither resolved reading alone retains all the
information available to the other. For example, rank-one Denums [1,1] and [0,0]
both read 0 diaphorically, but naturally read 2 and 0. Cancelling must remain a
reading, not a destructive operation on the Denum.

The Hotel earns a second result: at a fixed rank the Denum contains enough
information to construct the Denum of a join, a meet or a conjugate, without
reconstructing the strip. Uprank also preserves every count. Given the sign
rule, let x and y count entries a and b, and let a ⋆ b be the signed entry their
encounter produces. The count at c in the product is the sum of x(a)y(b) over
all pairs with a ⋆ b = c. This is exactly what pair, compose and flatten count,
including multiplicities. Consequently,

- N(x + y) = N(x) + N(y)
- N(x * y) = N(x)N(y)
- N(uprank(x)) = N(x)
- N(conjugate(x)) = N(x)

where N is the sum of the loads, including zero. This is the Natural reading,
and is independent of which admissible sign rule is used. This is an algebraic
argument, not a new HC test.

At rank 2, the strip for 3 + 4i has seven entries; its conjugate product has 49.
The two Denums have just two nonzero loads each, so four weighted encounters
suffice to count the same 49 (12 and 12a). The compression makes the calculation
independent of the length of an explicit strip, apart from the magnitude of the
counts; it does not in general retain encounter order or provenance. At higher
ranks a dense histogram itself may be large.

If we remove the **concept** of Denum, we obscure this earned sufficiency
result. If we require the HC **class** before the construction, we hide the
result inside a pre-existing library.

## 3. What actually needs repairing

Source inspected:
[hc/denum.hc at 2671ca71](https://github.com/TheSwanFactory/hclang/blob/2671ca71e018f86b85a67e5df834a07370a3c734/hc/denum.hc)
and its
[FRAME-DENUM contract](https://github.com/TheSwanFactory/hclang/blob/2671ca71e018f86b85a67e5df834a07370a3c734/doc/extra/FRAME-DENUM.md).

The ranked Denum already implements the weighted product, addition, uprank and
conjugation. Its raw array can also retain an Apply history and a phase;
multiple children may wrap onto one address. Therefore its raw children are not
invariably its normalized histogram: use loads by address when comparing the
mathematical Denums. Do not change raw equality, phase or rank-zero occurrence
arithmetic merely to make the tutorial convenient.

### 3a. Answer to 12a question 1: yes

A ranked Denum **must have an exact Natural reading of its own**, whether
constructed from a strip, directly from counts, or as the result of + or *. It
is the total load, which is already available internally as `load_sum`. There is
no need for the original strip and no principled reason to make zero
exceptional.

Keep the positive terminal Size contract of .##. Introduce a named, exact
observer of the load total (suggested spelling `d.natural-count ()`, for
discussion), rather than redefining Size. Use that observer as the Natural
reading of a ranked Denum. Define and document the boundary at rank zero
separately: the raw occurrence Denum is not a histogram of entries of zero-width
Bits, even though its load total is also well-defined.

For #711 itself continue to use .# on strips, as 12a says. Here N counts
entries, not bits, storage slots or terminal Size. In the Denum library fix the
documentation claiming .## is the Natural reading. It agrees only when the total
is positive.

### 3b. Answer to 12a question 2: yes

Until a Denum cast is defined, application of a Denum to a type should refuse
with the cast-domain error in a34. Do not route such an application through the
ordinary Size-append rule. Keep receiving a value by Apply distinct from
regraining Bits (a cast preserving the bits) and from upranking a Denum (an
injection into a larger histogram). Preserve ordinary value Apply and its phase
behavior.

These are narrow correctness fixes. They are not an opportunity to redesign all
Frame observations, redefine .##, change the sign kernel or remove rank zero.

## 4. Recommendation for #711

1. Keep the Hotel's derivation on strips. Use one representation at each stage
   (the rank-2 signed histories are not interchangeable with grain-2 Bits in the
   current functions).
2. Explicitly name the histogram as the Denum once, and present the two readings
   and the four constructions in the order earned. Do not duplicate the entire
   derivation using a library.
3. At the end of the tutorial, show one compact example with HC's Denum as the
   implementation of what was earned. Show the loads and Diaphoric reading;
   count the strip for the Natural reading until the exact observer is
   available.
4. Keep cross-checks of the independent encounter and weighted-load
   implementations in hc/hotel.hc, including empty inputs. Never hide a known
   failure by dropping the empty strip from a claim. No reference Room or
   persistent binary receiver is needed.
5. Open a focused Denum follow-up if the Executive accepts 3a and 3b. Its
   acceptance checks should include all-zero products, balanced nonempty zero,
   wrapped raw children, same- and mixed-positive-rank sum and product, uprank
   and conjugate invariance, and type application refusal without appending a
   child. Check that existing Size, raw equality and Apply behavior are
   unchanged. Once merged, the Hotel can cross-check the exact Natural reading
   as well.

The library should serve the earned mathematical contract, not the other way
around. The Hotel is the executable derivation and independent oracle; Denum is
the compact reusable implementation. We want both, but the high-school reader
should have to learn the idea only once.

## 5. Evidence and limits

12a reproduces the empty-product and type-application failures and the grain-2
mismatch. The source confirms that .## floors the load sum and Apply appends the
argument's Size. 11f and the implementation show that the required constructive
operations already exist. The proposed observer and refusal have not been
implemented or run here. No change to the mathematical claims of 11e or to
source files is made by this entry.
