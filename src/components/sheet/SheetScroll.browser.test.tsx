// How every sheet scrolls (D-604 to D-611): its title and buttons stay in view, the rest scrolls between
// them, a focused control stops clear of them, and they let go when a window is too short for them.
import "../../tokens.css";
import "../../components.css";
import { page, userEvent } from "vitest/browser";
import { render } from "vitest-browser-react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { resolveToken } from "../../../test/color.js";
import { isChromium, setSafeArea } from "../../../test/emulate.js";
import { findIn } from "../../../test/find.js";
import { setForcedColors } from "../../../test/forced-colors.js";
import { TABS } from "../../../test/nav-fixtures.js";
import { actionsGap, footTop, headBottom } from "../../../test/sheet-gap.js";
import { paint } from "../../../test/states.js";
import { PALETTES, THEMES } from "../../tokens/palettes.js";
import { Button } from "../button/Button.js";
import { Field } from "../field/Field.js";
import { Input } from "../field/Input.js";
import { BottomNav } from "../nav/BottomNav.js";
import { PickerSheet } from "./PickerSheet.js";
import { Sheet } from "./Sheet.js";

const root = document.documentElement;
const none = (): void => {};
/** Enough pages to fill the More sheet. */
const MANY_GROUPS = [
  {
    items: Array.from({ length: 16 }, (_, at) => ({
      href: `#page-${at}`,
      label: `Page ${at + 1}`,
    })),
  },
];

// Read final places, not ones partway through an animation.
const noMotion = document.createElement("style");
noMotion.textContent = "*, *::before, *::after { animation: none !important; }";

beforeEach(async () => {
  document.head.append(noMotion);
  await page.viewport(390, 664);
});

afterEach(async () => {
  noMotion.remove();
  root.removeAttribute("data-palette");
  root.removeAttribute("data-theme");
  root.style.fontSize = "";
  root.dir = "";
  if (isChromium) {
    await setForcedColors(false);
  }
  await setSafeArea({});
});

const KINDS = ["plain", "confirmation", "picker", "drawer"] as const;
type Kind = (typeof KINDS)[number];

const BUTTONS = (
  <>
    <Button variant="outline" size="lg">
      Cancel
    </Button>
    <Button variant="accent" size="lg">
      Save
    </Button>
  </>
);

/** One of the sheets, open, with as many full-width fields (or chips) as asked. */
function Example({
  kind,
  count,
  open = true,
  actions = BUTTONS,
  text = false,
}: {
  kind: Kind;
  count: number;
  open?: boolean;
  actions?: React.ReactNode;
  text?: boolean;
}): React.ReactNode {
  const words = { title: "Edit event", description: "Everyone who signed up sees the changes." };
  if (kind === "picker") {
    return (
      <PickerSheet
        {...words}
        open={open}
        onClose={none}
        legend="Album"
        options={Array.from({ length: count * 3 }, (_, at) => ({
          value: `${at}`,
          label: `Album ${at + 1}`,
        }))}
        onApply={none}
        value="0"
      >
        <Field label="Note">
          <Input />
        </Field>
      </PickerSheet>
    );
  }
  return (
    <Sheet
      {...words}
      open={open}
      onClose={none}
      actions={actions}
      placement={kind === "drawer" ? "end" : "auto"}
      {...(kind === "confirmation" ? { role: "alertdialog" } : {})}
    >
      {text ? (
        Array.from({ length: count }, (_, at) => <p key={at}>Line {at + 1}</p>)
      ) : (
        <div style={{ display: "grid", gap: "var(--space-5)" }}>
          {Array.from({ length: count }, (_, at) => (
            <Field key={at} label={`Field ${at + 1}`}>
              <Input />
            </Field>
          ))}
        </div>
      )}
    </Sheet>
  );
}

const dialog = (): HTMLElement => findIn("dialog[open]");
const title = (): HTMLElement => findIn(".tl-sheet__title", dialog());
const body = (): HTMLElement => findIn(".tl-sheet__body", dialog());
const foot = (): HTMLElement => findIn(".tl-sheet__actions", dialog());
/** What stays at the top: the title, with a drawer's ×. */
const head = (): HTMLElement => dialog().querySelector<HTMLElement>(".tl-sheet__header") ?? title();
const buttons = (): HTMLElement[] => [...foot().querySelectorAll<HTMLElement>("button")];
const close = (): HTMLElement[] => [
  ...dialog().querySelectorAll<HTMLElement>(".tl-sheet__header button"),
];

/** Where a part's own content is, inside its padding, whoever's the padding is. */
function inner(part: Element): { top: number; bottom: number; left: number; right: number } {
  const box = part.getBoundingClientRect();
  const style = getComputedStyle(part);
  return {
    top: box.top + parseFloat(style.paddingTop),
    bottom: box.bottom - parseFloat(style.paddingBottom),
    left: box.left + parseFloat(style.paddingLeft),
    right: box.right - parseFloat(style.paddingRight),
  };
}

/** Whether a part is wholly inside the sheet, with nothing over its middle. */
function shows(part: HTMLElement): boolean {
  const box = inner(part);
  const panel = dialog().getBoundingClientRect();
  const on = document.elementFromPoint(
    box.left + Math.min(20, (box.right - box.left) / 2),
    (box.top + box.bottom) / 2,
  );
  return (
    box.top >= Math.max(0, panel.top) &&
    box.bottom <= Math.min(window.innerHeight, panel.bottom) &&
    on !== null &&
    part.contains(on)
  );
}

const scrollEnd = (): number => dialog().scrollHeight - dialog().clientHeight;

/** The names of the pinned parts that don't show. */
const hidden = (): string[] =>
  [title(), ...close(), ...buttons()]
    .filter((part) => !shows(part))
    .map((part) => part.textContent || "×");

/** How tall the fill under the title is. */
const titleGap = (): number => headBottom(head()) - head().getBoundingClientRect().bottom;

describe.each(KINDS)("a long %s sheet", (kind) => {
  it("keeps 12px of fill under its title once it's scrolled, which grows with the scroll (AC-17)", async () => {
    await render(<Example kind={kind} count={20} />);
    const description = findIn(".tl-sheet__description", dialog());
    const places = (): number[] =>
      [title(), description, body()].map((part) => part.getBoundingClientRect().top);
    // At the top it covers nothing: the description is 4px down.
    const atTop = places();
    expect(titleGap()).toBe(0);
    expect(places()[1]).toBeCloseTo(head().getBoundingClientRect().bottom + 4, 0);
    // Never taller than the scroll is far, so it comes in without a jump, and goes the same way.
    for (const [to, tall] of [
      [1, 1],
      [5, 5],
      [11, 11],
      [12, 12],
      [13, 12],
      [200, 12],
      [scrollEnd(), 12],
      [6, 6],
      [0, 0],
    ] as const) {
      dialog().scrollTop = to;
      // oxlint-disable-next-line no-await-in-loop -- one place at a time
      await expect.poll(titleGap, { message: `scrolled ${to}px` }).toBeCloseTo(tall, 0);
    }
    expect(places()).toEqual(atTop);
    // It covers what's behind it, out to the sheet's edges.
    dialog().scrollTop = 200;
    await expect.poll(titleGap).toBeCloseTo(12, 0);
    const bottom = headBottom(head());
    const middle = body().getBoundingClientRect().left + 20;
    expect(head().contains(document.elementFromPoint(middle, bottom - 2))).toBe(true);
    expect(head().contains(document.elementFromPoint(middle, bottom + 2))).toBe(false);
    const fill = getComputedStyle(head(), "::after");
    expect(parseFloat(fill.width)).toBeCloseTo(dialog().clientWidth, 0);
    expect(paint(fill.backgroundColor)).toEqual(paint(getComputedStyle(head()).backgroundColor));
  });

  it.each([
    [390, 664],
    [1280, 800],
  ])(
    "at %i by %i keeps its title and buttons in view while the rest scrolls (AC-1)",
    async (width, height) => {
      await page.viewport(width, height);
      await render(<Example kind={kind} count={20} />);
      const description = findIn(".tl-sheet__description", dialog());
      const places = (): number[] => [title(), ...buttons()].map((part) => inner(part).top);
      const before = places();
      const descriptionAt = description.getBoundingClientRect().top;
      expect(scrollEnd()).toBeGreaterThan(300);
      for (const share of [0, 0.5, 1]) {
        const to = Math.floor(scrollEnd() * share);
        dialog().scrollTop = to;
        expect({ hidden: hidden(), places: places() }).toEqual({ hidden: [], places: before });
        expect(description.getBoundingClientRect().top).toBeCloseTo(descriptionAt - to, 0);
      }
      // The end shows all of the content, as far above the buttons as in a short sheet.
      dialog().scrollTop = scrollEnd() + 100;
      const gap = Math.min(...buttons().map((button) => button.getBoundingClientRect().top));
      expect(gap - body().getBoundingClientRect().bottom).toBeCloseTo(20, 0);
    },
  );

  it("opens at its top, also when it's opened again (AC-10)", async () => {
    const { rerender } = await render(<Example kind={kind} count={20} open={false} />);
    await rerender(<Example kind={kind} count={20} />);
    expect(dialog().scrollTop).toBe(0);
    dialog().scrollTop = 200;
    await expect.poll(() => dialog().scrollTop).toBe(200);
    await rerender(<Example kind={kind} count={20} open={false} />);
    await rerender(<Example kind={kind} count={20} />);
    await expect.poll(() => dialog().scrollTop).toBe(0);
    // Nothing moves it a moment later either.
    await new Promise((resolve) => setTimeout(resolve, 200));
    expect(dialog().scrollTop).toBe(0);
  });

  it("doesn't scroll when focus moves to its title, its × or a button (AC-10)", async () => {
    await render(<Example kind={kind} count={20} />);
    for (const part of [title(), ...close(), ...buttons()]) {
      dialog().scrollTop = 200;
      // oxlint-disable-next-line no-await-in-loop -- one part at a time
      await expect.poll(() => dialog().scrollTop).toBe(200);
      part.focus();
      expect(document.activeElement).toBe(part);
      // oxlint-disable-next-line no-await-in-loop -- WebKit scrolls a moment after the focus
      await new Promise((resolve) => setTimeout(resolve, 150));
      expect(dialog().scrollTop).toBe(200);
    }
  });

  it("scrolls with the arrow and Page keys from its title and from a button (AC-11)", async () => {
    await render(<Example kind={kind} count={30} text />);
    for (const part of [title(), buttons()[0]]) {
      dialog().scrollTop = 0;
      part?.focus();
      // oxlint-disable-next-line no-await-in-loop -- key presses happen in order
      await userEvent.keyboard("{ArrowDown}");
      // oxlint-disable-next-line no-await-in-loop -- as above
      await expect.poll(() => dialog().scrollTop).toBeGreaterThan(20);
      const far = dialog().scrollTop;
      // oxlint-disable-next-line no-await-in-loop -- as above
      await userEvent.keyboard("{PageDown}");
      // oxlint-disable-next-line no-await-in-loop -- as above
      await expect.poll(() => dialog().scrollTop - far).toBeGreaterThan(80);
    }
  });

  it("shows a full-width field's whole focus ring at both sides (AC-3)", async () => {
    for (const dir of ["ltr", "rtl"]) {
      root.dir = dir;
      // oxlint-disable-next-line no-await-in-loop -- one direction at a time
      const screen = await render(<Example kind={kind} count={8} />);
      const field = findIn("input.tl-input", dialog()).getBoundingClientRect();
      const area = body().getBoundingClientRect();
      expect(field.width).toBeCloseTo(area.width, 0);
      const cut: string[] = [];
      for (
        let part: HTMLElement | null = body();
        part !== null && part !== root;
        part = part.parentElement
      ) {
        if (getComputedStyle(part).overflowY !== "visible") {
          const left = part.getBoundingClientRect().left + part.clientLeft;
          if (field.left - 4 < left || field.right + 4 > left + part.clientWidth) {
            cut.push(part.className);
          }
        }
        if (part === dialog()) {
          break;
        }
      }
      expect(cut).toEqual([]);
      // At the end, the buttons' fill starts below the last ring.
      dialog().scrollTop = scrollEnd() + 100;
      const last = [...dialog().querySelectorAll("input.tl-input")].at(-1);
      expect(
        footTop(foot()) - (last?.getBoundingClientRect().bottom ?? Infinity),
      ).toBeGreaterThanOrEqual(3.9);
      // oxlint-disable-next-line no-await-in-loop -- as above
      await screen.unmount();
    }
  });

  it("keeps its title and buttons in view in right-to-left text (AC-12)", async () => {
    root.dir = "rtl";
    await render(<Example kind={kind} count={20} />);
    for (const to of [0, 150, scrollEnd()]) {
      dialog().scrollTop = to;
      expect(hidden()).toEqual([]);
    }
  });

  it("hides what scrolls under its title and buttons, out to its edges (AC-9, AC-12)", async () => {
    for (const palette of PALETTES) {
      for (const theme of THEMES) {
        root.dataset["palette"] = palette;
        root.dataset["theme"] = theme;
        // oxlint-disable-next-line no-await-in-loop -- one look at a time
        const screen = await render(<Example kind={kind} count={20} />);
        dialog().scrollTop = 150;
        const panel = dialog().getBoundingClientRect();
        const edge = {
          left: panel.left + dialog().clientLeft,
          top: panel.top + dialog().clientTop,
        };
        const below = getComputedStyle(head(), "::after");
        expect(paint(below.backgroundColor)).toEqual(resolveToken("card"));
        const above = getComputedStyle(foot(), "::before");
        expect(paint(above.backgroundColor)).toEqual(resolveToken("card"));
        expect(parseFloat(above.width)).toBeCloseTo(dialog().clientWidth, 0);
        for (const part of [head(), foot()]) {
          expect(paint(getComputedStyle(part).backgroundColor)).toEqual(resolveToken("card"));
          const box = part.getBoundingClientRect();
          expect(box.left).toBeCloseTo(edge.left, 0);
          expect(box.width).toBeCloseTo(dialog().clientWidth, 0);
        }
        expect(head().getBoundingClientRect().top).toBeCloseTo(edge.top, 0);
        expect(foot().getBoundingClientRect().bottom).toBeCloseTo(
          edge.top + dialog().clientHeight,
          0,
        );
        // oxlint-disable-next-line no-await-in-loop -- as above
        await screen.unmount();
      }
    }
  });
});

/** Text fields, a button, a dropdown and a text area, all full width. */
function Mixed(): React.ReactNode {
  return (
    <Sheet open onClose={none} title="Edit event" actions={BUTTONS}>
      <div style={{ display: "grid", gap: "16px" }}>
        {Array.from({ length: 5 }, (_, at) => (
          <div key={at} style={{ display: "grid", gap: "16px" }}>
            <Field label={`Name ${at}`}>
              <Input />
            </Field>
            <Button variant="outline">Pick {at}</Button>
            <select aria-label={`Kind ${at}`} style={{ blockSize: "44px" }}>
              <option>One</option>
            </select>
            <textarea aria-label={`Notes ${at}`} style={{ blockSize: "72px", margin: 0 }} />
          </div>
        ))}
      </div>
    </Sheet>
  );
}

/** How far the focused control in the content is from the title and the buttons, unless the scroll is at that end. */
function clear(): { title: number; buttons: number } | null {
  const at = document.activeElement;
  if (at === null || !body().contains(at)) {
    return null;
  }
  const box = at.getBoundingClientRect();
  return {
    title: dialog().scrollTop < 1 ? 1000 : box.top - headBottom(head()),
    buttons: dialog().scrollTop >= scrollEnd() - 1 ? 1000 : footTop(foot()) - box.bottom,
  };
}

/** Marks a field as the sheet's starting place. */
const mark = (field: HTMLInputElement | null): void => field?.setAttribute("autofocus", "");
/** A long sheet whose starting field is halfway down. */
const lowStart = (open: boolean): React.ReactNode => (
  <Sheet open={open} onClose={none} title="Edit" actions={BUTTONS}>
    <div style={{ blockSize: "900px" }} />
    <Input aria-label="Start" ref={mark} />
    <div style={{ blockSize: "900px" }} />
  </Sheet>
);

describe("a focused control (AC-4, AC-5)", () => {
  it.each([664, 330])(
    "stops 8px or more clear of the title and the buttons, %ipx tall, forward and back",
    async (height) => {
      await page.viewport(390, height);
      await render(<Mixed />);
      title().focus();
      let checked = 0;
      for (const key of ["{Tab}", "{Shift>}{Tab}{/Shift}"]) {
        for (let press = 0; press < 20; press += 1) {
          // oxlint-disable-next-line no-await-in-loop -- key presses happen in order
          await userEvent.keyboard(key);
          const name = document.activeElement?.getAttribute("aria-label") ?? "";
          checked += clear() === null ? 0 : 1;
          // WebKit scrolls a moment after the key. On a button there's nothing to check.
          // oxlint-disable-next-line no-await-in-loop -- as above
          await expect
            .poll(
              () => {
                const at = clear();
                return at === null ? 1000 : Math.min(at.title, at.buttons);
              },
              { message: `${key} ${press} ${name}` },
            )
            .toBeGreaterThanOrEqual(7.9);
        }
      }
      expect(checked).toBeGreaterThan(35);
    },
  );

  it("stays clear when a phone's keyboard shortens the window", async () => {
    await render(<Mixed />);
    // Low in the window, above the buttons.
    const field = findIn('[aria-label="Kind 1"]', dialog());
    field.focus();
    await expect.poll(() => (clear()?.buttons ?? -1) >= 8).toBe(true);
    await page.viewport(390, 330);
    await expect
      .poll(() => (clear()?.buttons ?? -1) >= 8 && (clear()?.title ?? -1) >= 8)
      .toBe(true);
    expect(hidden()).toEqual([]);
  });

  it("shows the line being typed on in a text area taller than the room", async () => {
    await page.viewport(390, 330);
    await render(
      <Sheet open onClose={none} title="Notes" actions={BUTTONS}>
        <textarea
          aria-label="Notes"
          // Seven lines, which still fit: each new one then has to scroll.
          defaultValue={"\n".repeat(6)}
          style={{
            boxSizing: "border-box",
            display: "block",
            blockSize: "600px",
            inlineSize: "100%",
            padding: 0,
            border: 0,
            lineHeight: "20px",
          }}
        />
      </Sheet>,
    );
    const area = findIn("textarea", dialog());
    if (!(area instanceof HTMLTextAreaElement)) {
      throw new Error("not a text area");
    }
    area.focus();
    area.setSelectionRange(6, 6);
    /** Where a line ends, from the first. */
    const lineEnds = (line: number): number => area.getBoundingClientRect().top + line * 20;
    for (let line = 8; line <= 20; line += 1) {
      // oxlint-disable-next-line no-await-in-loop -- typed in order
      await userEvent.keyboard("{Enter}");
      // WebKit skips a scroll when a key comes before it has drawn the last one, and catches up at a later key:
      // type on along the line, as a person does, until it's clear.
      // oxlint-disable-next-line no-await-in-loop -- as above
      await expect
        .poll(
          async () => {
            await userEvent.keyboard("x");
            await new Promise((resolve) => setTimeout(resolve, 100));
            return footTop(foot()) - lineEnds(line);
          },
          { message: `line ${line}` },
        )
        .toBeGreaterThanOrEqual(16);
    }
    expect(lineEnds(19)).toBeGreaterThanOrEqual(headBottom(head()));
  });

  it("starts in view on an app's own `autofocus` field low in a long sheet", async () => {
    const { rerender } = await render(lowStart(false));
    await rerender(lowStart(true));
    expect(document.activeElement?.getAttribute("aria-label")).toBe("Start");
    await expect
      .poll(() => (clear()?.buttons ?? -1) >= 8 && (clear()?.title ?? -1) >= 8)
      .toBe(true);
  });
});

/** Whether a part sticks. */
const sticks = (part: Element): boolean => getComputedStyle(part).position === "sticky";
/** The buttons' height with the fill above them. */
const footHeight = (): number => foot().getBoundingClientRect().bottom - footTop(foot());
/** Whether the title sticks, then whether the buttons do. */
const state = (): boolean[] => [sticks(head()), sticks(foot())];
/** How much of the sheet is left for what scrolls. */
const room = (): number =>
  dialog().clientHeight -
  (sticks(head()) ? head().offsetHeight + 0.75 * parseFloat(getComputedStyle(root).fontSize) : 0) -
  (sticks(foot()) ? footHeight() : 0);

describe("a window too short for the title and the buttons (AC-6, D-608)", () => {
  const LONG = ["Cancel this change", "Keep a copy here", "Delete everything"];
  const many = LONG.map((label) => (
    <Button key={label} size="lg">
      {label}
    </Button>
  ));

  for (const kind of KINDS) {
    it.each([
      [320, 256],
      [664, 320],
      [320, 360],
    ])(
      `leaves room in a ${kind} sheet at %i by %i, and everything can be reached`,
      async (w, h) => {
        await page.viewport(w, h);
        for (const size of [16, 32]) {
          for (const actions of [BUTTONS, many]) {
            root.style.fontSize = `${size}px`;
            // oxlint-disable-next-line no-await-in-loop -- one at a time
            const screen = await render(<Example kind={kind} count={6} actions={actions} />);
            // oxlint-disable-next-line no-await-in-loop -- as above
            await expect.poll(room).toBeGreaterThanOrEqual(6 * size - 1);
            // The buttons stick whenever there's room for them without the title.
            expect(sticks(foot())).toBe(dialog().clientHeight - footHeight() >= 6 * size);
            dialog().scrollTop = 0;
            expect(inner(title()).top).toBeGreaterThanOrEqual(dialog().getBoundingClientRect().top);
            dialog().scrollTop = scrollEnd() + 100;
            for (const button of buttons()) {
              button.scrollIntoView({ block: "nearest" });
              const box = button.getBoundingClientRect();
              expect(box.top).toBeGreaterThanOrEqual(-1);
              expect(box.bottom).toBeLessThanOrEqual(h + 1);
            }
            // oxlint-disable-next-line no-await-in-loop -- as above
            await screen.unmount();
          }
        }
      },
    );
  }

  it("lets go of the title first, then the buttons, and holds them again, while it's open", async () => {
    await render(<Example kind="confirmation" count={6} />);
    expect(state()).toEqual([true, true]);
    // Stacked, the buttons take 128px and the title 40px.
    await page.viewport(390, 270);
    await expect.poll(state).toEqual([false, true]);
    await page.viewport(390, 230);
    await expect.poll(state).toEqual([false, false]);
    await page.viewport(390, 664);
    await expect.poll(state).toEqual([true, true]);
    // Larger text counts as well.
    root.style.fontSize = "48px";
    await expect.poll(state).not.toEqual([true, true]);
  });
});

/** The color of a spot on the open sheet as it's painted, outlines included. */
async function painted(x: number, y: number): Promise<number[]> {
  const shot = await page.screenshot({ element: dialog(), base64: true, save: false });
  const image = new Image();
  image.src = `data:image/png;base64,${shot}`;
  await image.decode();
  const canvas = document.createElement("canvas");
  canvas.width = image.naturalWidth;
  canvas.height = image.naturalHeight;
  const context = canvas.getContext("2d");
  if (context === null) {
    throw new Error("no canvas");
  }
  context.drawImage(image, 0, 0);
  const box = dialog().getBoundingClientRect();
  const scale = image.naturalWidth / box.width;
  return [
    ...context.getImageData(
      Math.floor((x - box.left) * scale),
      Math.floor((y - box.top) * scale),
      1,
      1,
    ).data,
  ].slice(0, 3);
}

/** How far apart two colors are; smoothing alone makes a few levels. */
const apart = (one: number[], other: number[]): number =>
  Math.max(...one.map((level, at) => Math.abs(level - (other[at] ?? Infinity))));

/** The room the sheet counts for its title. */
const titleRoom = (): number =>
  parseFloat(dialog().style.getPropertyValue("--tl-sheet-title-room"));

it("the fill under a drawer's title row leaves the ×'s whole focus ring in view (AC-17)", async () => {
  await render(<Example kind="drawer" count={20} />);
  const cross = findIn(".tl-sheet__close", dialog());
  // From the keyboard, so the ring shows in every engine.
  await userEvent.keyboard("{Tab}");
  expect(document.activeElement).toBe(cross);
  dialog().scrollTop = 200;
  await expect.poll(titleGap).toBeCloseTo(12, 0);
  const box = cross.getBoundingClientRect();
  // The ring is 2px wide, 2px away: its middle is 3px out.
  const middle = (box.left + box.right) / 2;
  const [above, below] = [
    await painted(middle, box.top - 3),
    await painted(middle, box.bottom + 3),
  ];
  // Beside it, past the ring: its tooltip is below.
  const surface = await painted(box.left - 6, (box.top + box.bottom) / 2);
  expect(apart(below, above)).toBeLessThan(12);
  expect(apart(below, surface)).toBeGreaterThan(60);
});

it("counts the 12px in the room for a focused control, and in what's left for the content (AC-17)", async () => {
  await render(<Example kind="plain" count={6} />);
  const least = head().offsetHeight + footHeight() + 96;
  expect(titleRoom()).toBeCloseTo(head().offsetHeight + 12, 0);
  // The sheet is 26px shorter than the window: 12px at each end and its two 1px edges.
  await page.viewport(390, Math.ceil(least) + 26 + 10);
  await expect.poll(state).toEqual([false, true]);
  expect(titleRoom()).toBe(0);
  await page.viewport(390, Math.ceil(least) + 26 + 13);
  await expect.poll(state).toEqual([true, true]);
});

it("a title that scrolls away has no fill under it, and has it again once it sticks (AC-17)", async () => {
  await render(<Example kind="confirmation" count={6} />);
  dialog().scrollTop = 100;
  await expect.poll(titleGap).toBeCloseTo(12, 0);
  await page.viewport(390, 270);
  await expect.poll(state).toEqual([false, true]);
  expect(getComputedStyle(head(), "::after").content).toBe("none");
  await page.viewport(390, 664);
  await expect.poll(state).toEqual([true, true]);
  dialog().scrollTop = 100;
  await expect.poll(titleGap).toBeCloseTo(12, 0);
});

it("has the fill at once when it opens scrolled, and none when it opens again at its top (AC-17)", async () => {
  const { rerender } = await render(lowStart(true));
  expect(dialog().scrollTop).toBeGreaterThan(100);
  expect(titleGap()).toBeCloseTo(12, 0);
  await rerender(<Sheet open={false} onClose={none} title="Edit" actions={BUTTONS} />);
  await rerender(
    <Sheet open onClose={none} title="Edit" actions={BUTTONS}>
      <div style={{ blockSize: "1800px" }} />
    </Sheet>,
  );
  expect(titleGap()).toBe(0);
});

describe("a sheet that fits (AC-2)", () => {
  it.each([390, 1280])("keeps its spacing at %ipx", async (width) => {
    await page.viewport(width, 800);
    for (const kind of ["plain", "confirmation", "picker"] as const) {
      // oxlint-disable-next-line no-await-in-loop -- one at a time
      const screen = await render(<Example kind={kind} count={1} />);
      const panel = dialog().getBoundingClientRect();
      const description = findIn(".tl-sheet__description", dialog()).getBoundingClientRect();
      const content = body().getBoundingClientRect();
      const rows = buttons().map((button) => button.getBoundingClientRect());
      const pad = (kind === "picker" ? 20 : 16) + 1;
      const gaps = {
        aboveTitle: inner(title()).top - panel.top,
        besideTitle: inner(title()).left - panel.left,
        underTitle: description.top - inner(title()).bottom,
        underDescription: content.top - description.bottom,
        besideContent: content.left - panel.left,
        aboveButtons: Math.min(...rows.map((box) => box.top)) - content.bottom,
        underButtons: panel.bottom - Math.max(...rows.map((box) => box.bottom)),
        besideButtons: panel.right - Math.max(...rows.map((box) => box.right)),
        scrolls: scrollEnd(),
      };
      expect(
        Object.fromEntries(Object.entries(gaps).map(([k, gap]) => [k, Math.round(gap * 10) / 10])),
      ).toEqual({
        aboveTitle: pad,
        besideTitle: pad,
        underTitle: 4,
        underDescription: 16,
        besideContent: pad,
        aboveButtons: 20,
        underButtons: pad,
        besideButtons: pad,
        scrolls: 0,
      });
      // oxlint-disable-next-line no-await-in-loop -- as above
      await screen.unmount();
    }
  });
});

it.each([390, 1280])(
  "leaves 20px above the buttons at %ipx under content that ends in a paragraph (AC-2)",
  async (width) => {
    await page.viewport(width, 800);
    const gaps: number[] = [];
    for (const content of [
      <p key="p">A paragraph with the browser's own margins.</p>,
      <form key="form">
        <p>One inside a form.</p>
      </form>,
    ]) {
      // oxlint-disable-next-line no-await-in-loop -- one at a time
      const screen = await render(
        <Sheet open onClose={none} title="Notes" actions={BUTTONS}>
          {content}
        </Sheet>,
      );
      gaps.push(actionsGap(dialog(), findIn("p", body())));
      // oxlint-disable-next-line no-await-in-loop -- as above
      await screen.unmount();
    }
    expect(gaps).toEqual([20, 20]);
  },
);

it("a drawer with only a long description leaves 20px above its buttons at the end", async () => {
  await render(
    <Sheet
      open
      onClose={none}
      placement="end"
      title="Delete?"
      description={"All of it goes, in every shared album. ".repeat(80)}
      actions={BUTTONS}
    />,
  );
  dialog().scrollTop = scrollEnd() + 100;
  expect(actionsGap(dialog())).toBeCloseTo(20, 0);
  expect(hidden()).toEqual([]);
});

it.each(["plain", "drawer"] as const)(
  "a %s sheet with no buttons keeps its title, and its padding at the end (AC-7)",
  async (kind) => {
    await render(<Example kind={kind} count={20} actions={null} />);
    dialog().scrollTop = scrollEnd() + 100;
    expect(dialog().querySelector(".tl-sheet__actions")).toBeNull();
    expect([title(), ...close()].filter((part) => !shows(part))).toEqual([]);
    const { bottom } = dialog().getBoundingClientRect();
    expect(Math.round(bottom - dialog().clientTop - body().getBoundingClientRect().bottom)).toBe(
      16,
    );
  },
);

it("a long confirmation whose words are all in its description can be read (D-607)", async () => {
  await render(
    <Sheet
      open
      onClose={none}
      role="alertdialog"
      title="Delete?"
      description={"All of it goes, in every shared album. ".repeat(60)}
      actions={BUTTONS}
    />,
  );
  const description = findIn(".tl-sheet__description", dialog());
  expect(hidden()).toEqual([]);
  dialog().scrollTop = scrollEnd() + 100;
  expect(hidden()).toEqual([]);
  expect(description.getBoundingClientRect().bottom).toBeLessThanOrEqual(footTop(foot()));
});

it("a pinned Save outside the form submits it, and so does Enter in a field (AC-8)", async () => {
  const onSubmit = vi.fn<() => void>();
  const screen = await render(
    <Sheet
      open
      onClose={none}
      title="Edit"
      actions={
        <Button type="submit" form="long-form" size="lg">
          Save
        </Button>
      }
    >
      <form
        id="long-form"
        onSubmit={(event) => {
          event.preventDefault();
          onSubmit();
        }}
      >
        <Input aria-label="Name" />
        <div style={{ blockSize: "1500px" }} />
      </form>
    </Sheet>,
  );
  await screen.getByRole("button", { name: "Save" }).click();
  expect(onSubmit).toHaveBeenCalledTimes(1);
  findIn("input", dialog()).focus();
  await userEvent.keyboard("{Enter}");
  await expect.poll(() => onSubmit.mock.calls.length).toBe(2);
});

it("adds no Tab stop, and keeps the order: the content, then the buttons (AC-11)", async () => {
  await render(<Example kind="plain" count={2} />);
  expect(document.activeElement).toBe(title());
  const inputs = [...dialog().querySelectorAll("input")];
  for (const next of [...inputs, ...buttons()]) {
    // oxlint-disable-next-line no-await-in-loop -- key presses happen in order
    await userEvent.keyboard("{Tab}");
    expect(document.activeElement).toBe(next);
  }
  expect(dialog().querySelectorAll('[tabindex="0"]')).toHaveLength(0);
});

it.skipIf(!isChromium)(
  "in high-contrast mode the title and the buttons keep a solid fill over what scrolls (AC-12)",
  async () => {
    await setForcedColors(true);
    for (const kind of KINDS) {
      // oxlint-disable-next-line no-await-in-loop -- one at a time
      const screen = await render(<Example kind={kind} count={20} />);
      dialog().scrollTop = 150;
      const canvas = paint("Canvas").join();
      for (const part of [head(), foot()]) {
        expect(paint(getComputedStyle(part).backgroundColor).join()).toBe(canvas);
      }
      expect(paint(getComputedStyle(foot(), "::before").backgroundColor).join()).toBe(canvas);
      expect(paint(getComputedStyle(head(), "::after").backgroundColor).join()).toBe(canvas);
      expect(hidden()).toEqual([]);
      // oxlint-disable-next-line no-await-in-loop -- as above
      await screen.unmount();
    }
  },
);

it("the navigation's More sheet still scrolls as one piece (AC-13)", async () => {
  await page.viewport(390, 420);
  const screen = await render(<BottomNav items={TABS} groups={MANY_GROUPS} />);
  await screen.getByRole("button", { name: "More" }).click();
  await expect.poll(() => document.querySelector("dialog[open]") !== null).toBe(true);
  const panel = dialog().getBoundingClientRect();
  const at = title().getBoundingClientRect();
  expect({ position: getComputedStyle(title()).position, room: scrollEnd() > 50 }).toEqual({
    position: "static",
    room: true,
  });
  // Its 1px edge, its 12px padding, then half of what Close is taller than the title.
  expect(Math.round(at.top - panel.top)).toBe(13 + (44 - 24) / 2);
  expect(getComputedStyle(title()).paddingTop).toBe("0px");
  expect(getComputedStyle(title(), "::after").content).toBe("none");
  dialog().scrollTop = 50;
  expect(Math.round(at.top - title().getBoundingClientRect().top)).toBe(50);
});
