// DateField's calendar in a real browser: where it opens, what closes it, and how it lies over a
// panel or a sheet. An emulated iPhone never draws tideline's field, so none of this runs there.
import "../../tokens.css";
import "../../components.css";
import { useState } from "react";
import { commands, page, userEvent } from "vitest/browser";
import { render } from "vitest-browser-react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { contrast, resolveToken } from "../../../test/color.js";
import { isChromium, isIphone, setMedia } from "../../../test/emulate.js";
import { findIn, focusInside } from "../../../test/find.js";
import { setForcedColors, systemColor } from "../../../test/forced-colors.js";
import { paint, paintedBackground, textContrast } from "../../../test/states.js";
import { PALETTES, THEMES } from "../../tokens/palettes.js";
import { Card } from "../card/Card.js";
import { Field } from "../field/Field.js";
import { Popover } from "../popover/Popover.js";
import { Sheet } from "../sheet/Sheet.js";
import { DateField, type DateFieldProps } from "./DateField.js";

const root = document.documentElement;

/** Made-up days: today is Thursday, December 24, 2026. */
const TODAY = "2026-12-24";

afterEach(() => {
  root.removeAttribute("data-palette");
  root.removeAttribute("data-theme");
  root.removeAttribute("dir");
  window.scrollTo(0, 0);
});

/** An `<input>`, or the test fails. */
function asInput(element: Element | null): HTMLInputElement {
  if (!(element instanceof HTMLInputElement)) {
    throw new Error("not an input");
  }
  return element;
}
const field = (name = "Due"): HTMLInputElement =>
  asInput(page.getByRole("textbox", { name, exact: true }).element());
/** The whole box people see as a field: the text box with its button. */
const fieldBox = (name = "Due"): DOMRect => {
  const group = field(name).parentElement;
  if (group === null) {
    throw new Error("no box");
  }
  return group.getBoundingClientRect();
};
const popupOf = (name = "Due"): HTMLElement => {
  const own = field(name).closest(".tl-date-field");
  if (own === null) {
    throw new Error("no date field");
  }
  return findIn(".tl-date-field__popup", own);
};
const isOpen = (name = "Due"): boolean => popupOf(name).matches(":popover-open");
const day = (text: string): HTMLElement => findIn(`.tl-calendar__day[data-day="${text}"]`);
const title = (): string => findIn(".tl-calendar__title").textContent;
const focusedDay = (): string | undefined =>
  document.activeElement instanceof HTMLElement ? document.activeElement.dataset.day : undefined;
const focusedName = (): string | null =>
  document.activeElement?.getAttribute("aria-label") ?? document.activeElement?.textContent ?? null;
const panel = (): HTMLElement => findIn(".tl-popover__panel");
const pause = async (): Promise<void> => {
  await new Promise((done) => {
    setTimeout(done, 400);
  });
};

/** Opens a field's calendar with a click in its box, and waits until it has a place. */
async function openIt(name = "Due"): Promise<DOMRect> {
  await userEvent.click(field(name));
  await expect.poll(() => isOpen(name)).toBe(true);
  await expect.poll(() => popupOf(name).style.left).not.toBe("");
  return popupOf(name).getBoundingClientRect();
}

/** A field fixed somewhere in the window. */
async function placed(
  style: React.CSSProperties,
  props: DateFieldProps = {},
  dir: "ltr" | "rtl" = "ltr",
): Promise<void> {
  await render(
    <div dir={dir} style={{ position: "fixed", inlineSize: "240px", ...style }}>
      <DateField aria-label="Due" today={TODAY} {...props} />
    </div>,
  );
}

/** A panel with two fields side by side, as a table's date filter has them. */
function TwoInAPanel(): React.ReactNode {
  return (
    <Popover label="Filter by date">
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px" }}>
        <DateField aria-label="From" today={TODAY} />
        <DateField aria-label="To" today={TODAY} />
      </div>
      <button type="button">Apply</button>
    </Popover>
  );
}
async function openPanel(): Promise<void> {
  findIn('button[aria-haspopup="dialog"]:not(.tl-input-button)').focus();
  await userEvent.keyboard("{Enter}");
  await expect.poll(() => panel().matches(":popover-open")).toBe(true);
  await focusInside(panel);
}

/** A sheet that's open, with a field and a button after it. */
function InASheet({ onClose }: { onClose: () => void }): React.ReactNode {
  const [open, setOpen] = useState(true);
  return (
    <>
      <button type="button" onClick={() => setOpen(false)}>
        App closes it
      </button>
      <Sheet
        open={open}
        onClose={() => {
          onClose();
          setOpen(false);
        }}
        title="New task"
      >
        <Field label="Due">
          <DateField today={TODAY} defaultValue="2026-12-10" />
        </Field>
        <button type="button">Save</button>
      </Sheet>
    </>
  );
}
const sheetOpen = (): boolean => document.querySelector("dialog[open]") !== null;

describe.skipIf(isIphone)("where the calendar opens (AC-22)", () => {
  describe.each(["ltr", "rtl"] as const)("in %s text", (dir) => {
    const startGap = (popup: DOMRect, box: DOMRect): number =>
      dir === "ltr" ? popup.left - box.left : box.right - popup.right;
    const endGap = (popup: DOMRect, box: DOMRect): number =>
      dir === "ltr" ? box.right - popup.right : popup.left - box.left;

    it("is 4px below the field, at its start edge", async () => {
      await page.viewport(1000, 700);
      await placed({ top: "100px", insetInlineStart: "300px" }, {}, dir);
      const popup = await openIt();
      const box = fieldBox();
      expect(popup.top - box.bottom).toBeCloseTo(4, 0);
      expect(startGap(popup, box)).toBeCloseTo(0, 0);
      expect(popup.width).toBe(222);
    });

    it("is at the field's end edge where the start edge would leave the window", async () => {
      await page.viewport(1000, 700);
      await placed({ top: "100px", insetInlineEnd: "20px", inlineSize: "160px" }, {}, dir);
      const popup = await openIt();
      const box = fieldBox();
      expect(endGap(popup, box)).toBeCloseTo(0, 0);
      expect(popup.top - box.bottom).toBeCloseTo(4, 0);
      expect(popup.left).toBeGreaterThanOrEqual(8);
      expect(popup.right).toBeLessThanOrEqual(1000 - 8);
    });

    it("is at the end edge to stay inside the panel the field is in", async () => {
      await page.viewport(1000, 700);
      root.setAttribute("dir", dir);
      await render(<TwoInAPanel />);
      await openPanel();
      const around = panel().getBoundingClientRect();
      // The first field's calendar fits from its start edge.
      const first = await openIt("From");
      expect(startGap(first, fieldBox("From"))).toBeCloseTo(0, 0);
      await userEvent.keyboard("{Escape}");
      await expect.poll(() => isOpen("From")).toBe(false);
      // The second's would stick out past the panel: it ends where the field ends.
      const second = await openIt("To");
      expect(endGap(second, fieldBox("To"))).toBeCloseTo(0, 0);
      expect(second.left).toBeGreaterThanOrEqual(around.left);
      expect(second.right).toBeLessThanOrEqual(around.right);
      expect(second.top - fieldBox("To").bottom).toBeCloseTo(4, 0);
    });

    it("is at the end edge to stay inside the sheet the field is in", async () => {
      await page.viewport(1000, 700);
      root.setAttribute("dir", dir);
      await render(
        <Sheet open onClose={() => undefined} title="Dates">
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px" }}>
            <DateField aria-label="From" today={TODAY} />
            <DateField aria-label="To" today={TODAY} />
          </div>
        </Sheet>,
      );
      await expect.poll(sheetOpen).toBe(true);
      await expect.poll(() => findIn("dialog").getAnimations({ subtree: true }).length).toBe(0);
      const around = findIn("dialog").getBoundingClientRect();
      // Two calendars side by side wouldn't fit the sheet: the second ends where its field ends.
      expect(around.width).toBeLessThan(fieldBox("To").width + 222 + 222);
      const second = await openIt("To");
      expect(endGap(second, fieldBox("To"))).toBeCloseTo(0, 0);
      expect(second.left).toBeGreaterThanOrEqual(around.left);
      expect(second.right).toBeLessThanOrEqual(around.right);
    });

    it("is above the field when there's no room below", async () => {
      await page.viewport(1000, 700);
      await placed({ bottom: "40px", insetInlineStart: "300px" }, {}, dir);
      const popup = await openIt();
      const box = fieldBox();
      expect(box.top - popup.bottom).toBeCloseTo(4, 0);
      expect(startGap(popup, box)).toBeCloseTo(0, 0);
      expect(popup.top).toBeGreaterThanOrEqual(8);
    });

    it("is beside the field when there's room neither below nor above", async () => {
      await page.viewport(1000, 320);
      await placed({ top: "130px", insetInlineStart: "300px" }, {}, dir);
      const popup = await openIt();
      const box = fieldBox();
      const beside = dir === "ltr" ? popup.left - box.right : box.left - popup.right;
      expect(beside).toBeCloseTo(4, 0);
      expect(popup.top).toBeGreaterThanOrEqual(8);
      expect(popup.bottom).toBeLessThanOrEqual(320 - 8);
    });
  });

  it("a short month above the field still touches it", async () => {
    await page.viewport(1000, 700);
    // February 2026 has four weeks.
    await placed({ bottom: "40px", left: "300px" }, { defaultValue: "2026-02-10" });
    const popup = await openIt();
    expect(document.querySelectorAll(".tl-calendar__week")).toHaveLength(5);
    expect(fieldBox().top - popup.bottom).toBeCloseTo(4, 0);
  });

  it("judges the room for six weeks, so the side is the same in every month", async () => {
    // December 2026's five weeks would fit below here; August 2026's six wouldn't.
    await page.viewport(1000, 604);
    await placed({ top: "290px", left: "300px" });
    const popup = await openIt();
    expect(fieldBox().top - popup.bottom).toBeCloseTo(4, 0);
    // And it stays above, still touching the field, as the months change.
    await userEvent.click(page.getByRole("button", { name: "Next month" }));
    await expect.poll(title).toBe("January 2027");
    await expect
      .poll(() => fieldBox().top - popupOf().getBoundingClientRect().bottom)
      .toBeCloseTo(4, 0);
    expect(popupOf().getBoundingClientRect().top).toBeGreaterThanOrEqual(8);
  });

  it("stays inside a 390px window", async () => {
    await page.viewport(390, 700);
    await render(
      <div style={{ padding: "0 12px", textAlign: "end" }}>
        <DateField aria-label="Due" today={TODAY} />
      </div>,
    );
    const popup = await openIt();
    expect(popup.left).toBeGreaterThanOrEqual(8);
    expect(popup.right).toBeLessThanOrEqual(390 - 8);
    expect(root.scrollWidth).toBe(390);
  });

  it("in a window too small for it, stays inside the window and scrolls within itself", async () => {
    await page.viewport(260, 240);
    await placed({ top: "20px", left: "10px", inlineSize: "200px" });
    const popup = await openIt();
    expect(popup.top).toBeGreaterThanOrEqual(8);
    expect(popup.bottom).toBeLessThanOrEqual(240 - 8);
    expect(popup.left).toBeGreaterThanOrEqual(8);
    expect(popup.right).toBeLessThanOrEqual(260 - 8);
    expect(popupOf().scrollHeight).toBeGreaterThan(popupOf().clientHeight);
    expect(getComputedStyle(popupOf()).overflowY).toBe("auto");
    // Today, the last button, can be reached.
    findIn(".tl-calendar__foot button:last-child").scrollIntoView({ block: "nearest" });
    await expect
      .poll(() => findIn(".tl-calendar__foot button:last-child").getBoundingClientRect().bottom)
      .toBeLessThanOrEqual(240 - 8 + 1);
    // And it stays there: its own scroll doesn't count as the page moving, which would place it anew.
    await pause();
    expect(popupOf().scrollTop).toBeGreaterThan(0);
    expect(
      findIn(".tl-calendar__foot button:last-child").getBoundingClientRect().bottom,
    ).toBeLessThanOrEqual(240 - 8 + 1);
  });

  it("opening, changing month, picking and closing never scroll the page or the box it's in", async () => {
    await page.viewport(800, 500);
    await render(
      <div style={{ padding: "300px 20px 1200px" }}>
        <div
          data-testid="box"
          style={{ blockSize: "200px", overflow: "auto", border: "1px solid" }}
        >
          <div style={{ padding: "120px 0 400px" }}>
            <DateField aria-label="Due" today={TODAY} defaultValue="2026-12-10" />
          </div>
        </div>
      </div>,
    );
    const scroller = findIn('[data-testid="box"]');
    // The field's top is cut off by the box's edge: focus that scrolled to it would show here.
    window.scrollTo(0, 180);
    scroller.scrollTop = 130;
    await pause();
    const at = (): number[] => [window.scrollX, window.scrollY, scroller.scrollTop];
    const before = at();
    expect(before).toEqual([0, 180, 130]);
    expect(fieldBox().top).toBeLessThan(scroller.getBoundingClientRect().top);

    field().focus({ preventScroll: true });
    await userEvent.keyboard("{ArrowDown}");
    await expect.poll(focusedDay).toBe("2026-12-10");
    await userEvent.keyboard("{PageDown}");
    await expect.poll(title).toBe("January 2027");
    await userEvent.keyboard("{PageUp}{PageUp}");
    await expect.poll(title).toBe("November 2026");
    await pause();
    expect(at()).toEqual(before);
    await userEvent.keyboard("{Enter}");
    await expect.poll(() => isOpen()).toBe(false);
    await expect.poll(() => document.activeElement).toBe(field());
    await pause();
    expect(at()).toEqual(before);
    // Escape from the calendar, and Today, put focus back in the field without a scroll too.
    await userEvent.keyboard("{ArrowDown}");
    await expect.poll(() => focusedDay()).toBeDefined();
    await userEvent.keyboard("{Escape}");
    await expect.poll(() => isOpen()).toBe(false);
    await expect.poll(() => document.activeElement).toBe(field());
    await pause();
    expect(at()).toEqual(before);
    await userEvent.keyboard("{ArrowDown}");
    await expect.poll(() => focusedDay()).toBeDefined();
    findIn(".tl-calendar__foot button:last-child").click();
    await expect.poll(() => isOpen()).toBe(false);
    await expect.poll(() => field().value).toBe("Dec 24, 2026");
    await pause();
    expect(at()).toEqual(before);
  });

  it("follows the field when what's around it scrolls", async () => {
    await page.viewport(800, 600);
    await render(
      <div style={{ padding: "100px 20px 1200px" }}>
        <DateField aria-label="Due" today={TODAY} />
      </div>,
    );
    await openIt();
    window.scrollTo(0, 60);
    await expect
      .poll(() => popupOf().getBoundingClientRect().top - fieldBox().bottom)
      .toBeCloseTo(4, 0);
    expect(isOpen()).toBe(true);
  });
});

describe.skipIf(isIphone)("what closes the calendar (AC-23)", () => {
  it("Escape closes it and puts focus in the field", async () => {
    await render(<DateField aria-label="Due" today={TODAY} defaultValue="2026-12-10" />);
    field().focus();
    await userEvent.keyboard("{ArrowDown}");
    await expect.poll(focusedDay).toBe("2026-12-10");
    await userEvent.keyboard("{Escape}");
    await expect.poll(() => isOpen()).toBe(false);
    expect(document.activeElement).toBe(field());
    expect(field().value).toBe("Dec 10, 2026");
  });

  it("Escape keeps what was being typed, for the field to go on with", async () => {
    const onChange = vi.fn<(value: string) => void>();
    await render(<DateField aria-label="Due" today={TODAY} onChange={onChange} />);
    await openIt();
    await userEvent.keyboard("1/5");
    await userEvent.keyboard("{Escape}");
    await expect.poll(() => isOpen()).toBe(false);
    expect(field().value).toBe("1/5");
    expect(onChange).not.toHaveBeenCalled();
    await userEvent.keyboard("{Enter}");
    expect(onChange.mock.calls).toEqual([["2027-01-05"]]);
  });

  it("in a panel, Escape closes only the calendar; a second one closes the panel", async () => {
    await render(<TwoInAPanel />);
    await openPanel();
    field("From").focus();
    await userEvent.keyboard("{ArrowDown}");
    await expect.poll(focusedDay).toBe(TODAY);
    await userEvent.keyboard("{Escape}");
    await expect.poll(() => isOpen("From")).toBe(false);
    await pause();
    expect(panel().matches(":popover-open")).toBe(true);
    expect(document.activeElement).toBe(field("From"));
    await userEvent.keyboard("{Escape}");
    await expect.poll(() => panel().matches(":popover-open")).toBe(false);
  });

  it("in a panel, Escape closes only the calendar after a click on its month, too", async () => {
    await render(<TwoInAPanel />);
    await openPanel();
    await openIt("From");
    // The month is words: a click there leaves focus on nothing in the calendar.
    await userEvent.click(findIn(".tl-calendar__title"));
    await userEvent.keyboard("{Escape}");
    await expect.poll(() => isOpen("From")).toBe(false);
    await pause();
    expect(panel().matches(":popover-open")).toBe(true);
    expect(document.activeElement).toBe(field("From"));
  });

  it("in a panel, the button closes the open calendar where a press gives a button no focus (Safari)", async () => {
    await render(<TwoInAPanel />);
    await openPanel();
    const button = findIn('button[aria-label="Open the calendar"]', panel());
    // The press itself must leave focus alone, or it would go to the panel and close the calendar
    // before the click, which would then open it again.
    const down = new MouseEvent("mousedown", { bubbles: true, cancelable: true });
    button.dispatchEvent(down);
    expect(down.defaultPrevented).toBe(true);
    await userEvent.click(button);
    await expect.poll(() => isOpen("From")).toBe(true);
    await expect.poll(() => focusedDay()).toBeDefined();
    await userEvent.click(button);
    await expect.poll(() => isOpen("From")).toBe(false);
    await pause();
    expect(isOpen("From")).toBe(false);
    expect(document.activeElement).toBe(field("From"));
    expect(panel().matches(":popover-open")).toBe(true);
  });

  it("in a sheet, Escape closes only the calendar; a second one closes the sheet", async () => {
    const onClose = vi.fn<() => void>();
    await render(<InASheet onClose={onClose} />);
    await expect.poll(sheetOpen).toBe(true);
    // A real click first: a popover opened with no input since the dialog did would share its Escape.
    await userEvent.click(field());
    await expect.poll(() => isOpen()).toBe(true);
    await userEvent.keyboard("{ArrowDown}");
    await expect.poll(focusedDay).toBe("2026-12-10");
    await userEvent.keyboard("{Escape}");
    await expect.poll(() => isOpen()).toBe(false);
    await pause();
    expect(onClose).not.toHaveBeenCalled();
    expect(sheetOpen()).toBe(true);
    expect(document.activeElement).toBe(field());
    await userEvent.keyboard("{Escape}");
    await expect.poll(() => onClose.mock.calls.length).toBe(1);
  });

  it("a press outside the field and the calendar closes it, and takes the typed text", async () => {
    const onChange = vi.fn<(value: string) => void>();
    await render(
      <>
        <DateField aria-label="Due" today={TODAY} onChange={onChange} />
        <p data-testid="elsewhere" style={{ marginBlockStart: "400px" }}>
          Elsewhere on the page.
        </p>
      </>,
    );
    await openIt();
    await userEvent.keyboard("1/5");
    await userEvent.click(findIn('[data-testid="elsewhere"]'));
    await expect.poll(() => isOpen()).toBe(false);
    await expect.poll(() => onChange.mock.calls).toEqual([["2027-01-05"]]);
    await expect.poll(() => field().value).toBe("Jan 5, 2027");
  });

  it("a press outside with focus in the calendar closes it and takes the typed text too", async () => {
    const onChange = vi.fn<(value: string) => void>();
    await render(
      <>
        <DateField aria-label="Due" today={TODAY} onChange={onChange} />
        <p data-testid="elsewhere" style={{ marginBlockStart: "400px" }}>
          Elsewhere on the page.
        </p>
      </>,
    );
    await openIt();
    await userEvent.keyboard("1/5");
    await userEvent.keyboard("{ArrowDown}");
    await expect.poll(focusedDay).toBe("2027-01-05");
    await userEvent.click(findIn('[data-testid="elsewhere"]'));
    await expect.poll(() => isOpen()).toBe(false);
    await expect.poll(() => onChange.mock.calls).toEqual([["2027-01-05"]]);
  });

  it("a press inside the calendar that picks nothing leaves it open", async () => {
    await render(<DateField aria-label="Due" today={TODAY} />);
    await openIt();
    await userEvent.click(findIn(".tl-calendar__title"));
    await userEvent.click(findIn(".tl-calendar__weekday"));
    await userEvent.click(page.getByRole("button", { name: "Next month" }));
    await expect.poll(title).toBe("January 2027");
    await pause();
    expect(isOpen()).toBe(true);
  });

  it("Tab past the calendar's last button closes it and moves on", async () => {
    await render(
      <>
        <DateField aria-label="Due" today={TODAY} defaultValue="2026-12-10" />
        <button type="button">After</button>
      </>,
    );
    field().focus();
    await userEvent.keyboard("{ArrowDown}");
    await expect.poll(focusedDay).toBe("2026-12-10");
    // The day, Clear, Today, and then out.
    await userEvent.tab();
    await expect.poll(focusedName).toBe("Clear");
    await userEvent.tab();
    await expect.poll(focusedName).toBe("Today");
    await userEvent.tab();
    await expect.poll(focusedName).toBe("After");
    await expect.poll(() => isOpen()).toBe(false);
  });

  it("Shift+Tab from the calendar's first button goes back to the field's button, still open", async () => {
    await render(<DateField aria-label="Due" today={TODAY} defaultValue="2026-12-10" />);
    field().focus();
    await userEvent.keyboard("{ArrowDown}");
    await expect.poll(focusedDay).toBe("2026-12-10");
    await userEvent.tab({ shift: true });
    await expect.poll(focusedName).toBe("Next month");
    await userEvent.tab({ shift: true });
    await expect.poll(focusedName).toBe("Previous month");
    await userEvent.tab({ shift: true });
    await expect.poll(focusedName).toBe("Open the calendar");
    expect(isOpen()).toBe(true);
  });

  it("closes with the panel it's in, and isn't there when the panel opens again", async () => {
    await render(<TwoInAPanel />);
    await openPanel();
    await openIt("From");
    panel().hidePopover();
    await expect.poll(() => document.querySelectorAll(".tl-calendar").length).toBe(0);
    await openPanel();
    await pause();
    expect(isOpen("From")).toBe(false);
    expect(findIn('button[aria-label="Open the calendar"]').getAttribute("aria-expanded")).toBe(
      "false",
    );
  });

  it("closes with the sheet it's in when the app closes that", async () => {
    await render(<InASheet onClose={() => undefined} />);
    await expect.poll(sheetOpen).toBe(true);
    await openIt();
    // The app closes the sheet while the calendar is open, as after a save.
    findIn("button").click();
    await expect.poll(sheetOpen).toBe(false);
    await expect.poll(() => document.querySelectorAll(".tl-calendar").length).toBe(0);
  });
});

describe.skipIf(isIphone)("inside a panel and a sheet (AC-25)", () => {
  it("in a panel, clicks and focus in the calendar never close the panel", async () => {
    await render(<TwoInAPanel />);
    await openPanel();
    await openIt("From");
    await userEvent.click(findIn(".tl-calendar__title"));
    await userEvent.click(page.getByRole("button", { name: "Next month" }));
    await expect.poll(title).toBe("January 2027");
    await userEvent.keyboard("{ArrowDown}");
    await focusInside(() => document.querySelector(".tl-calendar"));
    await pause();
    expect(panel().matches(":popover-open")).toBe(true);
    expect(isOpen("From")).toBe(true);
    await userEvent.click(day("2027-01-20"));
    await expect.poll(() => isOpen("From")).toBe(false);
    await pause();
    expect(panel().matches(":popover-open")).toBe(true);
    expect(field("From").value).toBe("Jan 20, 2027");
    expect(document.activeElement).toBe(field("From"));
  });

  it("in a panel, the calendar draws above it and isn't cut by its edges", async () => {
    await page.viewport(1000, 700);
    await render(<TwoInAPanel />);
    await openPanel();
    const popup = await openIt("From");
    const around = panel().getBoundingClientRect();
    // It hangs below the panel's foot, and every day there can be reached.
    expect(popup.bottom).toBeGreaterThan(around.bottom);
    const last = findIn(".tl-calendar__week:last-child .tl-calendar__day");
    const today = findIn(".tl-calendar__foot button:last-child");
    for (const part of [last, today]) {
      const box = part.getBoundingClientRect();
      expect(box.top).toBeGreaterThan(around.bottom);
      expect(document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2)).toBe(
        part,
      );
    }
  });

  it("in a sheet, the calendar draws above it, uncut, and a pick there keeps the sheet open", async () => {
    await page.viewport(1000, 700);
    const onClose = vi.fn<() => void>();
    await render(<InASheet onClose={onClose} />);
    await expect.poll(sheetOpen).toBe(true);
    await expect.poll(() => findIn("dialog").getAnimations({ subtree: true }).length).toBe(0);
    const popup = await openIt();
    const dialog = findIn("dialog").getBoundingClientRect();
    const parts = ["2026-12-01", "2026-12-31"].map(day);
    for (const part of parts) {
      const box = part.getBoundingClientRect();
      expect(document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2)).toBe(
        part,
      );
    }
    expect(popup.width).toBe(222);
    expect(popup.height).toBeGreaterThan(200);
    // Whether or not it hangs past the sheet's box, a click in it is never the backdrop's.
    await userEvent.click(findIn(".tl-calendar__title"));
    await userEvent.click(day("2026-12-31"));
    await expect.poll(() => isOpen()).toBe(false);
    await pause();
    expect(onClose).not.toHaveBeenCalled();
    expect(sheetOpen()).toBe(true);
    expect(field().value).toBe("Dec 31, 2026");
    expect(dialog.width).toBeGreaterThan(0);
  });

  it("a sheet's late `close` event, come when the sheet is open again, keeps a calendar opened since", async () => {
    await render(<InASheet onClose={() => undefined} />);
    await expect.poll(sheetOpen).toBe(true);
    const dialog = document.querySelector("dialog");
    if (dialog === null) {
      throw new Error("no dialog");
    }
    await userEvent.click(field());
    await expect.poll(() => isOpen()).toBe(true);
    // The event alone, as it comes a moment after a close: closing and opening for real would also
    // move focus, which closes a calendar by itself.
    dialog.dispatchEvent(new Event("close"));
    await pause();
    expect(dialog.open).toBe(true);
    expect(isOpen()).toBe(true);
    expect(document.querySelectorAll(".tl-calendar")).toHaveLength(1);
  });

  it("in a sheet, focus stays inside it: Tab from the calendar goes on to the sheet's next control", async () => {
    await render(<InASheet onClose={() => undefined} />);
    await expect.poll(sheetOpen).toBe(true);
    await userEvent.click(field());
    await expect.poll(() => isOpen()).toBe(true);
    await userEvent.keyboard("{ArrowDown}");
    await expect.poll(focusedDay).toBe("2026-12-10");
    await userEvent.tab();
    await userEvent.tab();
    await expect.poll(focusedName).toBe("Today");
    await userEvent.tab();
    await expect.poll(focusedName).toBe("Save");
    await expect.poll(() => isOpen()).toBe(false);
    expect(sheetOpen()).toBe(true);
  });
});

describe.skipIf(isIphone)("looks and contrast (AC-27, AC-28)", () => {
  for (const palette of PALETTES) {
    for (const theme of THEMES) {
      it(`${palette} ${theme}: the message and the empty field's words read at 4.5:1 on a card and the page`, async () => {
        root.setAttribute("data-palette", palette);
        root.setAttribute("data-theme", theme);
        await render(
          <div style={{ background: "var(--background)", padding: "16px" }}>
            <Card>
              <DateField aria-label="Due" today={TODAY} />
            </Card>
            <DateField aria-label="Starts" today={TODAY} />
          </div>,
        );
        for (const name of ["Due", "Starts"]) {
          field(name).focus();
          // oxlint-disable-next-line no-await-in-loop -- one field at a time
          await userEvent.keyboard("13/45{Enter}");
        }
        const said = [...document.querySelectorAll<HTMLElement>(".tl-date-field__message")];
        expect(said.map((each) => each.textContent)).toEqual([
          "Enter a date like 12/28/2026",
          "Enter a date like 12/28/2026",
        ]);
        expect(said.filter((each) => textContrast(each) < 4.5)).toEqual([]);
        // The words of an empty field, in the placeholder's color on the field's own fill.
        const words = paint(getComputedStyle(field(), "::placeholder").color);
        expect(contrast(words, paintedBackground(field()))).toBeGreaterThanOrEqual(4.5);
        // And the invalid field's edge is the danger color, at 3:1 on what's behind it.
        const edge = paint(getComputedStyle(field()).borderTopColor);
        expect(edge).toEqual(resolveToken("danger"));
      });
    }
  }

  it("the open calendar has a shadow, and no fill or edge of the popover's own", async () => {
    await render(<DateField aria-label="Due" today={TODAY} />);
    await openIt();
    const style = getComputedStyle(popupOf());
    expect(style.boxShadow).not.toBe("none");
    expect(style.borderTopWidth).toBe("0px");
    expect(style.padding).toBe("0px");
    expect(style.backgroundColor).toBe("rgba(0, 0, 0, 0)");
    expect(style.position).toBe("fixed");
    // The calendar's own edge and corners are what shows.
    expect(style.borderTopLeftRadius).toBe(
      getComputedStyle(findIn(".tl-calendar")).borderTopLeftRadius,
    );
  });

  it("a part of the page with its own theme gets its own colors in the calendar too", async () => {
    await render(
      <>
        <DateField aria-label="Due" today={TODAY} />
        <div data-palette="olympic-coast" data-theme="dark">
          <DateField aria-label="Starts" today={TODAY} />
        </div>
      </>,
    );
    await openIt("Due");
    const light = getComputedStyle(findIn(".tl-calendar")).backgroundColor;
    await userEvent.keyboard("{Escape}");
    await expect.poll(() => isOpen("Due")).toBe(false);
    await openIt("Starts");
    const dark = findIn(".tl-calendar");
    expect(getComputedStyle(dark).backgroundColor).not.toBe(light);
    expect(paint(getComputedStyle(dark).backgroundColor)).toEqual(resolveToken("popover", dark));
  });

  it("nothing animates as it opens, with or without reduced motion", async () => {
    await setMedia({ "prefers-reduced-motion": "reduce" });
    const first = await render(<DateField aria-label="Due" today={TODAY} />);
    await userEvent.click(field());
    await expect.poll(() => isOpen()).toBe(true);
    expect(popupOf().getAnimations({ subtree: true })).toEqual([]);
    await first.unmount();
    await setMedia({});
    await render(<DateField aria-label="Due" today={TODAY} />);
    await userEvent.click(field());
    await expect.poll(() => isOpen()).toBe(true);
    expect(popupOf().getAnimations({ subtree: true })).toEqual([]);
    expect(getComputedStyle(popupOf()).transitionDuration).toBe("0s");
  });

  it("the button's tooltip stays away while the calendar is open", async () => {
    await render(<DateField aria-label="Due" today={TODAY} />);
    const button = findIn('button[aria-label="Open the calendar"]');
    button.focus();
    await userEvent.keyboard("{Enter}");
    await expect.poll(() => isOpen()).toBe(true);
    await pause();
    expect(document.querySelector('[role="tooltip"]:popover-open')).toBeNull();
  });
});

describe.runIf(isChromium)("high-contrast mode (AC-28)", () => {
  afterEach(() => setForcedColors(false));

  it("shows the message in the system's text color, and the calendar's edge", async () => {
    await setForcedColors(true);
    await render(<DateField aria-label="Due" today={TODAY} />);
    field().focus();
    await userEvent.keyboard("13/45{Enter}");
    await expect.poll(() => findIn(".tl-date-field__message").textContent).not.toBe("");
    const said = getComputedStyle(findIn(".tl-date-field__message")).color;
    expect(paint(said).join()).toBe(systemColor("CanvasText"));
    await userEvent.clear(field());
    await openIt();
    const edge = getComputedStyle(findIn(".tl-calendar"));
    expect(edge.borderTopStyle).toBe("solid");
    expect(edge.borderTopWidth).toBe("1px");
    expect(paint(edge.borderTopColor).join()).not.toBe(systemColor("Canvas"));
  });
});

describe.skipIf(isIphone)("switched off while its calendar is open", () => {
  it.each([
    ["disabled", { disabled: true }, false],
    ["read-only", { readOnly: true }, true],
  ])("%s, it closes and takes no day", async (_, off, keepsFocus) => {
    const onChange = vi.fn<(day: string) => void>();
    const draw = (props: DateFieldProps): React.ReactNode => (
      <DateField aria-label="Due" today={TODAY} onChange={onChange} {...props} />
    );
    const screen = await render(draw({}));
    field().focus();
    await userEvent.keyboard("{ArrowDown}");
    await focusInside(popupOf);
    await screen.rerender(draw(off));
    await expect.poll(() => isOpen()).toBe(false);
    expect(document.activeElement === field()).toBe(keepsFocus);
    expect(onChange).not.toHaveBeenCalled();
    // Back on, it doesn't open by itself.
    await screen.rerender(draw({}));
    await pause();
    expect(isOpen()).toBe(false);
  });
});

describe.skipIf(isIphone)("a click on a sheet's backdrop with the calendar open (D-614)", () => {
  it("closes only the calendar, and the next one the sheet", async () => {
    const onClose = vi.fn<() => void>();
    const screen = await render(<InASheet onClose={onClose} />);
    await openIt();
    const sheet = screen.getByRole("dialog", { name: "New task" });
    await userEvent.click(sheet, { position: { x: -20, y: 20 } });
    await expect.poll(() => isOpen()).toBe(false);
    expect(onClose).not.toHaveBeenCalled();
    await userEvent.click(sheet, { position: { x: -20, y: 20 } });
    await expect.poll(() => onClose.mock.calls.length).toBe(1);
  });
});

describe.skipIf(isIphone)("a press dragged out of the box", () => {
  it("doesn't leave the label's next click opening the calendar (D-588)", async () => {
    await page.viewport(800, 600);
    await render(
      <div style={{ padding: 100, inlineSize: 240 }}>
        <Field label="Due">
          <DateField today={TODAY} />
        </Field>
      </div>,
    );
    const box = field().getBoundingClientRect();
    await commands.moveMouse(box.left + 20, box.top + box.height / 2);
    await commands.pressMouse();
    await commands.glideMouse(600, 500);
    await commands.liftMouse();
    await userEvent.click(page.getByText("Due", { exact: true }));
    await expect.poll(() => document.activeElement).toBe(field());
    await pause();
    expect(isOpen()).toBe(false);
  });
});

describe.skipIf(isIphone)("a window made smaller with the calendar open", () => {
  it("keeps the whole calendar in the window", async () => {
    await page.viewport(1000, 700);
    await placed({ top: "150px", left: "20px" });
    const before = await openIt();
    expect(before.top).toBeGreaterThan(fieldBox().bottom);
    await page.viewport(1000, 360);
    await expect.poll(() => popupOf().getBoundingClientRect().bottom).toBeLessThanOrEqual(360);
    expect(popupOf().getBoundingClientRect().top).toBeGreaterThanOrEqual(0);
  });
});
