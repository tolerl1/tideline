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

To pick a control, see [Choosing a control](choosing.md). For one without a Field, required fields,
states and the rules all fields share, see [Form fields](inputs.md).
