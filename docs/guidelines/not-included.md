# What tideline doesn't include

tideline covers the parts most pages share. When it doesn't have what you need, look in this order:

1. **Is it here by another name?** See [Choosing a control](choosing.md) and
   [Choosing feedback and overlays](feedback.md).
2. **Does the browser have it?** Use the browser's own control. It works with keyboards, phones and screen
   readers already.
3. **Neither?** Build your own from tideline's tokens.

| You need                             | Use                                                                                                    |
| ------------------------------------ | ------------------------------------------------------------------------------------------------------ |
| A chart                              | Your own chart library, with tideline's colors: see [Charts](charts.md).                               |
| A date or time field                 | A [`DateField`](date-field.md) for a date. An [`Input`](input.md) with `type="time"` for a time.       |
| A file, color or range control       | The browser's `<input>` with `type="file"`, `"color"` or `"range"`, and `accent-color: var(--accent)`. |
| Suggestions while typing             | An `Input` with the browser's `<datalist>`.                                                            |
| A section that opens and closes      | The browser's `<details>` and `<summary>`.                                                             |
| A bar for work in progress           | The browser's `<progress>`. A [`Meter`](meter.md) is for an amount, not for loading.                   |
| A page title, a header or columns    | Your own HTML and the styles in [Page layouts](layouts.md).                                            |
| A link in text                       | Your own `<a>`, underlined, in `--accent-text`.                                                        |
| An icon for something in your app    | Your own `<svg>`, drawn to match: see [Icon](icon.md).                                                 |
| An avatar, breadcrumbs, a code block | Your own, from tokens.                                                                                 |

A date field is a field like any other: tideline has [`DateField`](date-field.md) for a date in a form,
and [`Calendar`](calendar.md) for a day picked from a month that stays on the page.

```tsx
import { DateField, Field } from "@tolerl1/tideline";

<Field label="Due" hint="Leave it empty if there's no deadline.">
  <DateField name="due" min="2026-01-01" />
</Field>;
```

## Building your own

- **Never copy a tideline component's code,** and never restyle one: no rules for `.tl-` classes, no
  `--tl-` variables that a guideline doesn't name. Copies miss later fixes, and restyled parts break with
  them. If a component is almost right, ask for the change in
  [tideline's issues](https://github.com/tolerl1/tideline/issues).
- **Putting components together is fine.** A [`Card`](card.md) with a [`List`](list.md) and a
  [`Button`](button.md) in it is your own part, made of tideline's.
- **Name your classes for your app,** not with `tl-`.
- **Colors, spacing and type are tokens only.** See [Using color](color.md) and
  [Spacing and type](spacing.md).
- **Give a control every state:** hover where the device can hover, a `--pressed` fill, a 2px `--ring`
  outline on keyboard focus, and 50% opacity when disabled.
- **At least 44px tall** at 760px and narrower and on touch screens.
- **Check it** on `--card` and `--background`, in both palettes and modes, and in high-contrast mode.
