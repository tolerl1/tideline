# DataTable

A data table shows many records in rows and columns, so people can sort, scan, compare and open them,
such as reports, tasks or files. The app's server sorts, searches, filters and pages the rows: the table
shows what it's given, in that order, and tells the app when people ask for another order, a search or a
filter.

```tsx
import { DataTable, type DataTableColumn } from "@tolerl1/tideline";

const columns: DataTableColumn<Report>[] = [
  { key: "trail", label: "Trail", width: 240 },
  { key: "region", label: "Region", type: "options" },
  { key: "report", label: "Last report", type: "date", cell: (row) => formatDate(row.report) },
  { key: "distance", label: "Distance", type: "number", unit: "mi" },
];

<DataTable
  label="Trail reports"
  columns={columns}
  rows={reports}
  rowKey={(row) => row.id}
  sort={sort}
  onSortChange={fetchSorted}
  footer="pager"
  total={matching}
  page={page}
  onPageChange={fetchPage}
  rowHref={(row) => `/trails/${row.id}`}
  rowActions={[{ label: "Rename", onSelect: rename }]}
  loading={isLoading}
  loadingLabel="Loading trail reports"
  empty={{ title: "No trail reports yet", text: "Reports people file show up here." }}
  error={failed ? { title: "Couldn't load trail reports", retryLabel: "Try again" } : null}
  onRetry={reload}
/>;
```

## A data table or a list

| Use               | When                                                                        |
| ----------------- | --------------------------------------------------------------------------- |
| `DataTable`       | Many records with the same fields, which people sort, compare or look up.   |
| [`List`](list.md) | A handful of items in a card, each with a title and a value, and a link on. |

## Columns

- **`key`** names the column, and `sort` uses it. Without `cell`, the row's value under the key shows
  as text.
- **`label`** is the heading's text. Keep it to a word or two.
- **`type`** sets which way a column sorts first: `date` starts newest first, and `text`, `number` and
  `options` (a fixed set of values, such as a status) start low to high. Number columns line up at the
  end edge, so their digits line up.
- **`dates`** says which way a `date` column's dates mostly lie: `"past"`, such as when something was
  added, or `"future"`, such as when it's due. A future column starts soonest first, and its filter
  looks ahead; see Search and filters below. Leave it out and the column keeps its first choices: Last
  7 days, Last 14 days and This month.
- **`unit`** is a number column's unit, such as "mi". Show it in the cells too, through `cell`.
- **`width`** is a column's width in px. Columns without one share the rest, and are never narrower
  than 120px. Give the first column, which names the row, room for its usual text. A heading is cut off
  too, and its sort and filter buttons take about 80px: "Times borrowed" needs 190.
- **`cell`** draws a cell, such as a formatted date or an amount with its unit. Keep each cell to one line, unless the column sets `wrap`. For an
  icon beside its text, make the icon 16px and wrap both in a `<span>` with this style. Without its last line, the
  text sits higher than its neighbors'. If the icon shows a status, color the icon and not the text, which would be
  too faint on a selected row:

  ```css
  display: inline-flex;
  align-items: center;
  gap: var(--space-1);
  vertical-align: bottom;
  ```

- **`wrap`** wraps long text in a column onto multiple lines instead of cutting it off with "…", such as notes or descriptions people should read without opening the row. Leave it off for numbers, dates and short values, where wrapping would split them awkwardly. While any wrapped column is shown, the table's rows align to the top, and single-line rows stay the same height. Hiding the last wrapped column in the View menu restores centered rows.

- **An empty value** can stay empty. If you show a dash, hide it from screen readers and give them words, such as "No
  due date".

The table's box has the card fill on any surface, so it reads the same on a card and on the page
background, and stuck headings hide the rows under them. When the columns don't fit, the table scrolls
sideways in its own box, and the page doesn't. In a grid
or flex layout, let the table's column shrink: `grid-template-columns: minmax(0, 1fr)`, or
`min-inline-size: 0` on a flex item. Otherwise the column grows to the table's full width.

## Sorting

Pressing a heading asks for that column's order, and pressing it again reverses it. The table calls
`onSortChange` with `{ key, direction }`; fetch the rows in that order and pass them in. The table never
reorders rows itself, so what people see always matches what the server sent.

- **`sort`** is the order shown, when the app keeps it, such as in the page's address. `null` is
  unsorted.
- **`defaultSort`** is the order to start from when the app doesn't keep it.
- **`sortable={false}`** turns off sorting: headings are plain text with no sort button or arrow,
  `sort` and `defaultSort` are ignored, and on phones the Sort button and the Sort option in the
  filter sheet are left out.

The sorted heading shows an arrow for its direction, and screen readers hear it.

## Rows

- **`rowKey`** gives each row a key that stays the same across sorts and reloads, such as its ID. The
  keyboard uses it to keep its place. Keys must be different for every row.
- **`onRowOpen`** opens a row: with Enter, or a click anywhere in the row but its link or buttons.
- **`rowHref`** makes the first column a link to the row's own page, and opening the row follows it.
  People can still open it in a new tab. Use **`renderLink`** to draw the link with your router, and
  spread all the props it gets onto the link.
- With both, `onRowOpen` opens the row, and the link still works by itself.

A row doesn't open on a click with Ctrl, ⌘, Shift or Alt held, or at the end of selecting its text,
so people can copy a value.

## The keyboard

The rows take one Tab stop, so people can get past a long table quickly:

- **Tab** reaches the rows at the one used last, or the first.
- **Up and Down** move between rows, and **Home** and **End** go to the first and last.
- **Enter** opens the row.
- **Space** selects the row, or unselects it, when the table can select (see Selection).
- **Tab** again reaches that row's checkbox, link and ⋯ button, then leaves the table.

It's a plain table whose rows can take focus, not a grid: a grid would ask people to move cell by cell,
and screen readers would read it less like a table. Screen readers learn the keys from a short hint on
the row that has the Tab stop: "Up and Down move between rows." It's read when people Tab to the rows,
and dropped after the first arrow key. Change its words with **`rowKeysHint`**.

## Pager

**`footer="pager"`** adds Rows per page, Previous and Next below the rows, with the rows shown: "1–10
of 60". Like sorting, paging is the server's: the table never slices `rows`. When people ask for
another page, fetch it and pass its rows in. Without `footer`, there's no pager and every row you pass
shows.

- **`total`** is how many rows match on the server, for "of 60". Pass it: without it, the pager counts
  the rows it's given.
- **`page`** (from 1) and **`pageSize`** are the page shown and its size, when the app keeps them, such
  as in the page's address. **`defaultPage`** and **`defaultPageSize`** are where to start when it
  doesn't.
- **`onPageChange`** gets the page to show, and **`onPageSizeChange`** the new size. A new size goes back
  to page 1, and so should a new sort.
- **`pageSizes`** are the sizes Rows per page offers: 10, 20 and 50 unless you pass your own.
- If the total shrinks while people are on a later page, such as after a filter, the table asks for the
  last page, so nobody is left on an empty one with no way back.
- **`footerText`** replaces any of the pager's words, which are English unless you pass your own:
  `rowsPerPage`; `previous` and `next`, and their names for screen readers, `previousPage` ("Previous
  page") and `nextPage`; `pages`, the pager's own name; `range`, a function that writes "1–10 of
  60"; and `pageOf`, which writes the phone capsule's "2 of 6".

While the next page loads, set `loading`: the rows fade, as below, and the pager stays. With
placeholder rows, No data or an error, it hides. Screen readers hear the new range when the page
changes. When Previous or Next turns off on the first or last page, focus moves to the other one.

## Endless scroll

**`footer="scroll"`** scrolls the rows in the table's own box, with the headings stuck at its top, and
asks for more rows as people near the end. It suits long lists people skim; the pager suits lists people
come back to a place in. The page around the table stays put.

- **`onLoadMore`** gets `{ offset, limit }` when the end comes near: the rows after the first `offset`,
  `limit` of them. Fetch them and add them to `rows`. Keep `loading` off for this: the table asks once,
  says "Loading more…", and waits for `rows` to grow before it asks again.
- **`total`** is how many rows match on the server, for "Showing 50 of 240". Pass it: the table stops
  asking when the rows reach it, and without it, the table never asks for more.
- **`loadMoreSize`** is how many rows to ask for at a time, 50 unless you pass your own.
- **`maxHeight`** is the box's greatest height: 28rem unless you pass your own, such as `"32rem"`, or
  a number in px. With fewer rows, the box is only as tall as they are.
- **Return a promise** from `onLoadMore`. If it fails, the note says "Couldn't load more rows." with a
  Try again button, and the rows already there stay. If it brings no new rows, the table stops asking
  until the end leaves view and comes back. Set `error` only when the whole table failed: it takes the
  place of every row.
- **A new sort, search or filter** is a new query: set `loading` while it runs. When it ends, the box
  scrolls back to its top.
- **`footerText`** replaces the note's words too: `loadingMore`; `loaded`, a function that writes
  "Showing 50 of 240"; `everything`, which writes "That's everything · Showing 240 of 240";
  `loadMoreFailed`; and `tryAgain`.

The note below the rows hides with placeholder rows, No data or an error. Screen readers hear it change,
and the table tells them the full count, so the 52nd row is "row 52 of 241" (the headings are row 1).
End and Down reach the last row loaded, which brings the next ones, and a focused row always stops
below the stuck headings.

## Search and filters

The table never searches or filters rows itself. It tells you what people ask for, and you fetch the
rows that match: set `loading` while they load, so the rows fade and the bar runs.

Above the headings, a wide table has a **strip** inside its own frame: search at the start, the
selection after it and View at the end. It shows when the table has a search field, View or rows to
select, and it never scrolls sideways with the columns. Its controls are 36px tall with a mouse, and 44px
on phones and touch screens.

- **`searchLabel`** adds a search field above the table, such as "Search trails": it's the field's name
  and its placeholder. **`onSearchChange`** gets the text once typing pauses for 300ms, or at once on
  Enter. Pass **`search`** to keep it yourself, such as in the address, or **`defaultSearch`** to start
  from one. While it has text, a × at its end clears it and reports the empty search at once, as
  Escape does; it's the same in every browser, in place of the browser's own. Its name is
  `clearSearch` in `filterText`.
- **`onFiltersChange`** gives each column a filter button beside its heading, and gets every filter
  that's on whenever one changes. Set **`filter: false`** on a column your server can't filter. Pass
  **`filters`** to keep them yourself, or **`defaultFilters`** to start from some.
- **`filters`** maps a column's `key` to its filter. A `text` column's is `{ contains: "gorge" }`: a
  field that applies once typing pauses, at once on Enter, and when its panel closes. An `options`
  column's is `{ values: ["open", "muddy"] }`: a checklist that applies each tick at once. A filter
  that's off has no key.
- **A `date` column's** filter is a choice of spans of time, each applied at once, and no key for Any
  time. Which spans depends on the column's `dates`:

  - **`"future"`:** Any time, Next 7 days, Next 30 days, Custom dates. A preset is
    `{ preset: "next7" }`, `"next30"`.
  - **`"past"`:** Any time, Last 7 days, Last 30 days, Custom dates. A preset is `{ preset: "last7" }`,
    `"last30"`.
  - **Left out:** Any time, Last 7 days, Last 14 days and This month. A preset is
    `{ preset: "last7" }`, `"last14"` or `"month"`.

  The table sends the preset's name, never dates: your server works out what "the last 7 days" and
  "this month" are in its own time zone, and a saved address keeps meaning the same span. Count today
  as one of the days: Last 7 days is today and the 6 days before it, and Next 7 days is today and the 6
  after it.

- **Custom dates** shows a From and a To field under the choices. On a computer each is a
  [`DateField`](date-field.md): people type a date or pick it from tideline's calendar, which shades the
  days between the two. On a phone or tablet each is the device's own date field. The filter holds the days as plain text, with no time or time zone:

  ```ts
  { preset: "custom", from: "2026-12-28", to: "2027-01-31" }
  ```

  Both days are in the range, and an empty field is left out, for no limit on that side. With both
  empty there is no filter. Until it has a date, each field says "Choose a date" on a computer, an iPhone and an iPad; other
  devices show their own words.

  **On a computer,** a picked date applies a moment later, and a typed one on Enter or on leaving the
  field, never while it's being typed. Enter closes an open calendar first; the next one closes the panel.
  Text that isn't a date gets a message under its field, and neither field applies anything until it's
  put right.

  **On a phone or tablet,** a date applies once it's whole and typing pauses, and one with a part missing
  applies nothing. In the sheet of a narrow table, on any device, everything waits for Apply.

  Everywhere, a From after To shows a short message and applies nothing until it's fixed. Closing the panel
  on a wrong date puts back the filter that was on.

  An iPhone also fills in today's date as soon as its picker
  opens on an empty field, so From or To can hold today before anyone chose it. The table leaves that
  alone, since a page can't tell it from someone choosing today.

- **`dateOptions`** says how From and To read and show days, as on a [`DateField`](date-field.md):

  ```tsx
  <DataTable dateOptions={{ locale: "en-GB", weekStartsOn: 1, today: "2026-12-20" }} … />
  ```

  - **`locale`** is the language and order of dates: whether a typed 1/2 is 1 February or January 2, what
    the fields and calendar show, and the days in the filter's summary ("28 Dec to 31 Jan 2027"). It's
    `"en-US"` unless set, whatever the device's language, so **set it if your app isn't in US English**.
    The words around the days come from `filterText`, and your cells and other words stay yours to write.
  - **`today`** is the day the calendar marks and its Today button picks, and its year is the one the
    summary leaves out. Leave it out for the device's own day; set it when "today" is your server's.
  - **`weekStartsOn`** is the calendar's first column: `0` for Sunday, the default, to `6`.

  A phone's or tablet's own date field follows the device instead.

- **Check what a saved address gives you.** A preset the column doesn't list, such as from an old
  address, stays on until someone clears it, and the table ignores a custom day that isn't a real
  `YYYY-MM-DD` date. Your server gets the filter as your app saved it, so it must do the same: ignore
  a day that isn't real, and keep no rows for a preset it doesn't know. The example's
  [`dates.ts`](../../examples/basic/src/dates.ts) does all of this in one small function.
- **A `number` column's** filter is a range, Min to Max, followed by the column's `unit`:
  `{ min: 2, max: 8 }`, with an end left out for no limit, and 0 counting as a value. It applies once
  typing pauses, like text. Plain decimal numbers only ("2.5", "-3"); other text, or a Min above the
  Max, shows a short message and applies nothing until it's fixed.
- **`options`** are an `options` column's choices: `{ value, label?, count? }`, in the order to show.
  Pass how many rows have each as `count`, from your server, since only it knows. Over 6 choices, the
  checklist gets its own search field.
- **A new search or filter** goes back to page 1 with the pager, and to the top with endless scroll.
  The filter buttons and the search field stay usable while the rows load, so an open panel stays open.

A column's filter button turns to the accent color when its filter is on, with a count of ticked choices
or a dot, so it doesn't rely on color alone, and its name says the filter: "Filter Region, 3 selected",
"Filter Last report, Last 7 days", "Filter Renews, Dec 28 to Jan 31, 2027" or "Filter Distance, 2–8 mi".
Custom dates read "From Dec 28" or "Until Jan 31, 2027" with one day, and show the year whenever it isn't
this year.
Its panel ends with Clear filter.

When a search or filter matches nothing, the table says **No results**, with a Clear filters button that
clears the search and every filter. With no search or filter on, it says No data (`empty`) instead.
**`noResults`** replaces its `title`, `text` and `clearLabel`, and **`filterText`** replaces the panels'
words: `filter`, `contains` and `selected` (functions that write "Filter Region", "Trail contains" and
"3 selected"), `containsPlaceholder`, `searchOptions`, `noMatches` and `clearFilter`; for dates,
`datePresets` (`any`, `last7`, `last14`, `month`, `last30`, `next7`, `next30` and `custom`: name the ones
you replace), `dateFrom` and `dateTo` (the fields' labels), `datePlaceholder` (what an empty one says), `dateField` (any of [`DateField`](date-field.md)'s own words on a computer, its calendar's included, as its `text` takes them), the summaries `datesBetween`, `datesFrom` and
`datesUntil` (functions that get each day as `YYYY-MM-DD` text, so you can write dates your own way),
`fromAfterTo` and `dateIncomplete` (for a device's own field with a part missing); and for ranges, `min` and `max` (the fields' names), `minPlaceholder`,
`maxPlaceholder`, `rangeTo`, the summaries `between`, `atLeast` and `upTo` ("2–8 mi", "at least 5 mi",
"up to 8 mi"), `notANumber` and `minAboveMax`. On phones it also names the filter button and its
sheet: `filterAndSort`, `filtersOn` (a function of the count), `sortOnly`, `filterOnly`,
`filterOnlyOn` (a function of the count), `chip`, `removeChip`,
`chipsLabel`, `sortBy`, `noSort`, `sortSummary` (such as "Last report, newest first"; its fourth argument is the column's `dates`, for
"Due, soonest first"), `ascending`,
`descending`, `order`, `anyValue`, `back`, `clear`, `clearAll`, `cancel` and `apply`.

## Row actions

**`rowActions`** gives each row a ⋯ button that opens a [`Menu`](menu.md) of its actions, such as
Rename or Delete. Its name is "Actions for" and the row's first column, or **`rowActionsLabel`**. Where
people use a mouse, the button shows on the row under the pointer or with focus; on touch screens it
always shows. There's no right-click menu: the ⋯ button is the one place for a row's actions,
even when there's only one.

For Delete with a confirmation and Undo, and one Edit form for many rows, see
[Table patterns](table-patterns.md).

## Selection

**`selectionActions`** lets people pick rows and act on them together, such as Edit or Delete: each is
`{ label, icon?, tone?, onSelect(rows) }`, like a row action. With them, or with **`onSelectionChange`**
alone, each row gets a checkbox before its first column, and the heading gets one that selects every row
you can see.

- **Selecting:** tick a row's checkbox, or press Space on a focused row. A click elsewhere on a row
  opens it, if it opens, and never selects it, so selecting text or opening a row never ticks one by
  accident. A selected row gets a soft accent tint, and an outline in high-contrast mode.
- **Select-all** covers only the rows that are shown: this page with the pager, or the rows loaded so far
  with endless scroll. It never selects rows on other pages or not yet loaded, and it's named to say so:
  "Select all on this page", "Select all loaded rows" or "Select all rows".
- **In the strip,** after search, the selection shows while rows are selected: "3 selected", your
  actions as plain buttons, then an ✕ named "Clear selection". Actions that don't fit on the line go
  in a ⋯ menu named "More actions", last first, so put the ones people use most first. The strip is
  always one line and as tall with a selection as without, so no row moves when one starts or ends.
  It's a toolbar: one Tab stop, with the arrow keys between its buttons. An action's `onSelect` gets
  the selected rows that are shown, in the table's order. The count never says "All 3 selected".
- **With no search field,** the strip says "No rows selected" where the count will be. A table whose
  rows can be selected always has its strip, also with `viewMenu={false}`.
- **What keeps it:** sorting, and loading more with endless scroll: 30 selected stay selected as more
  load, and ticking 10 of those makes 40. A new search or filter keeps only the selected rows still in the results, so the count never
  includes rows people can't see. When a search finds nothing, the selection stays as it was, but the
  actions do nothing until rows show again; ✕ still works.
- **What clears it:** the first load, Try again, No data and an error; with the pager, a new page or page
  size; and ✕. While the table reloads, the checkboxes and actions pause; ✕ still works.
- **On phones,** in the stacked layout, selecting has its own mode: see Select mode under On phones.
- **`selected`** holds the selected rows' keys (from `rowKey`), when you keep the selection yourself,
  such as to clear it after an action. Every change, the table's own included, goes through
  `onSelectionChange`.
- Screen readers hear the count after each change, or "No rows selected". **`selectLabel`** names a
  row's checkbox when "Select" and its first column aren't clear enough, and **`selectionText`**
  replaces the selection's words: `selectRow`, `selectPage`, `selectLoaded`, `selectAll`, `bar`,
  `selected`, `noneSelected`, `clear` ("Clear selection") and `more` ("More actions"), and on phones `start` ("Select"), `stop` ("Stop selecting"),
  `actions` ("Actions") and `selectAllShort` ("Select all").

## View and saved settings

A **View** button ends the strip, a plain button as tall as the search field. Its menu lets each person
shape the table:

- **Row density:** Comfortable, or Compact for shorter rows and smaller text, to see more at once. On
  phones and touch screens Compact rows keep their height, so every control in them is still a 44px
  tap target; only the text gets smaller.
- **Show columns:** a checkbox item per column. The first column names each row, so it always shows.
  A hidden column's filter turns off, since nothing would show it's on; a sort by it stays. A click or
  Space changes a column and keeps the menu open, and Enter changes it and closes the menu. When the
  list is long, only the columns scroll, so density stays in view.
- **Reset column widths**, between the two, puts every column back to its default width. It's off
  until someone resizes a column.

Where the choices are kept:

- **`settingsKey`**, such as `"trail-reports"`, saves them in the browser (`localStorage`) and starts
  from them next time. Give each table its own key. They stay on that device and browser.
- **`view`** and **`onViewChange`** let you keep them yourself, such as with the person's account so
  they follow them to other devices. A view is `{ density?, hidden?, widths? }`, with `hidden`
  the hidden columns' keys and `widths` each column's width in px, by key. With `view`, the table never reads or writes browser storage.
- **`defaultView`** is where the table starts when nothing is saved and `view` isn't given.
- **`viewMenu={false}`** leaves View out, such as for a short table with only a few columns, and
  **`viewText`** replaces its words: `view`, `density`, `comfortable`, `compact`, `columns`,
  `reset`, and `resize`, which names each column's resize handle from its label ("Resize Trail
  column").

## Column widths and pinned columns

Each column's heading has a handle on its end edge.

- **Drag it** to make the column wider or narrower. The first resize fixes every column at the width
  it has then, so only the one you drag changes; an empty column takes any room left over, and the
  table scrolls sideways when the columns don't fit.
- **With the keyboard**, Tab to the handle, after the heading's sort and filter buttons, and use the
  Left and Right arrows (16px a press). Enter, or a double-click, fits the column to its widest text
  and its heading. On a wrapped column, that fits its unwrapped text, up to 960px.
- A column is 80px to 960px wide; the first column is at least 120px. The checkbox and ⋯ columns keep
  their own widths.
- Widths are saved with the rest of the view, and a hidden column keeps its width for when it shows
  again. A column's **`width`** is where it starts.
- On touch screens there's no drag handle, since an edge is too small to drag with a finger: columns
  keep their saved or default widths, and a keyboard still resizes them. In a narrow window with a
  mouse the handle stays thin; it's the one control there without a 44px tap area.

When the table scrolls sideways, the checkboxes and the first column stay in place, so you always
know which row you're on. A line marks where they end. If the first column would take the pinned
area past 40% of the table's visible width, only the checkboxes stay.

## On phones

In a box 600px wide or narrower, whatever the window's width, the rows stack: each row is one button
with its name, a second line, a value at its end and an optional icon. The table picks the layout from
its own width before it first draws, and follows it as it changes; keyboard focus, sort, search,
filters, the page and the selection stay as they were. The stacked layout has search, sort and
filters, select mode, its own footers, and the states.

Give the table a width: let it fill a block, or give a flex or grid item a width (`flex: 1`, or a
`1fr` column with `minmax(0, 1fr)`). A box that sizes to its content takes its width from the table,
so the two layouts could take turns.

- **`stacked`** chooses what each row shows, by column key: `primary` (the first column unless set),
  `secondary` (a list, joined by " · "; the next two columns unless set), `trailing` (the first number
  column unless set) and `icon(row)`, a decorative icon. Set `trailing` to what people look for first, such as
  the status or an amount with its unit: a bare number doesn't say what it counts. Every column counts here, even one hidden in
  the View menu, and values use each column's `cell`. A key that isn't a column is skipped. The `primary` or
  `secondary` line wraps when a column it shows has `wrap: true`, and items align to the first line; `trailing`
  stays one line. Because `primary` is also the details sheet's sticky title, keep the row's short name in
  `primary` and put wrapped notes in `secondary`, or leave them for the details sheet.
- **`groupBy`** puts rows under headings by a column's key, such as a date or a status. A date column
  groups by day: Today, Yesterday, then the day, from a `Date`, a time in ms or an ISO date. Other
  columns group by their value; an empty value, or a date that can't be read, goes under Other. The
  table never reorders rows, so sort by that column on the server first: a heading shows again
  whenever the value changes. Groups show only while the table is sorted by that column, or not
  sorted; sorted by another, the rows show without headings. The group's column stays out of the
  default second line, since its heading says it. Screen readers hear each group as its own list, named by
  its heading, and the heading stays at the top of the box while its group scrolls.
- **A tap** on a row, or Enter on it, opens a details sheet (so does Space, when rows can't be
  selected): the row's name as its title, its value large, then every other column's label and value, in
  full. Focus starts on its title, not on an action, and goes back to the row when it closes. The row
  shows a focus ring then only for someone using a keyboard, so a tapped row never looks selected.
- **Its actions** are a list under one line, one full-width row each: Open first, when the row opens
  (`onRowOpen`, or a link to `rowHref`), then your `rowActions` in their order, with danger ones in the
  danger color. Give all of them an icon, or none; if only some have one, the labels still line up.
  With nothing to do there's no list and no line. **Close** runs the full width at the foot. It and
  the title stay in view while the rest scrolls. An action closes the sheet and runs once focus is back on the row, so an
  app's own confirmation opens from there. During a reload, Open and the actions pause; if the row goes,
  or the table widens, the sheet closes.
- **Sort and filters** are behind one button at the end of the search field, after its ×, with a
  badge counting the filters that are on. Its name says the count: "Filter and sort, 2 filters on".
  With no search field it stands alone above the rows. Without `onFiltersChange` it's named Sort and
  sorts only, since phones have no headings to tap. With `sortable={false}` and filters, it's named
  "Filter" and the sheet leaves out Sort. With `sortable={false}` and no filters, the button isn't
  shown; with no search or selection either, there's no toolbar above the rows.
- **Its sheet** opens on a first page, with focus on its title: Sort by, with the sort that's on (or
  None), then one row per shown column that filters, with its filter's summary (or Any). Each row opens
  its own page, with Back and the page's heading: Sort lists every column, then Ascending and
  Descending; a filter's page holds the same field, checklist, presets or range as its wide panel, with
  Clear while it's on. Nothing changes while you choose: **Apply**, on any page, closes the sheet and
  reports the new sort and filters at once, then the rows fade while they load. **Cancel**, Escape or a
  tap outside closes it and drops the changes. **Clear all** clears every filter, not the search or the
  sort. Typed text and ranges count at once on Back and Apply, and Enter in a field applies; a range
  that isn't valid keeps Apply from closing until it's fixed. A page taller than the screen scrolls between
  the title and the buttons.
- **Chips** under the search field show each filter that's on, such as "Region: Foothills". Tapping
  one removes that filter at once, and focus moves to the next chip, or back to the button.
- **Select mode** is how phones select, when the table has `selectionActions` or
  `onSelectionChange`. It starts with **Select**, after the search field (off while no rows show), or
  by holding a row for half a second, which selects that row; moving more than 8px or scrolling
  cancels the hold. Space on a row starts it too, from the keyboard. A square checkbox then shows at
  the start of each row, and a tap or Space ticks or unticks it; Enter still opens its details. Screen
  readers hear each row as a checkbox.
- **The bar** takes the place of search, the filter button and the chips, so search and filter first,
  then select. It holds a checkbox for the rows you can see (the same rules as the wide select-all),
  "Select all" or "3 selected", and at the end **✕**, which empties the selection and ends select mode.
  While rows are selected, **Actions ▾**, a menu of your `selectionActions`, shows right before ✕; with
  nothing selected it isn't there. In No results and during a reload it stays, turned off. When the count
  leaves no room, Actions becomes a ⋯ button, still named Actions. A tap outside the open menu only closes it, and never ticks a row. The bar is a toolbar:
  one Tab stop, with the arrow keys between its controls.
- **When it ends:** ✕ ends it. So does an empty selection that the person didn't make, such as yours
  after an action: clear `selected` after Delete or Save, and search comes back. If you leave the
  selection, select mode stays on. Unticking every row keeps it, and so does a new page with the
  pager, which clears the ticks so people can keep picking. The first load, No data and an error end
  it. A selection made in the wide layout, or set by you, shows in select mode when the table stacks;
  turning wide ends select mode and keeps the selection.
- **`stackedText`** replaces the stacked layout's words: `today`, `yesterday`, `day(date, thisYear)`,
  `other`, `open` and `close`.
- **Footers.** `footer="pager"` is a slim row on phones: the range ("11–20 of 60"), then round 44px
  Previous and Next, with no Rows per page (the page size stays as set). `footer="scroll"` scrolls
  as in the table. To pick one per layout, pass `footer={{ wide, phone }}`: `wide` is `"pager"` or
  `"scroll"`, and `phone` is `"pager"`, `"capsule"` or `"scroll"`. The capsule is a floating pill,
  ‹ 2 of 6 ›: it stays 12px above the foot of the page, or of the box that scrolls around the
  table, while the rows run past it, and rests below the last row at the end. Where a
  [`BottomNav`](bottom-nav.md) covers that foot, it stays 12px above the bar instead, and
  where a phone's home indicator does, 12px above its space. A [`Toast`](toast.md) keeps clear of the
  capsule. It doesn't know about a bar of your own. Every footer hides with placeholder rows, No data,
  No results and an error.
- **Which phone footer.**
  - **Capsule:** when the table is the page's main content and the last thing on it. The capsule
    floats over the page, so it looks like the page's own.
  - **Pager row:** when the table shares the page or has something below it. The row stays with its
    table, so it's clear what it pages.
- **Leave the right space under a table with a capsule,** so it stays in one place to the end of the
  list: 12px (`0.75rem`) and the height of whatever it floats above. With a `BottomNav` whose labels fit
  on one line, that's 77px and the phone's safe area; with no bar, 12px and the safe area. With more space
  the capsule moves up at the end by the difference. Use `rem`, as below, so it holds with larger text
  too:

  ```css
  @media (max-width: 760px) {
    .tasks-page {
      /* The bar, its 1px line, then the capsule's 12px. */
      padding-bottom: calc(4rem + 1px + 0.75rem + env(safe-area-inset-bottom));
    }
  }
  ```

- **Endless scroll suits skimming on a phone best**: people scroll anyway, and there are no small buttons to
  aim for. Pair it with a pager on wide screens, as in the example below. Where people look for one row or come
  back to a page, use the capsule or the pager row.
  Without `footer`, every row you pass shows in both layouts.
- **`onFooterChange`** is called when the layout switches and that changes how rows load, from
  pages to scroll or back, with `"pager"` or `"scroll"`. The table goes back to page 1 and to its
  top: set `loading`, set `page` to 1 if you keep it, and load the first page or the first rows.
  Until they come, the rows already there fade. The pager row and capsule page the same way as the
  wide pager, so a switch between them keeps the page and calls nothing. Until the table has
  measured its box, it counts as wide, so load your first rows for `wide`: if the box turns out
  narrow and the phone loads another way, `onFooterChange` asks for the phone's before anything
  shows.

  ```tsx
  <DataTable
    footer={{ wide: "pager", phone: "scroll" }}
    onFooterChange={(loading) => {
      setLoading(true);
      setPage(1);
      reload(loading); // the first page, or the first rows to scroll
    }}
  />
  ```

Rows are one Tab stop, as in the table: Up, Down, Home and End move between them, across groups.

## Long text

Text too long for its column ends in "…". Its full text shows in a tooltip when people rest the pointer
on it, when a row gets keyboard focus (for its first cut-off cell in view), or when people tap it in a row that
doesn't open. A scroll or a new window size hides it, and it's back once the mouse has rested on the text
again. One shows at a time. Screen readers already read the full text, so they skip the tooltip.

Columns with `wrap: true` wrap onto multiple lines instead of ending in "…". Unwrappable content inside a
wrapped cell, such as a long [`Badge`](badge.md), still ends in "…" and shows its tooltip.

## Loading, no data and errors

The table shows what's happening in place of its rows, under its headings. Every word in these states
is yours: the table has none of its own, apart from No results (see Search and filters), whose English
words you can replace.

- **`loading`** says rows are on their way.
  - With no rows yet, the table shows placeholder rows. Screen readers skip them and hear
    **`loadingLabel`** instead, such as "Loading trail reports".
  - With rows already there (after a sort or a new page), they fade and a thin bar slides along the
    top. The faded rows are paused: they don't open, and their links and ⋯ buttons do nothing until
    the new rows arrive. Focus stays where it was, the arrow keys still move between rows, and the
    headings still sort. Screen readers hear `loadingLabel`, the table is marked busy, and each ⋯ button
    says it's unavailable.
- **`empty`** is what the table says when there are no rows at all: a `title`, an optional `text` and
  an optional `action`, such as a button that adds the first one. It's required, because every table
  can be empty.
- **`error`** is set when the rows couldn't load: a `title`, an optional `text`, and `retryLabel` for
  the Try again button, which calls **`onRetry`**. Without `onRetry` there's no button. It takes the
  place of any rows. While you load again, keep `error` set until the new rows arrive, or clear the
  rows: either way the table shows placeholder rows, not old ones.

Screen readers hear the No data and error titles when they show. If what had focus goes away, such as
Try again once it's pressed, focus moves to the table itself or its rows, not back to the top of the
page.

## Rules

1. **The server sorts.** Pass the rows in the order asked for; the table only marks the heading.
2. **One line per cell by default.** Long text is cut off, not wrapped, so rows stay the same height. Use
   `wrap: true` on a column only when people need to read long text in place without opening the row.
3. **Name the table.** `label` is what screen readers call it, such as "Trail reports".
4. **Keep the ⋯ menu short.** A row's few actions go there; actions on many rows go in
   `selectionActions`.
5. **Say what's loading, and what's missing.** "Loading trail reports" and "No trail reports yet", not
   "Loading" and "No data".
6. **The server searches and filters.** Fetch the matching rows for each change, and pass each
   checklist's counts.
7. **Pass the total.** "1–10 of 60" and "Showing 50 of 240" need the number of matching rows on the
   server.
8. **Group what the server sorted.** Pass rows sorted by the `groupBy` column, so each heading shows
   once.
9. **Act on what people see.** An action gets only the selected rows that are shown; clear the selection
   with `selected` once it's done.
