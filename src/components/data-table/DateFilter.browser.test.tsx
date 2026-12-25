// A DataTable's date columns that say whether their dates are past or future: their choices, Custom
// dates' From and To fields, the first sort and the words (D-525 to D-537). Only Chromium opens the
// browser's own calendar for a test: elsewhere a whole date set in one step stands in for a pick,
// which sends the same events. From and To are the device's own fields throughout, as on a phone or
// tablet: a computer's are tested in DateFilterFields.browser.test.tsx.
import "../../tokens.css";
import "../../components.css";
import { page, userEvent } from "vitest/browser";
import { render } from "vitest-browser-react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { contrast, resolveToken } from "../../../test/color.js";
import { isChromium, setTouch, hasTouch } from "../../../test/emulate.js";
import { findIn, focusInside } from "../../../test/find.js";
import { setForcedColors } from "../../../test/forced-colors.js";
import { forceIphoneRules, imitateReset, pretendIphone } from "../../../test/iphone-rules.js";
import { pretendAndroid } from "../../../test/pretend-android.js";
import { paint, paintedBackground } from "../../../test/states.js";
import fieldCss from "../field/field.css?raw";
import { PALETTES, THEMES } from "../../tokens/palettes.js";
import {
  DataTable,
  type DataTableColumn,
  type DataTableFilters,
  type DataTableFilterText,
  type DataTableProps,
  type DataTableSort,
} from "./DataTable.js";

const root = document.documentElement;

interface Pass {
  id: string;
  name: string;
  added: string;
  renews: string;
  checked: string;
}

const PASSES: Pass[] = [
  {
    id: "p1",
    name: "Library card",
    added: "2026-12-21",
    renews: "2027-02-14",
    checked: "2026-12-20",
  },
  { id: "p2", name: "Park pass", added: "2026-12-18", renews: "2026-12-28", checked: "2026-12-01" },
  {
    id: "p3",
    name: "Museum pass",
    added: "2026-12-11",
    renews: "2026-12-19",
    checked: "2026-11-02",
  },
];

const COLUMNS: DataTableColumn<Pass>[] = [
  { key: "name", label: "Name" },
  { key: "added", label: "Added", type: "date", dates: "past" },
  { key: "renews", label: "Renews", type: "date", dates: "future" },
  { key: "checked", label: "Checked", type: "date" },
];

type OnFilters = (filters: DataTableFilters) => void;
type Props = Partial<DataTableProps<Pass>>;

/** A table of made-up passes that keeps its own filters, or takes the app's. */
function Passes(props: Props): React.ReactNode {
  return (
    <DataTable
      label="Passes"
      columns={COLUMNS}
      rows={PASSES}
      rowKey={(row) => row.id}
      loadingLabel="Loading passes"
      empty={{ title: "No passes yet" }}
      onFiltersChange={() => {}}
      {...props}
    />
  );
}

/** The same table in a box narrow enough to stack its rows, as on a phone (D-379). */
function Phone(props: Props): React.ReactNode {
  return (
    <div style={{ inlineSize: 380 }}>
      <Passes {...props} />
    </div>
  );
}

/** A part that must be there, and be the kind of element the test needs. */
function partIn<Kind extends HTMLElement>(
  kind: new () => Kind,
  selector: string,
  within: ParentNode = document,
): Kind {
  const element = findIn(selector, within);
  if (!(element instanceof kind)) {
    throw new Error(`${selector} is not a ${kind.name}`);
  }
  return element;
}

/** A column's sort button. */
const sortOf = (column: string): HTMLElement =>
  findIn(".tl-data-table__sort", filterButton(column).closest("th") ?? document);
/** A day without its year, as an app's own summary might write it. */
const short = (day: string): string => day.slice(5);
/** Whether a part is wholly inside a box. */
const shown = (part: Element, within: DOMRect): boolean => {
  const at = part.getBoundingClientRect();
  return at.top >= within.top - 1 && at.bottom <= within.bottom + 1;
};

const filterButton = (column: string): HTMLButtonElement => {
  const heading = [...document.querySelectorAll("th")].find(
    (each) => each.querySelector(".tl-data-table__label")?.textContent === column,
  );
  if (heading === undefined) {
    throw new Error(`no heading ${column}`);
  }
  return partIn(HTMLButtonElement, ".tl-data-table__filter", heading);
};
const buttonName = (column: string): string | null =>
  filterButton(column).getAttribute("aria-label");
const panelOf = (column: string): HTMLElement =>
  findIn(`#${CSS.escape(filterButton(column).getAttribute("aria-controls") ?? "")}`);
const isOpen = (column: string): boolean => panelOf(column).matches(":popover-open");
/** Opens a column's filter panel. */
async function openFilter(column: string): Promise<HTMLElement> {
  await userEvent.click(filterButton(column));
  await expect.poll(() => isOpen(column)).toBe(true);
  await focusInside(() => panelOf(column));
  return panelOf(column);
}
const choices = (within: ParentNode): string[] =>
  [...within.querySelectorAll(".tl-data-table__presets .tl-selection")].map((row) =>
    row.textContent.trim(),
  );
const choiceIn = (within: ParentNode, label: string): HTMLInputElement => {
  const row = [...within.querySelectorAll(".tl-selection")].find(
    (each) => each.textContent.trim() === label,
  );
  if (row === undefined) {
    throw new Error(`no choice ${label}`);
  }
  return partIn(HTMLInputElement, "input", row);
};
const chosenIn = (within: ParentNode): string | null =>
  within
    .querySelector(".tl-data-table__presets input:checked")
    ?.closest(".tl-selection")
    ?.textContent.trim() ?? null;
/** Custom dates' fields, or none while it isn't chosen. */
const fieldsIn = (within: ParentNode): HTMLInputElement[] => [
  ...within.querySelectorAll<HTMLInputElement>(".tl-data-table__date-field"),
];
/** What From and To say while empty on an iPhone, which other browsers never show. */
const emptyWords = (within: ParentNode): Array<string | null> =>
  [...within.querySelectorAll(".tl-data-table__dates .tl-input__placeholder")].map(
    (words) => words.textContent,
  );
/** Custom dates' From and To fields, which must be there. */
function datesIn(within: ParentNode): [HTMLInputElement, HTMLInputElement] {
  const [from, to] = fieldsIn(within);
  if (from === undefined || to === undefined) {
    throw new Error("no From and To");
  }
  return [from, to];
}
const messageIn = (within: ParentNode): HTMLElement =>
  findIn(".tl-data-table__number-message", within);
const describes = (field: HTMLInputElement): string[] =>
  (field.getAttribute("aria-describedby") ?? "")
    .split(" ")
    .filter(Boolean)
    .map((id) => document.getElementById(id)?.textContent ?? id);
/** Waits past the typing pause. */
const pause = async (): Promise<void> => new Promise((done) => setTimeout(done, 400));

/**
 * Types a date's parts with the keyboard, month first as these browsers show an English date:
 * "12", "12-28" or "12-28-2026". Chromium moves to the next part after two digits; WebKit waits for
 * an arrow key.
 */
async function typeParts(field: HTMLInputElement, parts: string): Promise<void> {
  field.focus();
  await userEvent.keyboard(parts.split("-").join(isChromium ? "" : "{ArrowRight}"));
}

/** Sets a whole date in one step, as a pick from the browser's calendar does. */
async function pick(field: HTMLInputElement, day: string): Promise<void> {
  await userEvent.fill(field, day);
}

/** Sets a field's whole date at once, with the event React hears, without waiting on a timer. */
function setDay(field: HTMLInputElement, day: string): void {
  // The browser's own setter, so React sees a change it didn't make itself.
  Reflect.set(HTMLInputElement.prototype, "value", day, field);
  field.dispatchEvent(new Event("input", { bubbles: true }));
}

/** Waits whole frames, with no timer, until something is so; fails after 120 of them. */
async function framesUntil(done: () => boolean): Promise<void> {
  for (let frame = 0; frame < 120 && !done(); frame += 1) {
    // oxlint-disable-next-line no-await-in-loop -- one frame at a time
    await new Promise((next) => requestAnimationFrame(next));
  }
  expect(done()).toBe(true);
}

/** Whether a date field's own calendar is showing. Only Chromium says (`:open`). */
const calendarOpen = (field: HTMLInputElement): boolean => field.matches(":open");

/** Opens a date field's calendar with a press on its button, at the field's end edge. */
async function openCalendar(field: HTMLInputElement): Promise<void> {
  const at = field.getBoundingClientRect();
  await userEvent.click(field, { position: { x: at.width - 18, y: at.height / 2 } });
  await expect.poll(() => calendarOpen(field)).toBe(true);
}

/** Filters as an app might pass them from a saved address, unchecked. */
function saved(key: string, filter: unknown): DataTableFilters {
  const filters: DataTableFilters = {};
  Reflect.set(filters, key, filter);
  return filters;
}

const sheetButton = (): HTMLElement => findIn(".tl-data-table__sheet-button");
const dialog = (): HTMLDialogElement => partIn(HTMLDialogElement, "dialog[open]");
const sheetRows = (): Array<string | null> =>
  [...dialog().querySelectorAll(".tl-data-table__sheet-row")].map((row) =>
    row.getAttribute("aria-label"),
  );
const sheetRow = (start: string): HTMLElement => {
  const row = [...dialog().querySelectorAll<HTMLElement>(".tl-data-table__sheet-row")].find(
    (each) => each.getAttribute("aria-label")?.startsWith(`${start},`),
  );
  if (row === undefined) {
    throw new Error(`no row ${start}`);
  }
  return row;
};
const footButton = (name: string): HTMLElement => {
  const button = [...dialog().querySelectorAll<HTMLElement>(".tl-sheet__actions button")].find(
    (each) => each.textContent === name,
  );
  if (button === undefined) {
    throw new Error(`no ${name} button`);
  }
  return button;
};
const hasFootButton = (name: string): boolean =>
  [...dialog().querySelectorAll(".tl-sheet__actions button")].some(
    (each) => each.textContent === name,
  );
/** Opens the phone's sheet, then a column's page. */
async function openPage(column: string): Promise<HTMLElement> {
  await userEvent.click(sheetButton());
  await expect.poll(() => document.querySelector("dialog[open]")).not.toBeNull();
  await userEvent.click(sheetRow(column));
  await expect
    .poll(() => dialog().querySelector(".tl-data-table__sheet-heading")?.textContent)
    .toBe(column);
  return dialog();
}

// Today is Dec 23, 2026, so summaries that leave this year out read the same in any year.
beforeEach(async () => {
  pretendAndroid();
  vi.useFakeTimers({ toFake: ["Date"], now: new Date(2026, 11, 23, 12) });
  await page.viewport(1280, 800);
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.useRealTimers();
  delete root.dataset["palette"];
  delete root.dataset["theme"];
});

describe("a date column's setting", () => {
  it("leaves a column that doesn't say with its choices, values, words and first sort", async () => {
    const onFiltersChange = vi.fn<OnFilters>();
    const onSortChange = vi.fn<(sort: DataTableSort) => void>();
    await render(<Passes onFiltersChange={onFiltersChange} onSortChange={onSortChange} />);
    const panel = await openFilter("Checked");
    expect(choices(panel)).toEqual(["Any time", "Last 7 days", "Last 14 days", "This month"]);
    expect(fieldsIn(panel)).toEqual([]);
    expect(panel.querySelector(".tl-data-table__number-message")).toBeNull();
    await userEvent.click(choiceIn(panel, "Last 14 days"));
    await userEvent.click(choiceIn(panel, "This month"));
    await userEvent.click(choiceIn(panel, "Last 7 days"));
    expect(onFiltersChange.mock.calls).toEqual([
      [{ checked: { preset: "last14" } }],
      [{ checked: { preset: "month" } }],
      [{ checked: { preset: "last7" } }],
    ]);
    expect(buttonName("Checked")).toBe("Filter Checked, Last 7 days");
    await userEvent.keyboard("{Escape}");
    await userEvent.click(findIn(".tl-data-table__sort", filterButton("Checked").closest("th")!));
    expect(onSortChange.mock.calls).toEqual([[{ key: "checked", direction: "descending" }]]);
  });

  it("lists a future and a past column's choices, each applied at once with the panel open", async () => {
    const onFiltersChange = vi.fn<OnFilters>();
    await render(<Passes onFiltersChange={onFiltersChange} />);
    const renews = await openFilter("Renews");
    expect(choices(renews)).toEqual(["Any time", "Next 7 days", "Next 30 days", "Custom dates"]);
    expect(chosenIn(renews)).toBe("Any time");
    await userEvent.click(choiceIn(renews, "Next 7 days"));
    expect(onFiltersChange.mock.lastCall).toEqual([{ renews: { preset: "next7" } }]);
    expect(isOpen("Renews")).toBe(true);
    await userEvent.keyboard("{ArrowDown}");
    expect(onFiltersChange.mock.lastCall).toEqual([{ renews: { preset: "next30" } }]);
    expect(buttonName("Renews")).toBe("Filter Renews, Next 30 days");
    expect(isOpen("Renews")).toBe(true);
    await userEvent.click(choiceIn(renews, "Any time"));
    expect(onFiltersChange.mock.lastCall).toEqual([{}]);
    await userEvent.keyboard("{Escape}");
    const added = await openFilter("Added");
    expect(choices(added)).toEqual(["Any time", "Last 7 days", "Last 30 days", "Custom dates"]);
    await userEvent.click(choiceIn(added, "Last 30 days"));
    expect(onFiltersChange.mock.lastCall).toEqual([{ added: { preset: "last30" } }]);
    await userEvent.click(choiceIn(added, "Last 7 days"));
    expect(onFiltersChange.mock.lastCall).toEqual([{ added: { preset: "last7" } }]);
    expect(isOpen("Added")).toBe(true);
  });

  it("sorts a future column soonest first on the first press, and the others newest first", async () => {
    const onSortChange = vi.fn<(sort: DataTableSort) => void>();
    await render(<Passes onSortChange={onSortChange} />);
    await userEvent.click(sortOf("Renews"));
    expect(onSortChange.mock.lastCall).toEqual([{ key: "renews", direction: "ascending" }]);
    await userEvent.click(sortOf("Renews"));
    expect(onSortChange.mock.lastCall).toEqual([{ key: "renews", direction: "descending" }]);
    await userEvent.click(sortOf("Added"));
    expect(onSortChange.mock.lastCall).toEqual([{ key: "added", direction: "descending" }]);
    await userEvent.click(sortOf("Checked"));
    expect(onSortChange.mock.lastCall).toEqual([{ key: "checked", direction: "descending" }]);
  });

  it("starts a future column soonest first on the sheet's Sort page, and its row says so", async () => {
    const onSortChange = vi.fn<(sort: DataTableSort) => void>();
    const screen = await render(<Phone onSortChange={onSortChange} />);
    await userEvent.click(sheetButton());
    await userEvent.click(sheetRow("Sort by"));
    const columns = screen.getByRole("radiogroup", { name: "Sort by" });
    const order = screen.getByRole("radiogroup", { name: "Order" });
    const back = screen.getByRole("button", { name: "Back" });
    await columns.getByRole("radio", { name: "Renews" }).click();
    await expect.element(order.getByRole("radio", { name: "Ascending" })).toBeChecked();
    await back.click();
    expect(sheetRows()[0]).toBe("Sort by, Renews, soonest first");
    await userEvent.click(sheetRow("Sort by"));
    await order.getByRole("radio", { name: "Descending" }).click();
    await back.click();
    expect(sheetRows()[0]).toBe("Sort by, Renews, latest first");
    for (const [column, label] of [
      ["Added", "Added"],
      ["Checked", "Checked"],
    ] as const) {
      // oxlint-disable-next-line no-await-in-loop -- one page at a time
      await userEvent.click(sheetRow("Sort by"));
      // oxlint-disable-next-line no-await-in-loop -- one page at a time
      await columns.getByRole("radio", { name: column }).click();
      // oxlint-disable-next-line no-await-in-loop -- one page at a time
      await expect.element(order.getByRole("radio", { name: "Descending" })).toBeChecked();
      // oxlint-disable-next-line no-await-in-loop -- one page at a time
      await back.click();
      expect(sheetRows()[0]).toBe(`Sort by, ${label}, newest first`);
      // oxlint-disable-next-line no-await-in-loop -- one page at a time
      await userEvent.click(sheetRow("Sort by"));
      // oxlint-disable-next-line no-await-in-loop -- one page at a time
      await order.getByRole("radio", { name: "Ascending" }).click();
      // oxlint-disable-next-line no-await-in-loop -- one page at a time
      await back.click();
      expect(sheetRows()[0]).toBe(`Sort by, ${label}, oldest first`);
    }
    await userEvent.click(footButton("Apply"));
    expect(onSortChange.mock.calls).toEqual([[{ key: "checked", direction: "ascending" }]]);
  });
});

describe("custom dates in the panel", () => {
  it("shows From and To only while Custom dates is chosen, with focus on the choice", async () => {
    const onFiltersChange = vi.fn<OnFilters>();
    await render(
      <Passes defaultFilters={{ renews: { preset: "next7" } }} onFiltersChange={onFiltersChange} />,
    );
    const panel = await openFilter("Renews");
    expect(fieldsIn(panel)).toEqual([]);
    await userEvent.click(choiceIn(panel, "Custom dates"));
    const [from, to] = datesIn(panel);
    expect([from.type, to.type]).toEqual(["date", "date"]);
    expect(from.matches(".tl-field .tl-input")).toBe(true);
    expect(document.activeElement).toBe(choiceIn(panel, "Custom dates"));
    expect(chosenIn(panel)).toBe("Custom dates");
    // Below the choices, From then To.
    const last = choiceIn(panel, "Custom dates").closest(".tl-selection")!;
    expect(from.getBoundingClientRect().top).toBeGreaterThanOrEqual(
      last.getBoundingClientRect().bottom,
    );
    expect(to.getBoundingClientRect().top).toBeGreaterThanOrEqual(
      from.getBoundingClientRect().bottom,
    );
    // The preset is off: empty custom dates filter nothing.
    expect(onFiltersChange.mock.calls).toEqual([[{}]]);
    expect(buttonName("Renews")).toBe("Filter Renews");
    expect(isOpen("Renews")).toBe(true);
    await userEvent.click(choiceIn(panel, "Any time"));
    expect(fieldsIn(panel)).toEqual([]);
    expect(onFiltersChange).toHaveBeenCalledTimes(1);
  });

  it("reports whole dates as plain days after a pause, with both days and an empty end left out", async () => {
    const onFiltersChange = vi.fn<OnFilters>();
    await render(
      <Passes defaultFilters={{ added: { preset: "last7" } }} onFiltersChange={onFiltersChange} />,
    );
    const others = { added: { preset: "last7" } };
    const panel = await openFilter("Renews");
    await userEvent.click(choiceIn(panel, "Custom dates"));
    const [from, to] = datesIn(panel);
    await pick(from, "2026-12-28");
    expect(onFiltersChange).not.toHaveBeenCalled();
    await expect
      .poll(() => onFiltersChange.mock.lastCall)
      .toEqual([{ ...others, renews: { preset: "custom", from: "2026-12-28" } }]);
    await pick(to, "2027-01-31");
    await expect
      .poll(() => onFiltersChange.mock.lastCall)
      .toEqual([{ ...others, renews: { preset: "custom", from: "2026-12-28", to: "2027-01-31" } }]);
    // The same day at both ends is a range of one day.
    await pick(from, "2027-01-31");
    await expect
      .poll(() => onFiltersChange.mock.lastCall)
      .toEqual([{ ...others, renews: { preset: "custom", from: "2027-01-31", to: "2027-01-31" } }]);
    await pick(from, "");
    await expect
      .poll(() => onFiltersChange.mock.lastCall)
      .toEqual([{ ...others, renews: { preset: "custom", to: "2027-01-31" } }]);
    expect(isOpen("Renews")).toBe(true);
    // Both ends empty: no filter, and the fields stay.
    await pick(to, "");
    await expect.poll(() => onFiltersChange.mock.lastCall).toEqual([others]);
    // The call comes before React draws what follows from it.
    await expect.poll(() => buttonName("Renews")).toBe("Filter Renews");
    expect(datesIn(panel).map((field) => field.value)).toEqual(["", ""]);
    expect(chosenIn(panel)).toBe("Custom dates");
    expect(onFiltersChange).toHaveBeenCalledTimes(5);
  });

  it("reports at once on Enter, which closes the panel, and when the panel closes", async () => {
    const onFiltersChange = vi.fn<OnFilters>();
    await render(<Passes onFiltersChange={onFiltersChange} />);
    const panel = await openFilter("Renews");
    await userEvent.click(choiceIn(panel, "Custom dates"));
    await typeParts(datesIn(panel)[0], "12-28-2026");
    await userEvent.keyboard("{Enter}");
    await expect
      .poll(() => onFiltersChange.mock.calls)
      .toEqual([[{ renews: { preset: "custom", from: "2026-12-28" } }]]);
    await expect.poll(() => isOpen("Renews")).toBe(false);
    expect(document.activeElement).toBe(filterButton("Renews"));
    // Reopened: Custom dates is chosen, with its date.
    const again = await openFilter("Renews");
    expect(chosenIn(again)).toBe("Custom dates");
    expect(document.activeElement).toBe(choiceIn(again, "Custom dates"));
    expect(datesIn(again).map((field) => field.value)).toEqual(["2026-12-28", ""]);
    // Closing reports at once: the typing pause's own timer is stopped, so only the close can.
    vi.useFakeTimers({
      toFake: ["setTimeout", "clearTimeout", "Date"],
      now: new Date(2026, 11, 23, 12),
    });
    try {
      datesIn(again)[1].value = "";
      setDay(datesIn(again)[1], "2026-12-30");
      expect(onFiltersChange).toHaveBeenCalledTimes(1);
      panelOf("Renews").hidePopover();
      // The browser says it closed a moment later; no timer of the page's runs meanwhile.
      await framesUntil(() => onFiltersChange.mock.calls.length > 1);
      expect(onFiltersChange.mock.lastCall).toEqual([
        { renews: { preset: "custom", from: "2026-12-28", to: "2026-12-30" } },
      ]);
    } finally {
      vi.useRealTimers();
    }
    await pause();
    expect(onFiltersChange).toHaveBeenCalledTimes(2);
  });

  it("forgets Custom dates left empty when the panel closes", async () => {
    await render(<Passes />);
    const panel = await openFilter("Renews");
    await userEvent.click(choiceIn(panel, "Custom dates"));
    await userEvent.keyboard("{Escape}");
    await expect.poll(() => isOpen("Renews")).toBe(false);
    const again = await openFilter("Renews");
    expect(chosenIn(again)).toBe("Any time");
    expect(fieldsIn(again)).toEqual([]);
  });

  it("follows the filter, whoever sets or clears it", async () => {
    const custom = { renews: { preset: "custom", from: "2026-12-28", to: "2027-01-31" } } as const;
    const screen = await render(<Passes filters={custom} />);
    const panel = await openFilter("Renews");
    expect(chosenIn(panel)).toBe("Custom dates");
    expect(datesIn(panel).map((field) => field.value)).toEqual(["2026-12-28", "2027-01-31"]);
    // The app changes the dates, then picks a preset, then clears.
    await screen.rerender(<Passes filters={{ renews: { preset: "custom", to: "2027-03-01" } }} />);
    expect(datesIn(panel).map((field) => field.value)).toEqual(["", "2027-03-01"]);
    await screen.rerender(<Passes filters={{ renews: { preset: "next30" } }} />);
    expect(chosenIn(panel)).toBe("Next 30 days");
    expect(fieldsIn(panel)).toEqual([]);
    await screen.rerender(<Passes filters={custom} />);
    expect(datesIn(panel).map((field) => field.value)).toEqual(["2026-12-28", "2027-01-31"]);
    await screen.rerender(<Passes filters={{}} />);
    expect(chosenIn(panel)).toBe("Any time");
    expect(fieldsIn(panel)).toEqual([]);
  });

  it("the app's new value empties a half-typed field", async () => {
    const custom = { renews: { preset: "custom", from: "2026-12-28" } } as const;
    const screen = await render(<Passes filters={custom} />);
    const panel = await openFilter("Renews");
    await typeParts(datesIn(panel)[1], "12");
    expect(datesIn(panel)[1].validity.badInput).toBe(true);
    await screen.rerender(
      <Passes filters={{ renews: { preset: "custom", from: "2026-12-30" } }} />,
    );
    await expect.poll(() => datesIn(panel).map((field) => field.value)).toEqual(["2026-12-30", ""]);
    expect(datesIn(panel)[1].validity.badInput).toBe(false);
  });

  it("Clear filter hides the fields and drops what's typed", async () => {
    const onFiltersChange = vi.fn<OnFilters>();
    await render(
      <Passes
        defaultFilters={{ renews: { preset: "custom", from: "2026-12-28" } }}
        onFiltersChange={onFiltersChange}
      />,
    );
    const panel = await openFilter("Renews");
    await pick(datesIn(panel)[1], "2027-01-31");
    await userEvent.click(findIn(".tl-data-table__clear-filter", panel));
    // A slow press can land after the pause, once the date is reported: either way the clear is last.
    expect(onFiltersChange.mock.lastCall).toEqual([{}]);
    const reports = onFiltersChange.mock.calls.length;
    await pause();
    // The date typed just before never comes back.
    expect(onFiltersChange).toHaveBeenCalledTimes(reports);
    const again = await openFilter("Renews");
    expect(chosenIn(again)).toBe("Any time");
    expect(fieldsIn(again)).toEqual([]);
    await userEvent.click(choiceIn(again, "Custom dates"));
    expect(datesIn(again).map((field) => field.value)).toEqual(["", ""]);
  });

  it("a chip's ✕ and No results' Clear filters hide the fields too", async () => {
    const start = { renews: { preset: "custom", from: "2026-12-28" } } as const;
    const screen = await render(<Phone defaultFilters={start} />);
    await screen.getByRole("button", { name: "Remove Renews: From Dec 28" }).click();
    const sheet = await openPage("Renews");
    expect(chosenIn(sheet)).toBe("Any time");
    expect(fieldsIn(sheet)).toEqual([]);
    await screen.unmount();
    const wide = await render(<Passes defaultFilters={start} rows={[]} />);
    const panel = await openFilter("Renews");
    expect(chosenIn(panel)).toBe("Custom dates");
    await userEvent.keyboard("{Escape}");
    await wide.getByRole("button", { name: "Clear filters" }).click();
    const again = await openFilter("Renews");
    expect(chosenIn(again)).toBe("Any time");
    expect(fieldsIn(again)).toEqual([]);
  });

  it("a date typed just before a preset is picked never replaces the preset", async () => {
    const onFiltersChange = vi.fn<OnFilters>();
    await render(<Passes onFiltersChange={onFiltersChange} />);
    const panel = await openFilter("Renews");
    await userEvent.click(choiceIn(panel, "Custom dates"));
    await pick(datesIn(panel)[0], "2026-12-28");
    await userEvent.click(choiceIn(panel, "Next 7 days"));
    // A slow press can land after the pause, once the date is reported: either way the preset is last.
    expect(onFiltersChange.mock.lastCall).toEqual([{ renews: { preset: "next7" } }]);
    const reports = onFiltersChange.mock.calls.length;
    await pause();
    expect(onFiltersChange).toHaveBeenCalledTimes(reports);
    expect(onFiltersChange.mock.lastCall).toEqual([{ renews: { preset: "next7" } }]);
    expect(chosenIn(panel)).toBe("Next 7 days");
    // Back on Custom dates, the old typing is gone.
    await userEvent.click(choiceIn(panel, "Custom dates"));
    expect(datesIn(panel).map((field) => field.value)).toEqual(["", ""]);
  });

  it("a half-typed date reports nothing, keeps the filter, its parts and focus", async () => {
    const onFiltersChange = vi.fn<OnFilters>();
    await render(
      <Passes
        defaultFilters={{ renews: { preset: "custom", from: "2026-12-28" } }}
        onFiltersChange={onFiltersChange}
      />,
    );
    const panel = await openFilter("Renews");
    const [from, to] = datesIn(panel);
    // A part typed into the empty To field.
    await typeParts(to, "1");
    await pause();
    expect(to.validity.badInput).toBe(true);
    expect(document.activeElement).toBe(to);
    await typeParts(to, "12-30");
    await pause();
    expect(to.validity.badInput).toBe(true);
    expect(onFiltersChange).not.toHaveBeenCalled();
    expect(buttonName("Renews")).toBe("Filter Renews, From Dec 28");
    expect(from.value).toBe("2026-12-28");
    expect(document.activeElement).toBe(to);
    // No message while typing: only Enter or Apply asks.
    expect(messageIn(panel).textContent).toBe("");
    // A part cleared from the whole From field.
    from.focus();
    await userEvent.keyboard("{Backspace}");
    await pause();
    expect(from.validity.badInput).toBe(true);
    expect(onFiltersChange).not.toHaveBeenCalled();
    expect(buttonName("Renews")).toBe("Filter Renews, From Dec 28");
    expect(document.activeElement).toBe(from);
    // Enter asks: it says what's missing, and stays.
    await userEvent.keyboard("{Enter}");
    await expect.poll(() => messageIn(panel).textContent).toBe("Enter a full date");
    expect([from, to].map((field) => field.getAttribute("aria-invalid"))).toEqual(["true", "true"]);
    expect(describes(from)).toEqual(["Enter a full date"]);
    expect(isOpen("Renews")).toBe(true);
    expect(onFiltersChange).not.toHaveBeenCalled();
    // Closing puts back the filter that's on, and empties the half-typed parts.
    await userEvent.keyboard("{Escape}");
    await expect.poll(() => isOpen("Renews")).toBe(false);
    await pause();
    expect(onFiltersChange).not.toHaveBeenCalled();
    const again = await openFilter("Renews");
    expect(datesIn(again).map((field) => [field.value, field.validity.badInput])).toEqual([
      ["2026-12-28", false],
      ["", false],
    ]);
    expect(messageIn(again).textContent).toBe("");
  });

  it("a date finished with the keyboard is reported once it's whole", async () => {
    const onFiltersChange = vi.fn<OnFilters>();
    await render(<Passes onFiltersChange={onFiltersChange} />);
    const panel = await openFilter("Added");
    await userEvent.click(choiceIn(panel, "Custom dates"));
    const [from] = datesIn(panel);
    await typeParts(from, "12-11-2026");
    await expect
      .poll(() => onFiltersChange.mock.lastCall)
      .toEqual([{ added: { preset: "custom", from: "2026-12-11" } }]);
    // Each report was a whole day in a four-digit year: never one from partway through the year.
    for (const [filters] of onFiltersChange.mock.calls) {
      expect(filters).toEqual({ added: { preset: "custom", from: "2026-12-11" } });
    }
    expect(document.activeElement).toBe(from);
    expect(isOpen("Added")).toBe(true);
  });

  it("a year outside 1000 to 9999 is not a whole date", async () => {
    const onFiltersChange = vi.fn<OnFilters>();
    await render(<Passes onFiltersChange={onFiltersChange} />);
    const panel = await openFilter("Added");
    await userEvent.click(choiceIn(panel, "Custom dates"));
    const [from] = datesIn(panel);
    // Three digits of a year: the browser already calls it a date, in the year 202.
    await typeParts(from, "12-11-202");
    await pause();
    expect(onFiltersChange).not.toHaveBeenCalled();
    await userEvent.keyboard("{Enter}");
    await expect.poll(() => messageIn(panel).textContent).toBe("Enter a full date");
    expect(isOpen("Added")).toBe(true);
    await userEvent.keyboard("6");
    await expect
      .poll(() => onFiltersChange.mock.lastCall)
      .toEqual([{ added: { preset: "custom", from: "2026-12-11" } }]);
    expect(messageIn(panel).textContent).toBe("");
    // A fifth digit, where the browser takes one, is no date either.
    await userEvent.keyboard("7");
    await pause();
    expect(onFiltersChange).toHaveBeenCalledTimes(1);
    expect(buttonName("Added")).toBe("Filter Added, From Dec 11");
  });

  it("says From is after To, marks both fields and reports nothing until it's fixed", async () => {
    const onFiltersChange = vi.fn<OnFilters>();
    const screen = await render(<Passes onFiltersChange={onFiltersChange} />);
    const panel = await openFilter("Renews");
    await userEvent.click(choiceIn(panel, "Custom dates"));
    const [from, to] = datesIn(panel);
    const message = messageIn(panel);
    expect(message.getAttribute("aria-live")).toBe("polite");
    expect(paint(getComputedStyle(message).color)).toEqual(resolveToken("danger"));
    await pick(to, "2026-12-28");
    await expect.poll(() => onFiltersChange.mock.calls.length).toBe(1);
    await pick(from, "2027-01-31");
    // Not at once: only when typing pauses.
    expect(message.textContent).toBe("");
    await expect.poll(() => message.textContent).toBe("From is after To");
    expect([from, to].map((field) => field.getAttribute("aria-invalid"))).toEqual(["true", "true"]);
    expect([describes(from), describes(to)]).toEqual([["From is after To"], ["From is after To"]]);
    await userEvent.keyboard("{Enter}");
    // Enter is looked at a moment later (D-537): wait before saying nothing happened.
    await pause();
    expect(isOpen("Renews")).toBe(true);
    expect(onFiltersChange).toHaveBeenCalledTimes(1);
    expect(buttonName("Renews")).toBe("Filter Renews, Until Dec 28");
    // Fixed: the message goes at once, and the range is reported.
    await pick(from, "2026-12-24");
    expect(message.textContent).toBe("");
    expect(from.hasAttribute("aria-invalid")).toBe(false);
    await expect
      .poll(() => onFiltersChange.mock.lastCall)
      .toEqual([{ renews: { preset: "custom", from: "2026-12-24", to: "2026-12-28" } }]);
    // Closing with a From after To drops the edit.
    await pick(to, "2026-12-01");
    await userEvent.keyboard("{Escape}");
    await expect.poll(() => isOpen("Renews")).toBe(false);
    await pause();
    expect(onFiltersChange).toHaveBeenCalledTimes(2);
    const again = await openFilter("Renews");
    expect(datesIn(again).map((field) => field.value)).toEqual(["2026-12-24", "2026-12-28"]);
    expect(messageIn(again).textContent).toBe("");
    await screen.unmount();
    // The app's own From after To: shown as given, and marked at once.
    await render(
      <Passes filters={{ renews: { preset: "custom", from: "2027-01-31", to: "2026-12-28" } }} />,
    );
    const own = await openFilter("Renews");
    expect(messageIn(own).textContent).toBe("From is after To");
    expect(datesIn(own)[0].getAttribute("aria-invalid")).toBe("true");
  });
});

describe("custom dates' summaries and words", () => {
  it.each([
    [{ from: "2026-12-28", to: "2027-01-31" }, "Dec 28 to Jan 31, 2027"],
    [{ from: "2025-11-30", to: "2026-01-05" }, "Nov 30, 2025 to Jan 5"],
    [{ from: "2026-12-28" }, "From Dec 28"],
    [{ from: "2027-01-01" }, "From Jan 1, 2027"],
    [{ to: "2026-01-31" }, "Until Jan 31"],
    [{ to: "2027-01-31" }, "Until Jan 31, 2027"],
  ])("summarizes %o on the button, the sheet's row and the chip", async (ends, summary) => {
    const filters = { renews: { preset: "custom", ...ends } } as const;
    const wide = await render(<Passes filters={filters} />);
    expect(buttonName("Renews")).toBe(`Filter Renews, ${summary}`);
    expect(findIn(".tl-data-table__filter-dot", filterButton("Renews"))).not.toBeNull();
    await wide.unmount();
    const screen = await render(<Phone filters={filters} />);
    await expect
      .element(screen.getByRole("button", { name: `Remove Renews: ${summary}` }))
      .toBeVisible();
    await userEvent.click(sheetButton());
    expect(sheetRows()).toContain(`Renews, ${summary}`);
  });

  it("takes every new word from filterText", async () => {
    const words: Partial<DataTableFilterText> = {
      datePresets: {
        any: "Whenever",
        last7: "7 back",
        last14: "14 back",
        month: "Month",
        last30: "30 back",
        next7: "7 on",
        next30: "30 on",
        custom: "Own dates",
      },
      dateFrom: "Start",
      dateTo: "End",
      datePlaceholder: "Any day",
      datesBetween: (from, to) => `${short(from)}/${short(to)}`,
      datesFrom: (from) => `${short(from)} on`,
      datesUntil: (to) => `to ${short(to)}`,
      fromAfterTo: "Start is after End",
      dateIncomplete: "Finish the date",
      sortSummary: (label, ascending, type, dates) =>
        `${label} ${type} ${dates ?? "unset"} ${ascending ? "up" : "down"}`,
    };
    const screen = await render(
      <Passes
        filterText={words}
        filters={{ renews: { preset: "custom", from: "2027-01-31", to: "2026-12-28" } }}
      />,
    );
    expect(buttonName("Renews")).toBe("Filter Renews, 01-31/12-28");
    const panel = await openFilter("Renews");
    expect(choices(panel)).toEqual(["Whenever", "7 on", "30 on", "Own dates"]);
    expect(
      [...panel.querySelectorAll(".tl-field__label")].map((label) => label.textContent),
    ).toEqual(["Start", "End"]);
    expect(emptyWords(panel)).toEqual(["Any day", "Any day"]);
    expect(findIn("[role='group']", panel).getAttribute("aria-label")).toBe("Own dates");
    expect(messageIn(panel).textContent).toBe("Start is after End");
    await userEvent.keyboard("{Escape}");
    expect(choices(await openFilter("Added"))).toEqual([
      "Whenever",
      "7 back",
      "30 back",
      "Own dates",
    ]);
    await userEvent.keyboard("{Escape}");
    await screen.rerender(
      <Passes filterText={words} filters={{ renews: { preset: "custom", from: "2027-01-31" } }} />,
    );
    expect(buttonName("Renews")).toBe("Filter Renews, 01-31 on");
    await screen.rerender(
      <Passes filterText={words} filters={{ renews: { preset: "custom", to: "2027-01-31" } }} />,
    );
    expect(buttonName("Renews")).toBe("Filter Renews, to 01-31");
    const renews = await openFilter("Renews");
    await typeParts(datesIn(renews)[0], "12");
    await userEvent.keyboard("{Enter}");
    await expect.poll(() => messageIn(renews).textContent).toBe("Finish the date");
    await screen.unmount();
    await render(
      <Phone filterText={words} defaultSort={{ key: "renews", direction: "ascending" }} />,
    );
    await userEvent.click(sheetButton());
    expect(sheetRows()[0]).toBe("Sort by, Renews date future up");
  });

  it("an app's older words still compile, and show beside the new English ones", async () => {
    // Each of these was valid before the new words, and must stay so.
    const inline: Partial<DataTableFilterText> = {
      datePresets: { any: "Jederzeit", last7: "Letzte 7 Tage", last14: "L14", month: "Monat" },
      sortSummary: (label, ascending, type) => `${label}: ${type} ${ascending ? "auf" : "ab"}`,
    };
    const named: DataTableFilterText["datePresets"] = {
      any: "Whenever",
      last7: "Past week",
      last14: "Past fortnight",
      month: "The month",
    };
    const whole: DataTableFilterText = {
      clearSearch: "x",
      filter: (label) => `F ${label}`,
      contains: (label) => label,
      containsPlaceholder: "x",
      selected: (count) => String(count),
      searchOptions: (label) => label,
      noMatches: "x",
      clearFilter: "x",
      datePresets: named,
      min: (label) => label,
      max: (label) => label,
      minPlaceholder: "x",
      maxPlaceholder: "x",
      rangeTo: "x",
      between: (min, max) => `${min}-${max}`,
      atLeast: (min) => String(min),
      upTo: (max) => String(max),
      notANumber: "x",
      minAboveMax: "x",
      filterAndSort: "x",
      filtersOn: (count) => String(count),
      sortOnly: "x",
      chip: (label, summary) => `${label} ${summary}`,
      removeChip: (chip) => chip,
      chipsLabel: "x",
      sortBy: "x",
      noSort: "x",
      sortSummary: (label) => label,
      ascending: "x",
      descending: "x",
      order: "x",
      anyValue: "x",
      back: "x",
      clear: "x",
      clearAll: "x",
      cancel: "x",
      apply: "x",
    };
    const screen = await render(<Passes filterText={inline} />);
    expect(choices(await openFilter("Checked"))).toEqual([
      "Jederzeit",
      "Letzte 7 Tage",
      "L14",
      "Monat",
    ]);
    await userEvent.keyboard("{Escape}");
    expect(choices(await openFilter("Renews"))).toEqual([
      "Jederzeit",
      "Next 7 days",
      "Next 30 days",
      "Custom dates",
    ]);
    await userEvent.keyboard("{Escape}");
    await screen.rerender(<Passes filterText={{ datePresets: named }} />);
    expect(choices(await openFilter("Added"))).toEqual([
      "Whenever",
      "Past week",
      "Last 30 days",
      "Custom dates",
    ]);
    await userEvent.keyboard("{Escape}");
    await screen.rerender(
      <Passes filterText={whole} filters={{ renews: { preset: "custom", from: "2026-12-28" } }} />,
    );
    // The app's own words, and English for the ones it couldn't have known.
    expect(buttonName("Renews")).toBe("F Renews, From Dec 28");
    expect(emptyWords(await openFilter("Renews"))).toEqual(["Choose a date", "Choose a date"]);
    await userEvent.keyboard("{Escape}");
    await screen.unmount();
    await render(
      <Phone filterText={inline} defaultSort={{ key: "renews", direction: "ascending" }} />,
    );
    await userEvent.click(sheetButton());
    expect(sheetRows()[0]).toBe("Sort by, Renews: date auf");
  });
});

describe("saved date filters", () => {
  it("a preset the column doesn't list stays on, ticks nothing and can be cleared", async () => {
    const onFiltersChange = vi.fn<OnFilters>();
    const screen = await render(
      <Passes filters={saved("renews", { preset: "last14" })} onFiltersChange={onFiltersChange} />,
    );
    // Known by name, though not one of this column's.
    expect(buttonName("Renews")).toBe("Filter Renews, Last 14 days");
    expect(filterButton("Renews").hasAttribute("data-on")).toBe(true);
    const panel = await openFilter("Renews");
    expect(chosenIn(panel)).toBeNull();
    expect(fieldsIn(panel)).toEqual([]);
    await userEvent.click(choiceIn(panel, "Any time"));
    expect(onFiltersChange.mock.calls).toEqual([[{}]]);
    await userEvent.keyboard("{Escape}");
    // Unknown altogether: named by its own text.
    await screen.rerender(
      <Passes filters={saved("added", { preset: "quarter" })} onFiltersChange={onFiltersChange} />,
    );
    expect(buttonName("Added")).toBe("Filter Added, quarter");
    const added = await openFilter("Added");
    expect(chosenIn(added)).toBeNull();
    await userEvent.click(findIn(".tl-data-table__clear-filter", added));
    expect(onFiltersChange.mock.calls).toEqual([[{}], [{}]]);
    // Custom dates and a newer preset on a column that doesn't say.
    await screen.rerender(
      <Passes
        filters={saved("checked", { preset: "custom", from: "2026-12-28" })}
        onFiltersChange={onFiltersChange}
      />,
    );
    expect(buttonName("Checked")).toBe("Filter Checked, From Dec 28");
    const checked = await openFilter("Checked");
    expect(chosenIn(checked)).toBeNull();
    expect(fieldsIn(checked)).toEqual([]);
    await userEvent.click(choiceIn(checked, "Any time"));
    expect(onFiltersChange.mock.calls).toEqual([[{}], [{}], [{}]]);
    await screen.rerender(<Passes filters={saved("checked", { preset: "next7" })} />);
    expect(buttonName("Checked")).toBe("Filter Checked, Next 7 days");
  });

  it.each([
    [
      "not a date",
      { preset: "custom", from: "soon", to: "2027-01-31" },
      "Until Jan 31, 2027",
      ["", "2027-01-31"],
    ],
    [
      "a day that isn't real",
      { preset: "custom", from: "2026-12-28", to: "2027-02-31" },
      "From Dec 28",
      ["2026-12-28", ""],
    ],
    [
      "a date with a time",
      { preset: "custom", from: "2026-12-28T10:00:00Z", to: "2027-01-31" },
      "Until Jan 31, 2027",
      ["", "2027-01-31"],
    ],
    [
      "a number",
      { preset: "custom", from: 20261228, to: "2027-01-31" },
      "Until Jan 31, 2027",
      ["", "2027-01-31"],
    ],
    [
      "a short year",
      { preset: "custom", from: "0202-12-28", to: "2027-01-31" },
      "Until Jan 31, 2027",
      ["", "2027-01-31"],
    ],
  ])("ignores a custom end that is %s", async (_, filter, summary, values) => {
    await render(<Passes filters={saved("renews", filter)} />);
    expect(buttonName("Renews")).toBe(`Filter Renews, ${summary}`);
    const panel = await openFilter("Renews");
    expect(chosenIn(panel)).toBe("Custom dates");
    expect(datesIn(panel).map((field) => field.value)).toEqual(values);
    expect(messageIn(panel).textContent).toBe("");
  });

  it.each([
    ["no ends", { preset: "custom" }],
    ["no real end", { preset: "custom", from: "soon", to: null }],
    ["ends that aren't text", { preset: "custom", from: {}, to: [] }],
  ])("custom dates with %s are off", async (_, filter) => {
    const screen = await render(<Phone filters={saved("renews", filter)} />);
    expect(document.querySelector(".tl-data-table__chip")).toBeNull();
    await userEvent.click(sheetButton());
    expect(sheetRows()).toContain("Renews, Any");
    await screen.unmount();
    await render(<Passes filters={saved("renews", filter)} />);
    expect(buttonName("Renews")).toBe("Filter Renews");
    expect(filterButton("Renews").hasAttribute("data-on")).toBe(false);
    const panel = await openFilter("Renews");
    expect(chosenIn(panel)).toBe("Any time");
    expect(fieldsIn(panel)).toEqual([]);
  });
});

describe("custom dates in the phone's sheet", () => {
  it("has the same choices and fields, and reports only on Apply", async () => {
    const onFiltersChange = vi.fn<OnFilters>();
    await render(<Phone onFiltersChange={onFiltersChange} />);
    const sheet = await openPage("Renews");
    expect(choices(sheet)).toEqual(["Any time", "Next 7 days", "Next 30 days", "Custom dates"]);
    await userEvent.click(choiceIn(sheet, "Next 7 days"));
    expect(hasFootButton("Clear")).toBe(true);
    await userEvent.click(choiceIn(sheet, "Custom dates"));
    expect(hasFootButton("Clear")).toBe(false);
    const [from, to] = datesIn(sheet);
    await pick(from, "2026-12-28");
    await pick(to, "2027-01-31");
    await pause();
    expect(onFiltersChange).not.toHaveBeenCalled();
    await userEvent.click(dialog().querySelector<HTMLElement>("[aria-label='Back']")!);
    expect(sheetRows()).toContain("Renews, Dec 28 to Jan 31, 2027");
    expect(sheetRow("Renews").hasAttribute("data-on")).toBe(true);
    await userEvent.click(footButton("Apply"));
    expect(onFiltersChange.mock.calls).toEqual([
      [{ renews: { preset: "custom", from: "2026-12-28", to: "2027-01-31" } }],
    ]);
  });

  it("Apply and Back inside the typing pause keep a whole date just typed", async () => {
    const onFiltersChange = vi.fn<OnFilters>();
    await render(<Phone onFiltersChange={onFiltersChange} />);
    const sheet = await openPage("Added");
    await userEvent.click(choiceIn(sheet, "Custom dates"));
    await pick(datesIn(sheet)[0], "2026-12-11");
    await userEvent.click(dialog().querySelector<HTMLElement>("[aria-label='Back']")!);
    expect(sheetRows()).toContain("Added, From Dec 11");
    await userEvent.click(sheetRow("Added"));
    await expect.poll(() => fieldsIn(dialog()).length).toBe(2);
    expect(chosenIn(dialog())).toBe("Custom dates");
    await pick(datesIn(dialog())[1], "2026-12-18");
    await userEvent.click(footButton("Apply"));
    expect(onFiltersChange.mock.calls).toEqual([
      [{ added: { preset: "custom", from: "2026-12-11", to: "2026-12-18" } }],
    ]);
  });

  it("Enter in a field applies the sheet", async () => {
    const onFiltersChange = vi.fn<OnFilters>();
    await render(<Phone onFiltersChange={onFiltersChange} />);
    const sheet = await openPage("Renews");
    await userEvent.click(choiceIn(sheet, "Custom dates"));
    await typeParts(datesIn(sheet)[0], "12-28-2026");
    await userEvent.keyboard("{Enter}");
    await expect
      .poll(() => onFiltersChange.mock.calls)
      .toEqual([[{ renews: { preset: "custom", from: "2026-12-28" } }]]);
    await expect.poll(() => document.querySelector("dialog[open]")).toBeNull();
  });

  it("Apply with a half-typed date or a From after To stays with a message; Back drops the edit", async () => {
    const onFiltersChange = vi.fn<OnFilters>();
    await render(
      <Phone
        defaultFilters={{ renews: { preset: "custom", from: "2026-12-28" } }}
        onFiltersChange={onFiltersChange}
      />,
    );
    const sheet = await openPage("Renews");
    const [from, to] = datesIn(sheet);
    await typeParts(to, "12");
    await userEvent.click(footButton("Apply"));
    expect(messageIn(sheet).textContent).toBe("Enter a full date");
    expect(to.getAttribute("aria-invalid")).toBe("true");
    expect(from.hasAttribute("aria-invalid")).toBe(false);
    expect(document.querySelector("dialog[open]")).not.toBeNull();
    await typeParts(to, "12-30-2026");
    await userEvent.keyboard("{Enter}");
    // Still a From (Dec 28) before the To just finished: it applies.
    await expect.poll(() => document.querySelector("dialog[open]")).toBeNull();
    expect(onFiltersChange.mock.calls).toEqual([
      [{ renews: { preset: "custom", from: "2026-12-28", to: "2026-12-30" } }],
    ]);
    const again = await openPage("Renews");
    await pick(datesIn(again)[1], "2026-12-01");
    await userEvent.click(footButton("Apply"));
    expect(messageIn(again).textContent).toBe("From is after To");
    expect(document.querySelector("dialog[open]")).not.toBeNull();
    await userEvent.click(dialog().querySelector<HTMLElement>("[aria-label='Back']")!);
    expect(sheetRows()).toContain("Renews, Dec 28 to Dec 30");
    // A half-typed date goes with Back too.
    await userEvent.click(sheetRow("Renews"));
    await expect.poll(() => fieldsIn(dialog()).length).toBe(2);
    datesIn(dialog())[0].focus();
    await userEvent.keyboard("{Backspace}");
    await userEvent.click(dialog().querySelector<HTMLElement>("[aria-label='Back']")!);
    expect(sheetRows()).toContain("Renews, Dec 28 to Dec 30");
    await userEvent.click(footButton("Apply"));
    expect(onFiltersChange).toHaveBeenCalledTimes(1);
  });

  it("Clear on the page turns the draft off and hides the fields", async () => {
    const onFiltersChange = vi.fn<OnFilters>();
    await render(
      <Phone
        defaultFilters={{ renews: { preset: "custom", from: "2026-12-28" } }}
        onFiltersChange={onFiltersChange}
      />,
    );
    const sheet = await openPage("Renews");
    expect(chosenIn(sheet)).toBe("Custom dates");
    await pick(datesIn(sheet)[1], "2027-01-31");
    await userEvent.click(footButton("Clear"));
    expect(chosenIn(sheet)).toBe("Any time");
    expect(fieldsIn(sheet)).toEqual([]);
    await pause();
    await userEvent.click(footButton("Apply"));
    expect(onFiltersChange.mock.calls).toEqual([[{}]]);
  });
});

describe("custom dates for screen readers, touch and each theme", () => {
  it("names the choices by the column, and From and To in a group named Custom dates", async () => {
    const screen = await render(
      <Passes filters={{ renews: { preset: "custom", from: "2027-01-31", to: "2026-12-28" } }} />,
    );
    await openFilter("Renews");
    const panel = screen.getByRole("dialog", { name: "Filter Renews" });
    await expect.element(panel.getByRole("radiogroup", { name: "Renews" })).toBeVisible();
    await expect.element(panel.getByRole("radio", { name: "Custom dates" })).toBeChecked();
    const group = panel.getByRole("group", { name: "Custom dates" });
    const from = group.getByLabelText("From", { exact: true });
    const to = group.getByLabelText("To", { exact: true });
    await expect.element(from).toHaveValue("2027-01-31");
    await expect.element(to).toHaveValue("2026-12-28");
    // The message is each field's description, in a live region that's always there.
    await expect.element(from).toHaveAccessibleDescription("From is after To");
    await expect.element(to).toHaveAccessibleDescription("From is after To");
    await expect.element(from).toHaveAttribute("aria-invalid", "true");
    expect(messageIn(panelOf("Renews")).getAttribute("aria-live")).toBe("polite");
  });

  it("has 44px choices and fields at 760px and narrower", async () => {
    await page.viewport(760, 800);
    await render(<Passes defaultFilters={{ renews: { preset: "custom", from: "2026-12-28" } }} />);
    const panel = await openFilter("Renews");
    for (const row of panel.querySelectorAll(".tl-selection")) {
      expect(row.getBoundingClientRect().height).toBeGreaterThanOrEqual(44);
    }
    for (const field of datesIn(panel)) {
      expect(field.getBoundingClientRect().height).toBeGreaterThanOrEqual(44);
    }
    // The fields fit the panel, under the choices' text.
    const box = panel.getBoundingClientRect();
    const text = findIn(".tl-selection__text", panel).getBoundingClientRect();
    for (const field of datesIn(panel)) {
      const at = field.getBoundingClientRect();
      expect(Math.abs(at.left - text.left)).toBeLessThan(1);
      expect(at.right).toBeLessThanOrEqual(box.right);
    }
  });

  // Desktop WebKit can't emulate touch (test/emulate.ts): the iPhone run covers it there.
  it.skipIf(!hasTouch)(
    "has 44px choices and fields on a touch screen, in the sheet too",
    async () => {
      await setTouch(true);
      await page.viewport(1100, 800);
      const start = { renews: { preset: "custom", from: "2026-12-28" } } as const;
      const wide = await render(<Passes defaultFilters={start} />);
      const panel = await openFilter("Renews");
      for (const part of [...panel.querySelectorAll(".tl-selection"), ...datesIn(panel)]) {
        expect(part.getBoundingClientRect().height).toBeGreaterThanOrEqual(44);
      }
      await wide.unmount();
      await render(<Phone defaultFilters={start} />);
      const sheet = await openPage("Renews");
      for (const part of [...sheet.querySelectorAll(".tl-selection"), ...datesIn(sheet)]) {
        expect(part.getBoundingClientRect().height).toBeGreaterThanOrEqual(44);
      }
    },
  );

  it.each(PALETTES.flatMap((palette) => THEMES.map((theme) => [palette, theme] as const)))(
    "draws the fields at 4.5:1 text and a 3:1 edge on the panel, in %s %s",
    async (palette, theme) => {
      root.dataset["palette"] = palette;
      root.dataset["theme"] = theme;
      await render(<Passes filters={{ renews: { preset: "custom", from: "2026-12-28" } }} />);
      const panel = await openFilter("Renews");
      const behind = paintedBackground(panel);
      for (const field of datesIn(panel)) {
        const style = getComputedStyle(field);
        const fill = paintedBackground(field);
        expect(contrast(paint(style.color), fill)).toBeGreaterThanOrEqual(4.5);
        expect(contrast(paint(style.borderTopColor), behind)).toBeGreaterThanOrEqual(3);
        // The browser draws its calendar button to suit the scheme.
        expect(style.colorScheme).toBe(theme);
      }
      for (const label of panel.querySelectorAll(".tl-field__label")) {
        expect(contrast(paint(getComputedStyle(label).color), behind)).toBeGreaterThanOrEqual(4.5);
      }
    },
  );

  it("gives the fields their own mode's scheme in a section of the other mode", async () => {
    root.dataset["theme"] = "light";
    const filters = { renews: { preset: "custom", from: "2026-12-28" } } as const;
    await render(
      <>
        <div data-theme="dark">
          <Passes label="Dark passes" filters={filters} />
        </div>
        <div data-theme="light">
          <Passes label="Light passes" filters={filters} />
        </div>
      </>,
    );
    const schemes = [
      ...document.querySelectorAll<HTMLInputElement>(".tl-data-table__date-field"),
    ].map((field) => getComputedStyle(field).colorScheme);
    // Each panel holds From and To, though it's closed.
    expect(schemes).toEqual(["dark", "dark", "light", "light"]);
    root.dataset["theme"] = "dark";
    expect(
      [...document.querySelectorAll<HTMLInputElement>(".tl-data-table__date-field")].map(
        (field) => getComputedStyle(field).colorScheme,
      ),
    ).toEqual(["dark", "dark", "light", "light"]);
  });

  describe("in high-contrast mode", () => {
    afterEach(async () => setForcedColors(false));

    // Only Chromium can emulate forced colors (test/forced-colors.ts).
    it.skipIf(!isChromium)("the fields keep an edge in a system color", async () => {
      await setForcedColors(true);
      await render(
        <Passes filters={{ renews: { preset: "custom", from: "2027-01-31", to: "2026-12-28" } }} />,
      );
      const panel = await openFilter("Renews");
      for (const field of datesIn(panel)) {
        const style = getComputedStyle(field);
        expect(style.borderTopWidth).toBe("1px");
        expect(style.borderTopStyle).toBe("solid");
        expect(
          contrast(paint(style.borderTopColor), paintedBackground(panel)),
        ).toBeGreaterThanOrEqual(3);
      }
      expect(messageIn(panel).textContent).toBe("From is after To");
    });
  });
});

describe("custom dates in a small window", () => {
  it("the panel stays inside a short window and scrolls to a focused field", async () => {
    await page.viewport(900, 360);
    await render(
      <Passes
        defaultFilters={{ renews: { preset: "custom", from: "2026-12-28", to: "2027-01-31" } }}
      />,
    );
    const panel = await openFilter("Renews");
    const box = panel.getBoundingClientRect();
    expect(box.top).toBeGreaterThanOrEqual(0);
    expect(box.bottom).toBeLessThanOrEqual(360);
    // Too tall to show whole: it scrolls inside.
    expect(panel.scrollHeight).toBeGreaterThan(panel.clientHeight);
    expect(getComputedStyle(panel).overflowY).toBe("auto");
    const inView = (part: Element): boolean => {
      const at = part.getBoundingClientRect();
      const now = panel.getBoundingClientRect();
      return at.top >= now.top - 1 && at.bottom <= now.bottom + 1;
    };
    // Tab from the chosen choice to From, To and Clear filter: each comes into view. A date field
    // can take several Tabs, one for each of its parts.
    for (const part of [...datesIn(panel), findIn(".tl-data-table__clear-filter", panel)]) {
      for (let presses = 0; presses < 4 && document.activeElement !== part; presses += 1) {
        const from = document.activeElement;
        // oxlint-disable-next-line no-await-in-loop -- one key at a time
        await userEvent.keyboard("{Tab}");
        if (from === part) {
          break;
        }
      }
      expect(document.activeElement).toBe(part);
      // oxlint-disable-next-line no-await-in-loop -- one key at a time
      await expect.poll(() => inView(part)).toBe(true);
    }
    expect(isOpen("Renews")).toBe(true);
  });

  // No engine can raise a phone's keyboard: a window as short as the room above one stands in.
  it("the sheet's page scrolls above a phone's keyboard, with its buttons in view", async () => {
    await page.viewport(390, 420);
    await render(
      <Phone
        defaultFilters={{ renews: { preset: "custom", from: "2026-12-28", to: "2027-01-31" } }}
      />,
    );
    const sheet = await openPage("Renews");
    const body = findIn(".tl-sheet__body", sheet);
    expect(body.scrollHeight).toBeGreaterThan(body.clientHeight);
    const [from, to] = datesIn(sheet);
    for (const field of [from, to]) {
      field.focus();
      // oxlint-disable-next-line no-await-in-loop -- one field at a time
      await expect.poll(() => shown(field, body.getBoundingClientRect())).toBe(true);
      for (const name of ["Clear", "Cancel", "Apply"]) {
        const at = footButton(name).getBoundingClientRect();
        expect(at.top).toBeGreaterThanOrEqual(0);
        expect(at.bottom).toBeLessThanOrEqual(420);
      }
    }
  });
});

/** How far a focused field's ring reaches past each side of the sheet's scrolling body. */
function ringOutside(field: HTMLElement): { side: string; by: number }[] {
  const style = getComputedStyle(field);
  // A field's ring is 2px, 2px away. WebKit never draws it on a date field, not even after Tab
  // (the field doesn't match `:focus-visible` there; the part being typed is marked instead), so
  // the room is checked for the ring's size either way, and for the drawn ring if it's larger.
  const drawn =
    style.outlineStyle === "none"
      ? 0
      : Number.parseFloat(style.outlineWidth) + Number.parseFloat(style.outlineOffset);
  const reach = Math.max(4, drawn);
  const body = partIn(HTMLElement, ".tl-sheet__body", dialog());
  const clip = body.getBoundingClientRect();
  const at = field.getBoundingClientRect();
  // The body clips at its padding box: inside its border, if it ever has one.
  const edges = {
    top: at.top - reach - (clip.top + body.clientTop),
    bottom: clip.top + body.clientTop + body.clientHeight - (at.bottom + reach),
    left: at.left - reach - (clip.left + body.clientLeft),
    right: clip.left + body.clientLeft + body.clientWidth - (at.right + reach),
  };
  return Object.entries(edges)
    .filter(([, room]) => room < -0.5)
    .map(([side, room]) => ({ side, by: -room }));
}

describe("the last field's focus ring in the phone's sheet", () => {
  interface Sized extends Pass {
    size: number;
  }
  const SIZED_COLUMNS: DataTableColumn<Sized>[] = [
    { key: "name", label: "Name" },
    { key: "renews", label: "Renews", type: "date", dates: "future" },
    { key: "size", label: "Size", type: "number", unit: "GB" },
  ];

  const SIZED: Sized[] = [];
  for (const [index, pass] of PASSES.entries()) {
    SIZED.push({ ...pass, size: index + 1 });
  }

  it.each([
    ["Renews", 844],
    ["Renews", 664],
    ["Size", 844],
    ["Size", 664],
  ] as const)(
    "is whole inside the scrolling body on %s's page, %spx tall",
    async (column, tall) => {
      await page.viewport(390, tall);
      await render(
        <div style={{ inlineSize: 380 }}>
          <DataTable
            label="Passes"
            columns={SIZED_COLUMNS}
            rows={SIZED}
            rowKey={(row) => row.id}
            loadingLabel="Loading passes"
            empty={{ title: "No passes yet" }}
            onFiltersChange={() => {}}
            defaultFilters={{ renews: { preset: "custom", from: "2026-12-28" } }}
          />
        </div>,
      );
      const sheet = await openPage(column);
      const fields = [
        ...sheet.querySelectorAll<HTMLInputElement>(".tl-sheet__body input:not([type='radio'])"),
      ];
      expect(fields).toHaveLength(2);
      const last = fields[1];
      if (last === undefined) {
        throw new Error("no last field");
      }
      // The fields are the last thing on the page: nothing below them gives the ring room.
      const pageBox = partIn(HTMLElement, ".tl-data-table__sheet-page", sheet);
      expect(
        pageBox.getBoundingClientRect().bottom - last.getBoundingClientRect().bottom,
      ).toBeLessThan(4);
      const first = fields[0];
      if (first === undefined) {
        throw new Error("no first field");
      }
      // A press at the first field's start, clear of a date field's calendar button, then Tab to
      // the last. A date field can take several Tabs, one for each of its parts.
      await userEvent.click(first, { position: { x: 12, y: 12 } });
      await expect.poll(() => document.activeElement).toBe(first);
      for (let presses = 0; presses < 6 && document.activeElement !== last; presses += 1) {
        // oxlint-disable-next-line no-await-in-loop -- one key at a time
        await userEvent.keyboard("{Tab}");
      }
      expect(document.activeElement).toBe(last);
      await expect.poll(() => ringOutside(last)).toEqual([]);
      // Where the browser draws the ring, it is drawn now: the check above was of a real ring.
      const draws = isChromium || last.type !== "date";
      expect(getComputedStyle(last).outlineStyle).toBe(draws ? "solid" : "none");
    },
  );
});

describe("the browser's own calendar", () => {
  // Chromium shows its calendar in headless runs and says when it's open (`:open`). WebKit has no
  // calendar a test can open, and no way to ask: the two tests after these stand in for it there.
  describe.skipIf(!isChromium)("opened for real", () => {
    it("opening it, moving through days and months and picking a day keep the panel open", async () => {
      const onFiltersChange = vi.fn<OnFilters>();
      await render(
        <Passes
          defaultFilters={{ renews: { preset: "custom", from: "2026-12-28" } }}
          onFiltersChange={onFiltersChange}
        />,
      );
      const panel = await openFilter("Renews");
      const [from] = datesIn(panel);
      const before = { box: panel.getBoundingClientRect(), scroll: panel.scrollTop };
      await openCalendar(from);
      expect(isOpen("Renews")).toBe(true);
      // The keys go to the calendar: the next day, then the next month.
      await userEvent.keyboard("{ArrowRight}");
      await expect.poll(() => from.value).toBe("2026-12-29");
      await userEvent.keyboard("{PageDown}");
      await expect.poll(() => from.value).toBe("2027-01-29");
      expect(calendarOpen(from)).toBe(true);
      expect(isOpen("Renews")).toBe(true);
      // Enter picks the day and closes the calendar alone.
      await userEvent.keyboard("{Enter}");
      await expect.poll(() => calendarOpen(from)).toBe(false);
      await expect
        .poll(() => onFiltersChange.mock.lastCall)
        .toEqual([{ renews: { preset: "custom", from: "2027-01-29" } }]);
      await pause();
      expect(isOpen("Renews")).toBe(true);
      expect(document.activeElement).toBe(from);
      const after = panel.getBoundingClientRect();
      expect([after.top, after.left, after.width]).toEqual([
        before.box.top,
        before.box.left,
        before.box.width,
      ]);
      expect(panel.scrollTop).toBe(before.scroll);
    });

    it("Escape closes the calendar alone, and a second Escape the panel", async () => {
      await render(
        <Passes defaultFilters={{ renews: { preset: "custom", from: "2026-12-28" } }} />,
      );
      const panel = await openFilter("Renews");
      const [from] = datesIn(panel);
      await openCalendar(from);
      await userEvent.keyboard("{Escape}");
      await expect.poll(() => calendarOpen(from)).toBe(false);
      await pause();
      expect(isOpen("Renews")).toBe(true);
      expect(from.value).toBe("2026-12-28");
      await userEvent.keyboard("{Escape}");
      await expect.poll(() => isOpen("Renews")).toBe(false);
      expect(document.activeElement).toBe(filterButton("Renews"));
    });

    it("Enter and Space on the calendar button open the calendar, not close the panel", async () => {
      const onFiltersChange = vi.fn<OnFilters>();
      await render(
        <Passes
          defaultFilters={{ renews: { preset: "custom", from: "2026-12-28" } }}
          onFiltersChange={onFiltersChange}
        />,
      );
      const panel = await openFilter("Renews");
      const [from] = datesIn(panel);
      for (const key of ["{Enter}", " "]) {
        from.focus();
        // Month, day and year, then the button: each is a Tab stop of the one field.
        // oxlint-disable-next-line no-await-in-loop -- one key at a time
        await userEvent.keyboard("{Tab}{Tab}{Tab}");
        expect(document.activeElement).toBe(from);
        // oxlint-disable-next-line no-await-in-loop -- one key at a time
        await userEvent.keyboard(key);
        // oxlint-disable-next-line no-await-in-loop -- one key at a time
        await expect.poll(() => calendarOpen(from)).toBe(true);
        // oxlint-disable-next-line no-await-in-loop -- one key at a time
        await pause();
        expect(isOpen("Renews")).toBe(true);
        // oxlint-disable-next-line no-await-in-loop -- one key at a time
        await userEvent.keyboard("{Escape}");
        // oxlint-disable-next-line no-await-in-loop -- one key at a time
        await expect.poll(() => calendarOpen(from)).toBe(false);
      }
      expect(isOpen("Renews")).toBe(true);
      expect(onFiltersChange).not.toHaveBeenCalled();
    });

    it("the calendar opens from the sheet's page too, and the sheet stays", async () => {
      await render(<Phone defaultFilters={{ renews: { preset: "custom", from: "2026-12-28" } }} />);
      const sheet = await openPage("Renews");
      const [from] = datesIn(sheet);
      await openCalendar(from);
      await userEvent.keyboard("{ArrowRight}");
      await expect.poll(() => from.value).toBe("2026-12-29");
      // Chromium's first Escape puts back the day the calendar opened with; the next closes it.
      await userEvent.keyboard("{Escape}");
      await expect.poll(() => from.value).toBe("2026-12-28");
      expect(calendarOpen(from)).toBe(true);
      await userEvent.keyboard("{Escape}");
      await expect.poll(() => calendarOpen(from)).toBe(false);
      await pause();
      expect(document.querySelector("dialog[open]")).not.toBeNull();
      expect(dialog().querySelector(".tl-data-table__sheet-heading")?.textContent).toBe("Renews");
    });
  });

  it("a press on a field's calendar button leaves the panel open, in place and unscrolled", async () => {
    await page.viewport(900, 360);
    await render(
      <Passes
        defaultFilters={{ renews: { preset: "custom", from: "2026-12-28", to: "2027-01-31" } }}
      />,
    );
    const panel = await openFilter("Renews");
    const [, to] = datesIn(panel);
    to.scrollIntoView({ block: "nearest" });
    const before = { box: panel.getBoundingClientRect(), scroll: panel.scrollTop };
    const at = to.getBoundingClientRect();
    // The calendar button is at the field's end edge.
    await userEvent.click(to, { position: { x: at.width - 18, y: at.height / 2 } });
    await pause();
    expect(isOpen("Renews")).toBe(true);
    const after = panel.getBoundingClientRect();
    expect([after.top, after.left, after.width, after.height]).toEqual([
      before.box.top,
      before.box.left,
      before.box.width,
      before.box.height,
    ]);
    expect(panel.scrollTop).toBe(before.scroll);
    expect(to.value).toBe("2027-01-31");
  });

  it("focus that goes to no element of the page, as to the calendar, keeps the panel open", async () => {
    const onFiltersChange = vi.fn<OnFilters>();
    await render(
      <Passes
        defaultFilters={{ renews: { preset: "custom", from: "2026-12-28" } }}
        onFiltersChange={onFiltersChange}
      />,
    );
    const panel = await openFilter("Renews");
    const [from] = datesIn(panel);
    from.focus();
    // What the page hears when the browser's own popup takes focus: a blur with nothing next.
    from.dispatchEvent(new FocusEvent("focusout", { bubbles: true, relatedTarget: null }));
    window.dispatchEvent(new FocusEvent("blur"));
    await pause();
    expect(isOpen("Renews")).toBe(true);
    expect(onFiltersChange).not.toHaveBeenCalled();
    // A day picked there arrives as one whole date, and the panel is still open.
    await pick(from, "2026-12-30");
    await expect
      .poll(() => onFiltersChange.mock.lastCall)
      .toEqual([{ renews: { preset: "custom", from: "2026-12-30" } }]);
    expect(isOpen("Renews")).toBe(true);
  });
});

/** From and To fit inside a box, 44px tall, with their words and icon inside them. */
function fits(within: HTMLElement, frame: HTMLElement): number[][] {
  const edges = frame.getBoundingClientRect();
  return datesIn(within).map((field) => {
    const box = field.getBoundingClientRect();
    expect(getComputedStyle(field).appearance).toBe("none");
    expect(box.left).toBeGreaterThanOrEqual(edges.left);
    expect(box.right).toBeLessThanOrEqual(edges.right);
    expect(box.height).toBeGreaterThanOrEqual(44);
    const wrapper = field.parentElement ?? field;
    for (const part of [
      findIn(".tl-input__placeholder", wrapper),
      findIn(".tl-input__picker-icon", wrapper),
    ]) {
      const rect = part.getBoundingClientRect();
      expect(getComputedStyle(part).display).toBe("block");
      expect(rect.left).toBeGreaterThanOrEqual(box.left);
      expect(rect.right).toBeLessThanOrEqual(box.right);
    }
    return [box.x, box.y, box.width, box.height];
  });
}

// No engine here is an iPhone, so its rules are applied by hand (test/iphone-rules.ts): this proves
// the layout they make, not what a real iPhone draws.
describe("custom dates with the iPhone's rules applied by hand", () => {
  let unforce: (() => void) | undefined;
  afterEach(() => {
    unforce?.();
    unforce = undefined;
  });

  it.each([320, 390])(
    "at %ipx From and To fit the phone's sheet, and stay put as a date comes and goes",
    async (width) => {
      await page.viewport(width, 760);
      unforce = forceIphoneRules(fieldCss);
      await render(<Passes />);
      const sheet = await openPage("Renews");
      await userEvent.click(choiceIn(sheet, "Custom dates"));
      await expect.poll(() => fieldsIn(sheet).length).toBe(2);
      const body = findIn(".tl-data-table__dates", sheet);
      const empty = fits(sheet, body);
      // As wide as the room under the choices' text, not as wide as the browser likes.
      expect(empty[0]?.[2]).toBeCloseTo(
        body.getBoundingClientRect().width - parseFloat(getComputedStyle(body).paddingLeft),
        1,
      );
      expect(emptyWords(sheet)).toEqual(["Choose a date", "Choose a date"]);
      expect(sheet.scrollWidth).toBeLessThanOrEqual(sheet.clientWidth);
      expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(width);
      const [from] = datesIn(sheet);
      const marked = (): boolean => from.parentElement?.hasAttribute("data-empty") ?? false;
      expect(marked()).toBe(true);
      await pick(from, "2026-12-28");
      await expect.poll(marked).toBe(false);
      expect(fits(sheet, body)).toEqual(empty);
      await pick(from, "");
      await expect.poll(marked).toBe(true);
      expect(fits(sheet, body)).toEqual(empty);
    },
  );

  it("the picker's Reset empties From on an iPhone, the filter follows, and a new date applies (D-547)", async () => {
    const real = pretendIphone();
    try {
      const onFiltersChange = vi.fn<OnFilters>();
      await render(
        <Passes
          defaultFilters={{ renews: { preset: "custom", from: "2026-12-28", to: "2027-01-31" } }}
          onFiltersChange={onFiltersChange}
        />,
      );
      const panel = await openFilter("Renews");
      const [from, to] = datesIn(panel);
      await expect
        .poll(() => [from, to].map((field) => [field.value, field.getAttribute("value")]))
        .toEqual([
          ["2026-12-28", ""],
          ["2027-01-31", ""],
        ]);
      imitateReset(from);
      await expect.poll(() => from.value).toBe("");
      await expect.poll(() => from.parentElement?.matches("[data-empty]")).toBe(true);
      expect(emptyWords(panel)).toEqual(["Choose a date", "Choose a date"]);
      await expect
        .poll(() => onFiltersChange.mock.lastCall)
        .toEqual([{ renews: { preset: "custom", to: "2027-01-31" } }]);
      const [again] = datesIn(panel);
      await pick(again, "2027-01-02");
      await expect
        .poll(() => onFiltersChange.mock.lastCall)
        .toEqual([{ renews: { preset: "custom", from: "2027-01-02", to: "2027-01-31" } }]);
      await expect
        .poll(() => [again.value, again.getAttribute("value")])
        .toEqual(["2027-01-02", ""]);
      expect(isOpen("Renews")).toBe(true);
    } finally {
      real();
    }
  });

  it("From and To fit a column's panel at a desktop width, as on an iPad", async () => {
    unforce = forceIphoneRules(fieldCss);
    await render(<Passes />);
    const panel = await openFilter("Renews");
    await userEvent.click(choiceIn(panel, "Custom dates"));
    await expect.poll(() => fieldsIn(panel).length).toBe(2);
    const body = findIn(".tl-data-table__dates", panel);
    const empty = fits(panel, body);
    expect(empty[0]?.[2]).toBeCloseTo(
      body.getBoundingClientRect().width - parseFloat(getComputedStyle(body).paddingLeft),
      1,
    );
    const [, to] = datesIn(panel);
    await pick(to, "2027-01-31");
    await expect.poll(() => to.parentElement?.hasAttribute("data-empty")).toBe(false);
    expect(fits(panel, body)).toEqual(empty);
  });
});
