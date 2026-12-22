// Skeleton and Loading in a real browser: shapes, motion, and what screen readers get.
import "../../tokens.css";
import "../../components.css";
import { userEvent, type Locator } from "vitest/browser";
import { render } from "vitest-browser-react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { resolveToken } from "../../../test/color.js";
import { setMedia } from "../../../test/emulate.js";
import { paint } from "../../../test/states.js";
import { Loading } from "./Loading.js";
import { Skeleton } from "./Skeleton.js";

afterEach(async () => {
  await setMedia({});
});

/** Each skeleton on the page, in order. */
function skeletons(): HTMLElement[] {
  return [...document.querySelectorAll<HTMLElement>(".tl-skeleton")];
}

/** The layout size of an element, whatever its animation is doing. */
function sizeOf(element: HTMLElement | undefined): number[] {
  return [element?.offsetWidth ?? 0, element?.offsetHeight ?? 0];
}

/** The animation the first skeleton runs. */
function animation(): string {
  const [first] = skeletons();
  if (first === undefined) {
    throw new Error("no skeleton");
  }
  return getComputedStyle(first).animationName;
}

describe("Skeleton", () => {
  it("is one full-width line as tall as the text it stands in for", async () => {
    const screen = await render(
      <div style={{ inlineSize: "200px", fontSize: "18px", lineHeight: 1.5 }}>
        <div data-testid="text">Text</div>
        <Skeleton />
      </div>,
    );
    const text = screen.getByTestId("text").element();
    const [skeleton] = skeletons();
    expect(sizeOf(skeleton)).toEqual([200, 27]);
    expect(text.getBoundingClientRect().height).toBe(27);
    const bar = getComputedStyle(skeleton?.firstElementChild ?? text, "::before");
    expect(paint(bar.backgroundColor)).toEqual(resolveToken("border"));
    expect(skeleton?.getAttribute("aria-hidden")).toBe("true");
  });

  it("draws as many lines as asked, the last one shorter", async () => {
    await render(
      <div style={{ inlineSize: "200px" }}>
        <Skeleton lines={3} />
      </div>,
    );
    const lines = [...(skeletons()[0]?.children ?? [])];
    expect(lines.map((line) => line.getBoundingClientRect().width)).toEqual([200, 200, 120]);
  });

  it.each([0, -2, 0.5, Number.NaN, Infinity, -Infinity])(
    "draws one full line for lines={%s}",
    async (lines) => {
      await render(
        <div style={{ inlineSize: "200px" }}>
          <Skeleton lines={lines} />
        </div>,
      );
      const drawn = [...(skeletons()[0]?.children ?? [])];
      expect(drawn.map((line) => line.getBoundingClientRect().width)).toEqual([200]);
    },
  );

  it("draws blocks and circles at their default or given sizes", async () => {
    await render(
      <div style={{ inlineSize: "200px" }}>
        <Skeleton shape="block" />
        <Skeleton shape="block" width="50%" height="3rem" />
        <Skeleton shape="circle" />
        <Skeleton shape="circle" width="64px" />
        <Skeleton width="80px" />
      </div>,
    );
    const drawn = skeletons();
    expect(drawn.slice(0, 4).map(sizeOf)).toEqual([
      [200, 96],
      [100, 48],
      [40, 40],
      [64, 64],
    ]);
    expect(drawn[4]?.offsetWidth).toBe(80);
    for (const shape of drawn.slice(0, 4)) {
      expect(paint(getComputedStyle(shape).backgroundColor)).toEqual(resolveToken("border"));
    }
  });

  it("pulses, but stays still under reduced motion", async () => {
    await render(<Skeleton />);
    expect(animation()).toBe("tl-skeleton-pulse");
    await setMedia({ "prefers-reduced-motion": "reduce" });
    expect(animation()).toBe("none");
  });
});

describe("Loading", () => {
  const props = {
    label: "Loading messages",
    placeholder: (
      <>
        <Skeleton lines={2} />
        <button type="button">In the placeholder</button>
      </>
    ),
    children: <button type="button">First message</button>,
  };

  it("fills its status line just after it appears, when it starts out loading", async () => {
    // The page's clock stands still, so a slow machine can't fill the line before the first look.
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    let status: Locator;
    try {
      const screen = await render(<Loading {...props} loading />);
      status = screen.getByRole("status");
      // The line is there and empty first, so the text arrives as a change.
      expect(status.element().textContent).toBe("");
      vi.advanceTimersByTime(1000);
    } finally {
      vi.useRealTimers();
    }
    await expect.element(status).toHaveTextContent("Loading messages");
    expect(status.element().closest("[aria-busy]")).toBeNull();
  });

  it("shows the placeholder while loading, then the content", async () => {
    const screen = await render(<Loading {...props} loading />);
    const region = document.querySelector(".tl-loading");
    const status = screen.getByRole("status");
    expect(region?.querySelectorAll('[aria-busy="true"] .tl-skeleton')).toHaveLength(1);
    expect(screen.getByText("First message").elements()).toHaveLength(0);
    await expect.element(status).toHaveTextContent("Loading messages");
    const line = status.element();

    await screen.rerender(<Loading {...props} loading={false} />);
    await expect.element(screen.getByRole("button", { name: "First message" })).toBeVisible();
    expect(region?.querySelector("[aria-busy], .tl-skeleton")).toBeNull();
    expect(line.textContent).toBe("");

    // The same line stays on the page, and speaks again next time.
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    try {
      await screen.rerender(<Loading {...props} loading />);
      expect(screen.getByRole("status").element()).toBe(line);
      expect(line.textContent).toBe("");
      vi.advanceTimersByTime(1000);
    } finally {
      vi.useRealTimers();
    }
    await expect.element(status).toHaveTextContent("Loading messages");
  });

  it("keeps focus out of the placeholder", async () => {
    const screen = await render(
      <>
        <Loading {...props} loading />
        <button type="button">After</button>
      </>,
    );
    await userEvent.keyboard("{Tab}");
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "After" }).element());
  });
});
