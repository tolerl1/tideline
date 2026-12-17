# Select

A select picks one option from a list that opens when it's pressed.

```tsx
import { Field, Select } from "@tolerl1/tideline";
import "@tolerl1/tideline/tokens.css";
import "@tolerl1/tideline/components.css";

<Field label="Boat">
  <Select name="boat" defaultValue="heron">
    <option value="heron">Heron</option>
    <option value="petrel">Petrel</option>
  </Select>
</Field>;
```

- **Label it** with a [`Field`](field.md), or with an `aria-label` where it stands alone.
- **Options** are the browser's own `<option>` elements.

For choosing a control, required fields, states and the rules all fields share, see
[Form fields](inputs.md). To compare it with radios and chips, see
[Selection controls](selection.md).
