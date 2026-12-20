// DataTable in a real browser: structure, sort, keyboard, opening rows, row actions, long text,
// widths, looks and contrast.
import "../../tokens.css";
import "../../components.css";
import "./data-table.css";
import { StrictMode } from "react";
import { flushSync } from "react-dom";
import { createRoot } from "react-dom/client";
import { cdp, commands, page, userEvent } from "vitest/browser";
import { render } from "vitest-browser-react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { contrast, resolveToken } from "../../../test/color.js";
import { hasTouch, isChromium, isIphone, setMedia, setTouch } from "../../../test/emulate.js";
import {
  paint,
  parkPointer,
  sequentially,
  textContrast,
  whileForced,
} from "../../../test/states.js";
import { PALETTES, THEMES } from "../../tokens/palettes.js";
import { Icon, type IconName } from "../icon/Icon.js";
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
  it("draws the row link's ring inside it, where the cell can't clip it", async () => {
    await render(
      <>
        <button type="button">Before</button>
        <Trails rowHref={(row) => `#trail-${row.id}`} />
      </>,
    );
    query("button").focus();
    await userEvent.keyboard("{Tab}".repeat(5));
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
    const screen = await render(<Trails loading rows={[]} />);
    expect(query("table").getAttribute("aria-busy")).toBe("true");
    // Not at once: screen readers miss text that's there from the start.
    expect(lines()).toEqual(["", ""]);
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
    const title = screen.getByText("No trails yet").element().getBoundingClientRect();
    expect(Math.abs((title.left + title.right) / 2 - (box.left + box.right) / 2)).toBeLessThan(2);
  });

  it("keeps the state in view in a narrow container, as the box scrolls sideways", async () => {
    await page.viewport(400, 800);
    await render(
      <div style={{ inlineSize: 360 }}>
        <Trails rows={[]} error={FAILED} onRetry={() => {}} />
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
  const items = [...document.querySelectorAll('[role="menuitemradio"]')];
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
    await userEvent.click(document.querySelectorAll('[role="menuitemradio"]')[1]!);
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
    await userEvent.click(document.querySelectorAll('[role="menuitemradio"]')[2]!);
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

  it("wraps in a narrow container", async () => {
    await page.viewport(360, 800);
    await render(
      <div style={{ inlineSize: 320 }}>
        <Trails footer="pager" total={60} />
      </div>,
    );
    const footer = footerOf()!.getBoundingClientRect();
    const size = query(".tl-data-table__page-size").getBoundingClientRect();
    const paging = query(".tl-data-table__paging").getBoundingClientRect();
    expect(paging.top).toBeGreaterThanOrEqual(size.bottom);
    expect(
      [size, paging].every((part) => part.left >= footer.left && part.right <= footer.right),
    ).toBe(true);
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
    const heading = query("th").getBoundingClientRect();
    expect(heading.top).toBe(box.getBoundingClientRect().top + 1);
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
    expect(query("th").getBoundingClientRect().top).toBe(boxOf().getBoundingClientRect().top + 1);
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
    expect(noteText()).toBe("Loading more…");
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
    await vi.waitFor(() => expect(onLoadMore).toHaveBeenCalledTimes(1));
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
    await vi.waitFor(() => expect(noteText()).toBe("Showing 50 of 240"));
    await settle();
    expect(onLoadMore).toHaveBeenCalledTimes(1);
    // The end leaves view and comes back: it asks again.
    await scrollBox(0);
    await toEnd();
    await vi.waitFor(() => expect(onLoadMore).toHaveBeenCalledTimes(2));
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
    // A phone's width, where Try again is tallest.
    await page.viewport(390, 800);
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
