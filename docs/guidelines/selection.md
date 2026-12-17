# Checkbox, radio group and switch

These turn things on and off, or pick one option from a few. They're the browser's own inputs
underneath, so forms, keyboards and screen readers work as usual.

```tsx
import { Checkbox, RadioGroup, Switch } from "@tolerl1/tideline";
import "@tolerl1/tideline/tokens.css";
import "@tolerl1/tideline/components.css";

<Checkbox label="Send me a weekly summary" name="summary" />

<RadioGroup
  legend="Reminders"
  options={[
    { value: "daily", label: "Daily", hint: "Every morning." },
    { value: "weekly", label: "Weekly", hint: "Every Monday." },
  ]}
  value={reminders}
  onChange={setReminders}
/>

<Switch
  label="Notifications"
  checked={on}
  onChange={(event) => setOn(event.target.checked)}
/>
```

## Choosing a control

| Use                              | For                                                                          |
| -------------------------------- | ---------------------------------------------------------------------------- |
| `Checkbox`                       | Yes or no in a form that's saved later, or choosing any number from a list.  |
| `Switch`                         | A setting that applies the moment it's pressed, with no Save button.         |
| `RadioGroup`                     | One of about two to six options in a form, when people should see them all.  |
| `Select`                         | One of a longer list of known options, or where space is tight.              |
| `ChoiceChipGroup`                | One of several short options in a sheet or panel, where big targets help.    |
| `SegmentedControl`, `ChoiceChip` | Changing how something is shown, such as a sort order or a filter that's on. |

## Labels, hints and errors

- **Label:** the text beside the control names it, and pressing it works the control. Say what is
  true when it's on ("Send me a weekly summary"), and avoid negatives ("Don't send").
- **No label:** for a checkbox in a list row, say what it selects with `aria-label`.
- **Hint:** optional help under the label, on each radio option too. A group's own hint goes below
  its options.
- **Error:** `Checkbox` and `RadioGroup` take an `error` that says how to fix the problem. The
  control gets a `--danger` border and `aria-invalid`. `undefined`, `null` and an empty or
  whitespace-only string all count as no error.
- **Required:** `Checkbox` and `RadioGroup` take `required`, which puts an asterisk after the label or
  legend and tells screen readers. The inputs guideline says when to mark fields and how to explain
  the asterisk. It doesn't check anything: show a missing answer with `error`.
- **No links inside a label or hint:** the whole row is one target, so a link there is easy to miss
  or to press by accident. Put it next to the control.
- **Don't wrap them in a `Field`.** They carry their own label, hint and error.

## Checkbox

- **Ticked or not:** use `checked` with `onChange`, or `defaultChecked` to let the form hold it.
- **Mixed:** `indeterminate` shows a dash, for a "select all" box when only some items are chosen.
  It's only a look: the app sets it, and clears it once all or none are chosen.
- **`required`** is for a single box that must be ticked, such as "I agree to the terms". Don't use it
  for "check at least one" lists: say that in the text above the list.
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

## RadioGroup

- **The app holds the choice** in `value`. Leave it out until someone chooses, when no option is a
  safe default.
- **`required`** marks the legend, not each option. Use it when no option is chosen at first; a group
  that starts with a choice always has an answer.
- **Keyboard:** Tab reaches the group once, and the arrow keys move the choice.
- **`name`** is what a form submits the choice under. Give each group in a form its own name;
  without one, it gets a unique name.
- **`disabled`** on the group turns off every option; on an option, only that one.

## Switch

- **It applies at once,** so it has no `error`. If saving fails, set it back and say so in a toast.
- **The label starts the row and the switch ends it,** so a list of settings lines up.

## States

- **Checked or on:** an `--accent` fill with an `--on-accent` tick, dash, dot or knob. Chips and the
  segmented control use ink instead; see Selection in the color guideline.
- **Off:** an `--input` border on `--card`, so it shows on a card and on the page.
- **Hover:** the border of an off control turns `--foreground`. Hover doesn't show on touch screens.
- **Pressed:** an off control gets a `--foreground` border and a `--pressed` fill; a checked one's
  accent fades toward the surface. Pressing anywhere on the row shows it.
- **Focus:** keyboard focus shows a 2px `--ring` outline, offset 2px.
- **Disabled:** the row shows at 50% opacity and Tab skips it.

## Rules

1. **Never rely on color alone.** The tick, dash, dot and knob position show the state too.
2. **Tap targets:** every row is at least 44px tall on phones and touch screens. Stack rows without
   extra margins; they already have room between them there.
3. **A switch never waits for a Save button.** In a form that's submitted, use a checkbox.
4. **Don't restyle them with raw colors.** Use the tokens.
