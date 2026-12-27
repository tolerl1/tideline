// Every pop-up shares one outline, --popover-border, and nothing else uses it (D-599).
import "../tokens.css";
import "../components.css";
import { page, userEvent } from "vitest/browser";
import { render } from "vitest-browser-react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { resolveToken } from "../../test/color.js";
import { isChromium, isIphone } from "../../test/emulate.js";
import { findIn } from "../../test/find.js";
import { setForcedColors, systemColor } from "../../test/forced-colors.js";
import { paint } from "../../test/states.js";
import { PALETTES, THEMES } from "../tokens/palettes.js";
import { Calendar } from "./calendar/Calendar.js";
import { DateField } from "./calendar/DateField.js";
import { Card } from "./card/Card.js";
import { DataTable } from "./data-table/DataTable.js";
import { Input } from "./field/Input.js";
import { Menu } from "./menu/Menu.js";
import { Popover } from "./popover/Popover.js";
import { Checkbox } from "./selection/Checkbox.js";
import { Sheet } from "./sheet/Sheet.js";
import { Toast } from "./toast/Toast.js";
import { Tooltip } from "./tooltip/Tooltip.js";

const root = document.documentElement;
/** A color no token has. */
const ODD = "rgb(255, 0, 255)";
const ODD_PAINT = [255, 0, 255];
const nothing = (): void => {};

interface Pass {
  id: string;
  name: string;
  renews: string;
}
const PASSES: Pass[] = [
  { id: "p1", name: "Library card", renews: "2027-02-14" },
  { id: "p2", name: "Park pass", renews: "2026-12-28" },
];

/** A made-up table, wide unless its box is narrow. */
function Passes({ width = 700 }: { width?: number }): React.ReactNode {
  return (
    <div style={{ inlineSize: width }}>
      <DataTable
        label="Passes"
        columns={[
          { key: "name", label: "Name" },
          { key: "renews", label: "Renews", type: "date", dates: "future" },
        ]}
        rows={PASSES}
        rowKey={(row) => row.id}
        loadingLabel="Loading passes"
        empty={{ title: "No passes yet" }}
        defaultFilters={{ renews: { preset: "custom", from: "2026-12-28" } }}
        onFiltersChange={nothing}
        rowActions={[{ label: "Rename", onSelect: nothing }]}
        total={60}
        page={1}
        onPageChange={nothing}
        footer={{ wide: "pager", phone: "capsule" }}
      />
    </div>
  );
}

/** One of each part that is a pop-up by itself. */
function PopUps(): React.ReactNode {
  return (
    <>
      <Popover label="Filter Region">North</Popover>
      <Menu
        label="Columns"
        items={[
          { type: "checkbox", label: "Region", checked: false, onCheckedChange: nothing },
          "separator",
          { label: "Rename", onSelect: nothing },
        ]}
      />
      <Calendar aria-label="Renews on" defaultValue="2026-12-28" />
      {/* An iPhone has its own picker in place of tideline's calendar. */}
      {isIphone ? null : <DateField aria-label="Due" defaultValue="2026-12-28" />}
    </>
  );
}

const edgeOf = (part: Element): string => {
  const style = getComputedStyle(part);
  expect([style.borderTopStyle, style.borderTopWidth]).toEqual(["solid", "1px"]);
  return paint(style.borderTopColor).join();
};
const isOpen = (selector: string): boolean =>
  document.querySelector(`${selector}:popover-open`) !== null;

/** Presses a part, and waits for the pop-up it opens. */
async function open(trigger: string, popUp: string, within?: ParentNode): Promise<HTMLElement> {
  // A date field on a computer draws its text box a moment after the part around it.
  await expect.poll(() => (within ?? document).querySelector(trigger)).not.toBeNull();
  await userEvent.click(findIn(trigger, within));
  await expect.poll(() => isOpen(popUp)).toBe(true);
  return findIn(`${popUp}:popover-open`);
}
async function close(popUp: string): Promise<void> {
  await userEvent.keyboard("{Escape}");
  await expect.poll(() => isOpen(popUp)).toBe(false);
}

const PANEL = ".tl-popover__panel";
const LIST = ".tl-menu__list";
const POPUP = ".tl-date-field__popup";

/** Opens each pop-up of `PopUps` in turn, and reads its edge while it shows. */
async function edges(): Promise<Record<string, string>> {
  const calendar = edgeOf(findIn(".tl-calendar"));
  const popover = edgeOf(await open(".tl-popover button", PANEL));
  await close(PANEL);
  const menu = edgeOf(await open(".tl-menu button", LIST));
  await close(LIST);
  if (isIphone) {
    return { calendar, popover, menu };
  }
  const popUp = await open(".tl-date-field input", POPUP);
  return { calendar, popover, menu, "date field": edgeOf(findIn(".tl-calendar", popUp)) };
}

/** The same edge for every pop-up. */
const all = (color: readonly number[]): Record<string, string> => {
  const edge = color.join();
  return {
    calendar: edge,
    popover: edge,
    menu: edge,
    ...(isIphone ? {} : { "date field": edge }),
  };
};

beforeEach(async () => {
  await page.viewport(isIphone ? 390 : 1280, 900);
});
afterEach(() => {
  root.removeAttribute("data-palette");
  root.removeAttribute("data-theme");
  root.removeAttribute("style");
});

const combinations = PALETTES.flatMap((palette) =>
  THEMES.map((theme) => [palette, theme] as const),
);

describe.each(combinations)("pop-ups in %s %s", (palette, theme) => {
  it("share the outline", async () => {
    root.dataset["palette"] = palette;
    root.dataset["theme"] = theme;
    await render(<PopUps />);
    expect(await edges()).toEqual(all(resolveToken("popover-border")));
  });

  it("in a section of its own have the section's outline, not the page's", async () => {
    root.dataset["palette"] = palette;
    root.dataset["theme"] = theme === "dark" ? "light" : "dark";
    await render(
      <div data-palette={palette} data-theme={theme} data-testid="section">
        <PopUps />
      </div>,
    );
    const own = resolveToken("popover-border", findIn('[data-testid="section"]'));
    expect(own).not.toEqual(resolveToken("popover-border"));
    expect(await edges()).toEqual(all(own));
  });
});

describe.each(THEMES)("with --popover-border set to an odd color, in %s mode", (theme) => {
  beforeEach(() => {
    root.dataset["theme"] = theme;
    root.style.setProperty("--popover-border", ODD);
  });

  it("every pop-up takes it", async () => {
    await render(<PopUps />);
    expect(await edges()).toEqual(all(ODD_PAINT));
  });

  it.skipIf(isIphone)(
    "a table's filter panel, the calendar over it and a row menu take it",
    async () => {
      const odd = ODD_PAINT.join();
      const screen = await render(<Passes />);
      await screen.getByRole("button", { name: "Actions for Park pass" }).click();
      await expect.poll(() => isOpen(LIST)).toBe(true);
      expect(edgeOf(findIn(`${LIST}:popover-open`))).toBe(odd);
      await close(LIST);
      const panel = await open('th:nth-of-type(2) button[aria-haspopup="dialog"]', PANEL);
      const popUp = await open(".tl-date-field input", POPUP, panel);
      expect(isOpen(PANEL)).toBe(true);
      expect([edgeOf(panel), edgeOf(findIn(".tl-calendar", popUp))]).toEqual([odd, odd]);
    },
  );

  it("nothing else takes it", async () => {
    await render(
      <>
        <PopUps />
        <Card title="Storage">Almost full</Card>
        <Input aria-label="Name" />
        <Checkbox label="Done" />
        <Tooltip text="Settings">
          <button type="button">Settings</button>
        </Tooltip>
        <Toast message={{ text: "Saved" }} onDismiss={nothing} />
        <Sheet open={false} onClose={nothing} title="New task">
          Text
        </Sheet>
        <Passes />
        <Passes width={360} />
      </>,
    );
    await expect.poll(() => document.querySelector(".tl-data-table__capsule")).not.toBeNull();
    const popUps = ".tl-popover__panel, .tl-menu__list, .tl-calendar";
    // Each of these is on the page, so the sweep below really reads it.
    for (const part of [
      ".tl-card",
      ".tl-input",
      ".tl-checkbox",
      ".tl-menu__box",
      ".tl-menu__separator",
      ".tl-tooltip__text",
      ".tl-toast *",
      ".tl-sheet",
      ".tl-data-table__scroll",
      ".tl-data-table__capsule",
    ]) {
      expect(findIn(part).matches(popUps)).toBe(false);
    }
    const taken = [...document.body.querySelectorAll("*")].filter((part) => {
      const style = getComputedStyle(part);
      return [
        style.borderTopColor,
        style.borderRightColor,
        style.borderBottomColor,
        style.borderLeftColor,
        style.outlineColor,
        style.backgroundColor,
        style.boxShadow,
      ].some((value) => value.includes(ODD));
    });
    expect(taken.length).toBeGreaterThan(0);
    expect(taken.filter((part) => !part.matches(popUps))).toEqual([]);
  });
});

describe.runIf(isChromium)("in high-contrast mode", () => {
  afterEach(async () => setForcedColors(false));

  it.each(THEMES)("every pop-up keeps an edge in a system color, in %s mode", async (theme) => {
    root.dataset["theme"] = theme;
    await setForcedColors(true);
    root.style.setProperty("--popover-border", ODD);
    await render(<PopUps />);
    const read = Object.values(await edges());
    expect(read).toHaveLength(4);
    for (const edge of read) {
      expect(edge).not.toBe(ODD_PAINT.join());
      expect(edge).not.toBe(systemColor("Canvas"));
    }
  });
});
