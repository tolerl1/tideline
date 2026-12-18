// FieldSet, FieldGroup and FieldSeparator in a real browser: names, spacing, rows and contrast.
import "../../tokens.css";
import "../../components.css";
import { cdp, page, userEvent } from "vitest/browser";
import { render } from "vitest-browser-react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { resolveToken } from "../../../test/color.js";
import { isChromium, setTouch, tapScreens } from "../../../test/emulate.js";
import { paint, sequentially, textContrast, whileForced } from "../../../test/states.js";
import { PALETTES, THEMES } from "../../tokens/palettes.js";
import { Button } from "../button/Button.js";
import { ChoiceChip } from "../chips/ChoiceChip.js";
import { ChoiceChipGroup } from "../chips/ChoiceChipGroup.js";
import { PickerChip } from "../chips/PickerChip.js";
import { SegmentedControl } from "../chips/SegmentedControl.js";
import { Checkbox } from "../selection/Checkbox.js";
import { RadioGroup } from "../selection/RadioGroup.js";
import { Switch } from "../selection/Switch.js";
import { Field } from "./Field.js";
import { FieldGroup } from "./FieldGroup.js";
import { FieldSeparator } from "./FieldSeparator.js";
import { FieldSet } from "./FieldSet.js";
import { Input } from "./Input.js";
import { Select } from "./Select.js";
import { Textarea } from "./Textarea.js";

const root = document.documentElement;

// Read final state colors, not values partway through a transition.
const noTransitions = document.createElement("style");
noTransitions.textContent = "*, *::before, *::after { transition: none !important; }";
document.head.append(noTransitions);

beforeEach(async () => {
  await page.viewport(1280, 800);
});

afterEach(async () => {
  root.removeAttribute("data-palette");
  root.removeAttribute("data-theme");
  if (isChromium) {
    await setTouch(false);
  }
});

const SIZES = [
  { value: "small", label: "Small" },
  { value: "large", label: "Large" },
];

/** The one element that matches. */
function only(selector: string, within: ParentNode = document): HTMLElement {
  const found = within.querySelectorAll<HTMLElement>(selector);
  const [first] = found;
  if (first === undefined || found.length > 1) {
    throw new Error(`${found.length} elements match ${selector}`);
  }
  return first;
}

/** The boxes of every element that matches, in order. */
function boxes(selector: string): DOMRect[] {
  return [...document.querySelectorAll(selector)].map((part) => part.getBoundingClientRect());
}

/** The space between each box and the one before it. */
function gaps(rects: DOMRect[]): number[] {
  return rects.slice(1).map((rect, index) => rect.top - (rects[index]?.bottom ?? Number.NaN));
}

interface AxNode {
  ignored: boolean;
  role?: { value?: string };
  name?: { value?: string };
  description?: { value?: string };
}

/** What Chromium tells screen readers about an element and everything in it. */
async function accessibilityTree(element: Element): Promise<AxNode[]> {
  element.id = "form-layout-tree";
  const { result } = await cdp().send("Runtime.evaluate", {
    expression: `[document, ...[...document.querySelectorAll("iframe")].map((frame) => frame.contentDocument)]
      .map((page) => page?.getElementById("form-layout-tree")).find(Boolean)`,
  });
  if (result.objectId === undefined) {
    throw new Error("the element isn't in the page or its frames");
  }
  const { nodes } = (await cdp().send("Accessibility.queryAXTree", {
    objectId: result.objectId,
  })) as { nodes: AxNode[] };
  return nodes.filter((node) => !node.ignored);
}

/** The role and name of each part with one of these roles. */
function named(nodes: AxNode[], roles: string[]): Array<[string | undefined, string | undefined]> {
  return nodes
    .filter((node) => roles.includes(node.role?.value ?? ""))
    .map((node) => [node.role?.value, node.name?.value]);
}

/** How a group's legend is written. */
const legendStyle = (element: Element): string[] => {
  const { fontSize, fontWeight, lineHeight, color } = getComputedStyle(only("legend", element));
  return [fontSize, fontWeight, lineHeight, paint(color).join()];
};

/** One of each control. */
function Everything({ disabled }: { disabled: boolean }): React.ReactNode {
  return (
    <form data-testid="form">
      <FieldSet legend="Trip" hint="Set by the crew." disabled={disabled}>
        <Field label="Harbor" hint="Where it starts.">
          <Input name="harbor" defaultValue="Kelp Bay" />
        </Field>
        <Textarea aria-label="Notes" name="notes" defaultValue="Bring oars." />
        <Select aria-label="Boat" name="boat">
          <option>Heron</option>
        </Select>
        <Checkbox label="Lunch" name="lunch" defaultChecked />
        <RadioGroup legend="Size" name="size" options={SIZES} value="small" onChange={() => {}} />
        <Switch label="Alerts" name="alerts" defaultChecked />
        <ChoiceChip>Starred</ChoiceChip>
        <ChoiceChipGroup legend="Seat" options={SIZES} value="small" onChange={() => {}} />
        <SegmentedControl legend="View" options={SIZES} value="small" onChange={() => {}} />
        <PickerChip>This week</PickerChip>
        <Button name="save">Save</Button>
      </FieldSet>
    </form>
  );
}

const controls = (): HTMLElement[] => [
  ...document.querySelectorAll<HTMLElement>("form :is(input, textarea, select, button)"),
];

/** How faded an element looks: its own opacity times every ancestor's. */
function fade(element: Element): number {
  let result = 1;
  for (let node: Element | null = element; node !== null; node = node.parentElement) {
    result *= Number(getComputedStyle(node).opacity);
  }
  return result;
}

/** What hover could change on a control. */
const look = (control: Element): string[] => {
  const { backgroundColor, borderTopColor, color, textDecorationLine } = getComputedStyle(control);
  return [backgroundColor, borderTopColor, color, textDecorationLine];
};

describe("FieldSet", () => {
  it("is a fieldset named by its legend, in two sizes", async () => {
    const screen = await render(
      <>
        <FieldSet legend="Address">
          <Input aria-label="Street" />
        </FieldSet>
        <FieldSet legend="Days" legendSize="label">
          <Checkbox label="Monday" />
        </FieldSet>
        <RadioGroup legend="Size" options={SIZES} onChange={() => {}} />
      </>,
    );
    const address = screen.getByRole("group", { name: "Address", exact: true }).element();
    expect(address.tagName).toBe("FIELDSET");
    expect(legendStyle(address)).toEqual([
      "16px",
      "600",
      "20px",
      resolveToken("foreground").join(),
    ]);
    const days = screen.getByRole("group", { name: "Days", exact: true }).element();
    expect(legendStyle(days)).toEqual(legendStyle(screen.getByRole("radiogroup").element()));
    expect(legendStyle(days)[0]).toBe("14px");
  });

  it("puts the hint under the legend and the error last, and describes the group", async () => {
    const screen = await render(
      <>
        <p id="extra">Saved to your profile.</p>
        <FieldSet
          legend="Address"
          hint="Where parcels go."
          error="Fill in the address."
          aria-describedby="extra"
        >
          <Input aria-label="Street" />
          <Checkbox label="Same for letters" />
        </FieldSet>
      </>,
    );
    const group = screen.getByRole("group", { name: "Address", exact: true });
    await expect
      .element(group)
      .toHaveAccessibleDescription("Where parcels go. Fill in the address. Saved to your profile.");
    const tops = [
      screen.getByText("Address", { exact: true }),
      screen.getByText("Where parcels go."),
      screen.getByRole("textbox"),
      screen.getByRole("checkbox"),
      screen.getByText("Fill in the address."),
    ].map((part) => part.element().getBoundingClientRect().top);
    expect(tops).toEqual(tops.toSorted((a, b) => a - b));
    expect(new Set(tops).size).toBe(5);
    expect(screen.container.querySelector("[aria-invalid]")).toBeNull();
  });

  it.each([
    ["empty", ""],
    ["whitespace-only", "  \n "],
  ])("treats an %s hint or error as none", async (_label, blank) => {
    const screen = await render(
      <FieldSet legend="Address" hint={blank} error={blank}>
        <Input aria-label="Street" />
      </FieldSet>,
    );
    expect(screen.getByRole("group").element().hasAttribute("aria-describedby")).toBe(false);
    expect(screen.container.querySelector("p")).toBeNull();
  });

  it("marks only the legend when required", async () => {
    const screen = await render(
      <>
        <FieldSet legend="Days" required>
          <Checkbox label="Monday" />
          <Field label="Note">
            <Input />
          </Field>
        </FieldSet>
        <FieldSet legend="Address">
          <Input aria-label="Street" />
        </FieldSet>
      </>,
    );
    const mark = only(".tl-required-mark");
    expect(mark.closest("legend")?.textContent).toBe("Days*, required");
    expect(mark.getAttribute("aria-hidden")).toBe("true");
    expect(screen.container.querySelector("[aria-required], [required]")).toBeNull();
    const address = screen.getByRole("group", { name: "Address", exact: true }).element();
    expect(only("legend", address).textContent).toBe("Address");
    // The word for screen readers is hidden, and adds no height.
    expect(getComputedStyle(only(".tl-field-set__required")).clipPath).toBe("inset(50%)");
    const heights = boxes("legend").map(({ height }) => height);
    expect(heights).toEqual([20, 20]);
  });

  // Only Chromium lets a test read the accessibility tree (D-131).
  it.skipIf(!isChromium)("tells screen readers a group is required, in its name", async () => {
    const { container } = await render(
      <>
        <FieldSet legend="Days" required hint="Pick at least one.">
          <Checkbox label="Monday" />
        </FieldSet>
        <FieldSet legend="Días" required requiredText="obligatorio">
          <Checkbox label="Lunes" />
        </FieldSet>
        <FieldSet legend="Address">
          <Input aria-label="Street" />
        </FieldSet>
      </>,
    );
    const nodes = await accessibilityTree(container);
    expect(named(nodes, ["group"])).toEqual([
      ["group", "Days, required"],
      ["group", "Días, obligatorio"],
      ["group", "Address"],
    ]);
    expect(nodes.find((node) => node.role?.value === "group")?.description?.value).toBe(
      "Pick at least one.",
    );
    expect(nodes.filter((node) => node.name?.value?.includes("*"))).toEqual([]);
  });

  it("spaces a section 20px apart, and a list as a RadioGroup does", async () => {
    await render(
      <>
        <FieldSet legend="Address" hint="Where parcels go." className="section">
          <Field label="Street">
            <Input />
          </Field>
          <Field label="Note">
            <Input />
          </Field>
        </FieldSet>
        <FieldSet legend="Days" legendSize="label" className="list">
          <Checkbox label="Monday" />
          <Checkbox label="Tuesday" />
        </FieldSet>
        <RadioGroup legend="Size" options={SIZES} onChange={() => {}} className="radios" />
      </>,
    );
    expect(gaps(boxes(".section > :not(legend)"))).toEqual([20, 20]);
    const list = gaps(boxes(".list > *"));
    expect(list).toHaveLength(2);
    expect(list).toEqual(gaps(boxes(".radios > *")));
  });

  it.each(tapScreens(390, 800))("keeps list rows 44px tall and apart %s", async (_name, setUp) => {
    await setUp();
    await render(
      <FieldSet legend="Days" legendSize="label">
        <Checkbox label="Monday" />
        <Checkbox label="Tuesday" hint="Afternoon only." />
        <Checkbox label="Wednesday" />
      </FieldSet>,
    );
    const rows = boxes(".tl-selection");
    expect(rows).toHaveLength(3);
    expect(rows.filter((row) => row.height < 44)).toEqual([]);
    expect(gaps(rows).filter((gap) => gap < 0)).toEqual([]);
  });
});

describe("a disabled FieldSet", () => {
  it("turns off and fades every control once, and nothing else", async () => {
    const screen = await render(<Everything disabled />);
    expect(controls()).toHaveLength(14);
    for (const control of controls()) {
      const name = control.getAttribute("aria-label") ?? control.textContent;
      expect([name, control.matches(":disabled"), fade(control)]).toEqual([name, true, 0.5]);
    }
    for (const text of ["Trip", "Set by the crew.", "Harbor", "Where it starts.", "Size"]) {
      const part = screen.getByText(text, { exact: true }).element();
      expect([text, fade(part)]).toEqual([text, 1]);
    }
  });

  it("is skipped by Tab and left out of the form", async () => {
    const screen = await render(<Everything disabled />);
    const submitted = (): string[] => {
      const form = screen.getByTestId("form").element();
      return form instanceof HTMLFormElement ? [...new FormData(form).keys()] : ["no form"];
    };
    expect(submitted()).toEqual([]);
    await userEvent.keyboard("{Tab}");
    expect(controls()).not.toContain(document.activeElement);
    await screen.rerender(<Everything disabled={false} />);
    expect(submitted()).toEqual(["harbor", "notes", "boat", "lunch", "size", "alerts"]);
  });

  it("looks the same on hover", async () => {
    await render(<Everything disabled />);
    const changed = await sequentially(controls(), async (control) => {
      const rest = look(control);
      const target = control.closest(".tl-selection") ?? control;
      const hovered = await whileForced(target, ["hover"], () => look(control));
      return rest.join() === hovered.join() ? [] : [control.outerHTML];
    });
    expect(changed.flat()).toEqual([]);
  });
});

/** City, state and ZIP. */
const PLACE = ["City", "State", "ZIP"].map((label) => (
  <Field key={label} label={label}>
    <Input />
  </Field>
));

describe("FieldGroup", () => {
  it("stacks fields 20px apart without columns", async () => {
    await render(<FieldGroup>{PLACE}</FieldGroup>);
    expect(gaps(boxes(".tl-field"))).toEqual([20, 20]);
    expect(new Set(boxes(".tl-field").map((box) => box.width)).size).toBe(1);
  });

  it("leaves 32px around a FieldSet, and 20px between fields and around separators", async () => {
    await render(
      <FieldGroup className="sections">
        <Field label="Name">
          <Input />
        </Field>
        <Field label="Nickname">
          <Input />
        </Field>
        <FieldSet legend="Address">{PLACE[0]}</FieldSet>
        <FieldSet legend="Days" legendSize="label">
          <Checkbox label="Monday" />
        </FieldSet>
        <FieldSet legend="Contact">{PLACE[0]}</FieldSet>
        <FieldGroup columns={[1, 1]}>{PLACE}</FieldGroup>
        <FieldSet legend="Pets">{PLACE[0]}</FieldSet>
        <FieldSeparator />
        <FieldSet legend="Plants">{PLACE[0]}</FieldSet>
        <FieldSeparator>or</FieldSeparator>
        <FieldSet legend="Books">{PLACE[0]}</FieldSet>
        <RadioGroup legend="Size" options={SIZES} onChange={() => {}} />
        <Checkbox label="Remember this" />
      </FieldGroup>,
    );
    expect(gaps(boxes(".sections > *"))).toEqual([20, 32, 32, 32, 32, 32, 20, 20, 20, 20, 32, 20]);
  });

  it("starts FieldSets level side by side, and 32px apart once they stack", async () => {
    const screen = await render(
      <div data-testid="box" style={{ inlineSize: "600px" }}>
        <FieldGroup columns={[1, 1]}>
          <FieldSet legend="Address">{PLACE[0]}</FieldSet>
          <FieldSet legend="Contact">{PLACE[1]}</FieldSet>
        </FieldGroup>
      </div>,
    );
    const tops = boxes(".tl-field-set").map(({ top }) => top);
    expect(tops[1]).toBe(tops[0]);
    const box = screen.getByTestId("box").element();
    if (box instanceof HTMLElement) {
      box.style.inlineSize = "300px";
    }
    expect(gaps(boxes(".tl-field-set"))).toEqual([32]);
  });

  it("leaves 32px under FieldSets side by side when more start a new row", async () => {
    await render(
      <div style={{ inlineSize: "600px" }}>
        <FieldGroup columns={[1, 1]}>
          {["Address", "Contact", "Pets", "Plants"].map((legend) => (
            <FieldSet key={legend} legend={legend}>
              {PLACE[0]}
            </FieldSet>
          ))}
        </FieldGroup>
      </div>,
    );
    const [first, second, third, fourth] = boxes(".tl-field-set");
    expect([second?.top, fourth?.top]).toEqual([first?.top, third?.top]);
    expect((third?.top ?? 0) - (first?.bottom ?? 0)).toBe(32);
  });

  it("shares a row in a container of 400px, on any screen", async () => {
    await render(
      <div style={{ inlineSize: "400px" }}>
        <FieldGroup columns={[2, 1, 1]}>{PLACE}</FieldGroup>
      </div>,
    );
    const fields = boxes(".tl-field");
    // 400px, less two 16px gaps, in four shares.
    expect(fields.map(({ width }) => width)).toEqual([184, 92, 92]);
    expect(new Set(fields.map(({ top }) => top)).size).toBe(1);
    await page.viewport(390, 800);
    expect(boxes(".tl-field").map(({ width }) => width)).toEqual([184, 92, 92]);
  });

  it("stacks in order in a container under 400px, on a wide screen", async () => {
    await render(
      <div style={{ inlineSize: "399px" }}>
        <FieldGroup columns={[2, 1, 1]}>{PLACE}</FieldGroup>
      </div>,
    );
    const fields = boxes(".tl-field");
    expect(fields.map(({ width }) => width)).toEqual([399, 399, 399]);
    expect(gaps(fields)).toEqual([20, 20]);
  });

  it("starts labels at the top when one field is taller", async () => {
    await render(
      <FieldGroup columns={[1, 1]}>
        <Field label="State" error="Pick a state.">
          <Input />
        </Field>
        <Field label="ZIP">
          <Input />
        </Field>
      </FieldGroup>,
    );
    const tops = boxes(".tl-field__label").map(({ top }) => top);
    expect(tops).toHaveLength(2);
    expect(new Set(tops).size).toBe(1);
  });

  it("wraps extra fields in the same proportions, and leaves room for missing ones", async () => {
    await render(
      <div style={{ inlineSize: "616px" }}>
        <FieldGroup columns={[2, 1]}>{PLACE}</FieldGroup>
        <FieldGroup columns={[2, 1, 1]}>{PLACE[0]}</FieldGroup>
      </div>,
    );
    const [city, state, zip, alone] = boxes(".tl-field");
    expect([city?.width, state?.width, zip?.width]).toEqual([400, 200, 400]);
    expect((zip?.top ?? 0) - (city?.bottom ?? 0)).toBe(20);
    expect(alone?.width).toBe(292);
  });

  it.each([
    ["not above zero", [0, -2, Number.NaN], [200, 200, 200]],
    ["small", [0.2, 0.1, 0.1], [300, 150, 150]],
    ["none", [], [632, 632, 632]],
  ])("takes proportions that are %s", async (_name, columns, widths) => {
    await render(
      <div style={{ inlineSize: "632px" }}>
        <FieldGroup columns={columns}>{PLACE}</FieldGroup>
      </div>,
    );
    expect(boxes(".tl-field").map(({ width }) => Math.round(width))).toEqual(widths);
  });
});

describe("in a narrow container", () => {
  const parents: Array<[string, React.CSSProperties]> = [
    ["a block", {}],
    ["a grid", { display: "grid" }],
    ["a flex row", { display: "flex" }],
    ["a flex column", { display: "flex", flexDirection: "column" }],
  ];
  const fields = (
    <>
      <Field label="Harbor">
        <Input />
      </Field>
      <Field label="Notes">
        <Textarea />
      </Field>
      <Field label="Boat">
        <Select>
          <option>{"A boat with a very long name ".repeat(4)}</option>
        </Select>
      </Field>
    </>
  );
  const parts: Array<[string, React.ReactNode]> = [
    ["FieldSet", <FieldSet key="set" legend="Trip" children={fields} />],
    ["FieldGroup", <FieldGroup key="group" children={fields} />],
    ["a FieldGroup row", <FieldGroup key="row" columns={[2, 1, 1]} children={fields} />],
    [
      "a row in a FieldSet",
      <FieldSet key="both" legend="Trip">
        <FieldGroup columns={[2, 1, 1]}>{fields}</FieldGroup>
      </FieldSet>,
    ],
  ];

  const cases = parents.flatMap(([where, style]) =>
    parts.map(([name, part]) => ({ where, style, name, part })),
  );

  describe.each([320, 390])("on a %ipx screen", (screenWidth) => {
    it.each(cases)("$where: $name keeps its controls inside", async ({ part, style }) => {
      await page.viewport(screenWidth, 800);
      await render(
        <div data-testid="box" style={{ ...style, inlineSize: "200px" }}>
          {part}
        </div>,
      );
      const edge = only('[data-testid="box"]').getBoundingClientRect().right + 0.5;
      const drawn = boxes(".tl-control");
      expect(drawn).toHaveLength(3);
      for (const { width, right } of drawn) {
        expect(width).toBeGreaterThan(100);
        expect(right).toBeLessThanOrEqual(edge);
      }
    });
  });
});

describe("FieldSeparator", () => {
  it("is a line, or text between two lines, inside its container", async () => {
    const screen = await render(
      <div data-testid="box" style={{ display: "grid", inlineSize: "200px" }}>
        <FieldSeparator />
        <FieldSeparator>or</FieldSeparator>
        <FieldSeparator>{`pick another way to ${"x".repeat(60)}`}</FieldSeparator>
      </div>,
    );
    const line = screen.getByRole("separator").element();
    expect(line.tagName).toBe("HR");
    expect([line.getBoundingClientRect().width, line.getBoundingClientRect().height]).toEqual([
      200, 1,
    ]);
    const box = screen.getByTestId("box").element();
    expect(box.scrollWidth).toBeLessThanOrEqual(200);
    const texts = [...document.querySelectorAll(".tl-field-separator__text")];
    expect(texts).toHaveLength(2);
    expect(texts[1]?.getBoundingClientRect().height).toBeGreaterThan(40);
    for (const text of texts) {
      const around = text.parentElement;
      for (const side of ["::before", "::after"]) {
        const style = around === null ? undefined : getComputedStyle(around, side);
        expect(style?.borderTopWidth).toBe("1px");
        expect(Number.parseFloat(style?.width ?? "0")).toBeGreaterThanOrEqual(16);
      }
    }
  });

  it.skipIf(!isChromium)("lets screen readers read its text, and not its lines", async () => {
    const { container } = await render(<FieldSeparator>or</FieldSeparator>);
    const nodes = await accessibilityTree(container);
    expect(named(nodes, ["StaticText", "separator", "image"])).toEqual([["StaticText", "or"]]);
  });
});

describe("a group inside a FieldSet", () => {
  it("shows one legend and one asterisk when the RadioGroup hides its own", async () => {
    const screen = await render(
      <FieldSet legend="Reminders" required>
        <RadioGroup legend="How often" legendHidden options={SIZES} onChange={() => {}} />
      </FieldSet>,
    );
    const group = screen.getByRole("radiogroup", { name: "How often", exact: true }).element();
    const hidden = only("legend", group);
    expect([hidden.offsetWidth, hidden.offsetHeight]).toEqual([1, 1]);
    expect(getComputedStyle(hidden).clipPath).toBe("inset(50%)");
    // The first option starts where the group does: the legend takes no space.
    expect(boxes(".tl-selection")[0]?.top).toBe(group.getBoundingClientRect().top);
    expect(only(".tl-required-mark").closest("legend")?.parentElement).toBe(only(".tl-field-set"));
  });

  it("shows no second legend for a ChoiceChipGroup", async () => {
    const screen = await render(
      <FieldSet legend="Category">
        <ChoiceChipGroup legend="Kind of item" options={SIZES} onChange={() => {}} />
      </FieldSet>,
    );
    const hidden = only("legend", screen.getByRole("group", { name: "Kind of item" }).element());
    expect([hidden.offsetWidth, hidden.offsetHeight]).toEqual([1, 1]);
  });

  it.skipIf(!isChromium)("still tells screen readers each group's name", async () => {
    const { container } = await render(
      <FieldSet legend="Notifications">
        <RadioGroup legend="How often" legendHidden options={SIZES} onChange={() => {}} />
        <ChoiceChipGroup legend="Kind" options={SIZES} onChange={() => {}} />
      </FieldSet>,
    );
    expect(named(await accessibilityTree(container), ["group", "radiogroup"])).toEqual([
      ["group", "Notifications"],
      ["radiogroup", "How often"],
      ["group", "Kind"],
    ]);
  });
});

/** Every text the new parts draw. */
function Texts(): React.ReactNode {
  return (
    <>
      <FieldSet legend="Address" hint="Where parcels go." error="Fill it in." required>
        <FieldSeparator>or</FieldSeparator>
      </FieldSet>
      <FieldSet legend="Days" legendSize="label" hint="Pick some." error="Pick one." required>
        <FieldSeparator />
      </FieldSet>
    </>
  );
}

const TEXTS =
  "legend, .tl-required-mark, .tl-field__hint, .tl-field__error, .tl-field-separator__text";

/** The color of each text, in order. */
const textColors = (): string[] =>
  [...document.querySelectorAll(TEXTS)].map((text) => paint(getComputedStyle(text).color).join());

describe.each(PALETTES.flatMap((palette) => THEMES.map((theme) => [palette, theme] as const)))(
  "%s in %s mode",
  (palette, theme) => {
    it.each(["card", "background"])("keeps every text at 4.5:1 on --%s", async (surface) => {
      root.dataset.palette = palette;
      root.dataset.theme = theme;
      await render(
        <div style={{ background: `var(--${surface})` }}>
          <Texts />
        </div>,
      );
      const texts = [...document.querySelectorAll(TEXTS)];
      expect(texts).toHaveLength(9);
      const faint = texts
        .map((text) => [text.className, textContrast(text)] as const)
        .filter(([, ratio]) => ratio < 4.5);
      expect(faint).toEqual([]);
      const line = paint(getComputedStyle(only("hr")).borderTopColor);
      expect(line).toEqual(resolveToken("border"));
    });
  },
);

it("follows the mode of its own section, not the page's", async () => {
  root.dataset.theme = "light";
  const screen = await render(
    <div data-palette="olympic-coast" data-theme="dark">
      <Texts />
    </div>,
  );
  const inside = textColors();
  await screen.rerender(
    <div>
      <Texts />
    </div>,
  );
  expect(textColors()).not.toEqual(inside);
  root.dataset.theme = "dark";
  expect(textColors()).toEqual(inside);
});
