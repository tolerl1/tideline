// StatTile and StatRow in a real browser: structure, trends, wrapping and contrast.
import "../../tokens.css";
import "../../components.css";
import { cdp, page } from "vitest/browser";
import { render } from "vitest-browser-react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { resolveToken } from "../../../test/color.js";
import { isChromium } from "../../../test/emulate.js";
import { paint, paintedBackground, sequentially, textContrast } from "../../../test/states.js";
import { PALETTES, THEMES } from "../../tokens/palettes.js";
import { StatRow } from "./StatRow.js";
import { StatTile, type StatTrendDirection, type StatTrendTone } from "./StatTile.js";

const root = document.documentElement;

beforeEach(async () => {
  await page.viewport(1280, 800);
});

afterEach(() => {
  root.removeAttribute("data-palette");
  root.removeAttribute("data-theme");
});

const DIRECTIONS: StatTrendDirection[] = ["up", "down", "flat"];
const TONES: Array<[StatTrendTone, string]> = [
  ["positive", "positive"],
  ["negative", "danger"],
  ["neutral", "muted-foreground"],
];

/** The one element a selector finds. */
function find(selector: string, within: ParentNode = document): Element {
  const element = within.querySelector(selector);
  if (element === null) {
    throw new Error(`nothing matches ${selector}`);
  }
  return element;
}

interface AxNode {
  ignored: boolean;
  role?: { value?: string };
  name?: { value?: string };
}

/** The text the browser hands screen readers for an element, from its accessibility tree. */
async function spokenText(element: Element): Promise<string> {
  const id = "spoken-text";
  element.id = id;
  try {
    const { result } = await cdp().send("Runtime.evaluate", {
      expression: `[document, ...[...document.querySelectorAll("iframe")].map((frame) => frame.contentDocument)]
        .map((page) => page?.getElementById("${id}")).find(Boolean)`,
    });
    if (result.objectId === undefined) {
      throw new Error("element not found in the page or its frames");
    }
    const { nodes } = (await cdp().send("Accessibility.queryAXTree", {
      objectId: result.objectId,
      role: "StaticText",
    })) as { nodes: AxNode[] };
    return nodes
      .filter((node) => !node.ignored)
      .map((node) => node.name?.value ?? "")
      .join("");
  } finally {
    element.removeAttribute("id");
  }
}

/** A tile's parts in order, as tag and text. */
function partsOf(tile: Element): string[] {
  return [...tile.children].map((part) => `${part.tagName} ${part.textContent}`);
}

/** The tiles' boxes, rounded, in a row of the given width. */
async function layOut(
  count: number,
  width: number,
): Promise<{ lines: number[]; boxes: DOMRect[] }> {
  await render(
    <div style={{ inlineSize: `${width}px` }}>
      <StatRow>
        {Array.from({ length: count }, (_, index) => (
          <StatTile
            key={index}
            label={`Figure ${index}`}
            value={index}
            {...(index === 0 ? { note: "Since Monday" } : {})}
          />
        ))}
      </StatRow>
    </div>,
  );
  const boxes = [...document.querySelectorAll(".tl-stat")].map((tile) =>
    tile.getBoundingClientRect(),
  );
  const tops = [...new Set(boxes.map((box) => box.top))];
  return { lines: tops.map((top) => boxes.filter((box) => box.top === top).length), boxes };
}

describe("what a tile shows", () => {
  it("has the label, value, trend and note in that order, as one description list", async () => {
    const screen = await render(
      <StatRow data-testid="row">
        <StatTile
          label="Tasks done"
          value="128"
          trend={{ direction: "up", value: "12%", tone: "positive" }}
          note="Since Monday"
        />
        <StatTile label="Files" value="9" />
      </StatRow>,
    );
    const row = screen.getByTestId("row").element();
    expect(row.tagName).toBe("DL");
    expect([...row.children].map((tile) => tile.tagName)).toEqual(["DIV", "DIV"]);
    const tile = find(".tl-stat");
    expect(partsOf(tile)).toEqual(["DT Tasks done", "DD 128", "DD Up 12%", "DD Since Monday"]);
    const boxes = [...tile.children].map((part) => part.getBoundingClientRect());
    for (const [index, box] of boxes.entries()) {
      expect(box.bottom).toBeLessThanOrEqual((boxes[index + 1]?.top ?? Infinity) + 0.5);
    }
    expect(screen.getByRole("heading").elements()).toHaveLength(0);
    expect(screen.getByRole("region").elements()).toHaveLength(0);
  });

  it("leaves no gap for an empty note or trend, and shows 0", async () => {
    await render(
      <StatRow>
        <StatTile label="Unread" value={0} note=" " trend={{ direction: "flat", value: "" }} />
      </StatRow>,
    );
    expect(partsOf(find(".tl-stat"))).toEqual(["DT Unread", "DD 0"]);
  });

  it.each([undefined, "", "  "])("says there's no data for the value %j", async (value) => {
    const trend = { direction: "up", value: "12%" } as const;
    await render(
      <StatRow>
        <StatTile label="Steps" value={value} trend={trend} note="Starts Monday" />
        <StatTile label="Steps" value={value} emptyText="Not counted" />
      </StatRow>,
    );
    const [first, second] = document.querySelectorAll(".tl-stat");
    expect(first && partsOf(first)).toEqual(["DT Steps", "DD No data yet", "DD Starts Monday"]);
    expect(second && partsOf(second)).toEqual(["DT Steps", "DD Not counted"]);
    const style = getComputedStyle(find(".tl-stat__empty"));
    expect(style.fontSize).toBe("14px");
    expect(paint(style.color)).toEqual(resolveToken("muted-foreground"));
  });

  it("has Card's shape, quiet 14px text and a 24px semibold value", async () => {
    await render(
      <StatRow>
        <StatTile
          label="Tasks"
          value="128"
          note="Since Monday"
          trend={{ direction: "up", value: "12%" }}
        />
      </StatRow>,
    );
    const tile = getComputedStyle(find(".tl-stat"));
    expect([tile.borderTopLeftRadius, tile.borderTopWidth, tile.padding]).toEqual([
      "14px",
      "1px",
      "18px",
    ]);
    expect(paint(tile.backgroundColor)).toEqual(resolveToken("card"));
    expect(paint(tile.borderTopColor)).toEqual(resolveToken("border"));
    for (const part of ["label", "note"]) {
      const style = getComputedStyle(find(`.tl-stat__${part}`));
      expect([style.fontSize, style.marginLeft]).toEqual(["14px", "0px"]);
      expect(paint(style.color)).toEqual(resolveToken("muted-foreground"));
    }
    const value = getComputedStyle(find(".tl-stat__value"));
    expect([value.fontSize, value.fontWeight, value.fontVariantNumeric]).toEqual([
      "24px",
      "600",
      "tabular-nums",
    ]);
    expect(paint(value.color)).toEqual(resolveToken("foreground"));
    const trend = getComputedStyle(find(".tl-stat__trend"));
    expect([trend.fontSize, trend.fontWeight, trend.fontVariantNumeric]).toEqual([
      "14px",
      "500",
      "tabular-nums",
    ]);
  });
});

describe("a trend", () => {
  it.each(DIRECTIONS.flatMap((direction) => TONES.map((tone) => [direction, ...tone] as const)))(
    "that's %s and %s turns the arrow by direction and takes its color from --%s",
    async (direction, tone, token) => {
      await render(
        <StatRow>
          <StatTile label="Errors" value="3" trend={{ direction, value: "12%", tone }} />
        </StatRow>,
      );
      const arrow = find(".tl-stat__arrow");
      const style = getComputedStyle(arrow);
      expect(style.rotate).toBe({ up: "none", down: "180deg", flat: "90deg" }[direction]);
      expect([style.width, style.height]).toEqual(["10px", "10px"]);
      expect(style.clipPath).toContain("polygon");
      expect(paint(getComputedStyle(find(".tl-stat__trend")).color)).toEqual(resolveToken(token));
      expect(paint(style.backgroundColor)).toEqual(resolveToken(token));
    },
  );

  it("is neutral unless a tone is set", async () => {
    await render(
      <StatRow>
        <StatTile label="Visits" value="3" trend={{ direction: "up", value: "12%" }} />
      </StatRow>,
    );
    expect(paint(getComputedStyle(find(".tl-stat__trend")).color)).toEqual(
      resolveToken("muted-foreground"),
    );
  });

  // Only Chromium lets a test read the accessibility tree.
  it.skipIf(!isChromium)(
    "says its direction in words, and hides the arrow from screen readers",
    async () => {
      await render(
        <StatRow>
          <StatTile label="A" value="1" trend={{ direction: "up", value: "12%" }} />
          <StatTile label="B" value="1" trend={{ direction: "down", value: "12%" }} />
          <StatTile label="C" value="1" trend={{ direction: "flat", value: "0%" }} />
          <StatTile
            label="D"
            value="1"
            trend={{ direction: "up", value: "12%", directionLabel: "Subió" }}
          />
          <StatTile
            label="E"
            value="1"
            trend={{ direction: "up", value: "12%", directionLabel: "" }}
          />
        </StatRow>,
      );
      const trends = [...document.querySelectorAll(".tl-stat__trend")];
      expect(trends.map((trend) => trend.textContent)).toEqual([
        "Up 12%",
        "Down 12%",
        "Flat 0%",
        "Subió 12%",
        "Up 12%",
      ]);
      expect(await sequentially(trends, spokenText)).toEqual([
        "Up 12%",
        "Down 12%",
        "Flat 0%",
        "Subió 12%",
        "Up 12%",
      ]);
      for (const trend of trends) {
        const arrow = find(".tl-stat__arrow", trend);
        expect([arrow.getAttribute("aria-hidden"), arrow.textContent]).toEqual(["true", ""]);
        expect(find(".tl-visually-hidden", trend).getBoundingClientRect().width).toBe(1);
      }
    },
  );
});

describe("the row", () => {
  it.each([
    [4, 1000, [4]],
    [4, 358, [2, 2]],
    [4, 288, [1, 1, 1, 1]],
    [6, 1000, [6]],
    [1, 1000, [1]],
  ])("lays %i tiles out in %ipx as lines of %j", async (count, width, expected) => {
    const { lines, boxes } = await layOut(count, width);
    expect(lines).toEqual(expected);
    const [first] = boxes;
    const across = expected[0] ?? 1;
    for (const box of boxes) {
      expect(box.width).toBeCloseTo((width - 12 * (across - 1)) / across, 0);
    }
    for (const box of boxes.filter(({ top }) => top === first?.top)) {
      expect(box.height).toBe(first?.height);
    }
    const gaps = boxes.slice(1).map((box, index) => {
      const before = boxes[index] ?? box;
      return Math.round(box.top === before.top ? box.left - before.right : box.top - before.bottom);
    });
    expect(gaps).toEqual(Array.from({ length: count - 1 }, () => 12));
  });

  it("grows the smallest tile with the text size, and never outgrows a narrow row", async () => {
    root.style.fontSize = "32px";
    try {
      expect((await layOut(2, 358)).lines).toEqual([1, 1]);
      const { boxes } = await layOut(1, 200);
      expect(boxes.at(-1)?.width).toBe(200);
    } finally {
      root.style.removeProperty("font-size");
    }
  });

  it("wraps long text inside its tile, with the arrow on the trend's first line", async () => {
    const long = "x".repeat(80);
    const words = "much more than last week ".repeat(6);
    await render(
      <div style={{ inlineSize: "288px" }}>
        <StatRow>
          <StatTile
            label={long}
            value={long}
            note={long}
            trend={{ direction: "up", value: long }}
          />
          <StatTile label="Words" value="1" trend={{ direction: "up", value: words }} />
        </StatRow>
      </div>,
    );
    const row = find(".tl-stat-row");
    expect(row.scrollWidth).toBe(288);
    for (const tile of document.querySelectorAll(".tl-stat")) {
      expect(tile.scrollWidth).toBeLessThanOrEqual(tile.clientWidth);
      expect(tile.scrollHeight).toBeLessThanOrEqual(tile.clientHeight);
    }
    for (const part of find(".tl-stat").children) {
      expect(part.getBoundingClientRect().height).toBeGreaterThan(40);
    }
    for (const trend of document.querySelectorAll(".tl-stat__trend")) {
      const arrow = find(".tl-stat__arrow", trend).getBoundingClientRect();
      const text = find(".tl-stat__change", trend).getBoundingClientRect();
      const line = Number.parseFloat(getComputedStyle(trend).lineHeight);
      expect(text.height).toBeGreaterThan(line * 1.5);
      expect((arrow.top + arrow.bottom) / 2).toBeCloseTo(text.top + line / 2, 0);
      expect(text.left).toBeGreaterThan(arrow.right);
    }
  });
});

describe("colors", () => {
  it.each(PALETTES.flatMap((palette) => THEMES.map((theme) => [palette, theme] as const)))(
    "keep all text at 4.5:1 on both surfaces in %s, %s",
    async (palette, theme) => {
      root.dataset.palette = palette;
      root.dataset.theme = theme;
      await render(
        <>
          {["background", "card"].map((surface) => (
            <div key={surface} style={{ background: `var(--${surface})` }}>
              <StatRow>
                {TONES.map(([tone]) => (
                  <StatTile
                    key={tone}
                    label="Tasks"
                    value="128"
                    note="Since Monday"
                    trend={{ direction: "up", value: "12%", tone }}
                  />
                ))}
                <StatTile label="Steps" />
              </StatRow>
            </div>
          ))}
        </>,
      );
      const parts = [...document.querySelectorAll(".tl-stat > *")];
      expect(parts).toHaveLength(2 * (3 * 4 + 2));
      for (const part of parts) {
        expect(paintedBackground(part)).toEqual(resolveToken("card"));
        expect(textContrast(part)).toBeGreaterThanOrEqual(4.5);
      }
    },
  );

  it("follow the mode of their own section, not the page's", async () => {
    const tile = (
      <StatRow>
        <StatTile
          label="Tasks"
          value="1"
          trend={{ direction: "up", value: "2%", tone: "positive" }}
        />
      </StatRow>
    );
    const screen = await render(
      <>
        <div data-palette="olympic-coast" data-theme="dark" data-testid="dark">
          {tile}
        </div>
        <div data-testid="page">{tile}</div>
      </>,
    );
    const colors = (id: string): string[] => {
      const section = screen.getByTestId(id).element();
      const trend = find(".tl-stat__trend", section);
      return [paintedBackground(trend).join(), paint(getComputedStyle(trend).color).join()];
    };
    const inside = colors("dark");
    const [fill, text] = colors("page");
    expect(fill).not.toBe(inside[0]);
    expect(text).not.toBe(inside[1]);
    root.dataset.theme = "dark";
    expect(colors("page")).toEqual(inside);
  });
});
