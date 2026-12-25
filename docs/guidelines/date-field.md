# DateField

A date field asks for one date in a form. On a computer it's a text box with a calendar button: people
type a date or pick it from tideline's [`Calendar`](calendar.md). On a phone or tablet it's the
device's own date picker, which works better with a finger.

```tsx
import { DateField, Field } from "@tolerl1/tideline";
import "@tolerl1/tideline/tokens.css";
import "@tolerl1/tideline/components.css";

<Field label="Due" hint="Leave it empty if there's no deadline.">
  <DateField name="due" value={due} onChange={setDue} />
</Field>;
```

For a day picked from a month that stays on the page, use a [`Calendar`](calendar.md). For a time, or
a date and time, use an [`Input`](input.md) with `type="time"` or `"datetime-local"`. To choose between
the controls, see [Choosing a control](choosing.md).

## Days

The value is plain `YYYY-MM-DD` text, such as `"2026-12-28"`, on every device, whatever the field shows.
`""` is no date.

- **`value` and `onChange`** when your app keeps the date, or **`defaultValue`** when the field does.
  `onChange` gets the date itself, not an event: `onChange={setDue}` is enough.
- **`onChange` is called once a date is whole:** on a pick, and for typed text on Enter and on leaving
  the field. It's never called key by key, and never with text that isn't a date.
- **`min` and `max`** are the earliest and latest dates. The calendar dims the days outside them, and a
  typed date outside them gets a message.
- **`today`** is the day the calendar marks, and the day a date typed without a year is read against.
  Leave it out to use the device's own day; set it when "today" is your server's.
- **`rangeStart` and `rangeEnd`** shade a range in the calendar, such as from another field's date to
  this one's. They only show it: the field still holds one date.
- **`defaultMonth`** is any day of the month the calendar shows first while the field is empty.

## What people can type

On a computer, with `locale="en-US"`, all of these give December 28, 2026:

| Typed          | Read as                                    |
| -------------- | ------------------------------------------ |
| `12/28/2026`   | Month, day and year, in the locale's order |
| `12/28`        | The December 28 nearest to today           |
| `Dec 28`       | The same, by the month's name              |
| `Dec 28, 2026` | The date as the field shows it             |
| `2026-12-28`   | Year first, in any locale                  |

A date without a year is the one nearest to today, so "1/5" typed in late December is next January's.
Once the date is taken, the field shows it as "Dec 28, 2026".

Text that isn't a date, such as "13/45", stays in the field with a message under it: "Enter a date like
12/28/2026". The value doesn't change, and `onChange` isn't called, so whatever the old date decided
(a filter, a saved record) stays as it was. The message goes when the text is put right or the app
sets a new value.

## Forms

- **`name`** submits the date as `YYYY-MM-DD` under that name, and a form's reset puts back
  `defaultValue`.
- **`ref` reaches the field people see.** While its text isn't a date, the field is invalid: a form the
  browser checks won't send, and a form with `noValidate` can ask it before saving.

  ```tsx
  if (dueField.current?.checkValidity() === false) {
    dueField.current.focus();
    return;
  }
  ```

- **Saving from a shortcut?** Typed text is taken on Enter, with or without Ctrl or Cmd, and on
  leaving the field. A save started any other way while the cursor is in the field should move focus
  out of it first.
- **`onBlur`** is called when focus leaves the whole field: its text box, button and calendar count as
  one. It comes after `onChange`, so a check on blur sees the new date. `onFocus` is the text box's:
  it's called again when focus comes back from the calendar.
- **`required`, `disabled`, `readOnly` and the other `<input>` props** work as they do on an `Input`:
  a read-only field opens no calendar. Put the
  label, hint and your own error on its [`Field`](field.md).
- **Text typed and then abandoned stays in the field.** Where the field outlives its form, such as in a
  sheet that stays on the page while closed, give it a new `key` when the form closes.
- The text box turns off the browser's autofill, autocorrect and spelling marks, whose list of past
  entries would cover the calendar. Pass `autoComplete` and the others to set them yourself.

## Phones and tablets

On an iPhone, an iPad, an Android device, and anything whose main pointer is a finger, the field is the
device's own, exactly as an `Input` with `type="date"`: see "Dates and times" in [Input](input.md).
tideline's calendar never opens there, and a tap never brings up a keyboard. `value`, `onChange`,
`name` and `placeholder` work the same; the range, `today`, `formatDate` and `parseDate` have nothing
to act on. `min` and `max` are the browser's there: its picker keeps to them, but a date outside them
that it lets through still reaches `onChange`, and the browser marks the field invalid in place of
tideline's message. Check the range where you save.

A page a server draws starts as the device's field everywhere, since a server can't know the device. On
a computer it becomes the text box as the page loads, with the same words, icon, size and value, so
nothing moves.

## Language

- **`locale`** sets the language and the order of dates, such as `"en-GB"`: the calendar's names, what a
  date shows as ("28 Dec 2026"), whether typed 1/2 is 1 February or January 2, and the example in the
  message ("28/12/2026"). It's `"en-US"` unless set, whatever the device's language.
- **`weekStartsOn`** is the calendar's first column: `0` for Sunday, the default, to `6`.
- **`placeholder`** is what an empty field says: "Choose a date" unless set.
- **`text`** replaces any of the words: the calendar's own, `openCalendar` (the button's name),
  `dialog` (the calendar's name), and the three messages, which are functions: `invalid` gets the
  example date, `tooEarly` gets `min` and `tooLate` gets `max`, each as the field shows it.
- **`formatDate`** changes what a date shows as. The field can always read back what it shows, so
  clicking in and out never changes the date or shows a message. Where people may edit a format tideline
  can't read, **`parseDate`** reads the text first: return the date, or `null` to leave it to tideline.

```tsx
<DateField
  locale="de-DE"
  weekStartsOn={1}
  placeholder="Datum wählen"
  text={{ invalid: (example) => `Gib ein Datum wie ${example} ein` }}
/>
```

## Behavior

- **A click anywhere in the box opens the calendar** (a click on its label only moves the cursor
  there), and the cursor stays in the text, so people can
  type straight away. The calendar follows what's typed: it shows the month of the date so far.
- **A pick** fills the field, closes the calendar and puts focus back in the text. So do Clear and
  Today.
- **The calendar closes** on Escape, on a press anywhere else, when focus leaves the field, and when the
  panel or sheet around it closes. Closing it by a press elsewhere takes the typed text as leaving does.
- **It opens below the field,** at its start edge. Where that would leave the window, or the panel or
  sheet the field is in, it opens at the end edge, above the field, or beside it. Opening, picking and
  closing never scroll the page.
- **It lies over everything,** a panel's or sheet's edge included, and is never cut off by them.

## Keyboard and screen readers

| Key        | In the text box                                                                                       |
| ---------- | ----------------------------------------------------------------------------------------------------- |
| Down arrow | Opens the calendar and moves into it, on the chosen day or today                                      |
| Enter      | Takes the typed date. With the calendar open it also closes it, and the form waits for the next Enter |
| Escape     | Closes the calendar and nothing else: a sheet around it stays open                                    |
| Tab        | Closes the calendar and moves on to the calendar button                                               |

The calendar button opens the calendar with focus in it, and closes it again. Inside, the keys are
[Calendar](calendar.md)'s, and Escape returns to the text.

Screen readers hear a text field with its label, a button named "Open the calendar" that says whether
it's open, and the calendar as a dialog named after the field, such as "Choose a date, Due". A message
is announced when it shows, and the field is marked invalid while it's there.

## Look

The field is an [`Input`](input.md): the same height, edge, focus ring and states, with the calendar
button at its end. The message under it is in `--danger`, and the field's edge with it. The calendar is
[Calendar](calendar.md)'s, 222px wide, on a shadow. In high-contrast mode they use the system's colors.

## Rules

1. **Give it a label,** on its `Field` or with `aria-label`. The placeholder isn't one: it goes when
   there's a date.
2. **Say what an empty field means** in the hint, where it isn't obvious, such as "Leave it empty if
   there's no deadline."
3. **Don't show a second error for text that isn't a date.** The field shows its own. Keep the `Field`'s
   `error` for what only your app knows, such as a date that's already taken.
4. **Set `min` and `max`** instead of refusing a date after it's chosen.
5. **For a range, use two fields.** Give both the same `rangeStart` and `rangeEnd`, and each the
   other's date as its `max` or `min`.
