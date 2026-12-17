# Textarea

A textarea takes several lines of text, such as a note, a message or a description.

```tsx
import { Field, Textarea } from "@tolerl1/tideline";
import "@tolerl1/tideline/tokens.css";
import "@tolerl1/tideline/components.css";

<Field label="Notes" hint="Shown to the crew.">
  <Textarea name="notes" />
</Field>;
```

- **Label it** with a [`Field`](field.md).
- **It starts at 3 rows** and can be dragged taller.

To pick a control, see [Choosing a control](choosing.md). For one without a Field, required fields,
states and the rules all fields share, see [Form fields](inputs.md).
