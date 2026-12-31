// DataTable's stacked layout in a real browser: the switch at 600px of box width, stacked rows,
// groups, the details sheet, keyboard, states, looks and contrast (F15a).
import "../../tokens.css";
import "../../components.css";
import { useState } from "react";
import { flushSync } from "react-dom";
import { createRoot } from "react-dom/client";
import { commands, page, userEvent, type Locator } from "vitest/browser";
import { render } from "vitest-browser-react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { contrast, resolveToken } from "../../../test/color.js";
import { holdsTouch, setMedia, setTouch } from "../../../test/emulate.js";
import { focusInside } from "../../../test/find.js";
import { contentArea, titleGap } from "../../../test/sheet-gap.js";
import {
  paint,
  paintedBackground,
  sequentially,
  textContrast,
  whileForced,
} from "../../../test/states.js";
import { PALETTES, THEMES } from "../../tokens/palettes.js";
import { Badge } from "../chips/Badge.js";
import { Icon } from "../icon/Icon.js";
import {
  DataTable,
  type DataTableColumn,
  type DataTableFilters,
  type DataTableFooter,
  type DataTableProps,
  type DataTableSort,
} from "./DataTable.js";
import { STACKED_TEXT } from "./stacked-text.js";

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
  report: unknown;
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
    status: "Open",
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
  { key: "status", label: "Status", type: "options" },
];

const MANY: Trail[] = Array.from({ length: 60 }, (_, at) => ({
  id: `m${at + 1}`,
  trail: `Trail ${at + 1}`,
  region: "Foothills",
  status: at < 30 ? "Open" : "Closed",
  report: "2026-12-01",
  distance: at + 1,
}));

const FAILED = {
  title: "Couldn't load trails",
  text: "Check your connection.",
  retryLabel: "Retry",
};

/** The sample trails' table, with any other props. */
function Trails(props: Partial<DataTableProps<Trail>>): React.ReactNode {
  return (
    <DataTable
      label="Trail reports"
      columns={COLUMNS}
      rows={TRAILS}
      rowKey={(row) => row.id}
      loadingLabel="Loading trails"
      empty={{ title: "No trails yet" }}
      {...props}
    />
  );
}

/** The table in a box of this width: 600px and narrower stacks (D-374). */
function Boxed({
  width = 360,
  ...props
}: Partial<DataTableProps<Trail>> & { width?: number }): React.ReactNode {
  return (
    <div style={{ inlineSize: width }}>
      <Trails {...props} />
    </div>
  );
}

/** Between two buttons, for Tab. */
function Between(props: Partial<DataTableProps<Trail>> & { width?: number }): React.ReactNode {
  return (
    <>
      <button type="button">Before</button>
      <Boxed {...props} />
      <button type="button">After</button>
    </>
  );
}

function query(selector: string, within: ParentNode = document): HTMLElement {
  const element = within.querySelector<HTMLElement>(selector);
  if (element === null) {
    throw new Error(`no ${selector}`);
  }
  return element;
}

const stackedRows = (): HTMLButtonElement[] => [
  ...document.querySelectorAll<HTMLButtonElement>(".tl-data-table__stacked-row"),
];
const rowOf = (key: string): HTMLElement => query(`[data-key="${key}"]`);
/** Each row's lines, as text: primary | secondary | trailing. */
const linesOf = (): string[] =>
  stackedRows().map((row) =>
    [".tl-data-table__primary", ".tl-data-table__secondary", ".tl-data-table__trailing"]
      .map((part) => row.querySelector(part)?.textContent ?? "")
      .join(" | "),
  );
const headings = (): string[] =>
  [...document.querySelectorAll(".tl-data-table__group-heading")].map(
    (heading) => heading.textContent,
  );
const sheet = (): HTMLDialogElement | null => document.querySelector("dialog[open]");
const isTable = (): boolean => document.querySelector(".tl-data-table__table") !== null;
const isStacked = (): boolean => document.querySelector(".tl-data-table__list") !== null;
const focusedKey = (): string | undefined => {
  const active = document.activeElement;
  return active instanceof HTMLElement ? active.dataset["key"] : undefined;
};

beforeEach(async () => {
  await page.viewport(1280, 800);
});

afterEach(() => {
  root.removeAttribute("data-palette");
  root.removeAttribute("data-theme");
  vi.useRealTimers();
});

describe("the switch", () => {
  it("switches at 600px of box width", async () => {
    const screen = await render(<Boxed width={600} />);
    expect([isStacked(), isTable()]).toEqual([true, false]);
    await screen.rerender(<Boxed width={601} />);
    await vi.waitFor(() => expect([isStacked(), isTable()]).toEqual([false, true]));
  });

  it("draws the right layout in the first frame", () => {
    const holder = document.createElement("div");
    document.body.append(holder);
    const app = createRoot(holder);
    try {
      flushSync(() => app.render(<Boxed width={360} />));
      // Nothing has painted yet: the layout effect already chose.
      expect([isStacked(), isTable()]).toEqual([true, false]);
    } finally {
      app.unmount();
      holder.remove();
    }
  });

  it("draws the table while the box has no width", async () => {
    await render(
      <div style={{ display: "none" }}>
        <Trails />
      </div>,
    );
    expect([isStacked(), isTable()]).toEqual([false, true]);
  });

  it("follows the box, not the window", async () => {
    const screen = await render(<Boxed width={360} />);
    expect(isStacked()).toBe(true);
    await screen.rerender(<Boxed width={800} />);
    await vi.waitFor(() => expect(isTable()).toBe(true));
    // A narrow window with a wide box keeps the table.
    await page.viewport(500, 800);
    await screen.rerender(<Boxed width={640} />);
    await vi.waitFor(() => expect(isTable()).toBe(true));
    await screen.rerender(<Boxed width={360} />);
    await vi.waitFor(() => expect(isStacked()).toBe(true));
  });

  it("keeps focus on the row across a switch", async () => {
    const screen = await render(<Between width={800} />);
    query("button").focus();
    await userEvent.keyboard("{Tab}".repeat(10));
    // Into the rows, whatever stands before them, then down one.
    query("tbody tr").focus();
    await userEvent.keyboard("{ArrowDown}");
    expect(focusedKey()).toBe("t2");
    await screen.rerender(<Between width={360} />);
    await vi.waitFor(() => expect(isStacked()).toBe(true));
    expect(focusedKey()).toBe("t2");
    expect(document.activeElement?.matches(".tl-data-table__stacked-row")).toBe(true);
    await userEvent.keyboard("{ArrowDown}");
    expect(focusedKey()).toBe("t3");
    await screen.rerender(<Between width={800} />);
    await vi.waitFor(() => expect(isTable()).toBe(true));
    expect(focusedKey()).toBe("t3");
    expect(document.activeElement?.tagName).toBe("TR");
  });

  it("keeps the selection across a switch", async () => {
    const onSelectionChange = vi.fn<(keys: string[]) => void>();
    const draw = (width: number): React.ReactNode => (
      <Boxed
        width={width}
        selectionActions={[{ label: "Edit", onSelect: () => {} }]}
        onSelectionChange={onSelectionChange}
      />
    );
    const screen = await render(draw(800));
    await screen.getByRole("checkbox", { name: "Select Lantern Ridge" }).click();
    expect(onSelectionChange.mock.calls).toEqual([[["t2"]]]);
    await screen.rerender(draw(360));
    await vi.waitFor(() => expect(isStacked()).toBe(true));
    // Shown in select mode, never hidden (D-403).
    expect(document.querySelector(".tl-data-table__select-bar")).not.toBeNull();
    expect(
      document
        .querySelector(".tl-data-table__stacked-row[aria-checked='true']")
        ?.getAttribute("data-key"),
    ).toBe("t2");
    await screen.rerender(draw(800));
    await vi.waitFor(() => expect(isTable()).toBe(true));
    await expect
      .element(screen.getByRole("checkbox", { name: "Select Lantern Ridge" }))
      .toBeChecked();
    expect(onSelectionChange).toHaveBeenCalledTimes(1);
  });

  it("leaves out View, filters and, outside select mode, checkboxes", async () => {
    await render(
      <Boxed
        searchLabel="Search trails"
        onFiltersChange={() => {}}
        selectionActions={[{ label: "Edit", onSelect: () => {} }]}
        rowActions={[{ label: "Rename", onSelect: () => {} }]}
      />,
    );
    expect(document.querySelector(".tl-data-table__view")).toBeNull();
    expect(document.querySelector(".tl-data-table__filter")).toBeNull();
    expect(document.querySelector("input[type='checkbox']")).toBeNull();
    expect(document.querySelector(".tl-data-table__bar")).toBeNull();
    // Search stays on phones, with its own clear button (D-378, D-391).
    expect(document.querySelector("input[type='search']")).not.toBeNull();
  });
});

describe("stacked rows", () => {
  it("shows the default lines", async () => {
    await render(<Boxed />);
    expect(linesOf()).toEqual([
      "Cedar Hollow | Foothills · 2026-12-14 | 4.2",
      "Lantern Ridge | North Ridge · 2026-12-11 | 7.8",
      "Otter Bend | River Valley · 2026-12-02 | 2.5",
    ]);
  });

  it("uses hidden columns too", async () => {
    await render(<Boxed defaultView={{ hidden: ["region", "distance"] }} />);
    expect(linesOf()[0]).toBe("Cedar Hollow | Foothills · 2026-12-14 | 4.2");
  });

  it("has no trailing value without a number column", async () => {
    await render(<Boxed columns={COLUMNS.slice(0, 2)} />);
    expect(linesOf()[0]).toBe("Cedar Hollow | Foothills | ");
    expect(document.querySelector(".tl-data-table__trailing")).toBeNull();
  });

  it("takes the lines from `stacked`, with each column's cell", async () => {
    const columns: DataTableColumn<Trail>[] = [
      ...COLUMNS.slice(0, 3),
      { ...COLUMNS[3]!, cell: (row) => `${row.distance} mi` },
    ];
    await render(
      <Boxed
        columns={columns}
        stacked={{ primary: "region", secondary: ["report", "trail"], trailing: "distance" }}
      />,
    );
    expect(linesOf()[0]).toBe("Foothills | 2026-12-14 · Cedar Hollow | 4.2 mi");
  });

  it("shows an icon, hidden from screen readers", async () => {
    await render(<Boxed stacked={{ icon: () => <Icon name="list" /> }} />);
    const icon = query(".tl-data-table__stacked-icon");
    expect(icon.getAttribute("aria-hidden")).toBe("true");
    expect(icon.querySelector("svg")).not.toBeNull();
    expect(stackedRows()[0]!.textContent).toContain("Cedar Hollow");
  });

  it("cuts long lines with an ellipsis", async () => {
    const long = [{ ...TRAILS[0]!, trail: "Cedar Hollow Loop by the Old Mill and the North Fork" }];
    await render(<Boxed width={300} rows={long} />);
    const primary = query(".tl-data-table__primary");
    expect(getComputedStyle(primary).textOverflow).toBe("ellipsis");
    expect(primary.scrollWidth).toBeGreaterThan(primary.clientWidth);
    expect(primary.getBoundingClientRect().height).toBeLessThan(30);
  });

  it("skips empty parts", async () => {
    await render(<Boxed rows={[{ ...TRAILS[0]!, region: "" }]} />);
    expect(linesOf()[0]).toBe("Cedar Hollow | 2026-12-14 | 4.2");
  });

  it("ignores unknown keys in `stacked`", async () => {
    await render(
      <Boxed stacked={{ primary: "nope", secondary: ["nope", "region"], trailing: "nope" }} />,
    );
    expect(linesOf()[0]).toBe("Cedar Hollow | Foothills | 4.2");
  });
});

/** A trail reported at this time. */
const at = (report: unknown, id: string): Trail => ({ ...TRAILS[0]!, id, report });

describe("groups", () => {
  it("groups by a column's value, each a list named by its heading", async () => {
    const screen = await render(<Boxed groupBy="status" />);
    expect(headings()).toEqual(["Open", "Closed"]);
    const open = screen.getByRole("list", { name: "Open" });
    expect(open.getByRole("button").elements()).toHaveLength(2);
    expect(
      screen.getByRole("list", { name: "Closed" }).getByRole("button").elements(),
    ).toHaveLength(1);
    expect(screen.getByRole("list", { name: "Trail reports" }).element()).toBe(
      query(".tl-data-table__list"),
    );
    // Its heading shows the status: the default second line leaves it out, as it does here anyway.
    expect(linesOf()[0]).toBe("Cedar Hollow | Foothills · 2026-12-14 | 4.2");
  });

  it("leaves the group's column out of the default second line", async () => {
    await render(<Boxed groupBy="region" />);
    expect(linesOf()[0]).toBe("Cedar Hollow | 2026-12-14 · Open | 4.2");
  });

  it("puts the group's column back in the second line when another sort hides the groups", async () => {
    const screen = await render(
      <Boxed groupBy="region" sort={{ key: "trail", direction: "ascending" }} />,
    );
    expect(headings()).toEqual([]);
    expect(linesOf()[0]).toBe("Cedar Hollow | Foothills · 2026-12-14 | 4.2");
    await screen.rerender(
      <Boxed groupBy="region" sort={{ key: "region", direction: "ascending" }} />,
    );
    expect(linesOf()[0]).toBe("Cedar Hollow | 2026-12-14 · Open | 4.2");
  });

  it("repeats a heading for rows out of order", async () => {
    await render(<Boxed groupBy="status" rows={[TRAILS[0]!, TRAILS[2]!, TRAILS[1]!]} />);
    expect(headings()).toEqual(["Open", "Closed", "Open"]);
  });

  it("shows no groups while sorted by another column (D-384)", async () => {
    const screen = await render(
      <Boxed groupBy="status" sort={{ key: "trail", direction: "ascending" }} />,
    );
    expect(headings()).toEqual([]);
    expect(stackedRows()).toHaveLength(3);
    await screen.rerender(
      <Boxed groupBy="status" sort={{ key: "status", direction: "descending" }} />,
    );
    expect(headings()).toEqual(["Open", "Closed"]);
    await screen.rerender(<Boxed groupBy="status" sort={null} />);
    expect(headings()).toEqual(["Open", "Closed"]);
  });

  it("groups dates by day: a Date, a time in ms and an ISO string, either side of midnight", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date(2026, 11, 18, 0, 30));
    const rows = [
      at(new Date(2026, 11, 18, 0, 10), "a"),
      at(new Date(2026, 11, 17, 23, 50).getTime(), "b"),
      at("2026-12-17", "c"),
      at("2026-12-16", "d"),
      at(new Date(2025, 5, 1, 12), "e"),
    ];
    await render(<Boxed groupBy="report" rows={rows} />);
    expect(headings()).toEqual([
      "Today",
      "Yesterday",
      STACKED_TEXT.day(new Date(2026, 11, 16), true),
      STACKED_TEXT.day(new Date(2025, 5, 1), false),
    ]);
    expect(headings()[3]).toContain("2025");
    expect(headings()[2]).not.toContain("2026");
  });

  it("keeps a focused row clear of its group's stuck heading", async () => {
    await render(<Boxed groupBy="status" rows={MANY} total={60} footer="scroll" maxHeight={300} />);
    query(".tl-data-table__scroll").scrollTop = 900;
    stackedRows()[20]!.focus();
    await userEvent.keyboard("{ArrowUp}".repeat(8));
    await expect.poll(() => document.activeElement).toBe(stackedRows()[12]);
    const heading = query(".tl-data-table__group-heading");
    await expect
      .poll(
        () =>
          stackedRows()[12]!.getBoundingClientRect().top - heading.getBoundingClientRect().bottom,
      )
      .toBeGreaterThanOrEqual(-0.5);
  });

  it("puts unreadable dates and empty values under Other", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date(2026, 11, 18, 12));
    const screen = await render(
      <Boxed
        groupBy="report"
        rows={[
          at("2026-12-18", "a"),
          at("not a date", "b"),
          at(Number.NaN, "c"),
          at(new Date("nope"), "d"),
        ]}
      />,
    );
    expect(headings()).toEqual(["Today", "Other"]);
    await screen.rerender(<Boxed groupBy="region" rows={[{ ...TRAILS[0]!, region: "" }]} />);
    expect(headings()).toEqual(["Other"]);
  });

  it("ignores an unknown groupBy key", async () => {
    await render(<Boxed groupBy="nope" />);
    expect(headings()).toEqual([]);
    expect(stackedRows()).toHaveLength(3);
  });

  it("sticks the heading while its group scrolls", async () => {
    await render(
      <Boxed
        groupBy="status"
        rows={MANY.slice(0, 50)}
        total={60}
        footer="scroll"
        maxHeight={300}
      />,
    );
    const box = query(".tl-data-table__scroll");
    box.scrollTop = 400;
    await vi.waitFor(() => expect(box.scrollTop).toBe(400));
    const first = query(".tl-data-table__group-heading");
    expect(first.getBoundingClientRect().top).toBeCloseTo(box.getBoundingClientRect().top + 1, 0);
    expect(getComputedStyle(first).position).toBe("sticky");
  });
});

/** An element's left and right edges, to a tenth of a pixel. */
const edgesOf = (element: Element): number[] => {
  const { left, right } = element.getBoundingClientRect();
  return [left, right].map((edge) => Math.round(edge * 10) / 10);
};
/** The table's list or its wide box, and the row above it. */
const boxEdges = (): number[] => edgesOf(query(".tl-data-table__scroll"));
const toolsEdges = (): number[] => edgesOf(query(".tl-data-table__tools"));
/** A wide table's strip, inside the frame's 1px edge and its 8px padding (D-515). */
const stripEdges = (): number[] => [boxEdges()[0]! + 9, boxEdges()[1]! - 9];

/** Where the row's visible parts start and end, from the first one's edge to the last one's. */
const partEdges = (): number[] => {
  const parts = [...query(".tl-data-table__tools").children].map(edgesOf);
  return [
    Math.min(...parts.map(([left = 0]) => left)),
    Math.max(...parts.map(([, right = 0]) => right)),
  ];
};

describe.each(["ltr", "rtl"] as const)("the toolbar row, %s", (dir) => {
  it("ends where the list does, with search and Select, and with select mode's bar", async () => {
    await render(
      <div dir={dir}>
        <Picking searchLabel="Search trails" />
      </div>,
    );
    // The list's own edge is the box around it.
    const list = boxEdges();
    expect(query(".tl-data-table__tools").children).toHaveLength(2);
    expect(partEdges()).toEqual(list);
    await userEvent.click(theSelectButton());
    expect(edgesOf(selectBar()!)).toEqual(list);
    await userEvent.click(rowOf("t1"));
    expect(barCount()).toBe("1 selected");
    expect(edgesOf(selectBar()!)).toEqual(list);
  });

  it("is as wide as the list with the filter button alone, which starts it", async () => {
    await render(
      <div dir={dir}>
        <Boxed />
      </div>,
    );
    expect(toolsEdges()).toEqual(boxEdges());
    const start = dir === "ltr" ? 0 : 1;
    expect(edgesOf(sheetButton())[start]).toBe(boxEdges()[start]);
  });

  it("lines up in a wide table without View, and keeps 8px before View with it", async () => {
    const wide = { width: 900, searchLabel: "Search trails" };
    const screen = await render(
      <div dir={dir}>
        <Boxed {...wide} viewMenu={false} />
      </div>,
    );
    expect(isTable()).toBe(true);
    expect(toolsEdges()).toEqual(stripEdges());
    await screen.rerender(
      <div dir={dir}>
        <Boxed {...wide} />
      </div>,
    );
    const view = edgesOf(query(".tl-data-table__view"));
    const tools = toolsEdges();
    expect(
      dir === "ltr"
        ? [tools[0], view[0]! - tools[1]!, view[1]]
        : [view[0], tools[0]! - view[1]!, tools[1]],
    ).toEqual([stripEdges()[0], 8, stripEdges()[1]]);
  });
});

describe("the details sheet", () => {
  it.each([
    ["a click", async (row: HTMLElement) => userEvent.click(row)],
    [
      "Enter",
      async (row: HTMLElement) => {
        row.focus();
        await userEvent.keyboard("{Enter}");
      },
    ],
    [
      "Space",
      async (row: HTMLElement) => {
        row.focus();
        await userEvent.keyboard(" ");
      },
    ],
  ])("opens on %s", async (_, open) => {
    const screen = await render(<Boxed />);
    await open(rowOf("t2"));
    await expect.element(screen.getByRole("dialog", { name: "Lantern Ridge" })).toBeVisible();
  });

  it("shows every other field, and the trailing value large", async () => {
    const screen = await render(<Boxed defaultView={{ hidden: ["region"] }} />);
    await userEvent.click(rowOf("t1"));
    const dialog = screen.getByRole("dialog", { name: "Cedar Hollow" });
    await expect.element(dialog).toBeVisible();
    const fields = [...dialog.element().querySelectorAll(".tl-data-table__field")].map((field) =>
      [...field.children].map((part) => part.textContent),
    );
    expect(fields).toEqual([
      ["Region", "Foothills"],
      ["Last report", "2026-12-14"],
      ["Status", "Open"],
    ]);
    expect(query(".tl-data-table__details-value").textContent).toBe("4.2");
    expect([...dialog.element().querySelectorAll("button, a")].map((b) => b.textContent)).toEqual([
      "Close",
    ]);
  });

  it.each([
    ["Open as a button", { onRowOpen: () => {} }],
    ["Open as a link", { rowHref: (row: Trail) => `#trail-${row.id}` }],
    ["row actions only", {}],
  ])("starts focus on its title, not an action: %s (D-442)", async (_, props) => {
    await render(<Boxed {...props} rowActions={[{ label: "Mark done", onSelect: () => {} }]} />);
    const seen: EventTarget[] = [];
    const note = (event: FocusEvent): void => {
      if (event.target instanceof Element && event.target.closest("dialog") !== null) {
        seen.push(event.target);
      }
    };
    document.addEventListener("focusin", note);
    rowOf("t2").focus();
    await userEvent.keyboard("{Enter}");
    await vi.waitFor(() => expect(sheet()).not.toBeNull());
    await wait(100);
    document.removeEventListener("focusin", note);
    expect(seen).toEqual([query("h2", dialog())]);
    expect(document.activeElement).toBe(query("h2", dialog()));
  });

  it("Open calls onRowOpen after the sheet closes, with focus back on the row", async () => {
    const seen: [string, string | undefined, boolean][] = [];
    const screen = await render(
      <Boxed
        onRowOpen={(row) => seen.push([row.id, focusedKey(), sheet() === null])}
        stackedText={{ open: "Open trail" }}
      />,
    );
    await userEvent.click(rowOf("t2"));
    const buttons = screen.getByRole("dialog").getByRole("button").elements();
    expect(buttons.map((button) => button.textContent)).toEqual(["Open trail", "Close"]);
    await screen.getByRole("button", { name: "Open trail" }).click();
    expect(seen).toEqual([["t2", "t2", true]]);
  });

  it("Open is a link with rowHref, drawn by renderLink", async () => {
    const screen = await render(
      <Boxed
        rowHref={(row) => `#trail-${row.id}`}
        renderLink={(link) => <a {...link} data-router="" />}
      />,
    );
    await userEvent.click(rowOf("t3"));
    const link = screen.getByRole("link", { name: "Open" });
    await expect.element(link).toBeVisible();
    expect(link.element().getAttribute("href")).toBe("#trail-t3");
    expect(link.element().hasAttribute("data-router")).toBe(true);
    // Button's ghost look, as the other rows (D-447).
    expect(link.element().dataset["variant"]).toBe("ghost");
    await link.click();
    await vi.waitFor(() => expect(location.hash).toBe("#trail-t3"));
    await vi.waitFor(() => expect(sheet()).toBeNull());
    expect(focusedKey()).toBe("t3");
    history.replaceState(null, "", location.pathname);
  });

  it.each([
    ["Ctrl", "click", { ctrlKey: true }],
    ["⌘", "click", { metaKey: true }],
    ["Shift", "click", { shiftKey: true }],
    ["Alt", "click", { altKey: true }],
    // Browsers send a middle click as its own event.
    ["the middle button", "auxclick", { button: 1 }],
  ])("stays open when Open is clicked with %s, which opens it elsewhere", async (_, type, held) => {
    const screen = await render(<Boxed rowHref={(row) => `#trail-${row.id}`} />);
    /** Opens the row's sheet, and clicks Open. */
    const clickOpen = async (event: string, init: MouseEventInit = {}): Promise<void> => {
      await userEvent.click(rowOf("t3"));
      const link = screen.getByRole("link", { name: "Open" }).element();
      // The browser's own part, a new tab or a download, stays out of the test.
      link.addEventListener(event, (each) => each.preventDefault());
      link.dispatchEvent(new MouseEvent(event, { bubbles: true, cancelable: true, ...init }));
    };
    // A plain click closes the sheet: how long that takes here says how long to watch it stay open.
    await clickOpen("click");
    const clicked = performance.now();
    await expect.poll(sheet).toBeNull();
    const closing = performance.now() - clicked;
    await clickOpen(type, held);
    await wait(Math.max(100, closing * 2));
    expect(sheet()).not.toBeNull();
  });

  it("runs a row action after closing, keeping its tone", async () => {
    const seen: [string, string | undefined, boolean][] = [];
    const screen = await render(
      <Boxed
        rowActions={[
          {
            label: "Rename",
            onSelect: (row) => seen.push([row.id, focusedKey(), sheet() === null]),
          },
          { label: "Delete", tone: "danger", onSelect: () => {} },
        ]}
      />,
    );
    await userEvent.click(rowOf("t1"));
    const remove = screen.getByRole("button", { name: "Delete" }).element();
    expect(paint(getComputedStyle(remove).color)).toEqual(resolveToken("danger"));
    await screen.getByRole("button", { name: "Rename" }).click();
    expect(seen).toEqual([["t1", "t1", true]]);
  });

  it("Escape and Close give focus back to the row", async () => {
    const screen = await render(<Boxed />);
    rowOf("t2").focus();
    await userEvent.keyboard("{Enter}");
    await expect.element(screen.getByRole("dialog")).toBeVisible();
    await userEvent.keyboard("{Escape}");
    await vi.waitFor(() => expect(sheet()).toBeNull());
    expect(focusedKey()).toBe("t2");
    await userEvent.keyboard("{ArrowDown}{Enter}");
    await screen.getByRole("button", { name: "Close" }).click();
    await vi.waitFor(() => expect(sheet()).toBeNull());
    expect(focusedKey()).toBe("t3");
  });

  it("paused rows don't open", async () => {
    await render(<Boxed loading />);
    expect(rowOf("t1").getAttribute("aria-disabled")).toBe("true");
    await userEvent.click(rowOf("t1"), { force: true });
    rowOf("t1").focus();
    await userEvent.keyboard("{Enter}");
    expect(sheet()).toBeNull();
  });

  it("pauses an open sheet's buttons during a load, and shows the row's newest values", async () => {
    const onRowOpen = vi.fn<(row: Trail) => void>();
    const onSelect = vi.fn<(row: Trail) => void>();
    const props = { onRowOpen, rowActions: [{ label: "Rename", onSelect }] };
    const screen = await render(<Boxed {...props} />);
    await userEvent.click(rowOf("t1"));
    await screen.rerender(
      <Boxed
        {...props}
        loading
        rows={[{ ...TRAILS[0]!, region: "Lowlands" }, ...TRAILS.slice(1)]}
      />,
    );
    const open = screen.getByRole("button", { name: "Open" });
    await expect.element(open).toHaveAttribute("aria-disabled", "true");
    await expect.element(screen.getByText("Lowlands")).toBeVisible();
    await open.click({ force: true });
    await screen.getByRole("button", { name: "Rename" }).click({ force: true });
    expect([onRowOpen.mock.calls.length, onSelect.mock.calls.length]).toEqual([0, 0]);
    expect(sheet()).not.toBeNull();
    // Faded, with no hover or pressed look.
    const looks = await sequentially(actionRows(), async (row) =>
      sequentially([["hover"], ["hover", "active"]] as const, async (states) =>
        whileForced(row, states, () => {
          const style = getComputedStyle(row);
          return [style.opacity, style.backgroundColor, style.borderTopColor, style.transform];
        }),
      ),
    );
    expect(looks.flat()).toEqual(
      Array.from({ length: 4 }, () => ["0.5", "rgba(0, 0, 0, 0)", "rgba(0, 0, 0, 0)", "none"]),
    );
    await screen.getByRole("button", { name: "Close" }).click();
    await vi.waitFor(() => expect(sheet()).toBeNull());
  });

  it("closes the sheet when its row goes, with focus on the Tab-stop row", async () => {
    const screen = await render(<Boxed />);
    await userEvent.click(rowOf("t2"));
    await expect.element(screen.getByRole("dialog")).toBeVisible();
    await screen.rerender(<Boxed rows={[TRAILS[0]!, TRAILS[2]!]} />);
    await vi.waitFor(() => expect(sheet()).toBeNull());
    expect(focusedKey()).toBe("t1");
    // With no rows at all, the list takes focus.
    await userEvent.click(rowOf("t3"));
    await screen.rerender(<Boxed rows={[]} />);
    await vi.waitFor(() => expect(sheet()).toBeNull());
    expect(document.activeElement).toBe(query(".tl-data-table__list"));
  });

  it("closes the sheet on a switch to the table, with focus on the same row", async () => {
    const screen = await render(<Boxed />);
    await userEvent.click(rowOf("t2"));
    await expect.element(screen.getByRole("dialog")).toBeVisible();
    await screen.rerender(<Boxed width={800} />);
    await vi.waitFor(() => expect(sheet()).toBeNull());
    expect(document.activeElement?.tagName).toBe("TR");
    expect(focusedKey()).toBe("t2");
  });
});

/** An icon of this width, to test that labels line up whatever the icons. */
function Square({ size }: { size: number }): React.ReactNode {
  return (
    <svg width={size} height={16} viewBox="0 0 16 16">
      <path d="M0 0h16v16H0z" />
    </svg>
  );
}

/** Four row actions: icons of two widths, none, and a danger one. */
const MIXED_ACTIONS = [
  { label: "Mark done", icon: <Square size={16} />, onSelect: () => {} },
  { label: "Rename", onSelect: () => {} },
  { label: "Share", icon: <Square size={12} />, onSelect: () => {} },
  { label: "Delete", icon: <Icon name="trash" />, tone: "danger" as const, onSelect: () => {} },
];

/** Enough columns to make the sheet scroll. */
const MANY_COLUMNS: DataTableColumn<Trail>[] = [
  { key: "trail", label: "Trail" },
  ...Array.from({ length: 24 }, (_, index) => ({
    key: `extra${index}`,
    label: `Field ${index + 1}`,
    cell: () => `Value ${index + 1}`,
  })),
];

/** The details sheet's action rows, Open included. */
const actionRows = (): HTMLElement[] => [
  ...dialog().querySelectorAll<HTMLElement>(".tl-data-table__details-button"),
];
/** The action row with focus, if one has it. */
const focusedRow = (): Element | null =>
  actionRows().find((row) => row === document.activeElement) ?? null;
/** The focused action's name, if the sheet's foot or edge covers it. */
const coveredRow = (): string | null => {
  const row = focusedRow();
  const foot = query(".tl-sheet__actions", dialog()).getBoundingClientRect();
  const box = row?.getBoundingClientRect();
  const hidden =
    box !== undefined && (box.bottom > foot.top || box.top < dialog().getBoundingClientRect().top);
  return hidden ? (row?.textContent ?? "") : null;
};
/** Where an element's own text starts: its left edge, or its right one in right-to-left text. */
const textStart = (element: Element, dir = "ltr"): number => {
  const text = [...element.childNodes].find((node) => node.nodeType === Node.TEXT_NODE);
  if (text === undefined) {
    throw new Error("no text of its own");
  }
  const range = document.createRange();
  range.selectNodeContents(text);
  const box = range.getBoundingClientRect();
  return Math.round(dir === "rtl" ? box.right : box.left);
};
const closeButton = (): HTMLElement => query(".tl-data-table__details-close", dialog());
/** Opens a row's details with the keyboard, once its opening is over. */
const openDetails = async (key = "t1"): Promise<void> => {
  rowOf(key).focus();
  await userEvent.keyboard("{Enter}");
  await vi.waitFor(() => expect(sheet()).not.toBeNull());
  await Promise.all(
    dialog()
      .getAnimations({ subtree: true })
      .map((run) => run.finished),
  );
};

describe("the details sheet's actions (D-446)", () => {
  it.each([
    ["on a phone", 390],
    ["centred, for a narrow table in a wide window", 1280],
  ])("are full-width rows, Open first, then the app's order, %s", async (_, width) => {
    await page.viewport(width, 900);
    await render(<Boxed onRowOpen={() => {}} rowActions={MIXED_ACTIONS} />);
    await openDetails();
    const rows = actionRows();
    expect(rows.map((row) => row.textContent)).toEqual([
      "Open",
      "Mark done",
      "Rename",
      "Share",
      "Delete",
    ]);
    const boxes = rows.map((row) => row.getBoundingClientRect());
    // One under the other, all as wide as the fields and a little over.
    const fields = query(".tl-data-table__fields", dialog()).getBoundingClientRect();
    expect(new Set(boxes.map((box) => Math.round(box.width)))).toEqual(
      new Set([Math.round(fields.width) + 16]),
    );
    for (const [index, box] of boxes.entries()) {
      expect(box.height).toBeGreaterThanOrEqual(44);
      expect(box.top).toBeGreaterThanOrEqual(boxes[index - 1]?.bottom ?? fields.bottom);
    }
    // Each icon comes before its label.
    const icon = query("svg", rows[1]).getBoundingClientRect();
    expect(icon.right).toBeLessThan(textStart(rows[1]!));
    // Close is as wide as the fields, under everything.
    const close = closeButton().getBoundingClientRect();
    expect(Math.round(close.width)).toBe(Math.round(fields.width));
    expect(close.top).toBeGreaterThanOrEqual(boxes.at(-1)?.bottom ?? 0);
    expect(closeButton().dataset["variant"]).toBe("outline");
  });

  it.each([
    ["ltr", "a button", { onRowOpen: () => {} }],
    ["rtl", "a button", { onRowOpen: () => {} }],
    ["ltr", "a link", { rowHref: () => "#trail" }],
    ["rtl", "a link", { rowHref: () => "#trail" }],
  ])("line their labels up in %s, with Open as %s and only some icons", async (dir, _, opens) => {
    await render(
      <div dir={dir}>
        <Boxed {...opens} rowActions={MIXED_ACTIONS} />
      </div>,
    );
    await openDetails();
    expect(actionRows()).toHaveLength(5);
    expect(new Set(actionRows().map((row) => textStart(row, dir))).size).toBe(1);
  });

  it("start their labels where the fields' do when none has an icon", async () => {
    await render(
      <Boxed rowHref={() => "#trail"} rowActions={[{ label: "Rename", onSelect: () => {} }]} />,
    );
    await openDetails();
    const field = textStart(query(".tl-data-table__field > dt", dialog()));
    expect(actionRows().map((row) => textStart(row))).toEqual([field, field]);
  });

  it("have one line above them, and none between them or between fields", async () => {
    const screen = await render(<Boxed rowActions={MIXED_ACTIONS} />);
    await openDetails();
    const lines = (): string[] =>
      [...dialog().querySelectorAll(".tl-sheet__body *, .tl-sheet__actions")]
        .filter((part) => {
          const style = getComputedStyle(part);
          return (["Top", "Bottom"] as const).some(
            (side) =>
              style[`border${side}Width`] !== "0px" &&
              paint(style[`border${side}Color`]).join() !== paint("transparent").join() &&
              !style[`border${side}Color`].endsWith(", 0)"),
          );
        })
        .filter((part) => !part.matches(".tl-button, .tl-button *"))
        .map((part) => part.className);
    expect(lines()).toEqual(["tl-data-table__details-actions"]);
    const list = getComputedStyle(query(".tl-data-table__details-actions", dialog()));
    expect([list.borderTopWidth, list.borderBottomWidth]).toEqual(["1px", "0px"]);
    expect(paint(list.borderTopColor)).toEqual(resolveToken("border"));
    // At rest a row has no edge or fill.
    for (const row of actionRows()) {
      const style = getComputedStyle(row);
      expect([style.borderTopColor, style.backgroundColor]).toEqual([
        "rgba(0, 0, 0, 0)",
        "rgba(0, 0, 0, 0)",
      ]);
    }
    // With nothing to do, there's no list and no line.
    await userEvent.keyboard("{Escape}");
    await screen.rerender(<Boxed />);
    await openDetails();
    expect(dialog().querySelector(".tl-data-table__details-actions")).toBeNull();
    expect(lines()).toEqual([]);
  });

  it("wrap a long label, and fit a 320px screen", async () => {
    await page.viewport(320, 700);
    await render(
      <Boxed
        width={300}
        rowActions={[
          { label: "Send this report to everyone who follows the trail", onSelect: () => {} },
          { label: "Unbreakable".repeat(6), icon: <Icon name="copy" />, onSelect: () => {} },
        ]}
      />,
    );
    await openDetails();
    expect(dialog().scrollWidth).toBeLessThanOrEqual(dialog().clientWidth);
    for (const row of actionRows()) {
      expect(row.getBoundingClientRect().height).toBeGreaterThan(50);
      expect(row.scrollWidth).toBeLessThanOrEqual(row.clientWidth);
    }
  });
});

/** Whether Close is wholly inside the sheet's box, and on top there. */
const closeShows = (): boolean => {
  const box = closeButton().getBoundingClientRect();
  const panel = dialog().getBoundingClientRect();
  const top = document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2);
  return box.top >= panel.top && box.bottom <= panel.bottom && closeButton().contains(top);
};
/** Where the details sheet's last field ends. */
const lastFieldEnds = (): number =>
  [...dialog().querySelectorAll(".tl-data-table__field")].at(-1)?.getBoundingClientRect().bottom ??
  Infinity;

describe("the details sheet's Close (D-446)", () => {
  it.each([390, 1280])("stays in view at %ipx while the rest scrolls", async (width) => {
    await page.viewport(width, 500);
    await render(<Boxed columns={MANY_COLUMNS} rowActions={MIXED_ACTIONS} />);
    await openDetails();
    const panel = dialog();
    expect(panel.scrollHeight).toBeGreaterThan(panel.clientHeight);
    const shown = [0, panel.scrollHeight / 2, panel.scrollHeight].map((top) => {
      panel.scrollTop = top;
      return [
        closeShows(),
        Math.round(
          panel.getBoundingClientRect().bottom - closeButton().getBoundingClientRect().bottom,
        ),
      ];
    });
    // The same place each time: the panel's 16px padding and its 1px edge.
    expect(shown).toEqual([
      [true, 17],
      [true, 17],
      [true, 17],
    ]);
    // Scrolled, 12px of fill stays under the title (D-611).
    await expect.poll(() => titleGap(panel)).toBe(12);
    // At the end, the last action is clear of it.
    const last = actionRows().at(-1)?.getBoundingClientRect().bottom ?? Infinity;
    expect(last).toBeLessThanOrEqual(closeButton().getBoundingClientRect().top);
  });

  it("never covers the control that gets keyboard focus", async () => {
    await page.viewport(390, 400);
    await render(<Boxed columns={MANY_COLUMNS} rowActions={MIXED_ACTIONS} />);
    await openDetails();
    const reached = new Set<string>();
    for (const key of [
      ...Array.from({ length: 6 }, () => "{Tab}"),
      ...Array.from({ length: 6 }, () => "{Shift>}{Tab}{/Shift}"),
    ]) {
      // oxlint-disable-next-line no-await-in-loop -- key presses happen in order
      await userEvent.keyboard(key);
      // WebKit scrolls to it a moment after the key.
      // oxlint-disable-next-line no-await-in-loop -- as above
      await expect.poll(coveredRow).toBeNull();
      const active = focusedRow();
      if (active !== null) {
        reached.add(active.textContent);
      }
    }
    expect([...reached].toSorted()).toEqual(["Delete", "Mark done", "Rename", "Share"]);
  });

  it("leaves the fields to the keyboard's scrolling, with no actions to move to", async () => {
    await page.viewport(390, 400);
    await render(<Boxed columns={MANY_COLUMNS} />);
    await openDetails();
    expect(document.activeElement?.tagName).toBe("H2");
    await userEvent.keyboard("{End}");
    // WebKit's scroll is animated, and took up to 1.4 seconds on a busy machine: `vi.waitFor` gives up at one.
    await expect
      .poll(() => lastFieldEnds() - closeButton().getBoundingClientRect().top)
      .toBeLessThanOrEqual(0);
  });
});

describe("keyboard and screen readers", () => {
  it("rows are one Tab stop, with arrow keys and the hint", async () => {
    const screen = await render(<Between />);
    // From the Sort button, the one Tab stop before the rows (D-393).
    sheetButton().focus();
    await userEvent.keyboard("{Tab}");
    expect(focusedKey()).toBe("t1");
    const hint = document.getElementById(rowOf("t1").getAttribute("aria-describedby") ?? "");
    expect(hint?.textContent).toBe("Up and Down move between rows.");
    await userEvent.keyboard("{ArrowDown}");
    expect(focusedKey()).toBe("t2");
    expect(rowOf("t2").hasAttribute("aria-describedby")).toBe(false);
    await userEvent.keyboard("{End}");
    expect(focusedKey()).toBe("t3");
    await userEvent.keyboard("{Home}");
    expect(focusedKey()).toBe("t1");
    await userEvent.keyboard("{ArrowDown}{Tab}");
    expect(document.activeElement?.textContent).toBe("After");
    // Back in at the row used last.
    await userEvent.keyboard("{Shift>}{Tab}{/Shift}");
    expect(focusedKey()).toBe("t2");
    expect(screen.getByRole("button", { name: /Lantern Ridge/ }).elements()).toHaveLength(1);
  });

  it("moves across groups", async () => {
    await render(<Boxed groupBy="status" />);
    rowOf("t2").focus();
    await userEvent.keyboard("{ArrowDown}");
    expect(focusedKey()).toBe("t3");
    await userEvent.keyboard("{ArrowUp}{ArrowUp}");
    expect(focusedKey()).toBe("t1");
  });

  it("gives the full count with a footer, and each group's own with groups", async () => {
    const screen = await render(
      <Boxed rows={MANY.slice(10, 20)} footer="pager" total={60} page={2} />,
    );
    const items = [...document.querySelectorAll(".tl-data-table__item")];
    expect(items.map((item) => item.getAttribute("aria-posinset")).slice(0, 2)).toEqual([
      "11",
      "12",
    ]);
    expect(items[0]?.getAttribute("aria-setsize")).toBe("60");
    await screen.rerender(
      <Boxed rows={MANY.slice(10, 20)} footer="pager" total={60} page={2} groupBy="status" />,
    );
    expect(document.querySelector(".tl-data-table__item[aria-setsize]")).toBeNull();
  });

  it("names the list and its rows, and marks a later load", async () => {
    const screen = await render(<Boxed />);
    const list = screen.getByRole("list", { name: "Trail reports" });
    await expect.element(list).toBeVisible();
    expect(list.getByRole("listitem").elements()).toHaveLength(3);
    await expect
      .element(screen.getByRole("button", { name: "Cedar Hollow Foothills · 2026-12-14 4.2" }))
      .toBeVisible();
    await screen.rerender(<Boxed loading />);
    expect(list.element().getAttribute("aria-busy")).toBe("true");
  });
});

/** The pager, with the page kept here. */
function Paged(): React.ReactNode {
  const [shown, setShown] = useState(1);
  return (
    <Boxed
      rows={MANY.slice((shown - 1) * 10, shown * 10)}
      total={60}
      footer="pager"
      page={shown}
      onPageChange={setShown}
    />
  );
}

/** The footer shown: the pager's look, `scroll` for the end note, or `null`. */
const footerLook = (): string | null =>
  document.querySelector("[role='group'][aria-label='Pages']")?.getAttribute("data-look") ??
  (document.querySelector(".tl-data-table__end") === null ? null : "scroll");

/** Ten rows of sixty in a box of this width, with this footer. */
const drawFooter = (width: number, footer: DataTableFooter): React.ReactNode => (
  <Boxed width={width} rows={MANY.slice(0, 10)} total={60} footer={footer} />
);
const capsuleBox = (): DOMRect => query(".tl-data-table__capsule").getBoundingClientRect();
const lastRow = (): DOMRect => stackedRows().at(-1)!.getBoundingClientRect();

describe("footers", () => {
  it("one footer value applies to both layouts", async () => {
    const screen = await render(<Boxed width={800} rows={MANY} total={60} footer="pager" />);
    expect(footerLook()).toBe("wide");
    await screen.rerender(<Boxed width={360} rows={MANY} total={60} footer="pager" />);
    await vi.waitFor(() => expect(footerLook()).toBe("row"));
    await screen.rerender(<Boxed width={360} rows={MANY} total={60} footer="scroll" />);
    expect(footerLook()).toBe("scroll");
    await screen.rerender(<Boxed width={800} rows={MANY} total={60} footer="scroll" />);
    await vi.waitFor(() => expect(isTable()).toBe(true));
    expect(footerLook()).toBe("scroll");
    await screen.rerender(<Boxed width={800} rows={MANY} total={60} />);
    expect(footerLook()).toBeNull();
  });

  it("`{ wide, phone }` picks each layout's footer as the box resizes", async () => {
    const screen = await render(drawFooter(800, { wide: "pager", phone: "capsule" }));
    expect(footerLook()).toBe("wide");
    await screen.rerender(drawFooter(360, { wide: "pager", phone: "capsule" }));
    await vi.waitFor(() => expect(footerLook()).toBe("capsule"));
    await screen.rerender(drawFooter(360, { wide: "scroll", phone: "pager" }));
    expect(footerLook()).toBe("row");
    await screen.rerender(drawFooter(800, { wide: "scroll", phone: "pager" }));
    await vi.waitFor(() => expect(footerLook()).toBe("scroll"));
  });

  it("capsule only as the phone value", () => {
    // @ts-expect-error The capsule is a phone footer only.
    const one: DataTableFooter = "capsule";
    // @ts-expect-error The capsule is a phone footer only.
    const wide: DataTableFooter = { wide: "capsule", phone: "pager" };
    // @ts-expect-error Both layouts are named.
    const half: DataTableFooter = { phone: "scroll" };
    const phone: DataTableFooter = { wide: "pager", phone: "capsule" };
    expect([one, wide, half, phone]).toHaveLength(4);
  });

  it("calls onFooterChange when pager turns to scroll and back", async () => {
    const onFooterChange = vi.fn<(loading: "pager" | "scroll") => void>();
    const draw = (width: number): React.ReactNode => (
      <Boxed
        width={width}
        rows={MANY.slice(0, 10)}
        total={60}
        footer={{ wide: "pager", phone: "scroll" }}
        onFooterChange={onFooterChange}
      />
    );
    const screen = await render(draw(800));
    expect(onFooterChange).not.toHaveBeenCalled();
    await screen.rerender(draw(360));
    await vi.waitFor(() => expect(onFooterChange.mock.calls).toEqual([["scroll"]]));
    await screen.rerender(draw(800));
    await vi.waitFor(() => expect(onFooterChange.mock.calls).toEqual([["scroll"], ["pager"]]));
    // A change of `footer` itself is the app's own: nothing to tell it.
    await screen.rerender(
      <Boxed
        width={800}
        rows={MANY.slice(0, 10)}
        total={60}
        footer="scroll"
        onFooterChange={onFooterChange}
      />,
    );
    expect(footerLook()).toBe("scroll");
    expect(onFooterChange).toHaveBeenCalledTimes(2);
  });

  it("keeps the page and calls nothing between pager and capsule", async () => {
    const onFooterChange = vi.fn<(loading: "pager" | "scroll") => void>();
    const onPageChange = vi.fn<(page: number) => void>();
    const draw = (width: number, phone: "pager" | "capsule"): React.ReactNode => (
      <Boxed
        width={width}
        rows={MANY.slice(20, 30)}
        total={60}
        defaultPage={3}
        footer={{ wide: "pager", phone }}
        onFooterChange={onFooterChange}
        onPageChange={onPageChange}
      />
    );
    const screen = await render(draw(800, "capsule"));
    expect(query(".tl-data-table__range").textContent).toBe("21–30 of 60");
    await screen.rerender(draw(360, "capsule"));
    await vi.waitFor(() => expect(footerLook()).toBe("capsule"));
    expect(query(".tl-data-table__range").textContent).toBe("3 of 6");
    await screen.rerender(draw(360, "pager"));
    expect(query(".tl-data-table__range").textContent).toBe("21–30 of 60");
    await screen.rerender(draw(800, "pager"));
    await vi.waitFor(() => expect(footerLook()).toBe("wide"));
    expect(query(".tl-data-table__range").textContent).toBe("21–30 of 60");
    expect(onFooterChange).not.toHaveBeenCalled();
    expect(onPageChange).not.toHaveBeenCalled();
  });

  it("calls it once before the first paint when a narrow box's way differs, and not when it's the same", () => {
    const onFooterChange = vi.fn<(loading: "pager" | "scroll") => void>();
    const holder = document.createElement("div");
    document.body.append(holder);
    const app = createRoot(holder);
    try {
      flushSync(() =>
        app.render(
          <Boxed
            rows={MANY.slice(0, 10)}
            total={60}
            footer={{ wide: "pager", phone: "scroll" }}
            onFooterChange={onFooterChange}
          />,
        ),
      );
      // Nothing has painted yet: the app already knows to load the first rows to scroll.
      expect(onFooterChange.mock.calls).toEqual([["scroll"]]);
      app.unmount();
      onFooterChange.mockClear();
      const again = createRoot(holder);
      flushSync(() =>
        again.render(
          <Boxed
            rows={MANY.slice(0, 10)}
            total={60}
            footer={{ wide: "pager", phone: "capsule" }}
            onFooterChange={onFooterChange}
          />,
        ),
      );
      expect(footerLook()).toBe("capsule");
      again.unmount();
      expect(onFooterChange).not.toHaveBeenCalled();
    } finally {
      holder.remove();
    }
  });

  it("starts over on a change: page 1, the top, and a standing request dropped", async () => {
    const onFooterChange = vi.fn<(loading: "pager" | "scroll") => void>();
    const onPageChange = vi.fn<(page: number) => void>();
    // A request for more that never settles, so it would stand until dropped.
    const onLoadMore = vi.fn<() => Promise<void>>(() => new Promise<void>(() => {}));
    // The rows stay the same throughout, so only the start-over can explain what changes.
    const draw = (width: number): React.ReactNode => (
      <Boxed
        width={width}
        rows={MANY.slice(0, 20)}
        total={60}
        defaultPage={3}
        maxHeight={300}
        footer={{ wide: "scroll", phone: "pager" }}
        onFooterChange={onFooterChange}
        onPageChange={onPageChange}
        onLoadMore={onLoadMore}
      />
    );
    const screen = await render(draw(800));
    const box = query(".tl-data-table__scroll");
    box.scrollTop = box.scrollHeight;
    await vi.waitFor(() => expect(onLoadMore).toHaveBeenCalledTimes(1));
    expect(box.scrollTop).toBeGreaterThan(0);
    await expect.poll(() => query(".tl-data-table__end").textContent).toBe("Loading more…");
    // To the phone's pager: page 1, though the app's first page was 3, with no onPageChange, and at
    // the top.
    await screen.rerender(draw(360));
    await vi.waitFor(() => expect(onFooterChange.mock.calls).toEqual([["pager"]]));
    expect(query(".tl-data-table__range").textContent).toBe("1–10 of 60");
    expect(onPageChange).not.toHaveBeenCalled();
    expect(box.scrollTop).toBe(0);
    // Back to endless scroll with the same rows: the old request is gone, not "Loading more…".
    await screen.rerender(draw(800));
    await vi.waitFor(() => expect(onFooterChange.mock.calls).toEqual([["pager"], ["scroll"]]));
    expect(box.scrollTop).toBe(0);
    expect(query(".tl-data-table__end").textContent).toBe("Showing 20 of 60");
    expect(onLoadMore).toHaveBeenCalledTimes(1);
  });

  it("trims the selection once the new rows land after a change", async () => {
    const onSelectionChange = vi.fn<(keys: string[]) => void>();
    const draw = (width: number, rows: Trail[]): React.ReactNode => (
      <Boxed
        width={width}
        rows={rows}
        total={60}
        footer={{ wide: "scroll", phone: "pager" }}
        onFooterChange={() => {}}
        selectionActions={[{ label: "Edit", onSelect: () => {} }]}
        onSelectionChange={onSelectionChange}
      />
    );
    const screen = await render(draw(800, MANY.slice(0, 20)));
    await screen.getByRole("checkbox", { name: "Select Trail 1" }).click();
    await screen.getByRole("checkbox", { name: "Select Trail 12" }).click();
    // Kept through the switch, which would clear it as a page move, until the new rows land.
    await screen.rerender(draw(360, MANY.slice(0, 20)));
    await vi.waitFor(() => expect(isStacked()).toBe(true));
    expect(onSelectionChange.mock.calls).toEqual([[["m1"]], [["m1", "m12"]]]);
    await screen.rerender(draw(360, MANY.slice(0, 10)));
    await vi.waitFor(() => expect(onSelectionChange).toHaveBeenLastCalledWith(["m1"]));
    expect(onSelectionChange).toHaveBeenCalledTimes(3);
  });
});

/** Pages through MANY, keeping the page, with the phone footer given. */
function PhonePaged({
  phone = "pager",
  first = 1,
}: {
  phone?: "pager" | "capsule";
  first?: number;
}): React.ReactNode {
  const [shown, setShown] = useState(first);
  return (
    <Boxed
      rows={MANY.slice((shown - 1) * 10, shown * 10)}
      total={60}
      footer={{ wide: "pager", phone }}
      page={shown}
      onPageChange={setShown}
    />
  );
}

/** Each state's props: first load, No data, No results and Error (D-248). */
const STATES: [string, Partial<DataTableProps<Trail>>][] = [
  ["first load", { rows: [], loading: true }],
  ["No data", { rows: [] }],
  ["No results", { rows: [], searchLabel: "Search trails", search: "zzz" }],
  ["Error", { rows: [], error: FAILED, onRetry: () => {} }],
];

const PHONE_PAGERS = ["pager", "capsule"] as const;
/** Whether each paging chevron is flipped. */
const flipped = (): boolean[] =>
  [...document.querySelectorAll(".tl-data-table__chevron")].map(
    (icon) => getComputedStyle(icon).transform !== "none",
  );

describe("phone pagers", () => {
  it("the pager row shows the range and pages with Previous and Next", async () => {
    const screen = await render(<PhonePaged first={2} />);
    const group = screen.getByRole("group", { name: "Pages" });
    expect(footerLook()).toBe("row");
    const range = query(".tl-data-table__range");
    expect(range.textContent).toBe("11–20 of 60");
    expect(range.getAttribute("aria-live")).toBe("polite");
    // No Rows per page on phones.
    expect(group.getByRole("button").elements()).toHaveLength(2);
    await group.getByRole("button", { name: "Next page" }).click();
    expect(range.textContent).toBe("21–30 of 60");
    expect(linesOf()[0]?.startsWith("Trail 21 |")).toBe(true);
    await group.getByRole("button", { name: "Previous page" }).click();
    await group.getByRole("button", { name: "Previous page" }).click();
    expect(range.textContent).toBe("1–10 of 60");
    await expect.element(group.getByRole("button", { name: "Previous page" })).toBeDisabled();
    // Round, 44px, icon-only, and named by a tooltip that repeats the name.
    const next = query("[aria-label='Next page']");
    expect(next.getBoundingClientRect().height).toBe(44);
    expect(next.getBoundingClientRect().width).toBe(44);
    expect(next.textContent).toBe("");
    await userEvent.hover(next);
    await vi.waitFor(() =>
      expect(query(".tl-tooltip__text:popover-open").textContent).toBe("Next page"),
    );
  });

  it('the capsule shows "2 of 6" and pages', async () => {
    const screen = await render(<PhonePaged phone="capsule" first={2} />);
    const group = screen.getByRole("group", { name: "Pages" });
    expect(footerLook()).toBe("capsule");
    const where = query(".tl-data-table__capsule .tl-data-table__range");
    expect(where.textContent).toBe("2 of 6");
    expect(where.getAttribute("aria-live")).toBe("polite");
    await group.getByRole("button", { name: "Next page" }).click();
    expect(where.textContent).toBe("3 of 6");
    expect(linesOf()[0]?.startsWith("Trail 21 |")).toBe(true);
    await group.getByRole("button", { name: "Previous page" }).click();
    expect(where.textContent).toBe("2 of 6");
    const capsule = query(".tl-data-table__capsule");
    const look = getComputedStyle(capsule);
    expect(paint(look.backgroundColor)).toEqual(resolveToken("card"));
    expect(paint(look.borderTopColor)).toEqual(resolveToken("input"));
    expect(look.boxShadow).not.toBe("none");
    expect(query("[aria-label='Next page']", capsule).getBoundingClientRect().height).toBe(44);
  });

  it.each(PHONE_PAGERS)("flips the chevrons in right-to-left text (%s)", async (phone) => {
    const screen = await render(
      <div dir="rtl">
        <Boxed rows={MANY.slice(0, 10)} total={60} footer={{ wide: "pager", phone }} />
      </div>,
    );
    expect(flipped()).toEqual([true, true]);
    await screen.rerender(
      <div dir="ltr">
        <Boxed rows={MANY.slice(0, 10)} total={60} footer={{ wide: "pager", phone }} />
      </div>,
    );
    expect(flipped()).toEqual([false, false]);
  });

  it.each(PHONE_PAGERS)("moves focus off a button as it turns off (%s)", async (phone) => {
    const draw = (total: number): React.ReactNode => (
      <Boxed rows={MANY.slice(0, 10)} total={total} footer={{ wide: "pager", phone }} />
    );
    const screen = await render(draw(20));
    const group = screen.getByRole("group", { name: "Pages" });
    await group.getByRole("button", { name: "Next page" }).click();
    // Next turned off on the last page: focus is on Previous.
    expect(document.activeElement?.getAttribute("aria-label")).toBe("Previous page");
    await group.getByRole("button", { name: "Previous page" }).click();
    expect(document.activeElement?.getAttribute("aria-label")).toBe("Next page");
    // Both off: no Rows per page to go to, so the rows take it.
    await screen.rerender(draw(10));
    await vi.waitFor(() => expect(focusedKey()).toBe("m1"));
    expect(document.activeElement?.matches(".tl-data-table__stacked-row")).toBe(true);
  });

  it.each(
    STATES.flatMap(([state, props]) => PHONE_PAGERS.map((phone) => [state, phone, props] as const)),
  )("hides the phone pager in %s (%s)", async (_, phone, props) => {
    const screen = await render(<Boxed total={60} footer={{ wide: "pager", phone }} {...props} />);
    expect(document.querySelector("[role='group'][aria-label='Pages']")).toBeNull();
    expect(document.querySelector(".tl-data-table__dock")).toBeNull();
    // With rows back, it shows.
    await screen.rerender(<Boxed total={60} footer={{ wide: "pager", phone }} />);
    expect(footerLook()).toBe(phone === "pager" ? "row" : "capsule");
  });

  it("the capsule sticks to the foot of the page and of a scrolling parent, then rests below the last row", async () => {
    const tall = <Boxed rows={MANY} total={600} footer={{ wide: "pager", phone: "capsule" }} />;
    const screen = await render(tall);
    // The rows run past the window: it floats 12px above the window's foot, over them.
    expect(capsuleBox().bottom).toBeCloseTo(window.innerHeight - 12, 0);
    expect(lastRow().bottom).toBeGreaterThan(window.innerHeight);
    // At the end, it rests below the last row.
    window.scrollTo(0, document.documentElement.scrollHeight);
    await vi.waitFor(() => expect(capsuleBox().top).toBeGreaterThanOrEqual(lastRow().bottom));
    window.scrollTo(0, 0);
    await screen.unmount();

    // In an app's own scrolling box, the same at that box's foot.
    await render(
      <div data-testid="scroller" style={{ blockSize: 400, overflowY: "auto" }}>
        {tall}
      </div>,
    );
    const scroller = query("[data-testid='scroller']");
    const foot = scroller.getBoundingClientRect().bottom;
    expect(capsuleBox().bottom).toBeCloseTo(foot - 12, 0);
    scroller.scrollTop = scroller.scrollHeight;
    await vi.waitFor(() => expect(capsuleBox().top).toBeGreaterThanOrEqual(lastRow().bottom));
    expect(capsuleBox().bottom).toBeLessThanOrEqual(foot);
  });
});

/** The columns with their checklists' choices, so Region and Status filter (D-341). */
const FILTER_COLUMNS: DataTableColumn<Trail>[] = [
  { key: "trail", label: "Trail" },
  {
    key: "region",
    label: "Region",
    type: "options",
    options: [
      { value: "Foothills", count: 1 },
      { value: "North Ridge", count: 1 },
      { value: "River Valley", count: 1 },
    ],
  },
  { key: "report", label: "Last report", type: "date" },
  { key: "distance", label: "Distance", type: "number", unit: "mi" },
  {
    key: "status",
    label: "Status",
    type: "options",
    options: [{ value: "Open" }, { value: "Closed" }],
  },
];

/** Two filters, on Region and Distance. */
const TWO_ON = { region: { values: ["Foothills"] }, distance: { min: 2, max: 8 } };

/** The table, keeping its own filters and reporting each change. */
function Filtered(props: Partial<DataTableProps<Trail>> & { width?: number }): React.ReactNode {
  const [filters, setFilters] = useState<DataTableFilters>(props.defaultFilters ?? {});
  return (
    <Boxed
      searchLabel="Search trails"
      columns={FILTER_COLUMNS}
      {...props}
      filters={filters}
      onFiltersChange={(next) => {
        props.onFiltersChange?.(next);
        setFilters(next);
      }}
    />
  );
}

const sheetButton = (): HTMLButtonElement => {
  const button = query(".tl-data-table__sheet-button");
  if (!(button instanceof HTMLButtonElement)) {
    throw new Error("no filter button");
  }
  return button;
};
const chipTexts = (): string[] =>
  [...document.querySelectorAll(".tl-data-table__chip")].map((chip) => chip.textContent);

describe("filter button", () => {
  it("is named with the count of filters on, with a badge (D-237, D-393)", async () => {
    const screen = await render(
      <Boxed columns={FILTER_COLUMNS} searchLabel="Search trails" onFiltersChange={() => {}} />,
    );
    const named = (): [string | null, string | null] => [
      sheetButton().getAttribute("aria-label"),
      sheetButton().querySelector(".tl-input-button__count")?.textContent ?? null,
    ];
    expect(named()).toEqual(["Filter and sort", null]);
    expect(sheetButton().getAttribute("aria-haspopup")).toBe("dialog");
    await screen.rerender(
      <Boxed
        columns={FILTER_COLUMNS}
        searchLabel="Search trails"
        onFiltersChange={() => {}}
        filters={{ region: { values: ["Foothills"] } }}
      />,
    );
    expect(named()).toEqual(["Filter and sort, 1 filter on", "1"]);
    await screen.rerender(
      <Boxed
        columns={FILTER_COLUMNS}
        searchLabel="Search trails"
        onFiltersChange={() => {}}
        filters={TWO_ON}
      />,
    );
    expect(named()).toEqual(["Filter and sort, 2 filters on", "2"]);
    // In the search field, after it.
    expect(sheetButton().closest(".tl-input-group")?.querySelector("input")?.type).toBe("search");
  });

  it("counts only filters of shown columns that filter", async () => {
    await render(
      <Boxed
        searchLabel="Search trails"
        columns={[
          ...FILTER_COLUMNS.slice(0, 4),
          { key: "status", label: "Status", type: "options", filter: false },
        ]}
        onFiltersChange={() => {}}
        defaultView={{ hidden: ["region"] }}
        filters={{
          region: { values: ["Foothills"] },
          status: { contains: "Open" },
          gone: { contains: "x" },
          trail: { contains: "Cedar" },
        }}
      />,
    );
    expect(sheetButton().getAttribute("aria-label")).toBe("Filter and sort, 1 filter on");
    expect(chipTexts()).toEqual(["Trail: “Cedar”"]);
  });

  it("isn't in the wide layout", async () => {
    await render(<Boxed width={800} searchLabel="Search trails" onFiltersChange={() => {}} />);
    expect(isTable()).toBe(true);
    expect(document.querySelector(".tl-data-table__sheet-button")).toBeNull();
    expect(document.querySelector(".tl-data-table__chips")).toBeNull();
  });

  it.each(["ltr", "rtl"] as const)(
    "sits after the clear button, at the field's end, at 360px (%s)",
    async (dir) => {
      await page.viewport(360, 800);
      const screen = await render(
        <div dir={dir}>
          <Boxed width={340} searchLabel="Search trails" onFiltersChange={() => {}} />
        </div>,
      );
      const field = screen.getByRole("searchbox", { name: "Search trails" });
      const before = field.element().getBoundingClientRect().height;
      await field.fill("Cedar Hollow and the long ridge loop past the lookout");
      const clear = screen.getByRole("button", { name: "Clear search" }).element();
      const input = field.element();
      if (!(input instanceof HTMLInputElement)) {
        throw new Error("no field");
      }
      const box = input.getBoundingClientRect();
      const first = clear.getBoundingClientRect();
      const last = sheetButton().getBoundingClientRect();
      const style = getComputedStyle(input);
      const textEnd =
        dir === "ltr"
          ? box.right - parseFloat(style.borderRightWidth) - parseFloat(style.paddingRight)
          : box.left + parseFloat(style.borderLeftWidth) + parseFloat(style.paddingLeft);
      const ltr = dir === "ltr";
      expect({
        clearFirst: ltr ? first.right <= last.left : first.left >= last.right,
        atEnd: ltr ? box.right - last.right <= 4 : last.left - box.left <= 4,
        textStops: ltr ? textEnd <= first.left : textEnd >= first.right,
        height: box.height,
        tap: [first.height, last.height],
      }).toEqual({
        clearFirst: true,
        atEnd: true,
        textStops: true,
        height: before,
        tap: [44, 44],
      });
    },
  );

  it("stands alone with no search field, 44px tall, with its count", async () => {
    await page.viewport(390, 800);
    const screen = await render(
      <Boxed
        columns={FILTER_COLUMNS}
        onFiltersChange={() => {}}
        filters={{ region: { values: ["Foothills"] } }}
      />,
    );
    const button = screen.getByRole("button", { name: "Filter and sort, 1 filter on" });
    await expect.element(button).toBeVisible();
    expect(button.element().textContent).toBe("Filter and sort1");
    expect(button.element().getBoundingClientRect().height).toBeGreaterThanOrEqual(44);
    expect(document.querySelector("input[type='search']")).toBeNull();
  });

  it("is named Sort, with no badge or chips, when the table has no filters (D-393)", async () => {
    const screen = await render(
      <Boxed searchLabel="Search trails" filters={{ region: { values: ["Foothills"] } }} />,
    );
    await expect.element(screen.getByRole("button", { name: "Sort", exact: true })).toBeVisible();
    expect(document.querySelector(".tl-input-button__count")).toBeNull();
    expect(document.querySelector(".tl-data-table__chips")).toBeNull();
  });

  it("shows and works in every state: a first load, an error and a later load (D-294)", async () => {
    const screen = await render(<Filtered defaultFilters={TWO_ON} loading rows={[]} />);
    expect(document.querySelector(".tl-data-table__stacked-placeholder")).not.toBeNull();
    expect(sheetButton().disabled).toBe(false);
    expect(chipTexts()).toHaveLength(2);
    await screen.rerender(<Filtered defaultFilters={TWO_ON} error={FAILED} />);
    expect(sheetButton().disabled).toBe(false);
    expect(chipTexts()).toHaveLength(2);
    await screen.rerender(<Filtered defaultFilters={TWO_ON} loading />);
    expect(document.querySelector("[data-paused]")).not.toBeNull();
    await screen.getByRole("button", { name: "Remove Region: Foothills" }).click();
    expect(chipTexts()).toEqual(["Distance: 2–8 mi"]);
  });
});

/** Filters on, at page 2 of the pager. */
function PagedFilters(): React.ReactNode {
  const [shown, setShown] = useState(2);
  return (
    <Filtered
      defaultFilters={TWO_ON}
      rows={MANY.slice((shown - 1) * 10, shown * 10)}
      total={60}
      footer="pager"
      page={shown}
      onPageChange={setShown}
    />
  );
}

const BOTH = {
  region: { values: ["Foothills"] },
  distance: { min: 2, max: 8 },
} satisfies DataTableFilters;
/** The chips of an app that keeps its filters whatever the table asks, beside another control. */
const chipsFor = (filters: DataTableFilters): React.ReactNode => (
  <>
    <button type="button">Elsewhere</button>
    <Boxed
      searchLabel="Search trails"
      columns={FILTER_COLUMNS}
      filters={filters}
      onFiltersChange={() => {}}
    />
  </>
);

describe("chips", () => {
  it("show each filter on as label and summary, named Remove (D-395)", async () => {
    const screen = await render(
      <Filtered
        defaultFilters={{
          trail: { contains: "Cedar" },
          region: { values: ["Foothills", "North Ridge"] },
          report: { preset: "last7" },
          distance: { min: 2 },
        }}
      />,
    );
    expect(chipTexts()).toEqual([
      "Trail: “Cedar”",
      "Region: 2 selected",
      "Last report: Last 7 days",
      "Distance: at least 2 mi",
    ]);
    const group = screen.getByRole("group", { name: "Filters on" });
    expect(
      group
        .getByRole("button")
        .elements()
        .map((chip) => chip.getAttribute("aria-label")),
    ).toEqual([
      "Remove Trail: “Cedar”",
      "Remove Region: 2 selected",
      "Remove Last report: Last 7 days",
      "Remove Distance: at least 2 mi",
    ]);
    // Under the search field.
    expect(
      group.element().getBoundingClientRect().top >=
        query("input[type='search']").getBoundingClientRect().bottom,
    ).toBe(true);
  });

  it("removes a filter at once, with focus on the next chip, the previous one, then the button", async () => {
    const onFiltersChange = vi.fn<(filters: DataTableFilters) => void>();
    const screen = await render(
      <Filtered
        onFiltersChange={onFiltersChange}
        defaultFilters={{ ...TWO_ON, trail: { contains: "Cedar" } }}
      />,
    );
    expect(chipTexts()).toEqual(["Trail: “Cedar”", "Region: Foothills", "Distance: 2–8 mi"]);
    await screen.getByRole("button", { name: "Remove Region: Foothills" }).click();
    expect(onFiltersChange).toHaveBeenLastCalledWith({
      trail: { contains: "Cedar" },
      distance: { min: 2, max: 8 },
    });
    expect(document.activeElement?.getAttribute("aria-label")).toBe("Remove Distance: 2–8 mi");
    await userEvent.keyboard("{Enter}");
    expect(document.activeElement?.getAttribute("aria-label")).toBe("Remove Trail: “Cedar”");
    await userEvent.keyboard("{Enter}");
    expect(chipTexts()).toEqual([]);
    expect(onFiltersChange).toHaveBeenLastCalledWith({});
    expect(document.activeElement).toBe(sheetButton());
  });

  describe("whose removal the app doesn't act on at once", () => {
    it("leave focus alone when the filter goes later, once focus has moved on", async () => {
      const screen = await render(chipsFor(BOTH));
      await screen.getByRole("button", { name: "Remove Region: Foothills" }).click();
      const elsewhere = screen.getByRole("button", { name: "Elsewhere" }).element();
      elsewhere.focus();
      await screen.rerender(chipsFor({ distance: BOTH.distance }));
      expect(chipTexts()).toEqual(["Distance: 2–8 mi"]);
      expect(document.activeElement).toBe(elsewhere);
    });

    it("don't take focus from the page either", async () => {
      const screen = await render(chipsFor(BOTH));
      await screen.getByRole("button", { name: "Remove Region: Foothills" }).click();
      const active = document.activeElement;
      if (active instanceof HTMLElement) {
        active.blur();
      }
      await screen.rerender(chipsFor({ distance: BOTH.distance }));
      expect(document.activeElement).toBe(document.body);
    });

    it("still move focus on when the filter goes with focus on its chip", async () => {
      const screen = await render(chipsFor(BOTH));
      await screen.getByRole("button", { name: "Remove Region: Foothills" }).click();
      // Another filter changes first.
      await screen.rerender(chipsFor({ ...BOTH, trail: { contains: "Cedar" } }));
      await screen.rerender(chipsFor({ trail: { contains: "Cedar" }, distance: BOTH.distance }));
      expect(document.activeElement?.getAttribute("aria-label")).toBe("Remove Distance: 2–8 mi");
    });
  });

  it("goes back to page 1 when a chip is removed (D-346)", async () => {
    const screen = await render(<PagedFilters />);
    expect(linesOf()[0]?.startsWith("Trail 11 |")).toBe(true);
    await screen.getByRole("button", { name: "Remove Distance: 2–8 mi" }).click();
    expect(linesOf()[0]?.startsWith("Trail 1 |")).toBe(true);
  });
});

/** The open sheet's dialog. */
const dialog = (): HTMLDialogElement => {
  const open = sheet();
  if (open === null) {
    throw new Error("no open sheet");
  }
  return open;
};
/** The first page's rows, by name. */
const sheetRows = (): (string | null)[] =>
  [...dialog().querySelectorAll(".tl-data-table__sheet-row")].map((row) =>
    row.getAttribute("aria-label"),
  );
const footButtons = (): string[] =>
  [...dialog().querySelectorAll(".tl-sheet__actions button")].map((button) => button.textContent);
const activeLabel = (): string | null | undefined =>
  document.activeElement?.getAttribute("aria-label") ?? document.activeElement?.textContent;

/** A column with more than six choices, so its checklist gets a search field. */
const PLACES = Array.from({ length: 12 }, (_, index) => ({
  value: `Place ${index + 1}`,
  count: index,
}));

describe("filter sheet", () => {
  it("opens on its first page: Sort, each filter, then Clear all, Cancel and Apply (D-238)", async () => {
    const screen = await render(
      <Filtered
        defaultFilters={{ region: { values: ["Foothills"] } }}
        sort={{ key: "report", direction: "descending" }}
      />,
    );
    await screen.getByRole("button", { name: "Filter and sort, 1 filter on" }).click();
    await expect.element(screen.getByRole("dialog", { name: "Filter and sort" })).toBeVisible();
    expect(sheetButton().getAttribute("aria-expanded")).toBe("true");
    expect(sheetRows()).toEqual([
      "Sort by, Last report, newest first",
      "Trail, Any",
      "Region, Foothills",
      "Last report, Any",
      "Distance, Any",
      "Status, Any",
    ]);
    // Focus starts on the title, not the first row (D-442).
    expect(document.activeElement?.tagName).toBe("H2");
    expect(footButtons()).toEqual(["Clear all", "Cancel", "Apply"]);
    // Tab and Shift+Tab stay inside, or pass through the browser's own controls (the body).
    const reached: Array<Element | null> = [];
    for (const key of [...Array.from({ length: 12 }, () => "{Tab}"), "{Shift>}{Tab}{/Shift}"]) {
      // oxlint-disable-next-line no-await-in-loop -- key presses happen in order
      await userEvent.keyboard(key);
      reached.push(document.activeElement);
    }
    expect(
      reached.filter((element) => element !== document.body && !dialog().contains(element)),
    ).toEqual([]);
    expect(reached.filter((element) => dialog().contains(element)).length).toBeGreaterThan(8);
  });

  it('says "None" with no sort, and leaves out hidden and unfiltered columns (D-399)', async () => {
    const screen = await render(
      <Filtered
        columns={[...FILTER_COLUMNS.slice(0, 4), { key: "status", label: "Status", filter: false }]}
        defaultView={{ hidden: ["distance"] }}
      />,
    );
    await screen.getByRole("button", { name: "Filter and sort" }).click();
    expect(sheetRows()).toEqual(["Sort by, None", "Trail, Any", "Region, Any", "Last report, Any"]);
  });

  it("points the chevrons the other way in right-to-left text", async () => {
    const screen = await render(
      <div dir="rtl">
        <Filtered />
      </div>,
    );
    await screen.getByRole("button", { name: "Filter and sort" }).click();
    const chevron = query(".tl-data-table__sheet-row .tl-icon", dialog());
    expect(getComputedStyle(chevron).transform).toBe("matrix(-1, 0, 0, 1, 0, 0)");
    await userEvent.click(query("[data-page='region']", dialog()));
    const back = query(".tl-data-table__sheet-head .tl-icon", dialog());
    expect(getComputedStyle(back).transform).toBe("matrix(-1, 0, 0, 1, 0, 0)");
  });

  it("opens a page with Back and its own heading, which takes focus; Back returns to its row (D-396)", async () => {
    const screen = await render(<Filtered />);
    await screen.getByRole("button", { name: "Filter and sort" }).click();
    await screen.getByRole("button", { name: "Region, Any" }).click();
    expect(document.activeElement?.textContent).toBe("Region");
    expect(document.activeElement?.tagName).toBe("H3");
    // The dialog keeps its name.
    await expect.element(screen.getByRole("dialog", { name: "Filter and sort" })).toBeVisible();
    expect(footButtons()).toEqual(["Cancel", "Apply"]);
    await screen.getByRole("checkbox", { name: /North Ridge/ }).click();
    // Clear shows while the draft's filter is on, and gives focus to the heading.
    expect(footButtons()).toEqual(["Clear", "Cancel", "Apply"]);
    await screen.getByRole("button", { name: "Clear", exact: true }).click();
    expect(footButtons()).toEqual(["Cancel", "Apply"]);
    expect(document.activeElement?.textContent).toBe("Region");
    await screen.getByRole("checkbox", { name: /Foothills/ }).click();
    await screen.getByRole("button", { name: "Back" }).click();
    expect(activeLabel()).toBe("Region, Foothills");
  });

  it("closes from any page with Escape, reporting nothing", async () => {
    const onFiltersChange = vi.fn<(filters: DataTableFilters) => void>();
    const screen = await render(<Filtered onFiltersChange={onFiltersChange} />);
    await screen.getByRole("button", { name: "Filter and sort" }).click();
    await screen.getByRole("button", { name: "Region, Any" }).click();
    await screen.getByRole("checkbox", { name: /North Ridge/ }).click();
    await userEvent.keyboard("{Escape}");
    expect(sheet()).toBeNull();
    expect(onFiltersChange).not.toHaveBeenCalled();
    expect(document.activeElement).toBe(sheetButton());
  });

  it("holds the filters' own controls: text, checklist with search over 6, date and number", async () => {
    const screen = await render(
      <Filtered
        columns={[
          ...FILTER_COLUMNS,
          { key: "place", label: "Place", type: "options", options: PLACES },
        ]}
      />,
    );
    await screen.getByRole("button", { name: "Filter and sort" }).click();
    const pageOf = async (name: string): Promise<void> => {
      await screen.getByRole("button", { name: `${name}, Any` }).click();
    };
    await pageOf("Trail");
    await expect.element(screen.getByRole("textbox", { name: "Trail contains" })).toBeVisible();
    await screen.getByRole("button", { name: "Back" }).click();
    await pageOf("Last report");
    await expect.element(screen.getByRole("radio", { name: "Last 7 days" })).toBeVisible();
    await screen.getByRole("button", { name: "Back" }).click();
    await pageOf("Distance");
    await expect.element(screen.getByRole("textbox", { name: "Minimum distance" })).toBeVisible();
    await screen.getByRole("button", { name: "Back" }).click();
    await pageOf("Region");
    expect(screen.getByRole("dialog").getByRole("checkbox").elements()).toHaveLength(3);
    expect(document.querySelector("dialog [aria-label='Search region']")).toBeNull();
    await screen.getByRole("button", { name: "Back" }).click();
    await pageOf("Place");
    await screen.getByRole("textbox", { name: "Search place" }).fill("Place 1");
    expect(screen.getByRole("dialog").getByRole("checkbox").elements()).toHaveLength(4);
  });

  it("sorts on its page: every column, then the order, off until a column is chosen", async () => {
    const onSortChange = vi.fn<(sort: DataTableSort) => void>();
    const onFiltersChange = vi.fn<(filters: DataTableFilters) => void>();
    const screen = await render(
      <Filtered
        onSortChange={onSortChange}
        onFiltersChange={onFiltersChange}
        defaultView={{ hidden: ["distance"] }}
      />,
    );
    await screen.getByRole("button", { name: "Filter and sort" }).click();
    await screen.getByRole("button", { name: "Sort by, None" }).click();
    expect(document.activeElement?.textContent).toBe("Sort by");
    const columns = screen.getByRole("radiogroup", { name: "Sort by" });
    expect(
      columns
        .getByRole("radio")
        .elements()
        .map((radio) => radio.closest("label")?.textContent),
    ).toEqual(["Trail", "Region", "Last report", "Distance", "Status"]);
    const order = screen.getByRole("radiogroup", { name: "Order" });
    expect(
      order
        .getByRole("radio")
        .elements()
        .map((radio) => [radio.matches(":disabled"), radio.matches(":checked")]),
    ).toEqual([
      [true, false],
      [true, false],
    ]);
    expect(footButtons()).toEqual(["Cancel", "Apply"]);
    await columns.getByRole("radio", { name: "Distance" }).click();
    await expect.element(order.getByRole("radio", { name: "Ascending" })).toBeChecked();
    await columns.getByRole("radio", { name: "Last report" }).click();
    await expect.element(order.getByRole("radio", { name: "Descending" })).toBeChecked();
    await order.getByRole("radio", { name: "Ascending" }).click();
    await screen.getByRole("button", { name: "Back" }).click();
    expect(activeLabel()).toBe("Sort by, Last report, oldest first");
    expect(onSortChange).not.toHaveBeenCalled();
    await screen.getByRole("button", { name: "Apply" }).click();
    expect(onSortChange.mock.calls).toEqual([[{ key: "report", direction: "ascending" }]]);
    expect(onFiltersChange).not.toHaveBeenCalled();
  });

  it("reports nothing until Apply, then the whole draft once, with focus back on the button (D-238)", async () => {
    const onFiltersChange = vi.fn<(filters: DataTableFilters) => void>();
    const onSortChange = vi.fn<(sort: DataTableSort) => void>();
    const screen = await render(
      <Filtered
        onFiltersChange={onFiltersChange}
        onSortChange={onSortChange}
        defaultSort={{ key: "trail", direction: "ascending" }}
        defaultFilters={{ distance: { min: 2 } }}
      />,
    );
    const before = linesOf();
    await userEvent.click(sheetButton());
    await screen.getByRole("button", { name: "Region, Any" }).click();
    await screen.getByRole("checkbox", { name: /North Ridge/ }).click();
    await screen.getByRole("button", { name: "Back" }).click();
    await screen.getByRole("button", { name: /^Sort by/ }).click();
    await screen.getByRole("radio", { name: "Descending" }).click();
    await screen.getByRole("button", { name: "Back" }).click();
    expect(onFiltersChange).not.toHaveBeenCalled();
    expect(chipTexts()).toEqual(["Distance: at least 2 mi"]);
    expect(linesOf()).toEqual(before);
    // On a filter page too, Apply applies the whole sheet.
    await screen.getByRole("button", { name: "Trail, Any" }).click();
    await screen.getByRole("button", { name: "Apply" }).click();
    expect(sheet()).toBeNull();
    expect(onFiltersChange.mock.calls).toEqual([
      [{ distance: { min: 2 }, region: { values: ["North Ridge"] } }],
    ]);
    expect(onSortChange.mock.calls).toEqual([[{ key: "trail", direction: "descending" }]]);
    expect(document.activeElement).toBe(sheetButton());
    expect(chipTexts()).toEqual(["Region: North Ridge", "Distance: at least 2 mi"]);
  });

  it("Clear all clears the draft's filters only, and does nothing with none", async () => {
    const onFiltersChange = vi.fn<(filters: DataTableFilters) => void>();
    const onSearchChange = vi.fn<(search: string) => void>();
    const screen = await render(
      <Filtered
        onFiltersChange={onFiltersChange}
        onSearchChange={onSearchChange}
        defaultSearch="Cedar"
        defaultSort={{ key: "trail", direction: "ascending" }}
        defaultFilters={TWO_ON}
      />,
    );
    await userEvent.click(sheetButton());
    await screen.getByRole("button", { name: "Clear all" }).click();
    expect(sheetRows()).toEqual([
      "Sort by, Trail, A to Z",
      "Trail, Any",
      "Region, Any",
      "Last report, Any",
      "Distance, Any",
      "Status, Any",
    ]);
    expect(onFiltersChange).not.toHaveBeenCalled();
    await screen.getByRole("button", { name: "Clear all" }).click();
    expect(sheetRows()[0]).toBe("Sort by, Trail, A to Z");
    await screen.getByRole("button", { name: "Apply" }).click();
    expect(onFiltersChange.mock.calls).toEqual([[{}]]);
    expect(onSearchChange).not.toHaveBeenCalled();
    expect(screen.getByRole("searchbox").element()).toHaveProperty("value", "Cedar");
  });

  it("goes back to page 1 after Apply with new filters, not with a new sort alone", async () => {
    const screen = await render(<PagedFilters />);
    await userEvent.click(sheetButton());
    await screen.getByRole("button", { name: /^Sort by/ }).click();
    await screen.getByRole("radio", { name: "Distance" }).click();
    await screen.getByRole("button", { name: "Apply" }).click();
    expect(linesOf()[0]?.startsWith("Trail 11 |")).toBe(true);
    await userEvent.click(sheetButton());
    await screen.getByRole("button", { name: "Clear all" }).click();
    await screen.getByRole("button", { name: "Apply" }).click();
    expect(linesOf()[0]?.startsWith("Trail 1 |")).toBe(true);
  });

  it.each(["Cancel", "the backdrop"] as const)(
    "drops the draft on %s, and opens again on what's on (D-238)",
    async (close) => {
      const onFiltersChange = vi.fn<(filters: DataTableFilters) => void>();
      const screen = await render(<Filtered onFiltersChange={onFiltersChange} />);
      await userEvent.click(sheetButton());
      await screen.getByRole("button", { name: "Region, Any" }).click();
      await screen.getByRole("checkbox", { name: /Foothills/ }).click();
      await (close === "Cancel"
        ? screen.getByRole("button", { name: "Cancel" }).click()
        : userEvent.click(screen.getByRole("dialog"), { position: { x: 20, y: -20 } }));
      await vi.waitFor(() => expect(sheet()).toBeNull());
      expect(onFiltersChange).not.toHaveBeenCalled();
      expect(document.activeElement).toBe(sheetButton());
      expect(sheetButton().getAttribute("aria-expanded")).toBe("false");
      await userEvent.click(sheetButton());
      expect(sheetRows()).toContain("Region, Any");
    },
  );

  it("keeps the draft when the app changes the filters meanwhile, and Apply with no edits reports nothing (D-400)", async () => {
    const onFiltersChange = vi.fn<(filters: DataTableFilters) => void>();
    const screen = await render(
      <Boxed columns={FILTER_COLUMNS} onFiltersChange={onFiltersChange} filters={{}} />,
    );
    await userEvent.click(sheetButton());
    await screen.rerender(
      <Boxed
        columns={FILTER_COLUMNS}
        onFiltersChange={onFiltersChange}
        filters={{ region: { values: ["Foothills"] } }}
      />,
    );
    expect(sheetRows()).toContain("Region, Any");
    await screen.getByRole("button", { name: "Apply" }).click();
    expect(onFiltersChange).not.toHaveBeenCalled();
    expect(chipTexts()).toEqual(["Region: Foothills"]);
  });

  it("closes, reporting nothing, when the table turns wide (D-400)", async () => {
    const onFiltersChange = vi.fn<(filters: DataTableFilters) => void>();
    const screen = await render(<Filtered onFiltersChange={onFiltersChange} />);
    await userEvent.click(sheetButton());
    await screen.getByRole("button", { name: "Clear all" }).click();
    await screen.rerender(<Filtered width={800} onFiltersChange={onFiltersChange} />);
    await vi.waitFor(() => expect(sheet()).toBeNull());
    expect(isTable()).toBe(true);
    expect(onFiltersChange).not.toHaveBeenCalled();
    expect(document.activeElement).toBe(screen.getByRole("searchbox").element());
  });

  it("takes typing at once on Back and Apply, and Enter applies (D-398)", async () => {
    const onFiltersChange = vi.fn<(filters: DataTableFilters) => void>();
    const screen = await render(<Filtered onFiltersChange={onFiltersChange} />);
    await userEvent.click(sheetButton());
    await screen.getByRole("button", { name: "Trail, Any" }).click();
    await userEvent.type(screen.getByRole("textbox", { name: "Trail contains" }), "Ced");
    await screen.getByRole("button", { name: "Back" }).click();
    expect(sheetRows()).toContain("Trail, “Ced”");
    await screen.getByRole("button", { name: "Distance, Any" }).click();
    await userEvent.type(screen.getByRole("textbox", { name: "Minimum distance" }), "3");
    await screen.getByRole("button", { name: "Apply" }).click();
    expect(onFiltersChange.mock.calls).toEqual([
      [{ trail: { contains: "Ced" }, distance: { min: 3 } }],
    ]);
    await userEvent.click(sheetButton());
    await screen.getByRole("button", { name: "Trail, “Ced”" }).click();
    await userEvent.type(screen.getByRole("textbox", { name: "Trail contains" }), "ar{Enter}");
    expect(sheet()).toBeNull();
    expect(onFiltersChange).toHaveBeenLastCalledWith({
      trail: { contains: "Cedar" },
      distance: { min: 3 },
    });
  });

  it("keeps an invalid range from applying, with its message; Back drops it (D-398)", async () => {
    const onFiltersChange = vi.fn<(filters: DataTableFilters) => void>();
    const screen = await render(
      <Filtered onFiltersChange={onFiltersChange} defaultFilters={{ distance: { min: 2 } }} />,
    );
    await userEvent.click(sheetButton());
    await screen.getByRole("button", { name: "Distance, at least 2 mi" }).click();
    await userEvent.type(screen.getByRole("textbox", { name: "Maximum distance" }), "1");
    await screen.getByRole("button", { name: "Apply" }).click();
    expect(sheet()).not.toBeNull();
    await expect.element(screen.getByText("Min is more than max")).toBeVisible();
    await userEvent.type(screen.getByRole("textbox", { name: "Maximum distance" }), "{Enter}");
    expect(sheet()).not.toBeNull();
    await screen.getByRole("button", { name: "Back" }).click();
    expect(sheetRows()).toContain("Distance, at least 2 mi");
    await screen.getByRole("button", { name: "Apply" }).click();
    expect(sheet()).toBeNull();
    expect(onFiltersChange).not.toHaveBeenCalled();
  });

  it("scrolls a long list between the title and the foot on a short phone", async () => {
    await page.viewport(360, 640);
    const many = Array.from({ length: 30 }, (_, index) => ({ value: `Place ${index + 1}` }));
    const screen = await render(
      <Filtered
        width={340}
        columns={[
          ...FILTER_COLUMNS,
          { key: "place", label: "Place", type: "options", options: many },
        ]}
      />,
    );
    await userEvent.click(sheetButton());
    await screen.getByRole("button", { name: "Place, Any" }).click();
    const apply = screen.getByRole("button", { name: "Apply" }).element().getBoundingClientRect();
    const search = screen.getByRole("textbox", { name: "Search place" }).element();
    expect({
      scrolls: dialog().scrollHeight > dialog().clientHeight,
      footInView: apply.bottom <= window.innerHeight,
      inside: dialog().getBoundingClientRect().bottom <= window.innerHeight,
      search: search.getBoundingClientRect().top >= contentArea(dialog()).top,
    }).toEqual({ scrolls: true, footInView: true, inside: true, search: true });
  });

  it('is Sort alone without filters: titled "Sort", no Back, Cancel and Apply (D-393)', async () => {
    const onSortChange = vi.fn<(sort: DataTableSort) => void>();
    const screen = await render(<Boxed searchLabel="Search trails" onSortChange={onSortChange} />);
    await screen.getByRole("button", { name: "Sort", exact: true }).click();
    await expect.element(screen.getByRole("dialog", { name: "Sort" })).toBeVisible();
    expect(dialog().querySelector(".tl-data-table__sheet-row")).toBeNull();
    expect(screen.getByRole("button", { name: "Back" }).query()).toBeNull();
    expect(footButtons()).toEqual(["Cancel", "Apply"]);
    await screen.getByRole("radio", { name: "Distance" }).click();
    await screen.getByRole("button", { name: "Apply" }).click();
    expect(onSortChange.mock.calls).toEqual([[{ key: "distance", direction: "ascending" }]]);
    expect(linesOf()).toHaveLength(3);
  });
});

/** Text in the state the table shows: its status line says the same words a moment later. */
const inState = (text: string): Locator =>
  page.elementLocator(query(".tl-data-table__state")).getByText(text);

describe("states", () => {
  it("shows placeholder rows on a first load, hidden from screen readers", async () => {
    await render(<Boxed rows={[]} loading />);
    const placeholders = document.querySelectorAll(".tl-data-table__stacked-placeholder");
    expect(placeholders).toHaveLength(6);
    expect(placeholders[0]?.closest("[aria-hidden='true']")).not.toBeNull();
    expect(query(".tl-data-table__list[aria-label]").getAttribute("aria-busy")).toBe("true");
    expect(document.querySelector(".tl-data-table__progress")).toBeNull();
  });

  it("dims rows during a later load, with the progress bar", async () => {
    await render(<Boxed loading />);
    const list = query(".tl-data-table__list");
    expect(list.hasAttribute("data-paused")).toBe(true);
    expect(getComputedStyle(list).opacity).toBe("0.45");
    expect(document.querySelector(".tl-data-table__progress")).not.toBeNull();
  });

  it("shows No data, No results and Error", async () => {
    const screen = await render(<Boxed rows={[]} />);
    await expect.element(inState("No trails yet")).toBeVisible();
    await screen.rerender(<Boxed rows={[]} searchLabel="Search trails" search="zzz" />);
    await expect.element(screen.getByRole("button", { name: "Clear filters" })).toBeVisible();
    const onRetry = vi.fn<() => void>();
    await screen.rerender(<Boxed rows={[]} error={FAILED} onRetry={onRetry} />);
    await expect.element(inState("Couldn't load trails")).toBeVisible();
    await screen.getByRole("button", { name: "Retry" }).click();
    expect(onRetry).toHaveBeenCalledTimes(1);
    expect(stackedRows()).toHaveLength(0);
  });

  it("loads more as the end nears", async () => {
    const onLoadMore = vi.fn<NonNullable<DataTableProps<Trail>["onLoadMore"]>>();
    await render(
      <Boxed
        rows={MANY.slice(0, 20)}
        total={60}
        footer="scroll"
        maxHeight={300}
        onLoadMore={onLoadMore}
      />,
    );
    expect(onLoadMore).not.toHaveBeenCalled();
    const box = query(".tl-data-table__scroll");
    box.scrollTop = box.scrollHeight;
    await vi.waitFor(() => expect(onLoadMore.mock.calls).toEqual([[{ offset: 20, limit: 50 }]]));
  });

  it("pages with the pager", async () => {
    const screen = await render(<Paged />);
    expect(linesOf()[0]?.startsWith("Trail 1 |")).toBe(true);
    await screen.getByRole("button", { name: "Next page" }).click();
    expect(linesOf()[0]?.startsWith("Trail 11 |")).toBe(true);
  });
});

const combinations = PALETTES.flatMap((palette) =>
  THEMES.map((theme) => [palette, theme] as const),
);

describe.each(combinations)("looks in %s, %s", (palette, theme) => {
  beforeEach(() => {
    root.dataset["palette"] = palette;
    root.dataset["theme"] = theme;
  });

  it("focus rings and contrast", async () => {
    const screen = await render(
      <Between
        groupBy="status"
        rowActions={[
          { label: "Rename", onSelect: () => {} },
          { label: "Delete", icon: <Icon name="trash" />, tone: "danger", onSelect: () => {} },
        ]}
      />,
    );
    const card = resolveToken("card");
    // Rows sit on --card; text, the second line and the heading's text read at 4.5:1.
    expect(paintedBackground(rowOf("t1"))).toEqual(card);
    expect(textContrast(query(".tl-data-table__primary"))).toBeGreaterThanOrEqual(4.5);
    expect(textContrast(query(".tl-data-table__secondary"))).toBeGreaterThanOrEqual(4.5);
    expect(textContrast(query(".tl-data-table__trailing"))).toBeGreaterThanOrEqual(4.5);
    expect(textContrast(query(".tl-data-table__group-heading"))).toBeGreaterThanOrEqual(4.5);
    // A keyboard ring, at 3:1 on the row, tabbing from the Sort button (D-393).
    sheetButton().focus();
    await userEvent.keyboard("{Tab}");
    const ring = getComputedStyle(rowOf("t1"));
    expect([ring.outlineStyle, ring.outlineWidth]).toEqual(["solid", "2px"]);
    expect(contrast(paint(ring.outlineColor), card)).toBeGreaterThanOrEqual(3);
    // The sheet's buttons: rings and text.
    await userEvent.keyboard("{Enter}");
    await expect.element(screen.getByRole("dialog")).toBeVisible();
    const buttons = screen.getByRole("dialog").getByRole("button").elements();
    expect(buttons.map((button) => button.textContent)).toEqual(["Rename", "Delete", "Close"]);
    const read = await sequentially(buttons, async (button) =>
      sequentially([[], ["hover"], ["hover", "active"]] as const, async (states) =>
        whileForced(button, states, () => {
          return textContrast(button);
        }),
      ),
    );
    expect(Math.min(...read.flat())).toBeGreaterThanOrEqual(4.5);
    // Delete and its icon are in the danger color.
    const remove = screen.getByRole("button", { name: "Delete" }).element();
    expect(
      [remove, query("svg", remove)].map((part) => paint(getComputedStyle(part).color)),
    ).toEqual([resolveToken("danger"), resolveToken("danger")]);
    await userEvent.keyboard("{Tab}");
    const focused = document.activeElement;
    if (focused === null) {
      throw new Error("nothing has focus");
    }
    expect(buttons).toContain(focused);
    const buttonRing = getComputedStyle(focused);
    expect(buttonRing.outlineStyle).not.toBe("none");
    expect(
      contrast(paint(buttonRing.outlineColor), paintedBackground(focused)),
    ).toBeGreaterThanOrEqual(3);
    expect(textContrast(query(".tl-data-table__field > dt"))).toBeGreaterThanOrEqual(4.5);
  });

  it.each(["card", "background"])(
    "chips, the filter button and the filter sheet read at 4.5:1 on --%s",
    async (surface) => {
      const screen = await render(
        <div style={{ background: `var(--${surface})`, padding: 8 }}>
          <Filtered defaultFilters={TWO_ON} />
        </div>,
      );
      const faces = [...document.querySelectorAll(".tl-data-table__chip-face")];
      expect(faces).toHaveLength(2);
      for (const face of faces) {
        expect(textContrast(face)).toBeGreaterThanOrEqual(4.5);
      }
      // Chips' focus ring, at 3:1 on what's behind them.
      const chip = query(".tl-data-table__chip");
      chip.focus();
      await userEvent.keyboard("{Shift>}{Tab}{/Shift}{Tab}");
      const ring = getComputedStyle(query(".tl-data-table__chip-face"));
      expect(ring.outlineStyle).toBe("solid");
      expect(contrast(paint(ring.outlineColor), paintedBackground(chip))).toBeGreaterThanOrEqual(3);
      await userEvent.click(sheetButton());
      await expect.element(screen.getByRole("dialog")).toBeVisible();
      for (const part of dialog().querySelectorAll(
        ".tl-data-table__sheet-label, .tl-data-table__sheet-value",
      )) {
        expect(textContrast(part)).toBeGreaterThanOrEqual(4.5);
      }
    },
  );

  it.each(["card", "background"])(
    "select mode reads at 4.5:1 on --%s: Select, the bar and ticked rows, with rings at 3:1",
    async (surface) => {
      const screen = await render(
        <div style={{ background: `var(--${surface})`, padding: 8 }}>
          <Picking />
        </div>,
      );
      expect(textContrast(theSelectButton())).toBeGreaterThanOrEqual(4.5);
      await userEvent.click(theSelectButton());
      await screen.rerender(
        <div style={{ background: `var(--${surface})`, padding: 8 }}>
          <Picking />
        </div>,
      );
      await userEvent.click(rowOf("t1"));
      expect(
        textContrast(query(".tl-data-table__select-bar .tl-data-table__select-count")),
      ).toBeGreaterThanOrEqual(4.5);
      // Actions is borderless, so it reads against the bar's tint in every state (D-449).
      const actionsText = await sequentially(
        [[], ["hover"], ["hover", "active"]] as const,
        async (states) => whileForced(actionsButton(), states, () => textContrast(actionsButton())),
      );
      actionsButton().focus();
      await userEvent.keyboard("{Enter}");
      await focusInside(openMenu);
      actionsText.push(textContrast(actionsButton()));
      await userEvent.keyboard("{Escape}");
      await vi.waitFor(() => expect(openMenu()).toBeNull());
      expect(Math.min(...actionsText)).toBeGreaterThanOrEqual(4.5);
      await userEvent.keyboard("{ArrowRight}{ArrowLeft}");
      expect(document.activeElement).toBe(actionsButton());
      const actionsRing = getComputedStyle(actionsButton());
      expect(actionsRing.outlineStyle).toBe("solid");
      expect(
        contrast(paint(actionsRing.outlineColor), paintedBackground(selectBar()!)),
      ).toBeGreaterThanOrEqual(3);
      for (const part of [
        ".tl-data-table__primary",
        ".tl-data-table__secondary",
        ".tl-data-table__trailing",
      ]) {
        expect(textContrast(query(part, rowOf("t1")))).toBeGreaterThanOrEqual(4.5);
      }
      // Rings on the bar's tint and on a ticked row (D-360).
      rowOf("t1").focus();
      await userEvent.keyboard("{ArrowDown}{ArrowUp}");
      const rowRing = getComputedStyle(rowOf("t1"));
      expect(
        contrast(paint(rowRing.outlineColor), paintedBackground(rowOf("t1"))),
      ).toBeGreaterThanOrEqual(3);
      await userEvent.keyboard("{Shift>}{Tab}{/Shift}");
      expect(document.activeElement?.closest(".tl-data-table__select-bar")).not.toBeNull();
      const focused = document.activeElement;
      if (!(focused instanceof HTMLElement)) {
        throw new Error("nothing focused");
      }
      const barRing = getComputedStyle(focused);
      expect(barRing.outlineStyle).not.toBe("none");
      expect(
        contrast(paint(barRing.outlineColor), paintedBackground(focused.parentElement ?? focused)),
      ).toBeGreaterThanOrEqual(3);
    },
  );
});

/** The sample trails with a selection the app keeps, and actions that report their rows. */
function Picking({
  clearAfter = false,
  onAction,
  initial = [],
  ...props
}: Partial<DataTableProps<Trail>> & {
  width?: number;
  clearAfter?: boolean;
  onAction?: (ids: string[]) => void;
  initial?: string[];
}): React.ReactNode {
  const [keys, setKeys] = useState<string[]>(initial);
  return (
    <Boxed
      selectionActions={[
        {
          label: "Edit",
          onSelect: (rows) => {
            onAction?.(rows.map((row) => row.id));
            if (clearAfter) {
              setKeys([]);
            }
          },
        },
        { label: "Delete", tone: "danger", icon: <Icon name="close" />, onSelect: () => {} },
      ]}
      {...props}
      selected={keys}
      onSelectionChange={(next) => {
        setKeys(next);
        props.onSelectionChange?.(next);
      }}
    />
  );
}

/** Sixty trails, ten a page, with selection. */
function PagedPicking(): React.ReactNode {
  const [shown, setShown] = useState(1);
  return (
    <Picking
      rows={MANY.slice((shown - 1) * 10, shown * 10)}
      total={60}
      footer="pager"
      page={shown}
      onPageChange={setShown}
    />
  );
}

/** A selection only the app sets. */
function AppSelected({ keys }: { keys: string[] }): React.ReactNode {
  return <Boxed selected={keys} onSelectionChange={() => {}} />;
}

const selectBar = (): HTMLElement | null =>
  document.querySelector<HTMLElement>(
    ".tl-data-table__select-bar:not(.tl-data-table__select-sizer)",
  );
const selectButton = (): HTMLElement | null =>
  document.querySelector<HTMLElement>(".tl-data-table__select-button");
const barCheck = (): HTMLInputElement => {
  const input = query(".tl-data-table__select-bar input");
  if (!(input instanceof HTMLInputElement)) {
    throw new Error("no bar checkbox");
  }
  return input;
};
/** Select, which must be there. */
const theSelectButton = (): HTMLElement => query(".tl-data-table__select-button");
const barCount = (): string =>
  query(".tl-data-table__select-bar .tl-data-table__select-count").textContent;
const actionsButton = (): HTMLElement =>
  query(".tl-data-table__select-bar .tl-data-table__select-actions");
const stopButton = (): HTMLElement =>
  query(".tl-data-table__select-bar .tl-data-table__select-stop");
const ticked = (): string[] =>
  stackedRows()
    .filter((row) => row.getAttribute("aria-checked") === "true")
    .map((row) => row.dataset["key"] ?? "");
/** What a bar control is called. */
const itemName = (item: Element): string => item.getAttribute("aria-label") ?? item.textContent;
/** The select-mode bar's controls, in order. */
const barItems = (): string[] =>
  [...(selectBar()?.querySelectorAll("[data-bar-item]") ?? [])].map(itemName);
/** The ones Tab reaches: always one. */
const tabStops = (): string[] =>
  [...(selectBar()?.querySelectorAll<HTMLElement>("[data-bar-item]") ?? [])]
    .filter((item) => item.tabIndex === 0)
    .map(itemName);
const openMenu = (): HTMLElement | null =>
  document.querySelector<HTMLElement>(".tl-data-table__select-menu .tl-menu__list:popover-open");
/** The selection's own live region, the table's last. */
const said = (): string =>
  [...document.querySelectorAll(".tl-data-table [role='status']")].at(-1)?.textContent ?? "";
const wait = async (ms: number): Promise<void> => new Promise((done) => setTimeout(done, ms));
/** The middle of an element. */
const middle = (element: Element): [number, number] => {
  const box = element.getBoundingClientRect();
  return [box.left + box.width / 2, box.top + box.height / 2];
};
/** Sends a pointer event the way a finger or mouse would. */
const pointer = (element: Element, type: string, init: PointerEventInit = {}): boolean => {
  const [clientX, clientY] = middle(element);
  return element.dispatchEvent(
    new PointerEvent(type, {
      bubbles: true,
      cancelable: true,
      pointerId: 1,
      pointerType: "touch",
      isPrimary: true,
      button: 0,
      clientX,
      clientY,
      ...init,
    }),
  );
};

const PickingLate = (): React.ReactNode => {
  const [keys, setKeys] = useState<string[]>(["t1"]);
  return (
    <Boxed selected={keys} onSelectionChange={(next) => void setTimeout(() => setKeys(next), 50)} />
  );
};

describe("select mode", () => {
  describe("Select button", () => {
    it("follows search with selection on, and starts select mode with focus on the bar's checkbox", async () => {
      await page.viewport(400, 800);
      const screen = await render(
        <Picking
          searchLabel="Search trails"
          onFiltersChange={() => {}}
          filters={{ region: { values: ["Foothills"] } }}
        />,
      );
      const button = screen.getByRole("button", { name: "Select", exact: true });
      await expect.element(button).toBeVisible();
      const tools = query(".tl-data-table__tools");
      expect([...tools.children].map((child) => child.className.split(" ")[0])).toEqual([
        "tl-input-group",
        "tl-button",
      ]);
      expect(button.element().getBoundingClientRect().height).toBeGreaterThanOrEqual(44);
      await button.click();
      expect(selectBar()).not.toBeNull();
      expect(document.activeElement).toBe(barCheck());
      // The bar covers search, the filter button and the chips (D-241).
      expect(document.querySelector("input[type='search']")).toBeNull();
      expect(document.querySelector(".tl-data-table__sheet-button")).toBeNull();
      expect(document.querySelector(".tl-data-table__chips")).toBeNull();
      expect(ticked()).toEqual([]);
      expect(selectButton()).toBeNull();
    });

    it("stands after the filter button with no search field, and needs selection on", async () => {
      const screen = await render(<Boxed onSelectionChange={() => {}} />);
      const tools = query(".tl-data-table__tools");
      expect([...tools.children].map((child) => child.textContent)).toEqual(["Sort", "Select"]);
      await screen.rerender(<Boxed />);
      expect(selectButton()).toBeNull();
      await screen.rerender(<Boxed width={800} onSelectionChange={() => {}} />);
      await vi.waitFor(() => expect(isTable()).toBe(true));
      expect(selectButton()).toBeNull();
    });

    it.each(STATES)("is off with no rows: %s", async (_, props) => {
      await render(<Picking {...props} />);
      const button = selectButton();
      expect(button?.getAttribute("aria-disabled")).toBe("true");
      button?.click();
      expect(selectBar()).toBeNull();
    });

    it("works during a later load", async () => {
      await render(<Picking loading />);
      expect(selectButton()?.getAttribute("aria-disabled")).toBeNull();
      await userEvent.click(theSelectButton());
      expect(selectBar()).not.toBeNull();
    });
  });

  describe("long press", () => {
    it.skipIf(!holdsTouch)(
      "held 500ms, starts select mode with that row, and the release does nothing more",
      async () => {
        const onSelectionChange = vi.fn<(keys: string[]) => void>();
        await render(<Picking onSelectionChange={onSelectionChange} />);
        await setTouch(true);
        try {
          await commands.touch(...middle(rowOf("t2")), 700);
        } finally {
          await setTouch(false);
        }
        await wait(50);
        expect(onSelectionChange.mock.calls).toEqual([[["t2"]]]);
        expect(selectBar()).not.toBeNull();
        expect(ticked()).toEqual(["t2"]);
        expect(sheet()).toBeNull();
        expect(focusedKey()).toBe("t2");
      },
    );

    it.skipIf(!holdsTouch)("released sooner, opens the details sheet as a tap does", async () => {
      await render(<Picking />);
      await setTouch(true);
      try {
        await commands.touch(...middle(rowOf("t2")), 100);
      } finally {
        await setTouch(false);
      }
      await vi.waitFor(() => expect(sheet()).not.toBeNull());
      expect(selectBar()).toBeNull();
    });

    it("works with a mouse held down", async () => {
      await render(<Picking />);
      await commands.moveMouse(...middle(rowOf("t3")));
      await commands.pressMouse();
      await wait(650);
      await commands.liftMouse();
      expect(ticked()).toEqual(["t3"]);
      expect(sheet()).toBeNull();
    });

    it("is cancelled by moving more than 8px", async () => {
      await render(<Picking />);
      const [x, y] = middle(rowOf("t1"));
      await commands.moveMouse(x, y);
      await commands.pressMouse();
      await commands.glideMouse(x + 9, y);
      await wait(650);
      await commands.releaseMouse();
      expect(selectBar()).toBeNull();
    });

    it("isn't cancelled by moving 8px or less", async () => {
      await render(<Picking />);
      const row = rowOf("t1");
      pointer(row, "pointerdown");
      const [x, y] = middle(row);
      pointer(row, "pointermove", { clientX: x + 5, clientY: y + 6 });
      await wait(600);
      pointer(row, "pointerup");
      expect(ticked()).toEqual(["t1"]);
    });

    it("is cancelled by a second finger, or a scroll", async () => {
      await render(<Picking />);
      const row = rowOf("t1");
      pointer(row, "pointerdown");
      pointer(rowOf("t2"), "pointerdown", { pointerId: 2, isPrimary: false });
      await wait(600);
      expect(selectBar()).toBeNull();
      pointer(row, "pointerup");
      pointer(row, "pointerdown");
      query(".tl-data-table__scroll").dispatchEvent(new Event("scroll"));
      await wait(600);
      expect(selectBar()).toBeNull();
    });

    it("holds back a touch's long-press menu, not a mouse's right-click, and selects no text", async () => {
      await render(<Picking />);
      const row = rowOf("t1");
      const menu = (): boolean =>
        row.dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, cancelable: true }));
      // Held down: no menu.
      pointer(row, "pointerdown");
      expect(menu()).toBe(false);
      // Lifted: the keyboard's menu key, after a tap, still opens the browser's.
      pointer(row, "pointerup");
      expect(menu()).toBe(true);
      // The browser's own event says which pointer it came from.
      const sent = (pointerType: string): boolean =>
        row.dispatchEvent(
          new PointerEvent("contextmenu", { bubbles: true, cancelable: true, pointerType }),
        );
      expect([sent("touch"), sent("pen"), sent("mouse")]).toEqual([false, false, true]);
      pointer(row, "pointerdown", { pointerType: "mouse", button: 2 });
      expect(
        row.dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, cancelable: true })),
      ).toBe(true);
      expect(getComputedStyle(row).userSelect).toBe("none");
    });

    it("does nothing while rows are paused", async () => {
      await render(<Picking loading />);
      const row = rowOf("t1");
      pointer(row, "pointerdown");
      await wait(600);
      pointer(row, "pointerup");
      expect(selectBar()).toBeNull();
    });
  });

  describe("rows", () => {
    it("are checkboxes named by their text: a tap or Space ticks, Enter opens", async () => {
      const screen = await render(<Picking />);
      await userEvent.click(theSelectButton());
      const cedar = screen.getByRole("checkbox", { name: /^Cedar Hollow/ });
      await expect.element(cedar).not.toBeChecked();
      await cedar.click();
      await expect.element(cedar).toBeChecked();
      expect(sheet()).toBeNull();
      rowOf("t2").focus();
      await userEvent.keyboard(" ");
      expect(ticked()).toEqual(["t1", "t2"]);
      await userEvent.keyboard(" ");
      expect(ticked()).toEqual(["t1"]);
      await vi.waitFor(() => expect(said()).toBe("1 selected"));
      await userEvent.keyboard("{Enter}");
      await expect.element(screen.getByRole("dialog", { name: "Lantern Ridge" })).toBeVisible();
      expect(ticked()).toEqual(["t1"]);
    });

    it("shows a square box at the start, ticked and tinted when selected, on the right in right-to-left text", async () => {
      await render(<Picking initial={["t1"]} />);
      const box = query(".tl-data-table__stacked-check", rowOf("t1"));
      expect(box.hasAttribute("data-checked")).toBe(true);
      expect(query(".tl-data-table__stacked-check", rowOf("t2")).hasAttribute("data-checked")).toBe(
        false,
      );
      expect(rowOf("t1").firstElementChild).toBe(box);
      const probe = document.createElement("div");
      probe.style.backgroundColor = "var(--accent-soft)";
      query(".tl-data-table").append(probe);
      expect(getComputedStyle(rowOf("t1")).backgroundColor).toBe(
        getComputedStyle(probe).backgroundColor,
      );
      probe.remove();
      const left = box.getBoundingClientRect().left - rowOf("t1").getBoundingClientRect().left;
      expect(left).toBeLessThan(40);
      root.setAttribute("dir", "rtl");
      try {
        const right = rowOf("t1").getBoundingClientRect().right - box.getBoundingClientRect().right;
        expect(right).toBeLessThan(40);
      } finally {
        root.removeAttribute("dir");
      }
    });

    it("outside select mode, a tap opens the details and Space starts select mode with the row", async () => {
      const onSelectionChange = vi.fn<(keys: string[]) => void>();
      await render(<Picking onSelectionChange={onSelectionChange} />);
      await userEvent.click(rowOf("t1"));
      await vi.waitFor(() => expect(sheet()).not.toBeNull());
      await userEvent.keyboard("{Escape}");
      await vi.waitFor(() => expect(sheet()).toBeNull());
      rowOf("t3").focus();
      await userEvent.keyboard(" ");
      expect(onSelectionChange.mock.calls).toEqual([[["t3"]]]);
      expect(selectBar()).not.toBeNull();
      expect(focusedKey()).toBe("t3");
      expect(sheet()).toBeNull();
    });

    it("can't select without selection on: Space opens the details", async () => {
      await render(<Boxed />);
      rowOf("t1").focus();
      await userEvent.keyboard(" ");
      await vi.waitFor(() => expect(sheet()).not.toBeNull());
      expect(rowOf("t1").getAttribute("role")).toBeNull();
    });
  });

  describe("bar", () => {
    it("holds the checkbox, the count, Actions and ✕, in order, as a toolbar", async () => {
      const screen = await render(<Picking />);
      await userEvent.click(theSelectButton());
      const bar = screen.getByRole("toolbar", { name: "Selected rows" });
      await expect.element(bar).toBeVisible();
      await userEvent.click(rowOf("t2"));
      expect(
        [
          ...(selectBar()?.querySelectorAll("[data-bar-item], .tl-data-table__select-count") ?? []),
        ].map(itemName),
      ).toEqual(["Select all rows", "1 selected", "Actions▾", "Stop selecting"]);
      expect(barCount()).toBe("1 selected");
      expect(barCheck().indeterminate).toBe(true);
      await userEvent.click(barCheck());
      expect(ticked()).toEqual(["t1", "t2", "t3"]);
      expect(barCheck().checked).toBe(true);
      expect(barCount()).toBe("3 selected");
      await userEvent.click(barCheck());
      expect(ticked()).toEqual([]);
      // Unticking every row keeps select mode (D-402).
      expect(selectBar()).not.toBeNull();
      expect(barCount()).toBe("Select all");
    });

    it("names its checkbox for the footer", async () => {
      const screen = await render(<Picking footer="scroll" />);
      await userEvent.click(theSelectButton());
      expect(barCheck().getAttribute("aria-label")).toBe("Select all loaded rows");
      await screen.rerender(<Picking footer="pager" />);
      expect(barCheck().getAttribute("aria-label")).toBe("Select all on this page");
    });

    it.each(["ltr", "rtl"] as const)(
      "with rows selected, puts a borderless Actions at the end, right before ✕ (D-449): %s",
      async (dir) => {
        await render(
          <div dir={dir}>
            <Picking initial={["t1"]} />
          </div>,
        );
        const bar = selectBar()!.getBoundingClientRect();
        const actions = actionsButton().getBoundingClientRect();
        const stop = stopButton().getBoundingClientRect();
        const count = query(".tl-data-table__select-bar .tl-data-table__select-count");
        const words = document.createRange();
        words.selectNodeContents(count);
        const text = words.getBoundingClientRect();
        // From the count to Actions, from Actions to ✕, and from ✕ to the bar's end.
        const gaps =
          dir === "ltr"
            ? [actions.left - text.right, stop.left - actions.right, bar.right - stop.right]
            : [text.left - actions.right, actions.left - stop.right, stop.left - bar.left];
        expect(gaps[0]).toBeGreaterThan(24);
        expect(gaps.slice(1).map(Math.round)).toEqual([4, 3]);
        const style = getComputedStyle(actionsButton());
        expect([
          actionsButton().dataset["variant"],
          style.borderTopColor,
          style.backgroundColor,
        ]).toEqual(["ghost", "rgba(0, 0, 0, 0)", "rgba(0, 0, 0, 0)"]);
      },
    );

    it("with nothing selected, is only the checkbox, Select all and ✕ (D-449)", async () => {
      await render(<Picking />);
      await userEvent.click(theSelectButton());
      expect(barItems()).toEqual(["Select all rows", "Stop selecting"]);
      expect(barCount()).toBe("Select all");
      await userEvent.keyboard("{ArrowRight}");
      expect(document.activeElement).toBe(stopButton());
      await userEvent.keyboard("{ArrowRight}");
      expect(document.activeElement).toBe(barCheck());
      // A tick brings Actions and the last untick takes it away, with focus left on the row.
      rowOf("t2").focus();
      await userEvent.keyboard(" ");
      expect(barItems()).toEqual(["Select all rows", "Actions▾", "Stop selecting"]);
      expect(focusedKey()).toBe("t2");
      await userEvent.keyboard(" ");
      expect(barItems()).toEqual(["Select all rows", "Stop selecting"]);
      expect(focusedKey()).toBe("t2");
    });

    it("keeps its Tab stop on the control used last as Actions comes and goes", async () => {
      await render(<Picking />);
      await userEvent.click(theSelectButton());
      await userEvent.keyboard("{End}");
      await expect.poll(tabStops).toEqual(["Stop selecting"]);
      await userEvent.click(rowOf("t1"));
      await expect.poll(tabStops).toEqual(["Stop selecting"]);
      // Actions used last, then gone: the checkbox has it, and keeps it when Actions is back.
      actionsButton().focus();
      await expect.poll(tabStops).toEqual(["Actions▾"]);
      await userEvent.click(rowOf("t1"));
      await expect.poll(tabStops).toEqual(["Select all rows"]);
      await userEvent.click(rowOf("t1"));
      await expect.poll(tabStops).toEqual(["Select all rows"]);
    });

    it.each([
      ["Actions", false],
      ["its open menu", true],
    ])(
      "gives focus to the checkbox when Actions goes with focus on %s (D-450)",
      async (_, open) => {
        const screen = await render(<PagedPicking />);
        await userEvent.click(theSelectButton());
        await userEvent.click(rowOf("m2"));
        actionsButton().focus();
        await userEvent.keyboard(open ? "{ArrowDown}" : "{Shift}");
        await expect.poll(() => openMenu() !== null).toBe(open);
        const place = query(".tl-data-table__select-menu");
        expect(place.contains(document.activeElement)).toBe(true);
        // The page changes without a press, which would move focus: it clears the ticks.
        const next = screen.getByRole("button", { name: "Next page" }).element();
        next.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true }));
        await vi.waitFor(() => expect(barCount()).toBe("Select all"));
        expect(selectBar()?.querySelector(".tl-data-table__select-actions")).toBeNull();
        expect(openMenu()).toBeNull();
        expect(document.activeElement).toBe(barCheck());
      },
    );

    it("is one Tab stop, with the arrow keys between its controls", async () => {
      await render(<Picking initial={["t1"]} />);
      barCheck().focus();
      await userEvent.keyboard("{ArrowRight}");
      expect(document.activeElement).toBe(actionsButton());
      await userEvent.keyboard("{End}");
      expect(document.activeElement).toBe(stopButton());
      await userEvent.keyboard("{ArrowRight}");
      expect(document.activeElement).toBe(barCheck());
      await userEvent.keyboard("{ArrowLeft}");
      expect(document.activeElement).toBe(stopButton());
      await userEvent.keyboard("{Tab}");
      expect(document.activeElement?.closest(".tl-data-table__select-bar")).toBeNull();
      await userEvent.keyboard("{Shift>}{Tab}{/Shift}");
      expect(document.activeElement).toBe(stopButton());
    });

    it("has no Actions without selectionActions", async () => {
      await render(<Boxed onSelectionChange={() => {}} />);
      await userEvent.click(theSelectButton());
      expect(
        document.querySelector(".tl-data-table__select-bar .tl-data-table__select-actions"),
      ).toBeNull();
      expect(selectBar()?.querySelectorAll("[data-bar-item]")).toHaveLength(2);
    });

    it("✕ empties the selection and ends select mode, with focus on Select", async () => {
      const onSelectionChange = vi.fn<(keys: string[]) => void>();
      await render(<Picking initial={["t1", "t2"]} onSelectionChange={onSelectionChange} />);
      expect(selectBar()).not.toBeNull();
      await userEvent.click(stopButton());
      expect(onSelectionChange.mock.calls).toEqual([[[]]]);
      expect(selectBar()).toBeNull();
      expect(document.activeElement).toBe(selectButton());
      expect(rowOf("t1").getAttribute("role")).toBeNull();
    });
  });

  describe("crowded bar", () => {
    const LONG = { selected: (count: number) => `${count} trail reports picked so far` };

    it("turns Actions into ⋯, still named Actions, and back with room", async () => {
      const screen = await render(<Picking width={300} initial={["t1"]} selectionText={LONG} />);
      await vi.waitFor(() => expect(actionsButton().hasAttribute("data-icon-only")).toBe(true));
      expect(actionsButton().getAttribute("aria-label")).toBe("Actions");
      expect(actionsButton().textContent).toBe("");
      await userEvent.click(actionsButton());
      await focusInside(openMenu);
      await userEvent.keyboard("{Escape}");
      await screen.rerender(<Picking width={600} initial={["t1"]} selectionText={LONG} />);
      await vi.waitFor(() => expect(actionsButton().hasAttribute("data-icon-only")).toBe(false));
      expect(actionsButton().textContent).toBe("Actions▾");
      // Nothing spills out of the bar.
      const bar = query(".tl-data-table__select-bar:not(.tl-data-table__select-sizer)");
      expect(bar.scrollWidth).toBeLessThanOrEqual(bar.clientWidth);
    });

    it("shows ⋯ from the first tick when crowded, never ▾ first", async () => {
      await render(<Picking width={300} selectionText={LONG} />);
      await userEvent.click(theSelectButton());
      rowOf("t1").click();
      // Read just before the browser first paints the change.
      await new Promise((done) => requestAnimationFrame(done));
      expect(actionsButton().hasAttribute("data-icon-only")).toBe(true);
      expect(actionsButton().getAttribute("aria-label")).toBe("Actions");
      // Still at the end, right before ✕.
      expect(
        Math.round(
          stopButton().getBoundingClientRect().left - actionsButton().getBoundingClientRect().right,
        ),
      ).toBe(4);
    });

    it("closes an open menu when Actions changes shape, with focus on the button in its place", async () => {
      const screen = await render(<Picking width={600} initial={["t1"]} selectionText={LONG} />);
      await userEvent.click(actionsButton());
      await focusInside(openMenu);
      await screen.rerender(<Picking width={300} initial={["t1"]} selectionText={LONG} />);
      await vi.waitFor(() => expect(actionsButton().hasAttribute("data-icon-only")).toBe(true));
      await vi.waitFor(() => expect(openMenu()).toBeNull());
      expect(document.activeElement).toBe(actionsButton());
    });
  });

  describe("actions menu", () => {
    it("lists the actions; arrow keys and Escape work, with focus back on Actions", async () => {
      const screen = await render(<Picking initial={["t2"]} />);
      actionsButton().focus();
      await userEvent.keyboard("{ArrowDown}");
      await focusInside(openMenu);
      const items = screen.getByRole("menuitem").elements();
      expect(items.map((item) => item.textContent)).toEqual(["Edit", "Delete"]);
      expect(items[1]?.getAttribute("data-tone")).toBe("danger");
      expect(document.activeElement).toBe(items[0]);
      await userEvent.keyboard("{ArrowDown}");
      expect(document.activeElement).toBe(items[1]);
      await userEvent.keyboard("{Escape}");
      await vi.waitFor(() => expect(openMenu()).toBeNull());
      expect(document.activeElement).toBe(actionsButton());
    });

    it("runs an action with the selected rows, in table order, once focus is back", async () => {
      const seen: [string[], boolean][] = [];
      const screen = await render(
        <Picking
          initial={["t3", "t1"]}
          onAction={(ids) => seen.push([ids, document.activeElement === actionsButton()])}
        />,
      );
      await userEvent.click(actionsButton());
      await screen.getByRole("menuitem", { name: "Edit" }).click();
      expect(seen).toEqual([[["t1", "t3"], true]]);
    });

    it("stays but is off during a reload, with no hover or pressed look", async () => {
      await render(<Picking initial={["t1"]} loading />);
      const looks = await sequentially(
        [[], ["hover"], ["hover", "active"]] as const,
        async (states) =>
          whileForced(actionsButton(), states, () => {
            const style = getComputedStyle(actionsButton());
            return [style.opacity, style.backgroundColor, style.borderTopColor, style.transform];
          }),
      );
      expect(looks).toEqual(
        Array.from({ length: 3 }, () => ["0.5", "rgba(0, 0, 0, 0)", "rgba(0, 0, 0, 0)", "none"]),
      );
      expect(actionsButton().getAttribute("aria-disabled")).toBe("true");
      actionsButton().click();
      actionsButton().focus();
      await userEvent.keyboard("{ArrowDown}");
      await wait(50);
      expect(openMenu()).toBeNull();
    });

    it("closes when a reload starts, with focus on Actions, and runs nothing", async () => {
      const onAction = vi.fn<(ids: string[]) => void>();
      const screen = await render(<Picking initial={["t1"]} onAction={onAction} />);
      await userEvent.click(actionsButton());
      await focusInside(openMenu);
      const item = screen.getByRole("menuitem", { name: "Edit" }).element();
      await screen.rerender(<Picking initial={["t1"]} onAction={onAction} loading />);
      await expect.poll(openMenu).toBeNull();
      expect(document.activeElement).toBe(actionsButton());
      // A press that was already on its way.
      if (item instanceof HTMLElement) {
        item.click();
      }
      expect(onAction).not.toHaveBeenCalled();
    });

    it("is off in No results, which keeps the bar and the selection", async () => {
      const screen = await render(<Picking initial={["t1"]} searchLabel="Search trails" />);
      await screen.rerender(
        <Picking initial={["t1"]} searchLabel="Search trails" search="zzz" rows={[]} />,
      );
      expect(selectBar()).not.toBeNull();
      expect(barCount()).toBe("1 selected");
      expect(actionsButton().getAttribute("aria-disabled")).toBe("true");
    });

    it("a press outside that became a scroll leaves the next key's click alone", async () => {
      await render(<Picking initial={["t1"]} />);
      await userEvent.click(actionsButton());
      await focusInside(openMenu);
      // A finger lands on a row, then scrolls: no click follows.
      pointer(rowOf("t3"), "pointerdown");
      pointer(rowOf("t3"), "pointercancel");
      await userEvent.keyboard("{Escape}");
      await vi.waitFor(() => expect(openMenu()).toBeNull());
      stopButton().focus();
      await userEvent.keyboard("{Enter}");
      expect(selectBar()).toBeNull();
    });

    it.each([
      [
        "another pointer's cancel",
        (): void => void pointer(rowOf("t2"), "pointercancel", { pointerId: 2 }),
      ],
      [
        "a second finger that lands and scrolls",
        (): void => {
          pointer(rowOf("t2"), "pointerdown", { pointerId: 2, isPrimary: false });
          pointer(rowOf("t2"), "pointercancel", { pointerId: 2, isPrimary: false });
        },
      ],
    ])("a tap outside only closes it, whatever %s does", async (_, other) => {
      await render(<Picking initial={["t1"]} />);
      await userEvent.click(actionsButton());
      await focusInside(openMenu);
      const click = (): boolean =>
        rowOf("t3").dispatchEvent(
          new MouseEvent("click", { bubbles: true, cancelable: true, detail: 1 }),
        );
      pointer(rowOf("t3"), "pointerdown");
      other();
      pointer(rowOf("t3"), "pointerup");
      click();
      // Long enough for a tick to show.
      await wait(50);
      expect(ticked()).toEqual(["t1"]);
      // The next tap works again.
      click();
      await vi.waitFor(() => expect(ticked()).toEqual(["t1", "t3"]));
    });

    it.each([
      ["a row", () => rowOf("t3")],
      ["the bar's checkbox", () => barCheck()],
    ])("a tap outside, on %s, only closes it", async (_, target) => {
      const onSelectionChange = vi.fn<(keys: string[]) => void>();
      await render(<Picking initial={["t1"]} onSelectionChange={onSelectionChange} />);
      await userEvent.click(actionsButton());
      await focusInside(openMenu);
      await userEvent.click(target());
      await vi.waitFor(() => expect(openMenu()).toBeNull());
      expect(onSelectionChange).not.toHaveBeenCalled();
      expect(ticked()).toEqual(["t1"]);
      // The next tap works again.
      await userEvent.click(rowOf("t3"));
      expect(ticked()).toEqual(["t1", "t3"]);
    });
  });

  describe("ending and keeping", () => {
    it("ends when the app empties the selection after an action, with focus on Select", async () => {
      const screen = await render(<Picking initial={["t1"]} clearAfter />);
      await userEvent.click(actionsButton());
      await screen.getByRole("menuitem", { name: "Edit" }).click();
      await vi.waitFor(() => expect(selectBar()).toBeNull());
      expect(document.activeElement).toBe(selectButton());
      expect(
        document.querySelector(".tl-data-table__tools input, .tl-data-table__sheet-button"),
      ).not.toBeNull();
    });

    it("ends with ✕ when the app empties the selection a moment later", async () => {
      await render(<PickingLate />);
      await userEvent.click(stopButton());
      await expect.poll(selectBar).toBeNull();
      await wait(100);
      expect(selectBar()).toBeNull();
      expect(document.activeElement).toBe(selectButton());
    });

    it("stays on when the app leaves the selection after an action", async () => {
      const screen = await render(<Picking initial={["t1"]} />);
      await userEvent.click(actionsButton());
      await screen.getByRole("menuitem", { name: "Edit" }).click();
      await wait(50);
      expect(selectBar()).not.toBeNull();
      expect(ticked()).toEqual(["t1"]);
    });

    it.each([
      ["No data", { rows: [] }],
      ["Error", { rows: [], error: FAILED, onRetry: () => {} }],
    ])("ends in %s, even with nothing selected", async (_, props) => {
      const screen = await render(<Picking />);
      await userEvent.click(theSelectButton());
      await screen.rerender(<Picking {...props} />);
      expect(selectBar()).toBeNull();
      await screen.rerender(<Picking />);
      expect(selectBar()).toBeNull();
    });

    it("ends on a first load, which clears a selection the app set", async () => {
      const onSelectionChange = vi.fn<(keys: string[]) => void>();
      const screen = await render(
        <Picking initial={["t1"]} rows={[]} loading onSelectionChange={onSelectionChange} />,
      );
      expect(onSelectionChange.mock.calls).toEqual([[[]]]);
      expect(selectBar()).toBeNull();
      await screen.rerender(<Picking rows={TRAILS} />);
      expect(selectBar()).toBeNull();
    });

    it("with the pager, a page change clears the ticks and keeps select mode", async () => {
      const screen = await render(<PagedPicking />);
      await userEvent.click(theSelectButton());
      await userEvent.click(rowOf("m2"));
      await screen.getByRole("button", { name: "Next page" }).click();
      await vi.waitFor(() => expect(linesOf()[0]?.startsWith("Trail 11 |")).toBe(true));
      expect(ticked()).toEqual([]);
      expect(selectBar()).not.toBeNull();
      expect(barCount()).toBe("Select all");
      await userEvent.click(rowOf("m12"));
      expect(ticked()).toEqual(["m12"]);
    });

    it("with endless scroll, keeps the ticks as more rows load", async () => {
      const screen = await render(<Picking rows={MANY.slice(0, 5)} footer="scroll" total={60} />);
      await userEvent.click(theSelectButton());
      await userEvent.click(rowOf("m2"));
      await screen.rerender(<Picking rows={MANY.slice(0, 10)} footer="scroll" total={60} />);
      expect(ticked()).toEqual(["m2"]);
      expect(selectBar()).not.toBeNull();
    });

    it("pauses the rows and the bar's checkbox during a reload; ✕ still works", async () => {
      const screen = await render(<Picking initial={["t1"]} />);
      await screen.rerender(<Picking initial={["t1"]} loading />);
      expect(rowOf("t2").getAttribute("aria-disabled")).toBe("true");
      await userEvent.click(rowOf("t2"), { force: true });
      expect(ticked()).toEqual(["t1"]);
      expect(barCheck().getAttribute("aria-disabled")).toBe("true");
      await userEvent.click(barCheck(), { force: true });
      expect(ticked()).toEqual(["t1"]);
      await userEvent.click(stopButton());
      expect(selectBar()).toBeNull();
    });
  });

  describe("layout switch", () => {
    it("shows a selection made in the wide layout, and keeps it when turning wide again", async () => {
      const screen = await render(<Picking width={800} />);
      await screen.getByRole("checkbox", { name: "Select Lantern Ridge" }).click();
      await screen.rerender(<Picking width={360} />);
      await vi.waitFor(() => expect(isStacked()).toBe(true));
      expect(selectBar()).not.toBeNull();
      expect(ticked()).toEqual(["t2"]);
      await screen.rerender(<Picking width={800} />);
      await vi.waitFor(() => expect(isTable()).toBe(true));
      await expect
        .element(screen.getByRole("checkbox", { name: "Select Lantern Ridge" }))
        .toBeChecked();
      await screen.rerender(<Picking width={360} />);
      await vi.waitFor(() => expect(isStacked()).toBe(true));
      expect(selectBar()).not.toBeNull();
    });

    it("ends select mode when turning wide with nothing selected", async () => {
      const screen = await render(<Picking />);
      await userEvent.click(theSelectButton());
      await screen.rerender(<Picking width={800} />);
      await vi.waitFor(() => expect(isTable()).toBe(true));
      await screen.rerender(<Picking width={360} />);
      await vi.waitFor(() => expect(isStacked()).toBe(true));
      expect(selectBar()).toBeNull();
    });

    it("starts when the app selects rows, with focus left alone and an open sheet kept", async () => {
      const screen = await render(<AppSelected keys={[]} />);
      await userEvent.click(rowOf("t2"));
      await vi.waitFor(() => expect(sheet()).not.toBeNull());
      const focused = document.activeElement;
      await screen.rerender(<AppSelected keys={["t1"]} />);
      expect(selectBar()).not.toBeNull();
      expect(sheet()).not.toBeNull();
      expect(document.activeElement).toBe(focused);
    });

    it("closes an open Actions menu when turning wide", async () => {
      const screen = await render(<Picking initial={["t1"]} />);
      await userEvent.click(actionsButton());
      await focusInside(openMenu);
      await screen.rerender(<Picking width={800} initial={["t1"]} />);
      await vi.waitFor(() => expect(isTable()).toBe(true));
      expect(document.querySelector(".tl-menu__list:popover-open")).toBeNull();
      expect(document.activeElement).not.toBe(document.body);
    });
  });
});

/** Every phone part on at once: search, filters with chips, Select, groups, icons, Open, row
 * actions and the pager row, with the search, filters, page and selection kept here (D-408). */
function WholePhone({
  width = 360,
  dir = "ltr",
  initial = [],
  loading = false,
}: {
  width?: number;
  dir?: "ltr" | "rtl";
  initial?: string[];
  loading?: boolean;
}): React.ReactNode {
  const [filters, setFilters] = useState<DataTableFilters>(TWO_ON);
  const [search, setSearch] = useState("Trail");
  const [shown, setShown] = useState(1);
  const [keys, setKeys] = useState<string[]>(initial);
  return (
    <div dir={dir}>
      <button type="button">Before</button>
      <div style={{ inlineSize: width }}>
        <Trails
          columns={FILTER_COLUMNS}
          rows={MANY.slice((shown - 1) * 10, shown * 10)}
          total={60}
          footer="pager"
          page={shown}
          onPageChange={setShown}
          searchLabel="Search trails"
          search={search}
          onSearchChange={setSearch}
          filters={filters}
          onFiltersChange={setFilters}
          sort={{ key: "status", direction: "descending" }}
          groupBy="status"
          stacked={{ icon: () => <Icon name="search" /> }}
          onRowOpen={() => {}}
          rowActions={[
            { label: "Rename", onSelect: () => {} },
            { label: "Delete", tone: "danger", onSelect: () => {} },
          ]}
          selectionActions={[
            { label: "Edit", onSelect: () => {} },
            { label: "Delete", tone: "danger", onSelect: () => {} },
          ]}
          selected={keys}
          onSelectionChange={setKeys}
          loading={loading}
        />
      </div>
      <button type="button">After</button>
    </div>
  );
}

/** What has focus, as a short name: its label, or its text. */
const focusName = (): string => {
  const element = document.activeElement;
  if (element === null || element === document.body) {
    return "body";
  }
  if (element.classList.contains("tl-data-table__stacked-row")) {
    return "row";
  }
  return (
    element.getAttribute("aria-label") ??
    (element instanceof HTMLInputElement ? (element.labels?.[0]?.textContent ?? "input") : null) ??
    element.textContent
  ).trim();
};

/** The names focus reaches from Before, one Tab at a time, up to After. */
const tabOrder = async (): Promise<string[]> => {
  query("button").focus();
  const names: string[] = [];
  for (let step = 0; step < 20 && names.at(-1) !== "After"; step += 1) {
    // oxlint-disable-next-line no-await-in-loop -- key presses happen in order
    await userEvent.keyboard("{Tab}");
    names.push(focusName());
  }
  return names;
};

/** The parts that spill sideways. */
const spilling = (): string[] =>
  [
    ".tl-data-table",
    ".tl-data-table__toolbar",
    ".tl-data-table__chips",
    ".tl-data-table__list",
    ".tl-data-table__footer",
    ".tl-data-table__select-bar:not(.tl-data-table__select-sizer)",
  ].flatMap((selector) => {
    const part = document.querySelector(selector);
    return part !== null && part.scrollWidth > part.clientWidth ? [selector] : [];
  });

describe.each(["ltr", "rtl"] as const)("whole phone table, %s", (dir) => {
  /** The arrow key that moves forward in this direction. */
  const forward = dir === "ltr" ? "{ArrowRight}" : "{ArrowLeft}";

  it("tabs through the parts in order", async () => {
    await render(<WholePhone dir={dir} />);
    // Previous is off on page 1, so Tab passes it.
    expect(await tabOrder()).toEqual([
      "Search trails",
      "Clear search",
      "Filter and sort, 2 filters on",
      "Select",
      "Remove Region: Foothills",
      "Remove Distance: 2–8 mi",
      "row",
      "Next page",
      "After",
    ]);
  });

  it("tabs through select mode in order, with the arrows inside the bar", async () => {
    await render(<WholePhone dir={dir} initial={["m1"]} />);
    // The bar covers search and filters, chips included (D-241); it's one Tab stop.
    expect(await tabOrder()).toEqual(["Select all on this page", "row", "Next page", "After"]);
    barCheck().focus();
    await userEvent.keyboard(forward);
    expect(document.activeElement).toBe(actionsButton());
    await userEvent.keyboard(forward);
    expect(document.activeElement).toBe(stopButton());
    await userEvent.keyboard(forward);
    expect(document.activeElement).toBe(barCheck());
  });

  it("sheets and menus take, keep and give back focus", async () => {
    const screen = await render(<WholePhone dir={dir} />);
    /** Tab and Shift+Tab stay inside the open sheet, or pass through the browser's own (the body). */
    const keepsFocus = async (): Promise<void> => {
      const reached: Array<Element | null> = [];
      for (const key of [...Array.from({ length: 10 }, () => "{Tab}"), "{Shift>}{Tab}{/Shift}"]) {
        // oxlint-disable-next-line no-await-in-loop -- key presses happen in order
        await userEvent.keyboard(key);
        reached.push(document.activeElement);
      }
      expect(
        reached.filter((element) => element !== document.body && !dialog().contains(element)),
      ).toEqual([]);
    };

    // The details sheet: Enter on a row opens it with focus inside; Escape gives it back.
    const row = rowOf("m2");
    row.focus();
    await userEvent.keyboard("{Enter}");
    await expect.element(screen.getByRole("dialog", { name: "Trail 2" })).toBeVisible();
    expect(document.activeElement).toBe(query("h2", dialog()));
    expect([...dialog().querySelectorAll("button")].map((b) => b.textContent)).toEqual([
      "Open",
      "Rename",
      "Delete",
      "Close",
    ]);
    await keepsFocus();
    await userEvent.keyboard("{Escape}");
    await vi.waitFor(() => expect(sheet()).toBeNull());
    expect(focusedKey()).toBe("m2");

    // The filter sheet: its first page, Sort's page with the arrows, a filter's page, then Escape.
    sheetButton().focus();
    await userEvent.keyboard("{Enter}");
    await expect.element(screen.getByRole("dialog", { name: "Filter and sort" })).toBeVisible();
    expect(activeLabel()).toBe("Filter and sort");
    await keepsFocus();
    await screen.getByRole("button", { name: "Sort by, Status, Z to A" }).click();
    await screen.getByRole("radio", { name: "Status" }).click();
    await userEvent.keyboard("{ArrowDown}");
    expect(document.activeElement?.getAttribute("type")).toBe("radio");
    expect(dialog().contains(document.activeElement)).toBe(true);
    await screen.getByRole("button", { name: "Back" }).click();
    await screen.getByRole("button", { name: "Region, Foothills" }).click();
    expect(document.activeElement?.textContent).toBe("Region");
    await userEvent.keyboard("{Escape}");
    await vi.waitFor(() => expect(sheet()).toBeNull());
    expect(document.activeElement).toBe(sheetButton());

    // Select mode's Actions menu: the arrows move, Escape gives focus back to Actions.
    theSelectButton().focus();
    await userEvent.keyboard("{Enter}");
    expect(document.activeElement).toBe(barCheck());
    await userEvent.keyboard(" ");
    actionsButton().focus();
    await userEvent.keyboard("{ArrowDown}");
    await focusInside(openMenu);
    const items = screen.getByRole("menuitem").elements();
    expect(document.activeElement).toBe(items[0]);
    await userEvent.keyboard("{ArrowDown}");
    expect(document.activeElement).toBe(items[1]);
    await userEvent.keyboard("{Escape}");
    await vi.waitFor(() => expect(openMenu()).toBeNull());
    expect(document.activeElement).toBe(actionsButton());
  });

  it("fits a 320px box, and so does select mode", async () => {
    const screen = await render(<WholePhone dir={dir} width={320} />);
    expect(document.querySelectorAll(".tl-data-table__chip")).toHaveLength(2);
    expect(spilling()).toEqual([]);
    await screen.unmount();
    await render(<WholePhone dir={dir} width={320} initial={["m1", "m2", "m3"]} />);
    expect(barCount()).toBe("3 selected");
    expect(spilling()).toEqual([]);
  });
});

describe("whole phone table and motion", () => {
  it("stops every transition under reduced motion", async () => {
    noMotion.remove();
    try {
      // In select mode, Enter on a row opens its sheet; then the table loads again.
      const screen = await render(<WholePhone initial={["m1"]} />);
      rowOf("m2").focus();
      await userEvent.keyboard("{Enter}");
      await vi.waitFor(() => expect(sheet()).not.toBeNull());
      await screen.rerender(<WholePhone loading initial={["m1"]} />);
      expect(selectBar()).not.toBeNull();
      /** Every part of the table and the open sheet, with its pseudo-elements, that still moves. */
      const moving = (): string[] =>
        [
          ...query(".tl-data-table").querySelectorAll("*"),
          ...dialog().querySelectorAll("*"),
          dialog(),
        ].flatMap((element) =>
          [undefined, "::before", "::after", "::backdrop"].flatMap((pseudo) => {
            const style = getComputedStyle(element, pseudo);
            const moves =
              style.transitionDuration.split(", ").some((time) => time !== "0s") ||
              style.animationName !== "none";
            return moves ? [`${element.className}${pseudo ?? ""}`] : [];
          }),
        );
      // Something moves to begin with: the progress bar slides.
      expect(moving()).toContain("tl-data-table__progress::after");
      await setMedia({ "prefers-reduced-motion": "reduce" });
      expect(moving()).toEqual([]);
    } finally {
      await setMedia({});
      document.head.append(noMotion);
    }
  });
});

const RegionFiltered = (): React.ReactNode => {
  const [filters, setFilters] = useState<DataTableFilters>({ region: { values: ["Coast"] } });
  return (
    <Boxed
      filters={filters}
      onFiltersChange={setFilters}
      rows={Object.keys(filters).length === 0 ? TRAILS : []}
    />
  );
};

const FailedLoad = (): React.ReactNode => {
  const [loading, setLoading] = useState(false);
  return (
    <Boxed
      rows={[]}
      loading={loading}
      error={loading ? null : FAILED}
      onRetry={() => setLoading(true)}
    />
  );
};

/** One chosen row, and an action for it. */
const OneChosen = ({ width }: { width: number }): React.ReactNode => (
  <Boxed
    width={width}
    selected={["t1"]}
    onSelectionChange={() => {}}
    selectionActions={[{ label: "Archive", onSelect: () => {} }]}
  />
);

describe("focus when its button goes", () => {
  it("goes to select mode's checkbox when a wide table with focus in its bar turns narrow", async () => {
    await page.viewport(1000, 800);
    const screen = await render(<OneChosen width={900} />);
    const action = screen.getByRole("button", { name: "Archive" }).element();
    if (!(action instanceof HTMLElement)) {
      throw new Error("no button");
    }
    action.focus();
    await screen.rerender(<OneChosen width={400} />);
    await expect.poll(() => selectBar()).not.toBeNull();
    await expect.poll(() => document.activeElement).toBe(barCheck());
  });

  it("goes to the last row when Try again asks for more rows", async () => {
    let asked = 0;
    await render(
      <Boxed
        rows={MANY.slice(0, 10)}
        total={60}
        footer="scroll"
        maxHeight={240}
        onLoadMore={async () => {
          asked += 1;
          return asked === 1 ? Promise.reject(new Error("offline")) : new Promise<void>(() => {});
        }}
      />,
    );
    query(".tl-data-table__scroll").scrollTop = 10_000;
    await expect.poll(() => document.querySelector(".tl-data-table__end button")).not.toBeNull();
    query(".tl-data-table__end button").focus();
    await userEvent.keyboard("{Enter}");
    await expect.poll(() => asked).toBe(2);
    await expect.poll(focusedKey).toBe("m10");
  });

  it("goes to the filter button when Clear filters empties the filters of a table without search", async () => {
    await render(<RegionFiltered />);
    query(".tl-data-table__state button").focus();
    await userEvent.keyboard("{Enter}");
    await expect.poll(() => stackedRows().length).toBe(3);
    expect(document.activeElement).toBe(query(".tl-data-table__sheet-button"));
  });

  it("stays in the table when the error's Try again starts a load", async () => {
    await render(<FailedLoad />);
    query(".tl-data-table__state button").focus();
    await userEvent.keyboard("{Enter}");
    await expect.poll(() => document.querySelector(".tl-data-table__state")).toBeNull();
    expect(document.activeElement).toBe(query(".tl-data-table__list"));
  });
});

describe("wrapped lines", () => {
  interface NoteRow {
    id: string;
    note: string;
    region: string;
    report: string;
    distance: number;
  }

  const LONG_NOTE =
    "Fallen cedar across the lower switchback, easy to step over for now. Upper meadow holds shallow puddles after Tuesday rain.";

  const SHORT_ROWS: NoteRow[] = [
    { id: "s1", note: "Short note", region: "Foothills", report: "2026-12-14", distance: 4.2 },
  ];

  const LONG_ROWS: NoteRow[] = [
    { id: "l1", note: LONG_NOTE, region: "North Ridge", report: "2026-12-11", distance: 7.8 },
  ];

  it("wraps primary onto multiple lines while keeping trailing on one line", async () => {
    const cols: DataTableColumn<NoteRow>[] = [
      { key: "note", label: "Note", wrap: true },
      { key: "region", label: "Region" },
      { key: "report", label: "Last report", type: "date" },
      { key: "distance", label: "Distance", type: "number" },
    ];
    await render(
      <div style={{ inlineSize: "360px" }}>
        <DataTable
          label="Trail notes"
          columns={cols}
          rows={LONG_ROWS}
          rowKey={(r) => r.id}
          loadingLabel="Loading"
          empty={{ title: "Empty" }}
        />
      </div>,
    );
    const row = stackedRows()[0]!;
    expect(row.hasAttribute("data-wrap")).toBe(true);
    const primary = query(".tl-data-table__primary", row);
    const secondary = query(".tl-data-table__secondary", row);
    const trailing = query(".tl-data-table__trailing", row);
    expect(primary.hasAttribute("data-wrap")).toBe(true);
    expect(secondary.hasAttribute("data-wrap")).toBe(false);
    expect(getComputedStyle(primary).whiteSpace).toBe("normal");
    expect(getComputedStyle(trailing).whiteSpace).toBe("nowrap");
    expect(row.getBoundingClientRect().height).toBeGreaterThan(80);
  });

  it("wraps secondary when a column shown in secondary sets wrap", async () => {
    const cols: DataTableColumn<NoteRow>[] = [
      { key: "region", label: "Region" },
      { key: "note", label: "Note", wrap: true },
      { key: "distance", label: "Distance", type: "number" },
    ];
    await render(
      <div style={{ inlineSize: "360px" }}>
        <DataTable
          label="Trail notes"
          columns={cols}
          rows={LONG_ROWS}
          rowKey={(r) => r.id}
          loadingLabel="Loading"
          empty={{ title: "Empty" }}
        />
      </div>,
    );
    const row = stackedRows()[0]!;
    const secondary = query(".tl-data-table__secondary", row);
    expect(secondary.hasAttribute("data-wrap")).toBe(true);
    expect(getComputedStyle(secondary).whiteSpace).toBe("normal");
    expect(row.getBoundingClientRect().height).toBeGreaterThan(80);
  });

  it("keeps two-line stacked row height unchanged when a column sets wrap", async () => {
    const plainCols: DataTableColumn<NoteRow>[] = [
      { key: "note", label: "Note" },
      { key: "region", label: "Region" },
      { key: "distance", label: "Distance", type: "number" },
    ];
    const wrappedCols: DataTableColumn<NoteRow>[] = [
      { key: "note", label: "Note", wrap: true },
      { key: "region", label: "Region" },
      { key: "distance", label: "Distance", type: "number" },
    ];
    const first = await render(
      <div style={{ inlineSize: "360px" }}>
        <DataTable
          label="Plain"
          columns={plainCols}
          rows={SHORT_ROWS}
          rowKey={(r) => r.id}
          loadingLabel="Loading"
          empty={{ title: "Empty" }}
        />
      </div>,
    );
    const plainHeight = stackedRows()[0]!.getBoundingClientRect().height;
    await first.unmount();

    const second = await render(
      <div style={{ inlineSize: "360px" }}>
        <DataTable
          label="Wrapped"
          columns={wrappedCols}
          rows={SHORT_ROWS}
          rowKey={(r) => r.id}
          loadingLabel="Loading"
          empty={{ title: "Empty" }}
        />
      </div>,
    );
    const wrappedHeight = stackedRows()[0]!.getBoundingClientRect().height;
    await second.unmount();
    expect(wrappedHeight).toBe(plainHeight);
  });

  it("aligns the select-mode checkbox with the top line of a tall wrapped row", async () => {
    const cols: DataTableColumn<NoteRow>[] = [
      { key: "note", label: "Note", wrap: true },
      { key: "region", label: "Region" },
      { key: "distance", label: "Distance", type: "number" },
    ];
    await render(
      <div style={{ inlineSize: "360px" }}>
        <DataTable
          label="Trail notes"
          columns={cols}
          rows={LONG_ROWS}
          rowKey={(r) => r.id}
          selected={["l1"]}
          onSelectionChange={() => {}}
          loadingLabel="Loading"
          empty={{ title: "Empty" }}
        />
      </div>,
    );
    const row = stackedRows()[0]!;
    const check = query(".tl-data-table__stacked-check", row);
    const primary = query(".tl-data-table__primary", row);
    const rowBox = row.getBoundingClientRect();
    const checkBox = check.getBoundingClientRect();
    expect(rowBox.height).toBeGreaterThan(80);
    expect(checkBox.top - rowBox.top).toBeLessThan(20);
    expect(Math.abs(checkBox.top - primary.getBoundingClientRect().top)).toBeLessThanOrEqual(4);
  });

  it("clips a long Badge inside a wrapped primary line without overflowing or overlapping trailing", async () => {
    const cols: DataTableColumn<NoteRow>[] = [
      {
        key: "note",
        label: "Note",
        wrap: true,
        cell: () => <Badge>Very long unwrappable status badge label that must stay clipped</Badge>,
      },
      { key: "region", label: "Region" },
      { key: "distance", label: "Distance", type: "number" },
    ];
    await render(
      <div style={{ inlineSize: "360px" }}>
        <DataTable
          label="Trail notes"
          columns={cols}
          rows={SHORT_ROWS}
          rowKey={(r) => r.id}
          loadingLabel="Loading"
          empty={{ title: "Empty" }}
        />
      </div>,
    );
    const list = query(".tl-data-table__list");
    const row = stackedRows()[0]!;
    const primary = query(".tl-data-table__primary", row);
    const trailing = query(".tl-data-table__trailing", row);
    expect(list.scrollWidth).toBeLessThanOrEqual(list.clientWidth);
    expect(getComputedStyle(primary).overflow).toBe("hidden");
    expect(getComputedStyle(primary).textOverflow).toBe("ellipsis");
    expect(primary.getBoundingClientRect().right).toBeLessThanOrEqual(
      trailing.getBoundingClientRect().left,
    );
  });

  it("centers a short primary-only wrapped row and keeps its icon and trailing aligned", async () => {
    const cols: DataTableColumn<NoteRow>[] = [
      { key: "note", label: "Note", wrap: true },
      { key: "distance", label: "Distance", type: "number" },
    ];
    await render(
      <div style={{ inlineSize: "360px" }}>
        <DataTable
          label="Trail notes"
          columns={cols}
          rows={SHORT_ROWS}
          rowKey={(r) => r.id}
          stacked={{
            primary: "note",
            secondary: [],
            trailing: "distance",
            icon: () => <Icon name="clock" />,
          }}
          loadingLabel="Loading"
          empty={{ title: "Empty" }}
        />
      </div>,
    );
    const row = stackedRows()[0]!;
    expect(row.hasAttribute("data-single")).toBe(true);
    const rowBox = row.getBoundingClientRect();
    const primaryBox = query(".tl-data-table__primary", row).getBoundingClientRect();
    const iconBox = query(".tl-data-table__stacked-icon", row).getBoundingClientRect();
    const trailingBox = query(".tl-data-table__trailing", row).getBoundingClientRect();
    const topGap = primaryBox.top - rowBox.top;
    const bottomGap = rowBox.bottom - primaryBox.bottom;
    expect(Math.abs(topGap - bottomGap)).toBeLessThanOrEqual(2);
    const primaryCenter = (primaryBox.top + primaryBox.bottom) / 2;
    const iconCenter = (iconBox.top + iconBox.bottom) / 2;
    const trailingCenter = (trailingBox.top + trailingBox.bottom) / 2;
    expect(Math.abs(iconCenter - primaryCenter)).toBeLessThanOrEqual(2);
    expect(Math.abs(trailingCenter - primaryCenter)).toBeLessThanOrEqual(2);
  });
});

describe("sortable={false}", () => {
  it("omits the Sort button and toolbar without search, filters, or selection, and keeps groupBy", async () => {
    await render(<Boxed sortable={false} groupBy="status" />);
    expect(document.querySelector(".tl-data-table__sheet-button")).toBeNull();
    expect(document.querySelector(".tl-data-table__toolbar")).toBeNull();
    expect(
      [...document.querySelectorAll(".tl-data-table__group-heading")].map((h) => h.textContent),
    ).toEqual(["Open", "Closed"]);
  });

  it("shows search without a filter/sort button when only searchLabel is set", async () => {
    const onSearchChange = vi.fn<(search: string) => void>();
    const screen = await render(
      <Boxed sortable={false} searchLabel="Search trails" onSearchChange={onSearchChange} />,
    );
    expect(document.querySelector(".tl-data-table__sheet-button")).toBeNull();
    const field = screen.getByRole("searchbox", { name: "Search trails" });
    await expect.element(field).toBeVisible();
    expect(document.querySelector(".tl-input-button")).toBeNull();
    await field.fill("Cedar");
    await expect.poll(() => onSearchChange.mock.calls.at(-1)?.[0]).toBe("Cedar");
    await expect.element(screen.getByRole("button", { name: "Clear search" })).toBeVisible();
    await screen.getByRole("button", { name: "Clear search" }).click();
    await expect.poll(() => onSearchChange.mock.calls.at(-1)?.[0]).toBe("");
    await expect.element(field).toHaveValue("");
  });

  it("shows only Select in the toolbar when only selection is enabled", async () => {
    await render(<Boxed sortable={false} onSelectionChange={() => {}} />);
    expect(document.querySelector(".tl-data-table__sheet-button")).toBeNull();
    const tools = query(".tl-data-table__tools");
    expect([...tools.children].map((child) => child.textContent)).toEqual(["Select"]);
  });

  it("names the button and sheet Filter without Sort when filters are enabled", async () => {
    const onFiltersChange = vi.fn<(filters: DataTableFilters) => void>();
    const onSortChange = vi.fn<(sort: DataTableSort) => void>();
    const screen = await render(
      <Boxed
        sortable={false}
        columns={FILTER_COLUMNS}
        onFiltersChange={onFiltersChange}
        onSortChange={onSortChange}
        filters={{ region: { values: ["Foothills"] } }}
      />,
    );
    const button = screen.getByRole("button", { name: "Filter, 1 filter on" });
    await expect.element(button).toBeVisible();
    expect(button.element().textContent).toBe("Filter1");

    await button.click();
    const dialogEl = screen.getByRole("dialog", { name: "Filter" });
    await expect.element(dialogEl).toBeVisible();
    expect(dialogEl.element().querySelector("[data-page='\u0000sort']")).toBeNull();
    expect(screen.getByRole("button", { name: /Sort by/ }).query()).toBeNull();

    await screen.getByRole("button", { name: /Trail,/ }).click();
    const contains = screen.getByRole("textbox", { name: "Trail contains" });
    await expect.element(contains).toBeVisible();
    await contains.fill("Cedar");
    await screen.getByRole("button", { name: "Apply" }).click();
    await expect.poll(() => onFiltersChange.mock.calls.length).toBe(1);
    expect(onFiltersChange.mock.calls[0]![0]).toEqual({
      region: { values: ["Foothills"] },
      trail: { contains: "Cedar" },
    });
    expect(onSortChange).not.toHaveBeenCalled();

    await screen.rerender(
      <Boxed
        sortable={false}
        columns={FILTER_COLUMNS}
        onFiltersChange={onFiltersChange}
        onSortChange={onSortChange}
      />,
    );
    await expect.element(screen.getByRole("button", { name: "Filter", exact: true })).toBeVisible();
  });

  it("omits the filter button and toolbar when onFiltersChange is set but every column has filter: false", async () => {
    const noFilterColumns: DataTableColumn<Trail>[] = [
      { key: "trail", label: "Trail", filter: false },
      { key: "region", label: "Region", type: "options", filter: false },
      { key: "report", label: "Last report", type: "date", filter: false },
      { key: "distance", label: "Distance", type: "number", unit: "mi", filter: false },
      { key: "status", label: "Status", type: "options", filter: false },
    ];
    await render(<Boxed sortable={false} columns={noFilterColumns} onFiltersChange={() => {}} />);
    expect(document.querySelector(".tl-data-table__sheet-button")).toBeNull();
    expect(document.querySelector(".tl-data-table__toolbar")).toBeNull();
  });

  it("closes the open sort-only sheet cleanly and restores focus to the Tab-stop row", async () => {
    const screen = await render(<Boxed sortable />);
    await screen.getByRole("button", { name: "Sort", exact: true }).click();
    await expect.element(screen.getByRole("dialog", { name: "Sort" })).toBeVisible();

    await screen.rerender(<Boxed sortable={false} />);
    await expect.element(screen.getByRole("dialog")).not.toBeInTheDocument();
    expect(document.querySelector(".tl-data-table__sheet-button")).toBeNull();
    await expect
      .poll(() => document.activeElement)
      .toBe(query(".tl-data-table__list [data-key][tabindex='0']"));
  });

  it("closes the open sort-only sheet and moves focus to Select when selection is enabled", async () => {
    const screen = await render(<Boxed sortable onSelectionChange={() => {}} />);
    await screen.getByRole("button", { name: "Sort", exact: true }).click();
    await expect.element(screen.getByRole("dialog", { name: "Sort" })).toBeVisible();

    await screen.rerender(<Boxed sortable={false} onSelectionChange={() => {}} />);
    await expect.element(screen.getByRole("dialog")).not.toBeInTheDocument();
    await expect
      .poll(() => document.activeElement)
      .toBe(screen.getByRole("button", { name: "Select", exact: true }).element());
  });

  it("closes the open sort-only sheet and moves focus to the list when there are no rows", async () => {
    const screen = await render(<Boxed sortable rows={[]} />);
    await screen.getByRole("button", { name: "Sort", exact: true }).click();
    await expect.element(screen.getByRole("dialog", { name: "Sort" })).toBeVisible();

    await screen.rerender(<Boxed sortable={false} rows={[]} />);
    await expect.element(screen.getByRole("dialog")).not.toBeInTheDocument();
    await expect.poll(() => document.activeElement).toBe(query(".tl-data-table__list"));
    expect(document.activeElement).not.toBe(document.body);
  });
});
