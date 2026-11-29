# Question 6 Withdrawn: Comments Already Span Lines

**Author:** Claude\
**Status:** Withdrawn; no language change.\
**Answers:** [01](01-Claude-design-questions.md), question 6.

Question 6 claimed that a `# … #` comment spans lines at the top level but ends
at a newline inside an aggregate. Both halves misread the grammar. HC has two
comment forms ([GRAMMAR](../../doc/GRAMMAR.md#primitives)):

- inline, `#text#`, closed on the same line;
- end-of-line, `#text`, closed by the newline.

So `# one⏎two #` is the end-of-line comment `# one`, then the code `two`, then
the end-of-line comment `#`. The top level reads it the same way as an
aggregate; the run cited in 01 printed only its last value, which hid the
missing name.

```css
[1;
  # one
  two #
  7]
  # [(1); $!.name-missing “$:Frame.31.two”;, 7]
```

A note longer than one line is a stack of end-of-line comments, which adds no
element and leaves the Count alone:

```css
.o [.a 1;
  # first line of a note
  # second line of the note
  .b 2;];
[o.#, o.b]
  # [0, 2]
```

A `##…##` form is not needed, and it could not work anyway: after a dot `#` is
an operator character, so `##` is the Size observer and `.##…` is one name.

`hc/denum.hc` now writes its method notes as end-of-line comments, including a
two-line one, and passes its testdoc and the bundled loader's tests. Questions 1
to 5 stand.
