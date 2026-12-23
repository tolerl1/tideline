// The color guideline documents the same rules and contrast pairs the token tests enforce.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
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
    const flat = text.replaceAll(/\s+/g, " ");
    expect(flat).toContain(
      "**Many records to sort, compare and open,** such as reports or files: a [`DataTable`](data-table.md).",
    );
    expect(flat).toContain(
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
  it("say when to use an alert, a toast or a field error", () => {
    const alert = read("alert");
    for (const phrase of ["| `Alert` ", "| `Toast` ", "| A field's `error` "]) {
      expect(alert).toContain(phrase);
    }
    expect(read("toast")).toContain("in an [`Alert`](alert.md)");
  });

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
  it("says when to use a tooltip, a label, a hint or a toast", () => {
    const tooltip = read("tooltip");
    for (const phrase of [
      "| `Tooltip` ",
      "| A visible label ",
      "| A field's `hint` ",
      "| `Toast` ",
    ]) {
      expect(tooltip).toContain(phrase);
    }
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
      'your server works out what "the last 7 days" and "this month"',
      "in its own time zone",
      "`{ min: 2, max: 8 }`, with an end left out for no limit, and 0 counting as a value",
      "shows a short message and applies nothing until it's fixed",
      "`datePresets`",
      "`notANumber` and `minAboveMax`",
    ]) {
      expect(text).toContain(phrase);
    }
    expect(text).not.toContain("Date and number filters come later");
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

  it("says when to use a popover, a menu or a sheet, and is linked from them", () => {
    for (const phrase of ["| `Popover` ", "| [`Menu`](menu.md) ", "| [`Sheet`](sheet.md) "]) {
      expect(text).toContain(phrase);
    }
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

describe("the guidelines agree with each other (D-487)", () => {
  const flat = (name: string): string => read(name).replaceAll(/\s+/g, " ");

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
