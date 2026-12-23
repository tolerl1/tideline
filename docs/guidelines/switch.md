# Switch

A switch turns one setting on or off, right away.

```tsx
import { Switch } from "@tolerl1/tideline";
import "@tolerl1/tideline/tokens.css";
import "@tolerl1/tideline/components.css";

<Switch label="Notifications" checked={on} onChange={(event) => setOn(event.target.checked)} />;
```

To pick a control, see [Choosing a control](choosing.md). For labels, states and the rules it shares
with checkboxes and radios, see [Selection controls](selection.md).

## Using it

- **It applies at once,** so it has no `error`. If saving fails, set it back and say so in an
  [`Alert`](alert.md) near it.
- **It needs no toast:** the switch itself shows the change.
- **It never waits for a Save button.** In a form that's submitted, use a [`Checkbox`](checkbox.md).
- **The label starts the row and the switch ends it,** so a list of settings lines up.
  For rows with other controls, see "Settings rows" in [Form fields](inputs.md).
