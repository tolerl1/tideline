# Meter

A meter is a bar that shows an amount within a known limit: storage used, tasks done, steps
toward a goal. It isn't a loading indicator; use it only when the amount and the limit mean
something to the reader.

```tsx
import { Meter } from "@tolerl1/tideline";

<Meter label="Storage" value={7.4} max={10} valueText="7.4 GB of 10 GB used" />;
```

For a figure with no limit, use a stat tile (`docs/guidelines/stat.md`).

## Name and value

A meter is announced as a meter with a name and a value, not just a colored bar.

- **Name:** `label` (a string), or `aria-labelledby` pointing at visible text such as a list
  row's title. One of the two is required.
- **Value:** `value` and `max` (100 unless set) set `aria-valuenow` and `aria-valuemax`;
  `aria-valuemin` is 0.
- **`valueText`** is what a screen reader says, with the unit and the limit: "7 of 10 tasks
  done", not "70". It's required.
- **Show the amount as text too,** next to the bar, so sighted readers don't have to estimate.

Put the name and the amount in a row that wraps. When both don't fit, the amount moves to its own
line, still at the end, instead of squeezing the name:

```css
.amount-row {
  display: flex;
  flex-wrap: wrap;
  column-gap: var(--space-3);
}
.amount-row > :last-child {
  margin-inline-start: auto;
  text-align: end;
}
```

## Over the limit

When `value` is above `max`, the bar is full and the fill turns `--warning`. `aria-valuenow`
stays at `max` (a meter's value can't leave its range), so `valueText` must carry the real
amount: "12 GB of 10 GB used". The visible text next to the bar should say it too, since color
is never the only signal. A negative value shows an empty bar, and so does
a `max` of 0 or below: with no limit, nothing is over.

## Look

A 10px `--border` track with 8px corners and an ink (`--foreground`) fill. Under a `ListRow`'s
top line it sits 6px below the text.

## Rules

1. **Put meters on cards.** The fill is tested at 3:1 against the track and against `--card`.
2. **One amount per meter.** Don't stack segments or show two values in one bar.
3. **Don't color by status yourself.** The meter shows over-limit on its own; don't recolor it
   with raw colors or the accent.
