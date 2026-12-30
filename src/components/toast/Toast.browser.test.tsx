// Toast in a real browser: live region, action, countdown, layout, motion and contrast.
import "../../tokens.css";
import "../../components.css";
import { useState } from "react";
import { page, userEvent } from "vitest/browser";
import { render } from "vitest-browser-react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { contrast, resolveToken } from "../../../test/color.js";
import { isIphone, setMedia } from "../../../test/emulate.js";
import {
  composite,
  paint,
  paintedBackground,
  parkPointer,
  SLOW,
  textContrast,
  whileForced,
} from "../../../test/states.js";
import { PALETTES, THEMES } from "../../tokens/palettes.js";
import { Sheet } from "../sheet/Sheet.js";
import { Toast, type ToastMessage } from "./Toast.js";

const root = document.documentElement;

// Read final state colors, not values partway through a transition.
const noTransitions = document.createElement("style");
noTransitions.textContent = ".tl-toast__action { transition: none !important; }";
document.head.append(noTransitions);

beforeEach(async () => {
  await page.viewport(1280, 800);
});

afterEach(async () => {
  root.removeAttribute("data-palette");
  root.removeAttribute("data-theme");
  root.style.removeProperty("--tl-toast-offset");
  await setMedia({});
});

// A slow machine can take a second or more to move the pointer, so toasts here last 2 or 3 seconds.
const MOVED: ToastMessage = {
  text: "Photo moved to Archive",
  action: { label: "Undo", onAction: () => {} },
};

/** A toast that clears its own message when dismissed. */
function Messages({
  initial,
  onDismiss = () => {},
  duration,
}: {
  initial: ToastMessage | null;
  onDismiss?: () => void;
  duration?: number;
}): React.ReactNode {
  const [message, setMessage] = useState(initial);
  return (
    <>
      <button type="button" onClick={() => setMessage({ text: "Two photos moved" })}>
        Move more
      </button>
      <Toast
        message={message}
        {...(duration === undefined ? {} : { duration })}
        onDismiss={() => {
          onDismiss();
          setMessage(null);
        }}
      />
    </>
  );
}

/** The visible bar, once its opening animation is over. */
async function settledBar(): Promise<HTMLElement> {
  const bar = document.querySelector(".tl-toast__bar");
  if (!(bar instanceof HTMLElement)) {
    throw new Error("no toast bar");
  }
  await Promise.all(bar.getAnimations().map((animation) => animation.finished));
  return bar;
}

/** A token mixed with transparent, as the browser computes it. */
function mixed(token: string, percent: number): string {
  const probe = document.createElement("span");
  probe.style.backgroundColor = `color-mix(in srgb, var(--${token}) ${percent}%, transparent)`;
  document.body.append(probe);
  const value = getComputedStyle(probe).backgroundColor;
  probe.remove();
  return value;
}

/** A toast whose View action moves focus to a field itself. */
function Moves(): React.ReactNode {
  const [message, setMessage] = useState<ToastMessage | null>({
    text: "Photo moved to Archive",
    action: { label: "View", onAction: () => document.getElementById("archive")?.focus() },
  });
  return (
    <>
      <input aria-label="Name" />
      <input aria-label="Archive" id="archive" />
      <Toast message={message} duration={60_000} onDismiss={() => setMessage(null)} />
    </>
  );
}

/** A toast reached from a field that goes when focus leaves it. */
function Gone(): React.ReactNode {
  const [shown, setShown] = useState(true);
  const [message, setMessage] = useState<ToastMessage | null>(MOVED);
  return (
    <>
      {shown ? <input aria-label="Name" onBlur={() => setShown(false)} /> : null}
      <Toast message={message} duration={60_000} onDismiss={() => setMessage(null)} />
      <input aria-label="Other" />
    </>
  );
}

describe("Toast", () => {
  it("is a live region that's always in the page, empty without a message", async () => {
    const screen = await render(<Toast message={null} onDismiss={() => {}} />);
    const region = screen.getByRole("status");
    await expect.element(region).toBeInTheDocument();
    expect(region.element().tagName).toBe("OUTPUT");
    expect(region.element().textContent).toBe("");
  });

  it("shows the text and an action that runs, then dismisses", async () => {
    const order: string[] = [];
    const screen = await render(
      <Toast
        message={{
          text: "Photo moved to Archive",
          action: { label: "Undo", onAction: () => order.push("action") },
        }}
        onDismiss={() => order.push("dismiss")}
      />,
    );
    await expect.element(screen.getByText("Photo moved to Archive")).toBeVisible();
    expect(
      screen
        .getByRole("status")
        .element()
        .contains(screen.getByText("Photo moved to Archive").element()),
    ).toBe(true);
    await userEvent.click(screen.getByRole("button", { name: "Undo" }));
    expect(order).toEqual(["action", "dismiss"]);
  });

  it("matches the reference bar: ink fill, card text, centred 20px up, 440px at most", async () => {
    const screen = await render(
      <Toast
        message={{
          text: "A very long message ".repeat(12),
          action: { label: "View", onAction: () => {} },
        }}
        onDismiss={() => {}}
      />,
    );
    await expect.element(screen.getByRole("status")).toBeVisible();
    const bar = await settledBar();
    const style = getComputedStyle(bar);
    const box = bar.getBoundingClientRect();
    expect({
      background: paint(style.backgroundColor).join(),
      color: paint(style.color).join(),
      radius: style.borderTopLeftRadius,
      shadow: style.boxShadow !== "none",
      padding: style.padding,
      gap: style.columnGap,
      width: box.width,
      bottom: window.innerHeight - box.bottom,
      centred: Math.abs(box.left - (window.innerWidth - box.right)) <= 1,
    }).toEqual({
      background: resolveToken("foreground").join(),
      color: resolveToken("card").join(),
      radius: "14px",
      shadow: true,
      padding: "8px 8px 8px 16px",
      gap: "12px",
      width: 440,
      bottom: 20,
      centred: true,
    });
  });

  it("has even side padding without an action", async () => {
    await render(<Toast message={{ text: "Saved" }} onDismiss={() => {}} />);
    expect(getComputedStyle(await settledBar()).padding).toBe("8px 16px");
  });

  it("is never wider than the phone minus 24px", async () => {
    await page.viewport(390, 800);
    await render(
      <Toast message={{ text: "A very long message ".repeat(12) }} onDismiss={() => {}} />,
    );
    const bar = await settledBar();
    expect(bar.getBoundingClientRect().width).toBe(window.innerWidth - 24);
  });

  // A phone is always a touch screen, so these sizes for a mouse never show on one.
  it.skipIf(isIphone)(
    "styles the action: 40px, 10px corners, a 70% card border and a 15% hover tint",
    async () => {
      const screen = await render(<Toast message={MOVED} onDismiss={() => {}} />);
      await settledBar();
      const action = screen.getByRole("button", { name: "Undo" }).element();
      const style = getComputedStyle(action);
      const hover = await whileForced(
        action,
        ["hover"],
        () => getComputedStyle(action).backgroundColor,
      );
      expect({
        height: action.getBoundingClientRect().height,
        radius: style.borderTopLeftRadius,
        border: [style.borderTopWidth, style.borderTopStyle, style.borderTopColor],
        padding: [style.paddingLeft, style.paddingRight],
        weight: style.fontWeight,
        wrap: style.whiteSpace,
        hover,
      }).toEqual({
        height: 40,
        radius: "10px",
        border: ["1px", "solid", mixed("card", 70)],
        padding: ["14px", "14px"],
        weight: "600",
        wrap: "nowrap",
        hover: mixed("card", 15),
      });
    },
  );

  it("makes the action at least 44px tall on phones", async () => {
    await page.viewport(390, 800);
    const screen = await render(<Toast message={MOVED} onDismiss={() => {}} />);
    await settledBar();
    const action = screen.getByRole("button", { name: "Undo" }).element();
    expect(action.getBoundingClientRect().height).toBeGreaterThanOrEqual(44);
  });

  it("lets clicks through its empty strip, and takes them on the bar", async () => {
    const screen = await render(
      <>
        <button type="button" style={{ position: "fixed", left: "8px", bottom: "24px" }}>
          Under the strip
        </button>
        <Toast message={{ text: "Saved" }} onDismiss={() => {}} />
      </>,
    );
    const bar = await settledBar();
    const under = screen.getByRole("button", { name: "Under the strip" }).element();
    const strip = screen.getByRole("status").element().getBoundingClientRect();
    const underBox = under.getBoundingClientRect();
    expect(underBox.top < strip.bottom && underBox.bottom > strip.top).toBe(true);
    const barBox = bar.getBoundingClientRect();
    expect([
      document.elementFromPoint(underBox.left + 4, underBox.top + 4),
      bar.contains(document.elementFromPoint(barBox.left + 8, barBox.top + barBox.height / 2)),
    ]).toEqual([under, true]);
  });

  it("stays behind an open sheet", async () => {
    await render(
      <>
        <Sheet open onClose={() => {}} title="Details">
          Some details.
        </Sheet>
        <Toast message={{ text: "Saved" }} onDismiss={() => {}} />
      </>,
    );
    const bar = await settledBar();
    const box = bar.getBoundingClientRect();
    const hit = document.elementFromPoint(box.left + 8, box.top + box.height / 2);
    expect(bar.contains(hit)).toBe(false);
  });

  it("follows --tl-toast-offset", async () => {
    root.style.setProperty("--tl-toast-offset", "96px");
    await render(<Toast message={{ text: "Saved" }} onDismiss={() => {}} />);
    const bar = await settledBar();
    expect(window.innerHeight - bar.getBoundingClientRect().bottom).toBe(96);
  });

  it("dismisses after its duration, and a new message starts the count again", async () => {
    const onDismiss = vi.fn<() => void>();
    const screen = await render(
      <Messages initial={{ text: "Saved" }} duration={3000} onDismiss={onDismiss} />,
    );
    await new Promise((resolve) => setTimeout(resolve, 1000));
    // A new message 1 second in: the old count would end about 2 seconds later, the new one after 3.
    const replaced = Date.now();
    await userEvent.click(screen.getByRole("button", { name: "Move more" }));
    await vi.waitFor(() => expect(onDismiss).toHaveBeenCalledTimes(1), SLOW);
    expect(Date.now() - replaced).toBeGreaterThanOrEqual(2990);
    await vi.waitFor(() => expect(screen.getByRole("status").element().textContent).toBe(""));
  });

  it("uses 6 seconds unless told otherwise", async () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "Date"] });
    try {
      const onDismiss = vi.fn<() => void>();
      await render(<Toast message={{ text: "Saved" }} onDismiss={onDismiss} />);
      vi.advanceTimersByTime(5999);
      expect(onDismiss).not.toHaveBeenCalled();
      vi.advanceTimersByTime(1);
      expect(onDismiss).toHaveBeenCalledTimes(1);
    } finally {
      vi.useRealTimers();
    }
  });

  it("starts the count again when only its duration changes", async () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "Date"] });
    try {
      const onDismiss = vi.fn<() => void>();
      const message = { text: "Saved" };
      const screen = await render(
        <Toast message={message} duration={10_000} onDismiss={onDismiss} />,
      );
      await screen.rerender(<Toast message={message} duration={2000} onDismiss={onDismiss} />);
      vi.advanceTimersByTime(1999);
      expect(onDismiss).not.toHaveBeenCalled();
      vi.advanceTimersByTime(1);
      expect(onDismiss).toHaveBeenCalledTimes(1);
    } finally {
      vi.useRealTimers();
    }
  });

  it("pauses while hovered, and resumes with the time left", async () => {
    const onDismiss = vi.fn<() => void>();
    const screen = await render(<Messages initial={MOVED} duration={3000} onDismiss={onDismiss} />);
    await settledBar();
    await new Promise((resolve) => setTimeout(resolve, 1000));
    await userEvent.hover(screen.getByText("Photo moved to Archive"));
    await new Promise((resolve) => setTimeout(resolve, 2500));
    expect(onDismiss).not.toHaveBeenCalled();
    await parkPointer();
    const left = Date.now();
    await vi.waitFor(() => expect(onDismiss).toHaveBeenCalledTimes(1), SLOW);
    // At most 2 seconds were left, not the full 3.
    expect(Date.now() - left).toBeLessThan(2900);
  });

  it("stays paused when a new message arrives while hovered", async () => {
    const onDismiss = vi.fn<() => void>();
    const screen = await render(<Messages initial={MOVED} duration={2000} onDismiss={onDismiss} />);
    await settledBar();
    await userEvent.hover(screen.getByText("Photo moved to Archive"));
    // A new message replaces the text under the pointer; the bar stays where it is.
    screen
      .getByRole("button", { name: "Move more" })
      .element()
      .dispatchEvent(new MouseEvent("click", { bubbles: true }));
    await expect.element(screen.getByText("Two photos moved")).toBeVisible();
    await new Promise((resolve) => setTimeout(resolve, 2500));
    expect(onDismiss).not.toHaveBeenCalled();
    await parkPointer();
    await vi.waitFor(() => expect(onDismiss).toHaveBeenCalledTimes(1), SLOW);
  });

  it("starts counting again when a new message removes the focused action", async () => {
    const onDismiss = vi.fn<() => void>();
    const screen = await render(<Messages initial={MOVED} duration={2000} onDismiss={onDismiss} />);
    const undo = screen.getByRole("button", { name: "Undo" }).element();
    if (!(undo instanceof HTMLElement)) {
      throw new Error("not an HTML element");
    }
    undo.focus();
    // The new message has no action, so the focused button goes away.
    screen
      .getByRole("button", { name: "Move more" })
      .element()
      .dispatchEvent(new MouseEvent("click", { bubbles: true }));
    await expect.element(screen.getByText("Two photos moved")).toBeVisible();
    await vi.waitFor(() => expect(onDismiss).toHaveBeenCalledTimes(1), SLOW);
  });

  it("gives focus back to where it came from after its action, from the keyboard", async () => {
    const screen = await render(
      <>
        <input aria-label="Name" />
        <Messages initial={MOVED} duration={60_000} />
      </>,
    );
    await userEvent.click(screen.getByRole("textbox", { name: "Name" }));
    // Tab to Move more, then on to Undo, and press it.
    await userEvent.keyboard("{Tab}{Tab}");
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Undo" }).element());
    await userEvent.keyboard("{Enter}");
    await expect.element(screen.getByText("Photo moved to Archive")).not.toBeInTheDocument();
    expect(document.activeElement).toBe(
      screen.getByRole("button", { name: "Move more" }).element(),
    );
  });

  it("leaves focus where its action put it", async () => {
    const screen = await render(<Moves />);
    await userEvent.click(screen.getByRole("textbox", { name: "Name" }));
    await userEvent.keyboard("{Tab}{Tab}");
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "View" }).element());
    await userEvent.keyboard("{Enter}");
    await expect.element(screen.getByRole("button", { name: "View" })).not.toBeInTheDocument();
    expect(document.activeElement).toBe(screen.getByRole("textbox", { name: "Archive" }).element());
  });

  it("doesn't move focus when where it came from has gone", async () => {
    const screen = await render(<Gone />);
    await userEvent.click(screen.getByRole("textbox", { name: "Name" }));
    await userEvent.keyboard("{Tab}");
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Undo" }).element());
    // The name field went when focus left it.
    expect(screen.getByRole("textbox", { name: "Name" }).query()).toBeNull();
    await userEvent.keyboard("{Enter}");
    await expect.element(screen.getByRole("button", { name: "Undo" })).not.toBeInTheDocument();
    expect(document.activeElement).toBe(document.body);
  });

  it("pauses while focus is inside it", async () => {
    const onDismiss = vi.fn<() => void>();
    const screen = await render(<Messages initial={MOVED} duration={2000} onDismiss={onDismiss} />);
    const undo = screen.getByRole("button", { name: "Undo" }).element();
    if (!(undo instanceof HTMLElement)) {
      throw new Error("not an HTML element");
    }
    undo.focus();
    await new Promise((resolve) => setTimeout(resolve, 2500));
    expect(onDismiss).not.toHaveBeenCalled();
    undo.blur();
    await vi.waitFor(() => expect(onDismiss).toHaveBeenCalledTimes(1), SLOW);
  });

  it("fades and rises in over 150ms, and doesn't animate under reduced motion", async () => {
    await render(<Toast message={{ text: "Saved" }} onDismiss={() => {}} />);
    const bar = await settledBar();
    expect([getComputedStyle(bar).animationName, getComputedStyle(bar).animationDuration]).toEqual([
      "tl-toast-rise",
      "0.15s",
    ]);
    await setMedia({ "prefers-reduced-motion": "reduce" });
    expect(getComputedStyle(bar).animationName).toBe("none");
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

  it("keeps text, the action's border, hover and focus ring readable on the ink bar", async () => {
    const screen = await render(<Toast message={MOVED} onDismiss={() => {}} />);
    const bar = await settledBar();
    const action = screen.getByRole("button", { name: "Undo" }).element();
    const ink = paintedBackground(bar);
    const border = composite([`rgb(${ink.join(" ")})`, getComputedStyle(action).borderTopColor]);
    const ring = await whileForced(action, ["focus", "focus-visible"], () =>
      paint(getComputedStyle(action).outlineColor),
    );
    const ratios = {
      text: [textContrast(screen.getByText("Photo moved to Archive").element()), 4.5],
      action: [textContrast(action), 4.5],
      hover: [await whileForced(action, ["hover"], () => textContrast(action)), 4.5],
      border: [contrast(border, ink), 3],
      ring: [contrast(ring, ink), 3],
    } as const;
    const failures = Object.entries(ratios)
      .filter(([, [ratio, needed]]) => ratio < needed)
      .map(([part, [ratio]]) => `${palette} ${theme}: ${part} ${ratio.toFixed(2)}:1`);
    expect(failures).toEqual([]);
    expect(ring.join()).toBe(resolveToken("card").join());
  });
});
