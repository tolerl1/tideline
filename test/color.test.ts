// The color math the chart color tests rely on, against values worked out elsewhere.
import { describe, expect, it } from "vitest";
import { distance, VISIONS } from "./color.js";

const BLACK = [0, 0, 0] as const;
const WHITE = [255, 255, 255] as const;

describe("distance", () => {
  it.each(VISIONS)(
    "puts black and white 100 apart, and grays where everyone sees them (%s)",
    (vision) => {
      expect(distance([...BLACK], [...WHITE], vision)).toBeCloseTo(100, 1);
      const gray = distance([...BLACK], [119, 119, 119], vision);
      expect(gray).toBeCloseTo(distance([...BLACK], [119, 119, 119], "full color"), 1);
    },
  );

  it("matches OKLab's published values for pure red: 0.628, 0.225 and 0.126", () => {
    expect(distance([...BLACK], [255, 0, 0], "full color")).toBeCloseTo(
      100 * Math.hypot(0.627_96, 0.224_86, 0.125_85),
      1,
    );
  });

  it("brings red and green together with red-green color blindness", () => {
    // About the same lightness, so only the hue tells them apart.
    const [red, green] = [
      [200, 60, 60],
      [90, 125, 40],
    ] as const;
    const full = distance([...red], [...green], "full color");
    expect(full).toBeGreaterThan(20);
    expect(distance([...red], [...green], "deuteranopia")).toBeLessThan(full / 2);
    // Blue and yellow stay apart.
    for (const vision of VISIONS) {
      expect(distance([0, 0, 255], [255, 255, 0], vision)).toBeGreaterThan(50);
    }
  });

  it("sees pure red as a dark olive with protanopia", () => {
    expect(distance([255, 0, 0], [109, 95, 0], "protanopia")).toBeGreaterThan(0);
    expect(distance([255, 0, 0], [109, 95, 0], "protanopia")).toBeLessThan(3);
  });
});
