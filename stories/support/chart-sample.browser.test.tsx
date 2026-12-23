// The sample charts in a real browser: the five colors, names that don't need them, and high-contrast mode.
import "../../src/tokens.css";
import "../../src/components.css";
import { render } from "vitest-browser-react";
import { afterEach, describe, expect, it } from "vitest";
import { resolveToken } from "../../test/color.js";
import { isChromium } from "../../test/emulate.js";
import { findIn } from "../../test/find.js";
import { setForcedColors } from "../../test/forced-colors.js";
import { paint } from "../../test/states.js";
import { ChartSample } from "./chart-sample.js";

const KINDS = ["Photos", "Videos", "Documents", "Music", "Backups"];
const CHARTS = ["Line chart", "Stacked bar chart", "Ring chart"];

/** One of the drawings, by the start of its name. */
const drawing = (name: string): Element => findIn(`svg[role="img"][aria-label^="${name}"]`);

/** A color as painted, whatever its syntax. */
const painted = (color: string): string => paint(color).slice(0, 3).join();

/** Each kind's color in a chart, as painted. */
const colors = (name: string): string[] =>
  KINDS.map((kind) => {
    const shape = findIn(`[data-series="${kind}"] :is(rect, path)`, drawing(name));
    const { fill, stroke } = getComputedStyle(shape);
    return painted(fill === "none" ? stroke : fill);
  });

/** The five chart tokens, as painted. */
const tokens = (): string[] =>
  KINDS.map((_kind, index) => resolveToken(`chart-${index + 1}`).join());

afterEach(async () => {
  document.documentElement.removeAttribute("data-theme");
  if (isChromium) {
    await setForcedColors(false);
  }
});

describe("the sample charts", () => {
  it.each(["light", "dark"])("use the five colors in order, in %s mode", async (theme) => {
    document.documentElement.dataset["theme"] = theme;
    await render(<ChartSample />);
    for (const chart of CHARTS) {
      expect(colors(chart)).toEqual(tokens());
    }
  });

  it("name every series in text, and never tell lines apart by color alone", async () => {
    await render(<ChartSample />);
    for (const chart of CHARTS) {
      for (const kind of KINDS) {
        expect(findIn(`[data-series="${kind}"] text`, drawing(chart)).textContent).toContain(kind);
      }
    }
    const lines = drawing("Line chart");
    const markers = KINDS.map((kind) =>
      findIn(`[data-series="${kind}"] [data-marker]`, lines).getAttribute("data-marker"),
    );
    expect(new Set(markers).size).toBe(KINDS.length);
    const background = getComputedStyle(findIn('[data-series="Last year"] path', lines));
    expect(painted(background.stroke)).toBe(resolveToken("muted-foreground").join());
    expect(background.strokeDasharray).not.toBe("none");
    expect(findIn('[data-series="Last year"] text', lines).textContent).toBe("Last year");
  });

  it("leave a gap between bars and slices that touch", async () => {
    await render(<ChartSample />);
    const bars = KINDS.map((kind) =>
      findIn(
        `[data-series="${kind}"] [data-part="Tablet"]`,
        drawing("Stacked bar chart"),
      ).getBoundingClientRect(),
    );
    for (const [index, bar] of bars.slice(1).entries()) {
      expect((bars[index]?.top ?? 0) - bar.bottom).toBeGreaterThanOrEqual(1.9);
    }
    for (const slice of drawing("Ring chart").querySelectorAll("[data-part]")) {
      const { stroke, strokeWidth } = getComputedStyle(slice);
      expect([painted(stroke), strokeWidth]).toEqual([resolveToken("card").join(), "2px"]);
    }
  });

  it("have their numbers in a table each, with the same totals", async () => {
    const screen = await render(<ChartSample />);
    const cells = (name: string): string[][] =>
      [
        ...screen.getByRole("table", { name, exact: true }).element().querySelectorAll("tbody tr"),
      ].map((row) => [...row.children].map((cell) => cell.textContent));
    const months = cells("Storage by month, in gigabytes");
    const devices = cells("Storage by device, in gigabytes");
    const kinds = cells("Storage by kind in June");
    expect(months.map(([kind]) => kind)).toEqual([...KINDS, "Last year"]);
    for (const [index, kind] of KINDS.entries()) {
      const june = Number(months[index]?.at(-1));
      const [name, ...parts] = devices[index] ?? [];
      expect([name, parts.reduce((all, part) => all + Number(part), 0)]).toEqual([kind, june]);
      expect(kinds[index]?.slice(0, 2)).toEqual([kind, String(june)]);
    }
  });

  // WebKit has no high-contrast mode (test/forced-colors.ts).
  it.skipIf(!isChromium)("keeps its colors on a card fill in high-contrast mode", async () => {
    await render(<ChartSample />);
    await setForcedColors(true);
    expect(matchMedia("(forced-colors: active)").matches).toBe(true);
    // Read from inside a drawing, where the system's colors don't replace the page's.
    const own = KINDS.map((_kind, index) =>
      resolveToken(`chart-${index + 1}`, drawing("Line chart")).join(),
    );
    for (const chart of CHARTS) {
      expect(colors(chart)).toEqual(own);
      expect(painted(getComputedStyle(drawing(chart)).backgroundColor)).toBe("251,252,253");
    }
    expect(own).toEqual(["28,35,40", "42,82,118", "18,141,143", "144,90,199", "123,37,59"]);
    const dashes = findIn('[data-series="Last year"] path', drawing("Line chart"));
    expect(getComputedStyle(dashes).strokeDasharray).not.toBe("none");
    const slice = findIn("[data-part]", drawing("Ring chart"));
    expect(painted(getComputedStyle(slice).stroke)).toBe("251,252,253");
  });
});
