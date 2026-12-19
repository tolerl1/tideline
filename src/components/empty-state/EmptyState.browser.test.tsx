// EmptyState in a real browser: structure, wrapping and contrast.
import "../../tokens.css";
import "../../components.css";
import { page } from "vitest/browser";
import { render } from "vitest-browser-react";
import { afterEach, describe, expect, it } from "vitest";
import { resolveToken } from "../../../test/color.js";
import { paint, textContrast } from "../../../test/states.js";
import { PALETTES, THEMES } from "../../tokens/palettes.js";
import { Button } from "../button/Button.js";
import { Icon } from "../icon/Icon.js";
import { EmptyState } from "./EmptyState.js";

const root = document.documentElement;

afterEach(async () => {
  root.removeAttribute("data-palette");
  root.removeAttribute("data-theme");
  await page.viewport(1280, 800);
});

describe("EmptyState", () => {
  it("shows the title, then the description, then the actions, aligned to the start", async () => {
    const screen = await render(
      <EmptyState title="No messages yet" actions={<Button>New message</Button>}>
        Messages you send show here.
      </EmptyState>,
    );
    const boxes = [
      screen.getByText("No messages yet"),
      screen.getByText("Messages you send show here."),
      screen.getByRole("button", { name: "New message" }),
    ].map((part) => part.element().getBoundingClientRect());
    const [title, text, button] = boxes;
    expect(text?.top).toBeGreaterThanOrEqual(title?.bottom ?? Infinity);
    expect(button?.top).toBeGreaterThanOrEqual(text?.bottom ?? Infinity);
    expect(new Set(boxes.map((box) => box.left)).size).toBe(1);
    const description = screen.getByText("Messages you send show here.").element();
    expect(paint(getComputedStyle(description).color)).toEqual(resolveToken("muted-foreground"));
  });

  it("is only a title without the rest, and a heading only with a level", async () => {
    const screen = await render(<EmptyState title="No messages yet" />);
    expect(screen.getByRole("heading").elements()).toHaveLength(0);
    expect(document.querySelector(".tl-empty-state")?.children).toHaveLength(1);
    await screen.rerender(<EmptyState title="No messages yet" headingLevel={3} />);
    const heading = screen.getByRole("heading", { level: 3, name: "No messages yet" });
    await expect.element(heading).toBeVisible();
    expect(getComputedStyle(heading.element()).fontSize).toBe("14px");
  });

  it("shows an icon above the title, 32px in the muted color, hidden from screen readers", async () => {
    const screen = await render(
      <EmptyState title="No messages yet" icon={<Icon name="list" />}>
        Messages you send show here.
      </EmptyState>,
    );
    const wrap = document.querySelector(".tl-empty-state__icon");
    const svg = wrap?.querySelector("svg");
    if (wrap === null || svg === null || svg === undefined) {
      throw new Error("no icon");
    }
    expect(wrap.getAttribute("aria-hidden")).toBe("true");
    const box = svg.getBoundingClientRect();
    expect([box.width, box.height]).toEqual([32, 32]);
    expect(paint(getComputedStyle(wrap).color)).toEqual(resolveToken("muted-foreground"));
    const title = screen.getByText("No messages yet").element().getBoundingClientRect();
    expect(title.top).toBeGreaterThanOrEqual(box.bottom);
    expect(box.left).toBe(title.left);
    // The name and text are the same as without it.
    await expect.element(screen.getByText("No messages yet")).toBeVisible();
    await screen.rerender(<EmptyState title="No messages yet" icon={null} />);
    expect(document.querySelector(".tl-empty-state__icon")).toBeNull();
  });

  it("wraps long text at 320px", async () => {
    await page.viewport(320, 800);
    await render(
      <div style={{ inlineSize: "288px" }}>
        <EmptyState title={"x".repeat(80)}>{"y".repeat(80)}</EmptyState>
      </div>,
    );
    const state = document.querySelector(".tl-empty-state");
    expect(state?.scrollWidth).toBe(288);
    for (const part of state?.children ?? []) {
      expect(part.getBoundingClientRect().height).toBeGreaterThan(40);
    }
  });

  it.each(PALETTES.flatMap((palette) => THEMES.map((theme) => [palette, theme] as const)))(
    "keeps its text at 4.5:1 on both surfaces in %s, %s",
    async (palette, theme) => {
      root.dataset.palette = palette;
      root.dataset.theme = theme;
      await render(
        <>
          {["card", "background"].map((surface) => (
            <div key={surface} style={{ background: `var(--${surface})` }}>
              <EmptyState title="No messages yet">They show here.</EmptyState>
            </div>
          ))}
        </>,
      );
      const parts = [...document.querySelectorAll(".tl-empty-state > *")];
      expect(parts).toHaveLength(4);
      for (const part of parts) {
        expect(textContrast(part)).toBeGreaterThanOrEqual(4.5);
      }
    },
  );
});
