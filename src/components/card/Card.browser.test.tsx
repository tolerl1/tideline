// Card in a real browser: semantics, the reference shape, and contrast in every palette and mode.
import "../../tokens.css";
import "../../components.css";
import { render } from "vitest-browser-react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { resolveToken } from "../../../test/color.js";
import { paint, textContrast } from "../../../test/states.js";
import { PALETTES, THEMES } from "../../tokens/palettes.js";
import { Button } from "../button/Button.js";
import { Card } from "./Card.js";

const root = document.documentElement;

afterEach(() => {
  root.removeAttribute("data-palette");
  root.removeAttribute("data-theme");
});

describe("Card", () => {
  it("is a region named by its heading, an h2 unless headingLevel says otherwise", async () => {
    const screen = await render(
      <>
        <Card title="Recent files">Three files changed today.</Card>
        <Card title="Shared with you" headingLevel={3}>
          Nothing yet.
        </Card>
      </>,
    );
    const recent = screen.getByRole("region", { name: "Recent files" });
    await expect.element(recent).toBeInTheDocument();
    expect(recent.element().tagName).toBe("SECTION");
    await expect
      .element(screen.getByRole("heading", { level: 2, name: "Recent files" }))
      .toBeInTheDocument();
    await expect
      .element(screen.getByRole("heading", { level: 3, name: "Shared with you" }))
      .toBeInTheDocument();
    const heading = screen.getByRole("heading", { name: "Recent files" }).element();
    expect(recent.element().getAttribute("aria-labelledby")).toBe(heading.id);
  });

  it("has no name without a title, unless the caller gives one", async () => {
    const screen = await render(
      <>
        <Card data-testid="plain">Just content.</Card>
        <Card aria-label="Storage">Nine of ten gigabytes used.</Card>
      </>,
    );
    const plain = screen.getByTestId("plain").element();
    expect(plain.hasAttribute("aria-labelledby")).toBe(false);
    expect(plain.hasAttribute("aria-label")).toBe(false);
    await expect.element(screen.getByRole("region", { name: "Storage" })).toBeInTheDocument();
  });

  it("matches the reference panel: 14px corners, 1px --border, --card fill, 18px padding", async () => {
    const screen = await render(<Card title="Tasks">Four left.</Card>);
    const card = screen.getByRole("region", { name: "Tasks" }).element();
    const style = getComputedStyle(card);
    const title = getComputedStyle(screen.getByRole("heading").element());
    expect({
      radius: style.borderTopLeftRadius,
      border: [style.borderTopWidth, style.borderTopStyle],
      borderColor: paint(style.borderTopColor).join(),
      background: paint(style.backgroundColor).join(),
      padding: style.padding,
      titleSize: title.fontSize,
      titleWeight: title.fontWeight,
      titleLeading: title.lineHeight,
      titleMargin: title.margin,
    }).toEqual({
      radius: "14px",
      border: ["1px", "solid"],
      borderColor: resolveToken("border").join(),
      background: resolveToken("card").join(),
      padding: "18px",
      titleSize: "16px",
      titleWeight: "600",
      titleLeading: "17.6px",
      titleMargin: "0px 0px 8px",
    });
  });

  it("puts actions in a wrapping row with the heading", async () => {
    const screen = await render(
      <div style={{ inlineSize: "420px" }}>
        <Card title="Messages" actions={<Button variant="ghost">See all</Button>}>
          Two unread.
        </Card>
      </div>,
    );
    const heading = screen.getByRole("heading", { name: "Messages" }).element();
    const row = heading.parentElement;
    if (row === null) {
      throw new Error("heading has no row");
    }
    const style = getComputedStyle(row);
    expect({
      display: style.display,
      wrap: style.flexWrap,
      justify: style.justifyContent,
      gap: style.columnGap,
      below: style.marginBottom,
    }).toEqual({
      display: "flex",
      wrap: "wrap",
      justify: "space-between",
      gap: "10px",
      below: "8px",
    });
    expect(row.contains(screen.getByRole("button", { name: "See all" }).element())).toBe(true);
  });

  it("leaves 8px under the title with or without actions", async () => {
    const screen = await render(
      <>
        <Card title="Plain">
          <p style={{ margin: 0 }}>First</p>
        </Card>
        <Card title="Busy" actions={<Button>Edit</Button>}>
          <p style={{ margin: 0 }}>Second</p>
        </Card>
      </>,
    );
    const top = (text: string) => screen.getByText(text).element().getBoundingClientRect().top;
    const plain = screen.getByRole("heading", { name: "Plain" }).element();
    const row = screen.getByRole("heading", { name: "Busy" }).element().parentElement;
    expect(top("First") - plain.getBoundingClientRect().bottom).toBeCloseTo(8, 1);
    expect(top("Second") - (row?.getBoundingClientRect().bottom ?? 0)).toBeCloseTo(8, 1);
  });

  it("shows no actions without a title", async () => {
    const screen = await render(<Card actions={<Button>Edit</Button>}>Body</Card>);
    expect(screen.container.querySelector("button")).toBeNull();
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

  it("keeps the title and body text at 4.5:1 on the card", async () => {
    const screen = await render(
      <div style={{ background: "var(--background)", padding: "16px" }}>
        <Card title="Storage">
          <p>Nine of ten gigabytes used.</p>
        </Card>
      </div>,
    );
    const ratios = {
      title: textContrast(screen.getByRole("heading").element()),
      body: textContrast(screen.getByText("Nine of ten gigabytes used.").element()),
    };
    const failures = Object.entries(ratios)
      .filter(([, ratio]) => ratio < 4.5)
      .map(([part, ratio]) => `${palette} ${theme}: ${part} ${ratio.toFixed(2)}:1`);
    expect(failures).toEqual([]);
  });
});
