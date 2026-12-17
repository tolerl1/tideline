// Checkbox, RadioGroup and Switch in a real browser: behavior, wiring, geometry and contrast.
import "../../tokens.css";
import "../../components.css";
import { useState } from "react";
import { page, userEvent } from "vitest/browser";
import { render } from "vitest-browser-react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { contrast, resolveToken } from "../../../test/color.js";
import { hasTouch, isIphone, setMedia, setTouch } from "../../../test/emulate.js";
import {
  paint,
  paintedBackground,
  sequentially,
  textContrast,
  whileForced,
  type ForcedState,
} from "../../../test/states.js";
import { PALETTES, THEMES } from "../../tokens/palettes.js";
import { Checkbox } from "./Checkbox.js";
import { RadioGroup, type RadioOption } from "./RadioGroup.js";
import { Switch } from "./Switch.js";

const root = document.documentElement;

// Read final state colors, not values partway through a transition. A test can turn this off.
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

const REMINDERS: RadioOption[] = [
  { value: "daily", label: "Daily", hint: "Every morning." },
  { value: "weekly", label: "Weekly", disabled: true },
  { value: "never", label: "Never" },
];

/** A RadioGroup that holds its own choice. */
function Reminders({
  start,
  onChange,
  ...rest
}: {
  start?: string;
  onChange?: (value: string) => void;
  legend?: string;
  name?: string;
  disabled?: boolean;
  hint?: string;
  error?: string;
}): React.ReactNode {
  const [value, setValue] = useState(start);
  return (
    <RadioGroup
      legend="Reminders"
      options={REMINDERS}
      {...rest}
      {...(value === undefined ? {} : { value })}
      onChange={(next) => {
        setValue(next);
        onChange?.(next);
      }}
    />
  );
}

/** What a form would submit now. */
function submitted(form: Element): Record<string, unknown> {
  return form instanceof HTMLFormElement ? Object.fromEntries(new FormData(form)) : {};
}

/** The row a control sits in. */
function rowOf(control: Element): Element {
  const row = control.closest(".tl-selection");
  if (row === null) {
    throw new Error("the control has no row");
  }
  return row;
}

/** An element's width and height. */
function size(element: Element): number[] {
  const box = element.getBoundingClientRect();
  return [box.width, box.height];
}

describe("Checkbox", () => {
  it("toggles from the box, the label and Space, and submits with its form", async () => {
    const onChange = vi.fn<(checked: boolean) => void>();
    const screen = await render(
      <form data-testid="form">
        <Checkbox
          label="Send me updates"
          name="updates"
          value="yes"
          onChange={(event) => {
            onChange(event.target.checked);
          }}
        />
      </form>,
    );
    const box = screen.getByRole("checkbox", { name: "Send me updates" });
    const form = screen.getByTestId("form").element();
    await box.click();
    await expect.element(box).toBeChecked();
    expect(submitted(form)).toEqual({ updates: "yes" });
    await screen.getByText("Send me updates").click();
    await expect.element(box).not.toBeChecked();
    expect(submitted(form)).toEqual({});
    await userEvent.keyboard(" ");
    await expect.element(box).toBeChecked();
    expect(onChange.mock.calls).toEqual([[true], [false], [true]]);
  });

  it("takes checked or defaultChecked, and works alone with aria-label", async () => {
    const screen = await render(
      <>
        <Checkbox label="Held by the app" checked onChange={() => {}} />
        <Checkbox label="Starts ticked" defaultChecked />
        <Checkbox aria-label="Select report" />
      </>,
    );
    const held = screen.getByRole("checkbox", { name: "Held by the app" });
    await held.click();
    await expect.element(held).toBeChecked();
    const free = screen.getByRole("checkbox", { name: "Starts ticked" });
    await free.click();
    await expect.element(free).not.toBeChecked();
    await expect.element(screen.getByRole("checkbox", { name: "Select report" })).toBeVisible();
  });

  it("shows mixed as long as the app says so, whatever is pressed", async () => {
    const onChange = vi.fn<(checked: boolean) => void>();
    const ref: { current: HTMLInputElement | null } = { current: null };
    const props = {
      label: "All files",
      ref,
      onChange: (event: React.ChangeEvent<HTMLInputElement>): void => {
        onChange(event.target.checked);
      },
    };
    const screen = await render(<Checkbox {...props} indeterminate />);
    const box = screen.getByRole("checkbox", { name: "All files" });
    await expect.element(box).toBePartiallyChecked();
    const dash = getComputedStyle(box.element(), "::before");
    expect([dash.width, dash.height, dash.maskImage]).toEqual(["10px", "2px", "none"]);
    await box.click();
    expect(onChange.mock.calls).toEqual([[true]]);
    await expect.element(box).toBePartiallyChecked();
    await screen.rerender(<Checkbox {...props} />);
    await expect.element(box).not.toBePartiallyChecked();
    expect(ref.current).toBe(box.element());
  });
});

/** A row's size, where its text starts, and where its control ends. */
const measureRow = (control: Element): number[] => {
  const row = rowOf(control).getBoundingClientRect();
  const words = rowOf(control).querySelector(".tl-selection__text")?.getBoundingClientRect();
  const box = control.getBoundingClientRect();
  return [
    row.width,
    row.height,
    (words?.left ?? 0) - row.left,
    (words?.top ?? 0) - row.top,
    box.right - row.left,
  ];
};

/** Everything about a box that its state can change. */
const lookOf = (box: Element): string => {
  const { borderTopColor, backgroundColor, outline } = getComputedStyle(box);
  const mark = getComputedStyle(box, "::before");
  const { opacity } = getComputedStyle(rowOf(box));
  return [borderTopColor, backgroundColor, outline, mark.width, mark.height, opacity].join();
};

describe("a Checkbox at the end of its row", () => {
  it.each(["block", "flex"])("is laid out like a Switch in a %s parent", async (display) => {
    const text = { label: "Weekly summary", hint: "Every Monday." };
    const screen = await render(
      <>
        <div style={{ display, inlineSize: "300px" }}>
          <Switch {...text} />
        </div>
        <div style={{ display, inlineSize: "300px" }}>
          <Checkbox {...text} controlPosition="end" />
        </div>
      </>,
    );
    const checkbox = measureRow(screen.getByRole("checkbox").element());
    expect(checkbox).toEqual(measureRow(screen.getByRole("switch").element()));
    expect(checkbox[2]).toBe(0);
    expect(checkbox[4]).toBe(checkbox[0]);
  });

  it("changes nothing without a visible label", async () => {
    const screen = await render(
      <>
        <Checkbox aria-label="Start" />
        <Checkbox aria-label="End" controlPosition="end" />
      </>,
    );
    const [start, end] = screen
      .getByRole("checkbox")
      .elements()
      .map((box) => rowOf(box));
    expect(end?.className).toBe(start?.className);
  });

  it("is ticked by its label, its hint and the space between", async () => {
    const screen = await render(
      <div style={{ inlineSize: "300px" }}>
        <Checkbox label="Photos" hint="Last 30 days." controlPosition="end" />
      </div>,
    );
    const box = screen.getByRole("checkbox", { name: "Photos", exact: true });
    await screen.getByText("Photos").click();
    await expect.element(box).toBeChecked();
    await screen.getByText("Last 30 days.").click();
    await expect.element(box).not.toBeChecked();
    const row = rowOf(box.element());
    // Beside the box, well past the end of the text.
    await userEvent.click(row, { position: { x: 240, y: 12 } });
    await expect.element(box).toBeChecked();
  });

  it("has the same name, description, marks and states as at the start", async () => {
    const states: ForcedState[][] = [[], ["hover"], ["hover", "active"]];
    // One at a time: with both drawn, WebKit can count the mouse as still down on the second.
    const [start, end] = await sequentially(["start", "end"] as const, async (controlPosition) => {
      const screen = await render(
        <>
          <Checkbox
            controlPosition={controlPosition}
            label="Photos"
            hint="Last 30 days."
            error="Choose one."
            required
          />
          <Checkbox controlPosition={controlPosition} label="Mixed" indeterminate />
          <Checkbox controlPosition={controlPosition} label="On" defaultChecked />
          <Checkbox controlPosition={controlPosition} label="Off" disabled />
        </>,
      );
      const photos = screen.getByRole("checkbox", { name: "Photos", exact: true });
      await expect.element(photos).toHaveAccessibleDescription("Last 30 days. Choose one.");
      await expect.element(photos).toHaveAttribute("aria-invalid", "true");
      await expect.element(photos).toHaveAttribute("aria-required", "true");
      expect(screen.container.querySelectorAll(".tl-required-mark")).toHaveLength(1);
      await expect.element(screen.getByRole("checkbox", { name: "Mixed" })).toBePartiallyChecked();
      const looks = await sequentially(screen.getByRole("checkbox").elements(), async (box) => [
        ...(await sequentially(states, async (state) =>
          whileForced(rowOf(box), state, () => lookOf(box)),
        )),
        box.matches(":disabled")
          ? "can't have focus"
          : await whileForced(box, ["focus", "focus-visible"], () => lookOf(box)),
      ]);
      await screen.unmount();
      return looks;
    });
    expect(end).toHaveLength(4);
    expect(end).toEqual(start);
  });

  it("stays at the end beside long text at 320px, 44px tall and apart", async () => {
    await page.viewport(320, 800);
    const long = `Keep a copy of every message on this device ${"x".repeat(60)}`;
    await render(
      <div style={{ inlineSize: "288px" }}>
        <Checkbox label={long} error={long} controlPosition="end" />
        <Checkbox label="Short" controlPosition="end" />
      </div>,
    );
    const rows = [...document.querySelectorAll(".tl-selection")];
    expect(rows).toHaveLength(2);
    for (const row of rows) {
      const area = row.getBoundingClientRect();
      const words = row.querySelector(".tl-selection__text")?.getBoundingClientRect();
      const box = row.querySelector("input")?.getBoundingClientRect();
      expect(area.height).toBeGreaterThanOrEqual(44);
      expect(area.width).toBe(288);
      expect(box?.right).toBe(area.right);
      expect(box?.left).toBeGreaterThanOrEqual(words?.right ?? Infinity);
      expect(row.scrollWidth).toBeLessThanOrEqual(288);
    }
    const [first, second] = rows.map((row) => row.getBoundingClientRect());
    expect(second?.top).toBeGreaterThanOrEqual(first?.bottom ?? Infinity);
  });
});

describe("RadioGroup", () => {
  it("is one Tab stop, and the arrow keys move the choice past disabled options", async () => {
    const onChange = vi.fn<(value: string) => void>();
    const screen = await render(
      <>
        <Reminders start="daily" onChange={onChange} />
        <button type="button">After</button>
      </>,
    );
    const daily = screen.getByRole("radio", { name: "Daily" });
    const never = screen.getByRole("radio", { name: "Never" });
    await userEvent.keyboard("{Tab}");
    expect(document.activeElement).toBe(daily.element());
    await userEvent.keyboard("{ArrowDown}");
    await expect.element(never).toBeChecked();
    expect(document.activeElement).toBe(never.element());
    expect(onChange.mock.calls).toEqual([["never"]]);
    await userEvent.keyboard("{Tab}");
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "After" }).element());
  });

  it("is named by its visible legend, and starts with nothing chosen without a value", async () => {
    const screen = await render(<Reminders />);
    const group = screen.getByRole("radiogroup", { name: "Reminders" });
    await expect.element(group).toBeVisible();
    await expect.element(screen.getByText("Reminders")).toBeVisible();
    expect(group.element().querySelectorAll(":checked")).toHaveLength(0);
    await screen.getByText("Never").click();
    await expect.element(screen.getByRole("radio", { name: "Never" })).toBeChecked();
  });

  it("shows a disabled option as chosen when the value says so", async () => {
    const screen = await render(<Reminders start="weekly" />);
    await expect.element(screen.getByRole("radio", { name: "Weekly" })).toBeChecked();
  });

  it("submits under its name, and unnamed groups don't affect each other", async () => {
    const screen = await render(
      <form data-testid="form">
        <Reminders start="daily" name="reminders" />
        <Reminders start="daily" legend="Updates" />
        <Reminders start="daily" legend="Tips" />
      </form>,
    );
    const updates = screen.getByRole("radiogroup", { name: "Updates" });
    await updates.getByText("Never").click();
    await expect.element(updates.getByRole("radio", { name: "Never" })).toBeChecked();
    for (const name of ["Reminders", "Tips"]) {
      const daily = screen.getByRole("radiogroup", { name }).getByRole("radio", { name: "Daily" });
      expect(daily.element()).toHaveProperty("checked", true);
    }
    expect(submitted(screen.getByTestId("form").element())).toMatchObject({ reminders: "daily" });
  });

  it("turns off as a whole with disabled", async () => {
    const screen = await render(<Reminders start="daily" disabled />);
    for (const radio of screen.getByRole("radio").elements()) {
      expect(radio.matches(":disabled")).toBe(true);
      expect(getComputedStyle(rowOf(radio)).opacity).toBe("0.5");
    }
  });
});

describe("Switch", () => {
  it("toggles from the switch, the label and Space, and submits with its form", async () => {
    const screen = await render(
      <form data-testid="form">
        <Switch label="Notifications" name="notifications" />
      </form>,
    );
    const control = screen.getByRole("switch", { name: "Notifications" });
    const form = screen.getByTestId("form").element();
    await expect.element(control).not.toBeChecked();
    await control.click();
    await expect.element(control).toBeChecked();
    expect(submitted(form)).toEqual({ notifications: "on" });
    await screen.getByText("Notifications").click();
    await expect.element(control).not.toBeChecked();
    await userEvent.keyboard(" ");
    await expect.element(control).toBeChecked();
  });

  it("puts the label first and the switch at the end, and moves its knob when on", async () => {
    const screen = await render(
      <div style={{ inlineSize: "300px" }}>
        <Switch label="Notifications" />
      </div>,
    );
    const control = screen.getByRole("switch").element();
    const text = screen.getByText("Notifications").element();
    const row = rowOf(control).getBoundingClientRect();
    expect(text.getBoundingClientRect().left).toBe(row.left);
    expect(control.getBoundingClientRect().right).toBe(row.right);
    expect(row.width).toBe(300);
    const knob = (): string => getComputedStyle(control, "::before").left;
    expect(knob()).toBe("3px");
    await screen.getByRole("switch").click();
    expect(knob()).toBe("23px");
  });

  it("keeps stacked switches apart", async () => {
    const screen = await render(
      <>
        <Switch label="Notifications" />
        <Switch label="Sounds" />
      </>,
    );
    const [first, second] = screen.getByRole("switch").elements();
    const gap =
      (second?.getBoundingClientRect().top ?? 0) - (first?.getBoundingClientRect().bottom ?? 0);
    expect(gap).toBeGreaterThanOrEqual(8);
  });

  it("has no error prop", () => {
    // @ts-expect-error -- a switch applies at once, so there is nothing to validate (D-096)
    const element = <Switch label="Notifications" error="No" />;
    expect(element.type).toBe(Switch);
  });
});

describe("hints and errors", () => {
  it("describe each control without joining its name", async () => {
    const screen = await render(
      <>
        <p id="extra">Asked once a year.</p>
        <Checkbox
          label="I agree"
          hint="To the house rules."
          error="Agree to continue."
          aria-describedby="extra"
        />
        <Reminders hint="Sent on weekdays." error="Choose how often." />
        <Switch label="Notifications" hint="On this device." />
      </>,
    );
    const agree = screen.getByRole("checkbox", { name: "I agree", exact: true });
    await expect
      .element(agree)
      .toHaveAccessibleDescription("To the house rules. Agree to continue. Asked once a year.");
    await expect.element(agree).toHaveAttribute("aria-invalid", "true");
    const group = screen.getByRole("radiogroup", { name: "Reminders", exact: true });
    await expect.element(group).toHaveAccessibleDescription("Sent on weekdays. Choose how often.");
    await expect.element(group).toHaveAttribute("aria-invalid", "true");
    await expect
      .element(screen.getByRole("radio", { name: "Daily", exact: true }))
      .toHaveAccessibleDescription("Every morning.");
    await expect
      .element(screen.getByRole("switch", { name: "Notifications", exact: true }))
      .toHaveAccessibleDescription("On this device.");
    for (const control of [agree, screen.getByRole("radio", { name: "Daily" })]) {
      expect(paint(getComputedStyle(control.element()).borderTopColor)).toEqual(
        resolveToken("danger"),
      );
    }
  });

  it("sit below the label, or below a group's options", async () => {
    const screen = await render(
      <>
        <Checkbox label="I agree" hint="To the house rules." error="Agree to continue." />
        <Reminders hint="Sent on weekdays." error="Choose how often." />
      </>,
    );
    const tops = [
      "I agree",
      "To the house rules.",
      "Agree to continue.",
      "Never",
      "Sent on weekdays.",
      "Choose how often.",
    ].map((text) => screen.getByText(text).element().getBoundingClientRect().top);
    expect(tops).toEqual(tops.toSorted((a, b) => a - b));
    expect(new Set(tops).size).toBe(tops.length);
  });

  it.each([
    ["empty", ""],
    ["whitespace-only", "  \n "],
  ])("treat an %s error as none", async (_label, blank) => {
    const screen = await render(
      <>
        <Checkbox label="I agree" error={blank} />
        <Reminders error={blank} />
      </>,
    );
    for (const control of [screen.getByRole("checkbox"), screen.getByRole("radiogroup")]) {
      expect(control.element().hasAttribute("aria-invalid")).toBe(false);
      expect(control.element().hasAttribute("aria-describedby")).toBe(false);
    }
    expect(document.querySelectorAll(".tl-selection__error")).toHaveLength(0);
  });
});

describe("required", () => {
  it("marks a group's legend and the group, not its options", async () => {
    const screen = await render(
      <>
        <RadioGroup legend="Reminders" options={REMINDERS} onChange={() => {}} required />
        <RadioGroup legend="Sounds" options={REMINDERS} onChange={() => {}} />
        <RadioGroup
          legend="Colors"
          options={REMINDERS}
          onChange={() => {}}
          required
          aria-required={false}
        />
      </>,
    );
    const group = screen.getByRole("radiogroup", { name: "Reminders" });
    await expect.element(group).toHaveAttribute("aria-required", "true");
    expect(group.element().querySelector("legend")?.textContent).toBe("Reminders*");
    expect(group.element().querySelectorAll(".tl-required-mark")).toHaveLength(1);
    expect(group.element().querySelectorAll("input")).toHaveLength(3);
    expect(group.element().querySelector("[required], input[aria-required]")).toBeNull();
    const plain = screen.getByRole("radiogroup", { name: "Sounds" }).element();
    expect(plain.hasAttribute("aria-required")).toBe(false);
    expect(plain.querySelector(".tl-required-mark")).toBeNull();
    await expect
      .element(screen.getByRole("radiogroup", { name: "Colors" }))
      .toHaveAttribute("aria-required", "false");
  });

  it("marks a checkbox's own label, above its hint", async () => {
    const screen = await render(
      <>
        <Checkbox label="I agree" hint="Read the rules first." required />
        <Checkbox label="Send me news" />
        <Checkbox aria-label="Select this item" required />
        <Checkbox label="Own" required aria-required={false} />
      </>,
    );
    const box = (name: string): Element => screen.getByRole("checkbox", { name }).element();
    expect(box("I agree").getAttribute("aria-required")).toBe("true");
    expect(box("I agree").hasAttribute("required")).toBe(false);
    const text = rowOf(box("I agree")).querySelector(".tl-selection__text");
    expect([...(text?.children ?? [])].map((part) => part.textContent)).toEqual([
      "I agree*",
      "Read the rules first.",
    ]);
    expect(box("Send me news").hasAttribute("aria-required")).toBe(false);
    expect(rowOf(box("Send me news")).querySelector(".tl-required-mark")).toBeNull();
    expect(box("Select this item").getAttribute("aria-required")).toBe("true");
    expect(rowOf(box("Select this item")).querySelector(".tl-required-mark")).toBeNull();
    expect(box("Own").getAttribute("aria-required")).toBe("false");
  });

  it("leaves native validation to the app, which can turn it on through a ref", async () => {
    const screen = await render(
      <form>
        <Checkbox
          label="I agree"
          required
          ref={(box) => {
            if (box !== null) {
              box.required = true;
            }
          }}
        />
      </form>,
    );
    const form = document.querySelector("form");
    const box = screen.getByRole("checkbox", { name: "I agree" });
    expect(form?.checkValidity()).toBe(false);
    await box.click();
    expect(form?.checkValidity()).toBe(true);
  });
});

describe("geometry", () => {
  it("draws 20px boxes and radios, a 44 by 24px switch, and 14px labels", async () => {
    const screen = await render(
      <>
        <Checkbox label="Box" />
        <Reminders />
        <Switch label="Switch" />
      </>,
    );
    expect(size(screen.getByRole("checkbox").element())).toEqual([20, 20]);
    expect(size(screen.getByRole("radio", { name: "Daily" }).element())).toEqual([20, 20]);
    expect(size(screen.getByRole("switch").element())).toEqual([44, 24]);
    for (const text of ["Box", "Daily", "Switch"]) {
      expect(getComputedStyle(screen.getByText(text).element()).fontSize).toBe("14px");
    }
  });

  it("wraps a long label beside its control at 320px", async () => {
    await page.viewport(320, 800);
    const long = `Keep a copy of every message on this device ${"x".repeat(60)}`;
    const screen = await render(
      <div style={{ inlineSize: "288px" }}>
        <Checkbox label={long} />
        <RadioGroup
          legend="Keep"
          options={[{ value: "all", label: `${long} always` }]}
          onChange={() => {}}
        />
        <Switch label={`${long} now`} />
      </div>,
    );
    for (const role of ["checkbox", "radio", "switch"] as const) {
      const control = screen.getByRole(role).element();
      const row = rowOf(control);
      const text = row.querySelector(".tl-selection__text");
      const [box, words] = [control.getBoundingClientRect(), text?.getBoundingClientRect()];
      expect(words?.height).toBeGreaterThan(40);
      expect(row.scrollWidth).toBeLessThanOrEqual(288);
      const [first, second] = role === "switch" ? [words, box] : [box, words];
      expect(second?.left).toBeGreaterThanOrEqual(first?.right ?? Infinity);
      expect(Math.abs(box.top - (words?.top ?? 0))).toBeLessThan(3);
    }
  });
});

describe("tap targets", () => {
  afterEach(async () => {
    await setTouch(false);
  });

  it.each([
    { where: "on phones", width: 390, touch: isIphone },
    ...(hasTouch ? [{ where: "on a wide touch screen", width: 1280, touch: true }] : []),
  ])("are at least 44px and don't overlap $where", async ({ width, touch }) => {
    await page.viewport(width, 800);
    await setTouch(touch);
    expect(matchMedia("(pointer: coarse)").matches).toBe(touch);
    const screen = await render(
      <>
        <Checkbox label="Box" />
        <Reminders />
        <Switch label="Switch" />
        <Checkbox aria-label="Alone" />
      </>,
    );
    const rows = [...document.querySelectorAll(".tl-selection")].map((row) =>
      row.getBoundingClientRect(),
    );
    expect(rows).toHaveLength(6);
    for (const row of rows) {
      expect(row.height).toBeGreaterThanOrEqual(44);
    }
    const radios = rows.slice(1, 4);
    for (const [index, row] of radios.slice(1).entries()) {
      expect(row.top).toBeGreaterThanOrEqual(radios[index]?.bottom ?? Infinity);
    }
    const alone = screen.getByRole("checkbox", { name: "Alone" });
    const area = rowOf(alone.element()).getBoundingClientRect();
    expect(area.width).toBeGreaterThanOrEqual(44);
    // The area around the box works, not only the box.
    document
      .elementFromPoint(area.left + 2, area.top + 2)
      ?.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true }));
    await expect.element(alone).toBeChecked();
  });
});

describe("states", () => {
  it("can't toggle a disabled control", async () => {
    const screen = await render(
      <>
        <Checkbox label="Box" disabled />
        <Switch label="Switch" disabled />
      </>,
    );
    for (const role of ["checkbox", "switch"] as const) {
      const control = screen.getByRole(role).element();
      rowOf(control).dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true }));
      expect(control).toHaveProperty("checked", false);
      expect(getComputedStyle(rowOf(control)).opacity).toBe("0.5");
    }
    await userEvent.keyboard("{Tab}");
    expect(document.activeElement?.tagName).not.toBe("INPUT");
  });

  it("animates the knob, but not under reduced motion", async () => {
    noTransitions.remove();
    try {
      const screen = await render(<Switch label="Switch" />);
      const control = screen.getByRole("switch").element();
      const duration = (): string => getComputedStyle(control, "::before").transitionDuration;
      expect(duration()).toContain("0.15s");
      await setMedia({ "prefers-reduced-motion": "reduce" });
      expect(duration()).toBe("0s");
    } finally {
      await setMedia({});
      document.head.append(noTransitions);
    }
  });
});

/** Each control off, on and (where it can be) invalid. */
function Everything({ surface }: { surface: string }): React.ReactNode {
  return (
    <div style={{ background: `var(--${surface})`, padding: "16px" }}>
      <Checkbox label="Off" hint="A hint." />
      <Checkbox label="On" defaultChecked />
      <Checkbox label="Mixed" indeterminate />
      <Checkbox label="Invalid" error="An error." />
      <Checkbox label="Invalid on" error="An error." defaultChecked />
      <Checkbox label="At the end" hint="A hint." error="An error." controlPosition="end" />
      <Reminders start="daily" hint="A hint." />
      <Reminders start="daily" legend="Invalid group" error="An error." />
      <Switch label="Switch off" hint="A hint." />
      <Switch label="Switch on" defaultChecked />
    </div>
  );
}

const combinations = PALETTES.flatMap((palette) =>
  THEMES.map((theme) => [palette, theme] as const),
);

describe.each(combinations)("%s in %s mode", (palette, theme) => {
  beforeEach(() => {
    root.dataset.palette = palette;
    root.dataset.theme = theme;
  });

  it.each(["card", "background"])(
    "keeps every text at 4.5:1 and every line and mark at 3:1 on --%s",
    async (surface) => {
      await render(<Everything surface={surface} />);
      const behind = resolveToken(surface);
      const failures: string[] = [];
      const check = (label: string, ratio: number, minimum: number): void => {
        if (ratio < minimum) {
          failures.push(`${label}: ${ratio.toFixed(2)}:1`);
        }
      };
      for (const text of document.querySelectorAll(
        ".tl-selection__text > *, .tl-selection__hint, .tl-selection__error, legend",
      )) {
        if (text.closest(".tl-selection:has(:disabled)") === null) {
          check(text.textContent, textContrast(text), 4.5);
        }
      }
      const controls = [...document.querySelectorAll(".tl-selection > input:not(:disabled)")];
      expect(controls).toHaveLength(12);
      const states: ForcedState[][] = [[], ["hover"], ["hover", "active"]];
      await sequentially(controls, async (control) => {
        const name = `${rowOf(control).textContent} ${control.className}`;
        await sequentially(states, async (state) =>
          whileForced(rowOf(control), state, () => {
            const label = `${name} ${state.join("+") || "rest"}`;
            const style = getComputedStyle(control);
            check(`${label} border`, contrast(paint(style.borderTopColor), behind), 3);
            const mark = getComputedStyle(control, "::before");
            if (mark.content !== "none") {
              const color = paint(mark.backgroundColor);
              check(`${label} mark`, contrast(color, paintedBackground(control)), 3);
            }
          }),
        );
        await whileForced(control, ["focus", "focus-visible"], () => {
          const style = getComputedStyle(control);
          expect([style.outlineStyle, style.outlineWidth, style.outlineOffset]).toEqual([
            "solid",
            "2px",
            "2px",
          ]);
          check(`${name} focus ring`, contrast(paint(style.outlineColor), behind), 3);
        });
      });
      expect(failures).toEqual([]);
    },
  );

  it("uses the accent when on, and darkens only an off control's border on hover", async () => {
    const screen = await render(<Everything surface="card" />);
    for (const name of ["On", "Mixed"]) {
      const box = screen.getByRole("checkbox", { name, exact: true }).element();
      expect(paint(getComputedStyle(box).backgroundColor)).toEqual(resolveToken("accent"));
      expect(paint(getComputedStyle(box, "::before").backgroundColor)).toEqual(
        resolveToken("on-accent"),
      );
    }
    const border = async (name: string): Promise<readonly number[]> => {
      const box = screen.getByRole("checkbox", { name, exact: true }).element();
      return whileForced(rowOf(box), ["hover"], () => paint(getComputedStyle(box).borderTopColor));
    };
    // A touch screen never shows hover (D-140).
    expect(await border("Off")).toEqual(resolveToken(isIphone ? "input" : "foreground"));
    expect(await border("On")).toEqual(resolveToken("accent"));
    expect(await border("Invalid")).toEqual(resolveToken("danger"));
    expect(await border("Invalid on")).toEqual(resolveToken("danger"));
  });
});

it("follows the mode of its own section, not the page's", async () => {
  root.dataset.theme = "light";
  const screen = await render(
    <>
      <div data-palette="olympic-coast" data-theme="dark">
        <Checkbox label="Inside" defaultChecked />
        <Switch label="Inside" />
      </div>
      <Checkbox label="Outside" defaultChecked />
      <Switch label="Outside" />
    </>,
  );
  const fill = (role: "checkbox" | "switch", name: string): string =>
    paint(getComputedStyle(screen.getByRole(role, { name }).element()).backgroundColor).join();
  const light = [resolveToken("accent").join(), resolveToken("card").join()];
  expect([fill("checkbox", "Outside"), fill("switch", "Outside")]).toEqual(light);
  const inside = [fill("checkbox", "Inside"), fill("switch", "Inside")];
  root.dataset.theme = "dark";
  expect(inside).toEqual([resolveToken("accent").join(), resolveToken("card").join()]);
  expect(inside).not.toEqual(light);
});
