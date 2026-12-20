# 20. Closure iteration

- `Closure |` evaluates.
- `Closure &` collects.

Both iterate the same closure. Each Frame supplies its own behavior.

Walking a closure means iterating it without evaluating it. To collect a
footprint, use `&`. The collector has no grammar of its own.

This replaces the proposal in [18 §5](18-GPT-recovering-the-elliptical-evaluator.md#5-can-the-same-fold-walk-a-body)
for a second interpretation of the evaluator.
