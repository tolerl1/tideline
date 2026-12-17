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

- **Label it** with a [`Field`](field.md), or with an `aria-label` where it stands alone.
- **Set `type`** for the right keyboard on phones, such as `email`, `tel` or `search`.

For choosing a control, required fields, states and the rules all fields share, see
[Form fields](inputs.md).
