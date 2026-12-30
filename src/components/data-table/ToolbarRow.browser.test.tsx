// The strip above a wide table in a real browser (D-515 to D-524): one frame with the table, 36px
// controls with a mouse and 44px on touch, a selection that moves nothing, and a ⋯ menu for what doesn't fit.
import "../../tokens.css";
import "../../components.css";
import { page, userEvent } from "vitest/browser";
import { render } from "vitest-browser-react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { contrast, resolveToken, type Rgb } from "../../../test/color.js";
import { hasTouch, isIphone, setTouch } from "../../../test/emulate.js";
import { findIn, focusInside } from "../../../test/find.js";
import {
  composite,
  paint,
  paintedBackground,
  sequentially,
  textContrast,
  whileForced,
} from "../../../test/states.js";
import { PALETTES, THEMES } from "../../tokens/palettes.js";
import { Input } from "../field/Input.js";
import { Icon } from "../icon/Icon.js";
import { DataTable, type DataTableProps, type DataTableSelectionAction } from "./DataTable.js";

interface Tool {
  id: string;
  name: string;
  place: string;
}

const TOOLS: Tool[] = [
  { id: "t1", name: "Hammer", place: "Shed" },
  { id: "t2", name: "Ladder", place: "Garage" },
];
const nothing = (): void => {};
const FEW: DataTableSelectionAction<Tool>[] = [
  { label: "Edit", onSelect: nothing },
  { label: "Delete", tone: "danger", onSelect: nothing },
];
const MANY: DataTableSelectionAction<Tool>[] = [
  ...FEW,
  { label: "Move to another place", onSelect: nothing },
  { label: "Export as a spreadsheet", onSelect: nothing },
  { label: "Lend to a neighbor", onSelect: nothing },
  { label: "Print the labels", onSelect: nothing },
];

type Props = Partial<DataTableProps<Tool>> & { dir?: "ltr" | "rtl"; width?: number };

/** A table in a box of its own width, with the strip's parts a test asks for. */
function Tools({ dir = "ltr", width = 900, ...props }: Props): React.ReactNode {
  // Clear of the page's top edge, which would cut a tap area off.
  return (
    <div dir={dir} style={{ inlineSize: `${width}px`, marginBlockStart: "40px" }}>
      <DataTable
        label="Tools"
        loadingLabel="Loading tools"
        empty={{ title: "No tools yet" }}
        rows={TOOLS}
        rowKey={(tool) => tool.id}
        columns={[
          { key: "name", label: "Tool" },
          { key: "place", label: "Place" },
        ]}
        {...props}
      />
    </div>
  );
}

const STRIP = ".tl-data-table__toolbar";
const SEARCH = ".tl-data-table__tools > .tl-input-group";
const FIELD = ".tl-data-table__search";
const BAR = ".tl-data-table__bar";
const BUTTONS = ".tl-data-table__bar-button";
const VIEW = ".tl-data-table__view > .tl-button";
const SCROLL = ".tl-data-table__scroll";
const HINT = ".tl-data-table__bar-hint";
const COUNT = ".tl-data-table__bar-count";

const round = (value: number): number => Math.round(value * 10) / 10;
const boxOf = (selector: string): DOMRect => findIn(selector).getBoundingClientRect();

/** A part's top, from the strip's own top inside its edge and padding, and its height. */
function placeOf(part: string | Element): [top: number, height: number] {
  const box = (typeof part === "string" ? findIn(part) : part).getBoundingClientRect();
  return [round(box.top - boxOf(STRIP).top - 9), round(box.height)];
}

/** The strip's height below the frame's top edge: its padding, its controls and its line. */
const stripHeight = (): number => round(boxOf(STRIP).height - 1);

/** The bar's buttons: the actions on the line, ⋯ and ✕. */
const buttons = (): HTMLButtonElement[] => [
  ...document.querySelectorAll<HTMLButtonElement>(`${BAR} ${BUTTONS}`),
];
/** A button's words, or its name when it shows only an icon. */
const nameOf = (each: Element): string =>
  each.textContent === "" ? (each.getAttribute("aria-label") ?? "") : each.textContent;
const names = (): string[] => buttons().map(nameOf);
function button(name: string): HTMLButtonElement {
  const found = buttons().find((each) => nameOf(each) === name);
  if (found === undefined) {
    throw new Error(`no ${name} in the bar`);
  }
  return found;
}
const menuOpen = (): boolean =>
  document.querySelector(`${BAR} .tl-menu__list:popover-open`) !== null;
const menuItems = (): string[] =>
  [...document.querySelectorAll(`${BAR} .tl-menu__item`)].map((item) => item.textContent);
/** Search's width, or `null` without search. */
const searchWidth = (): number | null =>
  document.querySelector(SEARCH) === null ? null : round(boxOf(SEARCH).width);
/** How many of the bar's buttons Tab reaches. */
const tabStops = (): number => buttons().filter((each) => each.tabIndex === 0).length;
const focusedName = (): string =>
  document.activeElement === null ? "" : nameOf(document.activeElement);

/** How much of a button, through its middle, takes a tap: down, then across. */
function tapArea(target: Element): [height: number, width: number] {
  target.scrollIntoView({ block: "center", inline: "center" });
  const box = target.getBoundingClientRect();
  const step = 0.25;
  const hit = (x: number, y: number): boolean =>
    document.elementFromPoint(x, y)?.closest("button") === target;
  let down = 0;
  for (let y = box.top - 30; y < box.bottom + 30; y += step) {
    down += hit(box.left + box.width / 2, y) ? 1 : 0;
  }
  let across = 0;
  for (let x = box.left - 30; x < box.right + 30; x += step) {
    across += hit(x, box.top + box.height / 2) ? 1 : 0;
  }
  return [down * step, across * step];
}

/** The screens a wide table shows on. Desktop WebKit has no touch screen; an iPhone always is one. */
const SCREENS: Array<[name: string, size: number, setUp: () => Promise<void>]> = [
  ...(isIphone
    ? []
    : ([["with a mouse", 36, async () => page.viewport(1280, 800)]] satisfies Array<
        [string, number, () => Promise<void>]
      >)),
  ["at 760px", 44, async () => page.viewport(760, 800)],
  ...(hasTouch
    ? ([
        [
          "on a touch screen",
          44,
          async () => {
            await page.viewport(1280, 800);
            await setTouch(true);
          },
        ],
      ] satisfies Array<[string, number, () => Promise<void>]>)
    : []),
];

const root = document.documentElement;
/** Whether the device can hover: an iPhone can't, so nothing there has a hover look. */
const canHover = window.matchMedia("(hover: hover)").matches;

// Looks are read at once, not part of the way through a fade.
const noTransitions = document.createElement("style");
noTransitions.textContent = "*, *::before, *::after { transition: none !important; }";

beforeEach(() => {
  document.head.append(noTransitions);
});

afterEach(() => {
  noTransitions.remove();
  root.removeAttribute("data-palette");
  root.removeAttribute("data-theme");
});

describe.each(["ltr", "rtl"] as const)("the strip above a wide table, %s", (dir) => {
  /** The start and end edges of a box, as the text runs. */
  const edges = (box: DOMRect): [start: number, end: number] =>
    dir === "ltr" ? [round(box.left), round(box.right)] : [round(-box.right), round(-box.left)];

  /** Search, the count, the bar's buttons and View, as they run along the line. */
  const lineParts = (): Array<[start: number, end: number]> => [
    ...[SEARCH, COUNT].map((part) => edges(boxOf(part))),
    ...buttons().map((each) => edges(each.getBoundingClientRect())),
    edges(boxOf(VIEW)),
  ];
  /** Whether each of them starts after the one before it ends, with the count and buttons whole. */
  const inOrder = (): boolean =>
    lineParts().every(([start], at, parts) => at === 0 || start >= parts[at - 1]![1]) &&
    [findIn(COUNT), ...buttons()].every((each) => each.scrollWidth <= each.clientWidth);

  /** Where everything a selection mustn't move is. */
  const places = (): Record<string, unknown> => ({
    strip: stripHeight(),
    search:
      document.querySelector(SEARCH) === null
        ? null
        : [round(boxOf(SEARCH).top), edges(boxOf(SEARCH))[0]],
    view:
      document.querySelector(VIEW) === null
        ? null
        : [round(boxOf(VIEW).top), ...edges(boxOf(VIEW))],
    headings: round(boxOf("thead").top),
    rows: [...document.querySelectorAll("tbody tr")].map((row) =>
      round(row.getBoundingClientRect().top),
    ),
  });

  // AC-1
  it.each([
    ["search", { searchLabel: "Search tools", viewMenu: false }],
    ["View", {}],
    ["rows to select", { viewMenu: false, selectionActions: FEW }],
    ["rows the app only listens to", { viewMenu: false, onSelectionChange: nothing }],
  ] satisfies Array<[string, Props]>)(
    "is the top of the table's one frame with only %s",
    async (_name, props) => {
      await page.viewport(1280, 800);
      await render(<Tools dir={dir} {...props} />);
      expect(findIn(".tl-data-table").hasAttribute("data-strip")).toBe(true);
      const strip = getComputedStyle(findIn(STRIP));
      const edge = resolveToken("input");
      expect(paint(strip.backgroundColor)).toEqual(resolveToken("card"));
      expect(
        [strip.borderTopColor, strip.borderLeftColor, strip.borderRightColor].map(paint),
      ).toEqual([edge, edge, edge]);
      expect([strip.borderBottomWidth, paint(strip.borderBottomColor)]).toEqual([
        "1px",
        resolveToken("border"),
      ]);
      expect(strip.borderTopLeftRadius).toBe(strip.borderTopRightRadius);
      expect(Number.parseFloat(strip.borderTopLeftRadius)).toBeGreaterThan(0);
      expect([strip.borderBottomLeftRadius, strip.borderBottomRightRadius]).toEqual(["0px", "0px"]);
      // No gap, and no second edge or corner where they meet.
      const scroll = getComputedStyle(findIn(SCROLL));
      expect(boxOf(SCROLL).top).toBe(boxOf(STRIP).bottom);
      expect(edges(boxOf(SCROLL))).toEqual(edges(boxOf(STRIP)));
      expect([
        scroll.borderTopWidth,
        scroll.borderTopLeftRadius,
        scroll.borderTopRightRadius,
      ]).toEqual(["0px", "0px", "0px"]);
      expect(paint(scroll.borderLeftColor)).toEqual(edge);
    },
  );

  // AC-2
  it("has no strip with no search, no View and no rows to select", async () => {
    await render(<Tools dir={dir} viewMenu={false} />);
    expect(document.querySelector(STRIP)).toBeNull();
    expect(findIn(".tl-data-table").hasAttribute("data-strip")).toBe(false);
    const scroll = getComputedStyle(findIn(SCROLL));
    expect(scroll.borderTopWidth).toBe("1px");
    expect(Number.parseFloat(scroll.borderTopLeftRadius)).toBeGreaterThan(0);
  });

  describe.each(SCREENS)("%s", (screenName, size, setUp) => {
    // AC-4, AC-5
    it.each(["comfortable", "compact"] as const)(
      "makes search, the bar's buttons and View one height, level, %s",
      async (density) => {
        await setUp();
        const view = { defaultView: { density }, width: 700 };
        const screen = await render(
          <Tools dir={dir} {...view} searchLabel="Search tools" selectionActions={FEW} />,
        );
        const level = [0, size];
        expect([placeOf(SEARCH), placeOf(VIEW)]).toEqual([level, level]);
        expect(stripHeight()).toBe(size + 17);
        expect(round(boxOf(SEARCH).width)).toBe(240);
        await screen.rerender(
          <Tools
            dir={dir}
            {...view}
            searchLabel="Search tools"
            selectionActions={FEW}
            selected={["t1"]}
          />,
        );
        await expect.poll(names).toEqual(["Edit", "Delete", "Clear selection"]);
        expect([placeOf(SEARCH), placeOf(VIEW), ...buttons().map(placeOf)]).toEqual(
          Array.from({ length: 5 }, () => level),
        );
        expect(stripHeight()).toBe(size + 17);
        // Without search or View the strip is as tall, around its words alone.
        await screen.rerender(
          <Tools dir={dir} {...view} viewMenu={false} selectionActions={FEW} />,
        );
        expect(stripHeight()).toBe(size + 17);
      },
    );

    // AC-5
    it.skipIf(size === 36)("gives every button a tap area of 44px that's its alone", async () => {
      await setUp();
      await render(
        <Tools
          dir={dir}
          width={620}
          searchLabel="Search tools"
          selectionActions={MANY}
          selected={["t1"]}
        />,
      );
      await expect.poll(names).toContain("More actions");
      // Each point belongs to one button, so areas this big can't overlap.
      const areas = [...buttons(), findIn(VIEW)].map(tapArea);
      expect(Math.min(...areas.map(([down]) => down))).toBeGreaterThanOrEqual(43.75);
      expect(Math.min(...areas.map(([, across]) => across))).toBeGreaterThanOrEqual(43.75);
    });

    // AC-7
    it.each([
      ["search and View", { searchLabel: "Search tools" }],
      ["search", { searchLabel: "Search tools", viewMenu: false }],
      ["View", {}],
      ["neither", { viewMenu: false }],
    ] satisfies Array<[string, Props]>)(
      "moves nothing when a selection starts or ends, with %s",
      async (_name, props) => {
        await setUp();
        const screen = await render(<Tools dir={dir} {...props} selectionActions={FEW} />);
        const before = places();
        const full = searchWidth();
        await sequentially(
          [
            [900, FEW],
            [900, MANY],
            [620, FEW],
            [620, MANY],
          ] as const,
          async ([box, actions]) => {
            const table = { dir, ...props, width: box, selectionActions: [...actions] };
            await screen.rerender(<Tools {...table} />);
            const rest = places();
            await screen.rerender(<Tools {...table} selected={["t1", "t2"]} />);
            await expect.poll(names).toContain("Clear selection");
            expect(places()).toEqual(rest);
            await screen.rerender(<Tools {...table} />);
            await expect.poll(() => document.querySelector(BUTTONS)).toBeNull();
            expect(places()).toEqual(rest);
            expect(searchWidth()).toBe(full);
          },
        );
        await screen.rerender(<Tools dir={dir} {...props} selectionActions={FEW} />);
        expect(places()).toEqual(before);
      },
    );
  });

  // AC-3
  it("draws search with a fill, no edge of its own and a focus ring", async () => {
    await page.viewport(1280, 800);
    await render(<Tools dir={dir} searchLabel="Search tools" />);
    const field = findIn(FIELD);
    const style = getComputedStyle(field);
    expect(style.borderTopColor).toBe("rgba(0, 0, 0, 0)");
    expect(paint(style.backgroundColor)).toEqual(resolveToken("secondary"));
    // With the keyboard: after a click, WebKit gives focus no visible ring.
    await userEvent.keyboard("{Tab}");
    expect(document.activeElement).toBe(field);
    const ring = getComputedStyle(field);
    expect([ring.outlineStyle, ring.outlineWidth]).toEqual(["solid", "2px"]);
    expect(paint(ring.outlineColor)).toEqual(resolveToken("ring"));
  });

  // AC-6
  it("shows a thin line, the count, plain actions and ✕ after search, and a plain View", async () => {
    await page.viewport(1280, 800);
    const screen = await render(
      <Tools dir={dir} searchLabel="Search tools" selectionActions={FEW} selected={["t1", "t2"]} />,
    );
    await expect.poll(names).toEqual(["Edit", "Delete", "Clear selection"]);
    const bar = findIn(BAR);
    const line = getComputedStyle(bar, "::before");
    expect([line.content, line.width, paint(line.backgroundColor)]).toEqual([
      '""',
      "1px",
      resolveToken("border"),
    ]);
    expect(findIn(COUNT).textContent).toBe("2 selected");
    // In reading order: search, the count, the actions, ✕, then View at the strip's end.
    const order = [SEARCH, COUNT].map((part) => edges(boxOf(part)));
    const all = [...order, ...buttons().map((each) => edges(each.getBoundingClientRect()))];
    all.push(edges(boxOf(VIEW)));
    expect(all.every(([start], at) => at === 0 || start >= all[at - 1]![1])).toBe(true);
    expect(edges(boxOf(VIEW))[1]).toBe(edges(boxOf(STRIP))[1] - 9);
    // No edge or fill at rest.
    for (const plain of [...buttons(), findIn(VIEW)]) {
      const look = getComputedStyle(plain);
      expect([look.backgroundColor, look.borderTopColor]).toEqual([
        "rgba(0, 0, 0, 0)",
        "rgba(0, 0, 0, 0)",
      ]);
    }
    expect(paint(getComputedStyle(button("Delete")).color)).toEqual(resolveToken("danger"));
    expect(paint(getComputedStyle(button("Edit")).color)).toEqual(resolveToken("foreground"));
    // ✕ shows only an icon; its tooltip says what its name does.
    const clear = button("Clear selection");
    expect([clear.textContent, clear.querySelector("svg") === null]).toEqual(["", false]);
    expect(clear.hasAttribute("aria-describedby")).toBe(false);
    // Without search nothing comes before the count.
    await screen.rerender(<Tools dir={dir} selectionActions={FEW} selected={["t1", "t2"]} />);
    expect(getComputedStyle(findIn(BAR), "::before").content).toBe("none");
  });

  // AC-6. An iPhone can't hover.
  it.skipIf(isIphone)("says what ✕ does in a tooltip", async () => {
    await page.viewport(1280, 800);
    await render(<Tools dir={dir} selectionActions={FEW} selected={["t1"]} />);
    await userEvent.hover(button("Clear selection"));
    await expect
      .poll(() => document.querySelector(".tl-tooltip__text:popover-open")?.textContent)
      .toBe("Clear selection");
  });

  // AC-8
  it("puts the actions that don't fit, last first, in a ⋯ menu before ✕", async () => {
    await page.viewport(1600, 800);
    const onPrint = vi.fn<(rows: Tool[]) => void>();
    const actions: DataTableSelectionAction<Tool>[] = [
      ...MANY.slice(0, 5),
      { label: "Print the labels", icon: <Icon name="search" />, onSelect: onPrint },
      { label: "Throw away", tone: "danger", onSelect: nothing },
    ];
    const labels = actions.map((action) => action.label);
    const table = { dir, searchLabel: "Search tools", selectionActions: actions } as const;
    const screen = await render(<Tools {...table} width={1560} selected={["t2"]} />);
    await expect.poll(names).toEqual([...labels, "Clear selection"]);
    /** How many actions are on the line. */
    const shown = (): number =>
      names().includes("More actions") ? names().indexOf("More actions") : labels.length;
    let last = labels.length;
    const seen: number[] = [];
    await sequentially([1200, 900, 760, 640], async (width) => {
      await screen.rerender(<Tools {...table} width={width} selected={["t2"]} />);
      // How many fit depends on the font: wait for a line with nothing over anything else.
      await expect.poll(() => inOrder() && round(boxOf(SEARCH).width) === 240).toBe(true);
      expect(shown()).toBeLessThanOrEqual(last);
      last = shown();
      seen.push(last);
      // The first ones stay, in the app's order; ⋯ and ✕ end the bar.
      expect(names()).toEqual(
        [...labels.slice(0, last), "More actions", "Clear selection"].filter(
          (name) => name !== "More actions" || last < labels.length,
        ),
      );
      // One line, nothing cut off, nothing over anything else, and nothing to scroll.
      const parts = lineParts();
      expect(parts.at(-1)![1]).toBeLessThanOrEqual(edges(boxOf(STRIP))[1] - 9);
      expect(round(boxOf(SEARCH).width)).toBe(240);
      expect(findIn(STRIP).scrollWidth).toBe(findIn(STRIP).clientWidth);
      expect(root.scrollWidth).toBe(root.clientWidth);
    });
    // Fewer and fewer fit, and the last two never do in the narrowest box.
    expect(new Set(seen).size).toBeGreaterThan(1);
    expect(last).toBeLessThan(labels.length - 1);
    // The rest are in the menu, in order, with their icons and danger tone.
    await userEvent.click(button("More actions"));
    await focusInside(() => document.querySelector(`${BAR} .tl-menu__list`));
    expect(menuItems()).toEqual(labels.slice(last));
    const items = [...document.querySelectorAll<HTMLElement>(`${BAR} .tl-menu__item`)];
    expect(items.at(-1)!.dataset["tone"]).toBe("danger");
    expect(items.at(-2)!.querySelector("svg")).not.toBeNull();
    await userEvent.click(items.at(-2)!);
    expect(onPrint.mock.calls).toEqual([[[TOOLS[1]]]]);
    expect(menuOpen()).toBe(false);
    // They come back as the box widens.
    await screen.rerender(<Tools {...table} width={1560} selected={["t2"]} />);
    await expect.poll(names).toEqual([...labels, "Clear selection"]);
  });

  // AC-8
  it("puts every action in the menu when the first one doesn't fit", async () => {
    await page.viewport(1280, 800);
    const actions: DataTableSelectionAction<Tool>[] = [
      { label: "Move every one of these to another place", onSelect: nothing },
      ...FEW,
    ];
    await render(
      <Tools
        dir={dir}
        width={640}
        searchLabel="Search tools"
        selectionActions={actions}
        selected={["t1"]}
      />,
    );
    await expect.poll(names).toEqual(["More actions", "Clear selection"]);
    await userEvent.click(button("More actions"));
    await focusInside(() => document.querySelector(`${BAR} .tl-menu__list`));
    expect(menuItems()).toEqual(actions.map((action) => action.label));
  });

  // AC-8
  it("narrows search, then ends the count in …, when even ⋯ and ✕ don't fit", async () => {
    await page.viewport(1280, 800);
    const long = {
      selected: (count: number) =>
        `${count} of the tools in this long list are selected right now, all told`,
    };
    const table = { dir, searchLabel: "Search tools", selectionActions: MANY } as const;
    const screen = await render(
      <Tools {...table} width={1100} selectionText={long} selected={["t1"]} />,
    );
    /** The widest box, in steps of 20px, where search has given way: it depends on the font. */
    const narrowFrom = async (width: number): Promise<number> => {
      await screen.rerender(
        <Tools {...table} width={width} selectionText={long} selected={["t1"]} />,
      );
      // Search narrows only once every action is in the menu.
      await expect
        .poll(() => inOrder() && (round(boxOf(SEARCH).width) === 240 || names().length === 2))
        .toBe(true);
      return round(boxOf(SEARCH).width) < 240 || width <= 620 ? width : narrowFrom(width - 20);
    };
    const tight = await narrowFrom(1100);
    // Search gives way last, after every action, and first before the words, which are still whole.
    expect(round(boxOf(SEARCH).width)).toBeLessThan(240);
    expect(round(boxOf(SEARCH).width)).toBeGreaterThanOrEqual(160);
    expect(names()).toEqual(["More actions", "Clear selection"]);
    expect(findIn(COUNT).scrollWidth).toBe(findIn(COUNT).clientWidth);
    // Still a wide table once search has no more to give.
    expect(tight - 120).toBeGreaterThan(600);
    await screen.rerender(
      <Tools {...table} width={tight - 120} selectionText={long} selected={["t1"]} />,
    );
    // Its least width, to the pixel: the bar asks for whole pixels beside a View of any width.
    await expect.poll(() => Math.floor(boxOf(SEARCH).width)).toBe(160);
    const count = findIn(COUNT);
    // The bar hears of the new width a moment after search does.
    await expect.poll(() => count.scrollWidth - count.clientWidth).toBeGreaterThan(0);
    expect(getComputedStyle(count).textOverflow).toBe("ellipsis");
    // ⋯, ✕ and View are whole, inside the strip.
    const end = edges(boxOf(STRIP))[1] - 9;
    for (const whole of [...buttons(), findIn(VIEW)]) {
      const box = whole.getBoundingClientRect();
      expect(edges(box)[1]).toBeLessThanOrEqual(end);
      expect(box.width).toBeGreaterThanOrEqual(36);
    }
    expect(root.scrollWidth).toBe(root.clientWidth);
    // Search is back at its full width when the selection ends.
    await screen.rerender(<Tools {...table} width={tight - 120} selectionText={long} />);
    await expect.poll(() => round(boxOf(SEARCH).width)).toBe(240);
  });

  // AC-8b
  it("keeps focus and one Tab stop as actions move into the menu and back", async () => {
    await page.viewport(1600, 800);
    const table = {
      dir,
      searchLabel: "Search tools",
      selectionActions: MANY,
      selected: ["t1"],
    } as const;
    const screen = await render(<Tools {...table} width={1560} />);
    await expect.poll(names).toEqual([...MANY.map((action) => action.label), "Clear selection"]);
    // The focused action goes into the menu: focus is on ⋯.
    button("Print the labels").focus();
    expect(tabStops()).toBe(1);
    await screen.rerender(<Tools {...table} width={640} />);
    await expect.poll(focusedName).toBe("More actions");
    expect(tabStops()).toBe(1);
    // Some come back while the menu is open: it closes, with focus on ⋯.
    await userEvent.keyboard("{Enter}");
    await focusInside(() => document.querySelector(`${BAR} .tl-menu__list`));
    await screen.rerender(<Tools {...table} width={900} />);
    await expect.poll(menuOpen).toBe(false);
    expect(names()).toContain("More actions");
    await expect.poll(focusedName).toBe("More actions");
    expect(tabStops()).toBe(1);
    // All come back while it's open again: it closes, with focus on the last action.
    await userEvent.keyboard("{Enter}");
    await focusInside(() => document.querySelector(`${BAR} .tl-menu__list`));
    await screen.rerender(<Tools {...table} width={1560} />);
    await expect.poll(focusedName).toBe("Print the labels");
    expect(names()).not.toContain("More actions");
    expect(document.querySelector(`${BAR} .tl-menu__list`)).toBeNull();
    expect(tabStops()).toBe(1);
    // And with focus on ⋯ itself, closed.
    await screen.rerender(<Tools {...table} width={640} />);
    await expect.poll(focusedName).toBe("More actions");
    await screen.rerender(<Tools {...table} width={1560} />);
    await expect.poll(focusedName).toBe("Print the labels");
    expect(tabStops()).toBe(1);
  });

  it("keeps focus when the actions in the menu go, and ⋯ with them", async () => {
    await page.viewport(1600, 800);
    const table = { dir, searchLabel: "Search tools", selected: ["t1"], width: 900 } as const;
    const screen = await render(<Tools {...table} selectionActions={MANY} />);
    await expect.poll(names).toContain("More actions");
    const fitting = names().length - 2;
    expect(fitting).toBeGreaterThan(0);
    button("More actions").focus();
    await screen.rerender(<Tools {...table} selectionActions={MANY.slice(0, fitting)} />);
    await expect.poll(names).not.toContain("More actions");
    await expect.poll(focusedName).toBe(MANY[fitting - 1]?.label);
  });

  // AC-8b
  it("leaves focus where it is when it isn't in the bar", async () => {
    await page.viewport(1600, 800);
    const table = {
      dir,
      searchLabel: "Search tools",
      selectionActions: MANY,
      selected: ["t1"],
    } as const;
    const screen = await render(<Tools {...table} width={1560} />);
    await expect.poll(names).not.toContain("More actions");
    // An action that had focus goes into the menu, then focus moves on to search.
    button("Print the labels").focus();
    await screen.rerender(<Tools {...table} width={640} />);
    await expect.poll(focusedName).toBe("More actions");
    findIn(FIELD).focus();
    await screen.rerender(<Tools {...table} width={1560} />);
    await expect.poll(names).not.toContain("More actions");
    expect(document.activeElement).toBe(findIn(FIELD));
    await screen.rerender(<Tools {...table} width={640} />);
    await expect.poll(names).toContain("More actions");
    expect(document.activeElement).toBe(findIn(FIELD));
    // Nor from the page itself.
    findIn(FIELD).blur();
    await screen.rerender(<Tools {...table} width={1560} />);
    await expect.poll(names).not.toContain("More actions");
    expect(document.activeElement).toBe(document.body);
  });

  // AC-8b
  it("leaves focus on the page when a selection ended with focus in the bar", async () => {
    await page.viewport(1600, 800);
    const table = { dir, searchLabel: "Search tools", selectionActions: MANY } as const;
    const screen = await render(<Tools {...table} selected={["t1"]} width={640} />);
    await expect.poll(names).toContain("More actions");
    button("Clear selection").focus();
    // The selection ends, and its buttons go with focus on one of them.
    await screen.rerender(<Tools {...table} selected={[]} width={640} />);
    await expect.poll(names).toEqual([]);
    // The table puts focus on one of its own controls, and then it leaves for the page.
    await expect.poll(() => document.activeElement?.matches("input")).toBe(true);
    document.querySelector<HTMLElement>("input:focus")?.blur();
    expect(document.activeElement).toBe(document.body);
    // A new selection in a wider table, where every action fits.
    await screen.rerender(<Tools {...table} selected={[]} width={1560} />);
    await screen.rerender(<Tools {...table} selected={["t1"]} width={1560} />);
    await expect.poll(names).toEqual([...MANY.map((action) => action.label), "Clear selection"]);
    expect(document.activeElement).toBe(document.body);
  });

  // AC-9
  it.each([
    ["its actions", { selectionActions: FEW }],
    ["only the app listening", { onSelectionChange: nothing }],
  ] satisfies Array<[string, Props]>)(
    "shows quiet words in the count's place with no search, with %s",
    async (_name, props) => {
      await page.viewport(1280, 800);
      const screen = await render(<Tools dir={dir} {...props} viewMenu={false} />);
      const hint = findIn(HINT);
      expect(hint.textContent).toBe("No rows selected");
      expect(paint(getComputedStyle(hint).color)).toEqual(resolveToken("muted-foreground"));
      // Plain text: only the table's own live region announces a selection that empties.
      expect(hint.closest("[role='status'], [aria-live], [role='toolbar']")).toBeNull();
      const start = edges(hint.getBoundingClientRect())[0];
      // Beside View too, and in the app's words.
      await screen.rerender(
        <Tools dir={dir} {...props} selectionText={{ noneSelected: "Nothing picked" }} />,
      );
      expect(findIn(HINT).textContent).toBe("Nothing picked");
      expect(document.querySelector(VIEW)).not.toBeNull();
      // The count takes its place.
      await screen.rerender(<Tools dir={dir} {...props} selected={["t1"]} />);
      await expect.poll(() => document.querySelector(COUNT)?.textContent).toBe("1 selected");
      expect(document.querySelector(HINT)).toBeNull();
      expect(edges(boxOf(COUNT))[0]).toBe(start);
      // With search there are none: search says what the strip is for.
      await screen.rerender(<Tools dir={dir} {...props} searchLabel="Search tools" />);
      expect(document.querySelector(HINT)).toBeNull();
    },
  );

  // AC-10
  it("is a toolbar with one Tab stop, and arrow keys that reach ⋯ and ✕", async () => {
    await page.viewport(1280, 800);
    await render(<Tools dir={dir} width={700} selectionActions={MANY} selected={["t1"]} />);
    await expect.poll(names).toContain("More actions");
    const bar = findIn(BAR);
    expect([bar.getAttribute("role"), bar.getAttribute("aria-label")]).toEqual([
      "toolbar",
      "Selected rows",
    ]);
    expect(
      buttons()
        .filter((each) => each.tabIndex === 0)
        .map(nameOf),
    ).toEqual(["Edit"]);
    button("Edit").focus();
    const [forward, back] =
      dir === "ltr" ? ["{ArrowRight}", "{ArrowLeft}"] : ["{ArrowLeft}", "{ArrowRight}"];
    await userEvent.keyboard("{End}");
    expect(focusedName()).toBe("Clear selection");
    await userEvent.keyboard(back);
    expect(focusedName()).toBe("More actions");
    expect(
      buttons()
        .filter((each) => each.tabIndex === 0)
        .map(nameOf),
    ).toEqual(["More actions"]);
    await userEvent.keyboard("{Home}");
    expect(focusedName()).toBe("Edit");
    await userEvent.keyboard(forward);
    expect(focusedName()).toBe("Delete");
  });

  // AC-10
  it("turns ⋯ off with the actions during a reload, closes its open menu, and leaves ✕ working", async () => {
    await page.viewport(1280, 800);
    const onSelect = vi.fn<(rows: Tool[]) => void>();
    const onSelectionChange = vi.fn<(keys: string[]) => void>();
    const actions = MANY.map((action) => ({ ...action, onSelect }));
    const table = {
      dir,
      width: 640,
      searchLabel: "Search tools",
      selectionActions: actions,
      selected: ["t1"],
      onSelectionChange,
    } as const;
    const screen = await render(<Tools {...table} />);
    await expect.poll(names).toContain("More actions");
    await userEvent.click(button("More actions"));
    await focusInside(() => document.querySelector(`${BAR} .tl-menu__list`));
    await screen.rerender(<Tools {...table} loading />);
    await expect.poll(menuOpen).toBe(false);
    await expect.poll(focusedName).toBe("More actions");
    const more = button("More actions");
    expect(more.getAttribute("aria-disabled")).toBe("true");
    expect(button("Edit").getAttribute("aria-disabled")).toBe("true");
    expect(button("Clear selection").hasAttribute("aria-disabled")).toBe(false);
    // Still a Tab stop, but it opens nothing: no click, Enter or Down.
    expect(more.tabIndex).toBe(0);
    expect(getComputedStyle(more).opacity).toBe("0.5");
    // Playwright waits for a control with aria-disabled to be enabled: press it anyway.
    await userEvent.click(more, { force: true });
    await userEvent.keyboard("{Enter}");
    await userEvent.keyboard("{ArrowDown}");
    expect(menuOpen()).toBe(false);
    await userEvent.click(button("Edit"), { force: true });
    expect(onSelect).not.toHaveBeenCalled();
    await userEvent.click(button("Clear selection"));
    expect(onSelectionChange.mock.calls).toEqual([[[]]]);
  });

  // AC-11
  it("stays put, full width, while the columns scroll under it", async () => {
    await page.viewport(1280, 800);
    await render(
      <Tools
        dir={dir}
        width={640}
        searchLabel="Search tools"
        selectionActions={FEW}
        selected={["t1"]}
        columns={[
          { key: "name", label: "Tool", width: 500 },
          { key: "place", label: "Place", width: 500 },
        ]}
      />,
    );
    const scroll = findIn(SCROLL);
    expect(scroll.scrollWidth).toBeGreaterThan(scroll.clientWidth);
    const parts = (): number[][] => [STRIP, SEARCH, BAR, VIEW].map((part) => edges(boxOf(part)));
    const before = parts();
    const heading = boxOf("th:last-child").left;
    scroll.scrollLeft = dir === "ltr" ? 200 : -200;
    await expect.poll(() => boxOf("th:last-child").left).not.toBe(heading);
    expect(parts()).toEqual(before);
    expect(edges(boxOf(STRIP))).toEqual(edges(boxOf(".tl-data-table")));
    expect(findIn(STRIP).contains(scroll)).toBe(false);
    expect(root.scrollWidth).toBe(root.clientWidth);
  });

  // AC-12
  it.each([
    ["the first load", { loading: true, rows: [] }],
    ["no data", { rows: [] }],
    ["no results", { rows: [], defaultSearch: "saw" }],
    ["an error", { error: { title: "Couldn't load", retryLabel: "Try again" }, rows: [] }],
    ["a pager", { footer: "pager", total: 40 }],
    ["endless scroll", { footer: "scroll", total: 40 }],
  ] satisfies Array<[string, Props]>)(
    "joins the rest of the frame with %s",
    async (_name, props) => {
      await page.viewport(1280, 800);
      await render(
        <Tools dir={dir} searchLabel="Search tools" selectionActions={FEW} {...props} />,
      );
      expect(boxOf(SCROLL).top).toBe(boxOf(STRIP).bottom);
      expect(getComputedStyle(findIn(SCROLL)).borderTopWidth).toBe("0px");
      expect(getComputedStyle(findIn(STRIP)).borderBottomWidth).toBe("1px");
      expect(edges(boxOf(SCROLL))).toEqual(edges(boxOf(STRIP)));
      // An iPhone is always a touch screen, with 44px controls.
      expect(stripHeight()).toBe(isIphone ? 61 : 53);
    },
  );

  // AC-12
  it("runs the reload's bar under the strip, or along the frame's top without one", async () => {
    await page.viewport(1280, 800);
    const screen = await render(<Tools dir={dir} searchLabel="Search tools" loading />);
    const bar = (): DOMRect => boxOf(".tl-data-table__progress");
    // Over the strip's line, and on into the headings' top.
    expect([bar().top, bar().height]).toEqual([boxOf(STRIP).bottom - 1, 2]);
    expect(bar().bottom).toBe(boxOf("thead").top + 1);
    await screen.rerender(<Tools dir={dir} viewMenu={false} loading />);
    expect(bar().top).toBe(boxOf(".tl-data-table").top + 1);
  });

  // AC-12. Desktop WebKit can't become a touch screen.
  it.skipIf(!hasTouch)(
    "runs the reload's bar under the taller strip on a touch screen",
    async () => {
      await page.viewport(1280, 800);
      await setTouch(true);
      await render(<Tools dir={dir} searchLabel="Search tools" loading />);
      expect(stripHeight()).toBe(61);
      expect(boxOf(".tl-data-table__progress").top).toBe(boxOf(STRIP).bottom - 1);
    },
  );

  // AC-15
  it("leaves the phone's row as it was: outside the card, search and Select 44px, select mode's bar 50px", async () => {
    await page.viewport(390, 800);
    const screen = await render(
      <Tools dir={dir} width={360} searchLabel="Search tools" selectionActions={FEW} />,
    );
    expect(findIn(".tl-data-table").hasAttribute("data-strip")).toBe(false);
    const strip = getComputedStyle(findIn(STRIP));
    expect([
      strip.backgroundColor,
      strip.borderTopWidth,
      strip.borderBottomWidth,
      strip.paddingTop,
      strip.marginBottom,
    ]).toEqual(["rgba(0, 0, 0, 0)", "0px", "0px", "0px", "12px"]);
    const row = (part: string): number[] => [
      round(boxOf(part).top - boxOf(STRIP).top),
      round(boxOf(part).height),
    ];
    const select = ".tl-data-table__select-button";
    expect([row(SEARCH), row(select)]).toEqual([
      [0, 44],
      [0, 44],
    ]);
    // The phone's search keeps its edge and its card fill, and the list its whole frame.
    const field = getComputedStyle(findIn(FIELD));
    expect([paint(field.borderTopColor), paint(field.backgroundColor)]).toEqual([
      resolveToken("input"),
      resolveToken("card"),
    ]);
    expect(getComputedStyle(findIn(SCROLL)).borderTopWidth).toBe("1px");
    expect(document.querySelector(`${BAR}, ${HINT}, .tl-data-table__bar-slot`)).toBeNull();
    await screen.getByRole("button", { name: "Select", exact: true }).click();
    await expect.poll(() => document.querySelector(".tl-data-table__select-bar")).not.toBeNull();
    expect(row(".tl-data-table__select-bar")).toEqual([0, 50]);
  });
});

// AC-16
it.skipIf(isIphone)("leaves a field outside the table 44px tall with a mouse", async () => {
  await page.viewport(1280, 800);
  await render(
    <>
      <Input aria-label="Name" />
      <Tools searchLabel="Search tools" />
    </>,
  );
  expect(findIn("input[aria-label='Name']").getBoundingClientRect().height).toBe(44);
  expect(boxOf(FIELD).height).toBe(36);
});

// AC-17
it("names ✕ and ⋯ in English unless the app passes its own words", async () => {
  await page.viewport(1280, 800);
  const table = {
    width: 640,
    searchLabel: "Search tools",
    selectionActions: MANY,
    selected: ["t1"],
  } as const;
  const screen = await render(<Tools {...table} />);
  await expect.poll(names).toContain("More actions");
  expect(names().at(-1)).toBe("Clear selection");
  await screen.rerender(<Tools {...table} selectionText={{ clear: "Deselect", more: "Others" }} />);
  await expect.poll(() => names().slice(-2)).toEqual(["Others", "Deselect"]);
  expect(findIn(`${BAR} .tl-menu__list`).getAttribute("aria-label")).toBe("Others");
});

const combinations = PALETTES.flatMap((palette) =>
  THEMES.map((theme) => [palette, theme] as const),
);

// AC-3, AC-13
describe.each(combinations)("the strip's colors in %s, %s", (palette, theme) => {
  /** The table in the page's mode, or in a section of the other mode on a page that isn't. */
  const PLACES = [
    ["on the page", theme, theme],
    ["in a section of its own mode", theme === "light" ? "dark" : "light", theme],
  ] as const;

  it.each(PLACES)("keeps text, icons and rings readable %s", async (_name, pageTheme, own) => {
    await page.viewport(1280, 800);
    root.dataset["palette"] = palette;
    root.dataset["theme"] = pageTheme;
    const screen = await render(
      <section data-theme={own}>
        <Tools
          width={640}
          searchLabel="Search tools"
          defaultSearch="saw"
          selectionActions={MANY}
          selected={["t1"]}
        />
      </section>,
    );
    await expect.poll(names).toContain("More actions");
    const section = findIn("section");
    const token = (name: string): Rgb => resolveToken(name, section);
    const card = token("card");
    expect(paintedBackground(findIn(STRIP))).toEqual(card);
    // Search: its text and placeholder on the fill, and its ring beside it on the card.
    const field = findIn(FIELD);
    const fill = paintedBackground(field);
    expect(fill).toEqual(token("secondary"));
    expect(textContrast(field)).toBeGreaterThanOrEqual(4.5);
    expect(
      contrast(paint(getComputedStyle(field, "::placeholder").color), fill),
    ).toBeGreaterThanOrEqual(4.5);
    const ring = await whileForced(field, ["focus-visible"], () =>
      paint(getComputedStyle(field).outlineColor),
    );
    expect(contrast(ring, card)).toBeGreaterThanOrEqual(3);
    // Its own clear button: hover and press show on the fill, under an icon that stays clear.
    const clear = findIn(`${SEARCH} .tl-input-button`);
    const pill = (): Rgb =>
      composite([`rgb(${fill.join(", ")})`, getComputedStyle(clear, "::before").backgroundColor]);
    const icon = paint(getComputedStyle(clear).color);
    expect(contrast(icon, pill())).toBeGreaterThanOrEqual(3);
    const hovered = await whileForced(clear, ["hover"], pill);
    const pressed = await whileForced(clear, ["hover", "active"], pill);
    expect(contrast(hovered, fill) >= 1.1).toBe(canHover);
    expect(contrast(pressed, fill)).toBeGreaterThanOrEqual(1.25);
    expect(contrast(pressed, hovered) > 1.05).toBe(true);
    expect(contrast(icon, hovered)).toBeGreaterThanOrEqual(3);
    expect(contrast(icon, pressed)).toBeGreaterThanOrEqual(3);
    // The count, and every button at rest, hovered and pressed, with its ring.
    expect(textContrast(findIn(COUNT))).toBeGreaterThanOrEqual(4.5);
    const looks = await sequentially([...buttons(), findIn(VIEW)], async (each) => {
      const rest = textContrast(each);
      const hover = await whileForced(each, ["hover"], () => ({
        text: textContrast(each),
        fill: paintedBackground(each),
      }));
      const press = await whileForced(each, ["hover", "active"], () => ({
        text: textContrast(each),
        fill: paintedBackground(each),
        edge: paint(getComputedStyle(each).borderTopColor),
      }));
      const focus = await whileForced(each, ["focus-visible"], () =>
        contrast(paint(getComputedStyle(each).outlineColor), card),
      );
      return {
        name: nameOf(each),
        text: Math.min(rest, hover.text, press.text) >= 4.5,
        hover: contrast(hover.fill, card) > 1.05,
        // A press shows as a stronger fill, or as an edge at 3:1.
        press: contrast(press.fill, card) >= 1.25 || contrast(press.edge, card) >= 3,
        focus: focus >= 3,
      };
    });
    expect(looks).toEqual(
      looks.map(({ name }) => ({ name, text: true, hover: canHover, press: true, focus: true })),
    );
    // The quiet words.
    await screen.rerender(
      <section data-theme={own}>
        <Tools selectionActions={FEW} />
      </section>,
    );
    expect(textContrast(findIn(HINT))).toBeGreaterThanOrEqual(4.5);
  });

  // AC-13
  it("shows no hover or press on an action that's off", async () => {
    await page.viewport(1280, 800);
    root.dataset["palette"] = palette;
    root.dataset["theme"] = theme;
    await render(<Tools width={640} selectionActions={MANY} selected={["t1"]} loading />);
    await expect.poll(names).toContain("More actions");
    const off = buttons().filter((each) => each.getAttribute("aria-disabled") === "true");
    expect(off.map(nameOf)).toContain("More actions");
    expect(off.map(nameOf)).toContain("Delete");
    const changed = await sequentially(off, async (each) => {
      const look = (): string => {
        const style = getComputedStyle(each);
        return [style.backgroundColor, style.borderTopColor, style.transform].join();
      };
      const rest = look();
      const hovered = await whileForced(each, ["hover"], look);
      const pressed = await whileForced(each, ["hover", "active"], look);
      return hovered === rest && pressed === rest ? [] : [nameOf(each)];
    });
    expect(changed.flat()).toEqual([]);
  });
});
