// DataTable in a real browser: structure, sort, keyboard, opening rows, row actions, long text,
// widths, looks and contrast.
import "../../tokens.css";
import "../../components.css";
import { StrictMode, useState } from "react";
import { flushSync } from "react-dom";
import { createRoot } from "react-dom/client";
import { cdp, commands, page, userEvent } from "vitest/browser";
import { render } from "vitest-browser-react";
import { afterEach, beforeEach, describe, expect, it, vi, type Mock } from "vitest";
import { contrast, resolveToken, type Rgb } from "../../../test/color.js";
import { hasTouch, isChromium, isIphone, setMedia, setTouch } from "../../../test/emulate.js";
import { focusInside } from "../../../test/find.js";
import { setForcedColors } from "../../../test/forced-colors.js";
import {
  composite,
  paint,
  paintedBackground,
  parkPointer,
  sequentially,
  textContrast,
  whileForced,
} from "../../../test/states.js";
import { PALETTES, THEMES } from "../../tokens/palettes.js";
import { Badge } from "../chips/Badge.js";
import { Icon, type IconName } from "../icon/Icon.js";
import {
  DataTable,
  type DataTableColumn,
  type DataTableFilters,
  type DataTableProps,
  type DataTableSort,
  type DataTableView,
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
    <DataTable
      label="Trail reports"
      columns={COLUMNS}
      rows={TRAILS}
      rowKey={keyOf}
      loadingLabel="Loading trails"
      empty={{ title: "No trails yet" }}
      {...props}
    />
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
function drawn(name: IconName): string {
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
    // View, the four headings and their resize handles, then the rows.
    await userEvent.keyboard("{Tab}".repeat(10));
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
    // View, the four headings and their resize handles, then the rows.
    await userEvent.keyboard("{Tab}".repeat(10));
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
    // View, the four headings and their resize handles, then the rows.
    await userEvent.keyboard("{Tab}".repeat(10));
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

/** Each ⋯ button's name. */
const actionNames = (): string[] =>
  [...document.querySelectorAll(".tl-data-table__actions .tl-button")].map(
    (button) => button.getAttribute("aria-label") ?? "",
  );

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

  it("falls back to the first cell's text, and follows it after new rows", async () => {
    // A first column drawn with `cell`, under a key the rows don't have.
    const columns: DataTableColumn<Trail>[] = [
      { key: "name", label: "Trail", cell: (row) => <strong>{row.trail}</strong> },
      ...COLUMNS.slice(1),
    ];
    const actions = [{ label: "Rename", onSelect: () => {} }];
    const screen = await render(<Trails columns={columns} rowActions={actions} />);
    await expect
      .poll(actionNames)
      .toEqual(["Actions for Cedar Hollow", "Actions for Lantern Ridge", "Actions for Otter Bend"]);
    // The menu has the same name.
    expect(
      [...document.querySelectorAll(".tl-data-table__actions .tl-menu__list")].map((menu) =>
        menu.getAttribute("aria-label"),
      ),
    ).toEqual(actionNames());
    // New rows, in a new order, with a renamed trail.
    const next = [{ ...TRAILS[2]!, trail: "Otter Bend South" }, TRAILS[0]!];
    await screen.rerender(<Trails columns={columns} rowActions={actions} rows={next} />);
    await expect
      .poll(actionNames)
      .toEqual(["Actions for Otter Bend South", "Actions for Cedar Hollow"]);
    // Its tooltip says it too.
    rowNamed("Otter Bend South").focus();
    await userEvent.keyboard("{Tab}");
    await expect
      .poll(() => document.querySelector(".tl-tooltip__text:popover-open")?.textContent)
      .toBe("Actions for Otter Bend South");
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
/** Six columns of at least 120px: too wide for a 640px box, which is too wide to stack (D-379). */
const SIX: DataTableColumn<Trail>[] = [
  ...COLUMNS,
  { key: "status", label: "Status", type: "options" },
  { key: "id", label: "Code" },
];

/** Long enough for a rested mouse's tooltip to have shown: half a second, and what a late run adds. */
const RESTED = 900;
const rested = async (): Promise<void> => new Promise((done) => setTimeout(done, RESTED));
/** The table on a page that scrolls, with cut-off text in its first column, and room to stay wide. */
const drawScrolling = async (
  props: Partial<React.ComponentProps<typeof Trails>> = {},
): Promise<HTMLElement> => {
  await render(
    <div style={{ blockSize: 2000 }}>
      <Trails rows={LONG} columns={NARROW} {...props} />
    </div>,
  );
  return query(".tl-data-table__text");
};

/**
 * Runs steps while the page's clock stands still, so how long the machine takes no longer matters: a timer runs
 * out only when a step moves the clock on (D-612). Before the clock runs again, move it past any timer whose
 * result is checked: one still waiting is dropped. In the steps, wait with `framesUntil` and type with
 * `userEvent.keyboard`: Vitest's own polling, typing into a field and clicks move a still clock on by themselves.
 */
async function withStillClock(steps: () => Promise<void>): Promise<void> {
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
  try {
    await steps();
  } finally {
    vi.useRealTimers();
  }
}

describe("long text", () => {
  it("ends in … on one line, and shows the full text after hovering it", async () => {
    await render(<Trails rows={LONG} columns={NARROW} />);
    const text = query(".tl-data-table__text");
    expect(getComputedStyle(text).textOverflow).toBe("ellipsis");
    expect(text.scrollWidth).toBeGreaterThan(text.clientWidth);
    expect(rowsOf()[0]?.getBoundingClientRect().height).toBe(44);
    const box = text.getBoundingClientRect();
    await withStillClock(async () => {
      await commands.moveMouse(box.left + 10, box.top + 5);
      await framesUntil(() => text.matches(":hover"));
      // Not at once, and not a moment before its half second.
      vi.advanceTimersByTime(400);
      expect(tipShown()).toBe(null);
      vi.advanceTimersByTime(100);
      expect(tipShown()).toBe(LONG[0]!.trail);
    });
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
    // View, the four headings and their resize handles, then the rows.
    await userEvent.keyboard("{Tab}".repeat(10));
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
    // Trail is too wide to stay pinned in a box this narrow (D-366), so it scrolls away. A box
    // under 601px would stack its rows (D-379).
    const columns = [
      { ...NARROW[0]!, width: 300 },
      { ...COLUMNS[1]!, width: 140 },
      { ...COLUMNS[2]!, width: 200 },
      { ...COLUMNS[3]!, width: 200 },
    ];
    // The window's resize event comes a frame later, and hides any tooltip: wait it out.
    const resized = new Promise<void>((done) => {
      window.addEventListener("resize", () => done(), { once: true });
    });
    await page.viewport(680, 800);
    await render(between({ rows: both, columns }));
    await resized;
    query("button").focus();
    // View, then the four headings and their resize handles: the last one scrolls the box to its end,
    // past the Trail column. WebKit scrolls a moment after the key, and a quicker next Tab skips it.
    await userEvent.keyboard("{Tab}".repeat(9));
    const pastTrail = (): boolean =>
      query(".tl-data-table__text").getBoundingClientRect().left <
      query(".tl-data-table__scroll").getBoundingClientRect().left;
    await expect.poll(pastTrail).toBe(true);
    // Its scroll event comes with the next frame, and would hide the row's tooltip.
    await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
    // Then the rows.
    await userEvent.keyboard("{Tab}");
    expect(focused()).toBe(`row ${both[0]!.trail}`);
    expect(pastTrail()).toBe(true);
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
    // Too wide for its box, which is wide enough not to stack its rows (D-379).
    await page.viewport(680, 800);
    await render(
      <Trails
        rows={LONG}
        columns={[
          NARROW[0]!,
          { ...COLUMNS[1]!, width: 200 },
          { ...COLUMNS[2]!, width: 200 },
          { ...COLUMNS[3]!, width: 200 },
        ]}
      />,
    );
    const text = query(".tl-data-table__text");
    const box = text.getBoundingClientRect();
    await commands.moveMouse(box.left + 10, box.top + 5);
    await expect.poll(tipShown).toBe(LONG[0]!.trail);
    const scroller = query(".tl-data-table__scroll");
    // It comes back half a second after it hides (D-472), which a slow machine can take to look: with the
    // clock still, it stays hidden.
    await withStillClock(async () => {
      scroller.scrollLeft = 40;
      await framesUntil(() => tipShown() === null);
    });
    await commands.moveMouse(0, 0);
    // Wait for this scroll's own event, so only the resize can hide the tooltip below.
    const scrolledBack = new Promise((done) => {
      scroller.addEventListener("scroll", done, { once: true });
    });
    scroller.scrollLeft = 0;
    await scrolledBack;
    await commands.moveMouse(box.left + 10, box.top + 5);
    await expect.poll(tipShown).not.toBe(null);
    await withStillClock(async () => {
      expect(tipShown()).toBe(LONG[0]!.trail);
      await page.viewport(670, 800);
      await framesUntil(() => tipShown() === null);
    });
  });

  it.each(["scroll", "resize"])(
    "still shows when a late %s event comes while the mouse rests (D-472)",
    async (type) => {
      const text = await drawScrolling();
      await hoverText(text);
      await new Promise((done) => setTimeout(done, 200));
      (type === "scroll" ? document : window).dispatchEvent(new Event(type));
      await expect.poll(tipShown).toBe(LONG[0]!.trail);
      // One that's open hides at once, and comes back the same way.
      (type === "scroll" ? document : window).dispatchEvent(new Event(type));
      await expect.poll(tipShown).toBe(null);
      await expect.poll(tipShown).toBe(LONG[0]!.trail);
    },
  );

  it("after a scroll, shows for the text now under a still mouse, or for none (D-472)", async () => {
    const rows = [LONG[0]!, { ...LONG[0]!, id: "second", trail: `${LONG[0]!.trail}, again` }];
    const text = await drawScrolling({ rows });
    await hoverText(text);
    await expect.poll(tipShown).toBe(rows[0]!.trail);
    // One row further: the second row's text is where the first's was.
    window.scrollBy(0, 44);
    await expect.poll(tipShown).toBe(rows[1]!.trail);
    // Past the table: nothing's there.
    window.scrollBy(0, 300);
    await expect.poll(tipShown).toBe(null);
    await rested();
    expect(tipShown()).toBe(null);
    window.scrollTo(0, 0);
  });

  it("stays away after a scroll once the mouse has left, or something covers the text", async () => {
    const text = await drawScrolling();
    await hoverText(text);
    await expect.poll(tipShown).toBe(LONG[0]!.trail);
    await commands.moveMouse(0, 0);
    await expect.poll(tipShown).toBe(null);
    document.dispatchEvent(new Event("scroll"));
    await rested();
    expect(tipShown()).toBe(null);

    await hoverText(text);
    await expect.poll(tipShown).toBe(LONG[0]!.trail);
    const cover = document.createElement("dialog");
    cover.style.cssText = "position: fixed; inset: 0; inline-size: 100%; block-size: 100%";
    document.body.append(cover);
    cover.showModal();
    document.dispatchEvent(new Event("scroll"));
    await expect.poll(tipShown).toBe(null);
    await rested();
    expect(tipShown()).toBe(null);
    cover.remove();
  });

  it("stays away after Escape until the mouse moves", async () => {
    const text = await drawScrolling();
    await hoverText(text);
    await expect.poll(tipShown).toBe(LONG[0]!.trail);
    await userEvent.keyboard("{Escape}");
    expect(tipShown()).toBe(null);
    window.scrollBy(0, 2);
    await rested();
    expect(tipShown()).toBe(null);
    // Moving within the text, then a scroll.
    const box = text.getBoundingClientRect();
    await commands.moveMouse(box.left + 20, box.top + 6);
    window.scrollBy(0, 2);
    await expect.poll(tipShown).toBe(LONG[0]!.trail);
    window.scrollTo(0, 0);
  });

  it("stays away after Escape when the rows scroll away from a still mouse and back", async () => {
    const text = await drawScrolling();
    await hoverText(text);
    await expect.poll(tipShown).toBe(LONG[0]!.trail);
    await userEvent.keyboard("{Escape}");
    window.scrollBy(0, 300);
    await rested();
    window.scrollTo(0, 0);
    await rested();
    expect(tipShown()).toBe(null);
    // The mouse leaves and comes back to the same spot: it has moved.
    await commands.moveMouse(0, 0);
    await hoverText(text);
    await expect.poll(tipShown).toBe(LONG[0]!.trail);
  });

  it("stays away after Escape with the mouse on the tooltip, over another row's cut-off text", async () => {
    const rows = [LONG[0]!, { ...LONG[0]!, id: "second", trail: `${LONG[0]!.trail}, again` }];
    await drawScrolling({ rows });
    await hoverText(query(".tl-data-table__text", rowsOf()[1]));
    await expect.poll(tipShown).toBe(rows[1]!.trail);
    // Onto the tooltip, then to where the first row's text is under it.
    const first = query(".tl-data-table__text", rowsOf()[0]).getBoundingClientRect();
    const box = tip().getBoundingClientRect();
    const top = (Math.max(first.top, box.top) + Math.min(first.bottom, box.bottom)) / 2;
    expect(top).toBeGreaterThan(box.top);
    await commands.glideMouse(first.left + 20, box.bottom - 2, 1);
    await commands.glideMouse(first.left + 30, top, 1);
    expect(tip().contains(document.elementFromPoint(first.left + 30, top))).toBe(true);
    await userEvent.keyboard("{Escape}");
    expect(tipShown()).toBe(null);
    await rested();
    expect(tipShown()).toBe(null);
  });

  it("comes back when the rows scroll away from a still mouse and back, with no Escape", async () => {
    const text = await drawScrolling();
    await hoverText(text);
    await expect.poll(tipShown).toBe(LONG[0]!.trail);
    window.scrollBy(0, 300);
    await expect.poll(tipShown).toBe(null);
    await rested();
    window.scrollTo(0, 0);
    await expect.poll(tipShown).toBe(LONG[0]!.trail);
  });

  it("leaves a resting mouse's text alone once a key moves focus to a row", async () => {
    const rows = [LONG[0]!, { ...LONG[0]!, id: "second", trail: "Short" }];
    const text = await drawScrolling({ rows });
    query(".tl-data-table__row").focus();
    await hoverText(text);
    await expect.poll(tipShown).toBe(rows[0]!.trail);
    // To the second row, which has no cut-off text.
    await userEvent.keyboard("{ArrowDown}");
    document.dispatchEvent(new Event("scroll"));
    await expect.poll(tipShown).toBe(null);
    await rested();
    expect(tipShown()).toBe(null);
  });

  it.skipIf(!hasTouch)("stays away once a tap has taken over from the mouse", async () => {
    await setTouch(true);
    const rows = [LONG[0]!, { ...LONG[0]!, id: "second", trail: `${LONG[0]!.trail}, again` }];
    const text = await drawScrolling({ rows });
    await hoverText(text);
    await expect.poll(tipShown).toBe(rows[0]!.trail);
    const box = query(".tl-data-table__text", rowsOf()[1]).getBoundingClientRect();
    await commands.touch(box.left + 10, box.top + 5, 50);
    await expect.poll(tipShown).toBe(rows[1]!.trail);
    document.dispatchEvent(new Event("scroll"));
    await expect.poll(tipShown).toBe(null);
    await rested();
    expect(tipShown()).toBe(null);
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

/** A table with ⋯ buttons and the pager. */
function Tappable(): React.ReactNode {
  return (
    <Trails
      rowActions={[{ label: "Rename", onSelect: () => {} }]}
      footer="pager"
      total={60}
      defaultPage={2}
    />
  );
}

/** A heading's height, a ⋯ button's height and width, and the pager's three buttons' heights. */
function tapHeights(): number[] {
  const sort = query(".tl-data-table__sort").getBoundingClientRect();
  const more = query(".tl-data-table__actions .tl-button").getBoundingClientRect();
  const pager = [...document.querySelectorAll(".tl-data-table__footer .tl-button")].map(
    (button) => button.getBoundingClientRect().height,
  );
  return [sort.height, more.height, more.width, ...pager];
}

describe("tap targets", () => {
  it("makes headings, ⋯ and pager buttons 44px tall at 760px and narrower", async () => {
    await page.viewport(760, 800);
    await render(<Tappable />);
    expect(tapHeights()).toEqual([44, 44, 44, 44, 44, 44]);
  });

  it("makes endless scroll's Try again 44px tall at 760px and narrower", async () => {
    await page.viewport(760, 800);
    await render(
      <Trails
        footer="scroll"
        total={60}
        onLoadMore={async () => Promise.reject(new Error("offline"))}
      />,
    );
    await vi.waitFor(() => expect(tryAgain()).not.toBeNull());
    expect(tryAgain()!.getBoundingClientRect().height).toBe(44);
  });

  it.skipIf(!hasTouch)("makes them 44px tall on a touch screen at any width", async () => {
    await setTouch(true);
    await render(<Tappable />);
    expect(tapHeights()).toEqual([44, 44, 44, 44, 44, 44]);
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
    // A box under 601px would stack its rows (D-379): six columns don't fit in 640px.
    await page.viewport(700, 800);
    await render(
      <div style={{ inlineSize: "640px" }}>
        <Trails columns={SIX} rowActions={[{ label: "Rename", onSelect: () => {} }]} />
      </div>,
    );
    const widths = [...document.querySelectorAll("th")].map(
      (cell) => cell.getBoundingClientRect().width,
    );
    expect(Math.min(...widths.slice(0, 4))).toBeGreaterThanOrEqual(120);
    const scroller = query(".tl-data-table__scroll");
    expect(scroller.scrollWidth).toBeGreaterThan(scroller.clientWidth);
    expect(scroller.getBoundingClientRect().width).toBe(640);
    expect(document.documentElement.scrollWidth).toBe(700);
  });
});

describe("the look", () => {
  it("draws the row link's ring inside it, where the cell can't clip it", async () => {
    await render(
      <>
        <button type="button">Before</button>
        <Trails rowHref={(row) => `#trail-${row.id}`} />
      </>,
    );
    query("button").focus();
    // View, the four headings and their resize handles, then the rows.
    await userEvent.keyboard("{Tab}".repeat(10));
    await userEvent.keyboard("{Tab}");
    const link = query(".tl-data-table__link:focus-visible");
    const style = getComputedStyle(link);
    expect([style.outlineStyle, style.outlineWidth, style.outlineOffset]).toEqual([
      "solid",
      "2px",
      "-2px",
    ]);
    // The ring is inside the link, and the link is inside the text that clips.
    const ring = link.getBoundingClientRect();
    const clip = query(
      ".tl-data-table__text",
      link.closest("td") ?? document,
    ).getBoundingClientRect();
    expect(ring.left).toBeGreaterThanOrEqual(clip.left);
    expect(ring.right).toBeLessThanOrEqual(clip.right);
    expect(ring.top).toBeGreaterThanOrEqual(clip.top);
    expect(ring.bottom).toBeLessThanOrEqual(clip.bottom);
  });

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

/** Which state the body shows: what's in it, by its parts. */
function bodyShows(): string {
  const body = query("tbody");
  if (body.querySelector(".tl-data-table__placeholder") !== null) {
    return `placeholders ${body.querySelectorAll(".tl-data-table__placeholder").length}`;
  }
  const state = body.querySelector<HTMLElement>(".tl-data-table__state");
  if (state !== null) {
    return `${state.dataset["state"] ?? ""} ${state.querySelector(".tl-empty-state__title")?.textContent ?? ""}`;
  }
  return `${body.hasAttribute("data-paused") ? "paused" : "rows"} ${rowsOf().length}`;
}

const FAILED = {
  title: "Couldn't load trails",
  text: "Check your connection.",
  retryLabel: "Try again",
};

/** Where a cell's content ends, inside its padding. */
const contentEnd = (cell: HTMLElement): number =>
  cell.getBoundingClientRect().right - Number.parseFloat(getComputedStyle(cell).paddingRight);
/** Where a cell's content starts, inside its padding. */
const contentStart = (cell: HTMLElement): number =>
  cell.getBoundingClientRect().left + Number.parseFloat(getComputedStyle(cell).paddingLeft);
/** A placeholder cell's bar. */
const barIn = (cell: HTMLElement): DOMRect => query(".tl-skeleton", cell).getBoundingClientRect();
/** The loading bar's animation. */
const slideOf = (bar: Element): string => getComputedStyle(bar, "::after").animationName;

describe("states", () => {
  it("shows placeholders, faded rows, the error, No data or the rows, with headings in each", async () => {
    const screen = await render(<Trails loading rows={[]} />);
    const seen: string[] = [];
    const look = (): void => {
      seen.push(bodyShows());
      expect(document.querySelectorAll("th .tl-data-table__sort")).toHaveLength(4);
    };
    look();
    await screen.rerender(<Trails loading />);
    look();
    await screen.rerender(<Trails error={FAILED} />);
    look();
    // Try again with the old rows still there: placeholders, not the old rows.
    await screen.rerender(<Trails loading error={FAILED} />);
    look();
    await screen.rerender(<Trails rows={[]} />);
    look();
    await screen.rerender(<Trails error={null} />);
    look();
    expect(seen).toEqual([
      "placeholders 6",
      "paused 3",
      "error Couldn't load trails",
      "placeholders 6",
      "empty No trails yet",
      "rows 3",
    ]);
  });

  it("draws six placeholder rows, a bar per cell, hidden and with no Tab stop or loading bar", async () => {
    await render(
      <Trails loading rows={[]} rowActions={[{ label: "Rename", onSelect: () => {} }]} />,
    );
    const rows = [...document.querySelectorAll<HTMLElement>(".tl-data-table__placeholder")];
    expect(rows).toHaveLength(6);
    for (const row of rows) {
      expect(row.getAttribute("aria-hidden")).toBe("true");
      expect(row.querySelectorAll(".tl-skeleton")).toHaveLength(4);
      expect(row.querySelectorAll("[tabindex], a, button")).toHaveLength(0);
    }
    expect(new Set(rows[0]!.querySelectorAll<HTMLElement>(".tl-skeleton")).size).toBe(4);
    const widths = [...rows[0]!.querySelectorAll(".tl-skeleton")].map(
      (bar) => bar.getBoundingClientRect().width,
    );
    expect(new Set(widths).size).toBeGreaterThan(1);
    // The number column's bar ends at the cell's end edge, the others start at its start.
    const cells = [...rows[0]!.querySelectorAll<HTMLElement>("td")];
    expect(Math.abs(barIn(cells[3]!).right - contentEnd(cells[3]!))).toBeLessThan(1);
    expect(Math.abs(barIn(cells[0]!).left - contentStart(cells[0]!))).toBeLessThan(1);
    expect(document.querySelector(".tl-data-table__progress")).toBeNull();
  });

  it("fades and pauses the rows on a later load, keeping focus, arrow keys and sorting", async () => {
    const onRowOpen = vi.fn<(row: Trail) => void>();
    const onSortChange = vi.fn<(sort: DataTableSort) => void>();
    const screen = await render(<Trails onRowOpen={onRowOpen} onSortChange={onSortChange} />);
    rowNamed("Lantern Ridge").focus();
    await screen.rerender(<Trails loading onRowOpen={onRowOpen} onSortChange={onSortChange} />);
    expect(focused()).toBe("row Lantern Ridge");
    expect(getComputedStyle(query("tbody")).opacity).toBe("0.45");
    expect(query(".tl-data-table__progress").getBoundingClientRect().height).toBe(2);
    // Paused: no opening by Enter or a click, and no pressable look.
    await userEvent.keyboard("{Enter}");
    await screen.getByRole("cell", { name: "Foothills" }).click();
    expect(onRowOpen).not.toHaveBeenCalled();
    expect(rowsOf().filter((row) => row.hasAttribute("data-opens"))).toHaveLength(0);
    // Reading isn't paused: arrow keys move, and headings sort.
    rowNamed("Lantern Ridge").focus();
    await userEvent.keyboard("{ArrowDown}");
    expect(focused()).toBe("row Otter Bend");
    await screen.getByRole("button", { name: "Region" }).click();
    expect(onSortChange).toHaveBeenCalledTimes(1);
    // Done loading: it opens again.
    await screen.rerender(<Trails onRowOpen={onRowOpen} onSortChange={onSortChange} />);
    rowNamed("Otter Bend").focus();
    await userEvent.keyboard("{Enter}");
    expect(onRowOpen.mock.calls.map(([row]) => row.id)).toEqual(["t3"]);
    expect(document.querySelector(".tl-data-table__progress")).toBeNull();
  });

  // An iPhone can't hover.
  it.skipIf(isIphone)("gives paused rows no hover or pressed look", async () => {
    const screen = await render(<Trails onRowOpen={() => {}} />);
    const row = rowNamed("Lantern Ridge");
    const clear = getComputedStyle(row).backgroundColor;
    await screen.getByRole("cell", { name: "North Ridge" }).hover();
    expect(getComputedStyle(row).backgroundColor).not.toBe(clear);
    await screen.rerender(<Trails loading onRowOpen={() => {}} />);
    expect(getComputedStyle(row).backgroundColor).toBe(clear);
    const pressed = await whileForced(
      row,
      ["hover", "active"],
      () => getComputedStyle(row).backgroundColor,
    );
    expect(pressed).toBe(clear);
    await parkPointer();
  });

  it.skipIf(!hasTouch)("still shows a cut-off cell's full text on a tap while paused", async () => {
    await setTouch(true);
    await render(<Trails loading rows={LONG} columns={NARROW} onRowOpen={() => {}} />);
    const box = query(".tl-data-table__text").getBoundingClientRect();
    await commands.touch(box.left + 10, box.top + 5, 50);
    await expect.poll(tipShown).toBe(LONG[0]!.trail);
  });

  it("pauses the row link while loading", async () => {
    const followed: string[] = [];
    const link = (props: { href: string }): React.ReactNode => (
      <a
        {...props}
        onClick={(event) => {
          event.preventDefault();
          followed.push(props.href);
        }}
      />
    );
    const screen = await render(
      <Trails loading rowHref={(row) => `#trail-${row.id}`} renderLink={link} />,
    );
    const before = window.location.hash;
    await screen.getByRole("link", { name: "Cedar Hollow" }).click();
    rowNamed("Otter Bend").focus();
    await userEvent.keyboard("{Enter}");
    expect(followed).toEqual([]);
    expect(window.location.hash).toBe(before);
    // A plain link, without renderLink, doesn't go either.
    await screen.rerender(<Trails loading rowHref={(row) => `#trail-${row.id}`} />);
    await screen.getByRole("link", { name: "Lantern Ridge" }).click();
    expect(window.location.hash).toBe(before);
  });

  it("pauses the ⋯ button: it says so, and opens nothing by click or key", async () => {
    const screen = await render(
      <Trails loading rowActions={[{ label: "Rename", onSelect: () => {} }]} />,
    );
    const button = screen.getByRole("button", { name: "Actions for Cedar Hollow" });
    await expect.element(button).toHaveAttribute("aria-disabled", "true");
    rowsOf()[0]!.focus();
    await userEvent.keyboard("{Tab}");
    expect(focused()).toBe("Actions for Cedar Hollow");
    const opened = await sequentially(["{ArrowDown}", "{ArrowUp}", "{Enter}", " "], async (key) => {
      await userEvent.keyboard(key);
      return document.querySelectorAll(".tl-menu__list:popover-open").length;
    });
    expect(opened).toEqual([0, 0, 0, 0]);
    // Playwright waits for a button with aria-disabled to be enabled: press it anyway.
    await button.click({ force: true });
    expect(document.querySelectorAll(".tl-menu__list:popover-open")).toHaveLength(0);
    // No trap: Tab and Shift+Tab still leave it.
    button.element().focus();
    await userEvent.keyboard("{Shift>}{Tab}{/Shift}");
    expect(focused()).toBe("row Cedar Hollow");
    await userEvent.keyboard("{Tab}{Tab}");
    expect(focused()).toBe("page");
    await screen.rerender(<Trails rowActions={[{ label: "Rename", onSelect: () => {} }]} />);
    await expect.element(button).not.toHaveAttribute("aria-disabled");
    button.element().focus();
    await userEvent.keyboard("{ArrowDown}");
    await expect.poll(focused).toBe("Rename");
  });

  it("closes an open ⋯ menu when a load starts, with focus back on its button", async () => {
    const actions = [{ label: "Rename", onSelect: () => {} }];
    const screen = await render(<Trails rowActions={actions} />);
    await screen.getByRole("button", { name: "Actions for Otter Bend" }).click();
    await expect.poll(focused).toBe("Rename");
    await screen.rerender(<Trails loading rowActions={actions} />);
    await expect
      .poll(() => document.querySelectorAll(".tl-menu__list:popover-open").length)
      .toBe(0);
    expect(focused()).toBe("Actions for Otter Bend");
  });

  it("slides the loading bar the other way in right-to-left text, and stills it under reduced motion", async () => {
    noMotion.remove();
    try {
      await render(
        <>
          <Trails loading />
          <div dir="rtl">
            <Trails loading />
          </div>
        </>,
      );
      const bars = [...document.querySelectorAll(".tl-data-table__progress")];
      expect(bars.map(slideOf)).toEqual(["tl-data-table-slide", "tl-data-table-slide-rtl"]);
      expect(paint(getComputedStyle(bars[0]!, "::after").backgroundColor)).toEqual(
        resolveToken("accent"),
      );
      expect(getComputedStyle(query("tbody")).transitionDuration).toBe("0.15s");
      await setMedia({ "prefers-reduced-motion": "reduce" });
      expect(bars.map(slideOf)).toEqual(["none", "none"]);
      for (const bar of bars) {
        expect(getComputedStyle(bar, "::after").width).toBe(getComputedStyle(bar).width);
      }
      expect(getComputedStyle(query("tbody")).transitionDuration).toBe("0s");
    } finally {
      await setMedia({ "prefers-reduced-motion": "no-preference" });
      document.head.append(noMotion);
    }
  });

  it("tells screen readers it's busy, then says loading, No data or the error after a moment", async () => {
    const lines = (): [string, string] => [
      query('[role="status"]', query(".tl-data-table")).textContent,
      query('[role="alert"]', query(".tl-data-table")).textContent,
    ];
    // The page's clock stands still, so a slow machine can't reach the moment before the first look.
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    let screen: Awaited<ReturnType<typeof render>>;
    try {
      screen = await render(<Trails loading rows={[]} />);
      expect(query("table").getAttribute("aria-busy")).toBe("true");
      // Not at once: screen readers miss text that's there from the start.
      expect(lines()).toEqual(["", ""]);
      vi.advanceTimersByTime(1000);
    } finally {
      vi.useRealTimers();
    }
    await expect.poll(lines).toEqual(["Loading trails", ""]);
    // Outside the busy table.
    expect(query("table").contains(query('[role="status"]', query(".tl-data-table")))).toBe(false);
    await screen.rerender(<Trails rows={[]} />);
    expect(query("table").hasAttribute("aria-busy")).toBe(false);
    await expect.poll(lines).toEqual(["No trails yet", ""]);
    await screen.rerender(<Trails rows={[]} error={FAILED} />);
    await expect.poll(lines).toEqual(["", "Couldn't load trails"]);
    await screen.rerender(<Trails />);
    expect(lines()).toEqual(["", ""]);
    // The visible states aren't live regions themselves.
    expect(document.querySelectorAll(".tl-data-table__state [role]")).toHaveLength(0);
  });

  it.skipIf(!isChromium)(
    "puts the spoken lines, and not the placeholders, in the accessibility tree",
    async () => {
      await render(<Trails loading rows={[]} />);
      await expect
        .poll(() => query('[role="status"]', query(".tl-data-table")).textContent)
        .toBe("Loading trails");
      const nodes = await axTree();
      expect(nodes.filter((node) => node.role?.value === "row")).toHaveLength(1);
      expect(
        nodes
          .find((node) => node.role?.value === "table")
          ?.properties?.find((prop) => prop.name === "busy")?.value.value,
      ).toBeTruthy();
      const status = nodes.find((node) => node.role?.value === "status");
      const texts = nodes
        .filter((node) => node.role?.value === "StaticText")
        .map((node) => node.name?.value);
      expect(status).toBeDefined();
      expect(texts).toContain("Loading trails");
    },
  );

  it("shows No data with a list icon and the app's words, centered in the box", async () => {
    const screen = await render(
      <Trails
        rows={[]}
        empty={{
          title: "No trails yet",
          text: "Trails you add show here.",
          action: <button type="button">Add a trail</button>,
        }}
      />,
    );
    await expect.element(screen.getByText("Trails you add show here.")).toBeVisible();
    await expect.element(screen.getByRole("button", { name: "Add a trail" })).toBeVisible();
    const cell = query(".tl-data-table__state-cell");
    expect(cell.getAttribute("colspan")).toBe("4");
    expect(query(".tl-empty-state__icon svg", cell).innerHTML).toBe(drawn("list"));
    const box = query(".tl-data-table__scroll").getBoundingClientRect();
    const title = query(".tl-empty-state__title", cell);
    expect(title.textContent).toBe("No trails yet");
    const { left, right } = title.getBoundingClientRect();
    expect(Math.abs((left + right) / 2 - (box.left + box.right) / 2)).toBeLessThan(2);
  });

  it("keeps the state in view in a narrow container, as the box scrolls sideways", async () => {
    await page.viewport(700, 800);
    await render(
      <div style={{ inlineSize: 640 }}>
        <Trails columns={SIX} rows={[]} error={FAILED} onRetry={() => {}} />
      </div>,
    );
    const scroll = query(".tl-data-table__scroll");
    expect(scroll.scrollWidth).toBeGreaterThan(scroll.clientWidth);
    const inside = (): void => {
      const box = scroll.getBoundingClientRect();
      for (const part of query(".tl-empty-state").children) {
        const at = part.getBoundingClientRect();
        expect(at.left).toBeGreaterThanOrEqual(box.left);
        expect(at.right).toBeLessThanOrEqual(box.right);
      }
    };
    inside();
    scroll.scrollLeft = scroll.scrollWidth;
    await expect.poll(() => scroll.scrollLeft).toBeGreaterThan(0);
    inside();
  });

  it("shows the error with an alert icon in --danger, and Try again calls onRetry once", async () => {
    const onRetry = vi.fn<() => void>();
    const screen = await render(<Trails error={FAILED} onRetry={onRetry} />);
    await expect.element(screen.getByText("Check your connection.")).toBeVisible();
    const icon = query(".tl-data-table__state .tl-empty-state__icon");
    expect(query("svg", icon).innerHTML).toBe(drawn("alert"));
    expect(paint(getComputedStyle(icon).color)).toEqual(resolveToken("danger"));
    await screen.getByRole("button", { name: "Try again" }).click();
    expect(onRetry).toHaveBeenCalledTimes(1);
    await screen.rerender(<Trails error={FAILED} />);
    expect(document.querySelectorAll(".tl-data-table__state button")).toHaveLength(0);
  });

  it("keeps focus in the table when Try again goes, and doesn't move it when rows arrive", async () => {
    const screen = await render(<Trails rows={[]} error={FAILED} onRetry={() => {}} />);
    screen.getByRole("button", { name: "Try again" }).element().focus();
    await userEvent.keyboard("{Enter}");
    await screen.rerender(<Trails rows={[]} loading error={FAILED} onRetry={() => {}} />);
    await expect.poll(() => document.activeElement).toBe(query("table"));
    await screen.rerender(<Trails />);
    expect(document.activeElement).toBe(query("table"));
    // Tab goes on to the headings, then the rows.
    await userEvent.keyboard("{Tab}");
    expect(focused()).toBe("Trail");
  });

  it("moves focus to the Tab-stop row when the focused row goes after a reload", async () => {
    const screen = await render(<Trails />);
    rowNamed("Otter Bend").focus();
    await screen.rerender(<Trails rows={TRAILS.slice(0, 2)} />);
    await expect.poll(focused).toBe("row Cedar Hollow");
    // A click elsewhere on the page then leaves focus be.
    rowNamed("Cedar Hollow").blur();
    await Promise.resolve();
    await screen.rerender(<Trails rows={TRAILS.slice(1, 2)} />);
    expect(focused()).toBe("page");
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
          <Trails
            onRowOpen={() => {}}
            defaultSort={{ key: "trail", direction: "ascending" }}
            footer="pager"
            total={60}
          />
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
      // The pager's words, and its line's edge.
      expect(textContrast(query(".tl-data-table__range"))).toBeGreaterThanOrEqual(4.5);
      expect(textContrast(query(".tl-data-table__page-size > span"))).toBeGreaterThanOrEqual(4.5);
      const footerEdge = paint(getComputedStyle(query(".tl-data-table__footer")).borderLeftColor);
      expect(contrast(footerEdge, behind)).toBeGreaterThanOrEqual(3);
    },
  );

  it.each(["card", "background"])(
    "fills its box with the card color on %s, and keeps the end note at 4.5:1",
    async (surface) => {
      root.dataset.palette = palette;
      root.dataset.theme = theme;
      const fill = (selector: string): number[] =>
        paint(getComputedStyle(query(selector)).backgroundColor);
      const screen = await render(
        <div style={{ background: `var(--${surface})`, padding: 16 }}>
          <Trails footer="pager" total={60} />
        </div>,
      );
      expect([fill(".tl-data-table__scroll"), fill(".tl-data-table__footer")]).toEqual([
        resolveToken("card"),
        resolveToken("card"),
      ]);
      await screen.rerender(
        <div style={{ background: `var(--${surface})`, padding: 16 }}>
          <Trails
            footer="scroll"
            total={60}
            onLoadMore={async () => Promise.reject(new Error("offline"))}
          />
        </div>,
      );
      expect([fill(".tl-data-table__scroll"), fill("th")]).toEqual([
        resolveToken("card"),
        resolveToken("card"),
      ]);
      await vi.waitFor(() => expect(tryAgain()).not.toBeNull());
      expect(textContrast(query(".tl-data-table__end > span"))).toBeGreaterThanOrEqual(4.5);
      const line = paint(getComputedStyle(query(".tl-data-table__end")).borderTopColor);
      expect(line).toEqual(resolveToken("border"));
    },
  );
});

/** The pager, or null. */
const footerOf = (): HTMLElement | null => document.querySelector(".tl-data-table__footer");
const rangeText = (): string => query(".tl-data-table__range").textContent;
/** Finds a button or fails the test. */
function buttonAt(selector: string): HTMLButtonElement {
  const element = query(selector);
  if (!(element instanceof HTMLButtonElement)) {
    throw new TypeError(`${selector} isn't a button`);
  }
  return element;
}
const button = (name: string): HTMLButtonElement =>
  buttonAt(`.tl-data-table__footer [aria-label="${name}"]`);
const sizeButton = (): HTMLButtonElement => buttonAt(".tl-data-table__page-size .tl-button");
const footerShows = (): boolean => footerOf() !== null;
/** Whether each chevron is flipped. */
const chevronsFlipped = (): boolean[] =>
  [...document.querySelectorAll(".tl-data-table__chevron")].map(
    (icon) => getComputedStyle(icon).transform !== "none",
  );

/** Presses a pager button with the keyboard, which focuses it in every engine. */
async function press(name: string): Promise<void> {
  button(name).focus();
  await userEvent.keyboard("{Enter}");
}

/** The Rows per page choices, and whether each is chosen, from its open menu. */
async function sizeChoices(): Promise<string[]> {
  await userEvent.click(sizeButton());
  const items = [...document.querySelectorAll(':popover-open [role="menuitemradio"]')];
  const seen = items.map((item) => `${item.textContent} ${item.getAttribute("aria-checked")}`);
  await userEvent.keyboard("{Escape}");
  return seen;
}

describe("the pager", () => {
  it("has no footer unless asked", async () => {
    await render(<Trails total={60} />);
    expect(footerOf()).toBeNull();
    expect(rowsOf()).toHaveLength(3);
  });

  it("shows rows per page, the range and Previous and Next", async () => {
    await render(<Trails footer="pager" total={60} />);
    const footer = footerOf()!;
    expect([footer.getAttribute("role"), footer.getAttribute("aria-label")]).toEqual([
      "group",
      "Pages",
    ]);
    expect(footer.closest("table")).toBeNull();
    expect(query(".tl-data-table__page-size > span").textContent).toBe("Rows per page");
    expect([sizeButton().textContent, sizeButton().getAttribute("aria-label")]).toEqual([
      "10",
      "Rows per page, 10",
    ]);
    expect([button("Previous page").textContent, button("Next page").textContent]).toEqual([
      "Previous",
      "Next",
    ]);
    expect(rangeText()).toBe("1–10 of 60");
    expect([button("Previous page").disabled, button("Next page").disabled]).toEqual([true, false]);
    expect(await sizeChoices()).toEqual(["10 true", "20 false", "50 false"]);
    // After the rows in the Tab order.
    const order = [rowsOf()[0]!, sizeButton(), button("Next page")];
    expect(
      order.every(
        (element, at) =>
          at === 0 ||
          Boolean(
            order[at - 1]!.compareDocumentPosition(element) & Node.DOCUMENT_POSITION_FOLLOWING,
          ),
      ),
    ).toBe(true);
  });

  it("shows a size that isn't offered", async () => {
    await render(<Trails footer="pager" total={60} pageSize={25} pageSizes={[10, 20]} />);
    expect(sizeButton().textContent).toBe("25");
    expect(rangeText()).toBe("1–25 of 60");
    expect(await sizeChoices()).toEqual(["10 false", "20 false"]);
  });

  it("pages forward and back, and goes back to page 1 for a new size", async () => {
    const onPageChange = vi.fn<(page: number) => void>();
    const onPageSizeChange = vi.fn<(size: number) => void>();
    await render(
      <Trails
        footer="pager"
        total={60}
        onPageChange={onPageChange}
        onPageSizeChange={onPageSizeChange}
      />,
    );
    await press("Next page");
    expect(rangeText()).toBe("11–20 of 60");
    await press("Next page");
    await press("Previous page");
    expect(rangeText()).toBe("11–20 of 60");
    expect(onPageChange.mock.calls.flat()).toEqual([2, 3, 2]);
    // The rows are the app's: the table never slices them.
    expect(rowsOf()).toHaveLength(3);
    await userEvent.click(sizeButton());
    await userEvent.click(document.querySelectorAll(':popover-open [role="menuitemradio"]')[1]!);
    expect(onPageSizeChange.mock.calls.flat()).toEqual([20]);
    expect(onPageChange.mock.lastCall).toEqual([1]);
    expect([sizeButton().textContent, rangeText()]).toEqual(["20", "1–20 of 60"]);
  });

  it("kept by the app, it changes nothing itself", async () => {
    const onPageChange = vi.fn<(page: number) => void>();
    const onPageSizeChange = vi.fn<(size: number) => void>();
    await render(
      <Trails
        footer="pager"
        total={60}
        page={2}
        pageSize={10}
        onPageChange={onPageChange}
        onPageSizeChange={onPageSizeChange}
      />,
    );
    await press("Next page");
    await userEvent.click(sizeButton());
    await userEvent.click(document.querySelectorAll(':popover-open [role="menuitemradio"]')[2]!);
    expect(onPageChange.mock.calls.flat()).toEqual([3, 1]);
    expect(onPageSizeChange.mock.calls.flat()).toEqual([50]);
    expect([sizeButton().textContent, rangeText()]).toEqual(["10", "11–20 of 60"]);
  });

  it("turns off Previous on the first page and Next on the last", async () => {
    const screen = await render(<Trails footer="pager" total={55} page={6} />);
    expect(rangeText()).toBe("51–55 of 55");
    expect([button("Previous page").disabled, button("Next page").disabled]).toEqual([false, true]);
    await screen.rerender(<Trails footer="pager" total={60} page={6} />);
    expect(rangeText()).toBe("51–60 of 60");
    expect(button("Next page").disabled).toBe(true);
    await screen.rerender(<Trails footer="pager" total={0} page={1} />);
    expect(rangeText()).toBe("0–0 of 0");
    expect([button("Previous page").disabled, button("Next page").disabled]).toEqual([true, true]);
    // Without a total, it counts the rows it's given.
    await screen.rerender(<Trails footer="pager" page={1} />);
    expect(rangeText()).toBe("1–3 of 3");
  });

  it("goes to the last page when the total shrinks", async () => {
    const onPageChange = vi.fn<(page: number) => void>();
    const screen = await render(
      <Trails footer="pager" total={60} page={7} loading onPageChange={onPageChange} />,
    );
    // Not while loading: the total may be old.
    expect(onPageChange).not.toHaveBeenCalled();
    // The filtered list is shorter, and page 7 came back empty: No data, with no pager to go back.
    await screen.rerender(
      <Trails footer="pager" total={30} page={7} rows={[]} onPageChange={onPageChange} />,
    );
    await vi.waitFor(() => expect(onPageChange.mock.calls.flat()).toEqual([3]));
    await screen.rerender(
      <Trails footer="pager" total={30} page={7} rows={TRAILS} onPageChange={onPageChange} />,
    );
    expect(onPageChange.mock.calls.flat()).toEqual([3]);
    expect([rangeText(), button("Next page").disabled]).toEqual(["21–30 of 30", true]);
    // Kept by the table, it moves there itself.
    await screen.unmount();
    const kept = vi.fn<(page: number) => void>();
    await render(<Trails footer="pager" total={30} defaultPage={7} onPageChange={kept} />);
    await vi.waitFor(() => expect(kept.mock.calls.flat()).toEqual([3]));
    expect(rangeText()).toBe("21–30 of 30");
    await press("Previous page");
    expect(rangeText()).toBe("11–20 of 30");
  });

  it("moves focus to the other button at either end", async () => {
    await render(<Trails footer="pager" total={30} />);
    await press("Next page");
    await press("Next page");
    expect(rangeText()).toBe("21–30 of 30");
    expect(document.activeElement).toBe(button("Previous page"));
    await userEvent.keyboard("{Enter}");
    await userEvent.keyboard("{Enter}");
    expect(rangeText()).toBe("1–10 of 30");
    expect(document.activeElement).toBe(button("Next page"));
  });

  it("moves focus to Rows per page when there's one page", async () => {
    const screen = await render(<Trails footer="pager" total={20} page={1} />);
    button("Next page").focus();
    await screen.rerender(<Trails footer="pager" total={10} page={1} />);
    expect(button("Next page").disabled).toBe(true);
    expect(document.activeElement).toBe(sizeButton());
  });

  it("takes its words from footerText", async () => {
    await render(
      <Trails
        footer="pager"
        total={60}
        defaultPage={2}
        footerText={{
          pages: "Seiten",
          rowsPerPage: "Zeilen pro Seite",
          previous: "Zurück",
          next: "Weiter",
          previousPage: "Vorherige Seite",
          nextPage: "Nächste Seite",
          range: (from, to, total) => `${from} bis ${to} von ${total}`,
        }}
      />,
    );
    expect(footerOf()!.getAttribute("aria-label")).toBe("Seiten");
    expect(query(".tl-data-table__page-size > span").textContent).toBe("Zeilen pro Seite");
    expect(sizeButton().getAttribute("aria-label")).toBe("Zeilen pro Seite, 10");
    expect([button("Vorherige Seite").textContent, button("Nächste Seite").textContent]).toEqual([
      "Zurück",
      "Weiter",
    ]);
    expect(rangeText()).toBe("11 bis 20 von 60");
  });

  it("hides in every state but a later load", async () => {
    const onPageChange = vi.fn<(page: number) => void>();
    const screen = await render(
      <Trails footer="pager" total={60} loading rows={[]} onPageChange={onPageChange} />,
    );
    const seen = [footerShows()];
    await screen.rerender(<Trails footer="pager" total={60} error={FAILED} />);
    seen.push(footerShows());
    await screen.rerender(<Trails footer="pager" total={60} rows={[]} />);
    seen.push(footerShows());
    await screen.rerender(<Trails footer="pager" total={60} loading onPageChange={onPageChange} />);
    seen.push(footerShows());
    expect(seen).toEqual([false, false, false, true]);
    expect(query(".tl-data-table").hasAttribute("data-footer")).toBe(true);
    await press("Next page");
    expect(onPageChange.mock.calls.flat()).toEqual([2]);
  });

  it("tells screen readers each row's place in the total", async () => {
    await render(<Trails footer="pager" total={60} defaultPage={2} />);
    expect(query("table").getAttribute("aria-rowcount")).toBe("61");
    expect(rowsOf().map((row) => row.getAttribute("aria-rowindex"))).toEqual(["12", "13", "14"]);
  });

  it("points its chevrons the other way in right-to-left text", async () => {
    const screen = await render(<Trails footer="pager" total={60} />);
    expect(chevronsFlipped()).toEqual([false, false]);
    await screen.unmount();
    await render(
      <div dir="rtl">
        <Trails footer="pager" total={60} />
      </div>,
    );
    expect(chevronsFlipped()).toEqual([true, true]);
  });

  // Below 601px of box the phone's pager row shows instead (F15b), so the wide pager meets its
  // narrowest box at 601px.
  it("fits its narrowest box, and gives way to the phone's row below it", async () => {
    await page.viewport(360, 800);
    const screen = await render(
      <div style={{ inlineSize: 601 }}>
        <Trails footer="pager" total={60} />
      </div>,
    );
    const footer = footerOf()!.getBoundingClientRect();
    const size = query(".tl-data-table__page-size").getBoundingClientRect();
    const paging = query(".tl-data-table__paging").getBoundingClientRect();
    expect(
      [size, paging].every((part) => part.left >= footer.left && part.right <= footer.right),
    ).toBe(true);
    expect(footerOf()!.scrollWidth).toBeLessThanOrEqual(footerOf()!.clientWidth);
    await screen.rerender(
      <div style={{ inlineSize: 320 }}>
        <Trails footer="pager" total={60} />
      </div>,
    );
    await vi.waitFor(() => expect(footerOf()?.dataset["look"]).toBe("row"));
    expect(document.querySelector(".tl-data-table__page-size")).toBeNull();
    expect(footerOf()!.scrollWidth).toBeLessThanOrEqual(footerOf()!.clientWidth);
  });
});

/** The live region's text, and how it's read out. */
async function region(): Promise<[string | undefined, unknown, unknown]> {
  const nodes = await axTree();
  const at = nodes.findIndex(
    (each) => each.properties?.some((prop) => prop.name === "live") === true,
  );
  const prop = (name: string): unknown =>
    nodes[at]?.properties?.find((each) => each.name === name)?.value.value;
  // Its text is the static text inside it, the next node in order.
  const text = nodes.slice(at + 1).find((each) => each.role?.value === "StaticText");
  return [text?.name?.value, prop("live"), prop("atomic")];
}

// Reading the accessibility tree needs Chromium's DevTools.
describe.skipIf(!isChromium)("the pager in the accessibility tree", () => {
  it("puts the range in a polite live region that changes with the page", async () => {
    await render(<Trails footer="pager" total={60} />);
    expect(await region()).toEqual(["1–10 of 60", "polite", true]);
    await press("Next page");
    expect(await region()).toEqual(["11–20 of 60", "polite", true]);
  });
});

/** 240 made-up trails, for endless scroll. */
const MANY: Trail[] = Array.from({ length: 240 }, (_, at) => ({
  id: `m${at + 1}`,
  trail: `Trail ${at + 1}`,
  region: "Foothills",
  status: "Open",
  report: "2026-12-01",
  distance: at + 1,
}));

type LoadMore = NonNullable<DataTableProps<Trail>["onLoadMore"]>;

const boxOf = (): HTMLElement => query(".tl-data-table__scroll");
const noteOf = (): HTMLElement | null => document.querySelector(".tl-data-table__end");
const noteText = (): string => query(".tl-data-table__end > span").textContent;
const tryAgain = (): HTMLButtonElement | null =>
  document.querySelector<HTMLButtonElement>(".tl-data-table__end .tl-button");
/** Scrolls the table's box, and waits for the browser to say what's in view. */
async function scrollBox(top: number): Promise<void> {
  boxOf().scrollTop = top;
  await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
}
const toEnd = async (): Promise<void> => scrollBox(boxOf().scrollHeight);
/** Waits until the browser reports the end note out of the table's near-the-end range. */
async function endLeft(): Promise<void> {
  await new Promise<void>((done) => {
    const watcher = new IntersectionObserver(
      (entries) => {
        if (entries.every((entry) => !entry.isIntersecting)) {
          watcher.disconnect();
          done();
        }
      },
      { root: boxOf(), rootMargin: "0px 0px 88px 0px" },
    );
    watcher.observe(noteOf()!);
  });
  await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
}
/** A short wait, for a request that mustn't come. */
const settle = async (): Promise<void> => new Promise((done) => setTimeout(done, 150));

describe("endless scroll", () => {
  it("scrolls its own box under stuck headings", async () => {
    await render(<Trails footer="scroll" rows={MANY.slice(0, 50)} total={240} />);
    const box = boxOf();
    // 28rem by default, and the page doesn't scroll.
    expect(box.getBoundingClientRect().height).toBe(448);
    expect(box.scrollHeight).toBeGreaterThan(box.clientHeight);
    expect(document.documentElement.scrollHeight).toBeLessThanOrEqual(800);
    await scrollBox(600);
    expect(box.scrollTop).toBe(600);
    expect(window.scrollY).toBe(0);
    // The strip carries the frame's top edge, so the headings stick at the very top of the box.
    const heading = query("th").getBoundingClientRect();
    expect(heading.top).toBe(box.getBoundingClientRect().top);
    expect(heading.top).toBe(query(".tl-data-table__toolbar").getBoundingClientRect().bottom);
  });

  it("keeps its own top edge above stuck headings with no strip", async () => {
    await render(<Trails footer="scroll" rows={MANY.slice(0, 50)} total={240} viewMenu={false} />);
    expect(document.querySelector(".tl-data-table__toolbar")).toBeNull();
    await scrollBox(600);
    expect(query("th").getBoundingClientRect().top).toBe(boxOf().getBoundingClientRect().top + 1);
  });

  it("keeps the empty column's heading over the rows too, after a resize", async () => {
    await render(<Trails footer="scroll" rows={MANY.slice(0, 50)} total={240} />);
    await nudge("Region", "ArrowLeft", 5);
    await scrollBox(600);
    const filler = fillerOf()!;
    expect(widthOf(filler)).toBeGreaterThan(20);
    const { left, top, width, height } = filler.getBoundingClientRect();
    expect(top).toBe(query("th").getBoundingClientRect().top);
    expect(document.elementFromPoint(left + width / 2, top + height / 2)).toBe(filler);
    expect(paint(getComputedStyle(filler).backgroundColor)).toEqual(resolveToken("card"));
  });

  it("asks afresh when rows are deleted back to where an old request stood", async () => {
    const onLoadMore = vi.fn<LoadMore>(async () => new Promise<void>(() => {}));
    const table = (rows: number): React.ReactNode => (
      <Trails footer="scroll" rows={MANY.slice(0, rows)} total={240} onLoadMore={onLoadMore} />
    );
    const screen = await render(table(5));
    await vi.waitFor(() => expect(onLoadMore).toHaveBeenCalledTimes(1));
    await screen.rerender(table(30));
    await endLeft();
    expect(onLoadMore).toHaveBeenCalledTimes(1);
    await screen.rerender(table(5));
    await vi.waitFor(() => expect(onLoadMore).toHaveBeenCalledTimes(2));
  });

  it("takes the app's height", async () => {
    const screen = await render(
      <Trails footer="scroll" rows={MANY.slice(0, 50)} total={240} maxHeight={300} />,
    );
    expect(boxOf().getBoundingClientRect().height).toBe(300);
    await screen.rerender(
      <Trails footer="scroll" rows={MANY.slice(0, 50)} total={240} maxHeight="20rem" />,
    );
    expect(boxOf().getBoundingClientRect().height).toBe(320);
    // Fewer rows: only as tall as they are.
    await screen.rerender(<Trails footer="scroll" total={3} maxHeight={600} />);
    expect(boxOf().getBoundingClientRect().height).toBeLessThan(400);
    expect(boxOf().scrollHeight).toBe(boxOf().clientHeight);
  });

  it.each([1280, 760])("keeps a focused row clear of the headings at %ipx", async (width) => {
    await page.viewport(width, 800);
    await render(<Trails footer="scroll" rows={MANY.slice(0, 50)} total={240} />);
    await scrollBox(1200);
    const row = rowsOf()[20]!;
    row.focus();
    await userEvent.keyboard("{ArrowUp}");
    const above = rowsOf()[19]!;
    expect(document.activeElement).toBe(above);
    const head = query("thead").getBoundingClientRect();
    expect(above.getBoundingClientRect().top).toBeGreaterThanOrEqual(head.bottom - 0.5);
  });

  it("keeps the line under its stuck headings", async () => {
    await render(<Trails footer="scroll" rows={MANY.slice(0, 50)} total={240} />);
    await scrollBox(800);
    const style = getComputedStyle(query("th"));
    expect([style.position, style.borderBottomStyle, style.borderBottomWidth]).toEqual([
      "sticky",
      "solid",
      "1px",
    ]);
    expect(paint(style.borderBottomColor)).toEqual(resolveToken("input"));
    expect(paint(style.backgroundColor)).toEqual(resolveToken("card"));
    // The line is the heading's own border, so it is on screen with it, at the box's top.
    expect(query("th").getBoundingClientRect().top).toBe(boxOf().getBoundingClientRect().top);
  });

  it("asks for the next rows near the end", async () => {
    const onLoadMore = vi.fn<LoadMore>();
    await render(
      <Trails footer="scroll" rows={MANY.slice(0, 50)} total={240} onLoadMore={onLoadMore} />,
    );
    await settle();
    expect(onLoadMore).not.toHaveBeenCalled();
    await toEnd();
    await vi.waitFor(() => expect(onLoadMore.mock.calls).toEqual([[{ offset: 50, limit: 50 }]]));
    // The table asks, then says so on its next render: a busy machine can look between the two.
    await vi.waitFor(() => expect(noteText()).toBe("Loading more…"));
  });

  it("asks at once when the rows don't fill the box", async () => {
    const onLoadMore = vi.fn<LoadMore>();
    await render(<Trails footer="scroll" total={60} loadMoreSize={20} onLoadMore={onLoadMore} />);
    await vi.waitFor(() => expect(onLoadMore.mock.calls).toEqual([[{ offset: 3, limit: 20 }]]));
  });

  it("asks once until the rows arrive", async () => {
    const onLoadMore = vi.fn<LoadMore>();
    const screen = await render(<Trails footer="scroll" total={60} onLoadMore={onLoadMore} />);
    await vi.waitFor(() => expect(onLoadMore).toHaveBeenCalledTimes(1));
    await screen.rerender(<Trails footer="scroll" total={60} onLoadMore={onLoadMore} />);
    await settle();
    expect(onLoadMore).toHaveBeenCalledTimes(1);
    await screen.rerender(
      <Trails footer="scroll" rows={MANY.slice(0, 6)} total={60} onLoadMore={onLoadMore} />,
    );
    await vi.waitFor(() => expect(onLoadMore).toHaveBeenCalledTimes(2));
    expect(onLoadMore.mock.lastCall).toEqual([{ offset: 6, limit: 50 }]);
  });

  it("asks once under StrictMode", async () => {
    const onLoadMore = vi.fn<LoadMore>();
    await render(
      <StrictMode>
        <Trails footer="scroll" total={60} onLoadMore={onLoadMore} />
      </StrictMode>,
    );
    await vi.waitFor(() => expect(onLoadMore).toHaveBeenCalled());
    await settle();
    expect(onLoadMore.mock.calls).toEqual([[{ offset: 3, limit: 50 }]]);
  });

  it('keeps "Loading more…" until the rows land', async () => {
    const onLoadMore = vi.fn<LoadMore>(async () => {});
    const props = { footer: "scroll", total: 240, onLoadMore } as const;
    const screen = await render(<Trails {...props} rows={MANY.slice(0, 50)} />);
    await toEnd();
    await expect.poll(noteText).toBe("Loading more…");
    expect(onLoadMore).toHaveBeenCalledTimes(1);
    // The promise has settled, but the app's rows haven't landed yet.
    await settle();
    expect(noteText()).toBe("Loading more…");
    await screen.rerender(<Trails {...props} rows={MANY.slice(0, 100)} />);
    expect(noteText()).toBe("Showing 100 of 240");
    // The end is far now: it doesn't ask again until it's near.
    await settle();
    expect(onLoadMore).toHaveBeenCalledTimes(1);
    // A load that brings nothing stops after the wait ("doesn't ask again for a load that brought
    // nothing").
  });

  it("stops at the total, or the rows given when the total shrinks", async () => {
    const onLoadMore = vi.fn<LoadMore>();
    const screen = await render(<Trails footer="scroll" total={3} onLoadMore={onLoadMore} />);
    await screen.rerender(<Trails footer="scroll" total={2} onLoadMore={onLoadMore} />);
    expect(noteText()).toBe("That's everything · Showing 3 of 3");
    // Without a total, it counts the rows it's given.
    await screen.rerender(<Trails footer="scroll" onLoadMore={onLoadMore} />);
    await settle();
    expect(onLoadMore).not.toHaveBeenCalled();
    expect(noteText()).toBe("That's everything · Showing 3 of 3");
  });

  it("doesn't ask while loading or in a state", async () => {
    const onLoadMore = vi.fn<LoadMore>();
    const props = { footer: "scroll", total: 60, onLoadMore } as const;
    const screen = await render(<Trails {...props} loading />);
    await settle();
    await screen.rerender(<Trails {...props} loading rows={[]} />);
    await settle();
    await screen.rerender(<Trails {...props} error={FAILED} />);
    await settle();
    await screen.rerender(<Trails {...props} rows={[]} />);
    await settle();
    expect(onLoadMore).not.toHaveBeenCalled();
    await screen.rerender(<Trails {...props} />);
    await vi.waitFor(() => expect(onLoadMore).toHaveBeenCalledTimes(1));
  });

  it("doesn't ask again for a load that brought nothing", async () => {
    const onLoadMore = vi.fn<LoadMore>(async () => {});
    await render(
      <Trails footer="scroll" rows={MANY.slice(0, 50)} total={240} onLoadMore={onLoadMore} />,
    );
    await toEnd();
    // The note says this before the table asks too: wait for the ask, its wait, and then the stall.
    await vi.waitFor(() => expect(onLoadMore).toHaveBeenCalledTimes(1));
    await vi.waitFor(() => expect(noteText()).toBe("Loading more…"));
    await vi.waitFor(() => expect(noteText()).toBe("Showing 50 of 240"));
    await settle();
    expect(onLoadMore).toHaveBeenCalledTimes(1);
    // The end leaves view and comes back: it asks again. Wait until the browser has said it left,
    // or a busy machine can scroll back before it notices.
    await scrollBox(0);
    await endLeft();
    await toEnd();
    await vi.waitFor(() => expect(onLoadMore).toHaveBeenCalledTimes(2));
  });

  it("asks again after a stall when the end left and came back during the load", async () => {
    let finish: (() => void) | undefined;
    const onLoadMore = vi.fn<LoadMore>(
      async () =>
        new Promise<void>((done) => {
          finish = done;
        }),
    );
    await render(
      <Trails footer="scroll" rows={MANY.slice(0, 50)} total={240} onLoadMore={onLoadMore} />,
    );
    await toEnd();
    await vi.waitFor(() => expect(onLoadMore).toHaveBeenCalledTimes(1));
    // While the load stands, the end leaves view and comes back.
    await scrollBox(0);
    await endLeft();
    await toEnd();
    // The load settles and brings nothing: once the landing wait ends, the end is near, so it asks
    // again without having to leave once more.
    finish?.();
    await expect.poll(() => onLoadMore).toHaveBeenCalledTimes(2);
    expect(onLoadMore.mock.lastCall).toEqual([{ offset: 50, limit: 50 }]);
  });

  it("says what's loaded, and when that's everything", async () => {
    const screen = await render(<Trails footer="scroll" rows={MANY.slice(0, 50)} total={240} />);
    const note = noteOf()!;
    expect(note.closest("table")).toBeNull();
    expect(note.parentElement).toBe(boxOf());
    expect(noteText()).toBe("Showing 50 of 240");
    await screen.rerender(<Trails footer="scroll" rows={MANY} total={240} />);
    expect(noteText()).toBe("That's everything · Showing 240 of 240");
  });

  it("hides in every state but a later load", async () => {
    const onLoadMore = vi.fn<LoadMore>();
    const props = { footer: "scroll", total: 60, onLoadMore } as const;
    const screen = await render(<Trails {...props} loading rows={[]} />);
    const seen = [noteOf() !== null];
    await screen.rerender(<Trails {...props} error={FAILED} />);
    seen.push(noteOf() !== null);
    await screen.rerender(<Trails {...props} rows={[]} />);
    seen.push(noteOf() !== null);
    await screen.rerender(<Trails {...props} loading />);
    seen.push(noteOf() !== null);
    expect(seen).toEqual([false, false, false, true]);
    await settle();
    expect(onLoadMore).not.toHaveBeenCalled();
  });

  it.each([
    ["fails", (): Promise<unknown> => Promise.reject(new Error("offline"))],
    [
      "throws",
      (): never => {
        throw new Error("offline");
      },
    ],
  ])("offers Try again when loading more %s", async (_, fail) => {
    // A phone's width, where Try again is tallest, in a box too wide to stack its rows (D-379).
    await page.viewport(760, 800);
    const onLoadMore = vi.fn<LoadMore>(fail);
    const screen = await render(<Trails footer="scroll" total={60} onLoadMore={onLoadMore} />);
    const before = noteOf()!.getBoundingClientRect().height;
    await vi.waitFor(() => expect(noteText()).toBe("Couldn't load more rows."));
    // The note keeps its height, so Try again isn't past the end people scrolled to.
    expect(noteOf()!.getBoundingClientRect().height).toBe(before);
    expect(rowsOf()).toHaveLength(3);
    expect(tryAgain()?.textContent).toBe("Try again");
    expect(query(".tl-data-table__end > span").contains(tryAgain())).toBe(false);
    onLoadMore.mockImplementation(() => {});
    await userEvent.click(tryAgain()!);
    expect(onLoadMore.mock.calls).toEqual([[{ offset: 3, limit: 50 }], [{ offset: 3, limit: 50 }]]);
    expect([noteText(), tryAgain()]).toEqual(["Loading more…", null]);
    // New rows clear a failure too.
    onLoadMore.mockImplementation(fail);
    await screen.rerender(
      <Trails footer="scroll" rows={MANY.slice(0, 4)} total={60} onLoadMore={onLoadMore} />,
    );
    await vi.waitFor(() => expect(noteText()).toBe("Couldn't load more rows."));
    await screen.rerender(
      <Trails footer="scroll" rows={MANY.slice(0, 5)} total={5} onLoadMore={onLoadMore} />,
    );
    expect([noteText(), tryAgain()]).toEqual(["That's everything · Showing 5 of 5", null]);
  });

  it("keeps focus in the table after Try again", async () => {
    const onLoadMore = vi.fn<LoadMore>(async () => Promise.reject(new Error("offline")));
    await render(between({ footer: "scroll", total: 60, onLoadMore }));
    await vi.waitFor(() => expect(tryAgain()).not.toBeNull());
    tryAgain()!.focus();
    onLoadMore.mockImplementation(() => {});
    await userEvent.keyboard("{Enter}");
    expect(focused()).toBe("row Otter Bend");
    // It's the Tab stop now.
    await userEvent.tab({ shift: true });
    await userEvent.tab();
    expect(focused()).toBe("row Otter Bend");
  });

  it("End reaches the last row and asks for more", async () => {
    const onLoadMore = vi.fn<LoadMore>();
    await render(
      <Trails footer="scroll" rows={MANY.slice(0, 50)} total={240} onLoadMore={onLoadMore} />,
    );
    rowsOf()[0]!.focus();
    await settle();
    expect(onLoadMore).not.toHaveBeenCalled();
    await userEvent.keyboard("{End}");
    expect(focused()).toBe("row Trail 50");
    await vi.waitFor(() => expect(onLoadMore.mock.calls).toEqual([[{ offset: 50, limit: 50 }]]));
  });

  it("tells screen readers the full count", async () => {
    const screen = await render(<Trails footer="scroll" rows={MANY.slice(0, 50)} total={240} />);
    expect(query("table").getAttribute("aria-rowcount")).toBe("241");
    expect(query("thead tr").getAttribute("aria-rowindex")).toBe("1");
    expect(
      rowsOf()
        .map((row) => row.getAttribute("aria-rowindex"))
        .slice(0, 2),
    ).toEqual(["2", "3"]);
    expect(rowsOf()[49]!.getAttribute("aria-rowindex")).toBe("51");
    // Without a footer, every row is there: no count.
    await screen.rerender(<Trails />);
    expect(query("table").hasAttribute("aria-rowcount")).toBe(false);
    expect(rowsOf()[0]!.hasAttribute("aria-rowindex")).toBe(false);
  });

  it("goes back to the top for a new sort", async () => {
    const onLoadMore = vi.fn<LoadMore>(async () => Promise.reject(new Error("offline")));
    const props = { footer: "scroll", total: 240, onLoadMore } as const;
    const screen = await render(<Trails {...props} rows={MANY.slice(0, 50)} />);
    await toEnd();
    await vi.waitFor(() => expect(tryAgain()).not.toBeNull());
    await screen.rerender(<Trails {...props} rows={MANY.slice(0, 50)} loading />);
    expect(boxOf().scrollTop).toBeGreaterThan(0);
    onLoadMore.mockImplementation(() => {});
    await screen.rerender(<Trails {...props} rows={MANY.slice(0, 50).toReversed()} />);
    expect(boxOf().scrollTop).toBe(0);
    expect([noteText(), tryAgain()]).toEqual(["Showing 50 of 240", null]);
  });

  it("goes back to the top for a new query that keeps the first row and brings more rows", async () => {
    const props = { footer: "scroll", total: 240 } as const;
    const screen = await render(<Trails {...props} rows={MANY.slice(0, 50)} />);
    await scrollBox(1000);
    await screen.rerender(<Trails {...props} rows={MANY.slice(0, 50)} loading />);
    await screen.rerender(<Trails {...props} rows={MANY.slice(0, 100)} />);
    expect(boxOf().scrollTop).toBe(0);
  });

  it("keeps its place as more rows arrive", async () => {
    const props = { footer: "scroll", total: 240 } as const;
    const screen = await render(<Trails {...props} rows={MANY.slice(0, 50)} />);
    await scrollBox(1000);
    await screen.rerender(<Trails {...props} rows={MANY.slice(0, 100)} />);
    expect(boxOf().scrollTop).toBe(1000);
  });

  it("takes its words from footerText", async () => {
    const onLoadMore = vi.fn<LoadMore>(async () => Promise.reject(new Error("offline")));
    const footerText = {
      loadingMore: "Lädt weitere…",
      loaded: (shown: number, total: number) => `${shown} von ${total}`,
      everything: (shown: number, total: number) => `Alle ${shown} von ${total}`,
      loadMoreFailed: "Weitere Zeilen fehlen.",
      tryAgain: "Erneut versuchen",
    };
    const screen = await render(
      <Trails footer="scroll" rows={MANY.slice(0, 50)} total={240} footerText={footerText} />,
    );
    expect(noteText()).toBe("50 von 240");
    await screen.rerender(
      <Trails
        footer="scroll"
        rows={MANY.slice(0, 50)}
        total={240}
        footerText={footerText}
        onLoadMore={() => new Promise(() => {})}
      />,
    );
    await toEnd();
    await vi.waitFor(() => expect(noteText()).toBe("Lädt weitere…"));
    await screen.unmount();
    const failing = await render(
      <Trails footer="scroll" total={60} footerText={footerText} onLoadMore={onLoadMore} />,
    );
    await vi.waitFor(() => expect(noteText()).toBe("Weitere Zeilen fehlen."));
    expect(tryAgain()?.textContent).toBe("Erneut versuchen");
    await failing.rerender(<Trails footer="scroll" footerText={footerText} />);
    expect(noteText()).toBe("Alle 3 von 3");
  });
});

// Reading the accessibility tree needs Chromium's DevTools.
describe.skipIf(!isChromium)("endless scroll in the accessibility tree", () => {
  it("puts the note in a polite live region", async () => {
    const screen = await render(<Trails footer="scroll" rows={MANY.slice(0, 50)} total={240} />);
    expect(await region()).toEqual(["Showing 50 of 240", "polite", true]);
    await screen.rerender(<Trails footer="scroll" rows={MANY.slice(0, 100)} total={240} />);
    expect(await region()).toEqual(["Showing 100 of 240", "polite", true]);
  });
});

// Search and filters (F14c).

const REGIONS = [
  "Foothills",
  "North Ridge",
  "River Valley",
  "Coast",
  "High Desert",
  "Lake Country",
  "Old Forest",
  "Canyonlands",
].map((value, at) => ({ value, count: at + 2 }));

const FILTERABLE: DataTableColumn<Trail>[] = [
  { key: "trail", label: "Trail" },
  { key: "region", label: "Region", type: "options", options: REGIONS },
  {
    key: "status",
    label: "Status",
    type: "options",
    options: [
      { value: "open", label: "Open", count: 12 },
      { value: "muddy", label: "Muddy", count: 4 },
      { value: "closed", label: "Closed" },
    ],
  },
  { key: "report", label: "Last report", type: "date" },
  { key: "distance", label: "Distance", type: "number", unit: "mi" },
];

type OnFilters = NonNullable<DataTableProps<Trail>["onFiltersChange"]>;
type OnSearch = NonNullable<DataTableProps<Trail>["onSearchChange"]>;

/** A table with filterable columns, with any other props. */
function Filtered(props: Partial<DataTableProps<Trail>>): React.ReactNode {
  return <Trails columns={FILTERABLE} onFiltersChange={() => {}} {...props} />;
}

const searchField = (): HTMLInputElement | null =>
  document.querySelector<HTMLInputElement>(".tl-data-table__toolbar input");
const filterButtons = (): HTMLButtonElement[] => [
  ...document.querySelectorAll<HTMLButtonElement>(".tl-data-table__filter"),
];
const filterButton = (column: string): HTMLButtonElement => {
  const heading = [...document.querySelectorAll("th")].find(
    (each) => each.querySelector(".tl-data-table__label")?.textContent === column,
  );
  const trigger = heading?.querySelector<HTMLButtonElement>(".tl-data-table__filter");
  if (trigger === undefined || trigger === null) {
    throw new Error(`no filter button for ${column}`);
  }
  return trigger;
};
const panelOf = (column: string): HTMLElement =>
  query(`#${CSS.escape(filterButton(column).getAttribute("aria-controls") ?? "")}`);
const isOpen = (column: string): boolean => panelOf(column).matches(":popover-open");
/** Opens a column's filter panel. */
async function openFilter(column: string): Promise<HTMLElement> {
  await userEvent.click(filterButton(column));
  await vi.waitFor(() => expect(isOpen(column)).toBe(true));
  await focusInside(() => panelOf(column));
  return panelOf(column);
}
const choices = (panel: HTMLElement): string[] =>
  [...panel.querySelectorAll(".tl-selection")].map((row) =>
    row.textContent.replaceAll(/\s+/g, " ").trim(),
  );
const tickBox = (panel: HTMLElement, label: string): HTMLInputElement => {
  const row = [...panel.querySelectorAll(".tl-selection")].find((each) =>
    each.textContent.startsWith(label),
  );
  const box = row?.querySelector<HTMLInputElement>("input");
  if (box === undefined || box === null) {
    throw new Error(`no choice ${label}`);
  }
  return box;
};
/** A panel's first field. */
const inputIn = (panel: HTMLElement): HTMLInputElement => {
  const field = panel.querySelector<HTMLInputElement>("input");
  if (field === null) {
    throw new Error("no field");
  }
  return field;
};
/** Puts text in a field as typing does, at once: React hears an input event. */
function typeAtOnce(field: HTMLInputElement, text: string): void {
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set?.call(field, text);
  field.dispatchEvent(new Event("input", { bubbles: true }));
}
/** Waits, a frame at a time, until something is true, for up to 300 frames. */
async function framesUntil(done: () => boolean): Promise<void> {
  for (let frame = 0; frame < 300 && !done(); frame += 1) {
    // oxlint-disable-next-line no-await-in-loop -- each frame waits for the last
    await new Promise((next) => requestAnimationFrame(next));
  }
  expect(done()).toBe(true);
}
/**
 * Types in an open panel's field, closes the panel with Escape and waits for its report. The page's
 * clock stands still but for the moment the key takes, so the report comes from the closing, not from the
 * typing pause.
 */
async function typeAndEscape(field: HTMLInputElement, text: string, reports: Mock): Promise<void> {
  const before = reports.mock.calls.length;
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
  try {
    typeAtOnce(field, text);
    expect(reports).toHaveBeenCalledTimes(before);
    await userEvent.keyboard("{Escape}");
    await framesUntil(() => reports.mock.calls.length > before);
    // Past the typing pause too, so a second report would show.
    vi.advanceTimersByTime(1000);
  } finally {
    vi.useRealTimers();
  }
}
/** Replaces a field's text with real key presses, which leave a still clock alone (`userEvent.fill` moves it on). */
async function typeOver(field: HTMLInputElement, text: string): Promise<void> {
  field.focus();
  field.select();
  await userEvent.keyboard(text);
}
/** Waits past the typing pause. */
const pause = async (): Promise<void> => new Promise((done) => setTimeout(done, 400));

describe("search", () => {
  it("shows a named search field only with searchLabel", async () => {
    const screen = await render(<Trails viewMenu={false} />);
    expect(document.querySelector(".tl-data-table__toolbar")).toBeNull();
    await screen.rerender(<Trails />);
    expect(searchField()).toBeNull();
    await screen.rerender(<Trails searchLabel="Search trails" />);
    const field = searchField()!;
    expect(field.type).toBe("search");
    expect(field.getAttribute("aria-label")).toBe("Search trails");
    expect(field.placeholder).toBe("Search trails");
    expect(query(".tl-data-table__toolbar .tl-input__icon").innerHTML).toBe(drawn("search"));
    // Above the table's box.
    expect(field.getBoundingClientRect().bottom).toBeLessThan(
      query(".tl-data-table__scroll").getBoundingClientRect().top,
    );
  });

  it("reports the text after a pause, or at once on Enter", async () => {
    const onSearchChange = vi.fn<OnSearch>();
    await render(<Trails searchLabel="Search trails" onSearchChange={onSearchChange} />);
    searchField()!.focus();
    await withStillClock(async () => {
      await userEvent.keyboard("ced");
      vi.advanceTimersByTime(200);
      expect(onSearchChange).not.toHaveBeenCalled();
      vi.advanceTimersByTime(100);
      expect(onSearchChange.mock.calls).toEqual([["ced"]]);
      await userEvent.keyboard("ar{Enter}");
      expect(onSearchChange.mock.calls).toEqual([["ced"], ["cedar"]]);
      // Each settled text once: the pause after Enter reports nothing more.
      vi.advanceTimersByTime(1000);
      expect(onSearchChange).toHaveBeenCalledTimes(2);
    });
  });

  it("follows the app's search", async () => {
    const onSearchChange = vi.fn<OnSearch>();
    const props = { searchLabel: "Search trails", onSearchChange } as const;
    const screen = await render(<Trails {...props} search="otter" />);
    expect(searchField()!.value).toBe("otter");
    await screen.rerender(<Trails {...props} search="lantern" />);
    expect(searchField()!.value).toBe("lantern");
    // Kept by the app: typing reports, and shows, but the app decides.
    await userEvent.type(searchField()!, "s{Enter}");
    expect(onSearchChange.mock.calls).toEqual([["lanterns"]]);
    // Kept by the table, from defaultSearch.
    await screen.unmount();
    await render(<Trails searchLabel="Search trails" defaultSearch="cedar" />);
    expect(searchField()!.value).toBe("cedar");
  });

  it("keeps typing made while its last text comes back from the app", async () => {
    const onSearchChange = vi.fn<OnSearch>();
    const props = { searchLabel: "Search trails", onSearchChange } as const;
    const screen = await render(<Trails {...props} search="" />);
    searchField()!.focus();
    await withStillClock(async () => {
      await userEvent.keyboard("gor{Enter}");
      await userEvent.keyboard("g");
      // The app's echo of "gor" lands after a round trip, inside the typing pause.
      await screen.rerender(<Trails {...props} search="gor" />);
      expect(searchField()!.value).toBe("gorg");
      vi.advanceTimersByTime(1000);
      expect(onSearchChange.mock.lastCall).toEqual(["gorg"]);
    });
  });

  it("stays enabled while the rows reload", async () => {
    await render(<Trails searchLabel="Search trails" loading />);
    expect(searchField()!.disabled).toBe(false);
    await userEvent.type(searchField()!, "x");
    expect(searchField()!.value).toBe("x");
  });

  it("the clear button shows with text and clears at once", async () => {
    const onSearchChange = vi.fn<OnSearch>();
    const screen = await render(
      <Trails searchLabel="Search trails" onSearchChange={onSearchChange} />,
    );
    const clear = screen.getByRole("button", { name: "Clear search" });
    expect(clear.query()).toBeNull();
    await userEvent.type(searchField()!, "ced{Enter}");
    expect(onSearchChange.mock.calls).toEqual([["ced"]]);
    // In the field's end: 36px with a mouse, 44px on a touch screen such as the iPhone run's.
    await expect.element(clear).toBeVisible();
    const clearing = clear.element();
    expect(clearing.closest(".tl-input__end")).not.toBeNull();
    expect(clearing.getBoundingClientRect().width).toBe(
      matchMedia("(pointer: coarse)").matches ? 44 : 36,
    );
    expect(clearing.querySelector("svg")?.innerHTML).toBe(drawn("close"));
    await clear.click();
    // At once, with no pause, and focus back in the empty field.
    expect(onSearchChange.mock.calls).toEqual([["ced"], [""]]);
    expect(searchField()!.value).toBe("");
    expect(document.activeElement).toBe(searchField());
    expect(clear.query()).toBeNull();
    await pause();
    expect(onSearchChange).toHaveBeenCalledTimes(2);
  });

  it("Escape clears in every browser", async () => {
    const onSearchChange = vi.fn<OnSearch>();
    const heard = vi.fn<() => void>();
    const listen = (event: KeyboardEvent): void => {
      if (event.key === "Escape") {
        heard();
      }
    };
    document.addEventListener("keydown", listen);
    try {
      await render(<Trails searchLabel="Search trails" onSearchChange={onSearchChange} />);
      await userEvent.type(searchField()!, "ced{Enter}");
      await userEvent.keyboard("{Escape}");
      expect(onSearchChange.mock.calls).toEqual([["ced"], [""]]);
      expect(searchField()!.value).toBe("");
      expect(document.activeElement).toBe(searchField());
      // Clearing is all it does: nothing around the table hears it, such as a sheet.
      expect(heard).not.toHaveBeenCalled();
      // With no text, Escape is left to the page.
      await userEvent.keyboard("{Escape}");
      expect(heard).toHaveBeenCalledTimes(1);
      expect(onSearchChange).toHaveBeenCalledTimes(2);
    } finally {
      document.removeEventListener("keydown", listen);
    }
  });

  it("no browser clear button", async () => {
    await render(<Trails searchLabel="Search trails" defaultSearch="cedar" />);
    const field = searchField()!;
    expect(field.type).toBe("search");
    // Browsers don't give a pseudo-element's computed style, so find the loaded rule that hides it
    // and check it matches this field only, not a plain search field (D-285).
    const hiding = [...document.styleSheets]
      .flatMap((sheet) => Array.from(sheet.cssRules))
      .filter(
        (rule): rule is CSSStyleRule =>
          rule instanceof CSSStyleRule &&
          rule.selectorText.endsWith("::-webkit-search-cancel-button") &&
          rule.style.display === "none",
      );
    expect(hiding).toHaveLength(1);
    const owner = hiding[0]!.selectorText.replace("::-webkit-search-cancel-button", "");
    expect(field.matches(owner)).toBe(true);
    const plain = document.createElement("input");
    plain.type = "search";
    plain.className = "tl-control tl-input";
    expect(plain.matches(owner)).toBe(false);
  });

  it("a pending report is cancelled", async () => {
    const onSearchChange = vi.fn<OnSearch>();
    await render(<Trails searchLabel="Search trails" onSearchChange={onSearchChange} />);
    const clear = async (): Promise<void> => {
      query('button[aria-label="Clear search"]').click();
      await framesUntil(() => searchField()!.value === "");
    };
    searchField()!.focus();
    await withStillClock(async () => {
      // Typed but not yet reported: clearing reports nothing, since "" is what the app has.
      await userEvent.keyboard("ce");
      await clear();
      vi.advanceTimersByTime(1000);
      expect(onSearchChange).not.toHaveBeenCalled();
      // Reported, then more typed: only the clear is reported, never the pending text.
      searchField()!.focus();
      await userEvent.keyboard("cedar{Enter}x");
      await clear();
      vi.advanceTimersByTime(1000);
      expect(onSearchChange.mock.calls).toEqual([["cedar"], [""]]);
    });
  });
});

/** A radio or checkbox in a panel, by its text. */
const choiceIn = (panel: HTMLElement, label: string): HTMLInputElement => {
  const row = [...panel.querySelectorAll(".tl-selection")].find(
    (each) => each.textContent.trim() === label,
  );
  const input = row?.querySelector<HTMLInputElement>("input");
  if (input === undefined || input === null) {
    throw new Error(`no choice ${label}`);
  }
  return input;
};
/** The chosen preset's text, or `null` with none chosen. */
const chosenIn = (panel: HTMLElement): string | null =>
  panel.querySelector("input:checked")?.closest(".tl-selection")?.textContent.trim() ?? null;
/** A number panel's Min and Max fields. */
const rangeIn = (panel: HTMLElement): [HTMLInputElement, HTMLInputElement] => {
  const [min, max] = panel.querySelectorAll<HTMLInputElement>(".tl-data-table__number-field");
  if (min === undefined || max === undefined) {
    throw new Error("no range");
  }
  return [min, max];
};
/** A filter button's name. */
const buttonName = (column: string): string | null =>
  filterButton(column).getAttribute("aria-label");
/** What describes a field, as text. */
const describes = (field: HTMLInputElement): string[] =>
  (field.getAttribute("aria-describedby") ?? "")
    .split(" ")
    .map((id) => document.getElementById(id)?.textContent ?? id);
const messageIn = (panel: HTMLElement): HTMLElement =>
  query(".tl-data-table__number-message", panel);
/** Filters as an app might pass them from an address, with a preset the table doesn't know. */
function oldAddress(): DataTableFilters {
  const filters: DataTableFilters = {};
  Reflect.set(filters, "report", { preset: "quarter" });
  return filters;
}

describe("filters", () => {
  it("shows a button per filterable column only with onFiltersChange", async () => {
    const screen = await render(<Trails columns={FILTERABLE} />);
    expect(filterButtons()).toHaveLength(0);
    await screen.rerender(<Filtered />);
    // Trail (text), Region and Status (options), Last report (date) and Distance (number).
    expect(filterButtons().map((trigger) => trigger.getAttribute("aria-label"))).toEqual([
      "Filter Trail",
      "Filter Region",
      "Filter Status",
      "Filter Last report",
      "Filter Distance",
    ]);
    // After the sort trigger, in the same heading.
    const heading = filterButton("Region").closest("th")!;
    expect(
      heading.querySelector(".tl-data-table__sort")!.getBoundingClientRect().right,
    ).toBeLessThanOrEqual(filterButton("Region").getBoundingClientRect().left);
    const trigger = filterButton("Region");
    expect(trigger.getAttribute("aria-haspopup")).toBe("dialog");
    expect(query(".tl-button__icon svg", trigger).innerHTML).toBe(drawn("filter"));
    // A column can opt out, and an options column needs its options.
    await screen.rerender(
      <Filtered
        columns={[
          { key: "trail", label: "Trail", filter: false },
          { key: "region", label: "Region", type: "options" },
          { key: "status", label: "Status", type: "options", options: [] },
        ]}
      />,
    );
    expect(filterButtons()).toHaveLength(0);
  });

  it("names the button with its summary, and marks it when on with a count or a dot", async () => {
    const screen = await render(<Filtered filters={{}} />);
    const names = (): (string | null)[] =>
      filterButtons().map((trigger) => trigger.getAttribute("aria-label"));
    expect(names()).toEqual([
      "Filter Trail",
      "Filter Region",
      "Filter Status",
      "Filter Last report",
      "Filter Distance",
    ]);
    expect(filterButtons().some((trigger) => trigger.hasAttribute("data-on"))).toBe(false);
    await screen.rerender(
      <Filtered
        filters={{
          trail: { contains: "gorge" },
          region: { values: ["Coast", "Foothills", "Old Forest"] },
          status: { values: ["muddy"] },
        }}
      />,
    );
    expect(names()).toEqual([
      "Filter Trail, “gorge”",
      "Filter Region, 3 selected",
      "Filter Status, Muddy",
      "Filter Last report",
      "Filter Distance",
    ]);
    expect(filterButtons().filter((trigger) => trigger.hasAttribute("data-on"))).toHaveLength(3);
    // A mark that isn't color: a dot for text, the count for options.
    expect(filterButton("Trail").querySelector(".tl-data-table__filter-dot")).not.toBeNull();
    expect(filterButton("Region").querySelector(".tl-data-table__filter-count")?.textContent).toBe(
      "3",
    );
    expect(filterButton("Status").querySelector(".tl-data-table__filter-count")?.textContent).toBe(
      "1",
    );
    // The tooltip says the name too.
    await userEvent.hover(filterButton("Region"));
    await expect
      .poll(() => document.querySelector(".tl-tooltip__text:popover-open")?.textContent)
      .toBe("Filter Region, 3 selected");
  });

  it("keeps its order and panel in right-to-left text", async () => {
    await render(
      <div dir="rtl">
        <Filtered filters={{ region: { values: ["Coast", "Foothills"] } }} />
      </div>,
    );
    const trigger = filterButton("Region");
    const sort = trigger.closest("th")!.querySelector(".tl-data-table__sort")!;
    // After the sort trigger on the reading side: to its left.
    expect(trigger.getBoundingClientRect().right).toBeLessThanOrEqual(
      sort.getBoundingClientRect().left,
    );
    const count = query(".tl-data-table__filter-count", trigger).getBoundingClientRect();
    const icon = query(".tl-icon", trigger).getBoundingClientRect();
    expect(count.right).toBeLessThanOrEqual(icon.left + 1);
    const panel = (await openFilter("Region")).getBoundingClientRect();
    const at = trigger.getBoundingClientRect();
    // Below the trigger, lined up with its start edge: the right one.
    expect(panel.top).toBeGreaterThanOrEqual(at.bottom);
    expect(Math.abs(panel.right - at.right)).toBeLessThan(2);
  });

  it("keeps the button enabled and its panel open while the rows reload", async () => {
    const screen = await render(<Filtered />);
    await openFilter("Status");
    await screen.rerender(<Filtered loading />);
    expect(filterButton("Status").disabled).toBe(false);
    expect(isOpen("Status")).toBe(true);
    await screen.rerender(<Filtered />);
    expect(isOpen("Status")).toBe(true);
  });

  it("the text filter reports after a pause, at once on Enter, and on close", async () => {
    const onFiltersChange = vi.fn<OnFilters>();
    const others = { status: { values: ["open"] } };
    await render(<Filtered defaultFilters={others} onFiltersChange={onFiltersChange} />);
    const panel = await openFilter("Trail");
    const field = query("input", panel);
    expect(document.activeElement).toBe(field);
    expect(field.getAttribute("aria-label")).toBe("Trail contains");
    expect(field.getAttribute("placeholder")).toBe("Contains…");
    await withStillClock(async () => {
      await userEvent.keyboard("gor");
      vi.advanceTimersByTime(200);
      expect(onFiltersChange).not.toHaveBeenCalled();
      vi.advanceTimersByTime(100);
      expect(onFiltersChange.mock.calls).toEqual([[{ ...others, trail: { contains: "gor" } }]]);
      await userEvent.keyboard("ge{Enter}");
      // Past the typing pause too, so a second report would show.
      vi.advanceTimersByTime(1000);
    });
    expect(onFiltersChange.mock.lastCall).toEqual([{ ...others, trail: { contains: "gorge" } }]);
    expect(isOpen("Trail")).toBe(false);
    expect(document.activeElement).toBe(filterButton("Trail"));
    // Closing with Escape reports what's pending at once.
    await openFilter("Trail");
    await typeAndEscape(inputIn(panelOf("Trail")), "gorges", onFiltersChange);
    expect(onFiltersChange.mock.lastCall).toEqual([{ ...others, trail: { contains: "gorges" } }]);
    await pause();
    expect(onFiltersChange).toHaveBeenCalledTimes(3);
  });

  it("an empty text removes the filter", async () => {
    const onFiltersChange = vi.fn<OnFilters>();
    await render(
      <Filtered
        defaultFilters={{ trail: { contains: "g" }, status: { values: ["open"] } }}
        onFiltersChange={onFiltersChange}
      />,
    );
    const panel = await openFilter("Trail");
    await userEvent.type(query("input", panel), "{Backspace}{Enter}");
    expect(onFiltersChange.mock.calls).toEqual([[{ status: { values: ["open"] } }]]);
  });

  it("keeps typing made while its last text comes back", async () => {
    const onFiltersChange = vi.fn<OnFilters>();
    const screen = await render(<Filtered filters={{}} onFiltersChange={onFiltersChange} />);
    const panel = await openFilter("Trail");
    await withStillClock(async () => {
      await userEvent.keyboard("gor");
      vi.advanceTimersByTime(300);
      expect(onFiltersChange).toHaveBeenCalledTimes(1);
      await userEvent.keyboard("g");
      await screen.rerender(
        <Filtered filters={{ trail: { contains: "gor" } }} onFiltersChange={onFiltersChange} />,
      );
      expect(inputIn(panel).value).toBe("gorg");
    });
  });

  it("Clear filters inside the pause doesn't bring the old text back", async () => {
    const onFiltersChange = vi.fn<OnFilters>();
    const onSearchChange = vi.fn<OnSearch>();
    await render(
      <Filtered
        rows={[]}
        searchLabel="Search trails"
        // Kept by an app that hasn't applied the clear yet, so only the table can drop the typing.
        search="x"
        filters={{ trail: { contains: "gor" } }}
        onFiltersChange={onFiltersChange}
        onSearchChange={onSearchChange}
      />,
    );
    const panel = await openFilter("Trail");
    // Its report has come before the mock is cleared.
    await typeAndEscape(inputIn(panel), "gorg", onFiltersChange);
    onFiltersChange.mockClear();
    // The pause runs out only when the test says so, however slow the browser is. Vitest's own
    // clicks and typing move a fake clock on by the real time they take, so these act on the page
    // directly.
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    try {
      // Pending again: search typing, and the filter reopened and typed in.
      typeAtOnce(searchField()!, "xy");
      filterButton("Trail").click();
      await framesUntil(() => isOpen("Trail"));
      typeAtOnce(inputIn(panelOf("Trail")), "gorge");
      // A click from script: the open panel stays open, with its typing still waiting.
      query(".tl-data-table__state .tl-button").click();
      await framesUntil(() => searchField()!.value === "");
      vi.advanceTimersByTime(1000);
    } finally {
      vi.useRealTimers();
    }
    expect(onFiltersChange.mock.calls).toEqual([[{}]]);
    expect(onSearchChange.mock.calls).toEqual([[""]]);
    expect(searchField()!.value).toBe("");
  });

  it("the checklist reports each tick at once", async () => {
    const onFiltersChange = vi.fn<OnFilters>();
    await render(<Filtered onFiltersChange={onFiltersChange} />);
    const panel = await openFilter("Status");
    expect(document.activeElement).toBe(tickBox(panel, "Open"));
    await userEvent.click(tickBox(panel, "Closed"));
    await userEvent.click(tickBox(panel, "Open"));
    // In the options' order.
    expect(onFiltersChange.mock.calls).toEqual([
      [{ status: { values: ["closed"] } }],
      [{ status: { values: ["open", "closed"] } }],
    ]);
    expect(isOpen("Status")).toBe(true);
    await userEvent.click(tickBox(panel, "Open"));
    await userEvent.click(tickBox(panel, "Closed"));
    expect(onFiltersChange.mock.lastCall).toEqual([{}]);
  });

  it("searches a list of more than 6", async () => {
    await render(<Filtered />);
    // Six or fewer: no search field.
    expect(panelOf("Status").querySelector(".tl-data-table__filter-field")).toBeNull();
    const panel = await openFilter("Region");
    const field = inputIn(panel);
    expect(document.activeElement).toBe(field);
    expect(field.getAttribute("aria-label")).toBe("Search region");
    expect(choices(panel)).toHaveLength(8);
    await userEvent.type(field, "COUN");
    expect(choices(panel)).toEqual(["Lake Country 7"]);
    await userEvent.fill(field, "zzz");
    expect(choices(panel)).toEqual([]);
    expect(panel.textContent).toContain("No matches");
  });

  it("shows counts", async () => {
    await render(<Filtered />);
    const panel = await openFilter("Status");
    expect(choices(panel)).toEqual(["Open 12", "Muddy 4", "Closed"]);
    const count = query(".tl-data-table__choice-count", panel);
    expect(paint(getComputedStyle(count).color)).toEqual(resolveToken("muted-foreground"));
    // At the end of the row.
    const row = count.closest(".tl-selection")!.getBoundingClientRect();
    expect(row.right - count.getBoundingClientRect().right).toBeLessThan(2);
  });

  it("Clear filter removes it and returns focus", async () => {
    const onFiltersChange = vi.fn<OnFilters>();
    const screen = await render(<Filtered onFiltersChange={onFiltersChange} />);
    // Only when it's on.
    expect(panelOf("Status").querySelector(".tl-data-table__clear-filter")).toBeNull();
    await screen.unmount();
    await render(
      <Filtered
        defaultFilters={{ status: { values: ["open"] }, trail: { contains: "a" } }}
        onFiltersChange={onFiltersChange}
      />,
    );
    const panel = await openFilter("Status");
    const clear = query(".tl-data-table__clear-filter", panel);
    expect(clear.textContent).toBe("Clear filter");
    await userEvent.click(clear);
    expect(onFiltersChange.mock.calls).toEqual([[{ trail: { contains: "a" } }]]);
    expect(isOpen("Status")).toBe(false);
    expect(document.activeElement).toBe(filterButton("Status"));
    expect(filterButton("Status").hasAttribute("data-on")).toBe(false);
  });

  it("follows the app's filters, and keeps its own without them", async () => {
    const onFiltersChange = vi.fn<OnFilters>();
    const props = { onFiltersChange } as const;
    const screen = await render(
      // An empty filter, and a key naming no column, as the app gave them.
      <Filtered
        {...props}
        filters={{ status: { values: [] }, rating: { values: ["5"] }, trail: { contains: "" } }}
      />,
    );
    expect(filterButtons().some((trigger) => trigger.hasAttribute("data-on"))).toBe(false);
    const panel = await openFilter("Status");
    await userEvent.click(tickBox(panel, "Muddy"));
    expect(onFiltersChange.mock.calls).toEqual([
      [{ rating: { values: ["5"] }, status: { values: ["muddy"] } }],
    ]);
    // Kept by the app: nothing changes until it says so.
    expect(tickBox(panel, "Muddy").checked).toBe(false);
    await screen.rerender(<Filtered {...props} filters={{ status: { values: ["muddy"] } }} />);
    expect(tickBox(panel, "Muddy").checked).toBe(true);
    await screen.unmount();
    // Kept by the table.
    await render(<Filtered defaultFilters={{ status: { values: ["open"] } }} />);
    const own = await openFilter("Status");
    expect(tickBox(own, "Open").checked).toBe(true);
    await userEvent.click(tickBox(own, "Muddy"));
    expect(tickBox(own, "Muddy").checked).toBe(true);
    expect(filterButton("Status").getAttribute("aria-label")).toBe("Filter Status, 2 selected");
  });

  it("goes back to page 1 for a new search or filter", async () => {
    const onPageChange = vi.fn<(page: number) => void>();
    const props = {
      footer: "pager",
      total: 60,
      searchLabel: "Search trails",
      onPageChange,
    } as const;
    const screen = await render(<Filtered {...props} page={3} />);
    await userEvent.type(searchField()!, "a{Enter}");
    expect(onPageChange.mock.calls).toEqual([[1]]);
    const panel = await openFilter("Status");
    await userEvent.click(tickBox(panel, "Open"));
    expect(onPageChange.mock.calls).toEqual([[1], [1]]);
    // Already on page 1: nothing to ask.
    await screen.rerender(<Filtered {...props} page={1} />);
    await userEvent.click(tickBox(panelOf("Status"), "Muddy"));
    expect(onPageChange).toHaveBeenCalledTimes(2);
    // Kept by the table: it goes to page 1 itself.
    await screen.unmount();
    await render(
      <Filtered footer="pager" total={60} defaultPage={4} searchLabel="Search trails" />,
    );
    await userEvent.type(searchField()!, "a{Enter}");
    expect(query(".tl-data-table__range").textContent).toBe("1–10 of 60");
  });

  it("goes back to the top of endless scroll for a new search or filter", async () => {
    const onLoadMore = vi.fn<LoadMore>(async () => Promise.reject(new Error("offline")));
    const props = {
      footer: "scroll",
      total: 240,
      rows: MANY.slice(0, 50),
      searchLabel: "Search trails",
      onLoadMore,
    } as const;
    await render(<Filtered {...props} />);
    await toEnd();
    await vi.waitFor(() => expect(tryAgain()).not.toBeNull());
    await userEvent.type(searchField()!, "a{Enter}");
    expect(boxOf().scrollTop).toBe(0);
    // The failure is dropped, though the app never set `loading`.
    expect(tryAgain()).toBeNull();
    await toEnd();
    await vi.waitFor(() => expect(onLoadMore).toHaveBeenCalledTimes(2));
    await vi.waitFor(() => expect(tryAgain()).not.toBeNull());
    const panel = await openFilter("Status");
    await userEvent.click(tickBox(panel, "Open"));
    expect(boxOf().scrollTop).toBe(0);
    expect(tryAgain()).toBeNull();
  });

  it("gives date and number columns a button", async () => {
    const screen = await render(<Filtered />);
    expect(filterButton("Last report").getAttribute("aria-haspopup")).toBe("dialog");
    expect(filterButton("Distance").getAttribute("aria-label")).toBe("Filter Distance");
    await screen.rerender(
      <Filtered
        columns={[
          { key: "report", label: "Last report", type: "date", filter: false },
          { key: "distance", label: "Distance", type: "number", filter: false },
        ]}
      />,
    );
    expect(filterButtons()).toHaveLength(0);
  });

  it("names a date or number button with its summary, and marks it with a dot", async () => {
    const screen = await render(
      <Filtered filters={{ report: { preset: "last7" }, distance: { min: 2, max: 8 } }} />,
    );
    expect(buttonName("Last report")).toBe("Filter Last report, Last 7 days");
    expect(buttonName("Distance")).toBe("Filter Distance, 2–8 mi");
    for (const column of ["Last report", "Distance"]) {
      expect(filterButton(column).hasAttribute("data-on")).toBe(true);
      expect(filterButton(column).querySelector(".tl-data-table__filter-dot")).not.toBeNull();
      expect(filterButton(column).querySelector(".tl-data-table__filter-count")).toBeNull();
    }
    await screen.rerender(
      <Filtered filters={{ report: { preset: "month" }, distance: { min: 5 } }} />,
    );
    expect(buttonName("Last report")).toBe("Filter Last report, This month");
    expect(buttonName("Distance")).toBe("Filter Distance, at least 5 mi");
    await screen.rerender(
      <Filtered filters={{ report: { preset: "last14" }, distance: { max: 8 } }} />,
    );
    expect(buttonName("Last report")).toBe("Filter Last report, Last 14 days");
    expect(buttonName("Distance")).toBe("Filter Distance, up to 8 mi");
    // 0 is a value; with no unit, the numbers stand alone.
    await screen.rerender(
      <Filtered
        columns={[{ key: "distance", label: "Distance", type: "number" }]}
        filters={{ distance: { min: 0, max: 8 } }}
      />,
    );
    expect(buttonName("Distance")).toBe("Filter Distance, 0–8");
  });

  it("the date filter reports each choice at once and stays open", async () => {
    const onFiltersChange = vi.fn<OnFilters>();
    const others = { status: { values: ["open"] } };
    await render(<Filtered defaultFilters={others} onFiltersChange={onFiltersChange} />);
    const panel = await openFilter("Last report");
    expect(choices(panel)).toEqual(["Any time", "Last 7 days", "Last 14 days", "This month"]);
    expect(chosenIn(panel)).toBe("Any time");
    expect(document.activeElement).toBe(choiceIn(panel, "Any time"));
    // A group named by the column, its legend hidden.
    const group = query("[role='radiogroup']", panel);
    expect(query(`#${CSS.escape(group.getAttribute("aria-labelledby") ?? "")}`).textContent).toBe(
      "Last report",
    );
    await userEvent.click(choiceIn(panel, "Last 7 days"));
    expect(onFiltersChange.mock.calls).toEqual([[{ ...others, report: { preset: "last7" } }]]);
    expect(isOpen("Last report")).toBe(true);
    // The arrow keys move the choice, each reported, and the panel stays open.
    await userEvent.keyboard("{ArrowDown}");
    expect(onFiltersChange.mock.lastCall).toEqual([{ ...others, report: { preset: "last14" } }]);
    await userEvent.keyboard("{ArrowDown}");
    expect(onFiltersChange.mock.lastCall).toEqual([{ ...others, report: { preset: "month" } }]);
    expect(isOpen("Last report")).toBe(true);
    expect(chosenIn(panel)).toBe("This month");
    await userEvent.keyboard("{Escape}");
    expect(isOpen("Last report")).toBe(false);
    expect(document.activeElement).toBe(filterButton("Last report"));
    expect(onFiltersChange).toHaveBeenCalledTimes(3);
  });

  it("Any time removes the date filter", async () => {
    const onFiltersChange = vi.fn<OnFilters>();
    await render(
      <Filtered
        defaultFilters={{ report: { preset: "month" }, status: { values: ["open"] } }}
        onFiltersChange={onFiltersChange}
      />,
    );
    const panel = await openFilter("Last report");
    expect(document.activeElement).toBe(choiceIn(panel, "This month"));
    await userEvent.click(choiceIn(panel, "Any time"));
    expect(onFiltersChange.mock.calls).toEqual([[{ status: { values: ["open"] } }]]);
    expect(filterButton("Last report").hasAttribute("data-on")).toBe(false);
  });

  it("the date filter follows the app's value", async () => {
    const onFiltersChange = vi.fn<OnFilters>();
    const screen = await render(
      <Filtered filters={{ report: { preset: "last14" } }} onFiltersChange={onFiltersChange} />,
    );
    const panel = await openFilter("Last report");
    expect(chosenIn(panel)).toBe("Last 14 days");
    // Kept by the app: nothing changes until it says so.
    await userEvent.click(choiceIn(panel, "This month"));
    expect(onFiltersChange.mock.calls).toEqual([[{ report: { preset: "month" } }]]);
    expect(chosenIn(panel)).toBe("Last 14 days");
    await screen.rerender(<Filtered filters={{}} onFiltersChange={onFiltersChange} />);
    expect(chosenIn(panel)).toBe("Any time");
  });

  it("an unknown preset can be cleared", async () => {
    const onFiltersChange = vi.fn<OnFilters>();
    const screen = await render(
      <Filtered filters={oldAddress()} onFiltersChange={onFiltersChange} />,
    );
    expect(filterButton("Last report").getAttribute("aria-label")).toBe(
      "Filter Last report, quarter",
    );
    expect(filterButton("Last report").hasAttribute("data-on")).toBe(true);
    const panel = await openFilter("Last report");
    expect(chosenIn(panel)).toBeNull();
    await userEvent.click(choiceIn(panel, "Any time"));
    expect(onFiltersChange.mock.calls).toEqual([[{}]]);
    await screen.rerender(<Filtered filters={oldAddress()} onFiltersChange={onFiltersChange} />);
    await userEvent.click(query(".tl-data-table__clear-filter", panel));
    expect(onFiltersChange.mock.calls).toEqual([[{}], [{}]]);
  });

  it("the number filter reports after a pause, at once on Enter, and on close", async () => {
    const onFiltersChange = vi.fn<OnFilters>();
    const others = { status: { values: ["open"] } };
    await render(<Filtered defaultFilters={others} onFiltersChange={onFiltersChange} />);
    const panel = await openFilter("Distance");
    const [min, max] = rangeIn(panel);
    expect(document.activeElement).toBe(min);
    expect([min.getAttribute("aria-label"), max.getAttribute("aria-label")]).toEqual([
      "Minimum distance",
      "Maximum distance",
    ]);
    expect([min.placeholder, max.placeholder]).toEqual(["Min", "Max"]);
    // A number keypad on phones.
    expect([min.inputMode, max.inputMode]).toEqual(["decimal", "decimal"]);
    expect(query(".tl-data-table__number-range", panel).textContent).toBe("tomi");
    // The unit describes each field.
    expect([describes(min), describes(max)]).toEqual([["mi"], ["mi"]]);
    await withStillClock(async () => {
      await userEvent.keyboard("2");
      vi.advanceTimersByTime(200);
      expect(onFiltersChange).not.toHaveBeenCalled();
      vi.advanceTimersByTime(100);
      expect(onFiltersChange.mock.calls).toEqual([[{ ...others, distance: { min: 2 } }]]);
      max.focus();
      await userEvent.keyboard("8{Enter}");
      // Past the typing pause too, so a second report would show.
      vi.advanceTimersByTime(1000);
    });
    expect(onFiltersChange.mock.lastCall).toEqual([{ ...others, distance: { min: 2, max: 8 } }]);
    expect(isOpen("Distance")).toBe(false);
    // Closing with Escape reports what's pending at once.
    await openFilter("Distance");
    await typeAndEscape(rangeIn(panel)[1], "80", onFiltersChange);
    expect(onFiltersChange.mock.lastCall).toEqual([{ ...others, distance: { min: 2, max: 80 } }]);
    await pause();
    expect(onFiltersChange).toHaveBeenCalledTimes(3);
  });

  it("Enter closes the number panel with focus on its button", async () => {
    const onFiltersChange = vi.fn<OnFilters>();
    await render(<Filtered onFiltersChange={onFiltersChange} />);
    const panel = await openFilter("Distance");
    await userEvent.type(rangeIn(panel)[0], "5{Enter}");
    expect(onFiltersChange.mock.calls).toEqual([[{ distance: { min: 5 } }]]);
    expect(isOpen("Distance")).toBe(false);
    expect(document.activeElement).toBe(filterButton("Distance"));
  });

  it("an empty range removes the filter, and 0 counts", async () => {
    const onFiltersChange = vi.fn<OnFilters>();
    const others = { status: { values: ["open"] } };
    await render(
      <Filtered
        defaultFilters={{ ...others, distance: { min: 2 } }}
        onFiltersChange={onFiltersChange}
      />,
    );
    const panel = await openFilter("Distance");
    const [min, max] = rangeIn(panel);
    expect([min.value, max.value]).toEqual(["2", ""]);
    await userEvent.type(min, "{Backspace}{Enter}");
    expect(onFiltersChange.mock.calls).toEqual([[others]]);
    await openFilter("Distance");
    await userEvent.type(min, "0{Enter}");
    expect(onFiltersChange.mock.lastCall).toEqual([{ ...others, distance: { min: 0 } }]);
    expect(filterButton("Distance").getAttribute("aria-label")).toBe(
      "Filter Distance, at least 0 mi",
    );
  });

  it("tells numbers from other text", async () => {
    const onFiltersChange = vi.fn<OnFilters>();
    await render(<Filtered onFiltersChange={onFiltersChange} />);
    const numbers: [string, number][] = [
      ["5", 5],
      ["-3", -3],
      ["2.5", 2.5],
      [".5", 0.5],
      ["0", 0],
      [" 7 ", 7],
    ];
    for (const [text, value] of numbers) {
      // oxlint-disable-next-line no-await-in-loop -- one field, one value at a time
      const panel = await openFilter("Distance");
      // oxlint-disable-next-line no-await-in-loop -- as above
      await userEvent.fill(rangeIn(panel)[0], text);
      // oxlint-disable-next-line no-await-in-loop -- as above
      await userEvent.keyboard("{Enter}");
      expect(isOpen("Distance")).toBe(false);
      expect(onFiltersChange.mock.lastCall).toEqual([{ distance: { min: value } }]);
    }
    onFiltersChange.mockClear();
    const panel = await openFilter("Distance");
    for (const text of ["-", "1e3", "0x10", "Infinity", "5 mi", "9".repeat(400)]) {
      // oxlint-disable-next-line no-await-in-loop -- one value at a time
      await userEvent.fill(rangeIn(panel)[0], text);
      // oxlint-disable-next-line no-await-in-loop -- as above
      await userEvent.keyboard("{Enter}");
      expect(isOpen("Distance")).toBe(true);
      expect(messageIn(panel).textContent).toBe("Enter a number");
    }
    expect(onFiltersChange).not.toHaveBeenCalled();
  });

  it("says what's wrong with a range, for screen readers too, and reports nothing", async () => {
    const onFiltersChange = vi.fn<OnFilters>();
    const screen = await render(<Filtered onFiltersChange={onFiltersChange} />);
    const panel = await openFilter("Distance");
    const [min, max] = rangeIn(panel);
    const message = messageIn(panel);
    // Always there, so screen readers hear it appear.
    expect(message.getAttribute("aria-live")).toBe("polite");
    expect(paint(getComputedStyle(message).color)).toEqual(resolveToken("danger"));
    await withStillClock(async () => {
      await userEvent.keyboard("-");
      // Not on each keystroke: only once typing pauses.
      vi.advanceTimersByTime(200);
      await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
      expect(message.textContent).toBe("");
      expect(min.hasAttribute("aria-invalid")).toBe(false);
      vi.advanceTimersByTime(100);
      await framesUntil(() => message.textContent === "Enter a number");
      expect(min.getAttribute("aria-invalid")).toBe("true");
      expect(max.hasAttribute("aria-invalid")).toBe(false);
      expect(describes(min)).toEqual(["mi", "Enter a number"]);
      expect(describes(max)).toEqual(["mi"]);
      // Fixed: it goes at once.
      await typeOver(min, "9");
      expect(message.textContent).toBe("");
      expect(min.hasAttribute("aria-invalid")).toBe(false);
      max.focus();
      await userEvent.keyboard("3");
      vi.advanceTimersByTime(300);
      await framesUntil(() => message.textContent === "Min is more than max");
      expect([min.getAttribute("aria-invalid"), max.getAttribute("aria-invalid")]).toEqual([
        "true",
        "true",
      ]);
      await userEvent.keyboard("{Enter}");
      expect(isOpen("Distance")).toBe(true);
      expect(onFiltersChange).not.toHaveBeenCalled();
      await userEvent.keyboard("0");
      expect(message.textContent).toBe("");
      vi.advanceTimersByTime(300);
      expect(onFiltersChange.mock.calls).toEqual([[{ distance: { min: 9, max: 30 } }]]);
    });
    await screen.unmount();
    // The app's own range, with Min above Max: shown as given, and marked at once.
    await render(<Filtered filters={{ distance: { min: 9, max: 3 } }} />);
    expect(filterButton("Distance").getAttribute("aria-label")).toBe("Filter Distance, 9–3 mi");
    const own = await openFilter("Distance");
    expect(rangeIn(own).map((field) => field.value)).toEqual(["9", "3"]);
    expect(messageIn(own).textContent).toBe("Min is more than max");
    expect(rangeIn(own)[1].getAttribute("aria-invalid")).toBe("true");
  });

  it("writes an app's range without an exponent", async () => {
    await render(<Filtered filters={{ distance: { min: 1e-7, max: 1e21 } }} />);
    expect(filterButton("Distance").getAttribute("aria-label")).toBe(
      "Filter Distance, 0.0000001–1000000000000000000000 mi",
    );
    const panel = await openFilter("Distance");
    expect(rangeIn(panel).map((field) => field.value)).toEqual([
      "0.0000001",
      "1000000000000000000000",
    ]);
    await pause();
    expect(messageIn(panel).textContent).toBe("");
    expect(rangeIn(panel)[0].hasAttribute("aria-invalid")).toBe(false);
  });

  it("closing an invalid range puts back the filter that's on, valid half and all", async () => {
    const onFiltersChange = vi.fn<OnFilters>();
    await render(
      <Filtered
        defaultFilters={{ distance: { min: 2, max: 8 } }}
        onFiltersChange={onFiltersChange}
      />,
    );
    const panel = await openFilter("Distance");
    await withStillClock(async () => {
      // "5" alone is a valid range, which a pause before the "x" would report.
      await typeOver(rangeIn(panel)[0], "5");
      await typeOver(rangeIn(panel)[1], "x");
      expect(rangeIn(panel).map((field) => field.value)).toEqual(["5", "x"]);
      await userEvent.keyboard("{Escape}");
      expect(isOpen("Distance")).toBe(false);
      await framesUntil(() => rangeIn(panel)[1].value === "8");
      vi.advanceTimersByTime(1000);
      expect(onFiltersChange).not.toHaveBeenCalled();
    });
    await openFilter("Distance");
    expect(rangeIn(panel).map((field) => field.value)).toEqual(["2", "8"]);
    expect(messageIn(panel).textContent).toBe("");
    expect(rangeIn(panel)[1].hasAttribute("aria-invalid")).toBe(false);
  });

  it("keeps typing made while its last range comes back", async () => {
    const onFiltersChange = vi.fn<OnFilters>();
    const screen = await render(<Filtered filters={{}} onFiltersChange={onFiltersChange} />);
    const panel = await openFilter("Distance");
    await withStillClock(async () => {
      await userEvent.keyboard("2");
      vi.advanceTimersByTime(300);
      expect(onFiltersChange).toHaveBeenCalledTimes(1);
      await userEvent.keyboard("5");
      await screen.rerender(
        <Filtered filters={{ distance: { min: 2 } }} onFiltersChange={onFiltersChange} />,
      );
      expect(rangeIn(panel)[0].value).toBe("25");
    });
    // A new range from the app does replace it.
    await screen.rerender(
      <Filtered filters={{ distance: { max: 6 } }} onFiltersChange={onFiltersChange} />,
    );
    expect(rangeIn(panel).map((field) => field.value)).toEqual(["", "6"]);
  });

  it("Clear filters inside the pause doesn't bring the old range back", async () => {
    const onFiltersChange = vi.fn<OnFilters>();
    await render(
      <Filtered
        rows={[]}
        // Kept by an app that hasn't applied the clear yet, so only the table can drop the typing.
        filters={{ distance: { min: 2 } }}
        onFiltersChange={onFiltersChange}
      />,
    );
    await openFilter("Distance");
    // The pause runs out only when the test says so (see the text filter's test).
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    try {
      typeAtOnce(rangeIn(panelOf("Distance"))[0], "25");
      query(".tl-data-table__state .tl-button").click();
      await framesUntil(() => rangeIn(panelOf("Distance"))[0].value === "");
      vi.advanceTimersByTime(1000);
    } finally {
      vi.useRealTimers();
    }
    expect(onFiltersChange.mock.calls).toEqual([[{}]]);
  });

  it("unmounting inside the pause reports nothing", async () => {
    const onFiltersChange = vi.fn<OnFilters>();
    const screen = await render(<Filtered onFiltersChange={onFiltersChange} />);
    const panel = await openFilter("Distance");
    await withStillClock(async () => {
      await userEvent.keyboard("4");
      expect(rangeIn(panel)[0].value).toBe("4");
      await screen.unmount();
      vi.advanceTimersByTime(1000);
      expect(onFiltersChange).not.toHaveBeenCalled();
    });
  });

  it("keeps the number row's order in right-to-left text", async () => {
    await render(
      <div dir="rtl">
        <Filtered />
      </div>,
    );
    const panel = await openFilter("Distance");
    const [min, max] = rangeIn(panel);
    const [to, unit] = panel.querySelectorAll(".tl-data-table__number-word");
    const lefts = [min, to!, max, unit!].map((part) => part.getBoundingClientRect());
    // From the right: Min, "to", Max, the unit, all on one row inside the panel.
    for (let at = 1; at < lefts.length; at += 1) {
      expect(lefts[at]!.right).toBeLessThanOrEqual(lefts[at - 1]!.left + 1);
      expect(
        Math.abs(lefts[at]!.top + lefts[at]!.height / 2 - (lefts[0]!.top + lefts[0]!.height / 2)),
      ).toBeLessThan(2);
    }
    const box = panel.getBoundingClientRect();
    expect(lefts[3]!.left).toBeGreaterThanOrEqual(box.left);
    expect(lefts[0]!.right).toBeLessThanOrEqual(box.right);
  });

  it("a date or number filter shows No results and Clear filters clears it", async () => {
    const onFiltersChange = vi.fn<OnFilters>();
    const screen = await render(
      <Filtered
        rows={[]}
        filters={{ report: { preset: "last7" } }}
        onFiltersChange={onFiltersChange}
      />,
    );
    expect(bodyShows()).toBe("results No results");
    await userEvent.click(query(".tl-data-table__state .tl-button"));
    expect(onFiltersChange.mock.calls).toEqual([[{}]]);
    await screen.rerender(
      <Filtered rows={[]} filters={{ distance: { max: 1 } }} onFiltersChange={onFiltersChange} />,
    );
    expect(bodyShows()).toBe("results No results");
    await userEvent.click(query(".tl-data-table__state .tl-button"));
    expect(onFiltersChange.mock.calls).toEqual([[{}], [{}]]);
    // An empty range is off: No data.
    await screen.rerender(
      <Filtered rows={[]} filters={{ distance: {} }} onFiltersChange={onFiltersChange} />,
    );
    expect(bodyShows()).toBe("empty No trails yet");
  });

  it("a new date or number filter goes back to page 1", async () => {
    const onPageChange = vi.fn<(page: number) => void>();
    await render(<Filtered footer="pager" total={60} page={3} onPageChange={onPageChange} />);
    const dates = await openFilter("Last report");
    await userEvent.click(choiceIn(dates, "Last 7 days"));
    expect(onPageChange.mock.calls).toEqual([[1]]);
    await userEvent.keyboard("{Escape}");
    const range = await openFilter("Distance");
    await userEvent.type(rangeIn(range)[0], "3{Enter}");
    expect(onPageChange.mock.calls).toEqual([[1], [1]]);
  });

  it("drops an empty range", async () => {
    const onFiltersChange = vi.fn<OnFilters>();
    await render(
      <Filtered
        filters={{
          distance: {},
          trail: { contains: "" },
          report: { preset: "last7" },
          rating: { min: Number.NaN },
        }}
        onFiltersChange={onFiltersChange}
      />,
    );
    expect(filterButton("Distance").hasAttribute("data-on")).toBe(false);
    const panel = await openFilter("Status");
    await userEvent.click(tickBox(panel, "Open"));
    expect(onFiltersChange.mock.calls).toEqual([
      [{ report: { preset: "last7" }, status: { values: ["open"] } }],
    ]);
  });

  it("takes its words from filterText (date and number words)", async () => {
    await render(
      <Filtered
        defaultFilters={{ report: { preset: "last7" }, distance: { min: 2, max: 8 } }}
        filterText={{
          datePresets: {
            any: "Jederzeit",
            last7: "Letzte 7 Tage",
            last14: "Letzte 14 Tage",
            month: "Dieser Monat",
          },
          min: (label) => `${label} ab`,
          max: (label) => `${label} bis`,
          minPlaceholder: "Ab",
          maxPlaceholder: "Bis",
          rangeTo: "bis",
          between: (min, max, unit) => `${min} bis ${max} ${unit ?? ""}`,
          atLeast: (min, unit) => `ab ${min} ${unit ?? ""}`,
          upTo: (max, unit) => `bis ${max} ${unit ?? ""}`,
          notANumber: "Keine Zahl",
          minAboveMax: "Ab ist größer als bis",
        }}
      />,
    );
    expect(filterButton("Last report").getAttribute("aria-label")).toBe(
      "Filter Last report, Letzte 7 Tage",
    );
    expect(filterButton("Distance").getAttribute("aria-label")).toBe("Filter Distance, 2 bis 8 mi");
    const dates = await openFilter("Last report");
    expect(choices(dates)).toEqual([
      "Jederzeit",
      "Letzte 7 Tage",
      "Letzte 14 Tage",
      "Dieser Monat",
    ]);
    await userEvent.keyboard("{Escape}");
    const range = await openFilter("Distance");
    const [min, max] = rangeIn(range);
    expect([min.getAttribute("aria-label"), max.getAttribute("aria-label")]).toEqual([
      "Distance ab",
      "Distance bis",
    ]);
    expect([min.placeholder, max.placeholder]).toEqual(["Ab", "Bis"]);
    expect(query(".tl-data-table__number-word", range).textContent).toBe("bis");
    await userEvent.fill(min, "x");
    await userEvent.keyboard("{Enter}");
    expect(messageIn(range).textContent).toBe("Keine Zahl");
    await userEvent.fill(min, "9");
    await userEvent.keyboard("{Enter}");
    expect(messageIn(range).textContent).toBe("Ab ist größer als bis");
  });

  it("takes its words from filterText", async () => {
    await render(
      <Filtered
        defaultFilters={{ region: { values: ["Coast", "Foothills"] } }}
        filterText={{
          filter: (label) => `${label} filtern`,
          contains: (label) => `${label} enthält`,
          containsPlaceholder: "Enthält…",
          selected: (count) => `${count} gewählt`,
          searchOptions: (label) => `${label} suchen`,
          noMatches: "Keine Treffer",
          clearFilter: "Filter löschen",
        }}
      />,
    );
    expect(filterButton("Region").getAttribute("aria-label")).toBe("Region filtern, 2 gewählt");
    const panel = await openFilter("Region");
    expect(panel.getAttribute("aria-label")).toBe("Region filtern");
    const field = query("input", panel);
    expect(field.getAttribute("aria-label")).toBe("Region suchen");
    await userEvent.type(field, "zzz");
    expect(panel.textContent).toContain("Keine Treffer");
    expect(query(".tl-data-table__clear-filter", panel).textContent).toBe("Filter löschen");
    await userEvent.keyboard("{Escape}");
    const text = await openFilter("Trail");
    expect(query("input", text).getAttribute("aria-label")).toBe("Trail enthält");
    expect(query("input", text).getAttribute("placeholder")).toBe("Enthält…");
  });
});

describe("No results", () => {
  it("shows No results when a search matches nothing", async () => {
    const screen = await render(
      <Trails rows={[]} searchLabel="Search trails" defaultSearch="zzz" />,
    );
    expect(bodyShows()).toBe("results No results");
    expect(
      screen.getByText("Try a different search, or clear the filters.").element(),
    ).toBeTruthy();
    const cell = query(".tl-data-table__state-cell");
    expect(query(".tl-empty-state__icon svg", cell).innerHTML).toBe(drawn("search"));
    const clear = query(".tl-button", cell);
    expect([clear.textContent, clear.dataset["variant"]]).toEqual(["Clear filters", "outline"]);
    // Centered, like No data.
    const box = query(".tl-data-table__scroll").getBoundingClientRect();
    const title = query(".tl-empty-state__title", cell);
    expect(title.textContent).toBe("No results");
    const { left, right } = title.getBoundingClientRect();
    expect(Math.abs((left + right) / 2 - (box.left + box.right) / 2)).toBeLessThan(2);
    // Screen readers hear its title.
    await expect
      .poll(() => query('[role="status"]', query(".tl-data-table")).textContent)
      .toBe("No results");
  });

  it("shows No results when a filter matches nothing", async () => {
    await render(<Filtered rows={[]} defaultFilters={{ status: { values: ["closed"] } }} />);
    expect(bodyShows()).toBe("results No results");
  });

  it("shows No data with no rows and no search or filter", async () => {
    const screen = await render(
      <Filtered rows={[]} searchLabel="Search trails" filters={{ status: { values: [] } }} />,
    );
    expect(bodyShows()).toBe("empty No trails yet");
    // Loading and errors still come first.
    await screen.rerender(<Filtered rows={[]} search="zzz" error={FAILED} />);
    expect(bodyShows()).toBe("error Couldn't load trails");
    await screen.rerender(<Filtered rows={[]} search="zzz" loading />);
    expect(bodyShows()).toBe("placeholders 6");
  });

  it("hides the footer in No results", async () => {
    const screen = await render(<Trails rows={[]} search="zzz" footer="pager" total={0} />);
    expect(document.querySelector(".tl-data-table__footer")).toBeNull();
    await screen.rerender(<Trails rows={[]} search="zzz" footer="scroll" total={0} />);
    expect(document.querySelector(".tl-data-table__end")).toBeNull();
  });

  it("Clear filters clears both and moves focus to the search field, or the table", async () => {
    const onSearchChange = vi.fn<OnSearch>();
    const onFiltersChange = vi.fn<OnFilters>();
    const screen = await render(
      <Filtered
        rows={[]}
        searchLabel="Search trails"
        defaultSearch="zzz"
        defaultFilters={{ status: { values: ["open"] } }}
        onSearchChange={onSearchChange}
        onFiltersChange={onFiltersChange}
      />,
    );
    await userEvent.click(query(".tl-data-table__state .tl-button"));
    expect(onSearchChange.mock.calls).toEqual([[""]]);
    expect(onFiltersChange.mock.calls).toEqual([[{}]]);
    expect(searchField()!.value).toBe("");
    expect(document.activeElement).toBe(searchField());
    expect(filterButton("Status").hasAttribute("data-on")).toBe(false);
    // Only what's on is cleared.
    await screen.unmount();
    onSearchChange.mockClear();
    onFiltersChange.mockClear();
    await render(
      <Filtered
        rows={[]}
        defaultFilters={{ status: { values: ["open"] } }}
        onSearchChange={onSearchChange}
        onFiltersChange={onFiltersChange}
      />,
    );
    await userEvent.click(query(".tl-data-table__state .tl-button"));
    expect(onSearchChange).not.toHaveBeenCalled();
    expect(onFiltersChange.mock.calls).toEqual([[{}]]);
    // No search field: the table.
    expect(document.activeElement).toBe(query("table"));
  });

  it("takes No results words from noResults", async () => {
    const screen = await render(
      <Trails
        rows={[]}
        search="zzz"
        noResults={{ title: "Nichts gefunden", text: "Andere Suche?", clearLabel: "Zurücksetzen" }}
      />,
    );
    expect(bodyShows()).toBe("results Nichts gefunden");
    expect(screen.getByText("Andere Suche?").element()).toBeTruthy();
    expect(query(".tl-data-table__state .tl-button").textContent).toBe("Zurücksetzen");
  });
});

/** An element's width and height. */
function sizeOf(element: Element): number[] {
  const box = element.getBoundingClientRect();
  return [box.width, box.height];
}

describe("the filter button's look", () => {
  it("marks an on filter button with the accent colors, in both palettes and modes", async () => {
    await render(<Filtered filters={{ status: { values: ["open"] } }} />);
    const off = filterButton("Trail");
    const on = filterButton("Status");
    for (const palette of PALETTES) {
      for (const theme of THEMES) {
        root.dataset["palette"] = palette;
        root.dataset["theme"] = theme;
        const style = getComputedStyle(on);
        expect(paint(style.backgroundColor)).toEqual(resolveToken("accent-soft"));
        expect(paint(style.color)).toEqual(resolveToken("accent-text"));
        expect(getComputedStyle(off).backgroundColor).toBe("rgba(0, 0, 0, 0)");
        expect(paint(getComputedStyle(off).color)).toEqual(resolveToken("muted-foreground"));
        // Text in it: the count, at 4.5:1 on its fill.
        expect(textContrast(query(".tl-data-table__filter-count", on))).toBeGreaterThanOrEqual(4.5);
      }
    }
  });

  // An iPhone can't hover; touch.browser.test.tsx checks the pressed look there.
  it.skipIf(isIphone)("has a hover and a pressed look, on or not", async () => {
    await render(<Filtered filters={{ status: { values: ["open"] } }} />);
    const problems = await sequentially(
      [
        [filterButton("Trail"), "pressed"],
        [filterButton("Status"), "accent"],
      ] as const,
      async ([trigger, pressFill]) => {
        const look = (): string =>
          `${getComputedStyle(trigger).backgroundColor} ${getComputedStyle(trigger).color}`;
        const rest = look();
        const hovered = await whileForced(trigger, ["hover"], look);
        const pressed = await whileForced(trigger, ["hover", "active"], look);
        const fill = await whileForced(trigger, ["active"], () =>
          paint(getComputedStyle(trigger).backgroundColor),
        );
        return [
          new Set([rest, hovered, pressed]).size,
          fill.join() === resolveToken(pressFill).join(),
        ];
      },
    );
    expect(problems).toEqual([
      [3, true],
      [3, true],
    ]);
  });

  it("is 28px square, and 44px at 760px and narrower, with 44px checklist rows and Clear filter", async () => {
    await render(<Filtered defaultFilters={{ status: { values: ["open"] } }} />);
    // On a touch screen it's 44px at any width.
    expect(sizeOf(filterButton("Trail"))).toEqual(isIphone ? [44, 44] : [28, 28]);
    await page.viewport(760, 800);
    expect(sizeOf(filterButton("Trail"))).toEqual([44, 44]);
    expect(sizeOf(filterButton("Status"))[1]).toBe(44);
    expect(sizeOf(filterButton("Status"))[0]).toBeGreaterThanOrEqual(44);
    const panel = await openFilter("Status");
    expect(query(".tl-selection", panel).getBoundingClientRect().height).toBeGreaterThanOrEqual(44);
    expect(query(".tl-data-table__clear-filter", panel).getBoundingClientRect().height).toBe(44);
  });

  it("has 44px preset rows and number fields at 760px and narrower", async () => {
    await page.viewport(760, 800);
    await render(<Filtered />);
    const dates = await openFilter("Last report");
    for (const row of dates.querySelectorAll(".tl-selection")) {
      expect(row.getBoundingClientRect().height).toBeGreaterThanOrEqual(44);
    }
    await userEvent.keyboard("{Escape}");
    const range = await openFilter("Distance");
    for (const field of rangeIn(range)) {
      expect(field.getBoundingClientRect().height).toBe(44);
    }
    // The row fits the panel.
    const box = range.getBoundingClientRect();
    const row = query(".tl-data-table__number-range", range).getBoundingClientRect();
    expect(row.left).toBeGreaterThanOrEqual(box.left);
    expect(row.right).toBeLessThanOrEqual(box.right);
  });
});

type OnSelection = NonNullable<DataTableProps<Trail>["onSelectionChange"]>;
type OnAction = (rows: Trail[]) => void;

/** Edit and Delete, as an app's selection actions. */
function actionsWith(onEdit: OnAction = () => {}, onDelete: OnAction = () => {}) {
  return [
    { label: "Edit", onSelect: onEdit },
    { label: "Delete", tone: "danger" as const, onSelect: onDelete },
  ];
}

/** Selection actions too long for one line beside search in a 640px box. */
const WORDY = [
  ...actionsWith(),
  { label: "Move to another region", onSelect: () => {} },
  { label: "Export as a spreadsheet", onSelect: () => {} },
];

/** A table that can select, with any other props. */
function Selecting(props: Partial<DataTableProps<Trail>>): React.ReactNode {
  return <Trails selectionActions={actionsWith()} {...props} />;
}

/**
 * A table whose made-up server searches trail names: the rows fade while each search loads, then the
 * matching ones land, as a new array.
 */
function Searching(props: Partial<DataTableProps<Trail>>): React.ReactNode {
  const [rows, setRows] = useState<readonly Trail[]>(TRAILS);
  const [loading, setLoading] = useState(false);
  return (
    <Selecting
      searchLabel="Search trails"
      rows={rows}
      loading={loading}
      onSearchChange={(text) => {
        setLoading(true);
        setTimeout(() => {
          setRows(TRAILS.filter((trail) => has(trail.trail, text)));
          setLoading(false);
        }, 30);
      }}
      {...props}
    />
  );
}

function has(text: string, part: string): boolean {
  return text.toLowerCase().includes(part.toLowerCase());
}

/** A checkbox by its name. */
function checkbox(name: string): HTMLInputElement {
  const found = document.querySelector<HTMLInputElement>(
    `input[type="checkbox"][aria-label="${CSS.escape(name)}"]`,
  );
  if (found === null) {
    throw new Error(`no checkbox ${name}`);
  }
  return found;
}
const selectAllBox = (): HTMLInputElement => {
  const found = document.querySelector<HTMLInputElement>(
    '.tl-data-table__heading[data-type="select"] input',
  );
  if (found === null) {
    throw new Error("no select-all checkbox");
  }
  return found;
};
/** A checkbox's label, its tap area. */
const labelOf = (box: HTMLInputElement): Element => box.closest("label")!;

/** An app that keeps the selection and clears it after Edit. */
function ClearsAfterEdit(): React.ReactNode {
  const [chosen, setChosen] = useState<string[]>(["t2"]);
  return (
    <Selecting
      selected={chosen}
      onSelectionChange={setChosen}
      selectionActions={actionsWith(() => setChosen([]))}
    />
  );
}

/** An app that keeps the selection, with the made-up server's search. */
function KeepsSelection(): React.ReactNode {
  const [chosen, setChosen] = useState<string[]>([]);
  return <Searching selected={chosen} onSelectionChange={setChosen} />;
}
const selectCells = (): Element[] => [...document.querySelectorAll('[data-type="select"]')];
const bar = (): HTMLElement | null => document.querySelector('[role="toolbar"]');
const barCount = (): string | undefined =>
  bar()?.querySelector(".tl-data-table__bar-count")?.textContent;
const barButtons = (): HTMLButtonElement[] => [
  ...(bar()?.querySelectorAll<HTMLButtonElement>(".tl-data-table__bar-button") ?? []),
];
/** A bar button's words, or its name when it shows only an icon. */
const barName = (each: HTMLElement): string =>
  each.textContent === "" ? (each.getAttribute("aria-label") ?? "") : each.textContent;
const barButton = (label: string): HTMLButtonElement => {
  const found = barButtons().find((each) => barName(each) === label);
  if (found === undefined) {
    throw new Error(`no ${label} in the bar`);
  }
  return found;
};
/** The selected rows' keys, as the rows say. */
const selectedKeys = (): (string | undefined)[] =>
  rowsOf()
    .filter((row) => row.getAttribute("aria-selected") === "true")
    .map((row) => row.dataset["key"]);
/** What the selection's live region says. */
const selectionSaid = (): string =>
  [...document.querySelectorAll('.tl-data-table > [role="status"]')].at(-1)?.textContent ?? "";
/** Types in the search field and waits past the typing pause and the server. */
async function searchFor(text: string): Promise<void> {
  const field = searchField()!;
  await userEvent.clear(field);
  if (text !== "") {
    await userEvent.type(field, text);
  }
  await userEvent.keyboard("{Enter}");
}

describe("selection", () => {
  it("shows checkboxes only with selectionActions or onSelectionChange", async () => {
    const screen = await render(<Trails />);
    expect(selectCells()).toHaveLength(0);
    expect(document.querySelectorAll("tbody input")).toHaveLength(0);
    await screen.rerender(<Trails selectionActions={actionsWith()} />);
    // The heading and a cell per row, before the first column.
    expect(selectCells()).toHaveLength(4);
    expect(rowsOf()[0]!.cells[0]!.dataset["type"]).toBe("select");
    expect(query("th").dataset["type"]).toBe("select");
    await screen.rerender(<Trails onSelectionChange={() => {}} />);
    expect(selectCells()).toHaveLength(4);
    expect(rowsOf().every((row) => row.hasAttribute("aria-selected"))).toBe(true);
  });

  it("names each row's checkbox", async () => {
    const screen = await render(<Selecting />);
    expect(
      [...document.querySelectorAll("tbody input")].map((box) => box.getAttribute("aria-label")),
    ).toEqual(["Select Cedar Hollow", "Select Lantern Ridge", "Select Otter Bend"]);
    // The app's own name, or its own words.
    await screen.rerender(<Selecting selectLabel={(row) => `Pick ${row.id}`} />);
    expect(checkbox("Pick t2").checked).toBe(false);
    await screen.rerender(<Selecting selectionText={{ selectRow: (name) => `Choose ${name}` }} />);
    expect(checkbox("Choose Otter Bend").checked).toBe(false);
    // A first column drawn with `cell`: the cell's text, as the ⋯ button's name falls back to it.
    await screen.rerender(
      <Selecting columns={[{ key: "name", label: "Trail", cell: (row) => <b>{row.trail}</b> }]} />,
    );
    await vi.waitFor(() => expect(checkbox("Select Lantern Ridge").checked).toBe(false));
  });

  it("names the select-all checkbox for its footer", async () => {
    const screen = await render(<Selecting />);
    expect(selectAllBox().getAttribute("aria-label")).toBe("Select all rows");
    await screen.rerender(<Selecting footer="pager" total={30} />);
    expect(selectAllBox().getAttribute("aria-label")).toBe("Select all on this page");
    await screen.rerender(<Selecting footer="scroll" total={30} />);
    expect(selectAllBox().getAttribute("aria-label")).toBe("Select all loaded rows");
    await screen.rerender(
      <Selecting footer="scroll" total={30} selectionText={{ selectLoaded: "Select these" }} />,
    );
    expect(selectAllBox().getAttribute("aria-label")).toBe("Select these");
  });

  it("ticks or mixes the select-all checkbox", async () => {
    await render(<Selecting />);
    const state = (): string =>
      selectAllBox().indeterminate ? "mixed" : String(selectAllBox().checked);
    expect(state()).toBe("false");
    await userEvent.click(checkbox("Select Lantern Ridge"));
    expect(state()).toBe("mixed");
    await userEvent.click(checkbox("Select Cedar Hollow"));
    await userEvent.click(checkbox("Select Otter Bend"));
    expect(state()).toBe("true");
    await userEvent.click(selectAllBox());
    expect(state()).toBe("false");
    expect(selectedKeys()).toEqual([]);
  });

  it("leaves select-all unticked and doing nothing with no rows", async () => {
    const onSelectionChange = vi.fn<OnSelection>();
    await render(<Selecting rows={[]} onSelectionChange={onSelectionChange} />);
    expect(selectAllBox().checked).toBe(false);
    expect(selectAllBox().getAttribute("aria-disabled")).toBe("true");
    await userEvent.click(selectAllBox(), { force: true });
    expect(selectAllBox().checked).toBe(false);
    expect(onSelectionChange).not.toHaveBeenCalled();
  });

  it("a checkbox or Space adds and removes a row", async () => {
    const onSelectionChange = vi.fn<OnSelection>();
    await render(
      <>
        <Selecting onSelectionChange={onSelectionChange} />
        <div style={{ blockSize: "3000px" }} />
      </>,
    );
    await userEvent.click(checkbox("Select Cedar Hollow"));
    expect(selectedKeys()).toEqual(["t1"]);
    rowNamed("Lantern Ridge").focus();
    const scrolled = window.scrollY;
    await userEvent.keyboard(" ");
    expect(selectedKeys()).toEqual(["t1", "t2"]);
    await userEvent.keyboard(" ");
    expect(selectedKeys()).toEqual(["t1"]);
    // Space never scrolls the page.
    expect(window.scrollY).toBe(scrolled);
    await userEvent.click(checkbox("Select Cedar Hollow"));
    expect(onSelectionChange.mock.calls).toEqual([[["t1"]], [["t1", "t2"]], [["t1"]], [[]]]);
  });

  it("a click on a row doesn't select it, and a click on its checkbox doesn't open it", async () => {
    const onRowOpen = vi.fn<(row: Trail) => void>();
    await render(<Selecting onRowOpen={onRowOpen} />);
    await userEvent.click(rowNamed("Otter Bend").cells[2]!);
    expect(onRowOpen.mock.calls.map(([row]) => row.id)).toEqual(["t3"]);
    expect(selectedKeys()).toEqual([]);
    await userEvent.click(checkbox("Select Otter Bend"));
    // Anywhere in the checkbox's cell ticks it.
    const cell = rowNamed("Cedar Hollow").cells[0]!.getBoundingClientRect();
    await userEvent.click(rowNamed("Cedar Hollow").cells[0]!, {
      position: { x: 2, y: cell.height - 2 },
    });
    expect(selectedKeys()).toEqual(["t1", "t3"]);
    expect(onRowOpen).toHaveBeenCalledTimes(1);
  });

  it("select-all covers only the rows given", async () => {
    const onSelectionChange = vi.fn<OnSelection>();
    const onEdit = vi.fn<OnAction>();
    const screen = await render(
      <Selecting
        selectionActions={actionsWith(onEdit)}
        selected={["gone"]}
        onSelectionChange={onSelectionChange}
      />,
    );
    // A key for a row that isn't here is never counted.
    expect(bar()).toBeNull();
    await userEvent.click(selectAllBox());
    expect(onSelectionChange.mock.calls).toEqual([[["gone", "t1", "t2", "t3"]]]);
    await screen.rerender(
      <Selecting
        selectionActions={actionsWith(onEdit)}
        selected={["gone", "t1", "t2", "t3"]}
        onSelectionChange={onSelectionChange}
      />,
    );
    expect(barCount()).toBe("3 selected");
    await userEvent.click(barButton("Edit"));
    expect(onEdit.mock.calls.map(([rows]) => rows.map((row) => row.id))).toEqual([
      ["t1", "t2", "t3"],
    ]);
    await userEvent.click(selectAllBox());
    expect(onSelectionChange.mock.calls.at(-1)).toEqual([["gone"]]);
  });

  it("marks selected rows", async () => {
    await render(<Selecting />);
    await userEvent.click(checkbox("Select Lantern Ridge"));
    expect(rowsOf().map((row) => row.getAttribute("aria-selected"))).toEqual([
      "false",
      "true",
      "false",
    ]);
    expect(paint(getComputedStyle(rowNamed("Lantern Ridge")).backgroundColor)).toEqual(
      resolveToken("accent-soft"),
    );
    expect(getComputedStyle(rowNamed("Otter Bend")).backgroundColor).toBe("rgba(0, 0, 0, 0)");
    // Hover keeps the tint, rather than the hover fill.
    const hovered = await whileForced(rowNamed("Lantern Ridge"), ["hover"], () =>
      paint(getComputedStyle(rowNamed("Lantern Ridge")).backgroundColor),
    );
    expect(hovered).toEqual(resolveToken("accent-soft"));
  });

  it.each(combinations)(
    "keeps text and focus rings readable on the selection's tint in %s, %s",
    async (palette, theme) => {
      root.dataset["palette"] = palette;
      root.dataset["theme"] = theme;
      await render(<Selecting rowActions={[{ label: "Rename", onSelect: () => {} }]} />);
      // With the keyboard: after a click, WebKit gives focus no visible ring.
      const row = rowNamed("Cedar Hollow");
      row.focus();
      await userEvent.keyboard(" ");
      const tint = paint(getComputedStyle(row).backgroundColor);
      const ringOn = async (element: HTMLElement): Promise<number> =>
        whileForced(element, ["focus-visible"], () =>
          contrast(paint(getComputedStyle(element).outlineColor), tint),
        );
      expect(contrast(paint(getComputedStyle(row.cells[1]!).color), tint)).toBeGreaterThanOrEqual(
        4.5,
      );
      // Focused, hovered and focused: the row's ring, and its checkbox's and ⋯ button's.
      expect(await ringOn(row)).toBeGreaterThanOrEqual(3);
      expect(await ringOn(checkbox("Select Cedar Hollow"))).toBeGreaterThanOrEqual(3);
      expect(await ringOn(row.querySelector<HTMLElement>(".tl-button")!)).toBeGreaterThanOrEqual(3);
      const hoveredRing = await whileForced(row, ["hover", "focus-visible"], () =>
        contrast(
          paint(getComputedStyle(row).outlineColor),
          paint(getComputedStyle(row).backgroundColor),
        ),
      );
      expect(hoveredRing).toBeGreaterThanOrEqual(3);
      // The bar, in the strip: its count, its buttons' text and their rings, on the card (D-515).
      const barTint = paint(getComputedStyle(query(".tl-data-table__toolbar")).backgroundColor);
      expect(barTint).toEqual(resolveToken("card"));
      expect(
        contrast(paint(getComputedStyle(query(".tl-data-table__bar-count")).color), barTint),
      ).toBeGreaterThanOrEqual(4.5);
      for (const each of barButtons()) {
        expect(textContrast(each)).toBeGreaterThanOrEqual(4.5);
        // oxlint-disable-next-line no-await-in-loop -- one forced state at a time
        const ring = await whileForced(each, ["focus-visible"], () =>
          paint(getComputedStyle(each).outlineColor),
        );
        expect(contrast(ring, barTint)).toBeGreaterThanOrEqual(3);
      }
    },
  );

  it("shows the bar with its count, actions and ✕", async () => {
    const screen = await render(<Selecting searchLabel="Search trails" />);
    expect(bar()).toBeNull();
    await userEvent.click(checkbox("Select Cedar Hollow"));
    await userEvent.click(checkbox("Select Otter Bend"));
    expect(bar()!.getAttribute("aria-label")).toBe("Selected rows");
    expect(barCount()).toBe("2 selected");
    expect(barButtons().map(barName)).toEqual(["Edit", "Delete", "Clear selection"]);
    expect(barButton("Delete").dataset["tone"]).toBe("danger");
    expect(paint(getComputedStyle(barButton("Delete")).color)).toEqual(resolveToken("danger"));
    // After search, in the toolbar.
    expect(
      searchField()!.compareDocumentPosition(bar()!) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    // One Tab stop; the arrow keys move between its buttons.
    expect(barButtons().map((each) => each.tabIndex)).toEqual([0, -1, -1]);
    barButton("Edit").focus();
    await userEvent.keyboard("{ArrowRight}");
    expect(focused()).toBe("Delete");
    await userEvent.keyboard("{End}");
    expect(focused()).toBe("Clear selection");
    await userEvent.keyboard("{ArrowRight}");
    expect(focused()).toBe("Edit");
    await userEvent.keyboard("{ArrowLeft}");
    expect(focused()).toBe("Clear selection");
    expect(barButtons().map((each) => each.tabIndex)).toEqual([-1, -1, 0]);
    // Its words are the app's to change.
    await screen.rerender(
      <Selecting
        searchLabel="Search trails"
        selectionText={{ selected: (count) => `${count} picked`, clear: "Deselect", bar: "Picked" }}
      />,
    );
    expect([bar()!.getAttribute("aria-label"), barCount(), barName(barButtons().at(-1)!)]).toEqual([
      "Picked",
      "2 picked",
      "Deselect",
    ]);
    // Without search, it shows alone above the table.
    await screen.rerender(<Selecting />);
    expect(searchField()).toBeNull();
    expect(barCount()).toBe("2 selected");
    expect(bar()!.getBoundingClientRect().bottom).toBeLessThanOrEqual(
      query("table").getBoundingClientRect().top,
    );
  });

  it("an action gets the selected rows, in the table's order", async () => {
    const onDelete = vi.fn<OnAction>();
    await render(<Selecting selectionActions={actionsWith(undefined, onDelete)} />);
    await userEvent.click(checkbox("Select Otter Bend"));
    await userEvent.click(checkbox("Select Cedar Hollow"));
    await userEvent.click(barButton("Delete"));
    expect(onDelete.mock.calls.map(([rows]) => rows.map((row) => row.id))).toEqual([["t1", "t3"]]);
    // The selection stays until the app or Clear empties it.
    expect(selectedKeys()).toEqual(["t1", "t3"]);
  });

  it("Clear empties the selection and moves focus", async () => {
    await render(<Searching />);
    await userEvent.click(checkbox("Select Cedar Hollow"));
    await userEvent.click(barButton("Clear selection"));
    expect(selectedKeys()).toEqual([]);
    expect(bar()).toBeNull();
    expect(focused()).toBe("Select all rows");
    // With no rows to select, to search instead.
    await userEvent.click(checkbox("Select Lantern Ridge"));
    await searchFor("zzz");
    await vi.waitFor(() => expect(document.querySelector(".tl-data-table__state")).not.toBeNull());
    expect(barCount()).toBe("1 selected");
    await userEvent.click(barButton("Clear selection"));
    expect(bar()).toBeNull();
    expect(focused()).toBe("Search trails");
  });

  it("moves focus to select-all when the app clears the selection after an action", async () => {
    await render(<ClearsAfterEdit />);
    await userEvent.click(barButton("Edit"));
    expect(bar()).toBeNull();
    expect(focused()).toBe("Select all rows");
  });

  it("keeps the bar on search's line, with what doesn't fit behind ⋯", async () => {
    const screen = await render(
      <div style={{ inlineSize: "900px" }}>
        <Selecting searchLabel="Search trails" />
      </div>,
    );
    await userEvent.click(checkbox("Select Cedar Hollow"));
    const search = (): DOMRect =>
      query(".tl-data-table__tools > .tl-input-group").getBoundingClientRect();
    const strip = query(".tl-data-table__toolbar").getBoundingClientRect().height;
    // Beside search, with every action.
    expect(bar()!.getBoundingClientRect().left).toBeGreaterThan(search().right);
    expect(barButtons().map(barName)).toEqual(["Edit", "Delete", "Clear selection"]);
    await screen.rerender(
      <div style={{ inlineSize: "640px" }}>
        <Selecting searchLabel="Search trails" selectionActions={WORDY} />
      </div>,
    );
    await expect.poll(() => barButtons().map(barName)).toContain("More actions");
    expect(barButtons().map(barName).at(-1)).toBe("Clear selection");
    expect(bar()!.getBoundingClientRect().left).toBeGreaterThan(search().right);
    expect(query(".tl-data-table__toolbar").getBoundingClientRect().height).toBe(strip);
    // Every action again when there's room.
    await screen.rerender(
      <div style={{ inlineSize: "900px" }}>
        <Selecting searchLabel="Search trails" />
      </div>,
    );
    await expect
      .poll(() => barButtons().map(barName))
      .toEqual(["Edit", "Delete", "Clear selection"]);
  });

  it("puts the checkbox column at the start in right-to-left text, and the bar after search", async () => {
    await render(
      <div dir="rtl" style={{ inlineSize: "640px" }}>
        <Selecting searchLabel="Search trails" selectionActions={WORDY} />
      </div>,
    );
    const row = rowNamed("Cedar Hollow");
    expect(row.cells[0]!.getBoundingClientRect().left).toBeGreaterThan(
      row.cells[1]!.getBoundingClientRect().left,
    );
    await userEvent.click(checkbox("Select Cedar Hollow"));
    await expect.poll(() => barButtons().map(barName)).toContain("More actions");
    // After search: at its left. ✕ still ends the bar: at its left.
    expect(bar()!.getBoundingClientRect().right).toBeLessThan(
      query(".tl-data-table__tools > .tl-input-group").getBoundingClientRect().left,
    );
    expect(barButton("Clear selection").getBoundingClientRect().left).toBeLessThan(
      query(".tl-data-table__bar-count").getBoundingClientRect().left,
    );
  });

  it("sorting keeps the selection", async () => {
    const onSelectionChange = vi.fn<OnSelection>();
    const props = { selected: ["t2", "t3"], onSelectionChange };
    const screen = await render(<Selecting {...props} />);
    await userEvent.click(query(".tl-data-table__sort"));
    // The app's server sends the rows in a new order, and the table reloads. Otter Bend has moved to
    // another page: it isn't counted, but it isn't trimmed either.
    await screen.rerender(<Selecting {...props} loading />);
    await screen.rerender(<Selecting {...props} rows={TRAILS.toReversed().slice(1)} />);
    expect(selectedKeys()).toEqual(["t2"]);
    expect(barCount()).toBe("1 selected");
    await screen.rerender(<Selecting {...props} rows={TRAILS.toReversed()} />);
    expect(selectedKeys()).toEqual(["t3", "t2"]);
    expect(onSelectionChange).not.toHaveBeenCalled();
  });

  it("loading more keeps it", async () => {
    const more: Trail[] = TRAILS.map((trail) => ({ ...trail, id: `${trail.id}b` }));
    const screen = await render(<Selecting footer="scroll" total={6} />);
    await userEvent.click(selectAllBox());
    await screen.rerender(<Selecting footer="scroll" total={6} rows={[...TRAILS, ...more]} />);
    expect(selectedKeys()).toEqual(["t1", "t2", "t3"]);
    expect(barCount()).toBe("3 selected");
    expect(selectAllBox().indeterminate).toBe(true);
    await userEvent.click(checkbox("Select Lantern Ridge"));
    expect(barCount()).toBe("2 selected");
  });

  it("a new search keeps only rows still shown", async () => {
    const onSelectionChange = vi.fn<OnSelection>();
    await render(<Searching onSelectionChange={onSelectionChange} />);
    await userEvent.click(selectAllBox());
    // Cedar Hollow and Otter Bend have an "o"; Lantern Ridge doesn't.
    await searchFor("o");
    await vi.waitFor(() => expect(rowsOf()).toHaveLength(2));
    expect(selectedKeys()).toEqual(["t1", "t3"]);
    expect(barCount()).toBe("2 selected");
    expect(onSelectionChange.mock.calls.at(-1)).toEqual([["t1", "t3"]]);
    // Lantern Ridge doesn't come back selected.
    await searchFor("");
    await vi.waitFor(() => expect(rowsOf()).toHaveLength(3));
    expect(selectedKeys()).toEqual(["t1", "t3"]);
  });

  it("a search from page 3 trims instead of clearing", async () => {
    const onSelectionChange = vi.fn<OnSelection>();
    const onPageChange = vi.fn<(page: number) => void>();
    await render(
      <Searching
        footer="pager"
        total={30}
        defaultPage={3}
        onPageChange={onPageChange}
        onSelectionChange={onSelectionChange}
      />,
    );
    await userEvent.click(checkbox("Select Cedar Hollow"));
    await userEvent.click(checkbox("Select Lantern Ridge"));
    await searchFor("o");
    await vi.waitFor(() => expect(rowsOf()).toHaveLength(2));
    expect(onPageChange.mock.calls).toEqual([[1]]);
    expect(selectedKeys()).toEqual(["t1"]);
    expect(onSelectionChange.mock.calls).toEqual([[["t1"]], [["t1", "t2"]], [["t1"]]]);
  });

  it("No results keeps it, turns off actions, and the round trip keeps the rows that return", async () => {
    const onEdit = vi.fn<OnAction>();
    await render(<Searching selectionActions={actionsWith(onEdit)} />);
    await userEvent.click(checkbox("Select Cedar Hollow"));
    await userEvent.click(checkbox("Select Lantern Ridge"));
    await searchFor("zzz");
    await vi.waitFor(() => expect(document.querySelector(".tl-data-table__state")).not.toBeNull());
    expect(barCount()).toBe("2 selected");
    expect(barButton("Edit").getAttribute("aria-disabled")).toBe("true");
    expect(barButton("Delete").getAttribute("aria-disabled")).toBe("true");
    expect(barButton("Clear selection").hasAttribute("aria-disabled")).toBe(false);
    // Playwright waits for a control with aria-disabled to be enabled: press it anyway.
    await userEvent.click(barButton("Edit"), { force: true });
    expect(onEdit).not.toHaveBeenCalled();
    // Back to every trail: both come back selected.
    await searchFor("");
    await vi.waitFor(() => expect(rowsOf()).toHaveLength(3));
    expect(selectedKeys()).toEqual(["t1", "t2"]);
    expect(barButton("Edit").hasAttribute("aria-disabled")).toBe(false);
    await userEvent.click(barButton("Edit"));
    expect(onEdit.mock.calls.map(([rows]) => rows.map((row) => row.id))).toEqual([["t1", "t2"]]);
  });

  it("Try again, No data and Error clear it", async () => {
    const onSelectionChange = vi.fn<OnSelection>();
    const props = { onSelectionChange, onRetry: () => {} };
    const error = { title: "Couldn't load trails", retryLabel: "Try again" };
    const screen = await render(<Selecting {...props} />);
    await userEvent.click(checkbox("Select Cedar Hollow"));
    await screen.rerender(<Selecting {...props} error={error} />);
    expect(onSelectionChange.mock.calls.at(-1)).toEqual([[]]);
    // Try again: placeholders, then the rows, with nothing selected.
    await screen.rerender(<Selecting {...props} error={error} loading />);
    await screen.rerender(<Selecting {...props} />);
    expect(selectedKeys()).toEqual([]);
    expect(bar()).toBeNull();
    await userEvent.click(checkbox("Select Otter Bend"));
    await screen.rerender(<Selecting {...props} rows={[]} />);
    expect(onSelectionChange.mock.calls.at(-1)).toEqual([[]]);
    await screen.rerender(<Selecting {...props} />);
    expect(selectedKeys()).toEqual([]);
  });

  it("the first load clears a controlled selection", async () => {
    const onSelectionChange = vi.fn<OnSelection>();
    await render(
      <Selecting rows={[]} loading selected={["t1"]} onSelectionChange={onSelectionChange} />,
    );
    expect(onSelectionChange.mock.calls).toEqual([[[]]]);
  });

  it("a page or page size change clears it", async () => {
    const onSelectionChange = vi.fn<OnSelection>();
    const props = { footer: "pager" as const, total: 30, onSelectionChange };
    const screen = await render(<Selecting {...props} />);
    await userEvent.click(checkbox("Select Cedar Hollow"));
    await userEvent.click(button("Next page"));
    expect(onSelectionChange.mock.calls.at(-1)).toEqual([[]]);
    expect(selectedKeys()).toEqual([]);
    await userEvent.click(checkbox("Select Otter Bend"));
    await userEvent.click(sizeButton());
    await userEvent.click(page.getByRole("menuitemradio", { name: "20" }));
    expect(selectedKeys()).toEqual([]);
    // A page change from the app, such as Back.
    await screen.rerender(<Selecting {...props} page={2} />);
    await userEvent.click(checkbox("Select Otter Bend"));
    await screen.rerender(<Selecting {...props} page={1} />);
    expect(selectedKeys()).toEqual([]);
    expect(onSelectionChange.mock.calls.at(-1)).toEqual([[]]);
  });

  it("paused checkboxes do nothing", async () => {
    const onSelectionChange = vi.fn<OnSelection>();
    const screen = await render(<Selecting onSelectionChange={onSelectionChange} />);
    await userEvent.click(checkbox("Select Cedar Hollow"));
    await screen.rerender(<Selecting onSelectionChange={onSelectionChange} loading />);
    expect(checkbox("Select Lantern Ridge").getAttribute("aria-disabled")).toBe("true");
    expect(selectAllBox().getAttribute("aria-disabled")).toBe("true");
    await userEvent.click(checkbox("Select Lantern Ridge"), { force: true });
    await userEvent.click(selectAllBox(), { force: true });
    rowNamed("Otter Bend").focus();
    await userEvent.keyboard(" ");
    expect(selectedKeys()).toEqual(["t1"]);
    expect(checkbox("Select Lantern Ridge").checked).toBe(false);
    expect(onSelectionChange.mock.calls).toEqual([[["t1"]]]);
  });

  it("an action can't run during a reload", async () => {
    const onEdit = vi.fn<OnAction>();
    const onSelectionChange = vi.fn<OnSelection>();
    const props = { selectionActions: actionsWith(onEdit), onSelectionChange };
    const screen = await render(<Selecting {...props} />);
    await userEvent.click(checkbox("Select Cedar Hollow"));
    await screen.rerender(<Selecting {...props} loading />);
    expect(barButton("Edit").getAttribute("aria-disabled")).toBe("true");
    await userEvent.click(barButton("Edit"), { force: true });
    barButton("Edit").focus();
    await userEvent.keyboard("{Enter}");
    expect(onEdit).not.toHaveBeenCalled();
    // Clear still works.
    await userEvent.click(barButton("Clear selection"));
    expect(onSelectionChange.mock.calls.at(-1)).toEqual([[]]);
    expect(bar()).toBeNull();
  });

  it("follows a controlled selection", async () => {
    const onSelectionChange = vi.fn<OnSelection>();
    const screen = await render(
      <Selecting selected={["t2"]} onSelectionChange={onSelectionChange} />,
    );
    expect(selectedKeys()).toEqual(["t2"]);
    await userEvent.click(checkbox("Select Cedar Hollow"));
    expect(onSelectionChange.mock.calls).toEqual([[["t2", "t1"]]]);
    // Only what `selected` says shows.
    expect(selectedKeys()).toEqual(["t2"]);
    expect(checkbox("Select Cedar Hollow").checked).toBe(false);
    await screen.rerender(
      <Selecting selected={["t2", "t1"]} onSelectionChange={onSelectionChange} />,
    );
    expect(selectedKeys()).toEqual(["t1", "t2"]);
  });

  it("reports clearing and trimming to the app", async () => {
    await render(<KeepsSelection />);
    await userEvent.click(selectAllBox());
    await searchFor("o");
    await vi.waitFor(() => expect(rowsOf()).toHaveLength(2));
    await searchFor("");
    await vi.waitFor(() => expect(rowsOf()).toHaveLength(3));
    // The app's own selection was trimmed, so Lantern Ridge stays unselected.
    expect(selectedKeys()).toEqual(["t1", "t3"]);
  });

  it("announces the count, also after a trim or a clear", async () => {
    await render(<Searching />);
    expect(selectionSaid()).toBe("");
    await userEvent.click(checkbox("Select Cedar Hollow"));
    await vi.waitFor(() => expect(selectionSaid()).toBe("1 selected"));
    await userEvent.click(checkbox("Select Lantern Ridge"));
    await vi.waitFor(() => expect(selectionSaid()).toBe("2 selected"));
    await searchFor("o");
    await vi.waitFor(() => expect(selectionSaid()).toBe("1 selected"));
    await userEvent.click(barButton("Clear selection"));
    await vi.waitFor(() => expect(selectionSaid()).toBe("No rows selected"));
    // Outside the table, which is busy while it loads.
    expect(
      document.querySelector('.tl-data-table > [role="status"]:last-of-type')!.closest("table"),
    ).toBeNull();
  });

  // The bar's own buttons: see `ToolbarRow.browser.test.tsx`.
  it("has 44px checkboxes at 760px and narrower", async () => {
    await page.viewport(760, 800);
    await render(<Selecting />);
    await userEvent.click(checkbox("Select Cedar Hollow"));
    expect(sizeOf(labelOf(selectAllBox()))).toEqual([48, 44]);
    expect(sizeOf(labelOf(checkbox("Select Otter Bend")))[1]).toBeGreaterThanOrEqual(44);
    expect(sizeOf(labelOf(checkbox("Select Otter Bend")))[0]).toBe(48);
  });
});

/** The View button. */
const viewButton = (): HTMLElement => query(".tl-data-table__view .tl-button");
/** The View menu's list. */
const viewList = (): HTMLElement => query(".tl-data-table__view .tl-menu__list");
const viewOpen = (): boolean => viewList().matches(":popover-open");
/** A View menu item by its text. */
function viewItem(text: string): HTMLElement {
  const found = [...viewList().querySelectorAll<HTMLElement>(".tl-menu__item")].find(
    (item) => item.textContent.trim() === text,
  );
  if (found === undefined) {
    throw new Error(`no View item ${text}`);
  }
  return found;
}
async function openView(): Promise<void> {
  await userEvent.click(viewButton());
  await vi.waitFor(() => expect(viewOpen()).toBe(true));
  await focusInside(viewList);
}
/** The headings' text, in order, skipping the checkbox and ⋯ columns. */
const headingTexts = (): string[] =>
  [...document.querySelectorAll(".tl-data-table__label")].map((label) => label.textContent);
const KEY = "view-test";
const saved = (): unknown =>
  JSON.parse(localStorage.getItem(`tideline.data-table.${KEY}`) ?? "null");
type OnView = (view: DataTableView) => void;

describe("view", () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  it("shows a View menu with density and columns", async () => {
    await render(<Trails />);
    expect(viewButton().textContent).toBe("View");
    expect(query(".tl-icon", viewButton()).innerHTML).toBe(drawn("settings"));
    await openView();
    expect(viewList().getAttribute("aria-label")).toBe("View");
    const parts = [...viewList().children].map((part) =>
      part.getAttribute("role") === "separator"
        ? "—"
        : part.classList.contains("tl-menu__item")
          ? `${part.getAttribute("role")} ${part.textContent}${part.getAttribute("aria-disabled") === "true" ? " off" : ""}`
          : `${part.querySelector(".tl-menu__heading")?.textContent}: ${[
              ...part.querySelectorAll(".tl-menu__item"),
            ]
              .map(
                (item) =>
                  `${item.getAttribute("role")} ${item.textContent} ${item.getAttribute("aria-checked")}${item.getAttribute("aria-disabled") === "true" ? " off" : ""}`,
              )
              .join(", ")}`,
    );
    expect(parts).toEqual([
      "Row density: menuitemradio Comfortable true, menuitemradio Compact false",
      "—",
      "menuitem Reset column widths off",
      "—",
      "Show columns: menuitemcheckbox Trail true off, menuitemcheckbox Region true, menuitemcheckbox Last report true, menuitemcheckbox Distance true",
    ]);
  });

  it("puts View at the end of the strip, level with search", async () => {
    const screen = await render(
      <div style={{ inlineSize: "640px" }}>
        <Selecting searchLabel="Search trails" selectionActions={WORDY} selected={["t1"]} />
      </div>,
    );
    /** The strip's edges inside its 1px edge and 8px padding. */
    const inside = (): { left: number; right: number } => {
      const box = query(".tl-data-table__toolbar").getBoundingClientRect();
      return { left: box.left + 9, right: box.right - 9 };
    };
    const view = viewButton().getBoundingClientRect();
    const search = query(".tl-data-table__tools > .tl-input-group").getBoundingClientRect();
    expect([view.right, view.top]).toEqual([inside().right, search.top]);
    expect(bar()!.getBoundingClientRect().right).toBeLessThanOrEqual(view.left - 8);
    // At the left in right-to-left text.
    await screen.rerender(
      <div dir="rtl" style={{ inlineSize: "640px" }}>
        <Selecting searchLabel="Search trails" selectionActions={WORDY} selected={["t1"]} />
      </div>,
    );
    expect(viewButton().getBoundingClientRect().left).toBe(inside().left);
    // With nothing else in the strip, it still shows at the end.
    await screen.rerender(<Trails />);
    expect(viewButton().getBoundingClientRect().right).toBe(inside().right);
  });

  it("leaves View out with viewMenu false", async () => {
    await render(<Trails viewMenu={false} searchLabel="Search trails" />);
    expect(document.querySelector(".tl-data-table__view")).toBeNull();
    expect(searchField()).not.toBeNull();
  });

  it("takes the app's words", async () => {
    await render(
      <Trails
        viewText={{
          view: "Layout",
          density: "Rows",
          comfortable: "Roomy",
          compact: "Dense",
          columns: "Columns",
          reset: "Even widths",
          resize: (label) => `Width of ${label}`,
        }}
      />,
    );
    expect(viewButton().textContent).toBe("Layout");
    expect(query(".tl-data-table__resize").getAttribute("aria-label")).toBe("Width of Trail");
    await openView();
    expect(viewList().getAttribute("aria-label")).toBe("Layout");
    expect(
      [...viewList().querySelectorAll(".tl-menu__heading, .tl-menu__item")]
        .slice(0, 5)
        .map((each) => each.textContent),
    ).toEqual(["Rows", "Roomy", "Dense", "Even widths", "Columns"]);
  });

  it("hides and shows a column", async () => {
    const screen = await render(<Trails />);
    await openView();
    await userEvent.click(viewItem("Region"));
    expect(headingTexts()).toEqual(["Trail", "Last report", "Distance"]);
    expect(rowsOf()[0]!.cells).toHaveLength(3);
    expect(viewOpen()).toBe(true);
    expect(viewItem("Region").getAttribute("aria-checked")).toBe("false");
    // Space keeps it open too.
    viewItem("Distance").focus();
    await userEvent.keyboard(" ");
    expect(headingTexts()).toEqual(["Trail", "Last report"]);
    expect(viewOpen()).toBe(true);
    await userEvent.click(viewItem("Region"));
    expect(headingTexts()).toEqual(["Trail", "Region", "Last report"]);
    await userEvent.keyboard("{Escape}");
    // Placeholders draw only the shown columns too.
    await screen.rerender(<Trails rows={[]} loading />);
    expect(query(".tl-data-table__placeholder").children).toHaveLength(3);
    expect(document.querySelectorAll("col")).toHaveLength(3);
  });

  it("Enter on a column item closes the menu", async () => {
    await render(<Trails />);
    await openView();
    viewItem("Region").focus();
    await userEvent.keyboard("{Enter}");
    expect(headingTexts()).toEqual(["Trail", "Last report", "Distance"]);
    expect(viewOpen()).toBe(false);
    expect(document.activeElement).toBe(viewButton());
  });

  it("keeps the first column", async () => {
    const onViewChange = vi.fn<OnView>();
    await render(<Trails view={{ hidden: ["trail", "region"] }} onViewChange={onViewChange} />);
    expect(headingTexts()).toEqual(["Trail", "Last report", "Distance"]);
    await openView();
    // Playwright waits for an aria-disabled item to be enabled: force the click.
    await userEvent.click(viewItem("Trail"), { force: true });
    expect(onViewChange).not.toHaveBeenCalled();
    expect(viewItem("Trail").getAttribute("aria-checked")).toBe("true");
  });

  it("hiding a filtered column turns its filter off", async () => {
    const onFiltersChange = vi.fn<(filters: DataTableFilters) => void>();
    await render(
      <Trails
        defaultFilters={{ distance: { min: 2 }, trail: { contains: "o" } }}
        onFiltersChange={onFiltersChange}
      />,
    );
    expect(filterButton("Distance").hasAttribute("data-on")).toBe(true);
    expect(onFiltersChange).not.toHaveBeenCalled();
    await openView();
    await userEvent.click(viewItem("Distance"));
    expect(onFiltersChange.mock.calls).toEqual([[{ trail: { contains: "o" } }]]);
    // Shown again, it has no filter on.
    await userEvent.click(viewItem("Distance"));
    await userEvent.keyboard("{Escape}");
    expect(filterButton("Distance").hasAttribute("data-on")).toBe(false);
  });

  it("a saved or passed hidden column drops its filter", async () => {
    localStorage.setItem(`tideline.data-table.${KEY}`, JSON.stringify({ hidden: ["region"] }));
    const fromStorage = vi.fn<(filters: DataTableFilters) => void>();
    const first = await render(
      <Trails
        settingsKey={KEY}
        defaultFilters={{ region: { values: ["Foothills"] } }}
        onFiltersChange={fromStorage}
      />,
    );
    expect(fromStorage.mock.calls).toEqual([[{}]]);
    await first.unmount();
    // An app that keeps the filters and doesn't drop it is told once, not on every render.
    const fromApp = vi.fn<(filters: DataTableFilters) => void>();
    const filters = { region: { values: ["Foothills"] } };
    const screen = await render(
      <Trails view={{ hidden: ["region"] }} filters={filters} onFiltersChange={fromApp} />,
    );
    await screen.rerender(
      <Trails view={{ hidden: ["region"] }} filters={filters} onFiltersChange={fromApp} />,
    );
    expect(fromApp.mock.calls).toEqual([[{}]]);
  });

  it("states span the shown columns", async () => {
    const screen = await render(<Trails rows={[]} view={{ hidden: ["region", "report"] }} />);
    expect(query(".tl-data-table__state-cell").getAttribute("colspan")).toBe("2");
    await screen.rerender(
      <Trails
        rows={[]}
        view={{ hidden: ["region"] }}
        error={{ title: "Couldn't load trails", retryLabel: "Try again" }}
      />,
    );
    expect(query(".tl-data-table__state-cell").getAttribute("colspan")).toBe("3");
  });

  it("a long column list scrolls on its own", async () => {
    const many: DataTableColumn<Trail>[] = Array.from({ length: 12 }, (_, at) => ({
      key: at === 0 ? "trail" : `extra${at}`,
      label: at === 0 ? "Trail" : `Column ${at}`,
    }));
    await render(<Trails columns={many} />);
    await openView();
    const list = viewList();
    const columnsPart = query(".tl-menu__group:last-child", list);
    const listBox = list.getBoundingClientRect();
    // Just under half the 800px screen, the menu's limit.
    expect(listBox.height).toBeLessThan(400);
    expect(list.scrollHeight).toBeLessThanOrEqual(list.clientHeight + 1);
    expect(columnsPart.scrollHeight).toBeGreaterThan(columnsPart.clientHeight);
    const density = viewItem("Compact").getBoundingClientRect();
    expect(density.bottom).toBeLessThanOrEqual(listBox.bottom);
    await userEvent.keyboard("{End}");
    const last = viewItem("Column 11");
    expect(document.activeElement).toBe(last);
    const box = columnsPart.getBoundingClientRect();
    // WebKit scrolls to it a moment after the key.
    await expect
      .poll(() => last.getBoundingClientRect().bottom)
      .toBeLessThanOrEqual(box.bottom + 1);
    expect(viewItem("Comfortable").getBoundingClientRect().top).toBeGreaterThanOrEqual(listBox.top);
  });

  // Desktop sizes: on a phone, Compact rows keep 44px (tested below).
  it.skipIf(isIphone)("compact rows are shorter with smaller text", async () => {
    await render(<Trails rowActions={[{ label: "Rename", onSelect: () => {} }]} />);
    const heading = query("th").getBoundingClientRect().height;
    expect(rowsOf()[0]!.getBoundingClientRect().height).toBe(44);
    expect(getComputedStyle(query(".tl-data-table__cell")).fontSize).toBe("14px");
    await openView();
    await userEvent.click(viewItem("Compact"));
    expect(viewOpen()).toBe(false);
    expect(document.activeElement).toBe(viewButton());
    expect(rowsOf()[0]!.getBoundingClientRect().height).toBe(34);
    expect(getComputedStyle(query(".tl-data-table__cell")).fontSize).toBe("13px");
    expect(query("th").getBoundingClientRect().height).toBe(heading);
  });

  it("keeps 44px tap areas in compact rows at 760px and narrower", async () => {
    await page.viewport(760, 800);
    const screen = await render(
      <Selecting
        defaultView={{ density: "compact" }}
        rowActions={[{ label: "Rename", onSelect: () => {} }]}
        rowHref={(row) => `#${row.id}`}
      />,
    );
    expect(getComputedStyle(query(".tl-data-table__cell")).fontSize).toBe("13px");
    expect(rowsOf()[0]!.getBoundingClientRect().height).toBeGreaterThanOrEqual(44);
    expect(sizeOf(labelOf(checkbox("Select Cedar Hollow")))[1]).toBe(44);
    expect(query(".tl-data-table__actions .tl-button").getBoundingClientRect().height).toBe(44);
    expect(viewButton().getBoundingClientRect().height).toBe(44);
    await screen.unmount();
    // A row with no checkbox or ⋯ button stays as tall, so it's easy to tap.
    await render(<Trails defaultView={{ density: "compact" }} onRowOpen={() => {}} />);
    expect(rowsOf()[0]!.getBoundingClientRect().height).toBe(44);
  });

  it.skipIf(!hasTouch)("keeps 44px tap areas in compact rows on a touch screen", async () => {
    await setTouch(true);
    await render(<Selecting defaultView={{ density: "compact" }} />);
    expect(rowsOf()[0]!.getBoundingClientRect().height).toBeGreaterThanOrEqual(44);
    expect(sizeOf(labelOf(checkbox("Select Cedar Hollow")))[1]).toBe(44);
    expect(viewButton().getBoundingClientRect().height).toBe(44);
  });

  it("resets column widths", async () => {
    await page.viewport(1000, 800);
    await render(<Trails settingsKey={KEY} defaultView={{ density: "compact" }} />);
    const start = columnWidths();
    await nudge("Region", "ArrowRight", 4);
    expect(fillerOf()).not.toBeNull();
    await openView();
    await userEvent.click(viewItem("Reset column widths"));
    expect(viewOpen()).toBe(false);
    expect(document.activeElement).toBe(viewButton());
    expect(columnWidths()).toEqual(start);
    expect(fillerOf()).toBeNull();
    // Only the widths go.
    expect(saved()).toEqual({ density: "compact" });
  });

  it("Reset is off with nothing to reset", async () => {
    const onViewChange = vi.fn<OnView>();
    await render(<Trails onViewChange={onViewChange} view={{ widths: { nowhere: 200 } }} />);
    await openView();
    const reset = viewItem("Reset column widths");
    expect(reset.getAttribute("aria-disabled")).toBe("true");
    expect(query(".tl-icon", reset).innerHTML).toBe(drawn("width"));
    // Playwright waits for an aria-disabled item to be enabled: force the click.
    await userEvent.click(reset, { force: true });
    expect(onViewChange).not.toHaveBeenCalled();
  });

  it("saves and restores settings under its key", async () => {
    const first = await render(<Trails settingsKey={KEY} />);
    await openView();
    await userEvent.click(viewItem("Region"));
    await userEvent.click(viewItem("Compact"));
    expect(saved()).toEqual({ density: "compact", hidden: ["region"] });
    await first.unmount();
    // Drawn with the saved settings before the browser can paint the defaults.
    const host = document.createElement("div");
    document.body.append(host);
    const again = createRoot(host);
    flushSync(() => again.render(<Trails settingsKey={KEY} />));
    expect([headingTexts(), query(".tl-data-table").dataset["density"]]).toEqual([
      ["Trail", "Last report", "Distance"],
      "compact",
    ]);
    again.unmount();
    host.remove();
  });

  it("ignores bad or blocked storage", async () => {
    localStorage.setItem(`tideline.data-table.${KEY}`, "{not json");
    const first = await render(<Trails settingsKey={KEY} />);
    expect(headingTexts()).toEqual(["Trail", "Region", "Last report", "Distance"]);
    await first.unmount();
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("blocked");
    });
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("blocked");
    });
    await render(<Trails settingsKey={KEY} />);
    await openView();
    await userEvent.click(viewItem("Compact"));
    // Kept for this visit.
    expect(query(".tl-data-table").dataset["density"]).toBe("compact");
  });

  it("an unknown density counts as Comfortable", async () => {
    localStorage.setItem(
      `tideline.data-table.${KEY}`,
      JSON.stringify({ density: "tiny", hidden: ["nowhere", 5, "distance"] }),
    );
    await render(<Trails settingsKey={KEY} />);
    expect(query(".tl-data-table").dataset["density"]).toBeUndefined();
    expect(headingTexts()).toEqual(["Trail", "Region", "Last report"]);
    await openView();
    expect(viewItem("Comfortable").getAttribute("aria-checked")).toBe("true");
  });

  it("a new key loads its own settings", async () => {
    localStorage.setItem("tideline.data-table.one", JSON.stringify({ hidden: ["region"] }));
    localStorage.setItem("tideline.data-table.two", JSON.stringify({ density: "compact" }));
    const screen = await render(<Trails settingsKey="one" />);
    expect(headingTexts()).toEqual(["Trail", "Last report", "Distance"]);
    await screen.rerender(<Trails settingsKey="two" />);
    expect(headingTexts()).toEqual(["Trail", "Region", "Last report", "Distance"]);
    expect(query(".tl-data-table").dataset["density"]).toBe("compact");
  });

  it("saves nothing without a key", async () => {
    const write = vi.spyOn(Storage.prototype, "setItem");
    await render(<Trails />);
    await openView();
    await userEvent.click(viewItem("Compact"));
    expect(write).not.toHaveBeenCalled();
  });

  it("follows a controlled view", async () => {
    localStorage.setItem(`tideline.data-table.${KEY}`, JSON.stringify({ hidden: ["distance"] }));
    const write = vi.spyOn(Storage.prototype, "setItem");
    const onViewChange = vi.fn<OnView>();
    await render(
      <Trails settingsKey={KEY} view={{ density: "compact" }} onViewChange={onViewChange} />,
    );
    // Storage isn't read: Distance shows.
    expect(headingTexts()).toEqual(["Trail", "Region", "Last report", "Distance"]);
    await openView();
    await userEvent.click(viewItem("Region"));
    expect(onViewChange.mock.lastCall).toEqual([{ density: "compact", hidden: ["region"] }]);
    // Only what `view` says shows.
    expect(headingTexts()).toEqual(["Trail", "Region", "Last report", "Distance"]);
    await userEvent.keyboard("{Escape}");
    await openView();
    await userEvent.click(viewItem("Comfortable"));
    expect(onViewChange.mock.lastCall).toEqual([{ density: "comfortable" }]);
    expect(query(".tl-data-table").dataset["density"]).toBe("compact");
    expect(write).not.toHaveBeenCalled();
  });

  it("starts from defaultView", async () => {
    localStorage.setItem("tideline.data-table.other", JSON.stringify({ hidden: ["distance"] }));
    const first = await render(<Trails defaultView={{ density: "compact", hidden: ["region"] }} />);
    expect(headingTexts()).toEqual(["Trail", "Last report", "Distance"]);
    expect(query(".tl-data-table").dataset["density"]).toBe("compact");
    await first.unmount();
    // What's saved wins over it.
    await render(<Trails settingsKey="other" defaultView={{ hidden: ["region"] }} />);
    expect(headingTexts()).toEqual(["Trail", "Region", "Last report"]);
  });

  it("reports changes it keeps itself", async () => {
    const onViewChange = vi.fn<OnView>();
    await render(<Trails onViewChange={onViewChange} />);
    await openView();
    await userEvent.click(viewItem("Compact"));
    await openView();
    await userEvent.click(viewItem("Region"));
    expect(onViewChange.mock.calls).toEqual([
      [{ density: "compact" }],
      [{ density: "compact", hidden: ["region"] }],
    ]);
    expect(headingTexts()).toEqual(["Trail", "Last report", "Distance"]);
  });
});

/** A column's resize handle, by its label. */
const handleOf = (label: string): HTMLElement =>
  query(`[role="separator"][aria-label="Resize ${label} column"]`);
/** A column's heading cell, by its label. */
const headingOf = (label: string): HTMLTableCellElement => {
  const heading = handleOf(label).closest("th");
  if (heading === null) {
    throw new Error(`no heading ${label}`);
  }
  return heading;
};
const widthOf = (element: Element): number => Math.round(element.getBoundingClientRect().width);
/** The data columns' widths, in order. */
const columnWidths = (): number[] =>
  [...document.querySelectorAll(".tl-data-table__resize")].map((handle) =>
    widthOf(handle.closest("th")!),
  );
const fillerOf = (): HTMLElement | null => document.querySelector("thead .tl-data-table__filler");

/**
 * Presses a column's handle and drags it sideways with the real mouse.
 *
 * @param label - The column's label.
 * @param by - How far to move, in px: positive is to the right.
 * @param lift - Whether to let go at the end.
 */
async function drag(label: string, by: number, lift = true): Promise<void> {
  const box = handleOf(label).getBoundingClientRect();
  const x = box.left + box.width / 2;
  const y = box.top + box.height / 2;
  await commands.moveMouse(x, y);
  await commands.pressMouse();
  await commands.glideMouse(x + by, y);
  if (lift) {
    await commands.liftMouse();
  }
}

/** Resizes a column with an arrow key, pressed this many times. */
async function nudge(label: string, key: "ArrowLeft" | "ArrowRight", times: number): Promise<void> {
  handleOf(label).focus();
  await userEvent.keyboard(`{${key}}`.repeat(times));
}

/** An iPhone has no mouse, and a touch never drags a column's edge (D-367). */
const dragsByMouse = !isIphone;

/**
 * Trails whose columns are too wide for a 640px box, so it scrolls sideways; a narrower box would
 * stack its rows (D-379).
 */
const WIDE: DataTableColumn<Trail>[] = [
  { ...COLUMNS[0]!, width: 120 },
  { ...COLUMNS[1]!, width: 300 },
  { ...COLUMNS[2]!, width: 300 },
  { ...COLUMNS[3]!, width: 300 },
];

/** Whether each row's first cell is cut off. */
const cutOff = (): boolean[] =>
  rowsOf().map((row) => {
    const text = row.cells[0]!.firstElementChild!;
    return text.scrollWidth > text.clientWidth;
  });

/** The sample trails in a box this wide. */
const InABox = ({ width }: { width: number }): React.ReactNode => (
  <div style={{ inlineSize: width }}>
    <Trails />
  </div>
);

describe("resizing", () => {
  beforeEach(async () => {
    localStorage.clear();
    await page.viewport(1000, 800);
  });
  afterEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  it.skipIf(!dragsByMouse)("drags a column wider and narrower", async () => {
    await render(<Trails />);
    const start = widthOf(headingOf("Region"));
    await drag("Region", 60);
    expect(widthOf(headingOf("Region"))).toBe(start + 60);
    await drag("Region", -100);
    expect(widthOf(headingOf("Region"))).toBe(start - 40);
  });

  it.skipIf(!dragsByMouse)("keeps other columns as they were", async () => {
    await render(<Trails />);
    const [trail, , report, distance] = columnWidths();
    expect(fillerOf()).toBeNull();
    await drag("Region", -60);
    const after = columnWidths();
    expect([after[0], after[2], after[3]]).toEqual([trail, report, distance]);
  });

  it.skipIf(!dragsByMouse)("stops at the least and most width", async () => {
    await page.viewport(1400, 800);
    await render(
      <div style={{ inlineSize: "640px" }}>
        <Trails />
      </div>,
    );
    await drag("Region", -300);
    expect(widthOf(headingOf("Region"))).toBe(80);
    await drag("Trail", -300);
    expect(widthOf(headingOf("Trail"))).toBe(120);
    await drag("Region", 1000);
    expect(widthOf(headingOf("Region"))).toBe(960);
  });

  it("fills the rest after a resize", async () => {
    await render(<Trails rowActions={[{ label: "Rename", onSelect: () => {} }]} />);
    await nudge("Region", "ArrowLeft", 5);
    const filler = fillerOf()!;
    expect(filler.getAttribute("aria-hidden")).toBe("true");
    const box = query(".tl-data-table__scroll");
    expect(query(".tl-data-table__table").getBoundingClientRect().width).toBe(box.clientWidth);
    // Every row has one, with the row's line, and the table doesn't scroll sideways.
    expect(rowsOf().every((row) => row.lastElementChild?.matches(".tl-data-table__filler"))).toBe(
      true,
    );
    expect(getComputedStyle(rowsOf()[0]!.lastElementChild!).borderBottomWidth).toBe("1px");
    expect(box.scrollWidth).toBe(box.clientWidth);
    // Wider than the box, the table scrolls and the filler takes nothing.
    await nudge("Region", "ArrowRight", 45);
    expect(box.scrollWidth).toBeGreaterThan(box.clientWidth);
    expect(widthOf(filler)).toBe(0);
  });

  it.skipIf(!dragsByMouse)("mirrors the drag in right-to-left text", async () => {
    await render(
      <div dir="rtl">
        <Trails />
      </div>,
    );
    const start = widthOf(headingOf("Region"));
    await drag("Region", -50);
    expect(widthOf(headingOf("Region"))).toBe(start + 50);
  });

  it.skipIf(!dragsByMouse)("a column shown again after a resize", async () => {
    await render(<Trails defaultView={{ hidden: ["distance"] }} />);
    // Room for the column that comes back.
    await drag("Region", -150);
    const before = columnWidths();
    const filler = widthOf(fillerOf()!);
    await openView();
    await userEvent.click(viewItem("Distance"));
    await userEvent.keyboard("{Escape}");
    expect(columnWidths()).toEqual([...before, 120]);
    expect(widthOf(fillerOf()!)).toBe(filler - 120);
  });

  it.skipIf(!dragsByMouse)("a cancelled drag puts the width back", async () => {
    const onViewChange = vi.fn<OnView>();
    await render(<Trails onViewChange={onViewChange} />);
    const start = widthOf(headingOf("Region"));
    await drag("Region", 50, false);
    // The last move may not be drawn yet while the button is still down.
    await vi.waitFor(() => expect(widthOf(headingOf("Region"))).toBe(start + 50));
    handleOf("Region").dispatchEvent(
      new PointerEvent("pointercancel", { bubbles: true, pointerId: 1 }),
    );
    await commands.liftMouse();
    await vi.waitFor(() => expect(widthOf(headingOf("Region"))).toBe(start));
    expect(fillerOf()).toBeNull();
    expect(onViewChange).not.toHaveBeenCalled();
  });

  it.skipIf(!dragsByMouse)("a drag whose pointer is taken away puts the width back", async () => {
    const onViewChange = vi.fn<OnView>();
    await render(<Trails onViewChange={onViewChange} />);
    const start = widthOf(headingOf("Region"));
    await drag("Region", 50, false);
    await vi.waitFor(() => expect(widthOf(headingOf("Region"))).toBe(start + 50));
    const handle = handleOf("Region");
    // Another pointer's moves and lift aren't this drag's.
    for (const type of ["pointermove", "pointerup"]) {
      handle.dispatchEvent(new PointerEvent(type, { bubbles: true, pointerId: 99, clientX: 0 }));
    }
    await settle();
    expect(widthOf(headingOf("Region"))).toBe(start + 50);
    handle.dispatchEvent(new PointerEvent("lostpointercapture", { bubbles: true, pointerId: 1 }));
    await vi.waitFor(() => expect(widthOf(headingOf("Region"))).toBe(start));
    await commands.liftMouse();
    expect(onViewChange).not.toHaveBeenCalled();
  });

  it.skipIf(!dragsByMouse)("a table that stacks in the middle of a drag drops it", async () => {
    const screen = await render(<InABox width={900} />);
    const start = columnWidths();
    await drag("Region", 50, false);
    await vi.waitFor(() => expect(columnWidths()).not.toEqual(start));
    await screen.rerender(<InABox width={400} />);
    await vi.waitFor(() => expect(rowsOf()).toHaveLength(0));
    await commands.liftMouse();
    await screen.rerender(<InABox width={900} />);
    await vi.waitFor(() => expect(columnWidths()).toEqual(start));
  });

  // On an iPhone a tap passes through the handle, which "no drag handle on a touch screen" covers.
  it.skipIf(!dragsByMouse)("the handle never sorts", async () => {
    const onSortChange = vi.fn<(sort: DataTableSort) => void>();
    const onViewChange = vi.fn<OnView>();
    await render(
      <Trails onSortChange={onSortChange} onFiltersChange={() => {}} onViewChange={onViewChange} />,
    );
    await userEvent.click(handleOf("Region"));
    // A click changes no width, so it fixes none either.
    expect(onViewChange).not.toHaveBeenCalled();
    expect(fillerOf()).toBeNull();
    await userEvent.dblClick(handleOf("Distance"));
    expect(onSortChange).not.toHaveBeenCalled();
    expect(document.querySelectorAll(":popover-open")).toHaveLength(0);
  });

  it("resizes with the arrow keys", async () => {
    const onViewChange = vi.fn<OnView>();
    await render(<Trails onViewChange={onViewChange} />);
    const start = widthOf(headingOf("Region"));
    handleOf("Region").focus();
    await userEvent.keyboard("{ArrowRight}");
    expect(widthOf(headingOf("Region"))).toBe(start + 16);
    await userEvent.keyboard("{ArrowLeft}{ArrowLeft}");
    expect(widthOf(headingOf("Region"))).toBe(start - 16);
    expect(onViewChange).toHaveBeenCalledTimes(3);
    expect(onViewChange.mock.lastCall?.[0].widths?.["region"]).toBe(start - 16);
  });

  it("swaps the arrows in right-to-left text", async () => {
    await render(
      <div dir="rtl">
        <Trails />
      </div>,
    );
    const start = widthOf(headingOf("Region"));
    handleOf("Region").focus();
    await userEvent.keyboard("{ArrowLeft}");
    expect(widthOf(headingOf("Region"))).toBe(start + 16);
    await userEvent.keyboard("{ArrowRight}{ArrowRight}");
    expect(widthOf(headingOf("Region"))).toBe(start - 16);
  });

  it("Enter and a double-click fit the content", async () => {
    await render(<Trails rows={LONG} columns={NARROW} onFiltersChange={() => {}} />);
    expect(cutOff()).toContain(true);
    handleOf("Trail").focus();
    await userEvent.keyboard("{Enter}");
    expect(cutOff()).toEqual([false, false, false]);
    // A column of short values fits its heading: the label, sort icon and filter button. With a
    // mouse, by a double-click; an iPhone has none (D-367).
    const before = widthOf(headingOf("Last report"));
    if (dragsByMouse) {
      await userEvent.dblClick(handleOf("Last report"));
    } else {
      handleOf("Last report").focus();
      await userEvent.keyboard("{Enter}");
    }
    const heading = headingOf("Last report");
    const label = query(".tl-data-table__label", heading);
    expect(label.scrollWidth).toBeLessThanOrEqual(label.clientWidth);
    // Its buttons fill it, with only the heading's padding to spare: 10px at each end, less the 6px
    // the sort button's fill reaches into the start. Buttons are 44px wide on touch screens, so no
    // fixed width.
    const sort = query(".tl-data-table__sort", heading).getBoundingClientRect();
    const filter = query(".tl-data-table__filter", heading).getBoundingClientRect();
    const spare = heading.getBoundingClientRect().width - (filter.right - sort.left);
    expect(spare).toBeGreaterThanOrEqual(0);
    expect(spare).toBeLessThanOrEqual(16);
    expect(widthOf(heading)).toBeLessThan(before);
  });

  it("names the handle with its width", async () => {
    const screen = await render(<Trails />);
    const handle = handleOf("Region");
    expect([
      handle.tabIndex,
      handle.getAttribute("aria-orientation"),
      handle.getAttribute("aria-valuenow"),
      handle.getAttribute("aria-valuemin"),
      handle.getAttribute("aria-valuemax"),
      handleOf("Trail").getAttribute("aria-valuemin"),
    ]).toEqual([0, "vertical", String(widthOf(headingOf("Region"))), "80", "960", "120"]);
    // The heading's name is its label alone.
    await expect
      .element(screen.getByRole("columnheader", { name: "Region", exact: true }))
      .toBeInTheDocument();
    handle.focus();
    await userEvent.keyboard("{ArrowRight}");
    expect(handle.getAttribute("aria-valuenow")).toBe(String(widthOf(headingOf("Region"))));
  });

  it("saves widths under its key and restores them", async () => {
    const first = await render(<Trails settingsKey={KEY} />);
    await nudge("Region", "ArrowRight", 2);
    const widths = columnWidths();
    expect(saved()).toEqual({
      widths: { trail: widths[0], region: widths[1], report: widths[2], distance: widths[3] },
    });
    await first.unmount();
    const host = document.createElement("div");
    document.body.append(host);
    const again = createRoot(host);
    flushSync(() => again.render(<Trails settingsKey={KEY} />));
    expect(columnWidths()).toEqual(widths);
    again.unmount();
    host.remove();
  });

  it.skipIf(!dragsByMouse)("reports a drag once on release", async () => {
    const onViewChange = vi.fn<OnView>();
    await render(<Trails onViewChange={onViewChange} />);
    const start = widthOf(headingOf("Distance"));
    await drag("Distance", -40, false);
    expect(onViewChange).not.toHaveBeenCalled();
    await commands.liftMouse();
    expect(onViewChange).toHaveBeenCalledTimes(1);
    expect(onViewChange.mock.lastCall?.[0].widths?.["distance"]).toBe(start - 40);
  });

  it("follows widths in a controlled view", async () => {
    const onViewChange = vi.fn<OnView>();
    await render(<Trails view={{ widths: { region: 300 } }} onViewChange={onViewChange} />);
    // The others take their width, else 120px, and the filler the rest.
    expect(columnWidths()).toEqual([120, 300, 120, 120]);
    expect(fillerOf()).not.toBeNull();
    await nudge("Region", "ArrowRight", 1);
    expect(onViewChange.mock.lastCall).toEqual([
      { widths: { region: 316, trail: 120, report: 120, distance: 120 } },
    ]);
    // Only what `view` says shows.
    expect(columnWidths()).toEqual([120, 300, 120, 120]);
  });

  it("ignores bad saved widths", async () => {
    localStorage.setItem(
      `tideline.data-table.${KEY}`,
      JSON.stringify({
        widths: { region: "wide", nowhere: 300, distance: 5, report: 5000, trail: null },
      }),
    );
    const first = await render(<Trails settingsKey={KEY} />);
    expect(columnWidths()).toEqual([120, 120, 960, 80]);
    // The next save keeps only the table's own columns.
    await nudge("Region", "ArrowRight", 1);
    expect(saved()).toEqual({ widths: { trail: 120, region: 136, report: 960, distance: 80 } });
    await first.unmount();
    // Settings saved before widths were.
    localStorage.setItem(`tideline.data-table.${KEY}`, JSON.stringify({ density: "compact" }));
    await render(<Trails settingsKey={KEY} />);
    expect(query(".tl-data-table").dataset["density"]).toBe("compact");
    expect(fillerOf()).toBeNull();
  });

  it("keeps a hidden column's width", async () => {
    await render(<Trails settingsKey={KEY} />);
    await nudge("Distance", "ArrowLeft", 3);
    const distance = widthOf(headingOf("Distance"));
    await openView();
    await userEvent.click(viewItem("Distance"));
    expect(saved()).toMatchObject({ hidden: ["distance"], widths: { distance } });
    await userEvent.click(viewItem("Distance"));
    await userEvent.keyboard("{Escape}");
    expect(widthOf(headingOf("Distance"))).toBe(distance);
  });

  it.skipIf(!hasTouch)("no drag handle on a touch screen", async () => {
    await setTouch(true);
    await render(<Trails />);
    const handle = handleOf("Region");
    expect(getComputedStyle(handle).pointerEvents).toBe("none");
    expect(getComputedStyle(handle, "::after").opacity).toBe("0");
    // A touch on the edge changes nothing.
    const start = widthOf(headingOf("Region"));
    const box = handle.getBoundingClientRect();
    await commands.touch(box.left + box.width / 2, box.top + box.height / 2, 100);
    expect(widthOf(headingOf("Region"))).toBe(start);
  });

  it.skipIf(!hasTouch)("a keyboard still resizes on a touch screen", async () => {
    await setTouch(true);
    await render(between());
    const start = widthOf(headingOf("Region"));
    query("button").focus();
    // View, Trail's sort button and handle, then Region's.
    await userEvent.keyboard("{Tab}".repeat(5));
    expect(document.activeElement).toBe(handleOf("Region"));
    expect(getComputedStyle(handleOf("Region"), "::after").opacity).toBe("1");
    await userEvent.keyboard("{ArrowRight}");
    expect(widthOf(headingOf("Region"))).toBe(start + 16);
  });

  it.skipIf(!dragsByMouse)("a narrow window with a mouse keeps the handle", async () => {
    await page.viewport(760, 800);
    await render(<Trails />);
    expect(getComputedStyle(handleOf("Region")).pointerEvents).toBe("auto");
    const start = widthOf(headingOf("Region"));
    await drag("Region", 30);
    expect(widthOf(headingOf("Region"))).toBe(start + 30);
  });
});

/** How far an element is from the box's start edge. */
const fromStart = (element: Element): number =>
  Math.round(
    element.getBoundingClientRect().left -
      boxOf().getBoundingClientRect().left -
      boxOf().clientLeft,
  );
const firstCell = (): HTMLTableCellElement => rowsOf()[0]!.cells[1]!;
/** A cell's painted fill, with the row's fill a pinned cell paints over the card. */
const fillOf = (cell: Element): Rgb => {
  const image = getComputedStyle(cell).backgroundImage;
  // The gradient's first color: everything up to its first comma outside parentheses.
  let depth = 0;
  let over = "";
  for (const character of image.replace(/^linear-gradient\(/, "")) {
    depth += character === "(" ? 1 : character === ")" ? -1 : 0;
    if ((character === "," && depth === 0) || depth < 0) {
      break;
    }
    over += character;
  }
  return composite([
    `rgb(${paintedBackground(cell).join(" ")})`,
    image === "none" ? "transparent" : over,
  ]);
};
/** What's on top at an element's start, halfway down. */
const topOf = (element: Element): Element | null => {
  const box = element.getBoundingClientRect();
  return document.elementFromPoint(box.left + 4, box.top + box.height / 2);
};

/** A row's checkbox, first and third cells' fills. */
const fills = (row: HTMLTableRowElement): [Rgb, Rgb, Rgb] => [
  fillOf(row.cells[0]!),
  fillOf(row.cells[1]!),
  fillOf(row.cells[3]!),
];

/** A row's ring on its two pinned cells' overlays, then its own outline's color. */
const ringOf = (row: HTMLTableRowElement): string[] => {
  const start = getComputedStyle(row.cells[0]!, "::before");
  const first = getComputedStyle(row.cells[1]!, "::before");
  return [
    start.borderTopWidth,
    start.borderLeftWidth,
    start.borderTopColor,
    first.borderTopWidth,
    first.borderLeftWidth,
    getComputedStyle(row).outlineColor,
  ];
};

describe("pinned columns", () => {
  it("pins the checkbox and first column", async () => {
    await render(
      <div style={{ inlineSize: "640px" }}>
        <Selecting columns={WIDE} />
      </div>,
    );
    const row = rowsOf()[0]!;
    const second = row.cells[2]!;
    const secondAt = fromStart(second);
    boxOf().scrollLeft = 200;
    await vi.waitFor(() => expect(fromStart(second)).toBe(secondAt - 200));
    expect([fromStart(row.cells[0]!), fromStart(firstCell())]).toEqual([0, 48]);
    expect(fromStart(query("th[data-type='select']"))).toBe(0);
    expect(fromStart(headingOf("Trail"))).toBe(48);
    // A line marks the pinned area's end while the table scrolls sideways.
    expect(getComputedStyle(firstCell(), "::after").borderInlineEndWidth).toBe("1px");
    expect(getComputedStyle(row.cells[0]!, "::after").content).toBe("none");
  });

  it("keeps the first column next to the checkboxes at any text size", async () => {
    root.style.fontSize = "20px";
    try {
      await render(
        <div style={{ inlineSize: "640px" }}>
          <Selecting columns={WIDE} />
        </div>,
      );
      boxOf().scrollLeft = 200;
      await vi.waitFor(() => expect(fromStart(firstCell())).toBe(48));
      expect(widthOf(rowsOf()[0]!.cells[0]!)).toBe(48);
    } finally {
      root.style.removeProperty("font-size");
    }
  });

  it("pins the first column alone without checkboxes", async () => {
    await render(
      <div style={{ inlineSize: "640px" }}>
        <Trails columns={WIDE} />
      </div>,
    );
    boxOf().scrollLeft = 200;
    await vi.waitFor(() => expect(fromStart(rowsOf()[0]!.cells[0]!)).toBe(0));
    expect(fromStart(rowsOf()[0]!.cells[1]!)).toBeLessThan(120);
  });

  it("unpins the first column past 40% of the box", async () => {
    const wideFirst = [{ ...WIDE[0]!, width: 300 }, ...WIDE.slice(1)];
    const screen = await render(
      <div style={{ inlineSize: "640px" }}>
        <Selecting columns={wideFirst} />
      </div>,
    );
    // 48 + 300 is more than 40% of the box: only the checkbox stays.
    boxOf().scrollLeft = 100;
    await vi.waitFor(() => expect(fromStart(firstCell())).toBe(-52));
    expect(fromStart(rowsOf()[0]!.cells[0]!)).toBe(0);
    expect(getComputedStyle(rowsOf()[0]!.cells[0]!, "::after").borderInlineEndWidth).toBe("1px");
    // A wider box pins it again.
    await screen.rerender(
      <div style={{ inlineSize: "900px" }}>
        <Selecting columns={wideFirst} />
      </div>,
    );
    boxOf().scrollLeft = 100;
    await vi.waitFor(() => expect(fromStart(firstCell())).toBe(48));
    // So does a narrower column; with no checkboxes, it alone counts.
    await screen.rerender(
      <div style={{ inlineSize: "640px" }}>
        <Trails columns={wideFirst} />
      </div>,
    );
    boxOf().scrollLeft = 100;
    await vi.waitFor(() => expect(fromStart(rowsOf()[0]!.cells[0]!)).toBe(-100));
    handleOf("Trail").focus();
    await userEvent.keyboard("{ArrowLeft}{ArrowLeft}{ArrowLeft}{ArrowLeft}{ArrowLeft}");
    boxOf().scrollLeft = 100;
    await vi.waitFor(() => expect(fromStart(rowsOf()[0]!.cells[0]!)).toBe(0));
  });

  it("pins to the right in right-to-left text", async () => {
    await render(
      <div dir="rtl" style={{ inlineSize: "640px" }}>
        <Selecting columns={WIDE} />
      </div>,
    );
    const box = boxOf();
    const fromRight = (element: Element): number =>
      Math.round(
        box.getBoundingClientRect().right - box.clientLeft - element.getBoundingClientRect().right,
      );
    box.scrollLeft = -200;
    await vi.waitFor(() => expect(fromRight(rowsOf()[0]!.cells[2]!)).toBeLessThan(0));
    expect([fromRight(rowsOf()[0]!.cells[0]!), fromRight(firstCell())]).toEqual([0, 48]);
  });

  it("pinned cells match their row", async () => {
    await render(
      <div style={{ inlineSize: "640px" }}>
        <Selecting columns={WIDE} selected={["t1"]} onRowOpen={() => {}} />
      </div>,
    );
    boxOf().scrollLeft = 200;
    const same = (row: HTMLTableRowElement): void => {
      const [select, first, other] = fills(row);
      expect([select, first]).toEqual([other, other]);
    };
    // Selected, at rest, hovered and pressed.
    same(rowsOf()[0]!);
    same(rowsOf()[1]!);
    await whileForced(rowsOf()[1]!, ["hover"], () => same(rowsOf()[1]!));
    await whileForced(rowsOf()[1]!, ["active"], () => same(rowsOf()[1]!));
    expect(fills(rowsOf()[0]!)[0]).not.toEqual(fills(rowsOf()[1]!)[0]);
    // The row's focus ring runs on over the pinned cells, in its own color.
    rowsOf()[1]!.focus();
    await userEvent.keyboard("{ArrowDown}{ArrowUp}");
    const plain = ringOf(rowsOf()[1]!);
    expect(plain).toEqual(["2px", "2px", plain[5], "2px", "0px", plain[5]]);
    await userEvent.keyboard("{ArrowUp}");
    const chosen = ringOf(rowsOf()[0]!);
    expect(chosen).toEqual(["2px", "2px", chosen[5], "2px", "0px", chosen[5]]);
    expect(chosen[5]).not.toBe(plain[5]);
  });

  it.each([
    ["focus scrolls clear of the pinned area", "ltr"],
    ["focus scrolls clear of the pinned area in right-to-left text", "rtl"],
  ])("%s", async (_, dir) => {
    await render(
      <div dir={dir} style={{ inlineSize: "640px" }}>
        <Selecting columns={WIDE} />
      </div>,
    );
    const box = boxOf();
    const sort = query(".tl-data-table__sort", headingOf("Region"));
    /** How far one element's start is past another's edge, in the direction the text runs. */
    const past = (element: Element, other: Element, edge: "start" | "end"): number => {
      const [own, its] = [element.getBoundingClientRect(), other.getBoundingClientRect()];
      return dir === "ltr"
        ? own.left - (edge === "start" ? its.left : its.right)
        : (edge === "start" ? its.right : its.left) - own.right;
    };
    box.scrollLeft = dir === "ltr" ? 100 : -100;
    // The button starts under the pinned column but inside the box: a browser scrolls to what's
    // outside it anyway.
    await expect.poll(() => past(sort, headingOf("Trail"), "end")).toBeLessThan(0);
    expect(past(sort, box, "start")).toBeGreaterThan(0);
    // Back from Region's handle, which is in view, to its sort button.
    handleOf("Region").focus({ preventScroll: true });
    await userEvent.keyboard("{Shift>}{Tab}{/Shift}");
    expect(document.activeElement).toBe(sort);
    // WebKit scrolls to it a moment after the key.
    await expect.poll(() => past(sort, headingOf("Trail"), "end")).toBeGreaterThanOrEqual(0);
  });

  it("the corner heading stays above both ways in endless scroll", async () => {
    await render(
      <div style={{ inlineSize: "640px" }}>
        <Selecting
          columns={WIDE}
          rows={MANY}
          total={MANY.length}
          footer="scroll"
          maxHeight={200}
          onLoadMore={() => {}}
        />
      </div>,
    );
    boxOf().scrollTop = 300;
    boxOf().scrollLeft = 200;
    await vi.waitFor(() =>
      expect(topOf(query("th[data-type='select']"))?.closest("th")).toBe(
        query("th[data-type='select']"),
      ),
    );
    expect(topOf(headingOf("Trail"))?.closest("th")).toBe(headingOf("Trail"));
    expect(topOf(headingOf("Last report"))?.closest("th")).toBe(headingOf("Last report"));
    // A pinned body cell stays under the headings, and over the cells that scroll.
    const below = headingOf("Trail").getBoundingClientRect().bottom;
    const end = boxOf().getBoundingClientRect().bottom;
    const under = rowsOf().find((row) => {
      const { top, bottom } = row.cells[1]!.getBoundingClientRect();
      return top > below && bottom < end;
    })!;
    expect(topOf(under.cells[1]!)?.closest("td")).toBe(under.cells[1]);
  });
});

/** Every part of the wide table at once (D-254, D-295). */
function Whole(props: Partial<DataTableProps<Trail>>): React.ReactNode {
  return (
    <Trails
      columns={FILTERABLE}
      searchLabel="Search trails"
      onFiltersChange={() => {}}
      selected={["t1"]}
      selectionActions={actionsWith()}
      rowActions={[
        { label: "Rename", onSelect: () => {} },
        { label: "Archive", onSelect: () => {} },
      ]}
      onRowOpen={() => {}}
      footer="pager"
      total={30}
      {...props}
    />
  );
}

describe("whole table", () => {
  it("menus and popovers move, close and give focus back", async () => {
    await render(<Whole />);
    // View: the arrows move between its items; Escape closes it and focus goes back.
    viewButton().focus();
    await userEvent.keyboard("{Enter}");
    await vi.waitFor(() => expect(viewOpen()).toBe(true));
    await focusInside(viewList);
    const first = document.activeElement;
    await userEvent.keyboard("{ArrowDown}");
    expect(document.activeElement).not.toBe(first);
    expect(viewList().contains(document.activeElement)).toBe(true);
    await userEvent.keyboard("{Escape}");
    expect(viewOpen()).toBe(false);
    expect(document.activeElement).toBe(viewButton());
    // A row's ⋯ menu.
    const more = query(".tl-data-table__actions .tl-button", rowsOf()[0]);
    more.focus();
    await userEvent.keyboard("{Enter}");
    const menu = query(".tl-menu__list:popover-open");
    await vi.waitFor(() => expect(document.activeElement?.textContent).toBe("Rename"));
    await userEvent.keyboard("{ArrowDown}");
    expect(document.activeElement?.textContent).toBe("Archive");
    await userEvent.keyboard("{Escape}");
    expect(menu.matches(":popover-open")).toBe(false);
    expect(document.activeElement).toBe(more);
    // A filter popover: the date presets move with the arrows.
    const opener = filterButton("Last report");
    opener.focus();
    await userEvent.keyboard("{Enter}");
    await vi.waitFor(() => expect(isOpen("Last report")).toBe(true));
    const panel = panelOf("Last report");
    await focusInside(() => panel);
    const before = document.activeElement;
    await userEvent.keyboard("{ArrowDown}");
    expect(document.activeElement).not.toBe(before);
    expect(panel.contains(document.activeElement)).toBe(true);
    await userEvent.keyboard("{Escape}");
    expect(isOpen("Last report")).toBe(false);
    expect(document.activeElement).toBe(opener);
  });

  it("stops every transition under reduced motion", async () => {
    noMotion.remove();
    try {
      await render(<Whole loading />);
      await openView();
      /** Every part of the table, with its pseudo-elements, that still moves. */
      const moving = (): string[] =>
        [...query(".tl-data-table").querySelectorAll("*")].flatMap((element) =>
          [undefined, "::before", "::after"].flatMap((pseudo) => {
            const style = getComputedStyle(element, pseudo);
            const moves =
              style.transitionDuration.split(", ").some((time) => time !== "0s") ||
              style.animationName !== "none";
            return moves ? [`${element.className}${pseudo ?? ""}`] : [];
          }),
        );
      // Something moves to begin with: the handle's line fades, the progress bar slides.
      expect(moving()).toContain("tl-data-table__resize::after");
      expect(moving()).toContain("tl-data-table__progress::after");
      await setMedia({ "prefers-reduced-motion": "reduce" });
      expect(moving()).toEqual([]);
    } finally {
      await setMedia({});
      document.head.append(noMotion);
    }
  });
});

describe("wrapped columns", () => {
  interface NoteRow {
    id: string;
    title: string;
    note: string;
    tag: string;
    distance: number;
  }

  const LONG_NOTE =
    "Fallen cedar across the lower switchback, easy to step over for now. Upper meadow holds shallow puddles after Tuesday rain. Survey at https://example.org/trails/lantern-ridge/2026-12-11-very-long-unbroken-report-slug.";

  const NOTE_ROWS: NoteRow[] = [
    { id: "n1", title: "Cedar Hollow", note: "Short note.", tag: "Open", distance: 4.2 },
    { id: "n2", title: "Lantern Ridge", note: LONG_NOTE, tag: "Muddy", distance: 7.8 },
    {
      id: "n3",
      title: "Very long trail title that definitely overflows its narrow column",
      note: LONG_NOTE,
      tag: "Closed",
      distance: 2.5,
    },
  ];

  const WRAPPED_COLUMNS: DataTableColumn<NoteRow>[] = [
    { key: "title", label: "Trail", width: 160 },
    { key: "note", label: "Note", width: 220, wrap: true },
    { key: "tag", label: "Status", width: 120 },
    { key: "distance", label: "Distance", type: "number", unit: "mi", width: 120 },
  ];

  const PLAIN_COLUMNS: DataTableColumn<NoteRow>[] = WRAPPED_COLUMNS.map(
    ({ key, label, type, unit, width }) => ({
      key,
      label,
      ...(type === undefined ? {} : { type }),
      ...(unit === undefined ? {} : { unit }),
      ...(width === undefined ? {} : { width }),
    }),
  );

  const renderHeightPair = async (
    density: "comfortable" | "compact",
  ): Promise<[number, number]> => {
    const twoShort: NoteRow[] = [
      NOTE_ROWS[0]!,
      { id: "n1b", title: "Pine Creek", note: "Clear.", tag: "Open", distance: 3.1 },
    ];
    const first = await render(
      <DataTable
        label="Plain"
        columns={PLAIN_COLUMNS}
        rows={twoShort}
        rowKey={(r) => r.id}
        view={{ density }}
        loadingLabel="Loading"
        empty={{ title: "Empty" }}
      />,
    );
    const plainHeight = rowsOf()[0]!.getBoundingClientRect().height;
    await first.unmount();

    const second = await render(
      <DataTable
        label="Wrapped"
        columns={WRAPPED_COLUMNS}
        rows={twoShort}
        rowKey={(r) => r.id}
        view={{ density }}
        loadingLabel="Loading"
        empty={{ title: "Empty" }}
      />,
    );
    const wrappedHeight = rowsOf()[0]!.getBoundingClientRect().height;
    await second.unmount();
    return [plainHeight, wrappedHeight];
  };

  it("wraps long text and unbroken URLs without showing a tooltip, while siblings still truncate", async () => {
    await render(
      <DataTable
        label="Trail notes"
        columns={WRAPPED_COLUMNS}
        rows={NOTE_ROWS}
        rowKey={(r) => r.id}
        loadingLabel="Loading"
        empty={{ title: "Empty" }}
      />,
    );
    const table = query(".tl-data-table__table");
    expect(table.hasAttribute("data-wrap")).toBe(true);

    const rows = rowsOf();
    const noteCell = rows[1]!.cells[1]!;
    const wrappedSpan = query(".tl-data-table__text", noteCell);
    expect(noteCell.hasAttribute("data-wrap")).toBe(true);
    expect(rows[1]!.getBoundingClientRect().height).toBeGreaterThan(60);
    expect(wrappedSpan.scrollWidth).toBeLessThanOrEqual(wrappedSpan.clientWidth);

    // Hovering wrapped text does not show a tooltip.
    const noteBox = wrappedSpan.getBoundingClientRect();
    await withStillClock(async () => {
      await commands.moveMouse(noteBox.left + 10, noteBox.top + 8);
      await framesUntil(() => wrappedSpan.matches(":hover"));
      vi.advanceTimersByTime(600);
      expect(tipShown()).toBe(null);
    });

    // An unwrapped sibling column still truncates and shows its full-text tooltip.
    const titleSpan = query(".tl-data-table__text", rows[2]!.cells[0]);
    expect(titleSpan.scrollWidth).toBeGreaterThan(titleSpan.clientWidth);
    const titleBox = titleSpan.getBoundingClientRect();
    await withStillClock(async () => {
      await commands.moveMouse(titleBox.left + 10, titleBox.top + 5);
      await framesUntil(() => titleSpan.matches(":hover"));
      vi.advanceTimersByTime(500);
      expect(tipShown()).toBe(NOTE_ROWS[2]!.title);
    });
  });

  it("still truncates and shows a tooltip for an unwrappable Badge inside a wrapped cell", async () => {
    const badgeText = "Very long status badge label that cannot wrap";
    const cols: DataTableColumn<NoteRow>[] = [
      { key: "title", label: "Trail", width: 320 },
      {
        key: "note",
        label: "Note",
        width: 180,
        wrap: true,
        cell: () => <Badge>{badgeText}</Badge>,
      },
      { key: "tag", label: "Status", width: 320 },
      { key: "distance", label: "Distance", type: "number", width: 320 },
    ];
    await render(
      <div style={{ inlineSize: "640px" }}>
        <DataTable
          label="Trail notes"
          columns={cols}
          rows={[NOTE_ROWS[0]!]}
          rowKey={(r) => r.id}
          loadingLabel="Loading"
          empty={{ title: "Empty" }}
        />
      </div>,
    );
    const badgeSpan = query(".tl-data-table__text", rowsOf()[0]!.cells[1]);
    expect(badgeSpan.scrollWidth).toBeGreaterThan(badgeSpan.clientWidth);
    const box = badgeSpan.getBoundingClientRect();
    await withStillClock(async () => {
      await commands.moveMouse(box.left + 10, box.top + 8);
      await framesUntil(() => badgeSpan.matches(":hover"));
      vi.advanceTimersByTime(500);
      expect(tipShown()).toBe(badgeText);
    });
  });

  it("keeps single-line row heights unchanged in comfortable and compact densities", async () => {
    const [plainComf, wrappedComf] = await renderHeightPair("comfortable");
    expect(wrappedComf).toBe(plainComf);
    expect(wrappedComf).toBe(44);

    const [plainCompact, wrappedCompact] = await renderHeightPair("compact");
    expect(wrappedCompact).toBe(plainCompact);
    // Phones keep 44px tap areas in compact rows (D-258, D-364).
    expect(wrappedCompact).toBe(isIphone ? 44 : 34);
  });

  it("keeps the checkbox aligned with the first line and ticks when clicked near the bottom", async () => {
    const onRowOpen = vi.fn<() => void>();
    function Selectable(): React.ReactNode {
      const [selected, setSelected] = useState<string[]>([]);
      return (
        <DataTable
          label="Trail notes"
          columns={WRAPPED_COLUMNS}
          rows={[NOTE_ROWS[1]!]}
          rowKey={(r) => r.id}
          selected={selected}
          onSelectionChange={setSelected}
          onRowOpen={onRowOpen}
          rowActions={[{ label: "Edit", onSelect: () => {} }]}
          loadingLabel="Loading"
          empty={{ title: "Empty" }}
        />
      );
    }
    await render(<Selectable />);
    const row = rowsOf()[0]!;
    const rowBox = row.getBoundingClientRect();
    expect(rowBox.height).toBeGreaterThan(80);

    const checkEl = row.cells[0]!.querySelector<HTMLInputElement>("input.tl-checkbox");
    if (checkEl === null) {
      throw new Error("missing row checkbox");
    }
    const checkBox = checkEl.getBoundingClientRect();
    const wrappedSpan = query(".tl-data-table__text", row.cells[2]);
    const noteTop = wrappedSpan.getBoundingClientRect().top;
    // Checkbox sits level with the first line, not centered down in the tall row.
    expect(checkBox.top - rowBox.top).toBeLessThan(20);
    expect(Math.abs(checkBox.top - noteTop)).toBeLessThanOrEqual(4);

    // Clicking near the bottom of the tall checkbox cell still ticks the row and doesn't open it.
    const cellBox = row.cells[0]!.getBoundingClientRect();
    await commands.moveMouse(cellBox.left + cellBox.width / 2, cellBox.bottom - 6);
    await commands.pressMouse();
    await commands.liftMouse();
    await expect.poll(() => checkEl.checked).toBe(true);
    expect(onRowOpen).not.toHaveBeenCalled();
  });

  it("removes data-wrap and restores centered alignment when the last wrapped column is hidden", async () => {
    await render(
      <DataTable
        label="Trail notes"
        columns={WRAPPED_COLUMNS}
        rows={[NOTE_ROWS[1]!]}
        rowKey={(r) => r.id}
        loadingLabel="Loading"
        empty={{ title: "Empty" }}
      />,
    );
    const table = query(".tl-data-table__table");
    expect(table.hasAttribute("data-wrap")).toBe(true);
    expect(getComputedStyle(rowsOf()[0]!.cells[0]!).verticalAlign).toBe("top");

    await openView();
    await userEvent.click(viewItem("Note"));
    await expect.poll(() => table.hasAttribute("data-wrap")).toBe(false);
    expect(getComputedStyle(rowsOf()[0]!.cells[0]!).verticalAlign).toBe("middle");
  });

  it("wraps a pinned first column link cleanly", async () => {
    const cols: DataTableColumn<NoteRow>[] = [
      { key: "note", label: "Note", width: 200, wrap: true },
      { key: "title", label: "Trail", width: 320 },
      { key: "tag", label: "Status", width: 320 },
      { key: "distance", label: "Distance", type: "number", width: 320 },
    ];
    await render(
      <div style={{ inlineSize: "640px" }}>
        <DataTable
          label="Trail notes"
          columns={cols}
          rows={[NOTE_ROWS[1]!]}
          rowKey={(r) => r.id}
          rowHref={(r) => `#${r.id}`}
          loadingLabel="Loading"
          empty={{ title: "Empty" }}
        />
      </div>,
    );
    const pinnedFirst = rowsOf()[0]!.cells[0]!;
    expect(pinnedFirst.hasAttribute("data-pinned")).toBe(true);
    expect(pinnedFirst.hasAttribute("data-wrap")).toBe(true);
    const link = query(".tl-data-table__link", pinnedFirst);
    expect(link.getBoundingClientRect().height).toBeGreaterThan(40);
  });

  it("auto-fits a wrapped column up to 960px without jumping scrollTop when width stays capped", async () => {
    const onViewChange = vi.fn<(view: DataTableView) => void>();
    const manyNotes: NoteRow[] = Array.from({ length: 30 }, (_, index) => ({
      id: `s${index + 1}`,
      title: `Trail ${index + 1}`,
      note:
        index === 29
          ? `${LONG_NOTE} Extra words to make sure the unwrapped width clearly exceeds the starting width.`
          : "Fallen cedar across the lower switchback near mile two. Muddy after rain.",
      tag: "Open",
      distance: 3.5,
    }));
    await render(
      <DataTable
        label="Trail notes"
        columns={WRAPPED_COLUMNS}
        rows={manyNotes}
        total={manyNotes.length}
        footer="scroll"
        maxHeight={320}
        onViewChange={onViewChange}
        rowKey={(r) => r.id}
        loadingLabel="Loading"
        empty={{ title: "Empty" }}
      />,
    );
    const scroll = query(".tl-data-table__scroll");
    const headings = [
      ...document.querySelectorAll<HTMLTableCellElement>(".tl-data-table__heading"),
    ];
    const startWidth = headings[1]!.getBoundingClientRect().width;
    const handle = query(".tl-data-table__resize", headings[1]);

    // First auto-fit widens the wrapped column up to the 960px cap.
    handle.focus();
    await userEvent.keyboard("{Enter}");
    await expect.poll(() => onViewChange.mock.calls.length).toBe(1);
    await expect.poll(() => headings[1]!.getBoundingClientRect().width).toBeGreaterThan(startWidth);
    const fitted = headings[1]!.getBoundingClientRect().width;
    expect(fitted).toBeLessThanOrEqual(960);

    // Scroll all the way to the bottom, then auto-fit again: row heights don't change, and because
    // fitWidth measures an offscreen copy instead of unwrapping in place, scrollTop stays put.
    scroll.scrollTop = scroll.scrollHeight;
    await expect.poll(() => scroll.scrollTop).toBeGreaterThan(0);
    const beforeScroll = scroll.scrollTop;

    handle.focus();
    await userEvent.keyboard("{Enter}");
    await expect.poll(() => onViewChange.mock.calls.length).toBe(2);
    // Let any late scroll adjustment settle before reading scrollTop.
    await new Promise<void>((resolve) =>
      requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
    );
    expect(scroll.scrollTop).toBe(beforeScroll);
  });

  it("auto-fits a wrapped number column in compact density with the compact font", async () => {
    const numRows = [{ id: "m1", title: "Peak", amount: "1,234,567,890.25" }];
    const fitAmount = async (wrap: boolean): Promise<number> => {
      const onViewChange = vi.fn<(view: DataTableView) => void>();
      const cols: DataTableColumn<(typeof numRows)[number]>[] = [
        { key: "title", label: "Trail", width: 160 },
        { key: "amount", label: "Amount", type: "number", width: 100, wrap },
      ];
      const view = await render(
        <DataTable
          label="Amounts"
          columns={cols}
          rows={numRows}
          rowKey={(r) => r.id}
          defaultView={{ density: "compact" }}
          onViewChange={onViewChange}
          loadingLabel="Loading"
          empty={{ title: "Empty" }}
        />,
      );
      const headings = [
        ...document.querySelectorAll<HTMLTableCellElement>(".tl-data-table__heading"),
      ];
      const handle = query(".tl-data-table__resize", headings[1]);
      handle.focus();
      await userEvent.keyboard("{Enter}");
      await expect.poll(() => onViewChange.mock.calls.length).toBe(1);
      const fitted = onViewChange.mock.calls[0]![0].widths?.["amount"] ?? 0;
      await view.unmount();
      return fitted;
    };

    const plainWidth = await fitAmount(false);
    const wrappedWidth = await fitAmount(true);
    expect(Math.abs(wrappedWidth - plainWidth)).toBeLessThanOrEqual(2);
  });

  it("auto-fits a wrapped column using app-scoped styles around the table", async () => {
    const style = document.createElement("style");
    style.textContent = ".wrap-fit-scope .wrap-fit-tag { padding-inline: 24px; }";
    document.head.append(style);
    try {
      const tagRows = [{ id: "g1", title: "Cedar", tag: "Maintenance" }];
      const onViewChange = vi.fn<(view: DataTableView) => void>();
      const cols: DataTableColumn<(typeof tagRows)[number]>[] = [
        { key: "title", label: "Trail", width: 160 },
        {
          key: "tag",
          label: "Tag",
          width: 100,
          wrap: true,
          cell: (row) => <span className="wrap-fit-tag">{row.tag}</span>,
        },
      ];
      await render(
        <div className="wrap-fit-scope">
          <DataTable
            label="Tags"
            columns={cols}
            rows={tagRows}
            rowKey={(r) => r.id}
            onViewChange={onViewChange}
            loadingLabel="Loading"
            empty={{ title: "Empty" }}
          />
        </div>,
      );
      const headings = [
        ...document.querySelectorAll<HTMLTableCellElement>(".tl-data-table__heading"),
      ];
      const handle = query(".tl-data-table__resize", headings[1]);
      handle.focus();
      await userEvent.keyboard("{Enter}");
      await expect.poll(() => onViewChange.mock.calls.length).toBe(1);
      await expect.poll(() => rowsOf()[0]!.getBoundingClientRect().height).toBe(44);
    } finally {
      style.remove();
    }
  });
});

const measureHeading = async (sortable: boolean) => {
  const view = await render(<Trails sortable={sortable} />);
  const heading = query(".tl-data-table__heading");
  const label = query(".tl-data-table__label", heading);
  const hRect = heading.getBoundingClientRect();
  const lRect = label.getBoundingClientRect();
  const result = {
    headingHeight: hRect.height,
    labelOffsetX: lRect.left - hRect.left,
    labelCenterY: lRect.top + lRect.height / 2 - hRect.top,
  };
  await view.unmount();
  return result;
};

const readHeadingColors = (el: Element): [string, string] => {
  const style = getComputedStyle(el);
  return [style.backgroundColor, style.color];
};

describe("sortable={false}", () => {
  it("draws plain headings with no sort buttons or aria-sort, and ignores sort and defaultSort", async () => {
    const onSortChange = vi.fn<(sort: DataTableSort) => void>();
    const screen = await render(
      <Trails
        sortable={false}
        sort={{ key: "distance", direction: "descending" }}
        defaultSort={{ key: "trail", direction: "ascending" }}
        onSortChange={onSortChange}
      />,
    );
    expect(document.querySelectorAll(".tl-data-table__sort")).toHaveLength(0);
    expect(document.querySelectorAll(".tl-data-table__sort-icon")).toHaveLength(0);
    const headings = [
      ...document.querySelectorAll<HTMLTableCellElement>(".tl-data-table__heading"),
    ];
    expect(headings).toHaveLength(4);
    for (const heading of headings) {
      expect(heading.hasAttribute("aria-sort")).toBe(false);
    }
    await Promise.all(
      ["Trail", "Region", "Last report", "Distance"].map((label) =>
        expect.element(screen.getByRole("columnheader", { name: label })).toBeVisible(),
      ),
    );
    await screen.getByRole("columnheader", { name: "Trail" }).click();
    await screen.getByRole("columnheader", { name: "Distance" }).click();
    expect(onSortChange).not.toHaveBeenCalled();
  });

  it("matches heading height and label position with sortable={true}", async () => {
    const withSort = await measureHeading(true);
    const withoutSort = await measureHeading(false);
    expect(withoutSort.headingHeight).toBe(withSort.headingHeight);
    expect(Math.abs(withoutSort.labelOffsetX - withSort.labelOffsetX)).toBeLessThanOrEqual(1);
    expect(Math.abs(withoutSort.labelCenterY - withSort.labelCenterY)).toBeLessThanOrEqual(1);
  });

  it("auto-fits a cut-off plain heading label", async () => {
    const onViewChange = vi.fn<(view: DataTableView) => void>();
    const longCols: DataTableColumn<Trail>[] = [
      { key: "trail", label: "Trail", width: 200 },
      { key: "region", label: "A very long region heading label", width: 100 },
      { key: "status", label: "Status" },
    ];
    await render(
      <div style={{ inlineSize: "700px" }}>
        <Trails sortable={false} columns={longCols} onViewChange={onViewChange} />
      </div>,
    );
    const headings = [
      ...document.querySelectorAll<HTMLTableCellElement>(".tl-data-table__heading"),
    ];
    const label = query(".tl-data-table__label", headings[1]);
    expect(label.scrollWidth).toBeGreaterThan(label.clientWidth);
    const handle = query(".tl-data-table__resize", headings[1]);
    handle.focus();
    await userEvent.keyboard("{Enter}");
    await expect.poll(() => onViewChange.mock.calls.length).toBe(1);
    const fitted = onViewChange.mock.calls[0]![0].widths?.["region"] ?? 0;
    expect(fitted).toBeGreaterThan(100);
    await expect.poll(() => label.scrollWidth <= label.clientWidth + 1).toBe(true);
  });

  it("keeps column filters and resizing working", async () => {
    const onFiltersChange = vi.fn<(filters: DataTableFilters) => void>();
    const onViewChange = vi.fn<(view: DataTableView) => void>();
    const screen = await render(
      <Trails sortable={false} onFiltersChange={onFiltersChange} onViewChange={onViewChange} />,
    );
    await screen.getByRole("button", { name: "Filter Trail" }).click();
    const contains = screen.getByRole("textbox", { name: "Trail contains" });
    await expect.element(contains).toHaveFocus();
    await userEvent.keyboard("Cedar{Enter}");
    await expect.poll(() => onFiltersChange.mock.calls.length).toBe(1);
    expect(onFiltersChange.mock.calls[0]![0]).toEqual({ trail: { contains: "Cedar" } });

    const headings = [
      ...document.querySelectorAll<HTMLTableCellElement>(".tl-data-table__heading"),
    ];
    const handle = query(".tl-data-table__resize", headings[0]);
    const before = headings[0]!.getBoundingClientRect().width;
    handle.focus();
    await userEvent.keyboard("{ArrowRight}");
    await expect.poll(() => onViewChange.mock.calls.length).toBe(1);
    await expect.poll(() => headings[0]!.getBoundingClientRect().width).toBeGreaterThan(before);
  });

  it("has no hover or pressed look on plain headings", async () => {
    await render(<Trails sortable={false} />);
    const heading = query(".tl-data-table__heading");
    const label = query(".tl-data-table__label", heading);

    const restLabel = readHeadingColors(label);
    const restHeading = readHeadingColors(heading);
    expect(await whileForced(label, ["hover"], () => readHeadingColors(label))).toEqual(restLabel);
    expect(await whileForced(label, ["active"], () => readHeadingColors(label))).toEqual(restLabel);
    expect(await whileForced(heading, ["hover"], () => readHeadingColors(heading))).toEqual(
      restHeading,
    );
    expect(await whileForced(heading, ["active"], () => readHeadingColors(heading))).toEqual(
      restHeading,
    );
  });

  // Only Chromium can emulate forced colors (test/forced-colors.ts).
  describe.skipIf(!isChromium)("in high-contrast mode", () => {
    afterEach(async () => setForcedColors(false));

    it("has no hover or pressed look on plain headings", async () => {
      await setForcedColors(true);
      await render(<Trails sortable={false} />);
      const heading = query(".tl-data-table__heading");
      const label = query(".tl-data-table__label", heading);

      const forcedRestLabel = readHeadingColors(label);
      const forcedRestHeading = readHeadingColors(heading);
      expect(await whileForced(label, ["hover"], () => readHeadingColors(label))).toEqual(
        forcedRestLabel,
      );
      expect(await whileForced(label, ["active"], () => readHeadingColors(label))).toEqual(
        forcedRestLabel,
      );
      expect(await whileForced(heading, ["hover"], () => readHeadingColors(heading))).toEqual(
        forcedRestHeading,
      );
      expect(await whileForced(heading, ["active"], () => readHeadingColors(heading))).toEqual(
        forcedRestHeading,
      );
    });
  });
});
