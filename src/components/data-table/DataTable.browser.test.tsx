// DataTable in a real browser: structure, sort, keyboard, opening rows, row actions, long text,
// widths, looks and contrast.
import "../../tokens.css";
import "../../components.css";
import "./data-table.css";
import { flushSync } from "react-dom";
import { createRoot } from "react-dom/client";
import { cdp, commands, page, userEvent } from "vitest/browser";
import { render } from "vitest-browser-react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { contrast, resolveToken } from "../../../test/color.js";
import { hasTouch, isChromium, isIphone, setTouch } from "../../../test/emulate.js";
import {
  paint,
  parkPointer,
  sequentially,
  textContrast,
  whileForced,
} from "../../../test/states.js";
import { PALETTES, THEMES } from "../../tokens/palettes.js";
import { Icon } from "../icon/Icon.js";
import {
  DataTable,
  type DataTableColumn,
  type DataTableProps,
  type DataTableSort,
} from "./DataTable.js";

const root = document.documentElement;

// Read final colors, not values partway through a transition.
const noMotion = document.createElement("style");
noMotion.textContent =
  "*, *::before, *::after { transition: none !important; animation: none !important; }";
document.head.append(noMotion);

interface Trail {
  id: string;
  trail: string;
  region: string;
  status: string;
  report: string;
  distance: number;
}

const TRAILS: Trail[] = [
  {
    id: "t1",
    trail: "Cedar Hollow",
    region: "Foothills",
    status: "Open",
    report: "2026-12-14",
    distance: 4.2,
  },
  {
    id: "t2",
    trail: "Lantern Ridge",
    region: "North Ridge",
    status: "Muddy",
    report: "2026-12-11",
    distance: 7.8,
  },
  {
    id: "t3",
    trail: "Otter Bend",
    region: "River Valley",
    status: "Closed",
    report: "2026-12-02",
    distance: 2.5,
  },
];

const COLUMNS: DataTableColumn<Trail>[] = [
  { key: "trail", label: "Trail" },
  { key: "region", label: "Region", type: "options" },
  { key: "report", label: "Last report", type: "date" },
  { key: "distance", label: "Distance", type: "number", unit: "mi" },
];

const keyOf = (row: Trail): string => row.id;

/** A table of the sample trails, with any other props. */
function Trails(props: Partial<DataTableProps<Trail>>): React.ReactNode {
  return (
    <DataTable label="Trail reports" columns={COLUMNS} rows={TRAILS} rowKey={keyOf} {...props} />
  );
}

/** Finds an element or fails the test. */
function query(selector: string, within: ParentNode = document): HTMLElement {
  const element = within.querySelector<HTMLElement>(selector);
  if (element === null) {
    throw new Error(`no ${selector}`);
  }
  return element;
}

const rowsOf = (): HTMLTableRowElement[] => [
  ...document.querySelectorAll<HTMLTableRowElement>(".tl-data-table__row"),
];
const rowNamed = (name: string): HTMLTableRowElement => {
  const row = rowsOf().find((element) => element.textContent.includes(name));
  if (row === undefined) {
    throw new Error(`no row ${name}`);
  }
  return row;
};
/** The focused row's first cell, the focused element's label, or "page". */
function focused(): string {
  const element = document.activeElement;
  if (element === null || element === document.body) {
    return "page";
  }
  if (element instanceof HTMLTableRowElement) {
    return `row ${element.cells[0]?.textContent ?? ""}`;
  }
  return element.getAttribute("aria-label") ?? element.textContent;
}
/** A computed text alignment. */
function align(selector: string): string {
  return getComputedStyle(query(selector)).textAlign;
}

/** An icon's drawing, as Icon draws it by itself. */
function drawn(name: "sort" | "arrow-down"): string {
  const probe = document.createElement("div");
  document.body.append(probe);
  const holder = createRoot(probe);
  flushSync(() => holder.render(<Icon name={name} />));
  const markup = probe.querySelector("svg")?.innerHTML ?? "";
  holder.unmount();
  probe.remove();
  return markup;
}

/** The drawing of a heading's sort icon. */
function iconIn(cell: number): string {
  const heading = document.querySelectorAll("th")[cell];
  return heading === undefined ? "" : query(".tl-data-table__sort-icon", heading).innerHTML;
}

/** The table between two buttons. */
function between(props: Partial<DataTableProps<Trail>> = {}): React.ReactNode {
  return (
    <>
      <button type="button">Before</button>
      <Trails {...props} />
      <button type="button">After</button>
    </>
  );
}

/** Whether each row's ⋯ button shows. */
function actionsShown(): string[] {
  return [...document.querySelectorAll<HTMLElement>(".tl-data-table__actions .tl-button")].map(
    (button) => getComputedStyle(button).opacity,
  );
}

/** Rests the mouse on a cell's text. */
async function hoverText(text: Element): Promise<void> {
  const box = text.getBoundingClientRect();
  await commands.moveMouse(box.left + 10, box.top + 5);
}

const tip = (): HTMLElement => query(".tl-data-table__tip");
const tipShown = (): string | null => (tip().matches(":popover-open") ? tip().textContent : null);

beforeEach(async () => {
  await page.viewport(1280, 800);
  await parkPointer();
});

afterEach(async () => {
  root.removeAttribute("data-palette");
  root.removeAttribute("data-theme");
  await setTouch(false);
});

describe("what it shows", () => {
  it("is a named table with a heading per column and the rows in the order given", async () => {
    const screen = await render(<Trails />);
    const table = screen.getByRole("table", { name: "Trail reports" });
    await expect.element(table).toBeVisible();
    const headings = screen.getByRole("columnheader").elements();
    expect(headings.map((cell) => cell.textContent)).toEqual([
      "Trail",
      "Region",
      "Last report",
      "Distance",
    ]);
    expect(rowsOf().map((row) => [...row.cells].map((cell) => cell.textContent))).toEqual([
      ["Cedar Hollow", "Foothills", "2026-12-14", "4.2"],
      ["Lantern Ridge", "North Ridge", "2026-12-11", "7.8"],
      ["Otter Bend", "River Valley", "2026-12-02", "2.5"],
    ]);
  });

  it("draws cells with `cell`, and lines number columns up at the end edge", async () => {
    const columns: DataTableColumn<Trail>[] = [
      ...COLUMNS.slice(0, 3),
      { ...COLUMNS[3]!, cell: (row) => `${row.distance} mi` },
    ];
    await render(<Trails columns={columns} />);
    expect(rowsOf()[0]?.cells[3]?.textContent).toBe("4.2 mi");
    expect(align('th[data-type="number"]')).toBe("end");
    expect(align('td[data-type="number"]')).toBe("end");
    expect(align('td[data-type="text"]')).toBe("start");
  });
});

describe("sorting", () => {
  it.each([
    ["Trail", "ascending"],
    ["Region", "ascending"],
    ["Last report", "descending"],
    ["Distance", "ascending"],
  ])("starts %s in its default direction, then reverses it", async (name, first) => {
    const onSortChange = vi.fn<(sort: DataTableSort) => void>();
    const screen = await render(<Trails onSortChange={onSortChange} />);
    const heading = screen.getByRole("columnheader", { name });
    expect(heading.element().hasAttribute("aria-sort")).toBe(false);
    await screen.getByRole("button", { name }).click();
    await expect.element(heading).toHaveAttribute("aria-sort", first);
    const second = first === "ascending" ? "descending" : "ascending";
    await screen.getByRole("button", { name }).click();
    await expect.element(heading).toHaveAttribute("aria-sort", second);
    const key = COLUMNS.find((column) => column.label === name)?.key;
    expect(onSortChange.mock.calls).toEqual([
      [{ key, direction: first }],
      [{ key, direction: second }],
    ]);
    // The server sorts: the rows stay in the order given.
    expect(rowsOf().map((row) => row.dataset["key"])).toEqual(["t1", "t2", "t3"]);
  });

  it("marks only the sorted heading, with an arrow for its direction", async () => {
    await render(<Trails defaultSort={{ key: "report", direction: "descending" }} />);
    expect(
      [...document.querySelectorAll("th")].map((cell) => cell.getAttribute("aria-sort")),
    ).toEqual([null, null, "descending", null]);
    expect([iconIn(0), iconIn(2)]).toEqual([drawn("sort"), drawn("arrow-down")]);
  });

  it("shows the order it's given, and changes nothing itself when that's controlled", async () => {
    const screen = await render(<Trails sort={{ key: "trail", direction: "descending" }} />);
    const heading = screen.getByRole("columnheader", { name: "Trail" });
    await expect.element(heading).toHaveAttribute("aria-sort", "descending");
    await screen.getByRole("button", { name: "Trail" }).click();
    await expect.element(heading).toHaveAttribute("aria-sort", "descending");
    await screen.rerender(<Trails sort={null} />);
    expect(heading.element().hasAttribute("aria-sort")).toBe(false);
  });

  it("shows nothing sorted when the sort names no column", async () => {
    await render(<Trails defaultSort={{ key: "elevation", direction: "ascending" }} />);
    expect(document.querySelectorAll("[aria-sort]")).toHaveLength(0);
  });
});

describe("the keyboard", () => {
  it("makes the rows one Tab stop, moved by Up, Down, Home and End", async () => {
    await render(between());
    query("button").focus();
    await userEvent.keyboard("{Tab}".repeat(5));
    expect(focused()).toBe("row Cedar Hollow");
    await userEvent.keyboard("{ArrowDown}");
    expect(focused()).toBe("row Lantern Ridge");
    await userEvent.keyboard("{End}");
    expect(focused()).toBe("row Otter Bend");
    await userEvent.keyboard("{ArrowDown}");
    expect(focused()).toBe("row Otter Bend");
    await userEvent.keyboard("{Home}");
    expect(focused()).toBe("row Cedar Hollow");
    await userEvent.keyboard("{ArrowUp}");
    expect(focused()).toBe("row Cedar Hollow");
    await userEvent.keyboard("{ArrowDown}{Tab}");
    expect(focused()).toBe("After");
    await userEvent.keyboard("{Shift>}{Tab}{/Shift}");
    expect(focused()).toBe("row Lantern Ridge");
    expect(rowsOf().map((row) => row.tabIndex)).toEqual([-1, 0, -1]);
  });

  it("reaches only the Tab-stop row's link and ⋯ button", async () => {
    await render(
      between({
        rowHref: (row) => `#${row.id}`,
        rowActions: [{ label: "Rename", onSelect: () => {} }],
      }),
    );
    rowNamed("Lantern Ridge").focus();
    await userEvent.keyboard("{Tab}");
    expect(focused()).toBe("Lantern Ridge");
    await userEvent.keyboard("{Tab}");
    expect(focused()).toBe("Actions for Lantern Ridge");
    await userEvent.keyboard("{Tab}");
    expect(focused()).toBe("After");
  });

  it("leaves Up and Down to a row's controls and to an open menu", async () => {
    await render(
      between({
        rowHref: (row) => `#${row.id}`,
        rowActions: [{ label: "Rename", onSelect: () => {} }],
      }),
    );
    rowNamed("Cedar Hollow").focus();
    await userEvent.keyboard("{Tab}{ArrowDown}");
    expect(focused()).toBe("Cedar Hollow");
    await userEvent.keyboard("{Tab}{Enter}");
    await expect.poll(focused).toBe("Rename");
    await userEvent.keyboard("{ArrowDown}");
    expect(focused()).toBe("Rename");
  });

  it("makes a clicked row the Tab stop", async () => {
    const screen = await render(between());
    await screen.getByRole("cell", { name: "Otter Bend" }).click();
    expect(rowsOf().map((row) => row.tabIndex)).toEqual([-1, -1, 0]);
  });

  it("makes the row of a clicked control the Tab stop", async () => {
    const screen = await render(between({ rowActions: [{ label: "Rename", onSelect: () => {} }] }));
    await screen.getByRole("button", { name: "Actions for Lantern Ridge" }).click();
    await userEvent.keyboard("{Escape}");
    expect(rowsOf().map((row) => row.tabIndex)).toEqual([-1, 0, -1]);
  });

  it("keeps its place across new rows, and starts again at the first when that row goes", async () => {
    const screen = await render(between());
    rowNamed("Lantern Ridge").focus();
    await screen.rerender(between({ rows: TRAILS.toReversed() }));
    expect(rowsOf().map((row) => row.tabIndex)).toEqual([-1, 0, -1]);
    expect(rowsOf()[1]?.dataset["key"]).toBe("t2");
    await screen.rerender(between({ rows: [TRAILS[2]!, TRAILS[0]!] }));
    expect(rowsOf().map((row) => row.tabIndex)).toEqual([0, -1]);
    await screen.rerender(between({ rows: [] }));
    query("button").focus();
    await userEvent.keyboard("{Tab}".repeat(5));
    expect(focused()).toBe("After");
  });
});

/** A node in Chromium's accessibility tree. */
interface AxNode {
  ignored: boolean;
  role?: { value?: string };
  name?: { value?: string };
  description?: { value?: string };
  properties?: { name: string; value: { value?: unknown } }[];
}

/** The accessibility tree under the table's box, in order. */
async function axTree(): Promise<AxNode[]> {
  const holder = query(".tl-data-table");
  holder.id = "ax-table";
  try {
    const { result } = await cdp().send("Runtime.evaluate", {
      expression: `[document, ...[...document.querySelectorAll("iframe")].map((frame) => frame.contentDocument)]
        .map((page) => page?.getElementById("ax-table")).find(Boolean)`,
    });
    if (result.objectId === undefined) {
      throw new Error("the table isn't in the page or its frames");
    }
    const { nodes } = (await cdp().send("Accessibility.queryAXTree", {
      objectId: result.objectId,
    })) as { nodes: AxNode[] };
    return nodes.filter((node) => !node.ignored);
  } finally {
    holder.removeAttribute("id");
  }
}

/** The description of the first row that can take focus. */
async function described(): Promise<(string | undefined)[]> {
  return (await axTree())
    .filter(
      (node) =>
        node.role?.value === "row" &&
        node.properties?.some((prop) => prop.name === "focusable" && prop.value.value === true),
    )
    .slice(0, 1)
    .map((node) => node.description?.value);
}

// Reading the accessibility tree needs Chromium's DevTools.
describe.skipIf(!isChromium)("the accessibility tree", () => {
  it("has a plain table, not a grid, whose rows can take focus", async () => {
    await render(<Trails />);
    const nodes = await axTree();
    const roles = nodes.map((node) => node.role?.value);
    expect(roles).not.toContain("grid");
    const table = nodes.find((node) => node.role?.value === "table");
    expect(table?.name?.value).toBe("Trail reports");
    expect(nodes.filter((node) => node.role?.value === "columnheader")).toHaveLength(4);
    const rows = nodes.filter(
      (node) =>
        node.role?.value === "row" &&
        node.properties?.some((prop) => prop.name === "focusable" && prop.value.value === true),
    );
    expect(rows).toHaveLength(3);
  });

  it("describes the Tab-stop row with the keys, until the first arrow key", async () => {
    await render(
      <>
        <button type="button">Before</button>
        <Trails />
      </>,
    );
    query("button").focus();
    await userEvent.keyboard("{Tab}".repeat(5));
    expect(await described()).toEqual(["Up and Down move between rows."]);
    await userEvent.keyboard("{ArrowDown}{ArrowUp}");
    expect(await described()).toEqual([undefined]);
    await userEvent.keyboard("{Shift>}{Tab}{/Shift}{Tab}");
    expect(focused()).toBe("row Cedar Hollow");
    expect(await described()).toEqual(["Up and Down move between rows."]);
  });

  it("takes the hint's words from rowKeysHint", async () => {
    await render(<Trails rowKeysHint="Use the arrow keys for other rows." />);
    rowsOf()[0]!.focus();
    expect(await described()).toEqual(["Use the arrow keys for other rows."]);
  });
});

describe("opening rows", () => {
  it("doesn't open, or look pressable, without onRowOpen or rowHref", async () => {
    await render(<Trails />);
    expect(rowsOf()[0]?.hasAttribute("data-opens")).toBe(false);
    expect(getComputedStyle(rowsOf()[0]!).cursor).toBe("auto");
  });

  it("opens with Enter or a click anywhere but a control, once", async () => {
    const onRowOpen = vi.fn<(row: Trail) => void>();
    const onSelect = vi.fn<(row: Trail) => void>();
    const screen = await render(
      <Trails onRowOpen={onRowOpen} rowActions={[{ label: "Rename", onSelect }]} />,
    );
    await screen.getByRole("cell", { name: "Foothills" }).click();
    rowNamed("Otter Bend").focus();
    await userEvent.keyboard("{Enter}");
    expect(onRowOpen.mock.calls.map(([row]) => row.id)).toEqual(["t1", "t3"]);
    await screen.getByRole("button", { name: "Actions for Lantern Ridge" }).click();
    await screen.getByRole("menuitem", { name: "Rename" }).click();
    expect(onRowOpen).toHaveBeenCalledTimes(2);
    expect(onSelect.mock.calls.map(([row]) => row.id)).toEqual(["t2"]);
  });

  it("doesn't open with a key held or at the end of a text selection", async () => {
    const onRowOpen = vi.fn<(row: Trail) => void>();
    const screen = await render(<Trails onRowOpen={onRowOpen} />);
    const cell = screen.getByRole("cell", { name: "Foothills" });
    for (const key of ["Control", "Meta", "Shift", "Alt"] as const) {
      // oxlint-disable-next-line no-await-in-loop -- one click after another
      await cell.click({ modifiers: [key] });
    }
    expect(onRowOpen).not.toHaveBeenCalled();
    // A Shift-click can leave a selection, and a page holds only one.
    window.getSelection()?.removeAllRanges();
    const range = document.createRange();
    range.selectNodeContents(cell.element());
    window.getSelection()?.addRange(range);
    cell.element().dispatchEvent(new MouseEvent("click", { bubbles: true }));
    window.getSelection()?.removeAllRanges();
    expect(onRowOpen).not.toHaveBeenCalled();
  });

  it("with rowHref, makes the first column a link that opening the row follows", async () => {
    const followed: string[] = [];
    const screen = await render(
      <Trails
        rowHref={(row) => `#trail-${row.id}`}
        renderLink={(props) => (
          <a
            {...props}
            onClick={(event) => {
              event.preventDefault();
              followed.push(props.href);
            }}
          />
        )}
      />,
    );
    const link = screen.getByRole("link", { name: "Cedar Hollow" });
    await expect.element(link).toHaveAttribute("href", "#trail-t1");
    await link.click();
    await screen.getByRole("cell", { name: "North Ridge" }).click();
    rowNamed("Otter Bend").focus();
    await userEvent.keyboard("{Enter}");
    expect(followed).toEqual(["#trail-t1", "#trail-t2", "#trail-t3"]);
  });

  it("with both, opens with onRowOpen, and the link still works by itself, once", async () => {
    const onRowOpen = vi.fn<(row: Trail) => void>();
    const followed: string[] = [];
    const screen = await render(
      <Trails
        onRowOpen={onRowOpen}
        rowHref={(row) => `#trail-${row.id}`}
        renderLink={(props) => (
          <a
            {...props}
            onClick={(event) => {
              event.preventDefault();
              followed.push(props.href);
            }}
          />
        )}
      />,
    );
    await screen.getByRole("cell", { name: "Foothills" }).click();
    await screen.getByRole("link", { name: "Otter Bend" }).click();
    rowNamed("Lantern Ridge").focus();
    await userEvent.keyboard("{Tab}{Enter}");
    expect(onRowOpen.mock.calls.map(([row]) => row.id)).toEqual(["t1"]);
    expect(followed).toEqual(["#trail-t3", "#trail-t2"]);
  });
});

describe("row actions", () => {
  it("is a ⋯ menu named for its row, with a tooltip, and nothing on right-click", async () => {
    const onSelect = vi.fn<(row: Trail) => void>();
    const screen = await render(
      <Trails
        rowActions={[
          { label: "Rename", onSelect },
          { label: "Delete", onSelect, tone: "danger" },
        ]}
      />,
    );
    const button = screen.getByRole("button", { name: "Actions for Otter Bend" });
    await expect.element(button).toHaveAttribute("aria-haspopup", "menu");
    await button.click();
    await screen.getByRole("menuitem", { name: "Delete" }).click();
    expect(onSelect.mock.calls.map(([row]) => row.id)).toEqual(["t3"]);
    expect(focused()).toBe("Actions for Otter Bend");
    // Its tooltip has its name, and shows for keyboard focus.
    rowNamed("Lantern Ridge").focus();
    await userEvent.keyboard("{Tab}");
    await expect
      .poll(() => document.querySelector(".tl-tooltip__text:popover-open")?.textContent)
      .toBe("Actions for Lantern Ridge");
    rowNamed("Cedar Hollow").dispatchEvent(new MouseEvent("contextmenu", { bubbles: true }));
    expect(document.querySelectorAll('[role="menu"]:popover-open')).toHaveLength(0);
  });

  it("takes its name from rowActionsLabel", async () => {
    const screen = await render(
      <Trails
        rowActions={[{ label: "Rename", onSelect: () => {} }]}
        rowActionsLabel={(row) => `More for ${row.trail}, ${row.region}`}
      />,
    );
    await expect
      .element(screen.getByRole("button", { name: "More for Cedar Hollow, Foothills" }))
      .toBeInTheDocument();
  });

  // An iPhone can't hover: there it's always visible, as the next test checks.
  it.skipIf(isIphone)(
    "shows only on the hovered or focused row, or with its menu open, where it can hover",
    async () => {
      const screen = await render(
        <Trails rowActions={[{ label: "Rename", onSelect: () => {} }]} />,
      );
      expect(actionsShown()).toEqual(["0", "0", "0"]);
      await screen.getByRole("cell", { name: "Foothills" }).hover();
      expect(actionsShown()).toEqual(["1", "0", "0"]);
      rowNamed("Otter Bend").focus();
      await parkPointer();
      expect(actionsShown()).toEqual(["0", "0", "1"]);
      await userEvent.keyboard("{Tab}{Enter}");
      await expect.poll(focused).toBe("Rename");
      expect(actionsShown()).toEqual(["0", "0", "1"]);
    },
  );

  it.skipIf(!hasTouch)("is always visible on a touch screen", async () => {
    await setTouch(true);
    await render(<Trails rowActions={[{ label: "Rename", onSelect: () => {} }]} />);
    const shown = [...document.querySelectorAll(".tl-data-table__actions .tl-button")].map(
      (button) => getComputedStyle(button).opacity,
    );
    expect(shown).toEqual(["1", "1", "1"]);
  });
});

/** Trails with one long name, in a narrow Trail column. */
const LONG: Trail[] = [
  { ...TRAILS[0]!, trail: "Cedar Hollow Loop by the Old Mill and the North Fork Falls" },
  ...TRAILS.slice(1),
];
const NARROW: DataTableColumn<Trail>[] = [{ ...COLUMNS[0]!, width: 140 }, ...COLUMNS.slice(1)];

describe("long text", () => {
  it("ends in … on one line, and shows the full text after hovering it", async () => {
    await render(<Trails rows={LONG} columns={NARROW} />);
    const text = query(".tl-data-table__text");
    expect(getComputedStyle(text).textOverflow).toBe("ellipsis");
    expect(text.scrollWidth).toBeGreaterThan(text.clientWidth);
    expect(rowsOf()[0]?.getBoundingClientRect().height).toBe(44);
    const box = text.getBoundingClientRect();
    await commands.moveMouse(box.left + 10, box.top + 5);
    expect(tipShown()).toBe(null);
    await expect.poll(tipShown).toBe(LONG[0]!.trail);
    expect(tip().getAttribute("aria-hidden")).toBe("true");
    const placed = tip().getBoundingClientRect();
    expect(placed.bottom).toBeLessThanOrEqual(box.top);
  });

  it("lines up with the text's start edge, the right one in right-to-left text", async () => {
    await render(
      <div dir="rtl" style={{ inlineSize: 700 }}>
        <Trails rows={LONG} columns={NARROW} />
      </div>,
    );
    const text = query(".tl-data-table__text");
    await hoverText(text);
    await expect.poll(tipShown).toBe(LONG[0]!.trail);
    expect(tip().getBoundingClientRect().right).toBeCloseTo(text.getBoundingClientRect().right, 0);
  });

  it("shows one at a time, and none for a cell that fits", async () => {
    const both = [{ ...LONG[0]!, region: "The Foothills above the Cedar Hollow trailhead" }];
    const columns = [NARROW[0]!, { ...COLUMNS[1]!, width: 140 }, ...COLUMNS.slice(2)];
    await render(<Trails rows={both} columns={columns} />);
    const cells = [...document.querySelectorAll<HTMLElement>(".tl-data-table__text")];
    await hoverText(cells[0]!);
    await expect.poll(tipShown).toBe(both[0]!.trail);
    await hoverText(cells[1]!);
    await expect.poll(tipShown).toBe(both[0]!.region);
    expect(document.querySelectorAll(":popover-open")).toHaveLength(1);
    await hoverText(cells[2]!);
    await expect.poll(tipShown).toBe(null);
  });

  it("shows the first cut-off cell when a row gets keyboard focus, not a click", async () => {
    const screen = await render(
      <>
        <button type="button">Before</button>
        <Trails
          rows={LONG}
          columns={NARROW}
          rowActions={[{ label: "Rename", onSelect: () => {} }]}
        />
      </>,
    );
    query("button").focus();
    await userEvent.keyboard("{Tab}".repeat(5));
    expect(focused()).toBe(`row ${LONG[0]!.trail}`);
    await expect.poll(tipShown).toBe(LONG[0]!.trail);
    await userEvent.keyboard("{Tab}");
    await expect.poll(tipShown).toBe(null);
    await userEvent.keyboard("{Shift>}{Tab}{/Shift}");
    await expect.poll(tipShown).toBe(LONG[0]!.trail);
    await userEvent.keyboard("{ArrowDown}");
    await expect.poll(tipShown).toBe(null);
    await userEvent.keyboard("{ArrowUp}{Escape}");
    await expect.poll(tipShown).toBe(null);
    await parkPointer();
    await screen.getByRole("cell", { name: "North Ridge" }).click();
    await screen.getByRole("cell", { name: "Foothills" }).click();
    expect(tipShown()).toBe(null);
  });

  it("on keyboard focus, skips cut-off cells scrolled out of the table's box", async () => {
    const both = [{ ...LONG[0]!, region: "The Foothills above the Cedar Hollow trailhead" }];
    const columns = [NARROW[0]!, { ...COLUMNS[1]!, width: 140 }, ...COLUMNS.slice(2)];
    // The window's resize event comes a frame later, and hides any tooltip: wait it out.
    const resized = new Promise<void>((done) => {
      window.addEventListener("resize", () => done(), { once: true });
    });
    await page.viewport(400, 800);
    await render(between({ rows: both, columns }));
    await resized;
    // Tabbing past the last heading scrolls the box to its end, past the Trail column.
    query("button").focus();
    await userEvent.keyboard("{Tab}".repeat(5));
    expect(focused()).toBe(`row ${both[0]!.trail}`);
    const trail = query(".tl-data-table__text").getBoundingClientRect();
    expect(trail.left).toBeLessThan(query(".tl-data-table__scroll").getBoundingClientRect().left);
    await expect.poll(tipShown).toBe(both[0]!.region);
  });

  it("hides when the page scrolls", async () => {
    await render(
      <div style={{ blockSize: 2000 }}>
        <Trails rows={LONG} columns={NARROW} />
      </div>,
    );
    await hoverText(query(".tl-data-table__text"));
    await expect.poll(tipShown).toBe(LONG[0]!.trail);
    window.scrollBy(0, 10);
    await expect.poll(tipShown).toBe(null);
    window.scrollTo(0, 0);
  });

  it("hides when the table's box scrolls or the window resizes", async () => {
    await page.viewport(400, 800);
    await render(<Trails rows={LONG} columns={NARROW} />);
    const text = query(".tl-data-table__text");
    const box = text.getBoundingClientRect();
    await commands.moveMouse(box.left + 10, box.top + 5);
    await expect.poll(tipShown).toBe(LONG[0]!.trail);
    const scroller = query(".tl-data-table__scroll");
    scroller.scrollLeft = 40;
    await expect.poll(tipShown).toBe(null);
    await commands.moveMouse(0, 0);
    scroller.scrollLeft = 0;
    await commands.moveMouse(box.left + 10, box.top + 5);
    await expect.poll(tipShown).not.toBe(null);
    await page.viewport(390, 800);
    await expect.poll(tipShown).toBe(null);
  });

  it.skipIf(!hasTouch)(
    "shows on a tap in a row that doesn't open, not in one that does",
    async () => {
      await setTouch(true);
      const screen = await render(<Trails rows={LONG} columns={NARROW} />);
      const text = query(".tl-data-table__text");
      const box = text.getBoundingClientRect();
      await commands.touch(box.left + 10, box.top + 5, 50);
      await expect.poll(tipShown).toBe(LONG[0]!.trail);
      await commands.touch(box.left + 10, box.top + 5, 50);
      await expect.poll(tipShown).toBe(null);
      await screen.rerender(<Trails rows={LONG} columns={NARROW} onRowOpen={() => {}} />);
      await commands.touch(box.left + 10, box.top + 5, 50);
      expect(tipShown()).toBe(null);
    },
  );
});

describe("tap targets", () => {
  it("makes headings and ⋯ buttons 44px tall at 760px and narrower", async () => {
    await page.viewport(760, 800);
    await render(<Trails rowActions={[{ label: "Rename", onSelect: () => {} }]} />);
    const sort = query(".tl-data-table__sort").getBoundingClientRect();
    const more = query(".tl-data-table__actions .tl-button").getBoundingClientRect();
    expect([sort.height, more.height, more.width]).toEqual([44, 44, 44]);
  });

  it.skipIf(!hasTouch)("makes them 44px tall on a touch screen at any width", async () => {
    await setTouch(true);
    await render(<Trails rowActions={[{ label: "Rename", onSelect: () => {} }]} />);
    const sort = query(".tl-data-table__sort").getBoundingClientRect();
    const more = query(".tl-data-table__actions .tl-button").getBoundingClientRect();
    expect([sort.height, more.height, more.width]).toEqual([44, 44, 44]);
  });
});

describe("widths", () => {
  it("keeps set widths, and shares the rest", async () => {
    await render(<Trails columns={NARROW} />);
    const widths = [...document.querySelectorAll("th")].map(
      (cell) => cell.getBoundingClientRect().width,
    );
    expect(widths[0]).toBe(140);
    expect(new Set(widths.slice(1).map(Math.round)).size).toBe(1);
  });

  it("scrolls sideways in its own box when the columns don't fit, never the page", async () => {
    await page.viewport(390, 800);
    await render(
      <div style={{ inlineSize: "300px" }}>
        <Trails rowActions={[{ label: "Rename", onSelect: () => {} }]} />
      </div>,
    );
    const widths = [...document.querySelectorAll("th")].map(
      (cell) => cell.getBoundingClientRect().width,
    );
    expect(Math.min(...widths.slice(0, 4))).toBeGreaterThanOrEqual(120);
    const scroller = query(".tl-data-table__scroll");
    expect(scroller.scrollWidth).toBeGreaterThan(scroller.clientWidth);
    expect(scroller.getBoundingClientRect().width).toBe(300);
    expect(document.documentElement.scrollWidth).toBe(390);
  });
});

describe("the look", () => {
  it("has a 3:1 edge and heading line, light lines between rows, and a ring on the focused row", async () => {
    await render(<Trails />);
    const edge = getComputedStyle(query(".tl-data-table__scroll"));
    expect(paint(edge.borderTopColor)).toEqual(resolveToken("input"));
    expect(paint(getComputedStyle(query("th")).borderBottomColor)).toEqual(resolveToken("input"));
    expect(paint(getComputedStyle(rowsOf()[0]!.cells[0]!).borderBottomColor)).toEqual(
      resolveToken("border"),
    );
    expect(getComputedStyle(rowsOf()[2]!.cells[0]!).borderBottomStyle).toBe("none");
    const ring = await whileForced(rowsOf()[0]!, ["focus", "focus-visible"], () => {
      const style = getComputedStyle(rowsOf()[0]!);
      return [
        style.outlineStyle,
        style.outlineWidth,
        style.outlineOffset,
        paint(style.outlineColor),
      ];
    });
    expect(ring).toEqual(["solid", "2px", "-2px", resolveToken("ring")]);
  });

  // An iPhone can't hover; touch.browser.test.tsx checks the pressed rows there.
  it.skipIf(isIphone)("fills a hovered row, and presses only a row that opens", async () => {
    const screen = await render(<Trails />);
    const fill = (): string => getComputedStyle(rowsOf()[0]!).backgroundColor;
    const clear = "rgba(0, 0, 0, 0)";
    expect(fill()).toBe(clear);
    expect(await whileForced(rowsOf()[0]!, ["hover"], () => paint(fill()))).toEqual(
      resolveToken("muted"),
    );
    // A real press hovers too (WebKit): a row that doesn't open keeps its hover fill.
    const hovered = await whileForced(rowsOf()[0]!, ["hover"], fill);
    const plain = await whileForced(rowsOf()[0]!, ["hover", "active"], fill);
    expect(plain).toBe(hovered);
    expect(getComputedStyle(rowsOf()[0]!).getPropertyValue("-webkit-tap-highlight-color")).not.toBe(
      clear,
    );
    await screen.rerender(<Trails onRowOpen={() => {}} />);
    const pressed = await whileForced(rowsOf()[0]!, ["hover", "active"], fill);
    expect(pressed).not.toBe(hovered);
    expect(pressed).not.toBe(clear);
    expect(getComputedStyle(rowsOf()[0]!).getPropertyValue("-webkit-tap-highlight-color")).toBe(
      clear,
    );
  });

  // An iPhone can't hover; touch.browser.test.tsx checks the pressed headings there.
  it.skipIf(isIphone)("gives headings a ghost button's hover and pressed fills", async () => {
    await render(<Trails />);
    const sort = query(".tl-data-table__sort");
    const fill = (): string => getComputedStyle(sort).backgroundColor;
    expect(await whileForced(sort, ["hover"], () => paint(fill()))).toEqual(resolveToken("muted"));
    expect(await whileForced(sort, ["active"], fill)).not.toBe("rgba(0, 0, 0, 0)");
  });
});

const combinations = PALETTES.flatMap((palette) =>
  THEMES.map((theme) => [palette, theme] as const),
);

describe.each(combinations)("%s in %s mode", (palette, theme) => {
  it.each(["card", "background"])(
    "keeps text at 4.5:1 and lines, icons and the ring at 3:1 on %s",
    async (surface) => {
      root.dataset.palette = palette;
      root.dataset.theme = theme;
      await render(
        <div style={{ background: `var(--${surface})`, padding: 16 }}>
          <Trails onRowOpen={() => {}} defaultSort={{ key: "trail", direction: "ascending" }} />
        </div>,
      );
      const behind = resolveToken(surface);
      const row = rowsOf()[0]!;
      const cell = row.cells[0]!;
      const texts = await sequentially([[], ["hover"], ["active"]] as const, async (states) =>
        whileForced(row, states, () => ({
          states: states.join() || "rest",
          ratio: textContrast(cell),
        })),
      );
      expect(texts.filter(({ ratio }) => ratio < 4.5)).toEqual([]);
      const heading = query("th");
      const sort = query(".tl-data-table__sort");
      const headings = await sequentially([[], ["hover"], ["active"]] as const, async (states) =>
        whileForced(sort, states, () =>
          textContrast(heading.querySelector(".tl-data-table__label")!),
        ),
      );
      expect(Math.min(...headings)).toBeGreaterThanOrEqual(4.5);
      const icon = paint(getComputedStyle(query(".tl-data-table__sort-icon")).color);
      expect(contrast(icon, behind)).toBeGreaterThanOrEqual(3);
      const edge = paint(getComputedStyle(query(".tl-data-table__scroll")).borderTopColor);
      expect(contrast(edge, behind)).toBeGreaterThanOrEqual(3);
      expect(contrast(resolveToken("ring"), behind)).toBeGreaterThanOrEqual(3);
    },
  );
});
