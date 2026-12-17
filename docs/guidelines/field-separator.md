# FieldSeparator

A field separator is a line between two parts of a form, with a word in the middle if you need one.

```tsx
import { FieldSeparator } from "@tolerl1/tideline";
import "@tolerl1/tideline/tokens.css";
import "@tolerl1/tideline/components.css";

<FieldSeparator />;

<FieldSeparator>or</FieldSeparator>;
```

For when a form needs a line, see "Laying out a form" in
[Form fields](inputs.md).

## Using it

- **Without text,** it's an `<hr>`, which screen readers know as a separator.
- **With text,** screen readers read the text and skip the lines. Keep it to a word or two, such as "or"
  between two ways to do the same thing.
- **Don't use the text as a heading.** It names nothing; that's what a [`FieldSet`](field-set.md)'s
  legend is for.
- **It has no margin.** A `FieldSet` or [`FieldGroup`](field-group.md) around it sets the space.
