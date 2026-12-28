// The room above the buttons of a DataTable's two sheets, "Filter and sort" and row details (D-553).
import "../../tokens.css";
import "../../components.css";
import { page, userEvent } from "vitest/browser";
import { render } from "vitest-browser-react";
import { beforeEach, describe, expect, it } from "vitest";
import { findIn } from "../../../test/find.js";
import { actionsGap, buttonsTop, contentArea, footTop, titleGap } from "../../../test/sheet-gap.js";
import { DataTable, type DataTableColumn, type DataTableProps } from "./DataTable.js";

interface Task {
  id: string;
  task: string;
  list: string;
  hours: number;
}

const TASKS: Task[] = [
  { id: "k1", task: "Water the plants", list: "Home", hours: 1 },
  { id: "k2", task: "Book the venue", list: "Party", hours: 2 },
];

/** Thirty lists, so the List filter's page is taller than a short window. */
const LISTS = Array.from({ length: 30 }, (_, index) => ({ value: `List ${index + 1}` }));

const COLUMNS: DataTableColumn<Task>[] = [
  { key: "task", label: "Task" },
  { key: "list", label: "List", type: "options", options: LISTS },
  { key: "hours", label: "Hours", type: "number", unit: "h" },
];

/** Enough columns to make the details sheet scroll. */
const MANY_COLUMNS: DataTableColumn<Task>[] = [
  { key: "task", label: "Task" },
  ...Array.from({ length: 24 }, (_, index) => ({
    key: `extra${index}`,
    label: `Field ${index + 1}`,
    cell: () => `Value ${index + 1}`,
  })),
];

const ACTIONS = ["Mark done", "Rename", "Share", "Delete"].map((label) => ({
  label,
  onSelect: () => {},
}));

/** The table in a box of this width, narrow enough to stack its rows at any window width. */
function Tasks({
  width = 360,
  ...props
}: Partial<DataTableProps<Task>> & { width?: number }): React.ReactNode {
  return (
    <div style={{ inlineSize: width }}>
      <DataTable
        label="Tasks"
        columns={COLUMNS}
        rows={TASKS}
        rowKey={(row) => row.id}
        loadingLabel="Loading tasks"
        empty={{ title: "No tasks yet" }}
        {...props}
      />
    </div>
  );
}

/** A phone, and a narrow table in a computer's window, where its sheets are centred. */
const WIDTHS = [390, 1280];

beforeEach(async () => {
  await page.viewport(1280, 800);
});

/** The open sheet, once its opening is over. */
async function openSheet(): Promise<HTMLDialogElement> {
  await expect.poll(() => document.querySelector("dialog[open]")).not.toBeNull();
  const dialog = findIn("dialog[open]");
  if (!(dialog instanceof HTMLDialogElement)) {
    throw new Error("not a <dialog>");
  }
  await Promise.all(dialog.getAnimations({ subtree: true }).map((run) => run.finished));
  return dialog;
}

/** Opens "Filter and sort" on its first page. */
async function openFilters(): Promise<HTMLDialogElement> {
  await userEvent.click(findIn(".tl-data-table__sheet-button"));
  return openSheet();
}

/** Opens the first row's details with the keyboard. */
async function openDetails(): Promise<HTMLDialogElement> {
  findIn(".tl-data-table__stacked-row").focus();
  await userEvent.keyboard("{Enter}");
  return openSheet();
}

/** The last of these parts in the sheet. */
function last(selector: string, dialog: Element): Element {
  const part = [...dialog.querySelectorAll(selector)].at(-1);
  if (part === undefined) {
    throw new Error(`no ${selector}`);
  }
  return part;
}

const buttonNames = (dialog: Element): string[] =>
  [...findIn(".tl-sheet__actions", dialog).children].map((button) => button.textContent);

/** Whether each of the sheet's buttons is wholly on the screen. */
const buttonsShow = (dialog: Element): boolean =>
  [...findIn(".tl-sheet__actions", dialog).children].every((button) => {
    const box = button.getBoundingClientRect();
    return box.top >= 0 && box.bottom <= window.innerHeight && box.height > 0;
  });

describe('"Filter and sort"', () => {
  it.each(WIDTHS)(
    "has 20px between its first page's last row and its buttons at %ipx",
    async (width) => {
      await page.viewport(width, 800);
      await render(<Tasks onFiltersChange={() => {}} />);
      const dialog = await openFilters();
      expect(actionsGap(dialog, last(".tl-data-table__sheet-row", dialog))).toBe(20);
    },
  );

  it.each(WIDTHS)(
    "has 20px between a filter page's last field and its buttons at %ipx",
    async (width) => {
      await page.viewport(width, 800);
      const screen = await render(<Tasks onFiltersChange={() => {}} />);
      const dialog = await openFilters();
      await screen.getByRole("button", { name: "Task, Any" }).click();
      const field = screen.getByRole("textbox").element();
      await expect.poll(() => actionsGap(dialog, field)).toBe(20);
    },
  );

  it.each(WIDTHS)(
    "shows the last field's whole focus ring at %ipx, 16px above the buttons, at the scroll's end",
    async (width) => {
      // Short enough that the page scrolls under its heading.
      await page.viewport(width, 220);
      const screen = await render(<Tasks onFiltersChange={() => {}} />);
      const dialog = await openFilters();
      await screen.getByRole("button", { name: "Task, Any" }).click();
      const field = screen.getByRole("textbox").element();
      // From the keyboard, so the ring shows in every engine.
      await expect.poll(() => dialog.contains(document.activeElement)).toBe(true);
      for (let presses = 0; presses < 4 && document.activeElement !== field; presses += 1) {
        // oxlint-disable-next-line no-await-in-loop -- key presses happen in order
        await userEvent.keyboard("{Tab}");
      }
      expect(document.activeElement).toBe(field);
      dialog.scrollTop = dialog.scrollHeight;
      const ring = getComputedStyle(field);
      expect([ring.outlineStyle, ring.outlineWidth, ring.outlineOffset]).toEqual([
        "solid",
        "2px",
        "2px",
      ]);
      const read = (): Record<string, boolean | number> => {
        const ringEnds = field.getBoundingClientRect().bottom + 4;
        return {
          scrolls: dialog.scrollHeight > dialog.clientHeight,
          atEnd: Math.abs(dialog.scrollTop - (dialog.scrollHeight - dialog.clientHeight)) < 1,
          // The buttons' own fill starts below it.
          ringInside: ringEnds <= contentArea(dialog).bottom,
          ringToButtons: buttonsTop(dialog) - ringEnds,
        };
      };
      await expect
        .poll(read)
        .toEqual({ scrolls: true, atEnd: true, ringInside: true, ringToButtons: 16 });
    },
  );

  it("at 320px by 360px shows Clear, Cancel and Apply and 160px or more of a long page", async () => {
    await page.viewport(320, 360);
    const screen = await render(
      <Tasks
        width={300}
        defaultFilters={{ list: { values: ["List 1"] } }}
        onFiltersChange={() => {}}
      />,
    );
    const dialog = await openFilters();
    await screen.getByRole("button", { name: "List, List 1" }).click();
    await expect.poll(() => buttonNames(dialog)).toEqual(["Clear", "Cancel", "Apply"]);
    // Scrolled, 12px of fill stays under the title (D-611); at the top there's none. WebKit scrolls to the
    // page's heading a moment after it gets focus, which takes back an earlier scroll: scroll until it holds.
    await expect
      .poll(() => {
        dialog.scrollTop = dialog.scrollHeight;
        return titleGap(dialog);
      })
      .toBe(12);
    expect({
      scrolls: dialog.scrollHeight > dialog.clientHeight,
      buttons: buttonsShow(dialog),
      inside: dialog.getBoundingClientRect().bottom <= window.innerHeight,
    }).toEqual({ scrolls: true, buttons: true, inside: true });
    expect(contentArea(dialog).height).toBeGreaterThanOrEqual(160);
    dialog.scrollTop = 0;
    await expect.poll(() => titleGap(dialog)).toBe(0);
  });
});

describe("row details", () => {
  it.each(WIDTHS)(
    "has 20px between its last field and Close at %ipx, from --space-5",
    async (width) => {
      await page.viewport(width, 800);
      await render(<Tasks />);
      const dialog = await openDetails();
      expect(buttonNames(dialog)).toEqual(["Close"]);
      expect(actionsGap(dialog, last(".tl-data-table__field", dialog))).toBe(20);
      dialog.style.setProperty("--space-5", "31px");
      expect(actionsGap(dialog, last(".tl-data-table__field", dialog))).toBe(31);
    },
  );

  it.each(WIDTHS)("has 20px between its last action row and Close at %ipx", async (width) => {
    await page.viewport(width, 800);
    await render(<Tasks rowActions={ACTIONS} />);
    const dialog = await openDetails();
    const row = last(".tl-data-table__details-button", dialog);
    expect(row.textContent).toBe("Delete");
    expect(actionsGap(dialog, row)).toBe(20);
  });

  it.each(WIDTHS)(
    "keeps Close in view at %ipx on the sheet's own fill, 20px under the end of long content",
    async (width) => {
      await page.viewport(width, 500);
      await render(<Tasks columns={MANY_COLUMNS} rowActions={ACTIONS} />);
      const dialog = await openDetails();
      const foot = findIn(".tl-sheet__actions", dialog);
      expect(dialog.scrollHeight).toBeGreaterThan(dialog.clientHeight);
      expect(getComputedStyle(foot).backgroundColor).toBe(getComputedStyle(dialog).backgroundColor);
      expect(buttonsShow(dialog)).toBe(true);
      dialog.scrollTop = dialog.scrollHeight;
      expect({
        close: buttonsShow(dialog),
        gap: actionsGap(dialog, last(".tl-data-table__details-button", dialog)),
      }).toEqual({ close: true, gap: 20 });
    },
  );

  it("stops a control that gets keyboard focus 8px or more above the foot", async () => {
    await page.viewport(390, 400);
    await render(<Tasks columns={MANY_COLUMNS} rowActions={ACTIONS} />);
    const dialog = await openDetails();
    const foot = findIn(".tl-sheet__actions", dialog);
    /** How far the focused row ends above the foot, or `null` at the scroll's end, where it's the gap. */
    const clear = (): number | null => {
      const atEnd = dialog.scrollTop >= dialog.scrollHeight - dialog.clientHeight - 1;
      const row = document.activeElement?.closest(".tl-data-table__details-button");
      if (row === null || row === undefined || atEnd) {
        return null;
      }
      return footTop(foot) - row.getBoundingClientRect().bottom;
    };
    const seen: string[] = [];
    for (const name of ["Mark done", "Rename", "Share"]) {
      // oxlint-disable-next-line no-await-in-loop -- key presses happen in order
      await userEvent.keyboard("{Tab}");
      expect(document.activeElement?.textContent).toBe(name);
      // WebKit scrolls to it a moment after the key.
      // oxlint-disable-next-line no-await-in-loop -- as above
      await expect.poll(() => (clear() ?? 8) >= 8).toBe(true);
      if (clear() !== null) {
        seen.push(name);
      }
    }
    // At least the first was measured away from the scroll's end.
    expect(seen).toContain("Mark done");
    // The room the sheet keeps at its foot when it scrolls to a control: the foot's height and 20px (D-609).
    const room = parseFloat(getComputedStyle(dialog).scrollPaddingBottom);
    expect(room - (foot.getBoundingClientRect().bottom - footTop(foot))).toBe(20);
  });

  it("at 320px by 360px shows Close and 160px or more of long content above the foot", async () => {
    await page.viewport(320, 360);
    await render(<Tasks width={300} columns={MANY_COLUMNS} rowActions={ACTIONS} />);
    const dialog = await openDetails();
    const foot = findIn(".tl-sheet__actions", dialog);
    expect({
      scrolls: dialog.scrollHeight > dialog.clientHeight,
      close: buttonsShow(dialog),
    }).toEqual({ scrolls: true, close: true });
    const shown = footTop(foot) - (dialog.getBoundingClientRect().top + dialog.clientTop);
    expect(shown).toBeGreaterThanOrEqual(160);
  });
});
