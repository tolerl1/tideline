# Charts

tideline has no charts. Use your app's own chart library, and give it tideline's colors: `--chart-1` to
`--chart-5`.

## Which color for which series

| Series                                           | Color                                         |
| ------------------------------------------------ | --------------------------------------------- |
| The first, or the only one                       | `--chart-1`, ink                              |
| The second                                       | `--chart-2`, the accent                       |
| The third                                        | `--chart-3`, teal                             |
| The fourth                                       | `--chart-4`, purple                           |
| The fifth                                        | `--chart-5`, wine                             |
| One that means good, such as Done                | `--positive`                                  |
| One that means needs attention, such as Due soon | `--warning`                                   |
| One that means bad, such as Failed or Overdue    | `--danger`                                    |
| Background data: last year, a target or Other    | `--muted-foreground`, and a second difference |

- **Use the five in order,** starting from 1. None of them means anything by itself.
- **Never show background data by its gray alone.** The gray is close to some of the five, so also make its
  line dashed, or its bar or slice striped or an outline.
- **Need more series?** Draw several small charts, or join the smallest into Other. Don't add colors of your
  own.
- **Keep each series' color** when a filter hides others.

## Drawing it

Your library's defaults rarely fit. Start from these:

- **Lines** for change over time, 2px and straight, with dots only to tell lines apart. **Bars** to compare a few amounts.
- **Height:** 16rem, at every width.
- **Axes:** amounts start at 0, with only the grid lines across. On a phone, label every second or third month,
  evenly: many libraries drop labels wherever they don't fit. Set the text's color on the axis itself, to
  `--muted-foreground`: many libraries give it a gray of their own, which is too faint in dark mode.
- **A panel for the point under the mouse** has a `--popover` fill, a `--popover-border` line, `--radius-lg` and
  `--shadow-md`, with text in `--text-sm`. Touch screens may never show it, so nothing is only there.
- **A period that isn't over,** such as this month, looks like a drop. Leave it out, or say so in the summary.
- **No animation,** or none under `prefers-reduced-motion: reduce`.

## Passing the colors on

- **A library that draws SVG** and passes colors through takes the variable itself: `stroke="var(--chart-1)"`.
  It then follows the palette and mode by itself.
- **A library that draws on a canvas,** or works with colors in code, needs their values. Read them from the
  page, and draw again when the palette or mode changes:

```ts
const root = document.documentElement;

function chartColors() {
  const style = getComputedStyle(root);
  return [1, 2, 3, 4, 5].map((n) => style.getPropertyValue(`--chart-${n}`).trim());
}

// draw is your own function that gives the colors to your chart library.
draw(chartColors());

// The device's own switch to dark changes data-theme too, once the app has called startTheme.
new MutationObserver(() => draw(chartColors())).observe(root, {
  attributeFilter: ["data-palette", "data-theme"],
});
```

Never copy a color's value into your code: each palette and mode has its own. A palette of your own has to
set `--chart-3` to `--chart-5` too, in light and dark.

## Labeling series

Some of these colors look alike to people with red-green color blindness: 3 and 4, 2 and 5, and, in light
mode, 1 and 5. The status colors can look like one of the five too, such as `--positive` and 5. So the color
can't be the only way to tell series apart.

1. **Write each series' name beside its line or bar.** Where there's no room, such as when lines end
   close together, put a legend above the drawing, in the same order as the series.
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
4. **In high-contrast mode, keep these colors.** The system has too few for five series, so set
   `forced-color-adjust: none` on the chart, with a `--card` fill of its own behind it.
5. **While it loads,** show a [`Skeleton`](skeleton.md) block as tall as the chart.
6. **One figure isn't a chart.** Use a [stat tile](stat.md), or a [`Meter`](meter.md) for an amount within a
   limit.
