// Chips in a real browser: semantics, keyboard, geometry and contrast in every palette and mode.
import "../../tokens.css";
import "../../components.css";
import { useState } from "react";
import { page, userEvent } from "vitest/browser";
import { render } from "vitest-browser-react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { contrast, resolveToken } from "../../../test/color.js";
import { isIphone, setTouch, tapScreens } from "../../../test/emulate.js";
import {
  paint,
  paintedBackground,
  sequentially,
  textContrast,
  whileForced,
  type ForcedState,
} from "../../../test/states.js";
import { PALETTES, THEMES } from "../../tokens/palettes.js";
import { PickerSheet } from "../sheet/PickerSheet.js";
import { Badge } from "./Badge.js";
import { ChoiceChip } from "./ChoiceChip.js";
import { ChoiceChipGroup } from "./ChoiceChipGroup.js";
import { PickerChip } from "./PickerChip.js";
import type { ChipOption } from "./options.js";
import { SegmentedControl } from "./SegmentedControl.js";

const root = document.documentElement;

// Read final state colors, not values partway through a transition.
const noTransitions = document.createElement("style");
noTransitions.textContent = "*, *::before, *::after { transition: none !important; }";
document.head.append(noTransitions);

const CATEGORIES: ChipOption[] = [
  { value: "gear", label: "Gear" },
  { value: "food", label: "Food and water" },
  { value: "fees", label: "Harbor fees" },
  { value: "fuel", label: "Fuel", disabled: true },
];
const SORTS: ChipOption[] = [
  { value: "date", label: "Date" },
  { value: "name", label: "Name" },
  { value: "size", label: "Size", disabled: true },
];

/** A ChoiceChipGroup and a SegmentedControl, each holding its own state. */
function Groups({
  onCategory = () => {},
  onSort = () => {},
}: {
  onCategory?: (value: string) => void;
  onSort?: (value: string) => void;
}): React.ReactNode {
  const [category, setCategory] = useState("gear");
  const [sort, setSort] = useState("date");
  return (
    <>
      <ChoiceChipGroup
        legend="Category"
        options={CATEGORIES}
        value={category}
        onChange={(value) => {
          onCategory(value);
          setCategory(value);
        }}
      />
      <SegmentedControl
        legend="Sort by"
        options={SORTS}
        value={sort}
        onChange={(value) => {
          onSort(value);
          setSort(value);
        }}
      />
    </>
  );
}

/** A ChoiceChip holding its own pressed state, in a narrow box so its label wraps. */
function Toggle(): React.ReactNode {
  const [pressed, setPressed] = useState(false);
  return (
    <div style={{ inlineSize: "160px" }}>
      <ChoiceChip pressed={pressed} onPressedChange={setPressed}>
        Only open harbors along the whole coast
      </ChoiceChip>
    </div>
  );
}

beforeEach(async () => {
  await page.viewport(1280, 800);
});

afterEach(async () => {
  root.removeAttribute("data-palette");
  root.removeAttribute("data-theme");
  await setTouch(false);
});

describe("Badge", () => {
  it("is a static pill in muted text on --secondary", async () => {
    const screen = await render(<Badge>Weekly</Badge>);
    const badge = screen.getByText("Weekly").element();
    const style = getComputedStyle(badge);
    expect(badge.tagName).toBe("SPAN");
    expect(badge.getAttribute("role")).toBeNull();
    expect(badge.getAttribute("tabindex")).toBeNull();
    expect({
      background: paint(style.backgroundColor).join(),
      color: paint(style.color).join(),
      fontSize: style.fontSize,
      padding: [style.paddingLeft, style.paddingRight],
      radius: style.borderTopLeftRadius,
    }).toEqual({
      background: resolveToken("secondary").join(),
      color: resolveToken("muted-foreground").join(),
      fontSize: "12px",
      padding: ["8px", "8px"],
      radius: "9999px",
    });
  });
});

describe("PickerChip", () => {
  it("is a button that announces its popup, a dialog unless set, and whether it's open", async () => {
    const open = vi.fn<() => void>();
    const screen = await render(
      <>
        <PickerChip onClick={open}>This week</PickerChip>
        <PickerChip expanded aria-haspopup="menu">
          Kelp Bay
        </PickerChip>
      </>,
    );
    const week = screen.getByRole("button", { name: "This week" });
    await expect.element(week).toHaveAttribute("aria-haspopup", "dialog");
    await expect.element(week).toHaveAttribute("aria-expanded", "false");
    await expect.element(week).toHaveAttribute("type", "button");
    await week.click();
    expect(open).toHaveBeenCalledOnce();
    const bay = screen.getByRole("button", { name: "Kelp Bay" });
    await expect.element(bay).toHaveAttribute("aria-haspopup", "menu");
    await expect.element(bay).toHaveAttribute("aria-expanded", "true");
  });

  // A phone is always a touch screen, so these sizes for a mouse never show on one.
  it.skipIf(isIphone)(
    "matches the reference pill, with a ▾ marker and a --foreground border on hover",
    async () => {
      const screen = await render(<PickerChip>This week</PickerChip>);
      const chip = screen.getByRole("button", { name: "This week" }).element();
      const style = getComputedStyle(chip);
      const marker = chip.querySelector(".tl-picker-chip__marker");
      expect({
        height: chip.getBoundingClientRect().height,
        radius: style.borderTopLeftRadius,
        border: [style.borderTopWidth, paint(style.borderTopColor).join()],
        background: paint(style.backgroundColor).join(),
        fontSize: style.fontSize,
        padding: [style.paddingLeft, style.paddingRight],
        marker: [
          marker?.textContent,
          marker?.getAttribute("aria-hidden"),
          marker && getComputedStyle(marker).opacity,
        ],
      }).toEqual({
        height: 36,
        radius: "9999px",
        border: ["1px", resolveToken("input").join()],
        background: resolveToken("card").join(),
        fontSize: "13px",
        padding: ["14px", "12px"],
        marker: ["▾", "true", "0.6"],
      });
      const hovered = await whileForced(chip, ["hover"], () =>
        paint(getComputedStyle(chip).borderTopColor),
      );
      expect(hovered).toEqual(resolveToken("foreground"));
    },
  );
});

describe("ChoiceChip", () => {
  it("toggles aria-pressed and inverts to ink when pressed", async () => {
    const screen = await render(<Toggle />);
    const chip = screen.getByRole("button", { name: "Only open harbors along the whole coast" });
    await expect.element(chip).toHaveAttribute("aria-pressed", "false");
    const style = getComputedStyle(chip.element());
    expect({
      height: chip.element().getBoundingClientRect().height >= 44,
      radius: style.borderTopLeftRadius,
      border: paint(style.borderTopColor).join(),
      background: paint(style.backgroundColor).join(),
      fontSize: style.fontSize,
      align: style.textAlign,
      cutOff: chip.element().scrollWidth > chip.element().clientWidth,
    }).toEqual({
      height: true,
      radius: "10px",
      border: resolveToken("input").join(),
      background: resolveToken("card").join(),
      fontSize: "14px",
      align: "start",
      cutOff: false,
    });
    await chip.click();
    await expect.element(chip).toHaveAttribute("aria-pressed", "true");
    const pressed = getComputedStyle(chip.element());
    expect([paint(pressed.backgroundColor), paint(pressed.color)]).toEqual([
      resolveToken("foreground"),
      resolveToken("card"),
    ]);
    await chip.click();
    await expect.element(chip).toHaveAttribute("aria-pressed", "false");
  });
});

describe("long labels", () => {
  const LONG: ChipOption[] = [
    { value: "recipes", label: "Recipes and meal plans for the whole week" },
    { value: "word", label: "Donaudampfschifffahrtsgesellschaft" },
    { value: "short", label: "Photos" },
  ];

  it("wrap in full at 320px, alone, in a group and in a picker sheet", async () => {
    await page.viewport(320, 700);
    await render(
      <>
        <ChoiceChip>{LONG[0]?.label} and every weekend after that</ChoiceChip>
        <ChoiceChipGroup legend="Folder" options={LONG} onChange={() => {}} />
        <PickerSheet
          open
          title="Move"
          legend="Folder"
          options={LONG}
          onClose={() => {}}
          onApply={() => {}}
        />
      </>,
    );
    const chips = [...document.querySelectorAll(".tl-choice-chip")];
    expect(chips).toHaveLength(7);
    const cut = chips.filter(
      (chip) => chip.scrollWidth > chip.clientWidth || chip.scrollHeight > chip.clientHeight,
    );
    expect(cut.map((chip) => chip.textContent)).toEqual([]);
    const heights = chips.map((chip) => chip.getBoundingClientRect().height);
    expect(Math.min(...heights)).toBeGreaterThanOrEqual(44);
    expect(heights[0]).toBeGreaterThan(44);
  });

  it("leave a one-line chip 44px tall", async () => {
    const screen = await render(<ChoiceChip>Photos</ChoiceChip>);
    expect(screen.getByRole("button").element().getBoundingClientRect().height).toBe(44);
  });
});

describe("groups", () => {
  // A phone is always a touch screen, so these sizes for a mouse never show on one.
  it.skipIf(isIphone)(
    "name themselves with a hidden legend and lay out as the reference does",
    async () => {
      const screen = await render(<Groups />);
      const category = screen.getByRole("group", { name: "Category" }).element();
      const sort = screen.getByRole("group", { name: "Sort by" }).element();
      const chips = [...category.querySelectorAll("button")].map((chip) =>
        chip.getBoundingClientRect(),
      );
      // Two columns: the first two chips share a row, the third starts the next one.
      expect([
        chips[0]?.top === chips[1]?.top,
        (chips[1]?.left ?? 0) > (chips[0]?.left ?? 0),
      ]).toEqual([true, true]);
      expect([chips[2]?.left, (chips[2]?.top ?? 0) > (chips[0]?.top ?? 0)]).toEqual([
        chips[0]?.left,
        true,
      ]);
      const legend = category.querySelector("legend")?.getBoundingClientRect();
      expect([legend?.width, legend?.height]).toEqual([1, 1]);
      const style = getComputedStyle(sort);
      expect({
        radius: style.borderTopLeftRadius,
        border: [style.borderTopWidth, paint(style.borderTopColor).join()],
        padding: style.paddingTop,
      }).toEqual({ radius: "10px", border: ["1px", resolveToken("input").join()], padding: "2px" });
      const option = screen.getByRole("button", { name: "Date" }).element();
      const optionStyle = getComputedStyle(option);
      expect([
        option.getBoundingClientRect().height,
        optionStyle.paddingLeft,
        optionStyle.fontSize,
        optionStyle.borderTopLeftRadius,
      ]).toEqual([36, "10px", "14px", "7px"]);
      expect(paint(optionStyle.backgroundColor)).toEqual(resolveToken("foreground"));
    },
  );

  it("choose a different option, and keep the chosen one when it's pressed again", async () => {
    const onCategory = vi.fn<(value: string) => void>();
    const onSort = vi.fn<(value: string) => void>();
    const screen = await render(<Groups onCategory={onCategory} onSort={onSort} />);
    const gear = screen.getByRole("button", { name: "Gear" });
    const food = screen.getByRole("button", { name: "Food and water" });
    const date = screen.getByRole("button", { name: "Date" });
    const name = screen.getByRole("button", { name: "Name" });
    await gear.click();
    await date.click();
    expect([onCategory.mock.calls, onSort.mock.calls]).toEqual([[], []]);
    await expect.element(gear).toHaveAttribute("aria-pressed", "true");
    await expect.element(date).toHaveAttribute("aria-pressed", "true");
    await food.click();
    await name.click();
    expect([onCategory.mock.calls, onSort.mock.calls]).toEqual([[["food"]], [["name"]]]);
    await expect.element(gear).toHaveAttribute("aria-pressed", "false");
    await expect.element(food).toHaveAttribute("aria-pressed", "true");
    await expect.element(name).toHaveAttribute("aria-pressed", "true");
    await food.click();
    await expect.element(food).toHaveAttribute("aria-pressed", "true");
    expect(document.querySelectorAll('[aria-pressed="true"]')).toHaveLength(2);
  });
});

describe("keyboard", () => {
  it("tabs to every enabled chip, skips disabled ones, and presses with Enter and Space", async () => {
    const screen = await render(
      <>
        <PickerChip>This week</PickerChip>
        <Groups />
      </>,
    );
    const order = ["This week", "Gear", "Food and water", "Harbor fees", "Date", "Name"];
    const reached = await sequentially(order, async (name) => {
      await userEvent.keyboard("{Tab}");
      return document.activeElement === screen.getByRole("button", { name }).element()
        ? name
        : null;
    });
    expect(reached).toEqual(order);
    await userEvent.keyboard("{Shift>}{Tab}{/Shift}{Shift>}{Tab}{/Shift}");
    await userEvent.keyboard("{Enter}");
    await expect
      .element(screen.getByRole("button", { name: "Harbor fees" }))
      .toHaveAttribute("aria-pressed", "true");
    await userEvent.keyboard("{Tab}{Tab}");
    await userEvent.keyboard(" ");
    await expect
      .element(screen.getByRole("button", { name: "Name" }))
      .toHaveAttribute("aria-pressed", "true");
    for (const name of ["Fuel", "Size"]) {
      const disabled = screen.getByRole("button", { name }).element();
      expect([disabled.matches(":disabled"), getComputedStyle(disabled).opacity]).toEqual([
        true,
        "0.5",
      ]);
    }
  });
});

describe("tap targets", () => {
  it.each(tapScreens(390, 800))("are at least 44px tall %s", async (_label, setUp) => {
    await setUp();
    const screen = await render(
      <>
        <PickerChip>This week</PickerChip>
        <ChoiceChip>Open now</ChoiceChip>
        <Groups />
      </>,
    );
    const short = ["This week", "Open now", "Gear", "Date", "Name"].filter(
      (name) => screen.getByRole("button", { name }).element().getBoundingClientRect().height < 44,
    );
    expect(short).toEqual([]);
  });
});

const combinations = PALETTES.flatMap((palette) =>
  THEMES.map((theme) => [palette, theme] as const),
);
const STATES: ForcedState[][] = [[], ["hover"], ["hover", "active"]];

describe.each(combinations)("%s in %s mode", (palette, theme) => {
  beforeEach(() => {
    root.dataset.palette = palette;
    root.dataset.theme = theme;
  });

  it("shows an open PickerChip with a --muted fill and a readable label", async () => {
    const screen = await render(<PickerChip expanded>This week</PickerChip>);
    const chip = screen.getByRole("button", { name: "This week" }).element();
    expect(paintedBackground(chip)).toEqual(resolveToken("muted"));
    expect(textContrast(chip)).toBeGreaterThanOrEqual(4.5);
  });

  it.each(["card", "background"])(
    "keeps every label at 4.5:1 and every line at 3:1 on --%s",
    async (surface) => {
      const screen = await render(
        <div
          style={{ background: `var(--${surface})`, padding: "16px", display: "grid", gap: "12px" }}
        >
          <div>
            <Badge>Weekly</Badge>
          </div>
          <PickerChip>This week</PickerChip>
          <ChoiceChip>Open harbors</ChoiceChip>
          <Groups />
        </div>,
      );
      const where = `${palette} ${theme} on --${surface}`;
      const failures: string[] = [];
      const badge = screen.getByText("Weekly").element();
      const badgeRatio = textContrast(badge);
      if (badgeRatio < 4.5) {
        failures.push(`${where}: badge ${badgeRatio.toFixed(2)}:1`);
      }
      const names = ["This week", "Open harbors", "Gear", "Food and water", "Date", "Name"];
      const surfaceColor = resolveToken(surface);
      const results = await sequentially(
        names.flatMap((name) => STATES.map((states) => ({ name, states }))),
        async ({ name, states }) => {
          const chip = screen.getByRole("button", { name }).element();
          return whileForced(chip, states, () => ({
            label: `${name} ${states.join("+") || "rest"}`,
            text: textContrast(chip),
          }));
        },
      );
      for (const { label, text } of results.filter((result) => result.text < 4.5)) {
        failures.push(`${where}: ${label} ${text.toFixed(2)}:1`);
      }
      for (const name of ["This week", "Open harbors"]) {
        const chip = screen.getByRole("button", { name }).element();
        const border = paint(getComputedStyle(chip).borderTopColor);
        const ratio = Math.min(
          contrast(border, surfaceColor),
          contrast(border, paintedBackground(chip)),
        );
        if (ratio < 3) {
          failures.push(`${where}: ${name} border ${ratio.toFixed(2)}:1`);
        }
      }
      const segmented = screen.getByRole("group", { name: "Sort by" }).element();
      const groupBorder = contrast(paint(getComputedStyle(segmented).borderTopColor), surfaceColor);
      if (groupBorder < 3) {
        failures.push(`${where}: segmented border ${groupBorder.toFixed(2)}:1`);
      }
      const rings = await sequentially(["This week", "Gear", "Name"], async (name) => {
        const chip = screen.getByRole("button", { name }).element();
        return whileForced(chip, ["focus", "focus-visible"], () => {
          const style = getComputedStyle(chip);
          return {
            shape: [style.outlineStyle, style.outlineWidth, style.outlineOffset].join(" "),
            ratio: contrast(paint(style.outlineColor), surfaceColor),
          };
        });
      });
      expect(rings.map((ring) => ring.shape)).toEqual(Array(3).fill("solid 2px 2px"));
      for (const ring of rings.filter(({ ratio }) => ratio < 3)) {
        failures.push(`${where}: focus ring ${ring.ratio.toFixed(2)}:1`);
      }
      expect(failures).toEqual([]);
    },
  );
});
