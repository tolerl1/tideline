// Field, Input, Textarea and Select in a real browser: wiring, keyboard, geometry and contrast.
import "../../tokens.css";
import "../../components.css";
import { page, userEvent } from "vitest/browser";
import { render } from "vitest-browser-react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { contrast, resolveToken } from "../../../test/color.js";
import {
  paint,
  paintedBackground,
  sequentially,
  textContrast,
  whileForced,
} from "../../../test/states.js";
import { PALETTES, THEMES } from "../../tokens/palettes.js";
import { Field } from "./Field.js";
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

afterEach(() => {
  root.removeAttribute("data-palette");
  root.removeAttribute("data-theme");
});

/** A form with one of each control, every one labeled and hinted, and in error unless `valid`. */
function Form({
  surface = "card",
  valid = false,
}: {
  surface?: string;
  valid?: boolean;
}): React.ReactNode {
  return (
    <div style={{ background: `var(--${surface})`, padding: "16px", display: "grid", gap: "16px" }}>
      <Field
        label="Harbor"
        hint="Where the trip starts."
        error={valid ? undefined : "Pick a harbor on the coast."}
      >
        <Input placeholder="Port Haven" defaultValue="Kelp Bay" />
      </Field>
      <Field
        label="Notes"
        hint="Shown to the crew."
        error={valid ? undefined : "Keep notes under 200 words."}
      >
        <Textarea placeholder="Tide tables, gear…" defaultValue="Bring the spare oars." />
      </Field>
      <Field
        label="Boat"
        hint="The boat you'll take."
        error={valid ? undefined : "That boat is booked."}
      >
        <Select defaultValue="heron">
          <option value="heron">Heron</option>
          <option value="petrel">Petrel</option>
          <option value="tern">Tern</option>
        </Select>
      </Field>
    </div>
  );
}

describe("wiring", () => {
  it("names each control with its label and describes it with the hint and error", async () => {
    const screen = await render(<Form />);
    const controls = [
      screen.getByRole("textbox", { name: "Harbor" }),
      screen.getByRole("textbox", { name: "Notes" }),
      screen.getByRole("combobox", { name: "Boat" }),
    ];
    const hints = ["Where the trip starts.", "Shown to the crew.", "The boat you'll take."];
    const errors = [
      "Pick a harbor on the coast.",
      "Keep notes under 200 words.",
      "That boat is booked.",
    ];
    await sequentially([...controls.entries()], async ([index, control]) => {
      await expect.element(control).toHaveAccessibleDescription(`${hints[index]} ${errors[index]}`);
      await expect.element(control).toHaveAttribute("aria-invalid", "true");
    });
  });

  it("isn't invalid without an error, and keeps the caller's own description", async () => {
    const screen = await render(
      <>
        <p id="extra">Used for the logbook.</p>
        <Field label="Captain" hint="Full name.">
          <Input aria-describedby="extra" />
        </Field>
      </>,
    );
    const input = screen.getByRole("textbox", { name: "Captain" });
    await expect.element(input).not.toHaveAttribute("aria-invalid");
    await expect.element(input).toHaveAccessibleDescription("Full name. Used for the logbook.");
  });

  it.each([
    ["empty", ""],
    ["whitespace-only", "  \n "],
  ])("treats an %s error and hint as none", async (_label, blank) => {
    const screen = await render(
      <Field label="Harbor" hint={blank} error={blank}>
        <Input />
      </Field>,
    );
    const input = screen.getByRole("textbox", { name: "Harbor" });
    await expect.element(input).not.toHaveAttribute("aria-invalid");
    await expect.element(input).not.toHaveAttribute("aria-describedby");
    const field = input.element().closest(".tl-field");
    expect(field?.querySelectorAll(".tl-field__hint, .tl-field__error").length).toBe(0);
    expect(paint(getComputedStyle(input.element()).borderTopColor)).toEqual(resolveToken("input"));
  });

  it("works alone with aria-label", async () => {
    const screen = await render(
      <>
        <Input aria-label="Search trips" />
        <Textarea aria-label="Message" />
        <Select aria-label="Sort by">
          <option>Date</option>
        </Select>
      </>,
    );
    await expect.element(screen.getByRole("textbox", { name: "Search trips" })).toBeInTheDocument();
    await expect.element(screen.getByRole("textbox", { name: "Message" })).toBeInTheDocument();
    await expect.element(screen.getByRole("combobox", { name: "Sort by" })).toBeInTheDocument();
  });
});

/** The three controls, each in its own Field. */
function Trio({ required = false }: { required?: boolean }): React.ReactNode {
  return (
    <>
      <Field label="Harbor" required={required}>
        <Input />
      </Field>
      <Field label="Notes" required={required}>
        <Textarea />
      </Field>
      <Field label="Boat" required={required}>
        <Select>
          <option value="">Pick a boat</option>
        </Select>
      </Field>
    </>
  );
}

/** Every control on the page. */
const allControls = (): Element[] => [...document.querySelectorAll("input, textarea, select")];

/** Every label's text, asterisk included. */
const labelTexts = (): string[] =>
  [...document.querySelectorAll(".tl-field__label")].map((label) => label.textContent);

describe("required", () => {
  it("puts an asterisk after the label and aria-required on the control, not required", async () => {
    await render(<Trio required />);
    expect(labelTexts()).toEqual(["Harbor*", "Notes*", "Boat*"]);
    expect(allControls().map((control) => control.getAttribute("aria-required"))).toEqual([
      "true",
      "true",
      "true",
    ]);
    expect(allControls().some((control) => control.hasAttribute("required"))).toBe(false);
  });

  it("shows and sets nothing without the prop", async () => {
    await render(<Trio />);
    expect(labelTexts()).toEqual(["Harbor", "Notes", "Boat"]);
    expect(allControls()).toHaveLength(3);
    expect(allControls().some((control) => control.hasAttribute("aria-required"))).toBe(false);
  });

  it("lets a control's own aria-required win, and passes its native required through", async () => {
    await render(
      <>
        <Field label="Harbor" required>
          <Input aria-required={false} required />
        </Field>
        <Field label="Notes" required>
          <Textarea aria-required={false} required />
        </Field>
        <Field label="Boat" required>
          <Select aria-required={false} required>
            <option value="">Pick a boat</option>
          </Select>
        </Field>
        <Field label="Captain">
          <Input required />
        </Field>
      </>,
    );
    expect(labelTexts()).toEqual(["Harbor*", "Notes*", "Boat*", "Captain"]);
    expect(allControls().map((control) => control.getAttribute("aria-required"))).toEqual([
      "false",
      "false",
      "false",
      null,
    ]);
    expect(allControls().every((control) => control.hasAttribute("required"))).toBe(true);
  });
});

describe("keyboard", () => {
  it("tabs through the fields in order, takes typing, and changes the select with arrows", async () => {
    const screen = await render(<Form />);
    const harbor = screen.getByRole("textbox", { name: "Harbor" });
    const notes = screen.getByRole("textbox", { name: "Notes" });
    const boat = screen.getByRole("combobox", { name: "Boat" });
    await userEvent.keyboard("{Tab}");
    expect(document.activeElement).toBe(harbor.element());
    await userEvent.keyboard("{Control>}a{/Control}Seal Cove");
    await expect.element(harbor).toHaveValue("Seal Cove");
    await userEvent.keyboard("{Tab}");
    expect(document.activeElement).toBe(notes.element());
    await userEvent.keyboard("{Control>}{End}{/Control} Check the weather.");
    await expect.element(notes).toHaveValue("Bring the spare oars. Check the weather.");
    await userEvent.keyboard("{Tab}");
    expect(document.activeElement).toBe(boat.element());
    await userEvent.keyboard("{ArrowDown}");
    await expect.element(boat).toHaveValue("petrel");
  });

  it("skips disabled controls and ignores typing into them", async () => {
    const screen = await render(
      <>
        <Input aria-label="Before" />
        <Input aria-label="Locked" disabled defaultValue="Kelp Bay" />
        <Textarea aria-label="Locked notes" disabled />
        <Select aria-label="Locked boat" disabled>
          <option>Heron</option>
        </Select>
        <Input aria-label="After" />
      </>,
    );
    screen.getByRole("textbox", { name: "Before" }).element().focus();
    await userEvent.keyboard("{Tab}");
    expect(document.activeElement).toBe(screen.getByRole("textbox", { name: "After" }).element());
    const locked = screen.getByRole("textbox", { name: "Locked" });
    await locked.click({ force: true });
    await userEvent.keyboard("x");
    await expect.element(locked).toHaveValue("Kelp Bay");
    for (const name of ["Locked", "Locked notes"]) {
      expect(getComputedStyle(screen.getByRole("textbox", { name }).element()).opacity).toBe("0.5");
    }
    expect(
      getComputedStyle(screen.getByRole("combobox", { name: "Locked boat" }).element()).opacity,
    ).toBe("0.5");
  });
});

describe("geometry", () => {
  it.each([
    ["desktop", 1280],
    ["phone", 390],
  ])("matches the reference field at %s width", async (_label, width) => {
    await page.viewport(width, 800);
    const screen = await render(<Form valid />);
    const controls = [
      screen.getByRole("textbox", { name: "Harbor" }).element(),
      screen.getByRole("textbox", { name: "Notes" }).element(),
      screen.getByRole("combobox", { name: "Boat" }).element(),
    ];
    const measured = controls.map((control) => {
      const style = getComputedStyle(control);
      return {
        tall: control.getBoundingClientRect().height >= 44,
        radius: style.borderTopLeftRadius,
        border: [style.borderTopWidth, style.borderTopStyle],
        borderColor: paint(style.borderTopColor).join(),
        background: paint(style.backgroundColor).join(),
        fontSize: style.fontSize,
        paddingLeft: style.paddingLeft,
      };
    });
    const expected = {
      tall: true,
      radius: "10px",
      border: ["1px", "solid"],
      borderColor: resolveToken("input").join(),
      background: resolveToken("card").join(),
      fontSize: "16px",
      paddingLeft: "12px",
    };
    expect(measured).toEqual([expected, expected, expected]);
    expect(controls[0]?.getBoundingClientRect().height).toBe(44);
    expect(controls[2]?.getBoundingClientRect().height).toBe(44);
  });

  it("gives Textarea 3 rows that resize vertically only", async () => {
    const screen = await render(<Textarea aria-label="Notes" />);
    const textarea = screen.getByRole("textbox", { name: "Notes" }).element();
    expect(textarea.getAttribute("rows")).toBe("3");
    expect(getComputedStyle(textarea).resize).toBe("vertical");
  });

  it("draws Select's arrow as a mask in --muted-foreground, with room on the right", async () => {
    const screen = await render(
      <Select aria-label="Boat">
        <option>Heron</option>
      </Select>,
    );
    const select = screen.getByRole("combobox", { name: "Boat" }).element();
    const wrapper = select.parentElement;
    if (wrapper === null) {
      throw new Error("Select has no wrapper");
    }
    const arrow = getComputedStyle(wrapper, "::after");
    expect(getComputedStyle(select).appearance).toBe("none");
    expect(getComputedStyle(select).paddingRight).toBe("40px");
    expect(arrow.maskImage).toMatch(/^url\("data:image\/svg\+xml/);
    expect(paint(arrow.backgroundColor)).toEqual(resolveToken("muted-foreground"));
    expect([arrow.width, arrow.height, arrow.right]).toEqual(["10px", "5px", "10px"]);
  });

  it("puts the label above the control, then the hint, then the error, 4px apart", async () => {
    const screen = await render(<Form />);
    const field = screen.getByRole("textbox", { name: "Harbor" }).element().parentElement;
    if (field === null) {
      throw new Error("no field");
    }
    const parts = [...field.children].map((child) => child.getBoundingClientRect());
    const gaps = parts.slice(1).map((box, index) => box.top - (parts[index]?.bottom ?? 0));
    expect(gaps).toEqual([4, 4, 4]);
    const label = getComputedStyle(field.children[0] ?? field);
    expect(label.fontSize).toBe("14px");
    expect(paint(label.color)).toEqual(resolveToken("muted-foreground"));
  });
});

describe("width", () => {
  const option =
    "The long way round, past every harbor on the coast and back before the tide turns";
  const controls: Array<[string, React.ReactNode]> = [
    ["Input", <Input key="input" aria-label="Control" />],
    ["Textarea", <Textarea key="textarea" aria-label="Control" />],
    [
      "Select",
      <Select key="select" aria-label="Control">
        <option>{option}</option>
      </Select>,
    ],
  ];
  const containers: Record<string, React.CSSProperties> = {
    block: {},
    grid: { display: "grid" },
    "flex row": { display: "flex" },
    "flex column": { display: "flex", flexDirection: "column" },
  };

  describe.each([320, 390])("on a %ipx screen", (screenWidth) => {
    describe.each(Object.keys(containers))("in a narrow %s", (container) => {
      it.each(
        controls.flatMap(([name, control]): Array<[string, React.ReactNode]> => [
          [`${name} in a Field`, <Field key={name} label="Route" children={control} />],
          [`${name} alone`, control],
        ]),
      )("keeps %s inside", async (_name, content) => {
        await page.viewport(screenWidth, 800);
        const screen = await render(
          <div data-testid="box" style={{ ...containers[container], inlineSize: "200px" }}>
            {content}
          </div>,
        );
        const box = screen.getByTestId("box").element();
        const control = box.querySelector(".tl-control");
        const { right, width } = control?.getBoundingClientRect() ?? { right: 0, width: 0 };
        expect(width).toBeGreaterThan(100);
        expect(right).toBeLessThanOrEqual(box.getBoundingClientRect().right + 0.5);
      });
    });
  });

  it.each(controls)("fills a Field with %s when there's room", async (name, control) => {
    const screen = await render(
      <div style={{ inlineSize: "1000px" }}>
        <Field label="Route">{control}</Field>
      </div>,
    );
    const element = screen.container.querySelector(".tl-control");
    expect([name, element?.getBoundingClientRect().width]).toEqual([name, 1000]);
  });

  it.each([
    ...controls,
    ["Input with a size", <Input key="size" aria-label="Control" size={60} />],
  ])("keeps the browser's own width for %s alone when there's room", async (_name, control) => {
    const screen = await render(<div style={{ inlineSize: "1000px" }}>{control}</div>);
    const element = screen.container.querySelector<HTMLElement>(".tl-control");
    if (element === null) {
      throw new Error("no control");
    }
    const { width } = element.getBoundingClientRect();
    // Without the limits that keep it inside a narrow container.
    element.style.minInlineSize = "auto";
    element.style.maxInlineSize = "none";
    expect(width).toBeCloseTo(element.getBoundingClientRect().width, 1);
    expect(width).toBeLessThan(1000);
  });
});

describe("states", () => {
  it("shows a danger border when invalid, from an error or from aria-invalid", async () => {
    const screen = await render(
      <>
        <Field label="Harbor" error="Pick a harbor.">
          <Input />
        </Field>
        <Input aria-label="Alone" aria-invalid />
      </>,
    );
    for (const name of ["Harbor", "Alone"]) {
      const style = getComputedStyle(screen.getByRole("textbox", { name }).element());
      expect(paint(style.borderTopColor)).toEqual(resolveToken("danger"));
    }
  });
});

const combinations = PALETTES.flatMap((palette) =>
  THEMES.map((theme) => [palette, theme] as const),
);

describe.each(combinations)("%s in %s mode", (palette, theme) => {
  beforeEach(() => {
    root.dataset.palette = palette;
    root.dataset.theme = theme;
  });

  it.each(["card", "background"])(
    "keeps every text at 4.5:1 and every line at 3:1 on --%s",
    async (surface) => {
      const screen = await render(<Form surface={surface} />);
      const failures: string[] = [];
      const check = (label: string, ratio: number, minimum: number): void => {
        if (ratio < minimum) {
          failures.push(`${palette} ${theme} on --${surface}: ${label} ${ratio.toFixed(2)}:1`);
        }
      };
      const controls = [
        screen.getByRole("textbox", { name: "Harbor" }).element(),
        screen.getByRole("textbox", { name: "Notes" }).element(),
        screen.getByRole("combobox", { name: "Boat" }).element(),
      ];
      const surfaceColor = resolveToken(surface);
      for (const control of controls) {
        const name = control.getAttribute("aria-describedby") ?? "";
        const field = control.closest(".tl-field");
        for (const part of field?.querySelectorAll(
          ".tl-field__label, .tl-field__hint, .tl-field__error",
        ) ?? []) {
          check(`${part.className} (${name})`, textContrast(part), 4.5);
        }
        check(`${control.tagName} text`, textContrast(control), 4.5);
        const border = paint(getComputedStyle(control).borderTopColor);
        check(
          `${control.tagName} border on its own fill`,
          contrast(border, paintedBackground(control)),
          3,
        );
        check(`${control.tagName} border on the surface`, contrast(border, surfaceColor), 3);
      }
      const harbor = controls[0];
      if (harbor instanceof HTMLInputElement) {
        const placeholder = paint(getComputedStyle(harbor, "::placeholder").color);
        check("placeholder", contrast(placeholder, paintedBackground(harbor)), 4.5);
      }
      const rings = await sequentially(controls, async (control) =>
        whileForced(control, ["focus", "focus-visible"], () => {
          const style = getComputedStyle(control);
          return {
            shape: [style.outlineStyle, style.outlineWidth, style.outlineOffset].join(" "),
            ratio: contrast(paint(style.outlineColor), surfaceColor),
          };
        }),
      );
      for (const ring of rings) {
        expect(ring.shape).toBe("solid 2px 2px");
        check("focus ring", ring.ratio, 3);
      }
      expect(failures).toEqual([]);
    },
  );
});
