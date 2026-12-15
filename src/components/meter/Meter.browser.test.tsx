// Meter in a real browser: its accessible name and value, the reference bar, the over-limit look,
// and fill contrast in every palette and mode.
import "../../tokens.css";
import "../../components.css";
import { render } from "vitest-browser-react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { contrast, resolveToken } from "../../../test/color.js";
import { paint } from "../../../test/states.js";
import { PALETTES, THEMES } from "../../tokens/palettes.js";
import { Meter } from "./Meter.js";

const root = document.documentElement;

afterEach(() => {
  root.removeAttribute("data-palette");
  root.removeAttribute("data-theme");
});

/** A meter's track and fill, with the fill's share of the track's width. */
function parts(meter: Element): { track: Element; fill: Element; share: number } {
  const fill = meter.firstElementChild;
  if (fill === null) {
    throw new Error("meter has no fill");
  }
  return {
    track: meter,
    fill,
    share: fill.getBoundingClientRect().width / meter.getBoundingClientRect().width,
  };
}

describe("Meter", () => {
  it("is a meter with a name, a range, a value and a spoken value", async () => {
    const screen = await render(
      <>
        <Meter label="Tasks done" value={7} max={10} valueText="7 of 10 tasks done" />
        <span id="storage-name">Storage</span>
        <Meter aria-labelledby="storage-name" value={40} valueText="40% used" />
      </>,
    );
    const tasks = screen.getByRole("meter", { name: "Tasks done" });
    await expect.element(tasks).toHaveAttribute("aria-valuemin", "0");
    await expect.element(tasks).toHaveAttribute("aria-valuemax", "10");
    await expect.element(tasks).toHaveAttribute("aria-valuenow", "7");
    await expect.element(tasks).toHaveAttribute("aria-valuetext", "7 of 10 tasks done");
    const storage = screen.getByRole("meter", { name: "Storage" });
    await expect.element(storage).toHaveAttribute("aria-valuemax", "100");
    await expect.element(storage).toHaveAttribute("aria-valuenow", "40");
  });

  it("can't be written without a name", async () => {
    // @ts-expect-error -- a meter needs `label` or `aria-labelledby`; tsc fails if this compiles
    const unnamed = <Meter value={1} valueText="1 of 100" />;
    const screen = await render(unnamed);
    expect(screen.getByRole("meter").element().hasAttribute("aria-label")).toBe(false);
  });

  it("keeps aria-valuenow within its range and says the real amount in valueText", async () => {
    const screen = await render(
      <>
        <Meter label="Storage" value={12} max={10} valueText="12 GB of 10 GB used" />
        <Meter label="Steps" value={-3} max={10} valueText="No steps yet" />
      </>,
    );
    const storage = screen.getByRole("meter", { name: "Storage" });
    await expect.element(storage).toHaveAttribute("aria-valuenow", "10");
    await expect.element(storage).toHaveAttribute("aria-valuetext", "12 GB of 10 GB used");
    await expect
      .element(screen.getByRole("meter", { name: "Steps" }))
      .toHaveAttribute("aria-valuenow", "0");
  });

  it.each([0, -5])("is empty and not over with a limit of %i", async (max) => {
    const screen = await render(
      <Meter label="Tasks done" value={3} max={max} valueText="No tasks yet" />,
    );
    const meter = screen.getByRole("meter").element();
    expect({
      over: meter.hasAttribute("data-over"),
      share: parts(meter).share,
      now: meter.getAttribute("aria-valuenow"),
      max: meter.getAttribute("aria-valuemax"),
    }).toEqual({ over: false, share: 0, now: "0", max: "0" });
  });

  it("matches the reference bar: a 10px --border track with 8px corners and an ink fill", async () => {
    const screen = await render(
      <div style={{ inlineSize: "300px" }}>
        <Meter label="Tasks done" value={7} max={10} valueText="7 of 10 tasks done" />
      </div>,
    );
    const meter = screen.getByRole("meter").element();
    const { track, fill, share } = parts(meter);
    const trackStyle = getComputedStyle(track);
    expect({
      height: trackStyle.height,
      radius: trackStyle.borderTopLeftRadius,
      track: paint(trackStyle.backgroundColor).join(),
      fill: paint(getComputedStyle(fill).backgroundColor).join(),
      share: share.toFixed(2),
      over: meter.hasAttribute("data-over"),
    }).toEqual({
      height: "10px",
      radius: "8px",
      track: resolveToken("border").join(),
      fill: resolveToken("foreground").join(),
      share: "0.70",
      over: false,
    });
  });

  it("fills completely in --warning when over the limit, and shows nothing below zero", async () => {
    const screen = await render(
      <div style={{ inlineSize: "300px" }}>
        <Meter label="Storage" value={12} max={10} valueText="12 GB of 10 GB used" />
        <Meter label="Full" value={10} max={10} valueText="10 of 10" />
        <Meter label="Steps" value={-3} max={10} valueText="No steps yet" />
      </div>,
    );
    const over = screen.getByRole("meter", { name: "Storage" }).element();
    const full = screen.getByRole("meter", { name: "Full" }).element();
    const empty = screen.getByRole("meter", { name: "Steps" }).element();
    expect({
      over: over.hasAttribute("data-over"),
      overShare: parts(over).share,
      overFill: paint(getComputedStyle(parts(over).fill).backgroundColor).join(),
      fullOver: full.hasAttribute("data-over"),
      fullFill: paint(getComputedStyle(parts(full).fill).backgroundColor).join(),
      emptyShare: parts(empty).share,
    }).toEqual({
      over: true,
      overShare: 1,
      overFill: resolveToken("warning").join(),
      fullOver: false,
      fullFill: resolveToken("foreground").join(),
      emptyShare: 0,
    });
  });
});

const combinations = PALETTES.flatMap((palette) =>
  THEMES.map((theme) => [palette, theme] as const),
);

describe.each(combinations)("%s in %s mode", (palette, theme) => {
  beforeEach(() => {
    root.dataset.palette = palette;
    root.dataset.theme = theme;
  });

  it("keeps the fill at 3:1 against the track and the card, and over the limit against the card", async () => {
    const screen = await render(
      <div style={{ background: "var(--card)", padding: "16px", inlineSize: "300px" }}>
        <Meter label="Tasks done" value={7} max={10} valueText="7 of 10 tasks done" />
        <Meter label="Storage" value={12} max={10} valueText="12 GB of 10 GB used" />
      </div>,
    );
    const card = resolveToken("card");
    const under = parts(screen.getByRole("meter", { name: "Tasks done" }).element());
    const over = parts(screen.getByRole("meter", { name: "Storage" }).element());
    const fill = paint(getComputedStyle(under.fill).backgroundColor);
    const track = paint(getComputedStyle(under.track).backgroundColor);
    const overFill = paint(getComputedStyle(over.fill).backgroundColor);
    const ratios = {
      "fill on track": contrast(fill, track),
      "fill on card": contrast(fill, card),
      "over fill on card": contrast(overFill, card),
    };
    const failures = Object.entries(ratios)
      .filter(([, ratio]) => ratio < 3)
      .map(([pair, ratio]) => `${palette} ${theme}: ${pair} ${ratio.toFixed(2)}:1`);
    expect(failures).toEqual([]);
  });
});
