# Input

An input takes one line of text, such as a name, a number, an email address or a search.

```tsx
import { Field, Input } from "@tolerl1/tideline";
import "@tolerl1/tideline/tokens.css";
import "@tolerl1/tideline/components.css";

<Field label="Email">
  <Input type="email" name="email" autoComplete="email" />
</Field>;
```

- **Label it** with a [`Field`](field.md).
- **Set `type`** for the right keyboard on phones, such as `email`, `tel` or `search`.

To pick a control, see [Choosing a control](choosing.md). For one without a Field, required fields,
states and the rules all fields share, see [Form fields](inputs.md).
