// What `required` does the same way on every control that takes it: submitting, the accessibility
// tree, color and wrapping.
import "../tokens.css";
import "../components.css";
import { cdp, page } from "vitest/browser";
import { render } from "vitest-browser-react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { resolveToken } from "../../test/color.js";
import { isChromium } from "../../test/emulate.js";
import { paint, textContrast } from "../../test/states.js";
import { PALETTES, THEMES } from "../tokens/palettes.js";
import { Field } from "./field/Field.js";
import { Input } from "./field/Input.js";
import { Select } from "./field/Select.js";
import { Textarea } from "./field/Textarea.js";
import { Checkbox } from "./selection/Checkbox.js";
import { RadioGroup } from "./selection/RadioGroup.js";

const root = document.documentElement;

beforeEach(async () => {
  await page.viewport(1280, 800);
});

afterEach(() => {
  root.removeAttribute("data-palette");
  root.removeAttribute("data-theme");
});

/** Every control that takes `required`, empty. */
function Controls({
  required = true,
  error,
  suffix = "",
}: {
  required?: boolean;
  error?: string;
  suffix?: string;
}): React.ReactNode {
  return (
    <>
      <Field label={`Harbor${suffix}`} required={required} error={error}>
        <Input name="harbor" />
      </Field>
      <Field label={`Notes${suffix}`} required={required} error={error}>
        <Textarea name="notes" />
      </Field>
      <Field label={`Boat${suffix}`} required={required} error={error}>
        <Select name="boat" defaultValue="">
          <option value="">Pick a boat</option>
          <option value="heron">Heron</option>
        </Select>
      </Field>
      <RadioGroup
        legend={`Reminders${suffix}`}
        options={[{ value: "daily", label: "Daily" }]}
        onChange={() => {}}
        required={required}
        error={error}
      />
      <Checkbox label={`I agree${suffix}`} required={required} error={error} />
    </>
  );
}

/** Every asterisk on the page. */
function marks(): Element[] {
  return [...document.querySelectorAll(".tl-required-mark")];
}

it("never lets the browser block an empty form", async () => {
  const onSubmit = vi.fn<(event: React.SubmitEvent) => void>((event) => {
    event.preventDefault();
  });
  const screen = await render(
    <form onSubmit={onSubmit}>
      <Controls />
      <button type="submit">Save</button>
    </form>,
  );
  expect(marks()).toHaveLength(5);
  await screen.getByRole("button", { name: "Save" }).click();
  expect(onSubmit).toHaveBeenCalledOnce();
});

interface AxNode {
  ignored: boolean;
  role?: { value?: string };
  name?: { value?: string };
  properties?: Array<{ name: string; value: { value?: unknown } }>;
}

// Only Chromium lets a test read the accessibility tree.
it.skipIf(!isChromium)(
  "tells screen readers it's required, and keeps the asterisk out of every name",
  async () => {
    const { container } = await render(<Controls />);
    container.id = "required-controls";
    const { result } = await cdp().send("Runtime.evaluate", {
      expression: `[document, ...[...document.querySelectorAll("iframe")].map((frame) => frame.contentDocument)]
        .map((page) => page?.getElementById("required-controls")).find(Boolean)`,
    });
    if (result.objectId === undefined) {
      throw new Error("the controls aren't in the page or its frames");
    }
    const { nodes } = (await cdp().send("Accessibility.queryAXTree", {
      objectId: result.objectId,
    })) as { nodes: AxNode[] };
    const shown = nodes.filter((node) => !node.ignored);
    const found = shown
      .filter((node) =>
        ["textbox", "combobox", "radiogroup", "checkbox"].includes(node.role?.value ?? ""),
      )
      .map((node) => [
        node.role?.value,
        node.name?.value,
        node.properties?.some(({ name, value }) => name === "required" && value.value === true),
      ]);
    // This view of the tree leaves "required" out for dropdowns and checkboxes, even with the native
    // attribute; their own tests check aria-required on the element.
    expect(found).toEqual([
      ["textbox", "Harbor", true],
      ["textbox", "Notes", true],
      ["combobox", "Boat", false],
      ["radiogroup", "Reminders", true],
      ["checkbox", "I agree", false],
    ]);
    expect(marks()).toHaveLength(5);
    expect(shown.filter((node) => node.name?.value?.includes("*"))).toEqual([]);
  },
);

const combinations = PALETTES.flatMap((palette) =>
  THEMES.map((theme) => [palette, theme] as const),
);

describe.each(combinations)("%s in %s mode", (palette, theme) => {
  it.each(["card", "background"])("draws the asterisk in --danger on --%s", async (surface) => {
    root.dataset.palette = palette;
    root.dataset.theme = theme;
    await render(
      <div style={{ background: `var(--${surface})` }}>
        <Controls />
        <Controls suffix=" again" error="Fill this in." />
      </div>,
    );
    expect(marks()).toHaveLength(10);
    for (const mark of marks()) {
      expect(paint(getComputedStyle(mark).color)).toEqual(resolveToken("danger"));
      expect(textContrast(mark)).toBeGreaterThanOrEqual(4.5);
    }
  });
});

it("follows the mode of its own section, not the page's", async () => {
  root.dataset.theme = "light";
  await render(
    <div data-palette="olympic-coast" data-theme="dark">
      <Controls />
    </div>,
  );
  const inside = marks().map((mark) => paint(getComputedStyle(mark).color));
  const light = resolveToken("danger");
  root.dataset.theme = "dark";
  const dark = resolveToken("danger");
  expect(dark).not.toEqual(light);
  expect(inside).toEqual(Array.from({ length: 5 }, () => dark));
});

/** The labels and the legend, in order. */
const labels = (): Element[] =>
  marks().map((mark) => {
    if (mark.parentElement === null) {
      throw new Error("the asterisk has no label");
    }
    return mark.parentElement;
  });

describe("layout", () => {
  it("adds no height to a one-line label", async () => {
    const { rerender } = await render(<Controls />);
    const parts = labels();
    const heights = (): number[] => parts.map((part) => part.getBoundingClientRect().height);
    const marked = heights();
    await rerender(<Controls required={false} />);
    expect(marks()).toHaveLength(0);
    expect(parts.every((part) => part.isConnected)).toBe(true);
    expect(marked).toEqual(heights());
  });

  it("keeps the asterisk on the line of the label's last word at 320px", async () => {
    await page.viewport(320, 800);
    // Every width from narrow to wide, so that some put the line's end right at the asterisk.
    const { container } = await render(
      <Controls suffix=" that you would like to use for the whole of the trip" />,
    );
    const orphans: string[] = [];
    let wrapped = 0;
    for (let width = 120; width <= 320; width += 1) {
      container.style.inlineSize = `${width}px`;
      for (const label of labels()) {
        const text = label.firstChild;
        const mark = label.querySelector(".tl-required-mark");
        if (!(text instanceof Text) || mark === null) {
          throw new Error("the label has no text before its asterisk");
        }
        const word = document.createRange();
        word.setStart(text, text.data.lastIndexOf(" ") + 1);
        word.setEnd(text, text.length);
        const [box, star] = [word.getBoundingClientRect(), mark.getBoundingClientRect()];
        if (Math.abs(box.top - star.top) > 1) {
          orphans.push(`${text.data.slice(0, 9)} at ${width}px`);
        }
        wrapped += label.getBoundingClientRect().height > 30 ? 1 : 0;
      }
    }
    expect(wrapped).toBeGreaterThan(0);
    expect(orphans).toEqual([]);
  });
});
