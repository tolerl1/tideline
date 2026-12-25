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

## An icon and a button inside

A search field can show a search icon at its start and a button at its end, such as a filter button
with a badge counting the filters that are on.

```tsx
import { Input, InputButton } from "@tolerl1/tideline";

<Input
  type="search"
  aria-label="Search trails"
  icon="search"
  end={
    <InputButton
      icon="filter"
      label="Filter and sort, 2 filters on"
      count={2}
      aria-haspopup="dialog"
      onClick={openFilters}
    />
  }
/>;
```

- **`icon`** is decorative: screen readers skip it, so the field still needs its own name.
- **`end` holds one `InputButton`, or two in a fragment** (`<>…</>`). Each is a 44px square on phones
  and touch screens, and a 36px one on desktop, inside the field's own height, so
  the field stays as tall as any other. The text, and the browser's own clear button in a search
  field, stop before them.
- **`label` is the button's whole name**, also shown as its tooltip. Say the count in words there, such
  as "Filter and sort, 2 filters on": the badge is only visual, and the words are yours to write.
- **`count`** shows a badge on the button's corner, "99+" above 99, and turns its icon the accent color.
  At 0 or unset there's no badge.
- **It never submits a form**: its `type` is `button` unless you set it.
- **A disabled Input disables its button too**, and dims its icon.
- **Each browser draws its own clear button**, or none. Some show a small one while you type, just
  before the end button; others, such as Firefox, show none.

## Dates and times

`type="date"`, `"time"`, `"datetime-local"` and `"month"` give the browser's own picker field. Its value
is plain text: `2027-01-05`, `09:30`, `2027-01-05T09:30` or `2027-01`.

For a date, use a [`DateField`](date-field.md): on a computer it's a text box with tideline's calendar, and
on phones and tablets it's this field. `type="date"` by itself gives the browser's field on every device.

```tsx
<Field label="Starts at">
  <Input
    type="time"
    name="start"
    value={start}
    onChange={(event) => setStart(event.target.value)}
  />
</Field>
```

- **Each browser draws the field its own way**, and on a computer tideline leaves it alone: you see
  the browser's "mm/dd/yyyy" and its calendar button.
- **On an iPhone or iPad the browser's field is blank while empty**, and takes its own width. There
  tideline draws the field as it draws the others: as wide as its `Field`, at least 44px tall, with
  "Choose a date" in the muted color while it's empty and a calendar icon at its end, or a clock for a
  time. A tap anywhere on it opens the picker.
- **`placeholder` replaces those words** ("Choose a date", "Choose a time", "Choose a date and time"
  or "Choose a month"), and `placeholder=""` shows none. Only iPhones and iPads show them. Screen
  readers never hear them or the icon, so the field still needs its label.
- **An iPhone fills in today's date** as soon as the picker opens on an empty field. tideline leaves
  that alone: a page can't tell it from someone choosing today. Don't treat a date as checked by a
  person only because the field has one.
- **The iPhone's picker has a Reset button, which empties a field you control** with `value` and
  `onChange`: you get `""`, and "Choose a date" comes back. So an optional date can be taken out
  again there, with no clear button of your own. Reset puts back the field's starting value, which
  is why a field with `defaultValue` goes back to that default instead: control the field if people
  must be able to empty it.
- **Don't read a controlled field's `value` attribute or `defaultValue`.** On an iPhone or iPad
  tideline keeps them empty on a controlled date or time field, which is what lets Reset empty it.
  Read `value`. A form's own reset is unchanged: the field keeps the value you pass.
- **Pass the value through `value` or `defaultValue`.** The words follow the field's value when
  someone picks or clears it, when your props change, and when its form resets. They can't see a
  script that writes the value straight onto the element. Some form libraries do that when they load
  or reset a form, and then "Choose a date" can lie over the date on an iPhone until the field is next
  used: with such a library, give the field its value as a prop.
- **Size and place it through its `Field` or a parent.** On an iPhone the field sits in a wrapper that
  holds its words and icon. A width in `className` or `style` still works: a length anywhere, and
  100% wherever the parent stretches the field, as a `Field` does. A margin, `flex` or grid placement
  on the field itself stays inside the wrapper there.
- **Keep the `type`.** Switching one Input between `text` and `date` to fake a placeholder draws a new
  field, which loses focus: use `type="date"` with `placeholder`.
- **With an `end` button** the field shows no icon of its own: the end is your button's.

To pick a control, see [Choosing a control](choosing.md). For one without a Field, required fields,
states and the rules all fields share, see [Form fields](inputs.md).
