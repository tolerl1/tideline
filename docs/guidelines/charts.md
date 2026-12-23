# Charts

tideline has no charts. Use your app's own chart library, and give it tideline's colors: `--chart-1` to
`--chart-5`.

## Which color for which series

| Token       | The same as          | Use it for                                                        |
| ----------- | -------------------- | ----------------------------------------------------------------- |
| `--chart-1` | `--foreground`       | The first series, or the only one.                                |
| `--chart-2` | `--accent`           | The second series.                                                |
| `--chart-5` | `--muted-foreground` | A series in the background, such as last year, a target or Other. |
| `--chart-3` | `--positive`         | Only a series that means good, such as Done.                      |
| `--chart-4` | `--warning`          | Only a series that means needs attention, such as Overdue.        |

- **Don't use 3 and 4 for ordinary series.** They're the status colors, so people read them as good and as a
  warning. For something bad, use `--danger`.
- **Need more series?** Draw several small charts, or join the smallest into Other. Don't add colors of your
  own.
- **Keep each series' color** when a filter hides others.

## Passing the colors on

- **A library that draws SVG** and passes colors through takes the variable itself: `stroke="var(--chart-1)"`.
  It then follows the palette and mode by itself.
- **A library that draws on a canvas,** or works with colors in code, needs their values. Read them from the
  page, and draw again when the palette or mode changes:

```ts
const root = document.documentElement;

function chartColors() {
  const style = getComputedStyle(root);
  return ["--chart-1", "--chart-2", "--chart-5"].map((token) =>
    style.getPropertyValue(token).trim(),
  );
}

// draw is your own function that gives the colors to your chart library.
draw(chartColors());

// The device's own switch to dark changes data-theme too, once the app has called startTheme.
new MutationObserver(() => draw(chartColors())).observe(root, {
  attributeFilter: ["data-palette", "data-theme"],
});
```

Never copy a color's value into your code: each palette and mode has its own.

## Labeling series

Some of these colors look alike, more so to people who are color-blind: in light mode 2, 3 and 5 are close.
So the color can't be the only way to tell series apart.

1. **Write each series' name beside its line or bar.** Where there's no room, add a legend in the same order
   as the series.
2. **Add a second difference.** Give each line its own dashes or markers, and leave a gap of `--card` between
   bars and slices that touch.
3. **Keep text in text colors:** `--foreground` for names and values, `--muted-foreground` for axes. Never the
   series' color.
4. **Give the numbers as text too,** in a short summary or a table, since screen readers can't read the
   drawing.

## Rules

1. **Put a chart in a [`Card`](card.md),** with a title that says what it shows.
2. **Grid lines are `--border`,** and quiet. The chart's font is `--font-sans`, at `--text-xs` or
   `--text-sm`.
3. **Check it in both modes and palettes.** The five colors have at least 3:1 on `--card` and `--background`
   in all of them; see [Using color](color.md).
4. **While it loads,** show a [`Skeleton`](skeleton.md) block as tall as the chart.
5. **One figure isn't a chart.** Use a [stat tile](stat.md), or a [`Meter`](meter.md) for an amount within a
   limit.
