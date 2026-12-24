// Icons in a real browser: one line style, the text's color, and out of screen readers' way.
import "../../tokens.css";
import "../../components.css";
import { render } from "vitest-browser-react";
import { describe, expect, it } from "vitest";
import { Button } from "../button/Button.js";
import { ICON_NAMES, Icon } from "./Icon.js";

const NAMES = [
  "home",
  "search",
  "settings",
  "more",
  "add",
  "close",
  "check",
  "chevron-up",
  "chevron-down",
  "chevron-left",
  "chevron-right",
  "arrow-up",
  "arrow-down",
  "sort",
  "filter",
  "width",
  "calendar",
  "clock",
  "folder",
  "user",
  "bell",
  "chart",
  "edit",
  "copy",
  "trash",
  "list",
  "alert",
] as const;

async function draw(icon: React.ReactNode): Promise<SVGSVGElement> {
  const { container } = await render(icon);
  const svg = container.querySelector("svg");
  if (svg === null) {
    throw new Error("no icon");
  }
  return svg;
}

describe("Icon", () => {
  it("has every icon in the set", () => {
    expect(ICON_NAMES).toEqual(NAMES);
  });

  it.each(NAMES)("draws %s as a round 1.8 line inside a 24-unit grid", async (name) => {
    const svg = await draw(
      <span style={{ color: "rgb(10 20 30)" }}>
        <Icon name={name} />
      </span>,
    );
    expect(svg.getAttribute("viewBox")).toBe("0 0 24 24");
    expect(svg.getAttribute("aria-hidden")).toBe("true");
    const shapes = [...svg.querySelectorAll<SVGGraphicsElement>("path, circle, rect")];
    expect(shapes.length).toBeGreaterThan(0);
    for (const shape of shapes) {
      const { fill, stroke, strokeWidth, strokeLinecap, strokeLinejoin } = getComputedStyle(shape);
      expect([fill, stroke, strokeWidth, strokeLinecap, strokeLinejoin]).toEqual([
        "none",
        "rgb(10, 20, 30)",
        "1.8px",
        "round",
        "round",
      ]);
      const { x, y, width, height } = shape.getBBox();
      expect(Math.min(x, y)).toBeGreaterThanOrEqual(0.9);
      expect(Math.max(x + width, y + height)).toBeLessThanOrEqual(23.1);
    }
  });

  it("is 20px on its own, and takes the size its component or an app sets", async () => {
    const own = await draw(<Icon name="home" />);
    expect(own.getBoundingClientRect().width).toBe(20);
    const small = await draw(<Button size="sm" iconStart={<Icon name="home" />} children="Go" />);
    expect(small.getBoundingClientRect().width).toBe(14);
    const large = await draw(<Icon name="home" style={{ inlineSize: 32, blockSize: 32 }} />);
    expect(large.getBoundingClientRect().width).toBe(32);
  });

  it("passes on a class and other svg props, but stays hidden from screen readers", async () => {
    const svg = await draw(<Icon name="bell" className="mine" data-testid="bell" />);
    expect([...svg.classList]).toEqual(["tl-icon", "mine"]);
    expect(svg.dataset["testid"]).toBe("bell");
    expect(svg.getAttribute("aria-hidden")).toBe("true");
  });
});
