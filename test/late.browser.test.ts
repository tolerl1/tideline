// Only in a late run: what the run makes late does come late, or it would check nothing. The draws
// React puts off and the scroll to a focused control are checked through the page they change.
import { createElement, startTransition, useState, type ReactNode } from "react";
import { page, userEvent } from "vitest/browser";
import { render } from "vitest-browser-react";
import { afterEach, expect, it } from "vitest";
import { findIn } from "./find.js";
import { LATE } from "./late.js";

const added: Element[] = [];
afterEach(() => {
  for (const element of added.splice(0)) {
    element.remove();
  }
});

/** Adds an element to the page for one test. */
function add<K extends keyof HTMLElementTagNameMap>(tag: K): HTMLElementTagNameMap[K] {
  const element = document.createElement(tag);
  document.body.append(element);
  added.push(element);
  return element;
}

/** A box that scrolls, with a button far down it. */
function addScroller(): { box: HTMLElement; button: HTMLElement } {
  const box = add("div");
  box.style.cssText = "block-size: 100px; overflow: auto";
  box.innerHTML = '<div style="block-size: 1000px"></div><button type="button">Far</button>';
  return { box, button: findIn("button", box) };
}

type Arrival = (arrived: (what?: unknown) => void) => void | Promise<void>;
const kinds: Array<[kind: string, start: Arrival]> = [
  [
    "a scroll",
    (arrived) => {
      const { box } = addScroller();
      box.addEventListener("scroll", arrived);
      box.scrollTop = 50;
    },
  ],
  [
    "a resize",
    (arrived) => {
      window.addEventListener("resize", arrived, { once: true });
      return page.viewport(500, 500);
    },
  ],
  [
    "a media change",
    (arrived) => {
      window.matchMedia("(width: 510px)").addEventListener("change", arrived, { once: true });
      return page.viewport(510, 500);
    },
  ],
  [
    "a popover's toggle",
    (arrived) => {
      const popover = add("div");
      popover.popover = "auto";
      popover.addEventListener("toggle", arrived);
      popover.showPopover();
    },
  ],
  [
    "a dialog's close",
    (arrived) => {
      const dialog = add("dialog");
      dialog.addEventListener("close", arrived);
      dialog.showModal();
      dialog.close();
    },
  ],
  [
    "an animation frame",
    (arrived) => {
      requestAnimationFrame(arrived);
    },
  ],
  ["a size", (arrived) => new ResizeObserver(arrived).observe(add("div"))],
  ["a view", (arrived) => new IntersectionObserver(arrived).observe(add("div"))],
];

it.each(kinds)("%s comes late", async (_, start) => {
  const began = performance.now();
  let late = -1;
  await start((what) => {
    // An event says when it happened, so the time it took to cause it, as to resize, doesn't count.
    late = performance.now() - (what instanceof Event ? what.timeStamp : began);
  });
  await expect.poll(() => late).toBeGreaterThanOrEqual(0);
  expect(late).toBeGreaterThanOrEqual(LATE - 1);
});

/** Counts clicks, in a draw React may put off. */
function Counter(): ReactNode {
  const [count, setCount] = useState(0);
  const add1 = (): void => startTransition(() => setCount((now) => now + 1));
  return createElement("button", { type: "button", onClick: add1 }, `Count ${count}`);
}

it("a draw React puts off comes late", async () => {
  await render(createElement(Counter));
  const button = findIn("button");
  button.click();
  const began = performance.now();
  await expect.poll(() => button.textContent).toBe("Count 1");
  expect(performance.now() - began).toBeGreaterThanOrEqual(LATE - 1);
});

it.each([
  ["focus()", async (button: HTMLElement) => button.focus()],
  ["Tab", async () => userEvent.keyboard("{Tab}")],
])("the scroll to a control that takes focus by %s comes late", async (_, move) => {
  const { box, button } = addScroller();
  // Before the box, so Tab goes to the button next. The box itself could take focus too.
  box.tabIndex = -1;
  const before = add("button");
  box.before(before);
  before.focus();
  await move(button);
  expect(document.activeElement).toBe(button);
  expect(box.scrollTop).toBe(0);
  await expect.poll(() => box.scrollTop).toBeGreaterThan(0);
});
