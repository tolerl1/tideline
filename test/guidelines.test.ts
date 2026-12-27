// The color guideline documents the same rules and contrast pairs the token tests enforce.
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { readRules, rulesIn, type Rule } from "./css.js";
import { CONTRAST_PAIRS } from "./token-names.js";

const guide = readFileSync(
  join(import.meta.dirname, "..", "docs", "guidelines", "color.md"),
  "utf8",
);

describe("docs/guidelines/color.md", () => {
  it("lists exactly the contrast pairs the browser test checks", () => {
    const rows = [
      ...guide.matchAll(/^\|\s*`--([\w-]+)`\s*\|\s*`--([\w-]+)`\s*\|\s*([\d.]+):1\s*\|$/gm),
    ].map(([, fg, bg, minimum]) => `${fg} on ${bg} at ${minimum}`);
    expect(rows).toEqual(CONTRAST_PAIRS.map(([fg, bg, minimum]) => `${fg} on ${bg} at ${minimum}`));
  });

  it("explains accent, accent-text, on-accent and every status color", () => {
    const tokens = ["accent", "accent-soft", "accent-text", "on-accent", "positive", "warning"];
    const missing = [...tokens, "danger", "info", "info-text"].filter(
      (token) => !guide.includes(`| \`--${token}\``) && !guide.includes(`\`--${token}\` /`),
    );
    expect(missing).toEqual([]);
  });

  it("says selected means the ink inversion, not the accent", () => {
    expect(guide).toContain(
      "Selected means the ink inversion: a `--foreground` fill with `--card` text",
    );
    expect(guide).not.toMatch(/selected (chip|indicators|item)/);
  });

  it("states the hover and pressed rules", () => {
    expect(guide).toContain("**Hover shows only where the device can hover.**");
    expect(guide).toContain("**Every control with a hover look has a pressed look.**");
    expect(guide).toContain("`--pressed`");
  });

  it("states the two text rules", () => {
    expect(guide).toContain("**Text uses `--accent-text`, never `--accent`.**");
    expect(guide).toContain("**Status text appears on cards, except error text.**");
  });
});

describe("the color guideline on meters and toned rows", () => {
  it("says meter fills are ink and turn --warning over the limit, not the accent", () => {
    expect(guide).toContain(
      "A meter's fill is ink (`--foreground`) on a `--border` track, not the accent",
    );
    expect(guide).toContain("Over its limit the bar is full and the fill turns `--warning`.");
    expect(guide).not.toContain("meter fills");
  });

  it("puts status-toned list rows on cards", () => {
    expect(guide).toContain(
      "A list row with a status-toned value (`trailingTone`) sits on a card for the same reason.",
    );
  });
});

/** A guideline's Markdown, by file name. */
function read(name: string): string {
  return readFileSync(join(import.meta.dirname, "..", "docs", "guidelines", `${name}.md`), "utf8");
}

describe("the card, list and meter guidelines", () => {
  it("explain how a card's title names its region", () => {
    const card = read("card");
    expect(card).toContain("renders a heading and names the card's region");
    expect(card).toContain("`headingLevel`");
  });

  it("keep status-toned rows on cards and never rely on color alone", () => {
    const list = read("list");
    expect(list).toContain("**Toned rows go on cards.**");
    expect(list).toContain("**Color is never the only signal.**");
  });

  it("require a meter's name and spoken value, and explain over the limit", () => {
    const meter = read("meter");
    for (const phrase of ["`label`", "`aria-labelledby`", "`valueText`", "## Over the limit"]) {
      expect(meter).toContain(phrase);
    }
  });
});

describe("the sheet and toast guidelines", () => {
  it("cover the backdrop and the toast's ink bar in the color guideline", () => {
    expect(guide).toContain("A sheet's backdrop is `--overlay`");
    expect(guide).toContain("A toast is an ink bar: a `--foreground` fill with `--card` text");
  });

  it("explain Input's icon and button, and who writes the button's name", () => {
    const input = read("input");
    expect(input).toContain("**`icon`** is decorative");
    expect(input).toContain("**`label` is the button's whole name**");
    expect(input).toContain("the field stays as tall as any other");
  });

  it("explain date and time fields: what an iPhone shows, its words, and how to pass the value", () => {
    const input = read("input");
    for (const phrase of [
      "## Dates and times",
      "**On an iPhone or iPad the browser's field is blank while empty**",
      "**`placeholder` replaces those words**",
      '"Choose a date", "Choose a time", "Choose a date and time"',
      "Screen\n  readers never hear them or the icon",
      "**An iPhone fills in today's date** as soon as the picker opens on an empty field",
      "**The iPhone's picker has a Reset button, which empties a field you control**",
      "a field with `defaultValue` goes back to that default instead",
      "**Don't read a controlled field's `value` attribute or `defaultValue`.**",
      "A form's own reset is unchanged",
      "**Pass the value through `value` or `defaultValue`.**",
      "Some form libraries do that when they load\n  or reset a form",
      "**Size and place it through its `Field` or a parent.**",
      "**Keep the `type`.**",
      "**With an `end` button** the field shows no icon of its own",
    ]) {
      expect(input).toContain(phrase);
    }
    // The page for agents sends a date or time question there.
    expect(read("../agent-guide")).toContain('"Dates and times" in [Input](guidelines/input.md)');
  });

  it("say a sheet's buttons sit 20px below its content, as the sheets have it (D-553)", () => {
    const sheet = read("sheet").replaceAll(/\s+/g, " ");
    expect(sheet).toContain("8px apart, and 20px (`--space-5`) below the content");
    expect(sheet).toContain("buttons that wrap or stack stay 8px from each other");
    expect(read("picker-sheet").replaceAll(/\s+/g, " ")).toContain(
      "Its buttons sit 20px below its content",
    );
    const row = /^\| `--space-5`\s*\| 20px\s*\| (.+?)\s*\|$/m.exec(read("spacing"))?.[1] ?? "";
    expect(row).toContain("a sheet's content and its buttons");
    // One rule for every sheet: 4px outside the buttons' fill, and the rest inside it.
    const css = componentCss("sheet/sheet.css");
    expect(css).toContain("margin-block: 0.25rem calc(-1 * var(--tl-sheet-bottom));");
    expect(css).toContain("padding-block: calc(var(--space-5) - 0.25rem) var(--tl-sheet-bottom);");
    expect(css.match(/--space-5/g)).toHaveLength(1);
  });

  it("say what stays in view in a long sheet, and what happens in a short window (D-604 to D-608)", () => {
    const flatten = (name: string): string => read(name).replaceAll(/\s+/g, " ");
    const sheet = flatten("sheet");
    for (const words of [
      "The title and the buttons stay in view, and everything between them scrolls, the description included.",
      "**It opens at the top,**",
      "less than 6rem (96px) would be left for the content",
      "If that isn't enough, so do the buttons.",
      "**A phone's keyboard** can cover the buttons",
      "**Without `actions`** only the title stays.",
    ]) {
      expect(sheet).toContain(words);
    }
    expect(
      readFileSync(new URL("../src/components/sheet/room.ts", import.meta.url), "utf8"),
    ).toContain("const LEAST = 6;");
    expect(flatten("picker-sheet")).toContain("the title, Cancel and Apply stay in view");
    const table = flatten("data-table");
    expect(table).toContain("It and the title stay in view while the rest scrolls.");
    expect(table).toContain("scrolls between the title and the buttons.");
  });

  it("explain who closes a sheet and how the picker applies a choice", () => {
    const sheet = read("sheet");
    expect(sheet).toContain("**The app owns `open`.**");
    expect(sheet).toContain("**Toasts wait for the sheet.**");
    expect(sheet).toContain('`placement="end"` puts the sheet at the end edge');
    expect(sheet).toContain('named "Close", or `closeLabel`');
    expect(sheet).toContain("never on the ×");
    expect(sheet).toContain("Focus starts on the title");
    // The code for another starting place, and React's near namesake (D-444).
    expect(sheet).toContain('field?.setAttribute("autofocus", "")');
    expect(sheet).toContain("<Input ref={startHere} />");
    expect(sheet).toContain("**React's `autoFocus` doesn't work here.**");
    const picker = read("picker-sheet");
    expect(picker).toContain("**Pressing a chip only marks it.**");
    expect(picker).toContain("Open it from a [`PickerChip`](picker-chip.md)");
    expect(picker).toContain('`aria-haspopup="dialog"`');
  });

  it("document the toast's offset, countdown and action", () => {
    const toast = read("toast");
    for (const phrase of [
      "`--tl-toast-offset`",
      "20px unless set",
      "a toast only moves up",
      "while a finger or the mouse is",
      "The count pauses",
      "`onAction`",
    ]) {
      expect(toast).toContain(phrase);
    }
  });
});

describe("the navigation guideline", () => {
  const nav = read("nav");

  it("explains groups, the current page, router links, icons and focus", () => {
    for (const phrase of [
      "**Give both parts the same `groups`,**",
      "**The app says which page is current.**",
      "**On a sub-page, pass its parent.**",
      "unless you pass `renderLink`",
      "**Move focus to the new page.**",
      "Use [`Icon`](icon.md),",
    ]) {
      expect(nav).toContain(phrase);
    }
    // The title that takes focus, and its CSS (D-471).
    expect(nav.replaceAll(/\s+/g, " ")).toContain('Give the heading `tabindex="-1"`');
    expect(nav).toMatch(/h1\[tabindex="-1"\]:focus \{\s+outline: none;/);
    expect(read("bottom-nav")).toContain("**At most four `items` beside More,**");
  });

  it("has a layout that keeps the page clear of the bar", () => {
    expect(nav).toContain("calc(120px + env(safe-area-inset-bottom))");
    expect(nav).toContain("align-items: start;");
  });

  it("has a layout that keeps the page clear of the safe areas, as the Sidebar story does (D-477)", () => {
    const root = join(import.meta.dirname, "..");
    // The example has the same padding (D-489).
    const files = ["stories/components/sidebar.stories.tsx", "examples/basic/src/styles.css"];
    for (const text of [nav, ...files.map((file) => readFileSync(join(root, file), "utf8"))]) {
      const css = text.replaceAll(/\s+/g, " ");
      expect(css).toContain(
        "padding: calc(var(--space-5) + env(safe-area-inset-top)) " +
          "max(var(--space-4), env(safe-area-inset-right)) " +
          "calc(120px + env(safe-area-inset-bottom)) max(var(--space-4), env(safe-area-inset-left));",
      );
      expect(css).toContain("padding-bottom: calc(var(--space-5) + env(safe-area-inset-bottom));");
    }
    // They're all 0 without it.
    expect(nav.slice(nav.indexOf("## Page layout"))).toContain("`viewport-fit=cover`");
  });

  it("is covered by the color and toast guidelines", () => {
    expect(guide).toContain(
      "The current page in the sidebar and the More sheet is the ink inversion",
    );
    expect(guide).toContain("its current tab is `--accent-text` with a short line");
    expect(read("toast")).toContain("to 96px while it's showing");
  });
});

describe("the data table guideline", () => {
  const table = read("data-table").replaceAll(/\s+/g, " ");

  it("says when to use each phone footer (D-470)", () => {
    expect(table).toContain(
      "**Capsule:** when the table is the page's main content and the last thing on it.",
    );
    expect(table).toContain(
      "**Pager row:** when the table shares the page or has something below it.",
    );
  });

  it("says how much space keeps the capsule in place, as the example does (D-469)", () => {
    const space = "padding-bottom: calc(4rem + 1px + 0.75rem + env(safe-area-inset-bottom));";
    expect(table).toContain("**Leave the right space under a table with a capsule,**");
    expect(table).toContain(space);
    const example = join(import.meta.dirname, "..", "examples", "basic", "src", "styles.css");
    expect(readFileSync(example, "utf8")).toContain(space);
  });
});

describe("the polish pass in the guidelines", () => {
  it.each([
    ["button", ["A border with no fill.", "Always underlined.", "**Open:**"]],
    ["card", ["with 8px below it, with or without actions"]],
    ["picker-chip", ["**Open:** pass `expanded`"]],
    ["choice-chip", ["doesn't fit wraps"]],
    ["list", ["it has a thin underline", "its tap area is at"]],
    ["meter", ["with no limit, nothing is over"]],
    ["toast", ["16px of side padding"]],
    ["color", ["## High-contrast mode", "`Highlight` with"]],
  ])("%s.md says what changed", (name, phrases) => {
    const text = read(name).replaceAll(/\s+/g, " ");
    for (const phrase of phrases) {
      expect(text).toContain(phrase);
    }
  });
});

describe("the picker chip guideline", () => {
  const chip = read("picker-chip").replaceAll(/\s+/g, " ");

  it("opens by saying it shows a value and opens whatever the app connects", () => {
    expect(chip).toMatch(
      /^# PickerChip A picker chip shows a choice's value and opens whatever the app connects, usually a \[`PickerSheet`\]\(picker-sheet\.md\)\./,
    );
  });

  it("says to set aria-haspopup when it opens something else", () => {
    expect(chip).toContain("**If it doesn't open a sheet,** set `aria-haspopup`");
    expect(chip).toContain("`dialog` unless you set it");
  });
});

describe("the choosing guideline", () => {
  const text = read("choosing");

  it("has one table, with a linked row for every control", () => {
    const rows = [...text.matchAll(/^\| \[`(\w+)`\]\(([\w-]+\.md)\) +\| \S.* \|$/gm)].map(
      ([, name, link]) => `${name} ${link}`,
    );
    expect(rows).toEqual([
      "Input input.md",
      "Textarea textarea.md",
      "Checkbox checkbox.md",
      "Switch switch.md",
      "RadioGroup radio-group.md",
      "Select select.md",
      "SegmentedControl segmented-control.md",
      "ChoiceChip choice-chip.md",
      "ChoiceChipGroup choice-chip.md",
      "PickerChip picker-chip.md",
      "PickerSheet picker-sheet.md",
      "Calendar calendar.md",
      "DateField date-field.md",
      "Menu menu.md",
    ]);
    expect(text.match(/^\| -+/gm)).toHaveLength(1);
  });

  it("says when to use tabs, a menu or a badge instead", () => {
    for (const phrase of [
      "**Choices that each show different content:** [`Tabs`](tabs.md)",
      "**A list of actions, not a value:** [`Menu`](menu.md)",
      "[`Popover`](popover.md)",
      "**Information, not a control:** [`Badge`](badge.md)",
    ]) {
      expect(text).toContain(phrase);
    }
  });

  it("sends many records to DataTable and a few to List (D-213, D-411)", () => {
    const oneLine = text.replaceAll(/\s+/g, " ");
    expect(oneLine).toContain(
      "**Many records to sort, compare and open,** such as reports or files: a [`DataTable`](data-table.md).",
    );
    expect(oneLine).toContain(
      "For a handful of items in a card, with nothing to sort, search or select, a simple [`List`](list.md) is enough.",
    );
  });

  it("replaces the tables in the other three", () => {
    // Form fields keeps its Settings rows table, with Checkbox and Switch.
    for (const other of ["inputs", "selection", "chips"]) {
      expect(read(other)).not.toMatch(/^#+ Choosing/m);
      expect(read(other)).not.toMatch(/^\| \[?`(Input|Textarea|Select|RadioGroup|\w*Chip|Badge)`/m);
    }
  });
});

describe("the choice chip guideline", () => {
  it("covers one chip and a group, with all of the group's advice", () => {
    const text = read("choice-chip").replaceAll(/\s+/g, " ");
    for (const phrase of [
      "A `ChoiceChipGroup` shows a set of them and lets people pick one.",
      "so the chip grows taller, in a group too",
      "**It suits a sheet or panel,** where there's room for big targets.",
      "use a [`PickerSheet`](picker-sheet.md), which has the group built in",
      "<ChoiceChipGroup legend=",
      "For a group's legend, options and default,",
    ]) {
      expect(text).toContain(phrase);
    }
  });
});

describe("the checkbox, radio group and switch guideline", () => {
  it("says a switch applies at once", () => {
    expect(read("switch")).toContain("**It applies at once,**");
  });

  it("matches the color guideline on the accent", () => {
    expect(read("selection")).toContain("an `--accent` fill with an `--on-accent` tick");
    expect(guide).toContain("**Checkboxes, radios and switches:**");
  });
});

describe("the alert, empty state and skeleton guidelines", () => {
  it("show loading, failed, empty and loaded as one example", () => {
    const skeleton = read("skeleton");
    for (const part of ["<Loading", "<Skeleton", "<Alert", "<EmptyState"]) {
      expect(skeleton).toContain(part);
    }
    expect(skeleton).toContain("loading, failed, empty and loaded");
  });

  it("keep Loading's advice on Skeleton's page", () => {
    const skeleton = read("skeleton").replaceAll(/\s+/g, " ");
    for (const phrase of [
      "Show it with `Loading`,",
      "**Keep `Loading` on the page** before, during and after loading",
      '"Loading messages", not "Loading". It isn\'t shown.',
      "Nothing in it takes focus.",
      "**One `Loading` per area.**",
      "**Only for a first load.**",
      "**For a button's own work, change the button:**",
    ]) {
      expect(skeleton).toContain(phrase);
    }
    for (const other of ["empty-state", "stat"]) {
      expect(read(other)).toContain("[`Loading`](skeleton.md)");
    }
  });

  it("describe the empty state's icon, and when to use it", () => {
    const empty = read("empty-state").replaceAll(/\s+/g, " ");
    for (const phrase of [
      "**`icon`** is optional: a decorative [`Icon`](icon.md) above the title",
      "Screen readers skip it, so the title must say it all.",
      "A `DataTable` shows its own error in place of its rows.",
    ]) {
      expect(empty).toContain(phrase);
    }
  });

  it("explain the alert's own tint in the color guideline", () => {
    expect(guide).toContain("An alert has its own tint:");
  });
});

describe("the tabs guideline", () => {
  it("says when to use tabs, a segmented control or the navigation", () => {
    const tabs = read("tabs");
    for (const phrase of ["| `Tabs` ", "| `SegmentedControl` ", "| `Sidebar` / `BottomNav` "]) {
      expect(tabs).toContain(phrase);
    }
    for (const other of ["choosing", "nav", "color"]) {
      expect(read(other)).toContain("](tabs.md)");
    }
  });

  it("says every panel renders from the start", () => {
    expect(read("tabs")).toContain("## Every panel renders from the start");
  });
});

describe("the tooltip guideline", () => {
  it("is linked from the parts that need one", () => {
    for (const other of ["button", "menu", "icon", "color"]) {
      expect(read(other)).toContain("](tooltip.md)");
    }
  });

  it("says it isn't on touch screens, so it never stands alone", () => {
    const tooltip = read("tooltip");
    for (const phrase of [
      "never appears on a tap or a long press",
      "**An icon-only button still needs its own `aria-label`.**",
      "**Never put anything essential in a tooltip,**",
    ]) {
      expect(tooltip).toContain(phrase);
    }
  });
});

describe("the data table guideline", () => {
  const text = read("data-table").replaceAll(/\s+/g, " ");

  it("asks apps to give the table a width, since it picks its layout from it (D-410)", () => {
    expect(text).toContain("Give the table a width");
    expect(text).toContain("A box that sizes to its content takes its width from the table");
  });

  it("says when to use a table or a list, and is linked from List", () => {
    for (const phrase of ["| `DataTable` ", "| [`List`](list.md) "]) {
      expect(read("data-table")).toContain(phrase);
    }
    expect(read("list")).toContain("](data-table.md)");
  });

  it("explains the server's sort, the keys, the table's role and the hint", () => {
    for (const phrase of [
      "The table never reorders rows itself",
      "**Up and Down** move between rows",
      "It's a plain table whose rows can take focus, not a grid",
      "Up and Down move between rows.\" It's read when people Tab to the rows",
      "**`rowKeysHint`**",
      "There's no right-click menu",
      "One shows at a time",
      "Every word in these states is yours: the table has none of its own, apart from No results",
      "The faded rows are paused",
      "Focus stays where it was, the arrow keys still move between rows",
      "**`loadingLabel`**",
      "the Try again button, which calls **`onRetry`**",
      "either way the table shows placeholder rows, not old ones",
      "focus moves to the table itself or its rows",
    ]) {
      expect(text).toContain(phrase);
    }
  });

  it("explains the pager: the server pages, the total, the last page and the words", () => {
    for (const phrase of [
      '**`footer="pager"`**',
      "the table never slices `rows`",
      "**`total`** is how many rows match on the server",
      "A new size goes back to page 1",
      "the table asks for the last page",
      "**`footerText`** replaces any of the pager's words",
      "With placeholder rows, No data or an error, it hides.",
    ]) {
      expect(text).toContain(phrase);
    }
  });

  it("explains search and filters: the props, their shape, page 1, No results and the words", () => {
    for (const phrase of [
      "**`searchLabel`** adds a search field above the table",
      "once typing pauses for 300ms, or at once on Enter",
      "Pass **`search`** to keep it yourself",
      "**`onFiltersChange`** gives each column a filter button",
      "Set **`filter: false`** on a column",
      '`{ contains: "gorge" }`',
      '`{ values: ["open", "muddy"] }`',
      "**`options`** are an `options` column's choices: `{ value, label?, count? }`",
      "goes back to page 1 with the pager, and to the top with endless scroll",
      "so it doesn't rely on color alone",
      "the table says **No results**, with a Clear filters button",
      "**`noResults`** replaces its `title`, `text` and `clearLabel`",
      "`containsPlaceholder`, `searchOptions`, `noMatches` and `clearFilter`",
    ]) {
      expect(text).toContain(phrase);
    }
  });

  it("explains date and number filters: presets, ranges, the server's time zone and the words", () => {
    for (const phrase of [
      '`{ preset: "last7" }`, `"last14"` or `"month"`',
      'works out what "the last 7 days" and',
      "in its own time zone",
      // Past and future columns, and custom dates (D-525 to D-534).
      '- **`dates`** says which way a `date` column\'s dates mostly lie: `"past"`',
      "A future column starts soonest first",
      "Any time, Next 7 days, Next 30 days, Custom dates",
      "Any time, Last 7 days, Last 30 days, Custom dates",
      '`{ preset: "next7" }`, `"next30"`',
      "Count today as one of the days",
      '{ preset: "custom", from: "2026-12-28", to: "2027-01-31" }',
      "Both days are in the range, and an empty field is left out",
      "a From after To shows a short message and applies nothing until it's fixed",
      // On a computer they're DateFields, with the app's language and today (D-592 to D-597).
      "a typed one on Enter or on leaving the field, never while it's being typed",
      "neither field applies anything until it's put right",
      "**set it if your app isn't in US English**",
      "A phone's or tablet's own date field follows the device instead",
      "ignore a day that isn't real, and keep no rows for a preset it doesn't know",
      "`datesBetween`, `datesFrom` and `datesUntil`",
      // What iPhones do with a date field (D-538 to D-543).
      "`datePlaceholder` (what an empty one says), `dateField` (any of",
      'each field says "Choose a date"',
      "An iPhone also fills in today's date as soon as its picker",
      "`fromAfterTo` and `dateIncomplete`",
      "its fourth argument is the column's `dates`",
      "`{ min: 2, max: 8 }`, with an end left out for no limit, and 0 counting as a value",
      "shows a short message and applies nothing until it's fixed",
      "`datePresets`",
      "`notANumber` and `minAboveMax`",
    ]) {
      expect(text).toContain(phrase);
    }
    expect(text).not.toContain("Date and number filters come later");
    // A filter can look ahead now, so there's no reason to turn it off for dates that do (D-526).
    expect(text).not.toContain("only look back");
    expect(text).not.toContain("mostly ahead, such as when a loan is due");
  });

  it("explains endless scroll: asking for more, the total, the height, failures and the words", () => {
    for (const phrase of [
      '**`footer="scroll"`**',
      "**`onLoadMore`** gets `{ offset, limit }`",
      "Keep `loading` off for this",
      "without it, the table never asks for more",
      "**`loadMoreSize`**",
      "**`maxHeight`** is the box's greatest height",
      "**Return a promise** from `onLoadMore`",
      "When it ends, the box scrolls back to its top.",
      "`loadMoreFailed`; and `tryAgain`",
      "The table's box has the card fill on any surface",
    ]) {
      expect(text).toContain(phrase);
    }
  });

  it("explains the phone's filter button, sheet and chips", () => {
    for (const phrase of [
      "**Sort and filters** are behind one button at the end of the search field",
      '"Filter and sort, 2 filters on"',
      "Without `onFiltersChange` it's named Sort",
      "**Its actions** are a list under one line",
      "**Close** runs the full width at the foot",
      "**Its sheet** opens on a first page",
      "**Apply**, on any page, closes the sheet",
      "**Cancel**, Escape or a tap outside closes it and drops the changes",
      "**Clear all** clears every filter, not the search or the sort",
      "**Chips** under the search field",
      "shows right before ✕; with",
      "In No results and during a reload it stays, turned off.",
      "`filtersOn` (a function of the count)",
    ]) {
      expect(text).toContain(phrase);
    }
  });
});

describe("the popover guideline", () => {
  const text = read("popover").replaceAll(/\s+/g, " ");

  it("is linked from the parts people might use instead", () => {
    for (const other of ["menu", "sheet", "choosing"]) {
      expect(read(other)).toContain("](popover.md)");
    }
  });

  it("explains focus, closing, close(), place and older browsers", () => {
    for (const phrase of [
      "moves focus to the panel's first control",
      "the first Escape closes the menu and the second the panel",
      "Focus goes where the click put it",
      "Tab past the last closes the panel and moves on",
      "`close` puts focus back on the button",
      "Disabling an open popover closes it",
      "in right-to-left text it lines up with the button's right edge",
      "needs Safari 26, Chrome or Edge 131, or Firefox 147",
      "opens along the foot of the screen",
      "https://webkit.org/b/267688",
    ]) {
      expect(text).toContain(phrase);
    }
  });
});

describe("the pop-ups' outline (D-599)", () => {
  it("is --popover-border in every guideline that describes it", () => {
    const says: Record<string, string> = {
      popover: "with a 1px `--popover-border` edge",
      menu: "a `--popover` fill with a 1px `--popover-border` edge",
      calendar: "a soft `--popover-border` line on the `--popover` surface",
      charts: "a `--popover` fill, a `--popover-border` line",
      color: "a `--popover` fill and a 1px `--popover-border` outline",
    };
    for (const [name, phrase] of Object.entries(says)) {
      expect(read(name).replaceAll(/\s+/g, " ")).toContain(phrase);
    }
  });

  it("has no 3:1 minimum, and color.md says why", () => {
    const color = read("color").replaceAll(/\s+/g, " ");
    expect(color).toContain(
      "It has no 3:1 minimum, because the edge isn't what tells people a pop-up is there: its fill, shadow and content do.",
    );
    expect(CONTRAST_PAIRS.flatMap(([a, b]) => [a, b])).not.toContain("popover-border");
  });
});

describe("the menu and button guidelines", () => {
  it("say when to use a menu, a picker, a select or buttons", () => {
    const menu = read("menu");
    for (const phrase of [
      "| `Menu` ",
      "| `PickerChip` and `PickerSheet` ",
      "| `Select` ",
      "| `Button` ",
    ]) {
      expect(menu).toContain(phrase);
    }
    for (const other of ["button", "choosing", "color"]) {
      expect(read(other)).toContain("](menu.md)");
    }
  });

  it("describe the outline border in both modes", () => {
    expect(read("button").replaceAll(/\s+/g, " ")).toContain(
      "**Outline border:** `--input` in light mode and the stronger `--muted-foreground` in dark mode",
    );
  });
});

describe("the stat tile guideline", () => {
  const stat = read("stat").replaceAll(/\s+/g, " ");

  it("says when to use a stat tile, a meter, a list row or a card", () => {
    for (const phrase of ["| `StatTile` ", "| `Meter` ", "| `ListRow` ", "| `Card` "]) {
      expect(stat).toContain(phrase);
    }
    for (const other of ["meter", "card", "color"]) {
      expect(read(other)).toContain("](stat.md)");
    }
  });

  it("says how to use a trend", () => {
    expect(stat).toContain("**Direction and tone are separate.**");
    expect(stat).toContain("more errors is `up` and `negative`");
    expect(stat).toContain("**The label or note says whether a change is good or bad.**");
    expect(stat).toContain("**No plus or minus sign in a trend's value.**");
  });
});

describe("the guidelines match their components", () => {
  it.each([
    [
      "button",
      [
        "`primary` and `accent` fade toward the surface",
        "**Ghost in dark mode:** its hover and open fill is half as strong",
      ],
    ],
    ["button", ["**Hover:** `primary` and `accent` fade a little"]],
    ["chips", ["ink fades toward the surface"]],
    ["choice-chip", ["`pressed`", "`onPressedChange`"]],
    ["nav", ["fades its ink toward the surface"]],
    ["selection", ["accent fades toward the surface"]],
    ["inputs", ["`Input` and `Textarea` show it on a click or tap too"]],
    ["skeleton", ["Set `shape`", "96px tall unless you do"]],
    ["menu", ["`disabled` on `Menu` disables its button", "almost as tall as the screen"]],
    ["tooltip", ["`start` and `end` try above, then below", "or when `text` is empty"]],
    [
      "color",
      ["Also the fill of form controls.", "meter tracks and skeletons", "pressed controls use"],
    ],
  ])("%s.md says what the component does", (name, phrases) => {
    const text = read(name).replaceAll(/\s+/g, " ");
    for (const phrase of phrases) {
      expect(text).toContain(phrase);
    }
    expect(text).not.toMatch(/lightens?\b|input backgrounds, tracks/);
  });

  it("menu.md and tooltip.md say what older browsers do", () => {
    const [menu = "", tooltip = ""] = ["menu", "tooltip"].map((name) =>
      read(name).replaceAll(/\s+/g, " "),
    );
    for (const text of [menu, tooltip]) {
      expect(text).toContain("needs Safari 26, Chrome or Edge 131, or Firefox 147");
    }
    expect(menu).toContain("opens along the foot of the screen");
    expect(menu).toContain("before iOS 18.3, a tap outside an open menu doesn't close it");
    expect(menu).toContain("https://webkit.org/b/267688");
    expect(tooltip).toContain("closes when the page scrolls");
  });
});

/** A guideline's text before its first example. */
const opening = (name: string): string =>
  (read(name).split("```")[0] ?? "").replaceAll(/\s+/g, " ");

describe("the form layout guidelines", () => {
  it("open with how FieldSet and FieldGroup differ, and link to each other", () => {
    expect(opening("field-set")).toContain("names a group of fields with a legend");
    expect(opening("field-set")).toContain(
      "[`FieldGroup`](field-group.md) only handles the spacing",
    );
    expect(opening("field-group")).toContain("only handles spacing");
    expect(opening("field-group")).toContain(
      "To name a group with a legend, use a [`FieldSet`](field-set.md).",
    );
  });

  it("share their advice, linked from each part's page", () => {
    const shared = read("inputs");
    expect(shared).toContain("## Laying out a form");
    for (const part of ["field-set", "field-group", "field-separator"]) {
      expect(shared).toContain(`](${part}.md)`);
      expect(read(part).replaceAll(/\s+/g, " ")).toContain(
        'see "Laying out a form" in [Form fields](inputs.md)',
      );
    }
    for (const phrase of [
      "**One visible heading per group.**",
      "`legendHidden`",
      "**Mark what must be filled in.**",
      "**Put the error where the problem is.**",
      "Keep their labels to a word or two",
    ]) {
      expect(shared).toContain(phrase);
    }
  });

  it('send "check at least one" lists to FieldSet', () => {
    expect(read("checkbox").replaceAll(/\s+/g, " ")).toContain(
      '"check at least one" list, put the boxes in a [`FieldSet`](field-set.md)',
    );
  });
});

describe("the settings rows guidelines", () => {
  it("say which row to use, and link to the advice from each part", () => {
    const shared = read("inputs");
    expect(shared).toContain("## Settings rows");
    expect(shared).toContain("On or off, applied the moment it's pressed.");
    expect(shared).toContain("On or off, saved later with a Save button.");
    expect(shared).toContain('`orientation="horizontal"`');
    for (const part of ["switch", "checkbox", "field"]) {
      expect(read(part).replaceAll(/\s+/g, " ")).toContain(
        '"Settings rows" in [Form fields](inputs.md)',
      );
    }
  });

  it("say that a FieldGroup spaces its FieldSets", () => {
    expect(read("inputs")).toContain("32px around each `FieldSet`");
    expect(read("inputs")).not.toContain("--space-8");
  });
});

describe("the table patterns guideline (F16b)", () => {
  it("is linked from DataTable's, and shows both stories on its own page", () => {
    expect(read("data-table").replaceAll(/\s+/g, " ")).toContain(
      "[Table patterns](table-patterns.md)",
    );
    const page = readFileSync(
      join(import.meta.dirname, "..", "stories", "guidelines", "table-patterns.mdx"),
      "utf8",
    );
    expect(page).toContain('<Meta title="Guidelines/Table patterns" />');
    expect(page).toContain("DataTableStories.DeleteWithUndo");
    expect(page).toContain("DataTableStories.BulkEdit");
    const table = readFileSync(
      join(import.meta.dirname, "..", "stories", "components", "data-table.mdx"),
      "utf8",
    );
    expect(table).toContain("DataTableStories.DeleteWithUndo");
    expect(table).toContain("DataTableStories.BulkEdit");
  });

  it("covers the confirmation, Undo, Mixed, the hint and the focus order", () => {
    const patterns = read("table-patterns");
    for (const words of [
      'role="alertdialog"',
      "Cancel is focused",
      "Close it first, then remove the rows.",
      "Undo",
      '"Mixed"',
      "Only the fields you change are saved.",
      "Nothing changed",
    ]) {
      expect(patterns).toContain(words);
    }
  });
});

/** A guideline's text, with line breaks as spaces. */
function flat(name: string): string {
  return read(name).replaceAll(/\s+/g, " ");
}

describe("the guidelines agree with each other (D-487)", () => {
  it("put a failed save in an Alert, never a toast", () => {
    expect(flat("switch")).toMatch(/If saving fails, set it back and say so in an \[`Alert`\]/);
    expect(flat("toast")).toContain("**No errors in toasts.**");
    expect(flat("table-patterns")).toContain("say so in an [`Alert`](alert.md), not a toast");
  });

  it("keep danger for what deletes or removes something, with or without Undo (D-493)", () => {
    expect(flat("button")).toContain(
      "Actions that delete or remove something, even with Undo after.",
    );
    expect(flat("menu")).toContain("is for actions that delete or remove something.");
    for (const name of ["button", "menu", "color"]) {
      expect(flat(name)).not.toMatch(/can't be undone/);
    }
  });

  it("use lg for a sheet's buttons", () => {
    expect(flat("button")).toContain("`lg` for a [sheet's](sheet.md) buttons");
    expect(flat("sheet")).toContain('both `size="lg"`');
  });

  it("link to another page from a card, rather than using a button", () => {
    expect(flat("card")).toContain('actions={<a href="/files">See all</a>}');
    expect(flat("card")).not.toMatch(/<Button[^>]*>See all/);
  });

  it("list every exception to the ink selection in one place", () => {
    const [, selection = ""] = read("color").split("\n## Selection\n");
    const [list = ""] = selection.split("\n## ");
    for (const part of ["Checkboxes", "menu's items", "Tabs", "bottom bar", "selected row"]) {
      expect(list).toMatch(new RegExp(`^- \\*\\*[^*]*${part}`, "m"));
    }
    expect(flat("color")).not.toMatch(/The one exception|the current list row/);
  });

  it("let a drawer hold one edit form for several records", () => {
    expect(flat("sheet")).toContain("A drawer holds one record, or one edit form");
  });

  it("leave a card's title out over a form with groups (D-495)", () => {
    expect(flat("inputs")).toContain("**A card that holds one form with groups has no title.**");
    expect(flat("card")).toContain("A card that holds one form with groups has no title");
  });
});

/** A guideline's code samples. */
function samples(name: string): string[] {
  return [...read(name).matchAll(/^```\w+\n([\s\S]*?)^```$/gm)].map(([, code = ""]) => code);
}

/** Rules as `selector { property` to value. */
function values(rules: readonly Rule[]): Map<string, string> {
  return new Map(
    rules.flatMap(({ selectors, declarations }) =>
      selectors.flatMap((selector) =>
        declarations.map(([property, value]) => [`${selector} { ${property}`, value] as const),
      ),
    ),
  );
}

describe("the guidelines for whole pages", () => {
  it.each(["layouts", "spacing", "feedback", "charts", "not-included"])(
    "%s.md is short, with exactly one code sample",
    (name) => {
      expect(samples(name)).toHaveLength(1);
      expect(read(name).split("\n").length).toBeLessThan(170);
    },
  );
});

describe("the page layouts guideline (D-488 to D-490)", () => {
  const root = join(import.meta.dirname, "..");
  const example = join(root, "examples", "basic", "src");
  const text = flat("layouts");

  it("has the example's own values in its sample", () => {
    const names: Record<string, string> = {
      main: ".example-main",
      ".page": ".example-section",
      ".page-narrow": ".example-narrow",
      ".page-header": ".example-header",
      ".page-header h1": ".example-header h1",
      ".page-actions": ".example-actions",
      ".page-cards": ".example-cards",
    };
    const css = readFileSync(join(example, "styles.css"), "utf8");
    // The rules outside and inside the wide screens' block, apart: both have a rule for the cards.
    const wide = /@media \(min-width: 1001px\) \{([\s\S]*?\})\s*\}/;
    const [sample = ""] = samples("layouts");
    for (const part of [
      (all: string) => all.replaceAll(/@media[^{]*\{[\s\S]*?\}\s*\}/g, ""),
      (all: string) => wide.exec(all)?.[1] ?? "",
    ]) {
      const used = values(rulesIn(part(css)));
      const shown = values(rulesIn(part(sample)));
      expect(shown.size).toBeGreaterThan(0);
      for (const [key, value] of shown) {
        const [selector = "", property = ""] = key.split(" { ");
        expect([key, used.get(`${names[selector] ?? selector} { ${property}`)]).toEqual([
          key,
          value,
        ]);
      }
    }
  });

  it("covers the title, its actions, cards and the four kinds of page", () => {
    for (const heading of [
      "Every page",
      "When to use a Card",
      "Overview",
      "List",
      "Form",
      "Settings",
    ]) {
      expect(read("layouts")).toContain(`\n## ${heading}\n`);
    }
    for (const phrase of [
      "It's 30px (`--text-3xl`) and semibold (`--weight-semibold`)",
      "16px (`--space-4`) at a phone's sides, or its safe area where that's larger",
      "**At most 40rem wide,** lined up at the start",
      "**With groups, the card has no title:** their legends are the headings.",
    ]) {
      expect(text).toContain(phrase);
    }
    for (const page of ["Overview", "List", "Form", "Settings"]) {
      const section = read("layouts").split(`\n## ${page}\n`)[1]?.split("\n## ")[0] ?? "";
      expect(section).toMatch(/^1\. The title/m);
      expect(section).toContain("- **On phones,**");
      expect(section).toContain("](../../examples/basic/src/");
    }
  });

  it("links only to example files that exist", () => {
    const pages = ["layouts", "spacing", "feedback", "charts", "not-included"].map(read).join("\n");
    const links = [...pages.matchAll(/\]\(\.\.\/\.\.\/([^)]+)\)/g)];
    expect(links.length).toBeGreaterThan(5);
    expect(
      links.map(([, path = ""]) => path).filter((path) => !existsSync(join(root, path))),
    ).toEqual([]);
  });
});

/** A component's CSS file. */
function componentCss(path: string): string {
  return readFileSync(join(import.meta.dirname, "..", "src", "components", path), "utf8");
}

describe("the spacing and type guideline", () => {
  const base = values(readRules(join(import.meta.dirname, "..", "src", "tokens", "base.css")));
  const token = (name: string): string => base.get(`:root { ${name}`) ?? "";

  /** A token's size as the table writes it, worked out from base.css. */
  function size(name: string): string {
    const value = token(name);
    if (name.startsWith("--weight")) return value;
    if (value === "9999px") return "round";
    const scale = /^calc\(var\(--radius\) \* ([\d.]+)\)$/.exec(value)?.[1];
    const rem = value === "var(--radius)" || scale !== undefined ? token("--radius") : value;
    return `${Math.round(Number.parseFloat(rem) * 16 * Number(scale ?? 1) * 100) / 100}px`;
  }

  it("gives each token the size it has in base.css", () => {
    const rows = [...read("spacing").matchAll(/^\| `(--[\w-]+)`\s*\| (\S+)\s*\| (.+?)\s*\|$/gm)];
    expect(rows.length).toBeGreaterThan(15);
    for (const [, name = "", shown, use = ""] of rows) {
      expect([name, shown]).toEqual([name, size(name)]);
      expect(use.length).toBeGreaterThan(10);
    }
    for (const kind of ["space", "text", "weight", "radius"]) {
      expect(rows.some(([, name = ""]) => name.startsWith(`--${kind}-`))).toBe(true);
    }
  });

  it("names every other size token as one with no use on a page", () => {
    const [, uses = ""] = read("spacing").split("\n| Token ");
    const left = [...base.keys()]
      .map((key) => key.replace(/^.* \{ /, ""))
      .filter(
        (name) => /^--(space|text|weight|radius)-/.test(name) && !uses.includes(`\`${name}\``),
      );
    expect(left).toEqual(["--space-0", "--space-12", "--space-16"]);
    expect(flat("spacing")).toContain("the spaces from `--space-10` up have no set use on a page");
  });

  it("says which component sizes not to copy, as the components have them", () => {
    const text = flat("spacing");
    expect(text).toContain("**18px** of padding in a [`Card`](card.md) or [`StatTile`](stat.md)");
    expect(text).toContain("**11px, 13px and 15px** text");
    expect(componentCss("card/card.css")).toContain("1.125rem");
    expect(componentCss("stat/stat.css")).toContain("1.125rem");
    expect(componentCss("nav/nav.css")).toContain("font-size: 0.6875rem");
    expect(componentCss("nav/nav.css")).toContain("font-size: 0.9375rem");
    expect(componentCss("chips/chips.css")).toContain("font-size: 0.8125rem");
    expect(componentCss("data-table/data-table.css")).toContain("font-size: 0.8125rem");
  });
});

describe("the feedback and overlays guideline (D-491)", () => {
  const text = flat("feedback");

  it("has a row for every message and overlay", () => {
    for (const part of [
      "| [`Toast`](toast.md) ",
      "| [`Alert`](alert.md) ",
      "| A [`Field`](field.md)'s `error` ",
      "| A [`Field`](field.md)'s `hint` ",
      "| [`EmptyState`](empty-state.md) ",
      "| [`Tooltip`](tooltip.md) ",
      "| [`Menu`](menu.md) ",
      "| [`Popover`](popover.md) ",
      "| [`Sheet`](sheet.md) ",
    ]) {
      expect(text).toContain(part);
    }
  });

  it("keeps the advice the three pages' own tables had", () => {
    for (const phrase of [
      "Something that stays true until it's dealt with, or that people should act on",
      "Something that just happened and needs no answer",
      "Add a `danger` alert above a long form to sum them up",
      "It has to stay in view while typing",
      "Repeating an icon-only button's label, or adding a detail people can do without",
      "the icon isn't one people know on sight, or there's room for the words",
      "a link, a button, or more than a sentence or two needs a `Popover`, `Menu` or `Sheet`",
      "A list of actions, or settings that are each one choice, such as columns shown",
      "a menu holds only items",
      "if people must confirm, it's a `Sheet`",
      "gives them room and big targets, where a popover would crowd",
    ]) {
      expect(text).toContain(phrase);
    }
    expect(read("toast")).toContain("in an [`Alert`](alert.md)");
  });

  it("is the one place for it, linked from each part's page", () => {
    for (const name of ["alert", "popover", "tooltip", "toast", "empty-state", "sheet", "menu"]) {
      expect(read(name)).toContain("](feedback.md)");
    }
    expect(read("choosing")).toContain("](feedback.md)");
    for (const name of ["alert", "popover", "tooltip"]) {
      expect(read(name)).not.toMatch(/^\| Use +\| (For|When) /m);
    }
  });
});

describe("the charts guideline (D-496, D-497)", () => {
  const text = flat("charts");

  it("uses the five in order, and other tokens for status and background data", () => {
    const rows = [...read("charts").matchAll(/^\| ([^|]+?) +\| `--([\w-]+)`/gm)];
    expect(rows.map(([, , token]) => token)).toEqual([
      "chart-1",
      "chart-2",
      "chart-3",
      "chart-4",
      "chart-5",
      "positive",
      "warning",
      "danger",
      "muted-foreground",
    ]);
    expect(rows.at(-1)?.[1]).toBe("Background data: last year, a target or Other");
    for (const phrase of [
      "**Use the five in order,** starting from 1.",
      "**Never show background data by its gray alone.**",
      "3 and 4, 2 and 5, and, in light mode, 1 and 5",
      "[1, 2, 3, 4, 5].map",
      "`forced-color-adjust: none`",
      "A palette of your own has to set `--chart-3` to `--chart-5` too",
    ]) {
      expect(text).toContain(phrase);
    }
  });

  it("is the only word on it: no guideline still gives 3, 4 or 5 its old meaning", () => {
    expect(flat("color")).toContain("for ordinary series in an app's own charts, used in order");
    for (const name of ["charts", "color"]) {
      expect(flat(name)).not.toMatch(
        /Don't use 3 and 4|Two of them are the positive|`--chart-[345]` \| `--(positive|warning|muted)/,
      );
    }
  });

  it("says how to pass the colors on, follow the mode and label without color", () => {
    for (const phrase of [
      '`stroke="var(--chart-1)"`',
      "getComputedStyle(root)",
      'attributeFilter: ["data-palette", "data-theme"]',
      "the color can't be the only way to tell series apart",
      "**Write each series' name beside its line or bar.**",
      "**Give the numbers as text too,**",
      "**Check it in both modes and palettes.**",
    ]) {
      expect(text).toContain(phrase);
    }
  });
});

describe("the date field's guideline", () => {
  it("says how a form that checks itself asks the field (AC-19)", () => {
    const text = flat("date-field");
    expect(text).toContain("`noValidate`");
    expect(text).toContain("checkValidity()");
  });
});

describe("the guideline on what tideline doesn't include", () => {
  const text = flat("not-included");

  it("says what to use for each missing part", () => {
    for (const part of ["A chart", "A date or time field", "A bar for work in progress"]) {
      expect(read("not-included")).toMatch(new RegExp(`^\\| ${part} +\\| \\S`, "m"));
    }
    expect(text).toContain('`type="time"`');
    expect(read("not-included")).toContain("[`DateField`](date-field.md)");
    // tideline has a calendar of its own (D-561): the page points to it.
    expect(read("not-included")).toContain("[`Calendar`](calendar.md)");
    expect(text).toContain("Use the browser's own control");
    expect(text).toContain("Build your own from tideline's tokens");
  });

  it("says never to copy or restyle a tideline component", () => {
    expect(text).toContain("**Never copy a tideline component's code,** and never restyle one");
  });
});
