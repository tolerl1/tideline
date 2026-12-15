# Stat tile

A stat tile shows one key figure: a label, a large value, and optionally how it changed and a short
note. `StatRow` lays tiles side by side, usually at the top of a page.

```tsx
import { StatRow, StatTile } from "@tolerl1/tideline";
import "@tolerl1/tideline/tokens.css";
import "@tolerl1/tideline/components.css";

<StatRow>
  <StatTile
    label="Tasks done"
    value="128"
    trend={{ direction: "up", value: "12%", tone: "positive" }}
    note="Compared with last week"
  />
  <StatTile label="Storage used" value="7.4 GB" note="Across 3 devices" />
  <StatTile label="Unread messages" value={0} />
</StatRow>;
```

## Which one to use

| Component  | Use it for                                                                    |
| ---------- | ----------------------------------------------------------------------------- |
| `StatTile` | A few figures people check first, with no limit to compare against.           |
| `Meter`    | An amount within a known limit, such as 7 of 10 tasks.                        |
| `ListRow`  | Many items that each have a small value, such as files and their sizes.       |
| `Card`     | Anything that needs a heading, several lines or buttons, not a single figure. |

## Parts

- **`label`** says what the figure is. Include the period if it matters: "Steps today".
- **`value`** is the figure, already formatted. `0` is a value and shows as "0".
- **`trend`** is how the figure changed. See below.
- **`note`** is one short line of context, such as "Since Monday".
- **`emptyText`** shows in place of a missing value: "No data yet" unless set. Leave `value` out
  instead of passing a dash, which screen readers may skip. The trend is hidden then; the note isn't.

## Trends

A trend is an arrow and a short value. It has a `direction` (`up`, `down` or `flat`), a `value`, and a
`tone` that sets the color:

| `tone`     | Means                         | Color                |
| ---------- | ----------------------------- | -------------------- |
| `positive` | The change is good.           | `--positive`         |
| `negative` | The change is bad.            | `--danger`           |
| `neutral`  | Neither. This is the default. | `--muted-foreground` |

- **Direction and tone are separate.** Up isn't always good: more errors is `up` and `negative`, and a
  shorter wait is `down` and `positive`.
- **The label or note says whether a change is good or bad.** The arrow shows only the direction, so
  without that, the color would be the only signal. "Errors" is clear by itself; for a label that
  isn't, add a note such as "Better than last week".
- **No plus or minus sign in a trend's value.** Screen readers hear the direction as a word, so "12%"
  is read as "Up 12%", but "-12%" would be read as "Down -12%".
- **Translate the word** with `directionLabel`, which replaces "Up", "Down" or "Flat".

## The row

A tile always goes in a `StatRow`, even a single one: the row is a description list, and each label
is read with its value. Tiles share the row's width equally and wrap to a new line when they'd get
narrower than about 150px, so the row adapts to the space it's in, not only to the screen.

## Rules

1. **Put the row on the page, not in a card.** Each tile is already a small card.
2. **Keep it to a few tiles.** Four or so is plenty; more than that is a list.
3. **Shorten big numbers.** A long value wraps, in the middle of the number if it must. Write "12.8K"
   or "1.2M" when the exact figure doesn't matter.
4. **While it loads,** wrap the whole row in `Loading` with a skeleton as tall as the tiles
   (`docs/guidelines/skeleton.md`).
