# Checkbox

A checkbox says yes or no to one thing, or picks any number of items from a list.

```tsx
import { Checkbox } from "@tolerl1/tideline";
import "@tolerl1/tideline/tokens.css";
import "@tolerl1/tideline/components.css";

<Checkbox label="Send me a weekly summary" name="summary" />;
```

To pick a control, see [Choosing a control](choosing.md). For labels, errors, states and the rules it
shares with radios and switches, see [Selection controls](selection.md).

## Using it

- **Ticked or not:** use `checked` with `onChange`, or `defaultChecked` to let the form hold it.
- **Mixed:** `indeterminate` shows a dash, for a "select all" box when only some items are chosen.
  It's only a look: the app sets it, and clears it once all or none are chosen.
- **`controlPosition="end"`** puts the box at the right of its row, like a [`Switch`](switch.md), for a
  list of settings that's saved later. It stays there on phones. See "Settings rows" in
  [Form fields](inputs.md).
- **No label:** for a checkbox in a list row, say what it selects with `aria-label`.
- **`required`** is for a single box that must be ticked, such as "I agree to the terms". For a
  "check at least one" list, put the boxes in a [`FieldSet`](field-set.md) and set `required` there.
- **Native validation:** `required` isn't the browser's own attribute, as it was in v0.1.1, so no popups
  show. An app that wants them sets it through a ref:

```tsx
<Checkbox
  label="I agree to the terms"
  required
  ref={(box) => {
    if (box) box.required = true;
  }}
/>
```
