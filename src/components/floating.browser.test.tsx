// What floats at the foot of a phone's screen: `BottomNav`, a table's capsule pager and `Toast` keep clear
// of each other (D-455 to D-459).
import "../tokens.css";
import "../components.css";
import { flushSync } from "react-dom";
import { createRoot } from "react-dom/client";
import { commands, page, userEvent } from "vitest/browser";
import { render } from "vitest-browser-react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { holdsTouch, isChromium, setSafeArea, setTouch } from "../../test/emulate.js";
import { findIn } from "../../test/find.js";
import { SLOW } from "../../test/states.js";
import { DataTable, type DataTableProps } from "./data-table/DataTable.js";
import { BottomNav } from "./nav/BottomNav.js";
import { riseOf } from "./toast/keep-clear.js";
import { Toast, type ToastMessage } from "./toast/Toast.js";

const none = (): void => {};
const ROWS = Array.from({ length: 20 }, (_, at) => ({ id: `r${at}`, trail: `Trail ${at + 1}` }));
const SHORT: ToastMessage = { text: "Task deleted", action: { label: "Undo", onAction: none } };
const LONG =
  "The tasks weren't saved, since the server didn't answer in time. Try again in a moment.";

const wait = async (ms: number): Promise<void> => new Promise((done) => setTimeout(done, ms));
const frame = async (): Promise<void> =>
  new Promise((done) => {
    requestAnimationFrame(() => setTimeout(done, 0));
  });

interface SceneProps {
  nav?: boolean;
  navStyle?: React.CSSProperties;
  /** The height of a scrolling box around the table, if it has one. */
  box?: number;
  /** The room above the table. */
  above?: number;
  /** The direction of the page's text. */
  dir?: "ltr" | "rtl";
  /** Puts the table in the middle of a wide screen, where the toast is. */
  centred?: boolean;
  message?: ToastMessage | null;
  duration?: number;
  onDismiss?: () => void;
  footer?: DataTableProps<(typeof ROWS)[number]>["footer"];
  rows?: typeof ROWS;
  loading?: boolean;
}

/** A page with a table, a navigation bar and a toast. The bar comes after the table, as in an app. */
function Scene({
  nav = false,
  navStyle = {},
  box,
  above = 16,
  dir = "ltr",
  centred = false,
  message = null,
  duration = 60_000,
  onDismiss = none,
  footer = { wide: "pager", phone: "capsule" },
  rows = ROWS,
  loading = false,
}: SceneProps): React.ReactNode {
  const table = (
    <DataTable
      label="Trails"
      columns={[{ key: "trail", label: "Trail" }]}
      rows={rows}
      rowKey={(row) => row.id}
      loadingLabel="Loading trails"
      empty={{ title: "No trails yet" }}
      footer={footer}
      loading={loading}
      total={200}
      pageSize={20}
    />
  );
  return (
    <div dir={dir}>
      <div
        style={{
          padding: `${above}px 16px 120px`,
          maxInlineSize: 360,
          marginInline: centred ? "auto" : undefined,
        }}
      >
        {box === undefined ? (
          table
        ) : (
          <div data-box="" style={{ blockSize: box, overflowY: "auto" }}>
            {table}
          </div>
        )}
      </div>
      {nav ? (
        <BottomNav
          items={[
            { href: "#home", label: "Home", icon: null },
            { href: "#trails", label: "Trails", icon: null },
          ]}
          current="#trails"
          style={navStyle}
        />
      ) : null}
      <Toast message={message} duration={duration} onDismiss={onDismiss} />
    </div>
  );
}

/** Where the foot of the box around the table is. */
const foot = (): number => boxOf(findIn("[data-box]")).bottom;
const capsule = (): HTMLElement => findIn(".tl-data-table__capsule");
const bar = (): HTMLElement => findIn(".tl-toast__bar");
const boxOf = (element: Element): DOMRect => element.getBoundingClientRect();
/** How far an element's foot is above another place on the screen. */
const above = (place: number, element: Element = capsule()): number =>
  Math.round(place - boxOf(element).bottom);
/** The toast's distance above the screen's foot, without its opening animation. */
const toastAt = (): number =>
  Math.round(window.innerHeight - boxOf(findIn(".tl-toast")).bottom) +
  Math.round(Number.parseFloat(bar().style.marginBlockEnd) || 0);
/** The room between the toast and the capsule: negative while one is over the other. */
const room = (): number => {
  const bottom = window.innerHeight - toastAt();
  const top = bottom - bar().offsetHeight;
  return Math.round(Math.max(boxOf(capsule()).top - bottom, top - boxOf(capsule()).bottom));
};
/** Whether a press at the middle of a button lands on it. */
const pressable = (name: string): boolean => {
  const button = page.getByRole("button", { name }).element();
  const { left, top, width, height } = boxOf(button);
  return button.contains(document.elementFromPoint(left + width / 2, top + height / 2));
};
const scrollPage = async (to: number): Promise<void> => {
  window.scrollTo(0, to);
  await frame();
  await frame();
};
const pageEnd = (): number => document.documentElement.scrollHeight - window.innerHeight;

const noMotion = document.createElement("style");
noMotion.textContent = "*, *::before, *::after { animation: none !important; }";
document.head.append(noMotion);

beforeEach(async () => {
  await page.viewport(390, 800);
  window.scrollTo(0, 0);
});

describe("the capsule and the navigation bar (D-455)", () => {
  it("floats 12px above the bar, on top, then rests below the last row", async () => {
    await render(<Scene nav />);
    const nav = findIn(".tl-bottom-nav");
    expect(boxOf(nav).height).toBeGreaterThan(40);
    expect(above(boxOf(nav).top)).toBe(12);
    expect(pressable("Next page")).toBe(true);
    await scrollPage(pageEnd());
    const last = [...document.querySelectorAll(".tl-data-table__stacked-row")].at(-1)!;
    expect(boxOf(capsule()).top).toBeGreaterThanOrEqual(boxOf(last).bottom);
    expect(above(boxOf(nav).top)).toBeGreaterThanOrEqual(12);
  });

  it("is there from the first paint", () => {
    const host = document.createElement("div");
    document.body.append(host);
    const root = createRoot(host);
    flushSync(() => root.render(<Scene nav />));
    const first = above(boxOf(findIn(".tl-bottom-nav")).top);
    root.unmount();
    host.remove();
    expect(first).toBe(12);
  });

  it.skipIf(!isChromium)("clears a phone's safe area too", async () => {
    await render(<Scene nav />);
    const before = boxOf(findIn(".tl-bottom-nav")).height;
    await setSafeArea({ bottom: 34 });
    await vi.waitFor(
      () => expect(Math.round(boxOf(findIn(".tl-bottom-nav")).height - before)).toBe(34),
      SLOW,
    );
    await vi.waitFor(() => expect(above(boxOf(findIn(".tl-bottom-nav")).top)).toBe(12), SLOW);
  });

  // A hidden bar is a wide screen's (D-485).
  it.skipIf(!isChromium).each([
    { bar: "no bar", nav: false, dir: "ltr" },
    { bar: "no bar", nav: false, dir: "rtl" },
    { bar: "a hidden bar", nav: true, dir: "ltr" },
    { bar: "a hidden bar", nav: true, dir: "rtl" },
  ] as const)(
    "floats 12px above the safe area with $bar, and a toast 8px above that, in $dir text",
    async ({ nav, dir }) => {
      await page.viewport(844, 390);
      await setSafeArea({ bottom: 21, left: 59, right: 59 });
      const screen = await render(<Scene nav={nav} dir={dir} centred />);
      await expect.poll(() => above(window.innerHeight)).toBe(12 + 21);
      await screen.rerender(<Scene nav={nav} dir={dir} centred message={SHORT} />);
      expect(room()).toBe(8);
      expect(above(window.innerHeight)).toBe(12 + 21);
    },
  );

  it.skipIf(!isChromium).each(["ltr", "rtl"] as const)(
    "keeps its place as the screen turns and the bar goes, in %s text",
    async (dir) => {
      await setSafeArea({ bottom: 34 });
      await render(<Scene nav dir={dir} />);
      await expect.poll(() => above(boxOf(findIn(".tl-bottom-nav")).top)).toBe(12);
      await page.viewport(844, 390);
      await setSafeArea({ bottom: 21 });
      await expect.poll(() => above(window.innerHeight)).toBe(12 + 21);
      await page.viewport(390, 800);
      await setSafeArea({ bottom: 34 });
      await expect.poll(() => above(boxOf(findIn(".tl-bottom-nav")).top)).toBe(12);
    },
  );

  it.skipIf(!isChromium).each(["ltr", "rtl"] as const)(
    "in its own box, rises only by what the safe area covers of that box's foot, in %s text",
    async (dir) => {
      await setSafeArea({ bottom: 34 });
      const screen = await render(<Scene box={400} dir={dir} />);
      // Well above it.
      await expect.poll(() => above(foot())).toBe(12);
      // Something loads above it: its last 14px are in the safe area.
      const start = 800 - 400 - 20;
      await screen.rerender(<Scene box={400} dir={dir} above={start} />);
      expect(foot()).toBe(780);
      await expect.poll(() => above(foot())).toBe(12 + 14);
      // A scroll takes it clear.
      await scrollPage(50);
      await expect.poll(() => above(foot())).toBe(12);
    },
  );

  it("keeps 12px above its own scrolling box's foot when the bar isn't over it", async () => {
    await render(<Scene nav box={400} />);
    const box = findIn("[data-box]");
    expect(boxOf(box).bottom).toBeLessThan(boxOf(findIn(".tl-bottom-nav")).top);
    expect(above(boxOf(box).bottom)).toBe(12);
    box.scrollTop = 200;
    await frame();
    expect(above(boxOf(box).bottom)).toBe(12);
  });

  it("keeps 12px above the bar while its box runs behind it, and lets go as the box comes clear", async () => {
    await render(<Scene nav box={500} above={280} />);
    const nav = findIn(".tl-bottom-nav");
    const box = findIn("[data-box]");
    expect(boxOf(box).bottom).toBeGreaterThan(boxOf(nav).top);
    expect(above(boxOf(nav).top)).toBe(12);
    expect(pressable("Next page")).toBe(true);
    await scrollPage(pageEnd());
    expect(boxOf(box).bottom).toBeLessThan(boxOf(nav).top);
    await vi.waitFor(() => expect(above(boxOf(box).bottom)).toBe(12), SLOW);
  });

  it("follows the bar as it comes, grows, hides on a wide screen and goes", async () => {
    const screen = await render(<Scene />);
    expect(above(window.innerHeight)).toBe(12);
    await screen.rerender(<Scene nav />);
    expect(above(boxOf(findIn(".tl-bottom-nav")).top)).toBe(12);
    await screen.rerender(<Scene nav navStyle={{ blockSize: 120 }} />);
    await vi.waitFor(() => expect(above(window.innerHeight)).toBe(132), SLOW);
    await page.viewport(800, 800);
    expect(boxOf(findIn(".tl-bottom-nav")).height).toBe(0);
    await vi.waitFor(() => expect(above(window.innerHeight)).toBe(12), SLOW);
    await page.viewport(390, 800);
    await vi.waitFor(() => expect(above(window.innerHeight)).toBe(132), SLOW);
    await screen.rerender(<Scene />);
    expect(above(window.innerHeight)).toBe(12);
  });
});

/** A place on the screen, by its top and bottom. */
const at = (top: number, bottom: number) => ({ top, bottom, left: 0, right: 100 });

/**
 * Sends a touch event as the browser would: desktop WebKit can't make a real one.
 *
 * @param target - What the finger came down on.
 * @param name - The event.
 * @param finger - Which finger it's about.
 * @param down - The fingers on the screen once it has happened.
 */
const touch = (target: Element, name: string, finger = 1, down: number[] = []): void => {
  const event = new Event(name, { bubbles: true });
  Object.defineProperty(event, "changedTouches", { value: [{ identifier: finger }] });
  Object.defineProperty(event, "touches", { value: down.map((identifier) => ({ identifier })) });
  target.dispatchEvent(event);
};

describe("a toast and the capsule (D-456, D-458)", () => {
  describe.each([
    ["with the bar", true],
    ["without the bar", false],
  ])("%s", (_, nav) => {
    it.each([
      ["a short message with an action", SHORT],
      ["a short message", { text: "Nothing changed" }],
      ["a long message with an action", { ...SHORT, text: LONG }],
    ])("are 8px apart or more wherever the toast shows: %s", async (_name, message) => {
      const screen = await render(<Scene nav={nav} />);
      for (const share of [0, 0.5, 0.9, 1]) {
        // oxlint-disable-next-line no-await-in-loop -- one place after another
        await scrollPage(pageEnd() * share);
        const place = boxOf(capsule()).top;
        // oxlint-disable-next-line no-await-in-loop -- as above
        await screen.rerender(<Scene nav={nav} message={message} />);
        expect(room(), `at ${share} of the page`).toBeGreaterThanOrEqual(8);
        expect(pressable("Next page")).toBe(true);
        // The capsule gives way to nothing.
        expect(boxOf(capsule()).top).toBe(place);
        // oxlint-disable-next-line no-await-in-loop -- as above
        await screen.rerender(<Scene nav={nav} />);
      }
    });
  });

  it("stays in its usual place with no capsule near, an app's own offset included", async () => {
    const screen = await render(<Scene nav footer="pager" message={SHORT} />);
    expect(toastAt()).toBe(96);
    await screen.unmount();
    // A capsule in a box higher up the screen.
    const high = await render(<Scene nav box={400} message={SHORT} />);
    expect(toastAt()).toBe(96);
    await high.unmount();
    document.documentElement.style.setProperty("--tl-toast-offset", "300px");
    try {
      await render(<Scene nav message={SHORT} />);
      expect(toastAt()).toBe(300);
    } finally {
      document.documentElement.style.removeProperty("--tl-toast-offset");
    }
  });

  it("only ever moves up while people scroll, and is back in place the next time it opens", async () => {
    const screen = await render(<Scene nav message={SHORT} />);
    const places = [toastAt()];
    const end = pageEnd();
    for (const share of [0.5, 0.9, 0.95, 1, 0.95, 0.9, 0.5, 0]) {
      // oxlint-disable-next-line no-await-in-loop -- one scroll after another
      await scrollPage(end * share);
      expect(room()).toBeGreaterThanOrEqual(8);
      places.push(toastAt());
    }
    expect(places).toEqual(places.toSorted((one, other) => one - other));
    // At rest, the capsule is higher than when it floats: the toast had to move.
    expect(places.at(-1)).toBeGreaterThan(places[0]!);
    await screen.rerender(<Scene nav footer="scroll" message={null} />);
    await screen.rerender(<Scene nav footer="scroll" message={SHORT} />);
    expect(toastAt()).toBe(96);
  });

  it("moves up when the capsule comes back after a reload, and stays there when it goes", async () => {
    const screen = await render(<Scene nav rows={[]} loading message={SHORT} />);
    expect(document.querySelector(".tl-data-table__capsule")).toBeNull();
    expect(toastAt()).toBe(96);
    await screen.rerender(<Scene nav message={SHORT} />);
    expect(room()).toBe(8);
    const raised = toastAt();
    await screen.rerender(<Scene nav rows={[]} loading message={SHORT} />);
    await frame();
    expect(toastAt()).toBe(raised);
  });

  it("keeps its place when another message replaces its own (D-459)", async () => {
    const screen = await render(<Scene nav message={SHORT} />);
    const raised = toastAt();
    expect(raised).toBeGreaterThan(96);
    await screen.rerender(<Scene nav footer="scroll" message={{ text: "Task restored" }} />);
    expect(toastAt()).toBe(raised);
  });

  it("keeps its focus and its countdown when it moves", async () => {
    const dismissed = vi.fn<() => void>();
    const props = { nav: true, message: SHORT, onDismiss: dismissed, duration: 1500 };
    const screen = await render(<Scene {...props} footer="scroll" />);
    const undo = page.getByRole("button", { name: "Undo" }).element();
    if (!(undo instanceof HTMLElement)) {
      throw new Error("no Undo");
    }
    undo.focus();
    await screen.rerender(<Scene {...props} />);
    expect(room()).toBe(8);
    expect(document.activeElement).toBe(undo);
    // Focus holds the countdown; without it, the time that was left runs out, not a new one.
    undo.blur();
    const from = performance.now();
    await vi.waitFor(() => expect(dismissed).toHaveBeenCalledOnce(), SLOW);
    expect(performance.now() - from).toBeLessThan(2500);
  });

  it("stays put with no room left above (D-459)", () => {
    expect(riseOf(at(700, 750), [at(680, 730)])).toBe(78);
    expect(riseOf(at(60, 110), [at(40, 90)])).toBe(0);
    // Clear by 8px, or beside each other, it needn't move; clear of one, it mustn't land on another.
    expect(riseOf(at(700, 750), [at(758, 800)])).toBe(0);
    expect(riseOf(at(700, 750), [{ ...at(680, 730), left: 200, right: 300 }])).toBe(0);
    expect(riseOf(at(700, 750), [at(610, 660), at(720, 770)])).toBe(148);
  });
});

describe("a toast under a finger or the mouse (D-458)", () => {
  // A finger never hovers, and the emulated iPhone has no mouse.
  it.skipIf(!isChromium)("waits for the mouse to leave", async () => {
    const screen = await render(<Scene nav footer="scroll" message={SHORT} />);
    await userEvent.hover(bar());
    await screen.rerender(<Scene nav message={SHORT} />);
    await frame();
    expect(toastAt()).toBe(96);
    await userEvent.unhover(bar());
    await vi.waitFor(() => expect(room()).toBe(8), SLOW);
  });

  it.skipIf(!isChromium)("waits for a mouse press that slid off it to end", async () => {
    const screen = await render(<Scene nav footer="scroll" message={SHORT} />);
    const { left, top } = boxOf(bar());
    await commands.moveMouse(left + 20, top + 20);
    await commands.pressMouse();
    await commands.glideMouse(left + 20, 100);
    await screen.rerender(<Scene nav message={SHORT} />);
    await wait(100);
    expect(toastAt()).toBe(96);
    await commands.liftMouse();
    await vi.waitFor(() => expect(room()).toBe(8), SLOW);
  });

  it.each(["touchend", "touchcancel"])("waits for a finger to lift: %s", async (end) => {
    const screen = await render(<Scene nav footer="scroll" message={SHORT} />);
    const undo = page.getByRole("button", { name: "Undo" }).element();
    touch(undo, "touchstart", 1, [1]);
    // A finger that scrolls the page sends no more pointer events, but it's still there.
    undo.dispatchEvent(new PointerEvent("pointercancel", { bubbles: true, pointerType: "touch" }));
    undo.dispatchEvent(new PointerEvent("pointerleave", { pointerType: "touch" }));
    await screen.rerender(<Scene nav message={SHORT} />);
    await scrollPage(40);
    expect(toastAt()).toBe(96);
    // Another message under the finger changes nothing, and takes the button it's on away.
    await screen.rerender(<Scene nav message={{ text: "Task restored" }} />);
    await scrollPage(80);
    expect(toastAt()).toBe(96);
    touch(undo, end);
    await frame();
    // Its click is still to come.
    expect(toastAt()).toBe(96);
    await vi.waitFor(() => expect(room()).toBe(8), SLOW);
  });

  it("hears a finger lift from an icon that has gone meanwhile", async () => {
    const action = { label: <svg data-icon-in-toast="" width="20" height="20" />, onAction: none };
    const screen = await render(
      <Scene nav footer="scroll" message={{ text: "Task deleted", action }} />,
    );
    const icon = document.querySelector("[data-icon-in-toast]")!;
    touch(icon, "touchstart", 1, [1]);
    await screen.rerender(<Scene nav message={{ text: "Task restored" }} />);
    expect(icon.isConnected).toBe(false);
    expect(toastAt()).toBe(96);
    touch(icon, "touchend");
    await vi.waitFor(() => expect(room()).toBe(8), SLOW);
  });

  it("waits for the last of two fingers", async () => {
    const screen = await render(<Scene nav footer="scroll" message={SHORT} />);
    const undo = page.getByRole("button", { name: "Undo" }).element();
    const text = findIn(".tl-toast__text");
    touch(undo, "touchstart", 1, [1]);
    touch(text, "touchstart", 2, [1, 2]);
    await screen.rerender(<Scene nav message={SHORT} />);
    touch(undo, "touchend", 1, [2]);
    // Longer than the wait for a click.
    await wait(450);
    expect(toastAt()).toBe(96);
    touch(text, "touchend", 2);
    await vi.waitFor(() => expect(room()).toBe(8), SLOW);
  });

  it("starts its wait again when a finger comes back before the click", async () => {
    const screen = await render(<Scene nav footer="scroll" message={SHORT} />);
    const undo = page.getByRole("button", { name: "Undo" }).element();
    for (const finger of [1, 2, 3]) {
      touch(undo, "touchstart", finger, [finger]);
      touch(undo, "touchend", finger);
    }
    touch(undo, "touchstart", 4, [4]);
    await screen.rerender(<Scene nav message={SHORT} />);
    await wait(450);
    expect(toastAt()).toBe(96);
    touch(undo, "touchend", 4);
    await vi.waitFor(() => expect(room()).toBe(8), SLOW);
  });

  it("isn't held by a finger whose lift it never heard, once another comes", async () => {
    const screen = await render(<Scene nav footer="scroll" message={SHORT} />);
    const undo = page.getByRole("button", { name: "Undo" }).element();
    touch(undo, "touchstart", 1, [1]);
    // Finger 1 is no longer among those on the screen.
    touch(undo, "touchstart", 2, [2]);
    touch(undo, "touchend", 2);
    await screen.rerender(<Scene nav message={SHORT} />);
    await vi.waitFor(() => expect(room()).toBe(8), SLOW);
  });

  it("isn't held by a right-click, whose menu can hide its release", async () => {
    const screen = await render(<Scene nav footer="scroll" message={SHORT} />);
    bar().dispatchEvent(new PointerEvent("pointerdown", { pointerType: "mouse", button: 2 }));
    await screen.rerender(<Scene nav message={SHORT} />);
    expect(room()).toBe(8);
  });

  it.skipIf(!holdsTouch)("lets a held finger's tap land on the action it was on", async () => {
    await setTouch(true);
    const undone = vi.fn<() => void>();
    const message = { text: "Task deleted", action: { label: "Undo", onAction: undone } };
    const screen = await render(<Scene nav footer="scroll" message={message} />);
    const { left, top, width, height } = boxOf(
      page.getByRole("button", { name: "Undo" }).element(),
    );
    const tap = commands.touch(left + width / 2, top + height / 2, 400);
    await wait(150);
    await screen.rerender(<Scene nav message={message} />);
    await frame();
    expect(toastAt()).toBe(96);
    await tap;
    await vi.waitFor(() => expect(undone).toHaveBeenCalledOnce(), SLOW);
  });
});
