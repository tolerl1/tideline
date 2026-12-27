// Calendar in a real browser: its size, months, picking, limits, keys, names, looks and contrast.
import "../../tokens.css";
import "../../components.css";
import { useState } from "react";
import { page, userEvent } from "vitest/browser";
import { render } from "vitest-browser-react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { contrast, resolveToken } from "../../../test/color.js";
import { hasTouch, isChromium, isIphone, setMedia, setTouch } from "../../../test/emulate.js";
import { findIn } from "../../../test/find.js";
import { colorsOf, setForcedColors, systemColor } from "../../../test/forced-colors.js";
import {
  paint,
  paintedBackground,
  sequentially,
  textContrast,
  whileForced,
} from "../../../test/states.js";
import { PALETTES, THEMES } from "../../tokens/palettes.js";
import { Card } from "../card/Card.js";
import { Calendar, type CalendarProps } from "./Calendar.js";
import { deviceToday } from "./days.js";

const root = document.documentElement;

/** Made-up days: today is Thursday, December 24, 2026. */
const TODAY = "2026-12-24";

afterEach(() => {
  root.removeAttribute("data-palette");
  root.removeAttribute("data-theme");
  root.removeAttribute("dir");
});

const calendar = (): HTMLElement => findIn(".tl-calendar");
const title = (): string => findIn(".tl-calendar__title").textContent;
/** A button, or the test fails. */
function asButton(element: Element | null): HTMLButtonElement {
  if (!(element instanceof HTMLButtonElement)) {
    throw new Error("not a button");
  }
  return element;
}
const day = (text: string): HTMLButtonElement =>
  asButton(findIn(`.tl-calendar__day[data-day="${text}"]`));
const days = (): HTMLButtonElement[] => [
  ...document.querySelectorAll<HTMLButtonElement>(".tl-calendar__day"),
];
const weeks = (): number => document.querySelectorAll(".tl-calendar__week").length - 1;
const button = (name: string): HTMLButtonElement =>
  asButton(page.getByRole("button", { name, exact: true }).element());
/** The day the keyboard is on, once focus is in the grid. */
const focusedDay = (): string | undefined =>
  document.activeElement instanceof HTMLElement ? document.activeElement.dataset.day : undefined;
const box = (element: Element): DOMRect => element.getBoundingClientRect();
const BUTTONS = ["Previous month", "Next month", "Clear", "Today"];
const weekdayNames = (): (string | null)[] =>
  [...document.querySelectorAll(".tl-calendar__weekday")].map((each) => each.textContent);
/** The named values that are under a minimum: none when everything reads. */
const below = (
  found: readonly (readonly [name: string, value: number])[],
  least: number,
): string[] =>
  found.filter(([, value]) => value < least).map(([name, value]) => `${name}: ${value.toFixed(2)}`);
/** A calendar with every kind of day: this month's, a neighbor's, today, chosen and in a range. */
const everyKind = async (): Promise<void> => {
  await show({ defaultValue: "2026-12-10", rangeStart: "2026-11-29", rangeEnd: "2026-12-03" });
};
/** Tab from the page to the grid's day, so the browser shows focus rings. */
async function tabToGrid(lands: string): Promise<void> {
  await userEvent.tab();
  await userEvent.tab();
  await userEvent.tab();
  await expect.poll(focusedDay).toBe(lands);
}

/** A calendar that keeps its own day and reports each pick. */
async function show(
  props: CalendarProps = {},
): Promise<ReturnType<typeof vi.fn<(value: string) => void>>> {
  const onChange = vi.fn<(value: string) => void>();
  await render(<Calendar today={TODAY} onChange={onChange} {...props} />);
  return onChange;
}

/** Puts focus on the grid's one Tab stop. */
async function enterGrid(): Promise<void> {
  findIn('.tl-calendar__day[tabindex="0"]').focus();
  await expect.poll(focusedDay).toBeDefined();
}

describe("size and parts (AC-5)", () => {
  // An emulated iPhone's pointer is always a finger: its 44px days are the touch test's, below.
  it.skipIf(isIphone).each([1280, 700, 400])(
    "is 222px wide with 28px days and buttons in a %ipx window with a mouse",
    async (width) => {
      await page.viewport(width, 800);
      await show({ defaultValue: "2026-12-28" });
      expect(box(calendar()).width).toBe(222);
      for (const each of days()) {
        expect(box(each).width).toBe(28);
        expect(box(each).height).toBe(28);
      }
      expect(BUTTONS.map((name) => box(button(name)).height)).toEqual([28, 28, 28, 28]);
      expect(box(button("Previous month")).width).toBe(28);
    },
  );

  it("has the month centered between its two arrows, the only buttons that change month", async () => {
    await show();
    const [previous, heading, next] = [
      box(button("Previous month")),
      box(findIn(".tl-calendar__title")),
      box(button("Next month")),
    ];
    expect(previous.right).toBeLessThanOrEqual(heading.left);
    expect(heading.right).toBeLessThanOrEqual(next.left);
    const middle = box(calendar()).left + box(calendar()).width / 2;
    expect(Math.abs(heading.left + heading.width / 2 - middle)).toBeLessThan(0.5);
    expect(getComputedStyle(findIn(".tl-calendar__title")).textAlign).toBe("center");
    // The title is words, not a control, and there's no list of months or years.
    expect(findIn(".tl-calendar__title").closest("button, select, a")).toBeNull();
    expect(
      calendar().querySelectorAll("select, input, [role=listbox], [role=combobox]"),
    ).toHaveLength(0);
    const buttons = [...calendar().querySelectorAll("button:not(.tl-calendar__day)")];
    expect(buttons.map((each) => each.getAttribute("aria-label") ?? each.textContent)).toEqual([
      "Previous month",
      "Next month",
      "Clear",
      "Today",
    ]);
  });

  it("has a soft edge from --popover-border and no lines inside", async () => {
    await show({ defaultValue: "2026-12-28" });
    const style = getComputedStyle(calendar());
    expect(style.borderTopWidth).toBe("1px");
    expect(paint(style.borderTopColor)).toEqual(resolveToken("popover-border"));
    for (const part of calendar().querySelectorAll("*")) {
      const own = getComputedStyle(part);
      const lines = [
        own.borderTopWidth,
        own.borderBottomWidth,
        own.borderLeftWidth,
        own.borderRightWidth,
      ];
      expect(lines).toEqual(["0px", "0px", "0px", "0px"]);
    }
  });

  it.runIf(hasTouch)(
    "on a touch screen its days and buttons are 44px tall and it's up to 334px wide",
    async () => {
      await setTouch(true);
      await page.viewport(800, 900);
      await show({ defaultValue: "2026-12-28" });
      await expect.poll(() => box(calendar()).width).toBe(334);
      for (const each of days()) {
        expect(box(each).height).toBe(44);
        expect(box(each).width).toBe(44);
      }
      expect(BUTTONS.map((name) => box(button(name)).height)).toEqual([44, 44, 44, 44]);
      expect(box(button("Previous month")).width).toBe(44);
    },
  );

  it.runIf(hasTouch)(
    "in a card on a 320px touch screen its columns narrow to fit, and nothing is cut off",
    async () => {
      await setTouch(true);
      await page.viewport(320, 700);
      await render(
        <div style={{ padding: 16 }}>
          <Card>
            <Calendar today={TODAY} defaultValue="2026-08-28" />
          </Card>
        </div>,
      );
      const card = findIn(".tl-card");
      const inside = box(card).width - parseFloat(getComputedStyle(card).paddingLeft) * 2;
      await expect.poll(() => box(calendar()).width).toBeLessThanOrEqual(inside);
      expect(box(calendar()).right).toBeLessThanOrEqual(box(card).right);
      expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(320);
      for (const each of days()) {
        expect(box(each).height).toBe(44);
        expect(box(each).width).toBeGreaterThanOrEqual(30);
        expect(box(each).left).toBeGreaterThanOrEqual(box(calendar()).left);
        expect(box(each).right).toBeLessThanOrEqual(box(calendar()).right);
        // The number fits its column.
        expect(each.scrollWidth).toBeLessThanOrEqual(each.clientWidth);
      }
      for (const name of document.querySelectorAll<HTMLElement>(".tl-calendar__weekday")) {
        expect(name.scrollWidth).toBeLessThanOrEqual(name.clientWidth);
      }
      expect(box(button("Today")).right).toBeLessThanOrEqual(box(calendar()).right);
    },
  );
});

describe("months (AC-6)", () => {
  it.each([
    ["2026-02-10", 4, "February 2026"],
    ["2026-04-10", 5, "April 2026"],
    ["2026-08-10", 6, "August 2026"],
  ])("the month of %s shows %i weeks", async (value, rows, name) => {
    await show({ defaultValue: value });
    expect(title()).toBe(name);
    expect(weeks()).toBe(rows);
    expect(days()).toHaveLength(rows * 7);
  });

  it("February has a 29th in 2024 and not in 2026", async () => {
    const first = await render(<Calendar today={TODAY} defaultMonth="2024-02-10" />);
    expect(day("2024-02-29").dataset.outside).toBeUndefined();
    await first.unmount();
    await render(<Calendar today={TODAY} defaultMonth="2026-02-10" />);
    expect(document.querySelector('[data-day="2026-02-29"]')).toBeNull();
    expect(days().filter((each) => each.dataset.outside === undefined)).toHaveLength(28);
  });

  it("starts the week on Sunday, or on the day the app says", async () => {
    const first = await render(<Calendar today={TODAY} />);
    expect(weekdayNames()).toEqual(["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"]);
    expect(days()[0]?.dataset.day).toBe("2026-11-29");
    await first.unmount();
    await render(<Calendar today={TODAY} weekStartsOn={1} />);
    expect(weekdayNames()).toEqual(["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"]);
    expect(days()[0]?.dataset.day).toBe("2026-11-30");
    // Each day sits under its own heading.
    expect(box(day("2026-12-28")).left).toBe(box(findIn(".tl-calendar__weekday")).left);
  });

  it("fills the first and last weeks with the neighboring months' days, which are quieter", async () => {
    await show();
    expect(days()[0]?.dataset.day).toBe("2026-11-29");
    expect(days().at(-1)?.dataset.day).toBe("2027-01-02");
    expect(day("2026-11-30").dataset.outside).toBe("");
    expect(day("2027-01-01").dataset.outside).toBe("");
    expect(day("2026-12-01").dataset.outside).toBeUndefined();
    expect(paint(getComputedStyle(day("2026-11-30")).color)).toEqual(
      resolveToken("muted-foreground"),
    );
    expect(getComputedStyle(day("2026-11-30")).opacity).toBe("1");
    expect(paint(getComputedStyle(day("2026-12-01")).color)).toEqual(resolveToken("foreground"));
  });

  it("the arrows change the month, and a 31st becomes the next month's last day", async () => {
    await show({ defaultValue: "2027-01-31" });
    await userEvent.click(button("Next month"));
    await expect.poll(title).toBe("February 2027");
    expect(findIn('.tl-calendar__day[tabindex="0"]').dataset.day).toBe("2027-02-28");
    await userEvent.click(button("Previous month"));
    await userEvent.click(button("Previous month"));
    await expect.poll(title).toBe("December 2026");
  });

  it("names months and days in the app's locale", async () => {
    await render(<Calendar today={TODAY} locale="de-DE" weekStartsOn={1} />);
    expect(title()).toBe("Dezember 2026");
    expect(findIn(".tl-calendar__weekday").textContent).toBe("Mo");
    expect(day("2026-12-28").getAttribute("aria-label")).toContain("Montag");
  });
});

/** An app that keeps the day itself, takes no pick, and sets a day in June from a button. */
function Controlled(): React.ReactNode {
  const [value, setValue] = useState("2026-12-28");
  return (
    <>
      <button type="button" onClick={() => setValue("2027-06-15")}>
        June
      </button>
      <button type="button" onClick={() => setValue("")}>
        Empty
      </button>
      <Calendar today={TODAY} value={value} />
    </>
  );
}

describe("picking (AC-7)", () => {
  it("reports a picked day once, in this month or a neighboring one, and then shows its month", async () => {
    const onChange = await show();
    await userEvent.click(day("2026-12-28"));
    expect(onChange.mock.calls).toEqual([["2026-12-28"]]);
    await expect.poll(() => day("2026-12-28").dataset.chosen).toBe("");
    await userEvent.click(day("2027-01-02"));
    expect(onChange.mock.calls).toEqual([["2026-12-28"], ["2027-01-02"]]);
    await expect.poll(title).toBe("January 2027");
    expect(day("2027-01-02").dataset.chosen).toBe("");
    expect(document.querySelectorAll("[data-chosen]")).toHaveLength(1);
  });

  it("Today reports today and shows its month", async () => {
    const onChange = await show({ defaultValue: "2026-03-10" });
    expect(title()).toBe("March 2026");
    await userEvent.click(button("Today"));
    expect(onChange.mock.calls).toEqual([[TODAY]]);
    await expect.poll(title).toBe("December 2026");
    expect(day(TODAY).dataset.chosen).toBe("");
  });

  it("Clear reports no day, stays on the month shown, and is off with no day", async () => {
    const onChange = await show({ defaultValue: "2026-03-10" });
    expect(button("Clear").disabled).toBe(false);
    await userEvent.click(button("Next month"));
    await expect.poll(title).toBe("April 2026");
    await userEvent.click(button("Clear"));
    expect(onChange.mock.calls).toEqual([[""]]);
    await expect.poll(() => button("Clear").disabled).toBe(true);
    expect(title()).toBe("April 2026");
    expect(document.querySelectorAll("[data-chosen]")).toHaveLength(0);
    await userEvent.click(button("Clear"), { force: true });
    expect(onChange).toHaveBeenCalledTimes(1);
  });

  it("clearing the chosen day's own month stays there too", async () => {
    await show({ defaultValue: "2026-03-10" });
    await userEvent.click(button("Clear"));
    await expect.poll(() => button("Clear").disabled).toBe(true);
    expect(title()).toBe("March 2026");
  });

  it("shows the month of a value the app sets, and keeps the app's value when it refuses a pick", async () => {
    await render(<Controlled />);
    await userEvent.click(day("2026-12-30"));
    // No onChange took it: the app's day is still the chosen one.
    await expect.poll(() => day("2026-12-28").dataset.chosen).toBe("");
    expect(day("2026-12-30").dataset.chosen).toBeUndefined();
    await userEvent.click(button("June"));
    await expect.poll(title).toBe("June 2027");
    expect(day("2027-06-15").dataset.chosen).toBe("");
  });

  it("stays on the chosen day's month when the app refuses a neighboring month's day", async () => {
    const onChange = vi.fn<(value: string) => void>();
    await render(<Calendar today={TODAY} value="2026-12-28" onChange={onChange} />);
    await userEvent.click(day("2027-01-02"));
    await expect.poll(() => onChange.mock.calls).toEqual([["2027-01-02"]]);
    expect(title()).toBe("December 2026");
    expect(day("2026-12-28").dataset.chosen).toBe("");
  });

  it("Today goes back to today's month when the app's value is already today", async () => {
    await render(<Calendar today={TODAY} value={TODAY} onChange={() => undefined} />);
    await userEvent.click(button("Next month"));
    await expect.poll(title).toBe("January 2027");
    await userEvent.click(button("Today"));
    await expect.poll(title).toBe("December 2026");
  });

  it("Clear, pressed from the keyboard, hands focus to the grid's day as it switches off", async () => {
    await show({ defaultValue: "2026-12-16" });
    button("Clear").focus();
    await userEvent.keyboard("{Enter}");
    await expect.poll(() => button("Clear").disabled).toBe(true);
    await expect.poll(focusedDay).toBe("2026-12-16");
  });

  it("a key that can't move the day doesn't pull focus back to the grid later", async () => {
    await show({ defaultValue: "2026-12-16" });
    await enterGrid();
    await userEvent.keyboard("{Home}");
    await expect.poll(focusedDay).toBe("2026-12-13");
    await userEvent.keyboard("{Home}");
    button("Today").focus();
    // Today's pick draws the calendar again: focus stays on the button.
    await userEvent.keyboard("{Enter}");
    await expect.poll(() => day(TODAY).dataset.chosen).toBe("");
    expect(document.activeElement).toBe(button("Today"));
  });

  it("stays on the month it shows when the app empties the value", async () => {
    await render(<Controlled />);
    await userEvent.click(button("June"));
    await expect.poll(title).toBe("June 2027");
    await userEvent.click(button("Empty"));
    await expect.poll(() => document.querySelectorAll("[data-chosen]").length).toBe(0);
    expect(title()).toBe("June 2027");
  });

  it("starts on the chosen day's month, else `defaultMonth`'s, else today's", async () => {
    const first = await render(
      <Calendar today={TODAY} defaultValue="2026-03-10" defaultMonth="2026-05-01" />,
    );
    expect(title()).toBe("March 2026");
    await first.unmount();
    const second = await render(<Calendar today={TODAY} defaultMonth="2026-05-01" />);
    expect(title()).toBe("May 2026");
    await second.unmount();
    await render(<Calendar today={TODAY} />);
    expect(title()).toBe("December 2026");
  });

  it("without `today`, uses the device's own day", async () => {
    await render(<Calendar />);
    const own = deviceToday();
    expect(day(own).dataset.today).toBe("");
    expect(calendar().dataset.pending).toBeUndefined();
    expect(findIn('.tl-calendar__day[tabindex="0"]').dataset.day).toBe(own);
  });

  it("ignores a value that isn't a day", async () => {
    await render(<Calendar today={TODAY} value="2026-02-30" />);
    expect(title()).toBe("December 2026");
    expect(document.querySelectorAll("[data-chosen]")).toHaveLength(0);
    expect(button("Clear").disabled).toBe(true);
  });
});

describe("earliest and latest days (AC-8)", () => {
  it("days outside them can't be picked or focused", async () => {
    const onChange = await show({ min: "2026-12-10", max: "2026-12-26" });
    expect(day("2026-12-09").disabled).toBe(true);
    expect(day("2026-12-10").disabled).toBe(false);
    expect(day("2026-12-26").disabled).toBe(false);
    expect(day("2026-12-27").disabled).toBe(true);
    await userEvent.click(day("2026-12-09"), { force: true });
    expect(onChange).not.toHaveBeenCalled();
    await enterGrid();
    await userEvent.keyboard("{ArrowDown}");
    await expect.poll(focusedDay).toBe("2026-12-26");
    await userEvent.keyboard("{ArrowDown}{ArrowRight}{PageDown}{End}");
    await expect.poll(focusedDay).toBe("2026-12-26");
    await userEvent.keyboard("{PageUp}");
    await expect.poll(focusedDay).toBe("2026-12-10");
    await userEvent.keyboard("{ArrowLeft}{ArrowUp}{Home}");
    await expect.poll(focusedDay).toBe("2026-12-10");
    expect(title()).toBe("December 2026");
  });

  it("an arrow is off when its whole month is outside them", async () => {
    await show({ min: "2026-11-30", max: "2026-12-31" });
    expect(button("Next month").disabled).toBe(true);
    expect(button("Previous month").disabled).toBe(false);
    await userEvent.click(button("Previous month"));
    await expect.poll(title).toBe("November 2026");
    expect(button("Previous month").disabled).toBe(true);
    // The arrow that went off can't keep focus: the day has it.
    await expect.poll(focusedDay).toBe("2026-11-30");
  });

  it("Today is off when today is outside them", async () => {
    await show({ min: "2026-12-25" });
    expect(button("Today").disabled).toBe(true);
  });

  it.each([
    ["tomorrow as the earliest", { min: "2026-12-25" }, "2026-12-25", "December 2026"],
    ["a latest day last month", { max: "2026-11-12" }, "2026-11-12", "November 2026"],
    [
      "a chosen day before the earliest",
      { min: "2027-02-03", defaultValue: "2026-12-28" },
      "2027-02-03",
      "February 2027",
    ],
    [
      "a first month after the latest",
      { max: "2026-10-20", defaultMonth: "2027-03-01" },
      "2026-10-20",
      "October 2026",
    ],
  ])(
    "with %s, it shows and focuses the nearest allowed day",
    async (_name, props, nearest, month) => {
      await show(props);
      expect(title()).toBe(month);
      const stop = asButton(findIn('.tl-calendar__day[tabindex="0"]'));
      expect(stop.dataset.day).toBe(nearest);
      expect(stop.disabled).toBe(false);
      expect(document.querySelectorAll('.tl-calendar__day[tabindex="0"]')).toHaveLength(1);
      await enterGrid();
      expect(focusedDay()).toBe(nearest);
    },
  );
});

describe("marks (AC-9)", () => {
  it("today has a dot under its number", async () => {
    await show();
    const dot = getComputedStyle(day(TODAY), "::after");
    expect(dot.content).not.toBe("none");
    expect(parseFloat(dot.borderTopWidth) * 2).toBe(4);
    expect(paint(dot.borderTopColor)).toEqual(paint(getComputedStyle(day(TODAY)).color));
    expect(getComputedStyle(day("2026-12-23"), "::after").content).toBe("none");
  });

  it("the chosen day has the accent fill", async () => {
    await show({ defaultValue: "2026-12-28" });
    const style = getComputedStyle(day("2026-12-28"));
    expect(paint(style.backgroundColor)).toEqual(resolveToken("accent"));
    expect(paint(style.color)).toEqual(resolveToken("on-accent"));
  });

  it("a range fills both ends and shades the days between, with square corners", async () => {
    await show({ defaultValue: "2026-12-30", rangeStart: "2026-12-26", rangeEnd: "2026-12-30" });
    for (const end of ["2026-12-26", "2026-12-30"]) {
      expect(paint(getComputedStyle(day(end)).backgroundColor)).toEqual(resolveToken("accent"));
      expect(day(end).dataset.between).toBeUndefined();
    }
    for (const between of ["2026-12-27", "2026-12-28", "2026-12-29"]) {
      const style = getComputedStyle(day(between));
      expect(paint(style.backgroundColor)).toEqual(resolveToken("accent-soft"));
      expect(style.borderTopLeftRadius).toBe("0px");
      expect(style.borderBottomRightRadius).toBe("0px");
    }
    // The shading runs edge to edge: each day touches the next.
    expect(box(day("2026-12-28")).right).toBe(box(day("2026-12-29")).left);
    expect(day("2026-12-25").dataset.between).toBeUndefined();
    expect(day("2026-12-31").dataset.between).toBeUndefined();
  });

  it("one end alone is filled, and ends the wrong way round shade nothing", async () => {
    const first = await render(<Calendar today={TODAY} rangeStart="2026-12-26" />);
    expect(day("2026-12-26").dataset.chosen).toBe("");
    expect(document.querySelectorAll("[data-between]")).toHaveLength(0);
    await first.unmount();
    await render(<Calendar today={TODAY} rangeStart="2026-12-30" rangeEnd="2026-12-26" />);
    expect(document.querySelectorAll("[data-between]")).toHaveLength(0);
  });

  it("no day is red: weekends look like any other day", async () => {
    await show();
    const danger = resolveToken("danger");
    const colors = new Set(
      days()
        .filter((each) => each.dataset.outside === undefined && each.dataset.today === undefined)
        .map((each) => getComputedStyle(each).color),
    );
    expect(colors.size).toBe(1);
    for (const each of [...days(), ...document.querySelectorAll(".tl-calendar__weekday")]) {
      expect(paint(getComputedStyle(each).color)).not.toEqual(danger);
    }
  });
});

describe("keys (AC-11)", () => {
  it("the grid is one Tab stop, between the arrows and Clear", async () => {
    await render(
      <>
        <button type="button">Before</button>
        <Calendar today={TODAY} defaultValue="2026-12-28" />
      </>,
    );
    page.getByRole("button", { name: "Before" }).element().focus();
    const order = await sequentially([1, 2, 3, 4, 5], async () => {
      await userEvent.tab();
      const now = document.activeElement;
      return now instanceof HTMLElement
        ? (now.dataset.day ?? now.getAttribute("aria-label") ?? now.textContent)
        : null;
    });
    expect(order).toEqual(["Previous month", "Next month", "2026-12-28", "Clear", "Today"]);
    expect(document.querySelectorAll('.tl-calendar__day[tabindex="0"]')).toHaveLength(1);
  });

  it("arrows move a day or a week, Home and End go to the week's ends", async () => {
    await show({ defaultValue: "2026-12-16" });
    await enterGrid();
    const steps: [string, string][] = [
      ["{ArrowRight}", "2026-12-17"],
      ["{ArrowLeft}", "2026-12-16"],
      ["{ArrowDown}", "2026-12-23"],
      ["{ArrowUp}", "2026-12-16"],
      ["{Home}", "2026-12-13"],
      ["{End}", "2026-12-19"],
    ];
    await sequentially(steps, async ([key, lands]) => {
      await userEvent.keyboard(key);
      await expect.poll(() => `${key} ${focusedDay()}`).toBe(`${key} ${lands}`);
    });
    // Moving isn't picking.
    expect(day("2026-12-16").dataset.chosen).toBe("");
  });

  it("Home and End follow the week's first day", async () => {
    await show({ defaultValue: "2026-12-16", weekStartsOn: 1 });
    await enterGrid();
    await userEvent.keyboard("{Home}");
    await expect.poll(focusedDay).toBe("2026-12-14");
    await userEvent.keyboard("{End}");
    await expect.poll(focusedDay).toBe("2026-12-20");
  });

  it("Page Up and Page Down change month and keep the day, or take the month's last", async () => {
    await show({ defaultValue: "2027-01-31" });
    await enterGrid();
    await userEvent.keyboard("{PageDown}");
    await expect.poll(focusedDay).toBe("2027-02-28");
    expect(title()).toBe("February 2027");
    await userEvent.keyboard("{PageUp}");
    await expect.poll(focusedDay).toBe("2027-01-28");
    await userEvent.keyboard("{PageUp}");
    await expect.poll(focusedDay).toBe("2026-12-28");
    expect(title()).toBe("December 2026");
  });

  it("moving past a month's edge shows the next month, with focus on the day", async () => {
    await show({ defaultValue: "2026-12-31" });
    await enterGrid();
    await userEvent.keyboard("{ArrowRight}");
    await expect.poll(focusedDay).toBe("2027-01-01");
    expect(title()).toBe("January 2027");
    await userEvent.keyboard("{ArrowUp}");
    await expect.poll(focusedDay).toBe("2026-12-25");
    expect(title()).toBe("December 2026");
  });

  it("Enter and Space pick the day the keyboard is on", async () => {
    const onChange = await show({ defaultValue: "2026-12-16" });
    await enterGrid();
    await userEvent.keyboard("{ArrowRight}");
    await expect.poll(focusedDay).toBe("2026-12-17");
    await userEvent.keyboard("{Enter}");
    expect(onChange.mock.calls).toEqual([["2026-12-17"]]);
    await userEvent.keyboard("{ArrowRight}");
    await expect.poll(focusedDay).toBe("2026-12-18");
    await userEvent.keyboard(" ");
    expect(onChange.mock.calls).toEqual([["2026-12-17"], ["2026-12-18"]]);
    // Focus stays on the picked day.
    expect(focusedDay()).toBe("2026-12-18");
  });

  it("in a right-to-left page, Left and Right swap, and the grid and arrows are mirrored", async () => {
    root.setAttribute("dir", "rtl");
    await show({ defaultValue: "2026-12-16" });
    await enterGrid();
    await userEvent.keyboard("{ArrowLeft}");
    await expect.poll(focusedDay).toBe("2026-12-17");
    await userEvent.keyboard("{ArrowRight}{ArrowRight}");
    await expect.poll(focusedDay).toBe("2026-12-15");
    // Later days are to the left, and Previous month is at the right, pointing right.
    expect(box(day("2026-12-16")).left).toBeLessThan(box(day("2026-12-15")).left);
    expect(box(button("Previous month")).left).toBeGreaterThan(box(button("Next month")).left);
    expect(getComputedStyle(findIn(".tl-icon", button("Previous month"))).transform).toBe(
      "matrix(-1, 0, 0, 1, 0, 0)",
    );
    expect(box(button("Clear")).left).toBeGreaterThan(box(button("Today")).left);
  });

  it("the keys never scroll the page, even where the day can't move", async () => {
    await page.viewport(600, 300);
    await render(
      <div style={{ padding: "200px 0 900px" }}>
        <Calendar today={TODAY} defaultValue="2026-12-16" min="2026-12-16" max="2026-12-16" />
      </div>,
    );
    window.scrollTo(0, 150);
    await enterGrid();
    const at = window.scrollY;
    await userEvent.keyboard("{ArrowDown}{PageDown}{End}{Home}{PageUp}{ArrowUp}");
    await new Promise((resolve) => requestAnimationFrame(resolve));
    expect(window.scrollY).toBe(at);
    window.scrollTo(0, 0);
  });
});

describe("screen readers (AC-12)", () => {
  it("the days are a grid named by the month, with full weekday names on its columns", async () => {
    await show({ defaultValue: "2026-12-28" });
    const grid = page.getByRole("grid", { name: "December 2026" }).element();
    expect(grid.querySelectorAll('[role="row"]')).toHaveLength(6);
    expect(
      [...grid.querySelectorAll('[role="columnheader"]')].map((each) =>
        each.getAttribute("aria-label"),
      ),
    ).toEqual(["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"]);
    expect(grid.querySelectorAll('[role="gridcell"]')).toHaveLength(35);
    for (const cell of grid.querySelectorAll('[role="gridcell"]')) {
      expect(cell.parentElement?.getAttribute("role")).toBe("row");
      expect(cell.querySelectorAll("button")).toHaveLength(1);
    }
  });

  it("each day's name is its full date, with today and the range said", async () => {
    await show({ rangeStart: "2026-12-22", rangeEnd: "2026-12-28" });
    expect(day("2026-12-28").getAttribute("aria-label")).toBe("Monday, December 28, 2026");
    expect(day(TODAY).getAttribute("aria-label")).toBe(
      "Thursday, December 24, 2026, today, in range",
    );
    expect(day("2026-12-23").getAttribute("aria-label")).toBe(
      "Wednesday, December 23, 2026, in range",
    );
    expect(day("2027-01-01").getAttribute("aria-label")).toBe("Friday, January 1, 2027");
    expect(page.getByRole("button", { name: "Monday, December 28, 2026" }).element()).toBe(
      day("2026-12-28"),
    );
  });

  it("the chosen day and a range's ends are selected, and today is the current date", async () => {
    await show({ defaultValue: "2026-12-30", rangeStart: "2026-12-26", rangeEnd: "2026-12-30" });
    const selected = [...document.querySelectorAll('[role="gridcell"][aria-selected="true"]')].map(
      (cell) => cell.querySelector<HTMLElement>("button")?.dataset.day,
    );
    expect(selected).toEqual(["2026-12-26", "2026-12-30"]);
    expect(document.querySelectorAll('[role="gridcell"][aria-selected="false"]')).toHaveLength(33);
    expect(day(TODAY).getAttribute("aria-current")).toBe("date");
    expect(document.querySelectorAll("[aria-current]")).toHaveLength(1);
  });

  it("the month title is a polite live region, so a month change is announced", async () => {
    await show();
    const heading = findIn(".tl-calendar__title");
    expect(heading.getAttribute("aria-live")).toBe("polite");
    await userEvent.click(button("Next month"));
    await expect.poll(title).toBe("January 2027");
    // The same element, with new words: that's what a screen reader announces.
    expect(findIn(".tl-calendar__title")).toBe(heading);
    expect(page.getByRole("grid", { name: "January 2027" }).element()).toBeDefined();
  });

  it("takes the app's words", async () => {
    await show({
      rangeStart: "2026-12-22",
      rangeEnd: "2026-12-28",
      text: {
        previousMonth: "Month before",
        nextMonth: "Month after",
        clear: "Empty",
        today: "This day",
        isToday: "this day",
        inRange: "inside",
      },
    });
    expect(button("Month before")).toBeDefined();
    expect(button("Month after")).toBeDefined();
    expect(button("Empty")).toBeDefined();
    expect(button("This day")).toBeDefined();
    expect(day(TODAY).getAttribute("aria-label")).toBe(
      "Thursday, December 24, 2026, this day, inside",
    );
  });

  it("is a group the app can name, and passes on its other props", async () => {
    await render(<Calendar today={TODAY} aria-label="Due on" className="mine" id="due" />);
    const group = page.getByRole("group", { name: "Due on" }).element();
    expect(group).toBe(calendar());
    expect(group.className).toBe("tl-calendar mine");
    expect(group.id).toBe("due");
  });
});

describe("contrast and states (AC-27, AC-28)", () => {
  const KINDS: [name: string, day: string][] = [
    ["a day", "2026-12-16"],
    ["a neighboring month's day", "2027-01-01"],
    ["today", TODAY],
    ["the chosen day", "2026-12-10"],
    ["a range's end in a neighboring month", "2026-11-29"],
    ["a neighboring month's day in the range", "2026-11-30"],
    ["a day in the range", "2026-12-02"],
  ];
  const STATES = [[], ["hover"], ["active"]] as const;

  for (const palette of PALETTES) {
    for (const theme of THEMES) {
      it(`${palette} ${theme}: every day and button reads at 4.5:1, at rest, hovered and pressed`, async () => {
        root.setAttribute("data-palette", palette);
        root.setAttribute("data-theme", theme);
        await everyKind();
        const parts: [string, HTMLElement][] = [
          ...KINDS.map(([name, text]): [string, HTMLElement] => [name, day(text)]),
          ...BUTTONS.map((name): [string, HTMLElement] => [name, button(name)]),
        ];
        const read = await sequentially(
          parts.flatMap(([name, each]) => STATES.map((states) => ({ name, each, states }))),
          async ({ name, each, states }) =>
            [
              `${name} ${states.join() || "at rest"}`,
              await whileForced(each, states, () => textContrast(each)),
            ] as const,
        );
        expect(below(read, 4.5)).toEqual([]);
        expect(textContrast(findIn(".tl-calendar__title"))).toBeGreaterThanOrEqual(4.5);
        expect(textContrast(findIn(".tl-calendar__weekday"))).toBeGreaterThanOrEqual(4.5);
        // Today's dot is in the day's own color.
        const dot = paint(getComputedStyle(day(TODAY), "::after").borderTopColor);
        expect(contrast(dot, paintedBackground(day(TODAY)))).toBeGreaterThanOrEqual(3);
        // The focus ring on each fill it can lie on. A range's shading is too close to the ring in
        // dark mode: there the ring has a gap in the calendar's own fill (see the focus ring test).
        const ring = resolveToken("ring");
        const fills = KINDS.map(([name, text]) => [name, day(text)] as const)
          .filter(([, each]) => each.dataset.chosen === undefined)
          .filter(([, each]) => each.dataset.between === undefined)
          .map(
            ([name, each]) => [`ring on ${name}`, contrast(ring, paintedBackground(each))] as const,
          );
        expect(fills).toHaveLength(3);
        expect(below(fills, 3)).toEqual([]);
        expect(contrast(ring, paintedBackground(calendar()))).toBeGreaterThanOrEqual(3);
      });
    }
  }

  it("today reads when it's also the chosen day or in a range", async () => {
    const first = await render(<Calendar today={TODAY} value={TODAY} />);
    expect(textContrast(day(TODAY))).toBeGreaterThanOrEqual(4.5);
    expect(
      contrast(
        paint(getComputedStyle(day(TODAY), "::after").borderTopColor),
        paintedBackground(day(TODAY)),
      ),
    ).toBeGreaterThanOrEqual(3);
    await first.unmount();
    await render(<Calendar today={TODAY} rangeStart="2026-12-20" rangeEnd="2026-12-28" />);
    expect(textContrast(day(TODAY))).toBeGreaterThanOrEqual(4.5);
  });

  it.runIf(isChromium)("hover and press each change a day's and a button's fill", async () => {
    await everyKind();
    const looks = await sequentially(
      [...KINDS.map(([, text]) => day(text)), button("Next month"), button("Today")],
      async (each) => {
        const fill = (): string => paintedBackground(each).join();
        return [
          fill(),
          await whileForced(each, ["hover"], fill),
          await whileForced(each, ["hover", "active"], fill),
        ];
      },
    );
    // Three different fills each: at rest, hovered and pressed.
    expect(looks.map((fills) => new Set(fills).size)).toEqual(looks.map(() => 3));
  });

  it.runIf(isChromium)("hover never shows on a touch screen, and a press still does", async () => {
    await setTouch(true);
    await expect.poll(() => window.matchMedia("(hover: none)").matches).toBe(true);
    await everyKind();
    const looks = await sequentially(
      [day("2026-12-16"), day("2026-12-10"), day("2026-12-02"), button("Today")],
      async (each) => {
        const fill = (): string => paintedBackground(each).join();
        const rest = fill();
        return {
          hover: (await whileForced(each, ["hover"], fill)) === rest,
          press: (await whileForced(each, ["active"], fill)) === rest,
        };
      },
    );
    expect(looks).toEqual(looks.map(() => ({ hover: true, press: false })));
  });

  it("turns the phone's tap flash off on its buttons, which show their own press", async () => {
    await everyKind();
    for (const each of calendar().querySelectorAll("button")) {
      expect(getComputedStyle(each).getPropertyValue("-webkit-tap-highlight-color")).toMatch(
        /rgba\(0, 0, 0, 0\)|transparent/,
      );
    }
  });

  it("a disabled day or button doesn't react to hover or a press", async () => {
    await show({ min: "2026-12-10" });
    const looks = await sequentially([day("2026-12-09"), button("Clear")], async (each) => {
      const fill = (): string => getComputedStyle(each).backgroundColor;
      const rest = fill();
      return {
        disabled: each.disabled,
        opacity: getComputedStyle(each).opacity,
        reacts: (await whileForced(each, ["hover", "active"], fill)) !== rest,
      };
    });
    expect(looks).toEqual(looks.map(() => ({ disabled: true, opacity: "0.5", reacts: false })));
  });

  it("shows a focus ring on a day reached by the keyboard, above its neighbors", async () => {
    await show({ defaultValue: "2026-12-16" });
    await tabToGrid("2026-12-16");
    await userEvent.keyboard("{ArrowRight}");
    await expect.poll(focusedDay).toBe("2026-12-17");
    const style = getComputedStyle(day("2026-12-17"));
    expect(style.outlineStyle).toBe("solid");
    expect(style.outlineWidth).toBe("2px");
    expect(paint(style.outlineColor)).toEqual(resolveToken("ring"));
    expect(style.zIndex).toBe("1");
  });

  it("a focused day in a range keeps the calendar's own fill between it and its ring", async () => {
    root.setAttribute("data-theme", "dark");
    await show({ defaultValue: "2026-12-16", rangeStart: "2026-12-14", rangeEnd: "2026-12-20" });
    await tabToGrid("2026-12-16");
    await userEvent.keyboard("{ArrowRight}");
    await expect.poll(focusedDay).toBe("2026-12-17");
    const style = getComputedStyle(day("2026-12-17"));
    expect(style.outlineOffset).toBe("2px");
    // The gap: a 2px spread in the calendar's fill, which the ring reads against at 3:1.
    const gap = /^(rgba?\([^)]*\)) 0px 0px 0px 2px$/.exec(style.boxShadow)?.[1] ?? "none";
    expect(paint(gap)).toEqual(resolveToken("popover"));
    expect(contrast(paint(style.outlineColor), paint(gap))).toBeGreaterThanOrEqual(3);
  });

  it("a range's end, whose ring lies on the shaded day beside it, has the same gap", async () => {
    root.setAttribute("data-palette", "olympic-coast");
    root.setAttribute("data-theme", "dark");
    await show({ rangeStart: "2026-12-14", rangeEnd: "2026-12-20" });
    await tabToGrid(TODAY);
    await userEvent.keyboard("{PageUp}{PageDown}");
    const end = day("2026-12-20");
    end.focus();
    await expect.poll(focusedDay).toBe("2026-12-20");
    const style = getComputedStyle(end);
    expect(style.outlineStyle).toBe("solid");
    const gap = /^(rgba?\([^)]*\)) 0px 0px 0px 2px$/.exec(style.boxShadow)?.[1] ?? "none";
    expect(paint(gap)).toEqual(resolveToken("popover"));
    expect(contrast(paint(style.outlineColor), paint(gap))).toBeGreaterThanOrEqual(3);
  });

  it("a section with its own theme gets its own colors", async () => {
    root.setAttribute("data-theme", "light");
    await render(
      <>
        <Calendar today={TODAY} defaultValue="2026-12-10" />
        <div data-palette="olympic-coast" data-theme="dark">
          <Calendar today={TODAY} defaultValue="2026-12-10" />
        </div>
      </>,
    );
    const [light, dark] = [...document.querySelectorAll<HTMLElement>(".tl-calendar")];
    if (light === undefined || dark === undefined) {
      throw new Error("two calendars");
    }
    expect(getComputedStyle(light).backgroundColor).not.toBe(
      getComputedStyle(dark).backgroundColor,
    );
    expect(paint(getComputedStyle(dark).backgroundColor)).toEqual(resolveToken("popover", dark));
    expect(paint(getComputedStyle(findIn("[data-chosen]", dark)).backgroundColor)).toEqual(
      resolveToken("accent", dark),
    );
    expect(textContrast(findIn("[data-outside]", dark))).toBeGreaterThanOrEqual(4.5);
  });

  it("nothing in it animates, with or without reduced motion", async () => {
    const moving = await sequentially(["no-preference", "reduce"] as const, async (motion) => {
      await setMedia({ "prefers-reduced-motion": motion });
      const shown = await render(<Calendar today={TODAY} defaultValue="2026-12-10" />);
      const found = [calendar(), ...calendar().querySelectorAll("*")].filter((part) => {
        const style = getComputedStyle(part);
        return (
          style.animationName !== "none" ||
          style.transitionDuration.split(", ").some((time) => parseFloat(time) !== 0)
        );
      });
      await shown.unmount();
      return found.map((part) => part.className);
    });
    expect(moving).toEqual([[], []]);
  });
});

describe.runIf(isChromium)("high-contrast mode (AC-28)", () => {
  afterEach(() => setForcedColors(false));

  it("shows the chosen day, the range, today, focus and the edge in system colors", async () => {
    await setForcedColors(true);
    await show({ defaultValue: "2026-12-10", rangeStart: "2026-11-30", rangeEnd: "2026-12-03" });
    const highlight = systemColor("Highlight");
    const canvas = colorsOf(calendar()).fill;
    for (const chosen of ["2026-12-10", "2026-11-30", "2026-12-03"]) {
      expect(colorsOf(day(chosen))).toEqual({
        fill: highlight,
        text: systemColor("HighlightText"),
      });
    }
    // A range's fill is gone: lines above and below each day show it.
    const between = getComputedStyle(day("2026-12-02"));
    expect(between.borderTopWidth).toBe("2px");
    expect(between.borderBottomWidth).toBe("2px");
    expect(paint(between.borderTopColor).join()).toBe(highlight);
    expect(getComputedStyle(day("2026-12-16")).borderTopWidth).toBe("0px");
    // Today's dot is a border, which the mode keeps, in the day's own text color.
    const dot = getComputedStyle(day(TODAY), "::after");
    expect(parseFloat(dot.borderTopWidth)).toBe(2);
    expect(paint(dot.borderTopColor).join()).toBe(colorsOf(day(TODAY)).text);
    expect(paint(dot.borderTopColor).join()).not.toBe(canvas);
    // The edge is a real one.
    const edge = getComputedStyle(calendar());
    expect(edge.borderTopWidth).toBe("1px");
    expect(paint(edge.borderTopColor).join()).not.toBe(canvas);
    // Focus.
    await tabToGrid("2026-12-10");
    await userEvent.keyboard("{ArrowDown}");
    await expect.poll(focusedDay).toBe("2026-12-17");
    const ring = getComputedStyle(day("2026-12-17"));
    expect(ring.outlineStyle).toBe("solid");
    expect(paint(ring.outlineColor).join()).not.toBe(canvas);
  });

  it("a press shows on every kind of day and button, and a disabled one is gray", async () => {
    await setForcedColors(true);
    await show({ defaultValue: "2026-12-10", min: "2026-12-02" });
    const highlight = systemColor("Highlight");
    const text = systemColor("HighlightText");
    const pressed = await sequentially(
      [day("2026-12-16"), day("2027-01-01"), button("Next month"), button("Today")],
      async (each) => whileForced(each, ["active"], () => colorsOf(each)),
    );
    expect(pressed).toEqual(pressed.map(() => ({ fill: highlight, text })));
    // The chosen day already has the highlight: its press swaps the two.
    expect(
      await whileForced(day("2026-12-10"), ["active"], () => colorsOf(day("2026-12-10"))),
    ).toEqual({ fill: text, text: highlight });
    expect(colorsOf(day("2026-12-01")).text).toBe(systemColor("GrayText"));
    expect(getComputedStyle(day("2026-12-01")).opacity).toBe("1");
  });

  it("hover shows as an outline", async () => {
    await setForcedColors(true);
    await show();
    const each = day("2026-12-16");
    const style = await whileForced(each, ["hover"], () => {
      const now = getComputedStyle(each);
      return { style: now.outlineStyle, color: paint(now.outlineColor).join() };
    });
    expect(style).toEqual({ style: "solid", color: systemColor("Highlight") });
  });
});
