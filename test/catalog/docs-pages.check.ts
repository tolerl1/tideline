// Every docs page of the built catalog, at phone width: nothing runs off the side, and the page
// follows the palette and mode toolbar.
// oxlint-disable eslint/no-underscore-dangle -- Storybook's own name for its channel
// oxlint-disable unicorn/consistent-function-scoping -- functions passed to page.evaluate() run in
// the browser, so they can't use anything from this file
import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { Page } from "playwright";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { PALETTES, THEMES } from "../../src/tokens/palettes.js";
import { chosenEngine } from "../engines.js";
import { GUIDELINE_PAGES, storybookHref } from "../../stories/support/guideline-links.js";
import {
  docsPages,
  folders,
  openCatalog,
  storiesFinished,
  type Catalog,
  type Look,
} from "./built-catalog.js";

declare global {
  /** Storybook's link between its toolbar and the page. */
  var __STORYBOOK_ADDONS_CHANNEL__: {
    emit: (event: string, value: unknown) => void;
    once: (event: string, listener: () => void) => void;
  };
}

/**
 * Sends a toolbar change, as Storybook's toolbar does, and waits until the docs page is drawn again.
 * Storybook redraws each story first, then rebuilds the whole page; a change that arrives while it
 * rebuilds makes it reload the page and lose the change (D-327).
 *
 * @param page - The docs page.
 * @param look - The palette and mode to show.
 */
async function changeLook(page: Page, look: Look): Promise<void> {
  await page.evaluate(async (globals) => {
    const rebuilt = new Promise<void>((resolve) => {
      __STORYBOOK_ADDONS_CHANNEL__.once("docsRendered", resolve);
    });
    __STORYBOOK_ADDONS_CHANNEL__.emit("updateGlobals", { globals });
    await rebuilt;
  }, look);
}

const PHONE = 390;
/** A busy CI machine can take half a second to redraw a page. */
const SLOW = { timeout: 5000 };
const LIGHT: Look = { palette: "olympic-coast", theme: "light" };
const LOOKS: Look[] = PALETTES.flatMap((palette) => THEMES.map((theme) => ({ palette, theme })));

let catalog: Catalog;
beforeAll(async () => {
  catalog = await openCatalog();
});
// Unset if it never opened, in which case there's nothing to close.
afterAll(async () => (catalog as Catalog | undefined)?.close());

/** Opens a page, uses it and closes it, so only one is ever open. */
async function onPage<T>(
  id: string,
  width: number,
  look: Look,
  use: (page: Page) => Promise<T>,
): Promise<T> {
  const page = await catalog.open(id, width, look);
  try {
    return await use(page);
  } finally {
    await page.close();
  }
}

/** What runs past the side of the page, or of the preview it's in. */
function overflows(): string[] {
  const name = (element: Element): string =>
    `${element.tagName.toLowerCase()}.${element.getAttribute("class") ?? ""}`;
  const { scrollWidth, clientWidth } = document.documentElement;
  const found = scrollWidth > clientWidth ? [`page: ${scrollWidth} in ${clientWidth}px`] : [];
  for (const preview of document.querySelectorAll(".sbdocs-preview")) {
    const story = preview.querySelector(".sb-story");
    const edge = preview.getBoundingClientRect();
    const scrolls = (element: Element): boolean => {
      const box = element.parentElement?.closest("*") ?? null;
      if (box === null || box === story) {
        return false;
      }
      return getComputedStyle(box).overflowX !== "visible" || scrolls(box);
    };
    for (const element of story?.querySelectorAll("*") ?? []) {
      const { left, right, width } = element.getBoundingClientRect();
      if (width > 0 && (right > edge.right + 1 || left < edge.left - 1) && !scrolls(element)) {
        found.push(`${name(element)}: ${left} to ${right}`);
      }
    }
  }
  return found;
}

/** The palette and mode each part of the page shows, and the colors they should have. */
function looks(): {
  root: { palette: string | undefined; theme: string | undefined };
  background: string;
  surfaces: string[];
  tables: string[];
  frames: string[];
} {
  const root = document.documentElement;
  const probe = document.createElement("span");
  probe.style.backgroundColor = "var(--background)";
  document.body.append(probe);
  const background = getComputedStyle(probe).backgroundColor;
  probe.remove();
  const fill = (element: Element): string => getComputedStyle(element).backgroundColor;
  const isDark = (color: string): string => {
    const [r = 0, g = 0, b = 0] = (color.match(/[\d.]+/g) ?? []).map(Number);
    return r + g + b < 384 ? "dark" : "light";
  };
  return {
    root: { palette: root.dataset["palette"], theme: root.dataset["theme"] },
    background,
    surfaces: [document.body, ...document.querySelectorAll(".sbdocs-wrapper, .sbdocs-preview")].map(
      fill,
    ),
    tables: [...document.querySelectorAll(".docblock-argstable tbody td")].map((cell) =>
      isDark(fill(cell)),
    ),
    frames: [...document.querySelectorAll("iframe")].map((frame) => {
      const { palette, theme } = frame.contentDocument?.documentElement.dataset ?? {};
      return `${palette} ${theme}`;
    }),
  };
}

/** The parts of the page that don't show a palette and mode yet. */
async function notShowing(page: Page, look: Look): Promise<string[]> {
  const { root, background, surfaces, tables, frames } = await page.evaluate(looks);
  const wanted = `${look.palette} ${look.theme}`;
  return [
    ...[`${root.palette} ${root.theme}`].filter((shown) => shown !== wanted),
    ...surfaces.filter((color) => color !== background).map((color) => `surface ${color}`),
    ...tables.filter((mode) => mode !== look.theme).map((mode) => `table ${mode}`),
    ...frames.filter((shown) => shown !== wanted).map((shown) => `frame ${shown}`),
  ];
}

describe.each(docsPages())("%s", (id) => {
  it("stays inside a phone's width", async () => {
    expect(await onPage(id, PHONE, LIGHT, async (page) => page.evaluate(overflows))).toEqual([]);
  });

  it("follows the toolbar's palette and mode, on load and after", async () => {
    const start: Look = { palette: "puget-sound", theme: "dark" };
    await onPage(id, PHONE, start, async (page) => {
      await expect.poll(async () => notShowing(page, start), SLOW).toEqual([]);
      for (const look of LOOKS) {
        // oxlint-disable-next-line no-await-in-loop -- one look at a time, on one page
        await storiesFinished(page);
        // oxlint-disable-next-line no-await-in-loop -- one look at a time, on one page
        await changeLook(page, look);
        // oxlint-disable-next-line no-await-in-loop -- as above
        await expect.poll(async () => notShowing(page, look), SLOW).toEqual([]);
      }
    });
  });
});

describe("previews", () => {
  it.each(["data-display-card--docs", "data-display-list--docs"])(
    "fill their frame on the %s page",
    async (id) => {
      const { frame, area, cards } = await onPage(id, PHONE, LIGHT, async (page) =>
        page.evaluate(() => {
          const sides = (element: Element | null | undefined): [number, number] => {
            const { left = 0, right = 0 } = element?.getBoundingClientRect() ?? {};
            return [left, right];
          };
          const wrapper = document.querySelector("[data-story-block] > * > *");
          return {
            frame: sides(document.querySelector(".sbdocs-preview")),
            area: sides(wrapper),
            cards: [...(wrapper?.children ?? [])].map(sides),
          };
        }),
      );
      // The frame's own border is 1px.
      expect(area[0] - frame[0]).toBeLessThanOrEqual(1);
      expect(frame[1] - area[1]).toBeLessThanOrEqual(1);
      expect(cards.length).toBeGreaterThan(2);
      for (const [left, right] of cards) {
        expect(left).toBeGreaterThan(area[0]);
        expect(right).toBeLessThan(area[1]);
      }
    },
  );

  it.each([
    ["navigation-sidebar--docs", ".tl-sidebar", PHONE],
    ["navigation-sidebar--docs", ".tl-sidebar", 1280],
    ["navigation-bottomnav--docs", ".tl-bottom-nav", PHONE],
    ["navigation-bottomnav--docs", ".tl-bottom-nav", 1280],
  ])("on the %s page show %s, without a gap, at %ipx", async (id, part, width) => {
    const { own, frame } = await onPage(id, width, LIGHT, async (page) =>
      page.evaluate((selector) => {
        const element = document.querySelector(`.sbdocs-preview ${selector}`);
        return {
          own: element?.getBoundingClientRect().height ?? 0,
          frame: element?.closest(".sbdocs-preview")?.getBoundingClientRect().height ?? 0,
        };
      }, part),
    );
    expect(own).toBeGreaterThan(40);
    expect(frame - own).toBeLessThanOrEqual(48);
  });
});

describe("the meter's amounts", () => {
  it("move below their names, at the row's end, when both don't fit", async () => {
    const rows = await onPage("data-display-meter--docs", PHONE, LIGHT, async (page) =>
      page.evaluate(() =>
        [...document.querySelectorAll(".sb-story .tl-meter")].map((meter) => {
          const row = meter.previousElementSibling;
          const [name, amount] = row?.children ?? [];
          if (row === null || name === undefined || amount === undefined) {
            throw new Error("no label row");
          }
          const end = document.createRange();
          end.selectNodeContents(amount);
          return {
            nameLines: name.getClientRects().length,
            wraps: amount.getBoundingClientRect().top >= name.getBoundingClientRect().bottom,
            // Every line of the amount ends at the row's end.
            ragged: [...end.getClientRects()].filter(
              ({ right }) => Math.abs(right - row.getBoundingClientRect().right) > 1,
            ).length,
          };
        }),
      ),
    );
    expect(rows).toHaveLength(4);
    expect(rows.map(({ nameLines }) => nameLines)).toEqual([1, 1, 1, 1]);
    expect(rows.map(({ ragged }) => ragged)).toEqual([0, 0, 0, 0]);
    expect(rows.some(({ wraps }) => wraps)).toBe(true);
    expect(rows.every(({ wraps }) => wraps)).toBe(false);
  });
});

/** A table's look, as the browser computed it, next to what the tokens resolve to. */
interface TableLook {
  expected: { muted: string; ink: string; line: string };
  guideline: Array<{
    width: number;
    room: number;
    frame: string[];
    headings: string[];
    cells: string[];
    rowFills: string[];
    /** The widths of the lines above, below, left and right of each row's cells, row by row. */
    lines: string[];
    lineColors: string[];
  }>;
  /** Whether each props table got our class, and its headings' size. */
  props: Array<{ styled: boolean; heading: string }>;
}

/** Reads every guideline and props table on the page. */
function tableLooks(): TableLook {
  const token = (name: string): string => {
    const probe = document.createElement("span");
    probe.style.color = `var(--${name})`;
    document.body.append(probe);
    const { color } = getComputedStyle(probe);
    probe.remove();
    return color;
  };
  const unique = (values: string[]): string[] => [...new Set(values)];
  const all = (root: Element, selector: string): Element[] => [...root.querySelectorAll(selector)];
  const text = (cell: Element): string => {
    const { textAlign, fontSize, color } = getComputedStyle(cell);
    return `${textAlign} ${fontSize} ${color}`;
  };
  const sides = (element: Element): string => {
    const style = getComputedStyle(element);
    return [
      style.borderTopWidth,
      style.borderBottomWidth,
      style.borderLeftWidth,
      style.borderRightWidth,
    ].join(" ");
  };
  return {
    expected: { muted: token("muted-foreground"), ink: token("foreground"), line: token("border") },
    guideline: all(document.body, ".sbdocs-content table:not(.docblock-argstable)")
      .filter((table) => table.closest(".sb-story, .docblock-argstable") === null)
      .map((table) => ({
        width: table.getBoundingClientRect().width,
        room: table.parentElement?.clientWidth ?? 0,
        frame: unique([table, ...all(table, "thead, tbody, tr")].map(sides)),
        headings: unique(all(table, "th").map(text)),
        cells: unique(all(table, "td").map((cell) => getComputedStyle(cell).color)),
        rowFills: unique(
          all(table, "tr, th, td").map((part) => getComputedStyle(part).backgroundColor),
        ),
        lines: all(table, "tr").map((row) => unique(all(row, "th, td").map(sides)).join(" / ")),
        lineColors: unique(
          all(table, "tr:not(:last-child) > td, th").map(
            (cell) => getComputedStyle(cell).borderBottomColor,
          ),
        ),
      })),
    props: all(document.body, ".docblock-argstable").map((table) => {
      const heading = table.querySelector("th");
      return {
        styled: table.matches(".docs-table") || table.closest(".docs-table") !== null,
        heading: heading === null ? "" : getComputedStyle(heading).fontSize,
      };
    }),
  };
}

const NO_LINES = "0px 0px 0px 0px";
const LINE_BELOW = "0px 1px 0px 0px";

/** How many tables a guideline's Markdown has: one for each `| --- |` line. */
function tablesIn(file: string): number {
  const text = readFileSync(join(import.meta.dirname, "../../docs/guidelines", file), "utf8");
  return (text.match(/^\| *-+ .*\|$/gm) ?? []).length;
}

const WITH_TABLES = Object.entries(GUIDELINE_PAGES)
  .map(([file, title]) => ({
    count: tablesIn(file),
    id: storybookHref(file).replace("./?path=/docs/", ""),
    title,
  }))
  .filter(({ count }) => count > 0);

describe("guideline tables", () => {
  it("are on several pages", () => {
    expect(WITH_TABLES.length).toBeGreaterThan(8);
  });

  it.each(WITH_TABLES)("have tideline's look on $title", async ({ id, count }) => {
    await onPage(id, 1280, LIGHT, async (page) => {
      for (const look of LOOKS) {
        // oxlint-disable-next-line no-await-in-loop -- one look at a time, on one page
        await storiesFinished(page);
        // oxlint-disable-next-line no-await-in-loop -- as above
        await changeLook(page, look);
        // oxlint-disable-next-line no-await-in-loop -- as above
        await expect.poll(async () => notShowing(page, look), SLOW).toEqual([]);
        // oxlint-disable-next-line no-await-in-loop -- as above
        const { expected, guideline } = await page.evaluate(tableLooks);
        expect(guideline).toHaveLength(count);
        for (const table of guideline) {
          expect(Math.abs(table.width - table.room)).toBeLessThanOrEqual(1);
          expect(table.frame).toEqual([NO_LINES]);
          expect(table.headings).toEqual([`left 12px ${expected.muted}`]);
          expect(table.cells).toEqual([expected.ink]);
          expect(table.rowFills).toEqual(["rgba(0, 0, 0, 0)"]);
          expect(table.lines).toEqual(
            table.lines.map((_, row) => (row < table.lines.length - 1 ? LINE_BELOW : NO_LINES)),
          );
          expect(table.lineColors).toEqual([expected.line]);
        }
      }
    });
  });

  it("don't lend their look to props tables", async () => {
    const { props, guideline } = await onPage("feedback-alert--docs", 1280, LIGHT, async (page) =>
      page.evaluate(tableLooks),
    );
    expect(guideline.length).toBeGreaterThan(0);
    // Storybook's own heading size.
    expect(props).toEqual([{ styled: false, heading: "13px" }]);
  });
});

describe("the sample charts", () => {
  it("have text of at least 12px, with nothing cut off, on phones and wide screens", async () => {
    const drawings = [PHONE, 1280].map(async (width) =>
      onPage("guidelines-charts--docs", width, LIGHT, async (page) =>
        page.evaluate(() =>
          [...document.querySelectorAll<SVGSVGElement>("svg[role=img][aria-label*=storage]")].map(
            (svg) => {
              const box = svg.getBoundingClientRect();
              const texts = [...svg.querySelectorAll("text")];
              const scale = box.width / svg.viewBox.baseVal.width;
              return {
                size:
                  Math.min(
                    ...texts.map((text) => Number.parseFloat(getComputedStyle(text).fontSize)),
                  ) * scale,
                cut: texts
                  .filter((text) => {
                    const { left, right, top, bottom } = text.getBoundingClientRect();
                    return (
                      left < box.left - 0.5 ||
                      right > box.right + 0.5 ||
                      top < box.top - 0.5 ||
                      bottom > box.bottom + 0.5
                    );
                  })
                  .map((text) => text.textContent),
              };
            },
          ),
        ),
      ),
    );
    for (const charts of await Promise.all(drawings)) {
      expect(charts).toHaveLength(3);
      expect(charts.flatMap(({ cut }) => cut)).toEqual([]);
      expect(Math.min(...charts.map(({ size }) => size))).toBeGreaterThanOrEqual(12);
    }
  });
});

describe("wide tables", () => {
  it.each(["navigation-sidebar--docs", "guidelines-using-color--docs"])(
    "scroll in a named box with the arrow keys on the %s page",
    async (id) => {
      await onPage(id, PHONE, LIGHT, async (page) => {
        const box = page.getByRole("group", { name: /table/i }).first();
        await box.focus();
        await page.keyboard.press("ArrowRight");
        await expect
          .poll(async () => box.evaluate(({ scrollLeft }) => scrollLeft))
          .toBeGreaterThan(0);
        expect(await page.evaluate(() => window.scrollX)).toBe(0);
      });
    },
  );
});

describe("a page opened with no palette or mode in its address", () => {
  it("starts in the default palette, in dark mode, docs included", async () => {
    const page = await catalog.openSite("actions-button--docs");
    try {
      const frame = page.frameLocator("#storybook-preview-iframe");
      await frame.locator(".sbdocs-content h1").waitFor();
      const shown = await frame.locator("html").evaluate((root) => ({
        palette: root.dataset["palette"],
        theme: root.dataset["theme"],
        docs: getComputedStyle(document.querySelector(".sbdocs-wrapper") ?? root).backgroundColor,
      }));
      const [r = 255, g = 255, b = 255] = (shown.docs.match(/[\d.]+/g) ?? []).map(Number);
      expect({ ...shown, docs: r + g + b < 384 ? "dark" : "light" }).toEqual({
        palette: "olympic-coast",
        theme: "dark",
        docs: "dark",
      });
    } finally {
      await page.close();
    }
  });
});

describe("the sidebar", () => {
  it("has a page for every component, in folders, in order", async () => {
    const expected = [
      [
        "Guidelines",
        [
          "Using color",
          "Spacing and type",
          "Page layouts",
          "Choosing a control",
          "Choosing feedback and overlays",
          "Form fields",
          "Selection controls",
          "Chips",
          "Page navigation",
          "Table patterns",
          "Charts",
          "What tideline doesn't include",
        ],
      ],
      ["Tokens", ["Colors", "Scales and type", "Contrast"]],
      ["Actions", ["Button", "Menu"]],
      [
        "Forms",
        [
          "Calendar",
          "Checkbox",
          "ChoiceChip",
          "DateField",
          "Field",
          "FieldGroup",
          "FieldSeparator",
          "FieldSet",
          "Input",
          "PickerChip",
          "RadioGroup",
          "SegmentedControl",
          "Select",
          "Switch",
          "Textarea",
        ],
      ],
      ["Data display", ["Badge", "Card", "DataTable", "Icon", "List", "Meter", "StatTile"]],
      ["Feedback", ["Alert", "EmptyState", "Skeleton", "Toast", "Tooltip"]],
      ["Overlays", ["PickerSheet", "Popover", "Sheet"]],
      ["Navigation", ["BottomNav", "Sidebar", "Tabs"]],
    ];
    expect(folders()).toEqual(expected);
    // Storybook can draw the sidebar in another order than its index, so look at that too.
    const page = await catalog.openSite("guidelines-using-color--docs");
    try {
      const tree = page.getByRole("navigation").first();
      await tree.getByText("BottomNav", { exact: true }).waitFor();
      const shown = (await tree.innerText()).split("\n").map((line) => line.trim());
      // The heading over the whole list comes first.
      expect(shown.filter(Boolean)).toEqual(["Stories", ...expected.flat(2)]);
    } finally {
      await page.close();
    }
  });

  it("names each page as its component is exported", () => {
    const index = readFileSync(join(import.meta.dirname, "../../src/index.ts"), "utf8");
    const components = [...index.matchAll(/^export \{ (\w+) \} from "\.\/components\//gm)].map(
      ([, name]) => name,
    );
    const onParent = ["ChoiceChipGroup", "InputButton", "ListRow", "Loading", "StatRow"];
    const pages = folders()
      .filter(([folder]) => folder !== "Guidelines" && folder !== "Tokens")
      .flatMap(([, names]) => names);
    expect(pages).toHaveLength(components.length - onParent.length);
    expect(new Set([...pages, ...onParent])).toEqual(new Set(components));
  });
});

describe("links between guidelines", () => {
  const pages = docsPages();

  it.each(pages)("all go to a page that exists, from %s", async (id) => {
    const links = await onPage(id, PHONE, LIGHT, async (page) =>
      page.evaluate(() =>
        [...document.querySelectorAll(".sbdocs-content a[href]")]
          .filter((link) => link.closest(".sb-story") === null)
          .map((link) => link.getAttribute("href") ?? ""),
      ),
    );
    const broken = links.filter(
      (href) => !/^(https?:|#)/.test(href) && !pages.includes(href.replace("./?path=/docs/", "")),
    );
    expect({ id, broken }).toEqual({ id, broken: [] });
  });

  it("open the page when clicked, with the site in a subfolder", async () => {
    const page = await catalog.openSite("guidelines-choosing-a-control--docs");
    try {
      await page
        .frameLocator("#storybook-preview-iframe")
        .getByRole("link", { name: "Tabs" })
        .first()
        .click();
      await page
        .frameLocator("#storybook-preview-iframe")
        .getByRole("heading", { level: 1, name: "Tabs" })
        .waitFor();
      const { pathname, search } = new URL(page.url());
      expect(pathname).toBe("/tideline/");
      expect(search).toContain("path=/docs/navigation-tabs--docs");
    } finally {
      await page.close();
    }
  });
});

// Slowed down as a busy CI machine is, the DataTable page once reloaded itself after a toolbar change
// and lost it (D-327). Only Chromium can be slowed, through its DevTools; WebKit can't.
describe.skipIf(chosenEngine() !== "chromium")("the data table page on a slow machine", () => {
  it("follows the toolbar's palette and mode", async () => {
    const start: Look = { palette: "puget-sound", theme: "dark" };
    const slow = { timeout: 15_000 };
    await onPage("data-display-datatable--docs", PHONE, start, async (page) => {
      const devtools = await page.context().newCDPSession(page);
      await devtools.send("Emulation.setCPUThrottlingRate", { rate: 8 });
      await expect.poll(async () => notShowing(page, start), slow).toEqual([]);
      for (const look of LOOKS) {
        // oxlint-disable-next-line no-await-in-loop -- one look at a time, on one page
        await storiesFinished(page);
        // oxlint-disable-next-line no-await-in-loop -- as above
        await changeLook(page, look);
        // oxlint-disable-next-line no-await-in-loop -- as above
        await expect.poll(async () => notShowing(page, look), slow).toEqual([]);
      }
    });
  }, 120_000);
});
