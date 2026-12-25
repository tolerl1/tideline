# Building with tideline: a guide for coding agents

You're working in an app that uses `@tolerl1/tideline`, a React design system. This page says how to set it up,
which page to read for which job, and the rules that matter most. Every path here is inside the package and
matches the installed version, so you don't need the web.

## Before you build a page

Read these four first. They answer most questions about how a page should look:

1. [Page layouts](guidelines/layouts.md): an overview, a list, a form and a settings page, with their CSS.
2. [Spacing and type](guidelines/spacing.md): which size token goes where.
3. [Choosing a control](guidelines/choosing.md): for a form, a filter or a setting.
4. [Choosing feedback and overlays](guidelines/feedback.md): a toast or an alert, a popover or a sheet.

Then read the page of each component you use. Each is short, except DataTable's.

## Rules

1. **Use the components.** Build your own part only when tideline has none: see
   [What tideline doesn't include](guidelines/not-included.md).
2. **Never restyle or copy a component.** Don't override `tl-` classes or `--tl-*` properties, except where a
   guideline says to.
3. **Use tokens only,** such as `var(--card)` and `var(--space-4)`: never a raw color or size. The few fixed sizes a
   page needs, such as its widths or a chart's height, are in the guideline for that part.
4. **Use a color for what it means.** See [Using color](guidelines/color.md).
5. **Don't guess a prop.** The types in `dist/index.d.ts` lead to each component's `.d.ts`, where every prop is
   explained.
6. **Check the result** at a phone's width and a wide one, in light and dark.

## Setup

Skip what the app already has. The [README](../README.md) has the details.

1. **Styles and font,** once, in this order. `fonts.css` is optional:

   ```css
   @import "@tolerl1/tideline/fonts.css";
   @import "@tolerl1/tideline/tokens.css";
   @import "@tolerl1/tideline/components.css";
   ```

2. **The page's own styles.** tideline styles its components, not the page. Take the CSS in
   [Page layouts](guidelines/layouts.md) for `body` and the page, and in [Page navigation](guidelines/nav.md) for the
   frame around it.
3. **The viewport tag** needs `viewport-fit=cover`, or a phone's safe areas count as 0:
   `<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />`.
4. **Palette and mode.** For a fixed look, set `data-palette` (`olympic-coast` or `puget-sound`) and `data-theme`
   (`light` or `dark`) on `<html>`. To let people choose, or to follow their device, follow "Theme: palette and mode
   per device" in the [README](../README.md): a boot script, `startTheme` and `useTheme`.

## Which page to read

| Job                                         | Components                                                                       | Read                                                                                                                                                                                                           |
| ------------------------------------------- | -------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Move between pages                          | `Sidebar`, `BottomNav`                                                           | [Page navigation](guidelines/nav.md), [Sidebar](guidelines/sidebar.md), [BottomNav](guidelines/bottom-nav.md)                                                                                                  |
| Group content on a page                     | `Card`                                                                           | [Card](guidelines/card.md)                                                                                                                                                                                     |
| Switch between panels on one page           | `Tabs`                                                                           | [Tabs](guidelines/tabs.md)                                                                                                                                                                                     |
| Show key figures                            | `StatRow`, `StatTile`                                                            | [Stat tile](guidelines/stat.md)                                                                                                                                                                                |
| Show an amount within a limit               | `Meter`                                                                          | [Meter](guidelines/meter.md)                                                                                                                                                                                   |
| Draw a chart                                | None: use the app's own chart library                                            | [Charts](guidelines/charts.md)                                                                                                                                                                                 |
| Show a handful of items                     | `List`, `ListRow`, `Badge`                                                       | [List](guidelines/list.md), [Badge](guidelines/badge.md)                                                                                                                                                       |
| Show many records                           | `DataTable`                                                                      | [DataTable](guidelines/data-table.md)                                                                                                                                                                          |
| Delete or edit records in a table           | `DataTable`, `Sheet`, `Toast`                                                    | [Table patterns](guidelines/table-patterns.md)                                                                                                                                                                 |
| Start an action                             | `Button`, `Menu`                                                                 | [Button](guidelines/button.md), [Menu](guidelines/menu.md)                                                                                                                                                     |
| Show an icon                                | `Icon`                                                                           | [Icon](guidelines/icon.md)                                                                                                                                                                                     |
| Lay out a form                              | `Field`, `FieldGroup`, `FieldSet`, `FieldSeparator`                              | [Form fields](guidelines/inputs.md), [Field](guidelines/field.md), [FieldGroup](guidelines/field-group.md), [FieldSet](guidelines/field-set.md), [FieldSeparator](guidelines/field-separator.md)               |
| Ask for text                                | `Input`, `InputButton`, `Textarea`                                               | [Input](guidelines/input.md), [Textarea](guidelines/textarea.md)                                                                                                                                               |
| Pick a day from a month on a page           | `Calendar`                                                                       | [Calendar](guidelines/calendar.md)                                                                                                                                                                             |
| Ask for a date                              | `DateField`                                                                      | [DateField](guidelines/date-field.md)                                                                                                                                                                          |
| Ask for a time, a date and time, or a month | `Input` with `type="time"`, `"datetime-local"` or `"month"`                      | "Dates and times" in [Input](guidelines/input.md)                                                                                                                                                              |
| Ask for a choice in a form                  | `Select`, `RadioGroup`, `Checkbox`                                               | [Selection controls](guidelines/selection.md), [Select](guidelines/select.md), [RadioGroup](guidelines/radio-group.md), [Checkbox](guidelines/checkbox.md)                                                     |
| Change a setting at once                    | `Switch`                                                                         | [Switch](guidelines/switch.md), and "Settings rows" in [Form fields](guidelines/inputs.md)                                                                                                                     |
| Filter or switch a view                     | `SegmentedControl`, `ChoiceChip`, `ChoiceChipGroup`, `PickerChip`, `PickerSheet` | [Chips](guidelines/chips.md), [SegmentedControl](guidelines/segmented-control.md), [ChoiceChip](guidelines/choice-chip.md), [PickerChip](guidelines/picker-chip.md), [PickerSheet](guidelines/picker-sheet.md) |
| Say what happened, or what's wrong          | `Toast`, `Alert`                                                                 | [Toast](guidelines/toast.md), [Alert](guidelines/alert.md)                                                                                                                                                     |
| Show loading, failed, empty and loaded      | `Loading`, `Skeleton`, `EmptyState`                                              | [Skeleton](guidelines/skeleton.md), [Empty state](guidelines/empty-state.md)                                                                                                                                   |
| Open something over the page                | `Sheet`, `Popover`, `Tooltip`                                                    | [Sheet](guidelines/sheet.md), [Popover](guidelines/popover.md), [Tooltip](guidelines/tooltip.md)                                                                                                               |

## The example app

[`examples/basic`](../examples/basic) is a small task app whose pages follow the guidelines. It's a demo, so learn
from it and don't copy it whole.

**Learn from these:**

| File                                                                                                                                                                                          | For                                                                                                |
| --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| [`src/App.tsx`](../examples/basic/src/App.tsx)                                                                                                                                                | The frame: navigation, one toast for the whole app, and moving focus to the new page's title       |
| [`src/styles.css`](../examples/basic/src/styles.css)                                                                                                                                          | The CSS around the components                                                                      |
| [`src/sections/Overview.tsx`](../examples/basic/src/sections/Overview.tsx)                                                                                                                    | An overview: a filter for the page, figures, cards, and loading, failed and empty states           |
| [`src/sections/Tasks.tsx`](../examples/basic/src/sections/Tasks.tsx)                                                                                                                          | A list page's header, and a form in a sheet with a date field                                      |
| [`src/sections/TaskTable.tsx`](../examples/basic/src/sections/TaskTable.tsx)                                                                                                                  | A `DataTable` whose server searches, filters, sorts and pages                                      |
| [`src/sections/TaskActions.tsx`](../examples/basic/src/sections/TaskActions.tsx)                                                                                                              | Confirming a delete, and editing one row or several                                                |
| [`src/sections/Settings.tsx`](../examples/basic/src/sections/Settings.tsx)                                                                                                                    | A settings form, and palette and mode                                                              |
| [`src/TaskStatus.tsx`](../examples/basic/src/TaskStatus.tsx)                                                                                                                                  | A status in a table or list, with an icon in its color                                             |
| [`src/latest.ts`](../examples/basic/src/latest.ts)                                                                                                                                            | Dropping an answer that arrives after a newer one                                                  |
| [`src/dates.ts`](../examples/basic/src/dates.ts)                                                                                                                                              | What a server does with a table's date filter: presets counted from its own today, and custom days |
| [`index.html`](../examples/basic/index.html), [`src/main.tsx`](../examples/basic/src/main.tsx), [`vite.config.ts`](../examples/basic/vite.config.ts), [`scripts/`](../examples/basic/scripts) | Starting the theme, and loading its boot script with Vite                                          |

**Leave these out of your app.** They're there only to show tideline off:

- **The fake server and its sample data:** all of `src/server.ts` and `src/tasks.ts`, with its waits and its made-up
  "today". Call your app's own API instead.
- **"Make the next request fail":** the "Try the error states" card in `Settings.tsx`, the item in `Tasks.tsx`'s menu,
  and `failNext` in `App.tsx`. Keep the error states themselves.
- **"Reset sample tasks":** the item in `Tasks.tsx`'s menu, and `ResetTasks`.
- **The switch between "By page" and "As you scroll"** in `TaskTable.tsx`. Pick one footer for each table: see
  [DataTable](guidelines/data-table.md).
- **The reminder button** in `Overview.tsx`, "Remind me about tasks due soon": it only shows a message.
- **Its names and shortcuts:** the `example-` classes, the `tideline-example` storage keys, and `App.tsx`'s pages kept
  in state. Use your app's own names and router.
