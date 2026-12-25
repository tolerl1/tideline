// Custom dates' From and To on a computer, where each is a DateField's text box with tideline's calendar
// (D-592 to D-597). The device's own fields, on phones and tablets, are in DateFilter.browser.test.tsx.
// An emulated iPhone never draws tideline's field, so none of this runs there.
import "../../tokens.css";
import "../../components.css";
import { page, userEvent } from "vitest/browser";
import { render } from "vitest-browser-react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { contrast } from "../../../test/color.js";
import { isChromium, isIphone, setTouch } from "../../../test/emulate.js";
import { findIn, focusInside } from "../../../test/find.js";
import { setForcedColors } from "../../../test/forced-colors.js";
import { paint, paintedBackground, textContrast } from "../../../test/states.js";
import { PALETTES, THEMES } from "../../tokens/palettes.js";
import {
  DataTable,
  type DataTableColumn,
  type DataTableFilters,
  type DataTableProps,
} from "./DataTable.js";

const root = document.documentElement;

interface Pass {
  id: string;
  name: string;
  renews: string;
}
const PASSES: Pass[] = [
  { id: "p1", name: "Library card", renews: "2027-02-14" },
  { id: "p2", name: "Park pass", renews: "2026-12-28" },
];
const COLUMNS: DataTableColumn<Pass>[] = [
  { key: "name", label: "Name" },
  { key: "renews", label: "Renews", type: "date", dates: "future" },
];

/** The table's message, or a field's own, whichever shows. */
const anyMessage = (): string => ownMessage("From") + sharedMessage();
const filterName = (): string | null => filterButton().getAttribute("aria-label");
/** The whole box people see as a field. */
const box = (end: End): DOMRect => {
  const group = field(end).parentElement;
  if (group === null) {
    throw new Error("no box");
  }
  return group.getBoundingClientRect();
};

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
/** The same table in a box narrow enough to have the sheet. */
function Narrow(props: Props): React.ReactNode {
  return (
    <div style={{ inlineSize: 380 }}>
      <Passes {...props} />
    </div>
  );
}

type End = "From" | "To";
const custom = (from?: string, to?: string): DataTableFilters => ({
  renews: {
    preset: "custom",
    ...(from === undefined ? {} : { from }),
    ...(to === undefined ? {} : { to }),
  },
});
const BOTH = custom("2026-12-28", "2026-12-31");

const filterButton = (): HTMLElement => findIn(".tl-data-table__filter:last-of-type", heading());
const heading = (): HTMLElement => {
  const cell = [...document.querySelectorAll("th")].find((each) =>
    each.textContent.includes("Renews"),
  );
  if (cell === undefined) {
    throw new Error("no Renews heading");
  }
  return cell;
};
const panel = (): HTMLElement =>
  findIn(`#${CSS.escape(filterButton().getAttribute("aria-controls") ?? "")}`);
const panelOpen = (): boolean => panel().matches(":popover-open");
const sheet = (): HTMLElement => findIn("dialog[open]");
/** The open panel, or the open sheet. */
const place = (): HTMLElement => document.querySelector<HTMLElement>("dialog[open]") ?? panel();

const field = (end: End): HTMLInputElement => {
  const label = [...place().querySelectorAll<HTMLLabelElement>(".tl-field__label")].find(
    (each) => each.textContent === end,
  );
  if (!(label?.control instanceof HTMLInputElement)) {
    throw new Error(`no ${end} field`);
  }
  return label.control;
};
const ownOf = (end: End): HTMLElement => {
  const own = field(end).closest<HTMLElement>(".tl-date-field");
  if (own === null) {
    throw new Error(`${end} is not a DateField`);
  }
  return own;
};
const popup = (end: End): HTMLElement => findIn(".tl-date-field__popup", ownOf(end));
const calendarOpen = (end: End): boolean => popup(end).matches(":popover-open");
const calendarButton = (end: End): HTMLElement => findIn(".tl-input-button", ownOf(end));
const day = (end: End, text: string): HTMLElement =>
  findIn(`.tl-calendar__day[data-day="${text}"]`, popup(end));
const selected = (end: End, text: string): boolean =>
  day(end, text).parentElement?.getAttribute("aria-selected") === "true";
const month = (end: End): string => findIn(".tl-calendar__title", popup(end)).textContent;
const ownMessage = (end: End): string => findIn(".tl-date-field__message", ownOf(end)).textContent;
const sharedMessage = (): string => findIn(".tl-data-table__number-message", place()).textContent;
const values = (): string[] => [field("From").value, field("To").value];
const buttonIn = (within: ParentNode, name: string): HTMLElement => {
  const button = [...within.querySelectorAll<HTMLElement>("button")].find(
    (each) => each.textContent === name,
  );
  if (button === undefined) {
    throw new Error(`no ${name} button`);
  }
  return button;
};
const choice = (label: string): HTMLInputElement => {
  const row = [...place().querySelectorAll(".tl-selection")].find(
    (each) => each.textContent.trim() === label,
  );
  const input = row?.querySelector("input");
  if (!(input instanceof HTMLInputElement)) {
    throw new Error(`no choice ${label}`);
  }
  return input;
};
/** Waits past the table's pause. */
const pause = async (): Promise<void> => new Promise((done) => setTimeout(done, 400));

async function openPanel(): Promise<void> {
  await userEvent.click(filterButton());
  await expect.poll(panelOpen).toBe(true);
  await focusInside(panel);
}
async function openSheet(): Promise<void> {
  await userEvent.click(findIn(".tl-data-table__sheet-button"));
  await expect.poll(() => document.querySelector("dialog[open]")).not.toBeNull();
  const row = [...sheet().querySelectorAll<HTMLElement>(".tl-data-table__sheet-row")].find((each) =>
    each.getAttribute("aria-label")?.startsWith("Renews,"),
  );
  await userEvent.click(row ?? sheet());
  await expect
    .poll(() => sheet().querySelector(".tl-data-table__sheet-heading")?.textContent)
    .toBe("Renews");
}
async function openCalendar(end: End): Promise<void> {
  await userEvent.click(field(end));
  await expect.poll(() => calendarOpen(end)).toBe(true);
  await expect.poll(() => popup(end).style.left).not.toBe("");
}
/** Types into a field, over what it has, with its calendar left closed. */
async function type(end: End, text: string): Promise<void> {
  field(end).focus();
  field(end).select();
  await userEvent.keyboard(text === "" ? "{Backspace}" : text);
}

/** A panel with Custom dates chosen, and what it reports. */
async function start(
  filters: DataTableFilters = {},
  props: Props = {},
): Promise<ReturnType<typeof vi.fn<OnFilters>>> {
  const onFiltersChange = vi.fn<OnFilters>();
  await render(<Passes defaultFilters={filters} onFiltersChange={onFiltersChange} {...props} />);
  await openPanel();
  if (!("renews" in filters)) {
    await userEvent.click(choice("Custom dates"));
  }
  return onFiltersChange;
}
async function startSheet(
  filters: DataTableFilters = {},
  props: Props = {},
): Promise<ReturnType<typeof vi.fn<OnFilters>>> {
  const onFiltersChange = vi.fn<OnFilters>();
  await render(<Narrow defaultFilters={filters} onFiltersChange={onFiltersChange} {...props} />);
  await openSheet();
  if (!("renews" in filters)) {
    await userEvent.click(choice("Custom dates"));
  }
  return onFiltersChange;
}

describe.skipIf(isIphone)("custom dates on a computer", () => {
  // Today is Thursday, December 24, 2026.
  beforeEach(async () => {
    vi.useFakeTimers({ toFake: ["Date"], now: new Date(2026, 11, 24, 12) });
    await page.viewport(1280, 900);
  });
  afterEach(() => {
    vi.useRealTimers();
    delete root.dataset["palette"];
    delete root.dataset["theme"];
    root.removeAttribute("dir");
  });

  describe("the fields (AC-1, AC-3, AC-14)", () => {
    it.each([
      ["panel", start],
      ["sheet", startSheet],
    ] as const)("are DateFields in the %s, empty at first", async (_name, open) => {
      await open();
      for (const end of ["From", "To"] as const) {
        expect(field(end).type).toBe("text");
        expect(field(end).placeholder).toBe("Choose a date");
        expect(calendarButton(end).getAttribute("aria-label")).toBe("Open the calendar");
      }
      expect(values()).toEqual(["", ""]);
    });

    it("shade the range in both calendars, and mark one end alone", async () => {
      await start(custom("2026-12-28"));
      await openCalendar("From");
      expect(popup("From").querySelectorAll("[data-between]")).toHaveLength(0);
      expect(selected("From", "2026-12-28")).toBe(true);
      // An empty To opens on From's month, not today's.
      await type("From", "1/5/2027{Enter}");
      await openCalendar("To");
      expect(month("To")).toBe("January 2027");
      expect(day("To", "2027-01-05").tabIndex).toBe(0);
      await userEvent.click(day("To", "2027-01-08"));
      for (const end of ["From", "To"] as const) {
        // oxlint-disable-next-line no-await-in-loop -- one calendar at a time
        await openCalendar(end);
        expect(selected(end, "2027-01-05")).toBe(true);
        expect(selected(end, "2027-01-08")).toBe(true);
        expect(day(end, "2027-01-06").getAttribute("aria-label")).toContain("in range");
        expect(day(end, "2027-01-07").getAttribute("aria-label")).toContain("in range");
        expect(day(end, "2027-01-09").getAttribute("aria-label")).not.toContain("in range");
        // oxlint-disable-next-line no-await-in-loop -- it lies over the next field
        await userEvent.keyboard("{Escape}");
      }
    });

    it("open an empty From on today's month, whatever To is", async () => {
      await start(custom(undefined, "2027-02-14"));
      await openCalendar("From");
      expect(month("From")).toBe("December 2026");
    });

    it("are named, with their calendars, inside Custom dates", async () => {
      const screen = await render(<Passes defaultFilters={BOTH} />);
      await openPanel();
      const group = screen.getByRole("group", { name: "Custom dates" });
      for (const end of ["From", "To"] as const) {
        const named = group.getByRole("textbox", { name: end, exact: true });
        // oxlint-disable-next-line no-await-in-loop -- one field at a time
        await userEvent.click(named);
        // oxlint-disable-next-line no-await-in-loop -- one field at a time
        await expect
          .element(group.getByRole("dialog", { name: `Choose a date, ${end}`, exact: true }))
          .toBeVisible();
        // oxlint-disable-next-line no-await-in-loop -- it lies over the next field
        await userEvent.keyboard("{Escape}");
      }
    });
  });

  describe("applying in the panel (AC-4 to AC-6)", () => {
    it("applies a pick, Today and Clear, with the panel open", async () => {
      const onFiltersChange = await start();
      await openCalendar("From");
      await userEvent.click(day("From", "2026-12-28"));
      await expect.poll(() => onFiltersChange.mock.calls).toEqual([[custom("2026-12-28")]]);
      expect(calendarOpen("From")).toBe(false);
      expect(document.activeElement).toBe(field("From"));
      await openCalendar("From");
      await userEvent.click(buttonIn(popup("From"), "Today"));
      await expect.poll(() => onFiltersChange.mock.lastCall).toEqual([custom("2026-12-24")]);
      await openCalendar("From");
      await userEvent.click(buttonIn(popup("From"), "Clear"));
      await expect.poll(() => onFiltersChange.mock.lastCall).toEqual([{}]);
      expect(onFiltersChange).toHaveBeenCalledTimes(3);
      expect(panelOpen()).toBe(true);
      expect(choice("Custom dates").checked).toBe(true);
    });

    it("applies typed text on leaving the field, never while typing", async () => {
      const onFiltersChange = await start();
      await type("From", "12/28");
      await pause();
      expect(onFiltersChange).not.toHaveBeenCalled();
      field("To").focus();
      await expect.poll(() => onFiltersChange.mock.calls).toEqual([[custom("2026-12-28")]]);
      expect(field("From").value).toBe("Dec 28, 2026");
      expect(panelOpen()).toBe(true);
    });

    it("a preset or Clear filter pressed during the pause wins", async () => {
      const onFiltersChange = await start(BOTH);
      await type("From", "12/29");
      await userEvent.click(choice("Next 7 days"));
      await pause();
      expect(onFiltersChange.mock.calls).toEqual([[{ renews: { preset: "next7" } }]]);
      await userEvent.click(choice("Custom dates"));
      await type("From", "12/29");
      field("To").focus();
      await expect.poll(() => onFiltersChange.mock.lastCall).toEqual([custom("2026-12-29")]);
      onFiltersChange.mockClear();
      await type("To", "12/30");
      await userEvent.click(findIn(".tl-data-table__clear-filter", panel()));
      await expect.poll(panelOpen).toBe(false);
      await pause();
      expect(onFiltersChange.mock.calls).toEqual([[{}]]);
    });

    it("Enter takes the date and closes the calendar first, then the panel", async () => {
      const onSubmit = vi.fn<(event: React.SyntheticEvent) => void>((event) =>
        event.preventDefault(),
      );
      const onFiltersChange = vi.fn<OnFilters>();
      await render(
        <form onSubmit={onSubmit}>
          <Passes defaultFilters={BOTH} onFiltersChange={onFiltersChange} />
          <button type="submit">Save</button>
        </form>,
      );
      await openPanel();
      await openCalendar("From");
      await type("From", "12/29{Enter}");
      await expect
        .poll(() => onFiltersChange.mock.calls)
        .toEqual([[custom("2026-12-29", "2026-12-31")]]);
      expect(calendarOpen("From")).toBe(false);
      expect(panelOpen()).toBe(true);
      // A day picked with Enter closes no panel either.
      await userEvent.keyboard("{ArrowDown}");
      await expect.poll(() => document.activeElement).toBe(day("From", "2026-12-29"));
      await userEvent.keyboard("{ArrowRight}{Enter}");
      await expect
        .poll(() => onFiltersChange.mock.lastCall)
        .toEqual([custom("2026-12-30", "2026-12-31")]);
      expect(panelOpen()).toBe(true);
      // The calendar closed, Enter in the field closes the panel.
      await userEvent.keyboard("{Enter}");
      await expect.poll(panelOpen).toBe(false);
      expect(document.activeElement).toBe(filterButton());
      expect(onFiltersChange).toHaveBeenCalledTimes(2);
      expect(onSubmit).not.toHaveBeenCalled();
    });

    it("Escape closes the calendar, then the panel", async () => {
      await start(BOTH);
      await openCalendar("From");
      await userEvent.keyboard("{Escape}");
      await expect.poll(() => calendarOpen("From")).toBe(false);
      expect(panelOpen()).toBe(true);
      await userEvent.keyboard("{Escape}");
      await expect.poll(panelOpen).toBe(false);
    });

    it("the calendar's own presses keep the panel, and a press outside closes both", async () => {
      await start(BOTH);
      await openCalendar("To");
      await userEvent.click(findIn(".tl-calendar__title", popup("To")));
      await userEvent.click(findIn('[aria-label="Next month"]', popup("To")));
      await expect.poll(() => month("To")).toBe("January 2027");
      expect(panelOpen()).toBe(true);
      await userEvent.click(document.body, { position: { x: 5, y: 700 } });
      await expect.poll(panelOpen).toBe(false);
      await expect.poll(() => popup("To").matches(":popover-open")).toBe(false);
    });
  });

  describe("applying in the sheet (AC-7)", () => {
    it("waits for Apply, which reports once", async () => {
      const onFiltersChange = await startSheet();
      await openCalendar("From");
      await userEvent.click(day("From", "2026-12-28"));
      await type("To", "12/31");
      await pause();
      expect(onFiltersChange).not.toHaveBeenCalled();
      await userEvent.click(buttonIn(sheet(), "Apply"));
      await expect.poll(() => document.querySelector("dialog[open]")).toBeNull();
      expect(onFiltersChange.mock.calls).toEqual([[BOTH]]);
    });

    it("Enter closes the calendar, then applies; Escape closes the calendar, then the sheet", async () => {
      const onFiltersChange = await startSheet();
      await openCalendar("From");
      await userEvent.keyboard("12/28{Enter}");
      await expect.poll(() => calendarOpen("From")).toBe(false);
      await pause();
      expect(sheet().isConnected).toBe(true);
      expect(onFiltersChange).not.toHaveBeenCalled();
      await userEvent.keyboard("{Enter}");
      await expect.poll(() => onFiltersChange.mock.calls).toEqual([[custom("2026-12-28")]]);
      await expect.poll(() => document.querySelector("dialog[open]")).toBeNull();
      await openSheet();
      await openCalendar("To");
      await userEvent.keyboard("12/31{Escape}");
      await expect.poll(() => calendarOpen("To")).toBe(false);
      expect(sheet().isConnected).toBe(true);
      await userEvent.keyboard("{Escape}");
      await expect.poll(() => document.querySelector("dialog[open]")).toBeNull();
      expect(onFiltersChange).toHaveBeenCalledTimes(1);
    });

    it.each([
      ["text that isn't a date", "13/45"],
      ["a From after To", "1/5/2027"],
    ])("stays on Apply and Enter with %s, and Back drops it", async (_name, text) => {
      const onFiltersChange = await startSheet(BOTH);
      await type("From", text);
      await userEvent.click(buttonIn(sheet(), "Apply"));
      await expect.poll(anyMessage).not.toBe("");
      await type("From", `${text}{Enter}`);
      await pause();
      expect(anyMessage()).not.toBe("");
      expect(field("From").getAttribute("aria-invalid")).toBe("true");
      await userEvent.click(findIn('[aria-label="Back"]', sheet()));
      await expect
        .poll(() => sheet().querySelector('[data-page="renews"]')?.getAttribute("aria-label"))
        .toBe("Renews, Dec 28 to Dec 31");
      await userEvent.click(buttonIn(sheet(), "Apply"));
      await expect.poll(() => document.querySelector("dialog[open]")).toBeNull();
      expect(onFiltersChange).not.toHaveBeenCalled();
    });
  });

  describe("wrong dates (AC-8 to AC-11)", () => {
    it.each([
      ["emptied", "", ["", "Dec 30, 2026"], custom(undefined, "2026-12-30")],
      ["fixed", "12/29", ["Dec 29, 2026", "Dec 30, 2026"], custom("2026-12-29", "2026-12-30")],
    ] as const)(
      "hold back the other field's date until the text is %s",
      async (_name, text, shown, filter) => {
        const onFiltersChange = await start();
        await type("From", "abc");
        await openCalendar("To");
        await expect.poll(() => ownMessage("From")).toBe("Enter a date like 12/28/2026");
        expect(sharedMessage()).toBe("");
        expect(ownMessage("To")).toBe("");
        await userEvent.click(day("To", "2026-12-30"));
        await pause();
        expect(onFiltersChange).not.toHaveBeenCalled();
        await type("From", text);
        field("To").focus();
        await expect.poll(() => onFiltersChange.mock.calls).toEqual([[filter]]);
        expect(ownMessage("From")).toBe("");
        expect(values()).toEqual(shown);
      },
    );

    it("a waiting date applies when the text is put back as it was", async () => {
      const onFiltersChange = await start(BOTH);
      await type("From", "abc");
      field("To").focus();
      await type("To", "12/30");
      field("From").focus();
      await pause();
      expect(onFiltersChange).not.toHaveBeenCalled();
      await type("From", "Dec 28, 2026");
      field("To").focus();
      await expect
        .poll(() => onFiltersChange.mock.calls)
        .toEqual([[custom("2026-12-28", "2026-12-30")]]);
    });

    it("Enter stays in the panel, and another choice drops the text", async () => {
      const onFiltersChange = await start();
      await type("From", "abc{Enter}");
      await expect.poll(() => ownMessage("From")).toBe("Enter a date like 12/28/2026");
      await pause();
      expect(panelOpen()).toBe(true);
      await userEvent.click(choice("Any time"));
      await userEvent.click(choice("Custom dates"));
      expect(values()).toEqual(["", ""]);
      expect(ownMessage("From")).toBe("");
      expect(onFiltersChange).not.toHaveBeenCalled();
    });

    it("a From after To marks both, says so once and applies nothing until it's fixed", async () => {
      const onFiltersChange = await start(BOTH);
      await openCalendar("From");
      await userEvent.click(findIn('[aria-label="Next month"]', popup("From")));
      // No day is refused for being after To.
      await userEvent.click(day("From", "2027-01-05"));
      await expect.poll(sharedMessage).toBe("From is after To");
      for (const end of ["From", "To"] as const) {
        expect(field(end).getAttribute("aria-invalid")).toBe("true");
        expect(ownMessage(end)).toBe("");
        const by = field(end).getAttribute("aria-describedby") ?? "";
        expect(document.getElementById(by)?.textContent).toBe("From is after To");
      }
      await userEvent.keyboard("{Enter}");
      await pause();
      expect(panelOpen()).toBe(true);
      expect(onFiltersChange).not.toHaveBeenCalled();
      await type("To", "1/8/2027{Enter}");
      await expect
        .poll(() => onFiltersChange.mock.calls)
        .toEqual([[custom("2027-01-05", "2027-01-08")]]);
    });

    it("closing the panel applies a finished date once", async () => {
      const onFiltersChange = await start(BOTH);
      await type("From", "12/29");
      await userEvent.keyboard("{Escape}");
      await expect.poll(panelOpen).toBe(false);
      await expect
        .poll(() => onFiltersChange.mock.calls)
        .toEqual([[custom("2026-12-29", "2026-12-31")]]);
      // From the app or the browser, with focus still in the field.
      await openPanel();
      await type("From", "12/30");
      panel().hidePopover();
      await pause();
      expect(onFiltersChange.mock.calls.slice(1)).toEqual([[custom("2026-12-30", "2026-12-31")]]);
    });

    it.each([
      ["text that isn't a date", "abc"],
      ["a From after To", "1/5/2027"],
    ])("closing the panel with %s drops both edits", async (_name, text) => {
      const onFiltersChange = await start(BOTH);
      await type("From", text);
      field("To").focus();
      await type("To", "12/30");
      await userEvent.click(document.body, { position: { x: 5, y: 700 } });
      await expect.poll(panelOpen).toBe(false);
      await pause();
      expect(onFiltersChange).not.toHaveBeenCalled();
      await openPanel();
      expect(values()).toEqual(["Dec 28, 2026", "Dec 31, 2026"]);
      expect(ownMessage("From") + sharedMessage()).toBe("");
    });

    it("one press on Clear filter works as the message appears", async () => {
      const onFiltersChange = await start(BOTH);
      await type("From", "abc");
      await userEvent.click(findIn(".tl-data-table__clear-filter", panel()), { delay: 80 });
      await expect.poll(() => onFiltersChange.mock.calls).toEqual([[{}]]);
      await expect.poll(panelOpen).toBe(false);
    });

    it("one long press on Clear filter works as From is after To appears", async () => {
      const onFiltersChange = await start(BOTH);
      await type("From", "1/5/2027");
      await userEvent.click(findIn(".tl-data-table__clear-filter", panel()), { delay: 600 });
      await expect.poll(() => onFiltersChange.mock.calls).toEqual([[{}]]);
      await expect.poll(panelOpen).toBe(false);
    });

    it("a long press on Clear filter works while the app's From is after To shows", async () => {
      const onFiltersChange = await start(custom("2026-12-31", "2026-12-28"));
      expect(sharedMessage()).toBe("From is after To");
      field("From").focus();
      const clear = findIn(".tl-data-table__clear-filter", panel());
      const { width, height } = clear.getBoundingClientRect();
      // Near its foot, which would rise past the mouse if the message went.
      const position = { x: width / 2, y: height - 3 };
      await userEvent.click(clear, { delay: 600, position });
      await expect.poll(() => onFiltersChange.mock.calls).toEqual([[{}]]);
    });

    it("a press whose end is never heard doesn't hide the next message", async () => {
      await start(BOTH);
      await type("From", "abc");
      field("From").dispatchEvent(new PointerEvent("pointerdown", { bubbles: true }));
      await userEvent.keyboard("{Tab}{Tab}");
      const message = findIn(".tl-date-field__message", ownOf("From"));
      await expect.poll(() => message.textContent).not.toBe("");
      await expect.poll(() => getComputedStyle(message).visibility).toBe("visible");
    });

    it("a waiting date applies when the field's own day is picked over the wrong text", async () => {
      const onFiltersChange = await start(BOTH);
      await type("From", "abc");
      field("To").focus();
      await type("To", "12/30");
      await openCalendar("From");
      await pause();
      expect(onFiltersChange).not.toHaveBeenCalled();
      await userEvent.click(day("From", "2026-12-28"));
      await expect
        .poll(() => onFiltersChange.mock.calls)
        .toEqual([[custom("2026-12-28", "2026-12-30")]]);
    });

    it("one press on the other field opens its calendar as the message appears", async () => {
      await start(BOTH);
      await type("From", "abc");
      // At the box's top edge, which the message pushes out from under the mouse.
      await userEvent.click(field("To"), { delay: 80, position: { x: 20, y: 3 } });
      await expect.poll(() => calendarOpen("To")).toBe(true);
      await expect.poll(() => ownMessage("From")).toBe("Enter a date like 12/28/2026");
      await expect
        .poll(() => findIn(".tl-date-field__message", ownOf("From")).checkVisibility())
        .toBe(true);
    });
  });

  describe("language and words (AC-12, AC-13)", () => {
    it.each([
      ["en-GB", "1/2/2027", "2027-02-01", "1 Feb 2027", "Filter Renews, From 1 Feb 2027"],
      ["de-DE", "1.2.2027", "2027-02-01", "1. Feb. 2027", "Filter Renews, From 1. Feb. 2027"],
      ["en-US", "1/2/2027", "2027-01-02", "Jan 2, 2027", "Filter Renews, From Jan 2, 2027"],
    ])("reads and writes days as %s does", async (locale, typed, value, shown, summary) => {
      const onFiltersChange = await start({}, { dateOptions: { locale } });
      await type("From", typed);
      field("To").focus();
      await expect.poll(() => onFiltersChange.mock.calls).toEqual([[custom(value)]]);
      expect(field("From").value).toBe(shown);
      await expect.poll(filterName).toBe(summary);
    });

    it("takes the app's today and first weekday", async () => {
      await start(custom("2030-03-05", "2031-01-02"), {
        dateOptions: { today: "2030-03-04", weekStartsOn: 1 },
      });
      expect(filterName()).toBe("Filter Renews, Mar 5 to Jan 2, 2031");
      await openCalendar("From");
      expect(day("From", "2030-03-04").ariaCurrent).toBe("date");
      expect(findIn(".tl-calendar__grid", popup("From")).textContent).toMatch(/^Mo/);
      await userEvent.click(buttonIn(popup("From"), "Today"));
      expect(field("From").value).toBe("Mar 4, 2030");
    });

    it("writes the sheet's row and the chip in the app's language", async () => {
      await render(<Narrow defaultFilters={BOTH} dateOptions={{ locale: "en-GB" }} />);
      expect(findIn(".tl-data-table__chips").textContent).toContain("28 Dec to 31 Dec");
      await openSheet();
      await userEvent.click(findIn('[aria-label="Back"]', sheet()));
      await expect
        .poll(() => sheet().querySelector('[data-page="renews"]')?.getAttribute("aria-label"))
        .toBe("Renews, 28 Dec to 31 Dec");
    });

    it("takes the field's and calendar's words from filterText", async () => {
      await start(
        {},
        {
          filterText: {
            datePlaceholder: "Pick a day",
            dateField: { openCalendar: "Show days", clear: "Empty", invalid: () => "Not a day" },
          },
        },
      );
      expect(field("From").placeholder).toBe("Pick a day");
      expect(calendarButton("From").getAttribute("aria-label")).toBe("Show days");
      await openCalendar("From");
      expect(buttonIn(popup("From"), "Empty").isConnected).toBe(true);
      expect(buttonIn(popup("From"), "Today").isConnected).toBe(true);
      await type("From", "abc{Enter}");
      await expect.poll(() => ownMessage("From")).toBe("Not a day");
    });
  });

  describe("looks (AC-15)", () => {
    it.each([
      ["panel", "ltr", start],
      ["panel", "rtl", start],
      ["sheet", "ltr", startSheet],
      ["sheet", "rtl", startSheet],
    ] as const)("fit the %s, whatever a message says, in %s", async (_name, dir, open) => {
      root.dir = dir;
      await open();
      const width = place().getBoundingClientRect().width;
      const fits = (): void => {
        for (const end of ["From", "To"] as const) {
          expect(field(end).scrollWidth).toBeLessThanOrEqual(field(end).clientWidth);
          const inner = place().getBoundingClientRect();
          expect(box(end).left).toBeGreaterThanOrEqual(inner.left);
          expect(box(end).right).toBeLessThanOrEqual(inner.right);
          expect(box(end).width).toBeCloseTo(box("From").width, 0);
        }
        expect(place().getBoundingClientRect().width).toBeCloseTo(width, 0);
        expect(place().scrollWidth).toBeLessThanOrEqual(place().clientWidth);
      };
      fits();
      await type("From", "12/28/2026");
      field("To").focus();
      await expect.poll(() => field("From").value).toBe("Dec 28, 2026");
      fits();
      await type("To", "abc{Enter}");
      await expect.poll(() => ownMessage("To")).not.toBe("");
      fits();
      await openCalendar("From");
      const at = popup("From").getBoundingClientRect();
      const inner = place().getBoundingClientRect();
      expect(at.left).toBeGreaterThanOrEqual(inner.left);
      expect(at.right).toBeLessThanOrEqual(inner.right);
    });

    it.each([
      ["panel", 900, 360, start],
      ["sheet", 390, 420, startSheet],
    ] as const)(
      "keep the calendar inside a short window, from the %s",
      async (_name, width, height, open) => {
        await page.viewport(width, height);
        await open(BOTH);
        await openCalendar("To");
        await expect
          .poll(() => {
            const at = popup("To").getBoundingClientRect();
            return [
              at.top >= 0,
              at.left >= 0,
              at.bottom <= height,
              at.right <= width,
              at.height > 0,
            ];
          })
          .toEqual([true, true, true, true, true]);
      },
    );

    it.each([
      ["panel", start],
      ["sheet", startSheet],
    ] as const)("are 44px tall at 760px and narrower in the %s", async (_name, open) => {
      await page.viewport(760, 900);
      await open(BOTH);
      expect(box("From").height).toBeGreaterThanOrEqual(44);
      expect(box("To").height).toBeGreaterThanOrEqual(44);
    });

    // A laptop with a mouse first and a touch screen too keeps tideline's field.
    it.skipIf(!isChromium)("are the device's own on a touch screen", async () => {
      await setTouch(true);
      await start();
      expect(field("From").type).toBe("date");
    });

    it.each(PALETTES.flatMap((palette) => THEMES.map((theme) => [palette, theme] as const)))(
      "keep their contrast, wrong dates included, in %s %s",
      async (palette, theme) => {
        root.dataset["palette"] = palette;
        // The table is in a section of its own mode, in a page of the other.
        root.dataset["theme"] = theme === "dark" ? "light" : "dark";
        await render(
          <div data-theme={theme}>
            <Passes defaultFilters={custom("2026-12-28")} />
          </div>,
        );
        await openPanel();
        const behind = paintedBackground(panel());
        const edges = (): void => {
          for (const end of ["From", "To"] as const) {
            const edge = paint(getComputedStyle(field(end)).borderTopColor);
            expect(contrast(edge, behind)).toBeGreaterThanOrEqual(3);
          }
        };
        expect(textContrast(field("From"))).toBeGreaterThanOrEqual(4.5);
        expect(textContrast(calendarButton("From"))).toBeGreaterThanOrEqual(3);
        edges();
        await type("From", "abc{Enter}");
        await expect.poll(() => ownMessage("From")).not.toBe("");
        const message = findIn(".tl-date-field__message", ownOf("From"));
        expect(textContrast(message)).toBeGreaterThanOrEqual(4.5);
        edges();
      },
    );

    describe("in high-contrast mode", () => {
      afterEach(async () => setForcedColors(false));

      it.skipIf(!isChromium)("keep an edge, and the message its text", async () => {
        await setForcedColors(true);
        await start(BOTH);
        await type("From", "abc{Enter}");
        await expect.poll(() => ownMessage("From")).not.toBe("");
        const style = getComputedStyle(field("From"));
        expect(style.borderTopStyle).toBe("solid");
        expect(
          contrast(paint(style.borderTopColor), paintedBackground(panel())),
        ).toBeGreaterThanOrEqual(3);
        const message = findIn(".tl-date-field__message", ownOf("From"));
        expect(textContrast(message)).toBeGreaterThanOrEqual(4.5);
      });
    });
  });
});
