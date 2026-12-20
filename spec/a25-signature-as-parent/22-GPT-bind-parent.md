# 22. `^` binds a parent

**`p ^ x` binds `p` as the declared parent of `x` and answers `x`.**

The same rule applies to every Frame. Ordinary lookup asks the child first,
then its parent. The child keeps its own behavior.

## 1. An ordinary Frame

```hc
.base [.a 1, .b 2];
.child base^[.b 3];
[child.a, child.b]
```

The answer is `[1, 3]`. The parent supplies `a`. The child supplies `b`.

## 2. A closure

```hc
.f (.a 1)^{a};
[f (), f (.a 7)]
```

The answer is `[1, 7]`. Binding the parent leaves the body unevaluated.
The tight spelling groups the parent and closure before `.f` receives them.

In `.add (.a, .b)^{a + b}`, the work of `^` ends when the closure has its
parent. How `add [1, 2]` binds positions to names is a question for application.

See [09, R4](09-HCL-no-more-special-cases.md#r4--is-the-parent-write).
