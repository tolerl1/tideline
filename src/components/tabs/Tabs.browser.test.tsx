// Tabs in a real browser: roles, keyboard, hidden panels, scrolling, geometry and contrast.
import "../../tokens.css";
import "../../components.css";
import { useState } from "react";
import { cdp, page, userEvent } from "vitest/browser";
import { render } from "vitest-browser-react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { contrast, resolveToken } from "../../../test/color.js";
import {
  paint,
  parkPointer,
  sequentially,
  textContrast,
  whileForced,
  type ForcedState,
} from "../../../test/states.js";
import { PALETTES, THEMES } from "../../tokens/palettes.js";
import { Tabs, type TabItem } from "./Tabs.js";

const root = document.documentElement;

// Read final state colors, not values partway through a transition.
const noTransitions = document.createElement("style");
noTransitions.textContent = "*, *::before, *::after { transition: none !important; }";
document.head.append(noTransitions);

const ITEMS: TabItem[] = [
  { value: "overview", label: "Overview", panel: <p>Three tasks left.</p> },
  { value: "archive", label: "Archive", panel: <p>Nothing archived.</p>, disabled: true },
  { value: "notes", label: "Notes", panel: <input aria-label="New note" /> },
  { value: "files", label: "Files", panel: <p>Two files.</p> },
];
const MANY: TabItem[] = Array.from({ length: 12 }, (_, index) => ({
  value: `week-${index + 1}`,
  label: `Week number ${index + 1}`,
  panel: <p>Plan {index + 1}</p>,
}));

/** Tabs that hold their own value. */
function Stateful({
  items = ITEMS,
  start = "overview",
  label = "Project",
  onChange = () => {},
}: {
  items?: TabItem[];
  start?: string;
  label?: string;
  onChange?: (value: string) => void;
}): React.ReactNode {
  const [value, setValue] = useState(start);
  return (
    <Tabs
      label={label}
      items={items}
      value={value}
      onChange={(next) => {
        onChange(next);
        setValue(next);
      }}
    />
  );
}

/** The focused element's text, or its accessible label. */
function focused(): string {
  const element = document.activeElement;
  return element?.getAttribute("aria-label") ?? element?.textContent ?? "";
}

/** Presses keys one at a time and returns what has focus after each. */
async function press(keys: string[]): Promise<string[]> {
  return sequentially(keys, async (key) => {
    await userEvent.keyboard(key);
    return focused();
  });
}

/** Finds an element or fails the test. */
function query(selector: string, within: ParentNode = document): HTMLElement {
  const element = within.querySelector<HTMLElement>(selector);
  if (element === null) {
    throw new Error(`no ${selector}`);
  }
  return element;
}

beforeEach(async () => {
  await page.viewport(1280, 800);
  await parkPointer();
});

afterEach(async () => {
  root.removeAttribute("data-palette");
  root.removeAttribute("data-theme");
  await cdp().send("Emulation.setTouchEmulationEnabled", { enabled: false });
});

describe("what it shows", () => {
  it("names the row and shows only the chosen tab's panel, named by its tab", async () => {
    const screen = await render(<Stateful />);
    await expect.element(screen.getByRole("tablist", { name: "Project" })).toBeVisible();
    const tabs = screen.getByRole("tab").elements();
    expect(tabs.map((tab) => [tab.textContent, tab.getAttribute("aria-selected")])).toEqual([
      ["Overview", "true"],
      ["Archive", "false"],
      ["Notes", "false"],
      ["Files", "false"],
    ]);
    const panels = screen.getByRole("tabpanel");
    expect(panels.elements()).toHaveLength(1);
    await expect.element(panels).toHaveAccessibleName("Overview");
    await expect.element(panels).toHaveTextContent("Three tasks left.");
  });

  it("links each tab to its own panel when two Tabs share a page", async () => {
    await render(
      <>
        <Stateful />
        <Stateful label="Other project" />
      </>,
    );
    const tabs = [...document.querySelectorAll('[role="tab"]')];
    const panels = tabs.map((tab) => {
      const matches = document.querySelectorAll(`[id="${tab.getAttribute("aria-controls")}"]`);
      expect(matches).toHaveLength(1);
      expect(matches[0]?.getAttribute("aria-labelledby")).toBe(tab.id);
      return matches[0];
    });
    expect(new Set(panels).size).toBe(8);
    expect(new Set(tabs.map((tab) => tab.id)).size).toBe(8);
  });

  it("passes other props, a class and a ref to the outer element", async () => {
    const ref = vi.fn<(element: HTMLDivElement | null) => void>();
    await render(
      <Tabs
        label="Project"
        items={ITEMS}
        value="files"
        onChange={() => {}}
        className="wide"
        id="project-tabs"
        ref={ref}
      />,
    );
    const outer = query("#project-tabs");
    expect(outer.className).toBe("tl-tabs wide");
    expect(ref).toHaveBeenCalledWith(outer);
  });
});

describe("choosing with the pointer", () => {
  it("reports a different tab once, and nothing for the chosen or a disabled one", async () => {
    const onChange = vi.fn<(value: string) => void>();
    const screen = await render(<Stateful onChange={onChange} />);
    await screen.getByRole("tab", { name: "Overview" }).click();
    await screen.getByRole("tab", { name: "Archive" }).click({ force: true });
    expect(onChange.mock.calls).toEqual([]);
    await screen.getByRole("tab", { name: "Files" }).click();
    expect(onChange.mock.calls).toEqual([["files"]]);
    await expect.element(screen.getByRole("tabpanel")).toHaveTextContent("Two files.");
  });

  it("keeps showing the app's value until the app changes it", async () => {
    const screen = await render(
      <Tabs label="Project" items={ITEMS} value="overview" onChange={() => {}} />,
    );
    await screen.getByRole("tab", { name: "Files" }).click();
    await expect.element(screen.getByRole("tabpanel")).toHaveAccessibleName("Overview");
  });
});

describe("the arrow keys", () => {
  it("move focus and switch the panel, wrapping and skipping disabled tabs", async () => {
    const onChange = vi.fn<(value: string) => void>();
    const screen = await render(<Stateful onChange={onChange} />);
    await userEvent.keyboard("{Tab}");
    expect(
      await press([
        "{ArrowRight}",
        "{ArrowRight}",
        "{ArrowRight}",
        "{ArrowLeft}",
        "{Home}",
        "{End}",
      ]),
    ).toEqual(["Notes", "Files", "Overview", "Files", "Overview", "Files"]);
    expect(onChange.mock.calls.flat()).toEqual([
      "notes",
      "files",
      "overview",
      "files",
      "overview",
      "files",
    ]);
    await expect.element(screen.getByRole("tabpanel")).toHaveAccessibleName("Files");
    await userEvent.keyboard("{End}");
    expect(onChange).toHaveBeenCalledTimes(6);
  });

  it("swap in right-to-left text", async () => {
    await render(
      <div dir="rtl">
        <Stateful />
      </div>,
    );
    await userEvent.keyboard("{Tab}");
    expect(await press(["{ArrowLeft}", "{ArrowRight}", "{ArrowRight}"])).toEqual([
      "Notes",
      "Overview",
      "Files",
    ]);
  });

  it("leave Up, Down and key combinations to the browser", async () => {
    const onChange = vi.fn<(value: string) => void>();
    await render(<Stateful onChange={onChange} />);
    const tab = query('[aria-selected="true"]');
    tab.focus();
    const handled = [
      { key: "ArrowUp" },
      { key: "ArrowDown" },
      { key: "ArrowRight", altKey: true },
      { key: "ArrowRight", ctrlKey: true },
      { key: "End", shiftKey: true },
      { key: "ArrowLeft", metaKey: true },
      { key: "ArrowRight" },
    ].map(
      (init) =>
        !tab.dispatchEvent(
          new KeyboardEvent("keydown", { ...init, bubbles: true, cancelable: true }),
        ),
    );
    expect(handled).toEqual([false, false, false, false, false, false, true]);
    expect(onChange.mock.calls).toEqual([["notes"]]);
  });

  it("change nothing when only one tab is enabled", async () => {
    const onChange = vi.fn<(value: string) => void>();
    await render(<Stateful items={ITEMS.slice(0, 2)} onChange={onChange} />);
    await userEvent.keyboard("{Tab}");
    expect(await press(["{ArrowRight}", "{ArrowLeft}", "{End}"])).toEqual([
      "Overview",
      "Overview",
      "Overview",
    ]);
    expect(onChange).not.toHaveBeenCalled();
  });
});

describe("the Tab key", () => {
  it("stops once in the row, then at the open panel, then inside it", async () => {
    await render(
      <>
        <Stateful start="notes" />
        <button type="button">After</button>
      </>,
    );
    await userEvent.keyboard("{Tab}");
    expect(focused()).toBe("Notes");
    await userEvent.keyboard("{Tab}");
    expect(document.activeElement).toBe(query('[role="tabpanel"]:not([hidden])'));
    expect(await press(["{Tab}", "{Tab}"])).toEqual(["New note", "After"]);
  });

  it.each([
    ["a disabled item: its panel shows", "archive", ["Nothing archived."]],
    ["nothing: no panel shows", "missing", []],
  ])("stops at the first enabled tab when value names %s", async (_label, value, shown) => {
    const onChange = vi.fn<(value: string) => void>();
    await render(<Tabs label="Project" items={ITEMS} value={value} onChange={onChange} />);
    const open = [...document.querySelectorAll('[role="tabpanel"]:not([hidden])')];
    expect(open.map((panel) => panel.textContent)).toEqual(shown);
    await userEvent.keyboard("{Tab}");
    expect(focused()).toBe("Overview");
    await userEvent.keyboard("{Enter}");
    expect(onChange.mock.calls).toEqual([["overview"]]);
  });

  it("skips a row with no tabs, or none enabled", async () => {
    const disabled = ["One", "Two"].map((name) => ({
      value: name,
      label: name,
      panel: name,
      disabled: true,
    }));
    await render(
      <>
        <Stateful items={[]} label="Empty" />
        <Stateful items={disabled} start="missing" label="Disabled" />
        <button type="button">After</button>
      </>,
    );
    await userEvent.keyboard("{Tab}");
    expect(focused()).toBe("After");
  });
});

describe("hidden panels", () => {
  it("keep what was typed, out of reach of the keyboard and screen readers", async () => {
    const screen = await render(<Stateful start="notes" />);
    const note = screen.getByRole("textbox", { name: "New note" });
    await note.fill("Bring a map");
    const input = note.element();
    await screen.getByRole("tab", { name: "Overview" }).click();
    expect(input.isConnected).toBe(true);
    expect(input.checkVisibility()).toBe(false);
    expect(screen.getByRole("textbox").elements()).toEqual([]);
    expect(document.querySelectorAll('[role="tabpanel"]')).toHaveLength(4);
    await screen.getByRole("tab", { name: "Notes" }).click();
    expect(screen.getByRole("textbox").element()).toBe(input);
    await expect.element(screen.getByRole("textbox")).toHaveValue("Bring a map");
  });
});

describe("the look", () => {
  it("is 14px text 40px tall, with a 2px line under the chosen and hovered tabs", async () => {
    const screen = await render(<Stateful />);
    const row = getComputedStyle(query(".tl-tabs__row"));
    expect(row.boxShadow).toContain("0px -1px 0px 0px inset");
    const read = (name: string): Record<string, string> => {
      const tab = screen.getByRole("tab", { name }).element();
      const style = getComputedStyle(tab);
      const line = getComputedStyle(tab, "::after");
      return {
        text: paint(style.color).join(),
        line: line.backgroundColor === "rgba(0, 0, 0, 0)" ? "" : paint(line.backgroundColor).join(),
        lineHeight: line.height,
        font: `${style.fontSize} ${style.fontWeight}`,
        height: style.height,
        opacity: style.opacity,
      };
    };
    const common = { lineHeight: "2px", font: "14px 500", height: "40px", opacity: "1" };
    const ink = resolveToken("foreground").join();
    const muted = resolveToken("muted-foreground").join();
    const chosen = { ...common, text: ink, line: resolveToken("accent-text").join() };
    const rest = { ...common, text: muted, line: "" };
    expect(read("Overview")).toEqual(chosen);
    expect(read("Files")).toEqual(rest);
    expect(read("Archive")).toEqual({ ...rest, opacity: "0.5" });
    const forced = async (name: string, state: ForcedState): Promise<Record<string, string>> =>
      whileForced(screen.getByRole("tab", { name }).element(), [state], () => read(name));
    const marked = { ...common, text: ink, line: resolveToken("input").join() };
    expect(await forced("Files", "hover")).toEqual(marked);
    expect(await forced("Files", "active")).toEqual(marked);
    expect(await forced("Overview", "hover")).toEqual(chosen);
    expect(await forced("Archive", "hover")).toEqual({ ...rest, opacity: "0.5" });
  });

  it("animates the line, but not under reduced motion", async () => {
    await render(<Stateful />);
    noTransitions.disabled = true;
    try {
      const durations = (): string[] => {
        const tab = query('[role="tab"]');
        return [tab, "::after" as const].map((part) =>
          part === "::after"
            ? getComputedStyle(tab, part).transitionDuration
            : getComputedStyle(tab).transitionDuration,
        );
      };
      expect(durations()).toEqual(["0.15s", "0.15s"]);
      await cdp().send("Emulation.setEmulatedMedia", {
        features: [{ name: "prefers-reduced-motion", value: "reduce" }],
      });
      expect(durations()).toEqual(["0s", "0s"]);
    } finally {
      noTransitions.disabled = false;
      await cdp().send("Emulation.setEmulatedMedia", { features: [] });
    }
  });
});

/** How far the chosen tab sticks out of its row, in pixels. Under 1 is rounding. */
function cutOff(): number {
  const row = query(".tl-tabs__row").getBoundingClientRect();
  const tab = query('[aria-selected="true"]').getBoundingClientRect();
  return Math.max(0, row.left - tab.left, tab.right - row.right);
}

/** Tabs on week 9, in a section that can be hidden. */
function section(display: string): React.ReactNode {
  return (
    <div style={{ display }}>
      <Tabs label="Weeks" items={MANY} value="week-9" onChange={() => {}} />
    </div>
  );
}

describe("a row that doesn't fit", () => {
  it("scrolls sideways at 320px, on one line, without widening the page", async () => {
    await page.viewport(320, 700);
    await render(<Stateful items={MANY} start="week-1" />);
    const row = query(".tl-tabs__row");
    expect(row.scrollWidth).toBeGreaterThan(row.clientWidth);
    expect(row.scrollHeight).toBe(row.clientHeight);
    expect(root.scrollWidth).toBeLessThanOrEqual(320);
    const tabs = [...row.children];
    expect(new Set(tabs.map((tab) => tab.getBoundingClientRect().top)).size).toBe(1);
    expect(new Set(tabs.map((tab) => tab.getBoundingClientRect().height))).toEqual(new Set([44]));
  });

  it.each(["ltr", "rtl"])(
    "brings the chosen tab into view, and only sideways (%s)",
    async (dir) => {
      await page.viewport(320, 700);
      const at = (value: string): React.ReactNode => (
        <div dir={dir}>
          <div style={{ blockSize: "2000px" }} />
          <Tabs label="Weeks" items={MANY} value={value} onChange={() => {}} />
        </div>
      );
      const screen = await render(at("week-9"));
      expect(cutOff()).toBeLessThan(1);
      await screen.rerender(at("week-2"));
      expect(cutOff()).toBeLessThan(1);
      await screen.rerender(at("week-12"));
      expect(cutOff()).toBeLessThan(1);
      expect(root.scrollTop).toBe(0);
    },
  );

  it("brings it into view when a hidden section opens", async () => {
    await page.viewport(320, 700);
    const screen = await render(section("none"));
    await screen.rerender(section("block"));
    await expect.poll(cutOff).toBeLessThan(1);
  });
});

describe("tap targets", () => {
  it.each([
    ["at phone width", async () => page.viewport(390, 800)],
    [
      "on a touch screen",
      async () =>
        cdp().send("Emulation.setTouchEmulationEnabled", { enabled: true, maxTouchPoints: 1 }),
    ],
  ])("are at least 44px tall and wide %s", async (_label, setUp) => {
    await setUp();
    const items = ["A", "B"].map((name) => ({ value: name, label: name, panel: name }));
    await render(<Stateful items={items} start="A" />);
    const sizes = [...document.querySelectorAll('[role="tab"]')].map((tab) => {
      const { width, height } = tab.getBoundingClientRect();
      return Math.min(width, height);
    });
    expect(sizes).toHaveLength(2);
    expect(Math.min(...sizes)).toBeGreaterThanOrEqual(44);
  });
});

const combinations = PALETTES.flatMap((palette) =>
  THEMES.map((theme) => [palette, theme] as const),
);
const STATES: ForcedState[][] = [[], ["hover"], ["hover", "active"]];

describe.each(combinations)("%s in %s mode", (palette, theme) => {
  it.each(["card", "background"])(
    "keeps text at 4.5:1 and lines and rings at 3:1 on --%s",
    async (surface) => {
      root.dataset.palette = palette;
      root.dataset.theme = theme;
      const screen = await render(
        <div style={{ background: `var(--${surface})`, padding: "16px" }}>
          <Stateful />
        </div>,
      );
      const behind = resolveToken(surface);
      const results = await sequentially(
        ["Overview", "Files"].flatMap((name) => STATES.map((states) => ({ name, states }))),
        async ({ name, states }) => {
          const tab = screen.getByRole("tab", { name }).element();
          return whileForced(tab, states, () => ({
            what: `${name} ${states.join("+") || "rest"}`,
            text: textContrast(tab),
            // An unchosen tab at rest has no line.
            line:
              name === "Files" && states.length === 0
                ? 21
                : contrast(paint(getComputedStyle(tab, "::after").backgroundColor), behind),
          }));
        },
      );
      expect(results.filter(({ text, line }) => text < 4.5 || line < 3)).toEqual([]);
      const parts = [screen.getByRole("tab", { name: "Files" }), screen.getByRole("tabpanel")];
      const rings = await sequentially(parts, async (part) => {
        const element = part.element();
        return whileForced(element, ["focus", "focus-visible"], () => {
          const style = getComputedStyle(element);
          return {
            shape: [style.outlineStyle, style.outlineWidth, style.outlineOffset].join(" "),
            visible: contrast(paint(style.outlineColor), behind) >= 3,
          };
        });
      });
      // The tab's ring is drawn inside it, so the scrolling row can't cut it off.
      expect(rings).toEqual([
        { shape: "solid 2px -2px", visible: true },
        { shape: "solid 2px 2px", visible: true },
      ]);
    },
  );
});

it("follows the mode of its own section", async () => {
  root.dataset.theme = "light";
  await render(
    <div data-palette="olympic-coast" data-theme="dark" data-testid="dark">
      <Stateful />
    </div>,
  );
  const dark = query('[data-testid="dark"]');
  const line = getComputedStyle(query('[aria-selected="true"]'), "::after").backgroundColor;
  expect(paint(line)).toEqual(resolveToken("accent-text", dark));
  expect(paint(line)).not.toEqual(resolveToken("accent-text"));
});
