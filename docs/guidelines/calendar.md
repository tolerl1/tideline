# Calendar

A calendar shows one month and lets people pick a day from it. Put it straight on a page or in a card
where picking a day changes what's beside it, such as the tasks due that day.

```tsx
import { Calendar } from "@tolerl1/tideline";
import "@tolerl1/tideline/tokens.css";
import "@tolerl1/tideline/components.css";

<Calendar aria-label="Due on" value={day} onChange={setDay} />;
```

For a date in a form, use a [`DateField`](date-field.md): it takes less room, and people
can type. To choose between the controls, see [Choosing a control](choosing.md).

## Days

Every day is plain `YYYY-MM-DD` text, such as `"2026-12-28"`, with no time and no time zone. `""` is
no day.

- **`value` and `onChange`** when your app keeps the day, or **`defaultValue`** when the calendar
  does. `onChange` gets the day that was picked, or `""` from Clear. It's also called when people pick
  the day that's already chosen.
- **`min` and `max`** are the earliest and latest days people can pick. Days outside them are dimmed
  and can't be reached, and an arrow goes off when its whole month is outside.
- **`today`** is the day that gets the dot and that Today picks. Leave it out to use the device's own
  day. Set it when "today" is your server's, and on a page a server draws: a server can't know the
  device's day, so without `today` or a chosen day it has no month to draw until the page loads.
- **`defaultMonth`** is any day of the month to show first when no day is chosen. Without it, the
  calendar starts on today's month.

A value that isn't a real day, such as `"2026-02-30"`, counts as no day.

## A range

`rangeStart` and `rangeEnd` shade the days between two days and fill both ends. They only show the
range: a pick still reports one day. To let people set a range, show two calendars or two fields, pass
both the same range, and set each one's `value` to its own end.

```tsx
<Calendar value={from} rangeStart={from} rangeEnd={to} max={to} onChange={setFrom} />
```

## Language

- **`locale`** sets the language of month and weekday names and of the dates screen readers hear, such
  as `"en-GB"` or `"de-DE"`. It's `"en-US"` unless set, whatever the device's language, so a page looks
  the same for everyone until you choose otherwise.
- **`weekStartsOn`** is the first column's day: `0` for Sunday, which is the default, to `6`. A locale
  doesn't change it: set `1` for a week that starts on Monday.
- **`text`** replaces any of the words: `previousMonth`, `nextMonth`, `clear`, `today`, and what
  screen readers hear after a day's date, `isToday` ("today") and `inRange` ("in range").

## Behavior

- **The two arrows** are the only buttons that change the month, and the month's name is only a
  label. There's no list of months or years: for a day far away, give people a field to type in.
- **Picking** a day in a neighboring month shows that month. So does Today, and a new `value` from
  your app. **Clear** takes the day away and leaves the month where it is; it's off when there's no
  day.
- **A month takes the weeks it needs:** four, five or six rows. Leave room for six where the things
  below shouldn't move.

## Keyboard and screen readers

The grid is one Tab stop, between the arrows and Clear. Inside it:

| Key                | Moves to                                             |
| ------------------ | ---------------------------------------------------- |
| Arrow keys         | The day before or after, or the same day a week away |
| Home, End          | The first or last day of the week                    |
| Page Up, Page Down | The same day a month away, or that month's last day  |
| Enter, Space       | Picks the day                                        |

Moving past the month's edge shows the next month. In right-to-left text the grid is mirrored, and the
Left and Right arrows with it.

Screen readers hear a grid named by the month, columns named by the full weekday, and each day as its
full date, such as "Monday, December 28, 2026", with "today" and "in range" where they apply. The
chosen day is marked as selected, and a change of month is announced. The calendar itself is a group:
name it with `aria-label` or `aria-labelledby`.

## Look

- **With a mouse** it's 222px wide, with 28px days, at any window width.
- **On a touch screen** its days and buttons are 44px tall, and it's as wide as its container up to
  334px, so it fits a card on a phone. Its columns narrow with it.
- **The dot** marks today, the `--accent` fill the chosen day, and `--accent-soft` a range. Days of
  the neighboring months are in `--muted-foreground`, and can be picked. Weekends look like any other
  day: red means danger or an error.
- **Its edge** is a soft `--popover-border` line on the `--popover` surface, the same as a menu's or a popover's,
  on a page too. In high-contrast mode the edge, the chosen day and the range use the system's colors.

## Rules

1. **Name it,** with `aria-label` or a heading and `aria-labelledby`, so people know what the day is
   for.
2. **Show what the pick changed** next to it, such as that day's list, and say so when there's nothing
   on that day.
3. **Don't use it for a date far away,** such as a birthday: a [`DateField`](date-field.md), which people can type in, is quicker.
4. **Don't restyle it,** and don't color days by hand. Use `min`, `max` and the range.
