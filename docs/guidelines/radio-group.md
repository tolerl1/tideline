# RadioGroup

A radio group shows a few options and lets people pick one.

```tsx
import { RadioGroup } from "@tolerl1/tideline";
import "@tolerl1/tideline/tokens.css";
import "@tolerl1/tideline/components.css";

<RadioGroup
  legend="Reminders"
  options={[
    { value: "daily", label: "Daily", hint: "Every morning." },
    { value: "weekly", label: "Weekly", hint: "Every Monday." },
  ]}
  value={reminders}
  onChange={setReminders}
/>;
```

To pick a control, see [Choosing a control](choosing.md). For labels, errors, states and the rules it
shares with checkboxes and switches, see [Selection controls](selection.md).

## Using it

- **The app holds the choice** in `value`. Leave it out until someone chooses, when no option is a
  safe default.
- **Hints:** each option can have its own. The group's hint goes below its options.
- **`required`** marks the legend, not each option. Use it when no option is chosen at first; a group
  that starts with a choice always has an answer.
- **`legendHidden`** keeps the legend for screen readers only. Use it in a [`FieldSet`](field-set.md)
  whose legend already says what the group is for, and set `required` on the FieldSet, because the
  asterisk hides with the legend.
- **Keyboard:** Tab reaches the group once, and the arrow keys move the choice.
- **`name`** is what a form submits the choice under. Give each group in a form its own name;
  without one, it gets a unique name.
- **`disabled`** on the group turns off every option; on an option, only that one.
