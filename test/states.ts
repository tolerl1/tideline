// Browser helpers for component tests: force CSS states, read what's actually painted.
import { cdp, commands } from "vitest/browser";
import { contrast, type Rgb } from "./color.js";
import { isChromium } from "./emulate.js";

/** A CSS state a test can put an element in. */
export type ForcedState = "hover" | "active" | "focus" | "focus-visible";

interface DomNode {
  nodeId: number;
  attributes?: string[];
  children?: DomNode[];
  contentDocument?: DomNode;
}

/** For `vi.waitFor`: a busy CI machine can take far longer than its usual second. */
export const SLOW = { timeout: 5000 };

let probes = 0;

/** Finds the DevTools node for an element, looking inside the test's iframe too. */
async function nodeIdOf(element: Element): Promise<number> {
  probes += 1;
  const marker = `probe-${probes}`;
  element.setAttribute("data-tl-probe", marker);
  const { root } = (await cdp().send("DOM.getDocument", { depth: -1, pierce: true })) as {
    root: DomNode;
  };
  const stack: DomNode[] = [root];
  while (stack.length > 0) {
    const node = stack.pop();
    if (node === undefined) {
      break;
    }
    const attributes = node.attributes ?? [];
    const index = attributes.indexOf("data-tl-probe");
    if (index !== -1 && attributes[index + 1] === marker) {
      element.removeAttribute("data-tl-probe");
      return node.nodeId;
    }
    stack.push(...(node.children ?? []), ...(node.contentDocument ? [node.contentDocument] : []));
  }
  throw new Error("element not found in the DevTools tree");
}

/** Undoes the last real interaction, outside Chromium. */
let undo: (() => Promise<void>) | undefined;

/**
 * Puts an element in CSS states with the real mouse and real focus, for engines that can't force
 * them. Letting go away from the element means it's never clicked.
 */
async function interact(element: Element, states: readonly ForcedState[]): Promise<void> {
  await undo?.();
  undo = undefined;
  if (states.length === 0) {
    return;
  }
  const focused = document.activeElement;
  const focus = states.includes("focus") || states.includes("focus-visible");
  const hover = states.includes("hover") || states.includes("active");
  undo = async () => {
    // Letting go without a press would count as a click outside, which closes a menu.
    if (states.includes("active")) {
      await commands.releaseMouse();
    } else if (hover) {
      await parkPointer();
    }
    if (document.activeElement !== focused) {
      if (document.activeElement instanceof HTMLElement) {
        document.activeElement.blur();
      }
      if (focused instanceof HTMLElement && focused !== document.body) {
        focused.focus({ preventScroll: true });
      }
    }
  };
  if (focus && element instanceof HTMLElement) {
    element.focus({ focusVisible: true });
  }
  if (hover) {
    element.scrollIntoView({ block: "nearest", inline: "nearest" });
    const { left, top, width, height } = element.getBoundingClientRect();
    await commands.moveMouse(left + width / 2, top + height / 2);
  }
  if (states.includes("active")) {
    await commands.pressMouse();
  }
  // A part that ignores the pointer, such as a disabled button, can't be hovered or pressed.
  const ignored = getComputedStyle(element).pointerEvents === "none";
  const missed = states.filter(
    (state) => !element.matches(`:${state}`) && !(ignored && /hover|active/.test(state)),
  );
  if (missed.length > 0) {
    throw new Error(`the element isn't in these states: ${missed.join(", ")}`);
  }
}

/**
 * Forces CSS states (such as `:hover`) on an element, the way DevTools does, or
 * with real input in WebKit. Read the element
 * before forcing states on another one: each call can clear states forced earlier.
 *
 * @param element - The element.
 * @param states - The states to force; an empty list clears them.
 */
export async function forceStates(element: Element, states: readonly ForcedState[]): Promise<void> {
  if (!isChromium) {
    await interact(element, states);
    return;
  }
  // Enable the agents before looking the node up: enabling resets DevTools' node ids, and so
  // does every DOM.getDocument, so only the most recently forced element keeps its state.
  await cdp().send("DOM.enable");
  await cdp().send("CSS.enable");
  const nodeId = await nodeIdOf(element);
  await cdp().send("CSS.forcePseudoState", {
    nodeId,
    forcedPseudoClasses: [...states],
  });
}

let canvas: CanvasRenderingContext2D | null | undefined;

/**
 * Paints colors over each other on a 1×1 canvas and reads back the result.
 *
 * @param colors - CSS colors, bottom first.
 * @returns The painted color.
 */
export function composite(colors: readonly string[]): Rgb {
  canvas ??= document.createElement("canvas").getContext("2d", { willReadFrequently: true });
  if (canvas === null) {
    throw new Error("no 2D canvas");
  }
  canvas.clearRect(0, 0, 1, 1);
  for (const color of colors) {
    canvas.fillStyle = color;
    canvas.fillRect(0, 0, 1, 1);
  }
  const [r = 0, g = 0, b = 0] = canvas.getImageData(0, 0, 1, 1).data;
  return [r, g, b];
}

/**
 * The color actually behind an element's text: its own background composited over every
 * ancestor's, down to the page.
 *
 * @param element - The element.
 * @returns The painted background.
 */
export function paintedBackground(element: Element): Rgb {
  const layers: string[] = [];
  for (let node: Element | null = element; node !== null; node = node.parentElement) {
    layers.unshift(getComputedStyle(node).backgroundColor);
  }
  return composite(["#ffffff", ...layers]);
}

/**
 * An element's text color, composited over its painted background (so translucent text counts).
 *
 * @param element - The element.
 * @returns The painted text color.
 */
export function paintedText(element: Element): Rgb {
  const background = paintedBackground(element);
  return composite([`rgb(${background.join(" ")})`, getComputedStyle(element).color]);
}

/**
 * The contrast between an element's text and the background it's painted on.
 *
 * @param element - The element.
 * @returns The WCAG contrast ratio.
 */
export function textContrast(element: Element): number {
  return contrast(paintedText(element), paintedBackground(element));
}

/**
 * Parses a computed `rgb()`/`rgba()`/`color()` value by painting it.
 *
 * @param color - Any CSS color.
 * @returns The color as 8-bit sRGB.
 */
export function paint(color: string): Rgb {
  return composite([color]);
}

/**
 * Moves the real mouse pointer to the page's corner, away from what it was on. Every test starts
 * this way already (see `browser-setup.ts`).
 */
export async function parkPointer(): Promise<void> {
  if (!isChromium) {
    await commands.moveMouse(0, 0);
    return;
  }
  await cdp().send("Input.dispatchMouseEvent", { type: "mouseMoved", x: 0, y: 0 });
}

/**
 * Runs async steps one after another. Forced states can't overlap (each call can clear the last
 * element's), so state checks must never run in parallel.
 *
 * @param items - The inputs, in order.
 * @param step - The async step for one input.
 * @returns Each step's result, in order.
 */
export async function sequentially<T, R>(
  items: readonly T[],
  step: (item: T) => Promise<R>,
): Promise<R[]> {
  const results: R[] = [];
  for (const item of items) {
    // oxlint-disable-next-line no-await-in-loop -- forced states can't overlap; see above
    results.push(await step(item));
  }
  return results;
}

/**
 * Reads an element while CSS states are forced on it, then clears them.
 *
 * @param element - The element.
 * @param states - The states to force.
 * @param read - What to read while they're forced.
 * @returns What `read` returned.
 */
export async function whileForced<R>(
  element: Element,
  states: readonly ForcedState[],
  read: () => R,
): Promise<R> {
  await forceStates(element, states);
  try {
    return read();
  } finally {
    await forceStates(element, []);
  }
}
