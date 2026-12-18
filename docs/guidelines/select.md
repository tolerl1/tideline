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

- **Label it** with a [`Field`](field.md).
- **Options** are the browser's own `<option>` elements.

To pick a control, see [Choosing a control](choosing.md). For one without a Field, required fields,
states and the rules all fields share, see [Form fields](inputs.md).
