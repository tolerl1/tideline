// DateField in a real browser: which field a device gets, typing, picking, messages and forms.
// Where its calendar opens, and how it closes inside a panel or sheet, is DateFieldPopup's file.
import "../../tokens.css";
import "../../components.css";
import { useEffect, useRef, useState } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { page, userEvent } from "vitest/browser";
import { render } from "vitest-browser-react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { hasTouch, isChromium, isIphone, setTouch } from "../../../test/emulate.js";
import { findIn, focusInside } from "../../../test/find.js";
import { pretendAndroid } from "../../../test/pretend-android.js";
import { imitateReset, pretendIphone } from "../../../test/iphone-rules.js";
import { Field } from "../field/Field.js";
import { DateField, type DateFieldProps } from "./DateField.js";

/** Made-up days: today is Thursday, December 24, 2026. */
const TODAY = "2026-12-24";

let real: (() => void) | undefined;
afterEach(() => {
  real?.();
  real = undefined;
  vi.restoreAllMocks();
});

/** An `<input>`, or the test fails. */
function asInput(element: Element | null): HTMLInputElement {
  if (!(element instanceof HTMLInputElement)) {
    throw new Error("not an input");
  }
  return element;
}
/** The field people see: tideline's text box, or the device's date field. */
function theForm(): HTMLFormElement {
  const form = document.forms[0];
  if (form === undefined) {
    throw new Error("no form");
  }
  return form;
}
const field = (): HTMLInputElement => asInput(findIn("input:not([type=hidden])"));
const opener = (): HTMLElement => findIn('button[aria-label="Open the calendar"]');
const popup = (): HTMLElement => findIn(".tl-date-field__popup");
const isOpen = (): boolean => popup().matches(":popover-open");
const day = (text: string): HTMLElement => findIn(`.tl-calendar__day[data-day="${text}"]`);
const title = (): string => findIn(".tl-calendar__title").textContent;
const message = (): string => findIn(".tl-date-field__message").textContent;
const calendars = (): number => document.querySelectorAll(".tl-calendar").length;
const focusedDay = (): string | undefined =>
  document.activeElement instanceof HTMLElement ? document.activeElement.dataset.day : undefined;
/** Long enough for a late event to have come, where a test checks that nothing happened. */
const pause = async (): Promise<void> => {
  await new Promise((done) => {
    setTimeout(done, 400);
  });
};

type Heard = ReturnType<typeof vi.fn<(value: string) => void>>;

/** A field named Due that keeps its own day and reports each change. */
async function show(props: DateFieldProps = {}): Promise<Heard> {
  const onChange = vi.fn<(value: string) => void>();
  await render(<DateField aria-label="Due" today={TODAY} onChange={onChange} {...props} />);
  return onChange;
}

/** A field whose day the app keeps, with what it reported. */
function Kept({
  heard,
  refuse = false,
  ...props
}: DateFieldProps & { heard: Heard; refuse?: boolean }): React.ReactNode {
  const [value, setValue] = useState(props.value ?? "2026-12-10");
  return (
    <>
      <DateField
        aria-label="Due"
        today={TODAY}
        {...props}
        value={value}
        onChange={(next) => {
          heard(next);
          if (!refuse) {
            setValue(next);
          }
        }}
      />
      <button type="button" onClick={() => setValue("2027-06-15")}>
        June
      </button>
    </>
  );
}

/** Types into the focused field and presses Enter. */
async function enter(text: string): Promise<void> {
  field().focus();
  await userEvent.clear(field());
  await userEvent.keyboard(text === "" ? "{Enter}" : `${text}{Enter}`);
}

describe("which field a device gets (AC-1)", () => {
  // An emulated iPhone's pointer is always a finger: the computer's field can't be drawn there.
  it.skipIf(isIphone)(
    "draws tideline's text box with a calendar button on a computer",
    async () => {
      await show({ defaultValue: "2026-12-28" });
      expect(field().type).toBe("text");
      expect(field().value).toBe("Dec 28, 2026");
      expect(opener().getAttribute("aria-expanded")).toBe("false");
      expect(field().closest(".tl-date-field")).not.toBeNull();
    },
  );

  it.runIf(hasTouch)("draws the device's date field on a touch screen", async () => {
    await setTouch(true);
    await expect.poll(() => window.matchMedia("(pointer: coarse)").matches).toBe(true);
    await show({ defaultValue: "2026-12-28" });
    expect(field().type).toBe("date");
    expect(field().value).toBe("2026-12-28");
    expect(document.querySelector(".tl-date-field")).toBeNull();
    expect(document.querySelector("button")).toBeNull();
  });

  it("draws the device's date field on an iPhone or iPad, with a mouse too", async () => {
    real = pretendIphone();
    await show();
    expect(field().type).toBe("date");
    expect(document.querySelector(".tl-date-field")).toBeNull();
  });

  it("draws the device's date field on Android, with a mouse too", async () => {
    pretendAndroid();
    await show();
    expect(field().type).toBe("date");
  });

  // Only Chromium can turn a mouse into a finger while a page is open (`setTouch`).
  it.runIf(isChromium)("is decided once: a finger that comes later changes nothing", async () => {
    const screen = await render(<DateField aria-label="Due" today={TODAY} />);
    expect(field().type).toBe("text");
    await setTouch(true);
    await expect.poll(() => window.matchMedia("(pointer: coarse)").matches).toBe(true);
    await screen.rerender(<DateField aria-label="Due" today={TODAY} min="2026-12-01" />);
    expect(field().type).toBe("text");
  });

  it("gives the device's field the value, limits, name and words, and a Field's wiring", async () => {
    real = pretendIphone();
    await render(
      <Field label="Due" hint="Any day this month." required>
        <DateField
          name="due"
          defaultValue="2026-12-28"
          min="2026-12-01"
          max="2026-12-31"
          disabled
          required
          placeholder="Pick a day"
        />
      </Field>,
    );
    const input = field();
    expect([
      input.type,
      input.name,
      input.value,
      input.min,
      input.max,
      input.disabled,
      input.required,
    ]).toEqual(["date", "due", "2026-12-28", "2026-12-01", "2026-12-31", true, true]);
    expect(input.labels?.[0]?.textContent).toContain("Due");
    expect(input.getAttribute("aria-required")).toBe("true");
    const hint = document.getElementById(input.getAttribute("aria-describedby") ?? "");
    expect(hint?.textContent).toBe("Any day this month.");
    // The words and the icon are Input's own, as on any date field.
    const picker = input.parentElement;
    expect(picker?.dataset.picker).toBe("date");
    expect(picker?.querySelector(".tl-input__placeholder")?.textContent).toBe("Pick a day");
    expect(picker?.querySelector(".tl-input__picker-icon")).not.toBeNull();
  });

  it("says Choose a date on the device's empty field unless the app has other words", async () => {
    real = pretendIphone();
    await show();
    expect(field().parentElement?.querySelector(".tl-input__placeholder")?.textContent).toBe(
      "Choose a date",
    );
    expect(field().parentElement?.hasAttribute("data-empty")).toBe(true);
  });
});

describe("the device's field (AC-2, AC-3)", () => {
  it("reports a pick and a clear once each, as plain days, and submits under its name", async () => {
    real = pretendIphone();
    const onChange = vi.fn<(value: string) => void>();
    await render(
      <form>
        <DateField aria-label="Due" name="due" onChange={onChange} />
      </form>,
    );
    await userEvent.fill(field(), "2027-01-05");
    expect(onChange.mock.calls).toEqual([["2027-01-05"]]);
    expect(Object.fromEntries(new FormData(theForm()))).toEqual({
      due: "2027-01-05",
    });
    await userEvent.fill(field(), "");
    expect(onChange.mock.calls).toEqual([["2027-01-05"], [""]]);
  });

  it("passes ref, id, focus and blur handlers and aria attributes to the field", async () => {
    real = pretendIphone();
    const seen: string[] = [];
    function Page(): React.ReactNode {
      const ref = useRef<HTMLInputElement>(null);
      return (
        <>
          <DateField
            ref={ref}
            id="due-day"
            aria-label="Due"
            aria-describedby="note"
            aria-invalid
            onFocus={() => seen.push("focus")}
            onBlur={() => seen.push("blur")}
          />
          <p id="note">A note.</p>
          <button type="button" onClick={() => seen.push(`ref is ${ref.current?.type ?? "none"}`)}>
            Ask
          </button>
        </>
      );
    }
    await render(<Page />);
    const input = field();
    expect([
      input.id,
      input.getAttribute("aria-describedby"),
      input.getAttribute("aria-invalid"),
    ]).toEqual(["due-day", "note", "true"]);
    // The events themselves: whether a script's focus on a date field sends one differs by engine
    // (WebKit sent none here), and what's checked is that the app's handlers are on the field.
    input.dispatchEvent(new FocusEvent("focusin", { bubbles: true }));
    input.dispatchEvent(new FocusEvent("focusout", { bubbles: true }));
    await userEvent.click(page.getByRole("button", { name: "Ask" }));
    expect(seen).toEqual(["focus", "blur", "ref is date"]);
  });

  it("follows a value the app keeps, and keeps a refused one", async () => {
    real = pretendIphone();
    const heard = vi.fn<(value: string) => void>();
    const screen = await render(<Kept heard={heard} refuse />);
    expect(field().value).toBe("2026-12-10");
    await userEvent.fill(field(), "2027-01-05");
    expect(heard.mock.calls).toEqual([["2027-01-05"]]);
    await expect.poll(() => field().value).toBe("2026-12-10");
    await userEvent.click(screen.getByRole("button", { name: "June" }));
    await expect.poll(() => field().value).toBe("2027-06-15");
  });

  it("lets the iPhone picker's Reset empty a field the app keeps, as Input does", async () => {
    real = pretendIphone();
    const heard = vi.fn<(value: string) => void>();
    await render(<Kept heard={heard} />);
    // Input keeps the attribute empty, so Reset has nothing to put back (D-547).
    await expect.poll(() => field().getAttribute("value")).toBe("");
    imitateReset(field());
    await expect.poll(() => heard.mock.calls).toEqual([[""]]);
    await expect.poll(() => field().value).toBe("");
  });

  it("puts a field with a first day back to it on the picker's Reset (D-548)", async () => {
    real = pretendIphone();
    const onChange = await show({ defaultValue: "2026-12-28" });
    await userEvent.fill(field(), "2027-01-05");
    imitateReset(field());
    await expect.poll(() => field().value).toBe("2026-12-28");
    expect(onChange.mock.calls.at(-1)).toEqual(["2026-12-28"]);
  });

  it("reports a day outside the limits as the device gives it, and the browser marks it", async () => {
    real = pretendIphone();
    const onChange = await show({ min: "2026-12-01", max: "2026-12-31" });
    await userEvent.fill(field(), "2027-01-05");
    expect(onChange.mock.calls).toEqual([["2027-01-05"]]);
    expect(field().validity.rangeOverflow).toBe(true);
    expect(message.bind(null)).toThrow("no .tl-date-field__message");
  });

  it("never opens tideline's calendar, and is never a text box", async () => {
    real = pretendIphone();
    await show({ defaultValue: "2026-12-28" });
    await userEvent.click(field());
    field().focus();
    await userEvent.keyboard("{ArrowDown}");
    await userEvent.keyboard("{Enter}");
    await pause();
    expect(calendars()).toBe(0);
    expect(document.querySelector("[popover]")).toBeNull();
    expect(field().type).toBe("date");
    expect(document.querySelectorAll('input[type="text"]')).toHaveLength(0);
  });
});

/** Draws the server's HTML, and gives it back with what React complained about. */
function served(props: DateFieldProps): {
  host: HTMLElement;
  complaints: ReturnType<typeof vi.spyOn>[];
  app: React.ReactNode;
} {
  const complaints = [vi.spyOn(console, "error"), vi.spyOn(console, "warn")];
  const host = document.createElement("div");
  document.body.append(host);
  const app = <DateField aria-label="Due" name="due" today={TODAY} {...props} />;
  host.innerHTML = renderToString(app);
  return { host, complaints, app };
}

describe("a page a server drew (AC-4)", () => {
  it("is the device's field, with the words and the icon while empty", () => {
    const { host } = served({});
    const input = asInput(host.querySelector("input"));
    expect(input.type).toBe("date");
    expect(input.dataset.dateField).toBe("pending");
    expect(host.querySelector(".tl-calendar, [popover], .tl-date-field")).toBeNull();
    const picker = input.parentElement;
    expect(picker?.hasAttribute("data-empty")).toBe(true);
    expect(picker?.querySelector(".tl-input__placeholder")?.textContent).toBe("Choose a date");
    host.remove();
  });

  // Only a computer shows the words before the script runs: a phone's own field has its own.
  it.skipIf(isIphone)(
    "shows the words and the icon on a computer before the script runs, not the browser's own text",
    () => {
      const { host } = served({});
      const input = asInput(host.querySelector("input"));
      const words = findIn(".tl-input__placeholder", host);
      const icon = findIn(".tl-input__picker-icon", host);
      expect([getComputedStyle(words).display, getComputedStyle(words).visibility]).toEqual([
        "block",
        "visible",
      ]);
      expect(getComputedStyle(icon).display).toBe("block");
      expect(getComputedStyle(input).color).toBe("rgba(0, 0, 0, 0)");
      // The words lie inside the field's box.
      const [outer, inner] = [input.getBoundingClientRect(), words.getBoundingClientRect()];
      expect(inner.left).toBeGreaterThanOrEqual(outer.left);
      expect(inner.right).toBeLessThanOrEqual(outer.right);
      expect(inner.top).toBeGreaterThanOrEqual(outer.top);
      expect(inner.bottom).toBeLessThanOrEqual(outer.bottom);
      host.remove();
    },
  );

  it.skipIf(isIphone)(
    "keeps a day picked in the server's field before the script ran, and tells the app",
    async () => {
      const onChange = vi.fn<(value: string) => void>();
      const host = document.createElement("div");
      document.body.append(host);
      const app = <DateField aria-label="Due" name="due" today={TODAY} onChange={onChange} />;
      host.innerHTML = renderToString(app);
      asInput(host.querySelector("input")).value = "2026-12-30";
      const root = hydrateRoot(host, app);
      await expect.poll(() => host.querySelector('input[type="text"]')).not.toBeNull();
      expect(asInput(host.querySelector('input[type="text"]')).value).toBe("Dec 30, 2026");
      expect(asInput(host.querySelector('input[type="hidden"]')).value).toBe("2026-12-30");
      await expect.poll(() => onChange.mock.calls).toEqual([["2026-12-30"]]);
      root.unmount();
      host.remove();
    },
  );

  it.skipIf(isIphone)(
    "a value the app sets as the page loads stands, over the one the server drew",
    async () => {
      const heard: string[] = [];
      function Page(): React.ReactNode {
        const [due, setDue] = useState("2026-12-10");
        // As an app does with a saved draft it can only read in the browser.
        useEffect(() => setDue("2027-01-05"), []);
        return (
          <DateField
            aria-label="Due"
            today={TODAY}
            value={due}
            onChange={(value) => {
              heard.push(value);
              setDue(value);
            }}
          />
        );
      }
      const host = document.createElement("div");
      document.body.append(host);
      host.innerHTML = renderToString(<Page />);
      const root = hydrateRoot(host, <Page />);
      await expect.poll(() => host.querySelector('input[type="text"]')).not.toBeNull();
      await expect
        .poll(() => asInput(host.querySelector('input[type="text"]')).value)
        .toBe("Jan 5, 2027");
      await pause();
      expect(heard).toEqual([]);
      root.unmount();
      host.remove();
    },
  );

  it.skipIf(isIphone)("while it has focus, the server's empty field shows what's typed", () => {
    const { host } = served({});
    const input = asInput(host.querySelector("input"));
    input.focus();
    expect(getComputedStyle(input).color).not.toBe("rgba(0, 0, 0, 0)");
    expect(getComputedStyle(findIn(".tl-input__placeholder", host)).visibility).toBe("hidden");
    host.remove();
  });

  it.skipIf(isIphone)("fills its place in a horizontal field", () => {
    const host = document.createElement("div");
    host.style.inlineSize = "600px";
    document.body.append(host);
    host.innerHTML = renderToString(
      <Field label="Due" orientation="horizontal">
        <DateField today={TODAY} />
      </Field>,
    );
    const input = asInput(host.querySelector("input"));
    const [box, inner] = [findIn(".tl-input-picker", host), input].map((part) =>
      part.getBoundingClientRect(),
    );
    expect([inner?.left, inner?.right]).toEqual([box?.left, box?.right]);
    host.remove();
  });

  it.skipIf(isIphone)("a filled one shows its date, not the words", () => {
    const { host } = served({ defaultValue: "2026-12-28" });
    const input = asInput(host.querySelector("input"));
    expect(input.value).toBe("2026-12-28");
    expect(getComputedStyle(findIn(".tl-input__placeholder", host)).visibility).toBe("hidden");
    expect(getComputedStyle(input).color).not.toBe("rgba(0, 0, 0, 0)");
    host.remove();
  });

  it.skipIf(isIphone)(
    "becomes tideline's field on a computer with the same value, with no complaint from React",
    async () => {
      const { host, complaints, app } = served({ defaultValue: "2026-12-28" });
      const root = hydrateRoot(host, app);
      await expect.poll(() => host.querySelector('input[type="text"]')).not.toBeNull();
      expect(asInput(host.querySelector('input[type="text"]')).value).toBe("Dec 28, 2026");
      expect(asInput(host.querySelector('input[type="hidden"]')).value).toBe("2026-12-28");
      expect(host.querySelector('input[type="date"]')).toBeNull();
      expect(complaints.flatMap((spy) => spy.mock.calls)).toEqual([]);
      root.unmount();
      host.remove();
    },
  );

  it("stays the device's field on a phone or tablet, the same element", async () => {
    real = pretendIphone();
    const { host, complaints, app } = served({ defaultValue: "2026-12-28" });
    const input = asInput(host.querySelector("input"));
    const root = hydrateRoot(host, app);
    await expect.poll(() => input.dataset.dateField).toBe("device");
    expect(asInput(host.querySelector("input"))).toBe(input);
    expect(input.type).toBe("date");
    expect(input.value).toBe("2026-12-28");
    expect(complaints.flatMap((spy) => spy.mock.calls)).toEqual([]);
    root.unmount();
    host.remove();
  });
});

// From here on, tideline's own field: an emulated iPhone never draws it.
describe.skipIf(isIphone)("opening the calendar (AC-13, AC-14)", () => {
  it("says Choose a date while empty, and has a button named Open the calendar", async () => {
    await show();
    expect(field().value).toBe("");
    expect(field().placeholder).toBe("Choose a date");
    expect(page.getByRole("button", { name: "Open the calendar" }).elements()).toHaveLength(1);
    expect(calendars()).toBe(0);
  });

  it("opens on a click anywhere in the box, leaves focus there, and typing still works", async () => {
    await show();
    await userEvent.click(field());
    await expect.poll(isOpen).toBe(true);
    expect(document.activeElement).toBe(field());
    expect(opener().getAttribute("aria-expanded")).toBe("true");
    await userEvent.keyboard("12/2");
    expect(field().value).toBe("12/2");
    expect(isOpen()).toBe(true);
    // A second click, to put the caret somewhere, leaves it open.
    await userEvent.click(field());
    await pause();
    expect(isOpen()).toBe(true);
  });

  it("doesn't open when Tab brings focus into the field", async () => {
    await render(
      <>
        <button type="button">Before</button>
        <DateField aria-label="Due" today={TODAY} />
      </>,
    );
    await userEvent.click(page.getByRole("button", { name: "Before" }));
    await userEvent.tab();
    await expect.poll(() => document.activeElement).toBe(field());
    await pause();
    expect(isOpen()).toBe(false);
    expect(calendars()).toBe(0);
  });

  it("Down arrow opens it and moves focus to the chosen day", async () => {
    await show({ defaultValue: "2026-11-05" });
    field().focus();
    await userEvent.keyboard("{ArrowDown}");
    await expect.poll(focusedDay).toBe("2026-11-05");
    expect(isOpen()).toBe(true);
    expect(title()).toBe("November 2026");
  });

  it("Down arrow goes to today in an empty field, or to `defaultMonth`'s day", async () => {
    const first = await render(<DateField aria-label="Due" today={TODAY} />);
    field().focus();
    await userEvent.keyboard("{ArrowDown}");
    await expect.poll(focusedDay).toBe(TODAY);
    await first.unmount();
    await show({ defaultMonth: "2027-03-15" });
    field().focus();
    await userEvent.keyboard("{ArrowDown}");
    await expect.poll(focusedDay).toBe("2027-03-15");
  });

  it("Down arrow with the calendar already open only moves focus into it", async () => {
    await show({ defaultValue: "2026-12-10" });
    await userEvent.click(field());
    await expect.poll(isOpen).toBe(true);
    await userEvent.keyboard("{ArrowDown}");
    await expect.poll(focusedDay).toBe("2026-12-10");
    expect(isOpen()).toBe(true);
  });

  it("the button opens it with focus inside, closes it when it's open, and says which", async () => {
    await show({ defaultValue: "2026-12-10" });
    await userEvent.click(opener());
    await expect.poll(focusedDay).toBe("2026-12-10");
    expect(opener().getAttribute("aria-expanded")).toBe("true");
    expect(opener().getAttribute("aria-controls")).toBe(popup().id);
    expect(opener().getAttribute("aria-haspopup")).toBe("dialog");
    await userEvent.click(opener());
    await expect.poll(isOpen).toBe(false);
    expect(opener().getAttribute("aria-expanded")).toBe("false");
    expect(calendars()).toBe(0);
  });

  it("the button works from the keyboard too", async () => {
    await show({ defaultValue: "2026-12-10" });
    opener().focus();
    await userEvent.keyboard("{Enter}");
    await expect.poll(focusedDay).toBe("2026-12-10");
  });

  it("names the calendar's dialog by its words and the field's label", async () => {
    const first = await render(<DateField aria-label="Due" today={TODAY} />);
    await userEvent.click(field());
    await expect.poll(isOpen).toBe(true);
    expect(popup().getAttribute("role")).toBe("dialog");
    expect(popup().getAttribute("aria-label")).toBe("Choose a date, Due");
    await first.unmount();
    // A Field's label, without the asterisk a screen reader never hears.
    await render(
      <Field label="Starts" required>
        <DateField today={TODAY} text={{ dialog: "Pick a day" }} />
      </Field>,
    );
    await userEvent.click(field());
    await expect.poll(isOpen).toBe(true);
    expect(popup().getAttribute("aria-label")).toBe("Pick a day, Starts");
    expect(page.getByRole("dialog", { name: "Pick a day, Starts" }).elements()).toHaveLength(1);
  });

  it("a disabled field opens nothing", async () => {
    await show({ disabled: true });
    await userEvent.click(field(), { force: true });
    await userEvent.click(opener(), { force: true });
    await pause();
    expect(isOpen()).toBe(false);
    expect(asInput(field()).disabled).toBe(true);
    expect(opener().matches(":disabled")).toBe(true);
  });
});

describe.skipIf(isIphone)("picking (AC-15)", () => {
  it("a picked day fills the field, closes the calendar and puts focus back in the field", async () => {
    const onChange = await show();
    await userEvent.click(opener());
    await expect.poll(focusedDay).toBe(TODAY);
    await userEvent.click(day("2026-12-28"));
    await expect.poll(isOpen).toBe(false);
    expect(onChange.mock.calls).toEqual([["2026-12-28"]]);
    await expect.poll(() => field().value).toBe("Dec 28, 2026");
    expect(document.activeElement).toBe(field());
    expect(calendars()).toBe(0);
  });

  it("Enter on a day picks it the same way", async () => {
    const onChange = await show({ defaultValue: "2026-12-10" });
    field().focus();
    await userEvent.keyboard("{ArrowDown}");
    await expect.poll(focusedDay).toBe("2026-12-10");
    await userEvent.keyboard("{ArrowRight}");
    await expect.poll(focusedDay).toBe("2026-12-11");
    await userEvent.keyboard("{Enter}");
    await expect.poll(isOpen).toBe(false);
    expect(onChange.mock.calls).toEqual([["2026-12-11"]]);
    await expect.poll(() => field().value).toBe("Dec 11, 2026");
    expect(document.activeElement).toBe(field());
  });

  it("Today and Clear set the value, close it and put focus back too", async () => {
    const onChange = await show({ defaultValue: "2026-12-10" });
    await userEvent.click(opener());
    await expect.poll(focusedDay).toBe("2026-12-10");
    await userEvent.click(page.getByRole("button", { name: "Today" }));
    await expect.poll(isOpen).toBe(false);
    await expect.poll(() => field().value).toBe("Dec 24, 2026");
    expect(document.activeElement).toBe(field());
    await userEvent.click(opener());
    await expect.poll(focusedDay).toBe(TODAY);
    await userEvent.click(page.getByRole("button", { name: "Clear" }));
    await expect.poll(isOpen).toBe(false);
    await expect.poll(() => field().value).toBe("");
    expect(document.activeElement).toBe(field());
    expect(onChange.mock.calls).toEqual([[TODAY], [""]]);
  });

  it("picking the day it already has closes the calendar and reports nothing", async () => {
    const onChange = await show({ defaultValue: "2026-12-10" });
    await userEvent.click(opener());
    await expect.poll(focusedDay).toBe("2026-12-10");
    await userEvent.click(day("2026-12-10"));
    await expect.poll(isOpen).toBe(false);
    expect(onChange).not.toHaveBeenCalled();
    expect(document.activeElement).toBe(field());
  });

  it("opens again on the chosen day's month, with the limits and the range the app gave", async () => {
    await show({
      defaultValue: "2026-11-05",
      min: "2026-11-02",
      max: "2026-12-31",
      rangeStart: "2026-11-05",
      rangeEnd: "2026-11-09",
      weekStartsOn: 1,
      locale: "en-GB",
    });
    await userEvent.click(field());
    await expect.poll(isOpen).toBe(true);
    expect(title()).toBe("November 2026");
    expect(day("2026-11-01").matches(":disabled")).toBe(true);
    expect(day("2026-11-07").dataset.between).toBe("");
    expect(findIn(".tl-calendar__weekday").textContent).toBe("Mo");
    expect(day("2026-11-05").getAttribute("aria-label")).toContain("5 November 2026");
  });

  it("a value the app keeps shows what the app keeps, also when it refuses a pick", async () => {
    const heard = vi.fn<(value: string) => void>();
    const screen = await render(<Kept heard={heard} refuse />);
    expect(field().value).toBe("Dec 10, 2026");
    await userEvent.click(opener());
    await expect.poll(focusedDay).toBe("2026-12-10");
    await userEvent.click(day("2026-12-28"));
    await expect.poll(isOpen).toBe(false);
    expect(heard.mock.calls).toEqual([["2026-12-28"]]);
    expect(field().value).toBe("Dec 10, 2026");
    await userEvent.click(screen.getByRole("button", { name: "June" }));
    await expect.poll(() => field().value).toBe("Jun 15, 2027");
  });
});

describe.skipIf(isIphone)("typing a date (AC-16)", () => {
  it.each([
    "12/28/2026",
    "12/28",
    "12/28/26",
    "Dec 28",
    "Dec 28 2026",
    "December 28, 2026",
    "28 Dec 2026",
    "2026-12-28",
  ])("%s and Enter reports that day once, and the text becomes Dec 28, 2026", async (text) => {
    const onChange = await show();
    await enter(text);
    expect(onChange.mock.calls).toEqual([["2026-12-28"]]);
    await expect.poll(() => field().value).toBe("Dec 28, 2026");
    expect(message()).toBe("");
  });

  it("leaving the field reports the typed day once too", async () => {
    const onChange = vi.fn<(value: string) => void>();
    await render(
      <>
        <DateField aria-label="Due" today={TODAY} onChange={onChange} />
        <button type="button">After</button>
      </>,
    );
    field().focus();
    await userEvent.keyboard("1/5");
    expect(onChange).not.toHaveBeenCalled();
    await userEvent.click(page.getByRole("button", { name: "After" }));
    await expect.poll(() => onChange.mock.calls).toEqual([["2027-01-05"]]);
    await expect.poll(() => field().value).toBe("Jan 5, 2027");
  });

  it("reports nothing while typing: the open calendar only shows the month the text reads as", async () => {
    const onChange = await show({ defaultValue: "2026-12-10" });
    await userEvent.click(field());
    await expect.poll(isOpen).toBe(true);
    expect(title()).toBe("December 2026");
    await userEvent.clear(field());
    await userEvent.keyboard("3/9/2027");
    await expect.poll(title).toBe("March 2027");
    expect(onChange).not.toHaveBeenCalled();
    // The chosen day is still the one the field had.
    expect(document.querySelectorAll("[data-chosen]")).toHaveLength(0);
    await userEvent.keyboard("{ArrowDown}");
    await expect.poll(focusedDay).toBe("2027-03-09");
    expect(onChange).not.toHaveBeenCalled();
  });

  it("a day picked while text is being typed replaces the text, reported once", async () => {
    const onChange = await show();
    await userEvent.click(field());
    await expect.poll(isOpen).toBe(true);
    await userEvent.keyboard("1/5");
    await userEvent.click(day("2027-01-20"));
    await expect.poll(isOpen).toBe(false);
    expect(onChange.mock.calls).toEqual([["2027-01-20"]]);
    await expect.poll(() => field().value).toBe("Jan 20, 2027");
  });

  it("without a year it's the nearest of last, this and next year's", async () => {
    const onChange = await show();
    await enter("Jan 5");
    await enter("Dec 30");
    expect(onChange.mock.calls).toEqual([["2027-01-05"], ["2026-12-30"]]);
  });

  it("an emptied field reports no date", async () => {
    const onChange = await show({ defaultValue: "2026-12-10" });
    await enter("");
    expect(onChange.mock.calls).toEqual([[""]]);
    expect(field().value).toBe("");
    expect(message()).toBe("");
  });

  it("the same day typed another way reports nothing, and shows the field's own form", async () => {
    const onChange = await show({ defaultValue: "2026-12-10" });
    await enter("12/10/2026");
    expect(onChange).not.toHaveBeenCalled();
    await expect.poll(() => field().value).toBe("Dec 10, 2026");
  });
});

describe.skipIf(isIphone)("text that isn't a date (AC-18, AC-19)", () => {
  it.each(["13/45", "Feb 30", "next week"])(
    "%s shows the message, marks the field and keeps the app's value",
    async (text) => {
      const heard = vi.fn<(value: string) => void>();
      await render(<Kept heard={heard} />);
      await enter(text);
      await expect.poll(message).toBe("Enter a date like 12/28/2026");
      expect(field().getAttribute("aria-invalid")).toBe("true");
      expect(field().value).toBe(text);
      expect(heard).not.toHaveBeenCalled();
      expect(field().validity.customError).toBe(true);
    },
  );

  it("shows it on leaving the field too", async () => {
    const onChange = vi.fn<(value: string) => void>();
    await render(
      <>
        <DateField aria-label="Due" today={TODAY} onChange={onChange} />
        <button type="button">After</button>
      </>,
    );
    field().focus();
    await userEvent.keyboard("13/45");
    expect(message()).toBe("");
    await userEvent.click(page.getByRole("button", { name: "After" }));
    await expect.poll(message).toBe("Enter a date like 12/28/2026");
    expect(onChange).not.toHaveBeenCalled();
  });

  it("2/30 typed key by key reports nothing at any point", async () => {
    const onChange = await show();
    field().focus();
    await userEvent.keyboard("2");
    await userEvent.keyboard("/");
    await userEvent.keyboard("3");
    await userEvent.keyboard("0");
    expect(onChange).not.toHaveBeenCalled();
    expect(message()).toBe("");
    await userEvent.keyboard("{Enter}");
    await expect.poll(message).toBe("Enter a date like 12/28/2026");
    expect(onChange).not.toHaveBeenCalled();
  });

  it("a day outside the limits says which way, and reports nothing", async () => {
    const onChange = await show({ min: "2026-12-01", max: "2026-12-31" });
    await enter("11/30/2026");
    await expect.poll(message).toBe("Enter Dec 1, 2026 or later");
    await enter("1/1/2027");
    await expect.poll(message).toBe("Enter Dec 31, 2026 or earlier");
    expect(field().getAttribute("aria-invalid")).toBe("true");
    expect(onChange).not.toHaveBeenCalled();
    await enter("12/1/2026");
    await expect.poll(message).toBe("");
    expect(onChange.mock.calls).toEqual([["2026-12-01"]]);
  });

  it("the message joins the field's description after a Field's hint and error, and is announced", async () => {
    await render(
      <Field label="Due" hint="Any day this month." error="Due is needed.">
        <DateField today={TODAY} aria-describedby="more" />
      </Field>,
    );
    const before = (field().getAttribute("aria-describedby") ?? "").split(" ");
    expect(before).toHaveLength(3);
    await enter("13/45");
    await expect.poll(message).toBe("Enter a date like 12/28/2026");
    const ids = (field().getAttribute("aria-describedby") ?? "").split(" ");
    expect(ids.slice(0, 3)).toEqual(before);
    expect(ids).toHaveLength(4);
    const said = findIn(".tl-date-field__message");
    expect(ids[3]).toBe(said.id);
    expect(said.getAttribute("aria-live")).toBe("polite");
    expect(document.getElementById(ids[0] ?? "")?.textContent).toBe("Any day this month.");
    expect(document.getElementById(ids[1] ?? "")?.textContent).toBe("Due is needed.");
  });

  it("the message is there, empty, before it's needed, and takes no room", async () => {
    await show();
    const said = findIn(".tl-date-field__message");
    expect(said.textContent).toBe("");
    expect(said.getBoundingClientRect().height).toBe(0);
    expect(field().hasAttribute("aria-describedby")).toBe(false);
    expect(field().hasAttribute("aria-invalid")).toBe(false);
    const tall = findIn(".tl-date-field").getBoundingClientRect().height;
    expect(tall).toBe(field().getBoundingClientRect().height);
  });

  it("a long message wraps under the field and never widens it", async () => {
    await show({ text: { invalid: () => "This is not a date that this field can read at all" } });
    const wide = findIn(".tl-date-field").getBoundingClientRect().width;
    await enter("13/45");
    await expect.poll(message).toContain("This is not a date");
    expect(findIn(".tl-date-field").getBoundingClientRect().width).toBe(wide);
    expect(findIn(".tl-date-field__message").getBoundingClientRect().width).toBe(wide);
  });

  it("a form the browser checks won't send it; fixing the text sends the day", async () => {
    const onSubmit = vi.fn<(event: React.SubmitEvent<HTMLFormElement>) => void>((event) => {
      event.preventDefault();
    });
    await render(
      <form onSubmit={onSubmit}>
        <DateField aria-label="Due" name="due" today={TODAY} defaultValue="2026-12-10" />
        <button type="submit">Save</button>
      </form>,
    );
    const form = theForm();
    await enter("13/45");
    await expect.poll(message).toBe("Enter a date like 12/28/2026");
    expect(onSubmit).not.toHaveBeenCalled();
    expect(form.checkValidity()).toBe(false);
    // What the form would send is still the day it had.
    expect(new FormData(form).get("due")).toBe("2026-12-10");
    await enter("12/28");
    await expect.poll(() => onSubmit.mock.calls.length).toBe(1);
    expect(new FormData(form).get("due")).toBe("2026-12-28");
    expect(form.checkValidity()).toBe(true);
  });

  it("a `noValidate` form asks the field, through its ref", async () => {
    const asked: boolean[] = [];
    function Page(): React.ReactNode {
      const ref = useRef<HTMLInputElement>(null);
      return (
        <form
          noValidate
          onSubmit={(event) => {
            event.preventDefault();
            asked.push(ref.current?.checkValidity() ?? true);
          }}
        >
          <DateField ref={ref} aria-label="Due" today={TODAY} />
          <button type="submit">Save</button>
        </form>
      );
    }
    await render(<Page />);
    await enter("13/45");
    await expect.poll(() => asked).toEqual([false]);
    await enter("12/28");
    await expect.poll(() => asked).toEqual([false, true]);
  });

  it.each([
    ["fixing the text", async () => userEvent.keyboard("{Backspace}{Backspace}{Backspace}28")],
    ["emptying the text", async () => userEvent.clear(field())],
    [
      "a pick",
      async () => {
        await userEvent.click(opener());
        await expect.poll(isOpen).toBe(true);
        await userEvent.click(day("2026-12-28"));
      },
    ],
    [
      "Today",
      async () => {
        await userEvent.click(opener());
        await expect.poll(isOpen).toBe(true);
        await userEvent.click(page.getByRole("button", { name: "Today" }));
      },
    ],
    ["a form's reset", async () => userEvent.click(page.getByRole("button", { name: "Reset" }))],
    ["a new value", async () => userEvent.click(page.getByRole("button", { name: "June" }))],
  ])("%s removes the message and the block", async (_name, fix) => {
    const heard = vi.fn<(value: string) => void>();
    await render(
      <form onSubmit={(event) => event.preventDefault()}>
        <Kept heard={heard} />
        <button type="reset">Reset</button>
      </form>,
    );
    await enter("12/45");
    await expect.poll(message).toBe("Enter a date like 12/28/2026");
    await fix();
    await expect.poll(message).toBe("");
    expect(field().hasAttribute("aria-invalid")).toBe(false);
    expect(field().validity.customError).toBe(false);
    expect(theForm().checkValidity()).toBe(true);
  });

  it("Clear takes a chosen day and its message away", async () => {
    const onChange = await show({ defaultValue: "2026-12-10" });
    await enter("13/45");
    await expect.poll(message).toBe("Enter a date like 12/28/2026");
    await userEvent.click(opener());
    await expect.poll(isOpen).toBe(true);
    await userEvent.click(page.getByRole("button", { name: "Clear" }));
    await expect.poll(message).toBe("");
    expect(field().value).toBe("");
    expect(onChange.mock.calls).toEqual([[""]]);
  });

  it("the app's own invalid mark stays when there's no message", async () => {
    await show({ "aria-invalid": true });
    expect(field().getAttribute("aria-invalid")).toBe("true");
    expect(field().validity.customError).toBe(false);
  });
});

describe.skipIf(isIphone)("another language (AC-17, AC-20)", () => {
  it("British English reads 1/2 as 1 February, and says so its own way", async () => {
    const onChange = await show({ locale: "en-GB" });
    await enter("1/2");
    expect(onChange.mock.calls).toEqual([["2027-02-01"]]);
    await expect.poll(() => field().value).toBe("1 Feb 2027");
    await enter("13/13");
    await expect.poll(message).toBe("Enter a date like 28/12/2026");
    await userEvent.clear(field());
    await userEvent.click(field());
    await expect.poll(isOpen).toBe(true);
    expect(day("2027-02-01").getAttribute("aria-label")).toContain("1 February 2027");
  });

  it.each([
    ["de-DE", "28. Dezember 2026"],
    ["fr-FR", "28 décembre 2026"],
    ["es-ES", "28 de diciembre de 2026"],
    ["ja-JP", "2026年12月28日"],
  ])("%s reads %s, and reads back what it then shows", async (locale, text) => {
    const onChange = await show({ locale });
    await enter(text);
    expect(onChange.mock.calls).toEqual([["2026-12-28"]]);
    await expect.poll(() => field().value).toContain("28");
    const shown = field().value;
    // Edited and put back by hand, then changed by a day: both read.
    await enter(shown.replace("28", "27"));
    expect(onChange.mock.calls).toEqual([["2026-12-28"], ["2026-12-27"]]);
    expect(message()).toBe("");
  });

  it("takes every word from `text`", async () => {
    await show({
      placeholder: "Datum wählen",
      locale: "de-DE",
      text: {
        openCalendar: "Kalender öffnen",
        dialog: "Datum wählen",
        invalid: (example) => `Datum wie ${example} eingeben`,
        tooEarly: (min) => `${min} oder später`,
        tooLate: (max) => `${max} oder früher`,
        clear: "Leeren",
        today: "Heute",
      },
      min: "2026-12-01",
      max: "2026-12-31",
    });
    expect(field().placeholder).toBe("Datum wählen");
    await enter("quatsch");
    await expect.poll(message).toBe("Datum wie 28.12.2026 eingeben");
    await enter("30.11.2026");
    await expect.poll(message).toBe("1. Dez. 2026 oder später");
    await enter("1.1.2027");
    await expect.poll(message).toBe("31. Dez. 2026 oder früher");
    await userEvent.click(findIn('button[aria-label="Kalender öffnen"]'));
    await expect.poll(isOpen).toBe(true);
    expect(popup().getAttribute("aria-label")).toBe("Datum wählen, Due");
    expect(page.getByRole("button", { name: "Heute" }).elements()).toHaveLength(1);
    expect(page.getByRole("button", { name: "Leeren" }).elements()).toHaveLength(1);
  });
});

/** A format tideline can't read. */
const week = (value: string): string => `Week 52, day ${value.slice(8)}`;

describe.skipIf(isIphone)("the field reads back what it shows (AC-21)", () => {
  it("focusing and leaving, or Enter, without a change reports nothing and shows no message", async () => {
    const onChange = vi.fn<(value: string) => void>();
    await render(
      <>
        <DateField
          aria-label="Due"
          today={TODAY}
          defaultValue="2026-12-28"
          formatDate={week}
          onChange={onChange}
        />
        <button type="button">After</button>
      </>,
    );
    expect(field().value).toBe("Week 52, day 28");
    field().focus();
    await userEvent.keyboard("{Enter}");
    await userEvent.click(page.getByRole("button", { name: "After" }));
    await pause();
    expect(onChange).not.toHaveBeenCalled();
    expect(message()).toBe("");
    expect(field().value).toBe("Week 52, day 28");
  });

  it("typing and undoing it reports nothing and shows no message", async () => {
    const onChange = await show({ defaultValue: "2026-12-28", formatDate: week });
    field().focus();
    await userEvent.keyboard("{End}x");
    expect(field().value).toBe("Week 52, day 28x");
    await userEvent.keyboard("{Backspace}{Enter}");
    await pause();
    expect(onChange).not.toHaveBeenCalled();
    expect(message()).toBe("");
    expect(field().validity.customError).toBe(false);
  });

  it("changed text goes to the app's `parseDate` first, then to tideline", async () => {
    const parseDate = vi.fn<(text: string) => string | null>((text) => {
      const found = /^Week 52, day (\d\d)$/.exec(text);
      return found === null ? null : `2026-12-${found[1] ?? ""}`;
    });
    const onChange = await show({ defaultValue: "2026-12-28", formatDate: week, parseDate });
    await enter("Week 52, day 27");
    expect(onChange.mock.calls).toEqual([["2026-12-27"]]);
    await expect.poll(() => field().value).toBe("Week 52, day 27");
    // What the app doesn't read, tideline does.
    await enter("12/29/2026");
    expect(onChange.mock.calls).toEqual([["2026-12-27"], ["2026-12-29"]]);
    await expect.poll(() => field().value).toBe("Week 52, day 29");
    // What neither reads is not a date.
    await enter("Week 53");
    await expect.poll(message).toBe("Enter a date like 12/28/2026");
    expect(parseDate).toHaveBeenCalledWith("Week 53");
  });

  it("ignores an answer from `parseDate` that isn't a day", async () => {
    const onChange = await show({ parseDate: () => "soon" });
    await enter("12/28");
    expect(onChange.mock.calls).toEqual([["2026-12-28"]]);
  });
});

/** A form with the field between two buttons. */
function InForm({
  onSubmit,
}: {
  onSubmit: (event: React.SubmitEvent<HTMLFormElement>) => void;
}): React.ReactNode {
  return (
    <form onSubmit={onSubmit}>
      <button type="button">Before</button>
      <DateField aria-label="Due" name="due" today={TODAY} defaultValue="2026-12-10" />
      <button type="submit">Save</button>
    </form>
  );
}
const submitted = (): ReturnType<
  typeof vi.fn<(event: React.SubmitEvent<HTMLFormElement>) => void>
> =>
  vi.fn<(event: React.SubmitEvent<HTMLFormElement>) => void>((event) => {
    event.preventDefault();
  });

describe.skipIf(isIphone)("keys in the field (AC-24)", () => {
  it("Tab closes the open calendar and moves on", async () => {
    await render(<InForm onSubmit={submitted()} />);
    await userEvent.click(field());
    await expect.poll(isOpen).toBe(true);
    await userEvent.tab();
    await expect.poll(isOpen).toBe(false);
    await expect.poll(() => document.activeElement).toBe(opener());
    await userEvent.tab();
    await expect.poll(() => document.activeElement?.textContent).toBe("Save");
  });

  it("Shift+Tab closes it and moves back", async () => {
    await render(<InForm onSubmit={submitted()} />);
    await userEvent.click(field());
    await expect.poll(isOpen).toBe(true);
    await userEvent.tab({ shift: true });
    await expect.poll(isOpen).toBe(false);
    await expect.poll(() => document.activeElement?.textContent).toBe("Before");
  });

  it("Enter with the calendar open takes the text and closes it, without sending the form", async () => {
    const onSubmit = submitted();
    await render(<InForm onSubmit={onSubmit} />);
    await userEvent.click(field());
    await expect.poll(isOpen).toBe(true);
    await userEvent.clear(field());
    await userEvent.keyboard("12/28{Enter}");
    await expect.poll(isOpen).toBe(false);
    await expect.poll(() => field().value).toBe("Dec 28, 2026");
    await pause();
    expect(onSubmit).not.toHaveBeenCalled();
    expect(document.activeElement).toBe(field());
    // The next Enter, with it closed, sends the form with the new day.
    await userEvent.keyboard("{Enter}");
    await expect.poll(() => onSubmit.mock.calls.length).toBe(1);
    expect(new FormData(theForm()).get("due")).toBe("2026-12-28");
  });

  it("Enter with the calendar closed takes the text and the form is sent with it", async () => {
    const sent: (FormDataEntryValue | null)[] = [];
    await render(
      <InForm
        onSubmit={(event) => {
          event.preventDefault();
          sent.push(new FormData(event.currentTarget).get("due"));
        }}
      />,
    );
    await enter("1/5/2027");
    await expect.poll(() => sent).toEqual(["2027-01-05"]);
  });

  it("leaves a key the app has taken alone", async () => {
    await show({
      onKeyDown: (event) => {
        if (event.key === "ArrowDown") {
          event.preventDefault();
        }
      },
    });
    field().focus();
    await userEvent.keyboard("{ArrowDown}");
    await pause();
    expect(isOpen()).toBe(false);
  });
});

describe.skipIf(isIphone)("in a form (AC-26, AC-32)", () => {
  it("submits the day under its name, never the shown text, and nothing without a name", async () => {
    await render(
      <form>
        <DateField aria-label="Due" name="due" today={TODAY} defaultValue="2026-12-28" />
        <DateField aria-label="Starts" today={TODAY} defaultValue="2026-12-01" />
      </form>,
    );
    const form = theForm();
    expect(Object.fromEntries(new FormData(form))).toEqual({ due: "2026-12-28" });
    expect(document.querySelectorAll('input[type="text"][name]')).toHaveLength(0);
    expect(document.querySelectorAll('input[type="hidden"]')).toHaveLength(1);
  });

  it("an empty field submits an empty value", async () => {
    await render(
      <form>
        <DateField aria-label="Due" name="due" today={TODAY} />
      </form>,
    );
    expect(Object.fromEntries(new FormData(theForm()))).toEqual({
      due: "",
    });
  });

  it("a form's reset puts back the first day, and drops what was typed", async () => {
    const onChange = vi.fn<(value: string) => void>();
    await render(
      <form onSubmit={(event) => event.preventDefault()}>
        <DateField
          aria-label="Due"
          name="due"
          today={TODAY}
          defaultValue="2026-12-10"
          onChange={onChange}
        />
        <button type="reset">Reset</button>
      </form>,
    );
    await enter("12/28");
    await expect.poll(() => field().value).toBe("Dec 28, 2026");
    field().focus();
    await userEvent.keyboard("x");
    await userEvent.click(page.getByRole("button", { name: "Reset" }));
    await expect.poll(() => field().value).toBe("Dec 10, 2026");
    expect(new FormData(theForm()).get("due")).toBe("2026-12-10");
    expect(message()).toBe("");
  });

  it.each([
    ["one the app keeps from the rest of the page is a reset all the same", false, "Dec 10, 2026"],
    ["one the app refuses changes nothing", true, "soon"],
  ])("a form's reset: %s", async (_, refused, after) => {
    await render(
      <form>
        <DateField aria-label="Due" today={TODAY} defaultValue="2026-12-10" />
        <button type="reset">Reset</button>
      </form>,
    );
    theForm().addEventListener("reset", (event) => {
      event.stopPropagation();
      if (refused) {
        event.preventDefault();
      }
    });
    await enter("soon");
    await userEvent.click(page.getByRole("button", { name: "Reset" }));
    await pause();
    await expect.poll(() => field().value).toBe(after);
  });

  it("`required` and empty blocks a form the browser checks", async () => {
    const onSubmit = vi.fn<(event: React.SubmitEvent<HTMLFormElement>) => void>((event) => {
      event.preventDefault();
    });
    await render(
      <form onSubmit={onSubmit}>
        <DateField aria-label="Due" name="due" today={TODAY} required />
        <button type="submit">Save</button>
      </form>,
    );
    expect(field().required).toBe(true);
    expect(theForm().checkValidity()).toBe(false);
    field().focus();
    await userEvent.keyboard("{Enter}");
    await pause();
    expect(onSubmit).not.toHaveBeenCalled();
    await enter("12/28");
    await expect.poll(() => onSubmit.mock.calls.length).toBe(1);
  });

  it("a disabled field is greyed, and submits nothing", async () => {
    await render(
      <form>
        <DateField aria-label="Due" name="due" today={TODAY} defaultValue="2026-12-28" disabled />
      </form>,
    );
    expect(Object.fromEntries(new FormData(theForm()))).toEqual({});
    expect(field().disabled).toBe(true);
    expect(getComputedStyle(field()).opacity).toBe("0.5");
    expect(opener().matches(":disabled")).toBe(true);
  });

  it("in a Field, the label names the box, hint and error describe it, and required marks it", async () => {
    await render(
      <Field label="Due" hint="Any day." error="Due is needed." required>
        <DateField name="due" today={TODAY} />
      </Field>,
    );
    const input = field();
    expect(page.getByRole("textbox", { name: "Due" }).elements()).toEqual([input]);
    expect(input.labels).toHaveLength(1);
    const described = (input.getAttribute("aria-describedby") ?? "")
      .split(" ")
      .map((id) => document.getElementById(id)?.textContent);
    expect(described).toEqual(["Any day.", "Due is needed."]);
    expect(input.getAttribute("aria-invalid")).toBe("true");
    expect(input.getAttribute("aria-required")).toBe("true");
    // A Field's `required` is for screen readers: the browser blocks nothing by it.
    expect(input.required).toBe(false);
    // The hidden field that carries the name stays out of all of it.
    const hidden = asInput(findIn('input[type="hidden"]'));
    expect([hidden.id, hidden.getAttribute("aria-describedby")]).toEqual(["", null]);
  });

  it("clicking a Field's label puts focus in the box, and doesn't open the calendar", async () => {
    await render(
      <Field label="Due">
        <DateField today={TODAY} />
      </Field>,
    );
    await userEvent.click(findIn("label"));
    await expect.poll(() => document.activeElement).toBe(field());
    await pause();
    expect(isOpen()).toBe(false);
    // A click in the box itself still opens it.
    await userEvent.click(field());
    await expect.poll(isOpen).toBe(true);
  });

  it("tells the app of a blur after the typed date, so a check on blur sees the new one", async () => {
    const seen: string[] = [];
    await render(
      <>
        <DateField
          aria-label="Due"
          today={TODAY}
          onChange={(value) => seen.push(value)}
          onBlur={() => seen.push("blur")}
        />
        <button type="button">After</button>
      </>,
    );
    await userEvent.click(field());
    await userEvent.keyboard("12/28");
    await userEvent.click(page.getByRole("button", { name: "After" }));
    await expect.poll(() => seen).toEqual(["2026-12-28", "blur"]);
    // Into the calendar isn't leaving the field: no blur for the app until focus goes elsewhere.
    seen.length = 0;
    field().focus();
    await userEvent.keyboard("{ArrowDown}");
    await expect.poll(focusedDay).toBe("2026-12-28");
    await pause();
    expect(seen).toEqual([]);
    // Leaving from the calendar is leaving the field: one blur, after the text typed before.
    await userEvent.click(page.getByRole("button", { name: "After" }));
    await expect.poll(() => seen).toEqual(["blur"]);
    seen.length = 0;
    field().focus();
    await userEvent.keyboard("{Control>}a{/Control}12/30{ArrowDown}");
    await expect.poll(focusedDay).toBe("2026-12-30");
    await userEvent.click(page.getByRole("button", { name: "After" }));
    await expect.poll(() => seen).toEqual(["2026-12-30", "blur"]);
  });

  it("takes the typed date on Ctrl+Enter before the app's own key handler, whose shortcut saves", async () => {
    const saved: string[] = [];
    function Page(): React.ReactNode {
      const [due, setDue] = useState("");
      const form = useRef<HTMLFormElement>(null);
      return (
        <form ref={form} onSubmit={(event) => event.preventDefault()}>
          <DateField
            aria-label="Due"
            name="due"
            today={TODAY}
            value={due}
            onChange={setDue}
            onKeyDown={(event) => {
              if (event.key === "Enter" && event.ctrlKey && form.current !== null) {
                event.preventDefault();
                const sent = new FormData(form.current).get("due");
                saved.push(typeof sent === "string" ? sent : "");
              }
            }}
          />
        </form>
      );
    }
    await render(<Page />);
    field().focus();
    await userEvent.keyboard("12/28");
    await userEvent.keyboard("{Control>}{Enter}{/Control}");
    await expect.poll(() => saved).toEqual(["2026-12-28"]);
    expect(field().value).toBe("Dec 28, 2026");
  });

  it("a message about a limit goes when the app moves the limit", async () => {
    const onChange = vi.fn<(value: string) => void>();
    const withMax = (max: string): React.ReactNode => (
      <form>
        <DateField aria-label="Due" name="due" today={TODAY} max={max} onChange={onChange} />
        <button type="button">After</button>
      </form>
    );
    const screen = await render(withMax("2026-12-31"));
    await userEvent.click(field());
    await userEvent.keyboard("1/5/2027");
    await userEvent.click(page.getByRole("button", { name: "After" }));
    await expect.poll(message).toBe("Enter Dec 31, 2026 or earlier");
    expect(onChange).not.toHaveBeenCalled();
    await screen.rerender(withMax("2027-01-31"));
    await expect.poll(message).toBe("");
    // The text that's now allowed is taken, so the form never sends an older day than the box shows.
    await expect.poll(() => onChange.mock.calls).toEqual([["2027-01-05"]]);
    await expect.poll(() => field().value).toBe("Jan 5, 2027");
    expect(new FormData(theForm()).get("due")).toBe("2027-01-05");
    expect(field().getAttribute("aria-invalid")).toBeNull();
    expect(field().validity.valid).toBe(true);
  });

  it("a read-only field opens no calendar and changes nothing", async () => {
    const onChange = await show({ readOnly: true, defaultValue: "2026-12-10" });
    expect(field().readOnly).toBe(true);
    expect(opener().matches(":disabled")).toBe(true);
    await userEvent.click(field());
    await userEvent.keyboard("{ArrowDown}");
    await pause();
    expect(isOpen()).toBe(false);
    expect(calendars()).toBe(0);
    expect(onChange).not.toHaveBeenCalled();
    expect(field().value).toBe("Dec 10, 2026");
  });

  it("names the calendar after a field named with aria-labelledby", async () => {
    await render(
      <>
        <span id="due-words">Due back</span>
        <DateField aria-labelledby="due-words" today={TODAY} />
      </>,
    );
    await userEvent.click(field());
    await expect.poll(isOpen).toBe(true);
    expect(page.getByRole("dialog", { name: "Choose a date, Due back" }).elements()).toHaveLength(
      1,
    );
  });

  it("passes ref, id, class, handlers and other attributes to the text box", async () => {
    const seen: string[] = [];
    let node: HTMLInputElement | null = null;
    await render(
      <>
        <DateField
          ref={(input) => {
            node = input;
          }}
          id="due-day"
          className="mine"
          aria-label="Due"
          data-testid="control"
          today={TODAY}
          onFocus={() => seen.push("focus")}
          onBlur={() => seen.push("blur")}
        />
        <button type="button">After</button>
      </>,
    );
    const input = field();
    expect(node).toBe(input);
    expect([input.id, input.className, input.dataset.testid]).toEqual([
      "due-day",
      "tl-control tl-input mine",
      "control",
    ]);
    input.focus();
    await userEvent.click(page.getByRole("button", { name: "After" }));
    expect(seen).toEqual(["focus", "blur"]);
  });

  it("turns off the browser's autofill, autocorrect, capitals and spelling marks (AC-32)", async () => {
    await show();
    const input = field();
    expect([
      input.getAttribute("autocomplete"),
      input.getAttribute("autocorrect"),
      input.getAttribute("autocapitalize"),
      input.getAttribute("spellcheck"),
    ]).toEqual(["off", "off", "none", "false"]);
  });

  it("keeps each as the app sets it (AC-32)", async () => {
    await show({
      autoComplete: "bday",
      autoCorrect: "on",
      autoCapitalize: "words",
      spellCheck: true,
    });
    const input = field();
    expect([
      input.getAttribute("autocomplete"),
      input.getAttribute("autocorrect"),
      input.getAttribute("autocapitalize"),
      input.getAttribute("spellcheck"),
    ]).toEqual(["bday", "on", "words", "true"]);
  });

  it("waits for focus inside the calendar before the next key, as its own tests do", async () => {
    await show({ defaultValue: "2026-12-10" });
    await userEvent.click(opener());
    await focusInside(() => document.querySelector(".tl-calendar"));
    await userEvent.keyboard("{PageDown}");
    await expect.poll(title).toBe("January 2027");
    expect(isOpen()).toBe(true);
  });
});
