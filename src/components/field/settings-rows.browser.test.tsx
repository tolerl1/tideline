// A horizontal Field in a real browser, alone and in a list of settings with switches and checkboxes.
import "../../tokens.css";
import "../../components.css";
import { page } from "vitest/browser";
import { render } from "vitest-browser-react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { textContrast } from "../../../test/states.js";
import { PALETTES, THEMES } from "../../tokens/palettes.js";
import { Checkbox } from "../selection/Checkbox.js";
import { Switch } from "../selection/Switch.js";
import { Field } from "./Field.js";
import { FieldGroup } from "./FieldGroup.js";
import { Input } from "./Input.js";
import { Select } from "./Select.js";

const root = document.documentElement;

beforeEach(async () => {
  await page.viewport(1280, 800);
});

afterEach(() => {
  root.removeAttribute("data-palette");
  root.removeAttribute("data-theme");
});

/** The box of the one element that matches. */
function box(selector: string): DOMRect {
  const found = document.querySelectorAll(selector);
  const [first] = found;
  if (first === undefined || found.length > 1) {
    throw new Error(`${found.length} elements match ${selector}`);
  }
  return first.getBoundingClientRect();
}

/** Halfway down a box. */
const middle = ({ top, height }: DOMRect): number => top + height / 2;

const LABEL = ".tl-field__label";
const CONTROL = ".tl-control";
const HINT = ".tl-field__hint";
const ERROR = ".tl-field__error";

const language = (
  <Select>
    <option>English</option>
    <option>{"A language with a very long name ".repeat(4)}</option>
  </Select>
);
const controls: Array<[string, React.ReactNode]> = [
  ["a Select", language],
  ["an Input", <Input key="input" />],
];

/** A container of a set width. */
function Space({ width, children }: { width: number; children: React.ReactNode }): React.ReactNode {
  return <div style={{ inlineSize: `${width}px` }}>{children}</div>;
}

describe("a horizontal Field with room", () => {
  it.each(controls)(
    "puts its text on the left and %s at the right edge",
    async (_name, control) => {
      await render(
        <Space width={600}>
          <Field orientation="horizontal" label="Language" hint="For menus." error="Pick one.">
            {control}
          </Field>
        </Space>,
      );
      const field = box(".tl-field--horizontal");
      const drawn = box(CONTROL);
      expect([drawn.width, drawn.right, drawn.top]).toEqual([224, field.right, field.top]);
      const texts = [LABEL, HINT, ERROR].map(box);
      for (const text of texts) {
        expect(text.left).toBe(field.left);
        expect(text.right).toBeLessThanOrEqual(drawn.left - 16);
      }
      // Taller than the control, so it starts level with it; 4px between the lines.
      expect(texts.map(({ top }) => top - field.top)).toEqual([0, 25, 50]);
    },
  );

  it("centers a label alone on the control", async () => {
    await render(
      <Space width={600}>
        <Field orientation="horizontal" label="Language">
          {language}
        </Field>
      </Space>,
    );
    expect(middle(box(LABEL))).toBeCloseTo(middle(box(CONTROL)), 1);
    expect(box(".tl-field--horizontal").height).toBe(44);
  });

  it("wraps long text beside the control at 400px", async () => {
    const long = `Where the weekly summary goes ${"x".repeat(60)}`;
    await render(
      <Space width={400}>
        <Field orientation="horizontal" label={long} hint={long} error={long}>
          <Input />
        </Field>
      </Space>,
    );
    const control = box(CONTROL);
    expect([control.top, control.width]).toEqual([box(LABEL).top, 224]);
    for (const selector of [LABEL, HINT, ERROR]) {
      const text = document.querySelector(selector);
      expect(box(selector).width).toBe(160);
      expect(text?.scrollWidth).toBeLessThanOrEqual(160);
      expect(box(selector).height).toBeGreaterThan(40);
    }
    expect(box(HINT).top).toBeGreaterThanOrEqual(box(LABEL).bottom);
    expect(box(ERROR).top).toBeGreaterThanOrEqual(box(HINT).bottom);
  });
});

/** A Field just too narrow for a row. */
const drawNarrow = (orientation: "horizontal" | "vertical"): React.ReactNode => (
  <Space width={399}>
    <Field orientation={orientation} label="Language" hint="For menus." error="Pick one.">
      {language}
    </Field>
  </Space>
);

/** Where each part is, and its size. */
const readParts = (): number[][] =>
  [LABEL, CONTROL, HINT, ERROR].map((part) => {
    const { top, width, height } = box(part);
    return [top, width, height];
  });

it.each([1280, 390])(
  "stacks like a vertical Field under 400px, on a %ipx screen",
  async (width) => {
    await page.viewport(width, 800);
    const screen = await render(drawNarrow("horizontal"));
    const stacked = readParts();
    expect(stacked[1]?.[1]).toBe(399);
    const tops = stacked.map(([top]) => top ?? 0);
    expect(tops).toEqual(tops.toSorted((a, b) => a - b));
    expect(new Set(tops).size).toBe(4);
    await screen.rerender(drawNarrow("vertical"));
    expect(stacked).toEqual(readParts());
  },
);

/** A list of settings, one of each kind. */
function Settings({ surface = "card" }: { surface?: string }): React.ReactNode {
  return (
    <div style={{ background: `var(--${surface})` }}>
      <Switch label="Alerts" hint="On this device." />
      <Checkbox label="Photos" hint="Last 30 days." error="Choose one." controlPosition="end" />
      <Field orientation="horizontal" label="Language" hint="For menus." error="Pick one." required>
        {language}
      </Field>
      <Field label="Nickname">
        <Input />
      </Field>
    </div>
  );
}

/** The color and size of the label with exactly this text. */
function labelLook(text: string): string {
  const label = [
    ...document.querySelectorAll(".tl-field__label, .tl-selection__text > :first-child"),
  ].find((element) => element.firstChild?.textContent === text);
  if (label === undefined) {
    throw new Error(`no label "${text}"`);
  }
  const { color, fontSize } = getComputedStyle(label);
  return `${color} ${fontSize}`;
}

describe("a list of settings", () => {
  it("lines up on the right, with labels that match", async () => {
    const screen = await render(
      <Space width={600}>
        <Settings />
      </Space>,
    );
    const rights = [
      screen.getByRole("switch"),
      screen.getByRole("checkbox"),
      screen.getByRole("combobox"),
    ].map((control) => control.element().getBoundingClientRect().right);
    expect(rights).toEqual([rights[0], rights[0], rights[0]]);
    const switchLabel = labelLook("Alerts");
    expect(labelLook("Language")).toBe(switchLabel);
    expect(labelLook("Nickname")).not.toBe(switchLabel);
    await screen.rerender(
      <Space width={300}>
        <Settings />
      </Space>,
    );
    expect(labelLook("Language")).toBe(switchLabel);
  });

  it.each(
    PALETTES.flatMap((palette) =>
      THEMES.flatMap((theme) =>
        ["card", "background"].map((surface) => [palette, theme, surface] as const),
      ),
    ),
  )("keeps every text at 4.5:1 in %s, %s, on --%s", async (palette, theme, surface) => {
    root.dataset.palette = palette;
    root.dataset.theme = theme;
    await render(<Settings surface={surface} />);
    const texts = [
      ...document.querySelectorAll(
        ".tl-selection__text > *, .tl-field__label, .tl-field__hint, .tl-field__error",
      ),
    ];
    expect(texts).toHaveLength(9);
    const faint = texts
      .map((text) => [text.textContent, textContrast(text)] as const)
      .filter(([, ratio]) => ratio < 4.5);
    expect(faint).toEqual([]);
  });
});

it("names, describes and marks its control, and takes the Field's own props", async () => {
  const ref: { current: HTMLDivElement | null } = { current: null };
  const screen = await render(
    <Field
      orientation="horizontal"
      label="Language"
      hint="For menus."
      error="Pick one."
      required
      ref={ref}
      className="mine"
      style={{ marginBlockStart: "7px" }}
      data-kind="setting"
    >
      {language}
    </Field>,
  );
  const control = screen.getByRole("combobox", { name: "Language", exact: true });
  await expect.element(control).toHaveAccessibleDescription("For menus. Pick one.");
  await expect.element(control).toHaveAttribute("aria-invalid", "true");
  await expect.element(control).toHaveAttribute("aria-required", "true");
  expect(document.querySelectorAll(".tl-required-mark")).toHaveLength(1);
  const outer = screen.container.firstElementChild;
  expect(ref.current).toBe(outer);
  expect(outer?.matches('.mine[data-kind="setting"]')).toBe(true);
  expect(ref.current?.style.marginBlockStart).toBe("7px");
  expect(document.querySelectorAll(".mine")).toHaveLength(1);
});

describe("in a narrow container", () => {
  const parents: Array<[string, React.CSSProperties]> = [
    ["a block", {}],
    ["a grid", { display: "grid" }],
    ["a flex row", { display: "flex" }],
    ["a flex column", { display: "flex", flexDirection: "column" }],
  ];
  const cases = parents.flatMap(([where, style]) =>
    controls.map(([name, control]) => ({ where, style, name, control })),
  );

  describe.each([320, 390])("on a %ipx screen", (width) => {
    it.each(cases)("keeps $name inside $where", async ({ style, control }) => {
      await page.viewport(width, 800);
      await render(
        <div className="space" style={{ ...style, inlineSize: "200px" }}>
          <Field orientation="horizontal" label="Language">
            {control}
          </Field>
        </div>,
      );
      expect(box(CONTROL).width).toBe(200);
      expect(box(CONTROL).right).toBe(box(".space").right);
    });
  });

  it.each([
    { space: 900, across: false },
    { space: 600, across: true },
    { space: 300, across: true },
  ])("fits a FieldGroup row in $space px", async ({ space, across }) => {
    await render(
      <Space width={space}>
        <FieldGroup columns={[1, 1]}>
          {controls.map(([name, control]) => (
            <Field key={name} orientation="horizontal" label={name}>
              {control}
            </Field>
          ))}
        </FieldGroup>
      </Space>,
    );
    const fields = [...document.querySelectorAll(".tl-field--horizontal")];
    expect(fields).toHaveLength(2);
    for (const field of fields) {
      const control = field.querySelector(CONTROL)?.getBoundingClientRect();
      const area = field.getBoundingClientRect();
      expect(control?.right).toBeCloseTo(area.right, 1);
      // Each one measures its own space, not the row's.
      expect(Math.round(control?.width ?? 0)).toBe(across ? Math.round(area.width) : 224);
    }
  });
});
