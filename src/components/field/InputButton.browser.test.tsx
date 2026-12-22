// Input's start icon and end button in a real browser: where they sit, the badge, the tap area,
// wiring in a Field, and contrast.
import "../../tokens.css";
import "../../components.css";
import { useRef, useState } from "react";
import { page, userEvent } from "vitest/browser";
import { render } from "vitest-browser-react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { contrast, resolveToken } from "../../../test/color.js";
import { hasTouch, isIphone, setMedia, setTouch, tapScreens } from "../../../test/emulate.js";
import {
  composite,
  paint,
  paintedBackground,
  sequentially,
  textContrast,
  whileForced,
  type ForcedState,
} from "../../../test/states.js";
import { PALETTES, THEMES } from "../../tokens/palettes.js";
import { Field } from "./Field.js";
import { Input } from "./Input.js";
import { InputButton } from "./InputButton.js";

const root = document.documentElement;

// Read final state colors, not values partway through a transition.
const noTransitions = document.createElement("style");
noTransitions.textContent = "*, *::before, *::after { transition: none !important; }";

beforeEach(async () => {
  await page.viewport(1280, 800);
});

afterEach(async () => {
  await setTouch(false);
  await setMedia({});
  root.removeAttribute("data-palette");
  root.removeAttribute("data-theme");
  noTransitions.remove();
});

const LABEL = "Filter and sort, 2 filters on";

/** The phone table's search field: a search icon, and a filter button with a count. */
function Search({
  count = 2,
  disabled = false,
  onFilter = () => {},
  value,
}: {
  count?: number;
  disabled?: boolean;
  onFilter?: () => void;
  value?: string;
}): React.ReactNode {
  return (
    <Input
      type="search"
      aria-label="Search trails"
      placeholder="Search trails"
      icon="search"
      disabled={disabled}
      {...(value === undefined ? {} : { defaultValue: value })}
      end={
        <InputButton
          icon="filter"
          label={count > 0 ? LABEL : "Filter and sort"}
          count={count}
          aria-haspopup="dialog"
          aria-expanded={false}
          onClick={onFilter}
        />
      }
    />
  );
}

/** The search field's input, its button and their boxes. */
function parts(screen: Awaited<ReturnType<typeof render>>): {
  input: HTMLInputElement;
  button: HTMLButtonElement;
} {
  const input = screen.getByRole("searchbox", { name: "Search trails" }).element();
  const button = screen.getByRole("button", { name: /^Filter and sort/ }).element();
  if (!(input instanceof HTMLInputElement) || !(button instanceof HTMLButtonElement)) {
    throw new Error("no search field");
  }
  return { input, button };
}

/** Where an input's text can go: its content box, inside the border and padding. */
function contentBox(input: HTMLInputElement): { left: number; right: number } {
  const box = input.getBoundingClientRect();
  const style = getComputedStyle(input);
  return {
    left: box.left + parseFloat(style.borderLeftWidth) + parseFloat(style.paddingLeft),
    right: box.right - parseFloat(style.borderRightWidth) - parseFloat(style.paddingRight),
  };
}

describe("a plain Input", () => {
  it("is a bare <input>, with no wrapper, as before", async () => {
    const screen = await render(<Input aria-label="Name" />);
    expect(screen.container.firstElementChild?.tagName).toBe("INPUT");
    expect(screen.container.querySelector(".tl-input-group")).toBeNull();
  });

  it("keeps its className, ref and props on the <input> when it has an icon and a button", async () => {
    let seen: HTMLInputElement | null = null;
    function Probe(): React.ReactNode {
      const ref = useRef<HTMLInputElement>(null);
      return (
        <Input
          ref={(element) => {
            ref.current = element;
            seen = element;
          }}
          aria-label="Search trails"
          type="search"
          name="q"
          className="mine"
          icon="search"
          end={<InputButton icon="filter" label="Filter and sort" />}
        />
      );
    }
    const screen = await render(<Probe />);
    const input = screen.getByRole("searchbox").element();
    expect(seen).toBe(input);
    expect([input.className, input.getAttribute("name")]).toEqual([
      "tl-control tl-input mine",
      "q",
    ]);
  });
});

/** A field whose clear button is there only while it has text. */
function Clearable(): React.ReactNode {
  const [value, setValue] = useState("");
  return (
    <Input
      aria-label="Name"
      value={value}
      onChange={(event) => setValue(event.target.value)}
      end={
        <>
          {value === "" ? null : (
            <InputButton icon="close" label="Clear" onClick={() => setValue("")} />
          )}
        </>
      }
    />
  );
}

describe("an end with nothing in it", () => {
  it.each([
    ["true", true],
    ["an empty string", ""],
    ["an empty list", []],
    ["an empty fragment", <></>],
    ["a fragment with its button left out", <>{null}</>],
  ])("adds no padding: %s", async (_, end) => {
    const screen = await render(
      <>
        <Input aria-label="Plain" />
        <Input aria-label="Empty" end={end} />
        <Input aria-label="Icon only" icon="search" />
        <Input aria-label="Icon and empty" icon="search" end={end} />
      </>,
    );
    const paddings = (name: string): string[] => {
      const style = getComputedStyle(screen.getByRole("textbox", { name }).element());
      return [style.paddingInlineStart, style.paddingInlineEnd];
    };
    expect(paddings("Empty")).toEqual(paddings("Plain"));
    expect(paddings("Icon and empty")).toEqual(paddings("Icon only"));
    expect(document.querySelector(".tl-input__end")).toBeNull();
  });

  it("keeps the field, its focus and its text as its button comes and goes", async () => {
    const screen = await render(<Clearable />);
    const input = screen.getByRole("textbox").element();
    if (!(input instanceof HTMLInputElement)) {
      throw new Error("no field");
    }
    const empty = getComputedStyle(input).paddingInlineEnd;
    input.focus();
    await userEvent.keyboard("Cedar");
    expect(input.isConnected).toBe(true);
    expect(document.activeElement).toBe(input);
    expect(input.value).toBe("Cedar");
    expect(getComputedStyle(input).paddingInlineEnd).toBe("44px");
    await userEvent.keyboard("{Backspace}".repeat(5));
    expect(document.activeElement).toBe(input);
    expect(getComputedStyle(input).paddingInlineEnd).toBe(empty);
  });
});

describe.each(["ltr", "rtl"] as const)("in %s text", (dir) => {
  it.each([1280, 390])(
    "puts the button inside the field's end, centred, with the text stopping before it, at %ipx",
    async (width) => {
      await page.viewport(width, 800);
      const screen = await render(
        <div dir={dir} style={{ inlineSize: "20rem" }}>
          <Search value="Cedar Hollow Trail to the lookout and back down the ridge" />
        </div>,
      );
      const { input, button } = parts(screen);
      const field = input.getBoundingClientRect();
      const tap = button.getBoundingClientRect();
      const text = contentBox(input);
      // The iPhone run is a touch screen at every width: its button is 44px, flush with the edge.
      const gap = width === 390 || isIphone ? 0 : 4;
      expect({
        inside: tap.top >= field.top && tap.bottom <= field.bottom,
        centred: Math.abs(tap.top + tap.height / 2 - (field.top + field.height / 2)) <= 0.5,
        atEnd:
          dir === "ltr" ? Math.round(field.right - tap.right) : Math.round(tap.left - field.left),
        textStops: dir === "ltr" ? text.right <= tap.left : text.left >= tap.right,
      }).toEqual({ inside: true, centred: true, atEnd: gap, textStops: true });
    },
  );

  it("puts the icon inside the field's start, with the text after it", async () => {
    const screen = await render(
      <div dir={dir}>
        <Search />
      </div>,
    );
    const { input } = parts(screen);
    const icon = input.parentElement?.querySelector(".tl-input__icon");
    if (icon === null || icon === undefined) {
      throw new Error("no icon");
    }
    const field = input.getBoundingClientRect();
    const box = icon.getBoundingClientRect();
    const text = contentBox(input);
    expect({
      hidden: icon.getAttribute("aria-hidden"),
      atStart: dir === "ltr" ? box.left - field.left : field.right - box.right,
      textAfter: dir === "ltr" ? text.left >= box.right : text.right <= box.left,
    }).toEqual({ hidden: "true", atStart: 12, textAfter: true });
  });

  it.each([1280, 360])(
    "fits two buttons in the end, side by side, with the text stopping before both, at %ipx",
    async (width) => {
      await page.viewport(width, 800);
      const screen = await render(
        <div dir={dir} style={{ inlineSize: "20rem", maxInlineSize: "100%" }}>
          <Input
            type="search"
            aria-label="Search trails"
            icon="search"
            defaultValue="Cedar Hollow Trail to the lookout and back down the ridge"
            end={
              <>
                <InputButton icon="close" label="Clear search" />
                <InputButton icon="filter" label="Filter and sort" count={2} />
              </>
            }
          />
          <Input aria-label="Plain" />
        </div>,
      );
      const input = screen.getByRole("searchbox").element();
      const plain = screen.getByRole("textbox", { name: "Plain" }).element();
      if (!(input instanceof HTMLInputElement)) {
        throw new Error("no search field");
      }
      const clear = screen.getByRole("button", { name: "Clear search" }).element();
      const filter = screen.getByRole("button", { name: "Filter and sort" }).element();
      const field = input.getBoundingClientRect();
      const first = clear.getBoundingClientRect();
      const last = filter.getBoundingClientRect();
      const text = contentBox(input);
      const ltr = dir === "ltr";
      expect({
        inside: [first, last].every((box) => box.top >= field.top && box.bottom <= field.bottom),
        clearFirst: ltr ? first.right <= last.left : first.left >= last.right,
        filterAtEnd: ltr ? field.right - last.right <= 4 : last.left - field.left <= 4,
        textStops: ltr ? text.right <= first.left : text.left >= first.right,
        sameHeight: field.height === plain.getBoundingClientRect().height,
      }).toEqual({
        inside: true,
        clearFirst: true,
        filterAtEnd: true,
        textStops: true,
        sameHeight: true,
      });
    },
  );

  it("makes room for a second button that arrives after the first draw", async () => {
    const field = (both: boolean): React.ReactNode => (
      <div dir={dir} style={{ inlineSize: "20rem" }}>
        <Input
          type="search"
          aria-label="Search trails"
          defaultValue="Cedar Hollow Trail to the lookout and back down the ridge"
          end={
            <>
              {both ? <InputButton icon="close" label="Clear search" /> : null}
              <InputButton icon="filter" label="Filter and sort" />
            </>
          }
        />
      </div>
    );
    const screen = await render(field(false));
    await screen.rerender(field(true));
    const input = screen.getByRole("searchbox").element();
    if (!(input instanceof HTMLInputElement)) {
      throw new Error("no search field");
    }
    const clear = screen.getByRole("button", { name: "Clear search" }).element();
    const text = contentBox(input);
    const first = clear.getBoundingClientRect();
    expect(dir === "ltr" ? text.right <= first.left : text.left >= first.right).toBe(true);
  });

  it("puts the badge on the button's top end corner", async () => {
    const screen = await render(
      <div dir={dir}>
        <Search />
      </div>,
    );
    const { button } = parts(screen);
    const badge = button.querySelector(".tl-input-button__count");
    if (badge === null) {
      throw new Error("no badge");
    }
    const tap = button.getBoundingClientRect();
    const box = badge.getBoundingClientRect();
    expect({
      top: box.top - tap.top,
      end: dir === "ltr" ? tap.right - box.right : box.left - tap.left,
    }).toEqual(isIphone ? { top: 4, end: 4 } : { top: 0, end: 0 });
  });
});

describe("the button", () => {
  it("is named by its label, shown as its tooltip, and passes its own props through", async () => {
    const onFilter = vi.fn<() => void>();
    const screen = await render(<Search onFilter={onFilter} />);
    const { button } = parts(screen);
    expect(button.getAttribute("aria-label")).toBe(LABEL);
    expect(button.closest(".tl-tooltip")?.querySelector("[role=tooltip]")?.textContent).toBe(LABEL);
    expect([button.getAttribute("aria-haspopup"), button.getAttribute("aria-expanded")]).toEqual([
      "dialog",
      "false",
    ]);
    await userEvent.click(button);
    expect(onFilter).toHaveBeenCalledTimes(1);
  });

  it("never submits a surrounding form, and takes a ref", async () => {
    const onSubmit = vi.fn<(event: React.FormEvent) => void>((event) => event.preventDefault());
    let seen: HTMLButtonElement | null = null;
    const screen = await render(
      <form onSubmit={onSubmit}>
        <Input
          type="search"
          aria-label="Search trails"
          end={
            <InputButton
              icon="filter"
              label="Filter and sort"
              ref={(element) => {
                seen = element;
              }}
            />
          }
        />
      </form>,
    );
    const button = screen.getByRole("button", { name: "Filter and sort" }).element();
    expect(seen).toBe(button);
    expect(button.getAttribute("type")).toBe("button");
    await userEvent.click(button);
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("comes right after the field when tabbing", async () => {
    const screen = await render(<Search />);
    const { input, button } = parts(screen);
    input.focus();
    await userEvent.keyboard("{Tab}");
    expect(document.activeElement).toBe(button);
  });
});

describe("the badge", () => {
  it.each([
    [2, "2", true],
    [150, "99+", true],
    [0, null, false],
  ] as const)("with count %i shows %s", async (count, shown, on) => {
    const screen = await render(<Search count={count} />);
    const { button } = parts(screen);
    const badge = button.querySelector(".tl-input-button__count");
    expect({
      text: badge?.textContent ?? null,
      hidden: badge?.getAttribute("aria-hidden") ?? null,
      on: button.hasAttribute("data-on"),
      color: paint(getComputedStyle(button).color).join(),
    }).toEqual({
      text: shown,
      hidden: shown === null ? null : "true",
      on,
      color: resolveToken(on ? "accent-text" : "muted-foreground").join(),
    });
    // The name is the app's label alone: the badge adds nothing to it.
    await expect
      .element(
        page.getByRole("button", { name: count > 0 ? LABEL : "Filter and sort", exact: true }),
      )
      .toBeVisible();
  });
});

describe("size", () => {
  // The iPhone run is a touch screen, so it never has the desktop size.
  it.skipIf(isIphone)("is a 36px square inside the field on desktop", async () => {
    const screen = await render(<Search />);
    const box = parts(screen).button.getBoundingClientRect();
    expect([box.width, box.height]).toEqual([36, 36]);
  });

  it.each(tapScreens(390, 800))("is a 44px square %s", async (_label, setUp) => {
    await setUp();
    const screen = await render(<Search />);
    const box = parts(screen).button.getBoundingClientRect();
    expect([box.width, box.height]).toEqual([44, 44]);
  });

  it.each([["on desktop", async () => {}] as const, ...tapScreens(390, 800)])(
    "leaves the field as tall as one without a button %s",
    async (_label, setUp) => {
      await setUp();
      const screen = await render(
        <>
          <Input aria-label="Plain" />
          <Search />
        </>,
      );
      const plain = screen.getByRole("textbox", { name: "Plain" }).element();
      const { input } = parts(screen);
      const group = input.parentElement;
      expect([input.getBoundingClientRect().height, group?.getBoundingClientRect().height]).toEqual(
        [plain.getBoundingClientRect().height, plain.getBoundingClientRect().height],
      );
    },
  );

  it("has no transition under reduced motion", async () => {
    // It has none either way today: this fails once it gets one without a rule for reduced motion.
    await setMedia({ "prefers-reduced-motion": "reduce" });
    expect(matchMedia("(prefers-reduced-motion: reduce)").matches).toBe(true);
    const screen = await render(<Search />);
    const { button } = parts(screen);
    expect([
      getComputedStyle(button).transitionDuration,
      getComputedStyle(button, "::before").transitionDuration,
    ]).toEqual(["0s", "0s"]);
  });
});

describe("hover and press", () => {
  it("shows a hover shape only where the device can hover, and a pressed one everywhere", async () => {
    document.head.append(noTransitions);
    const screen = await render(<Search count={0} />);
    const { button } = parts(screen);
    const fillWhile = async (states: ForcedState[]): Promise<string> =>
      whileForced(button, states, () =>
        paint(getComputedStyle(button, "::before").backgroundColor).join(),
      );
    const rest = await fillWhile([]);
    const hovered = await fillWhile(["hover"]);
    const pressed = await fillWhile(["hover", "active"]);
    let hoveredOnTouch = rest;
    if (hasTouch) {
      // A touch screen has no hover: the shape would stay on after a tap.
      await setTouch(true);
      hoveredOnTouch = await fillWhile(["hover"]);
    }
    expect({
      hover: hovered !== rest,
      pressed: pressed === resolveToken("pressed").join(),
      touchHover: hoveredOnTouch === rest,
      flash: getComputedStyle(button).getPropertyValue("-webkit-tap-highlight-color"),
    }).toEqual({
      // The iPhone run can't hover at all.
      hover: !isIphone,
      pressed: true,
      touchHover: true,
      flash: "rgba(0, 0, 0, 0)",
    });
  });
});

describe("in a Field", () => {
  it("keeps the label, hint and error on the input, and fills the Field", async () => {
    const screen = await render(
      <div style={{ inlineSize: "30rem" }}>
        <Field label="Trail" hint="Name or region" error="No trail by that name">
          <Input icon="search" end={<InputButton icon="filter" label="Filter and sort" />} />
        </Field>
      </div>,
    );
    const input = screen.getByRole("textbox", { name: "Trail" }).element();
    const hint = screen.getByText("Name or region").element();
    const error = screen.getByText("No trail by that name").element();
    const field = input.closest(".tl-field");
    expect({
      describedBy: input.getAttribute("aria-describedby"),
      invalid: input.getAttribute("aria-invalid"),
      width: input.parentElement?.getBoundingClientRect().width,
      inputWidth: input.getBoundingClientRect().width,
    }).toEqual({
      describedBy: `${hint.id} ${error.id}`,
      invalid: "true",
      width: field?.getBoundingClientRect().width,
      inputWidth: field?.getBoundingClientRect().width,
    });
  });

  it("sits in a horizontal Field's control column", async () => {
    const screen = await render(
      <div style={{ inlineSize: "40rem" }}>
        <Field label="Trail" orientation="horizontal">
          <Input icon="search" end={<InputButton icon="filter" label="Filter and sort" />} />
        </Field>
      </div>,
    );
    const input = screen.getByRole("textbox", { name: "Trail" }).element();
    const label = screen.getByText("Trail").element();
    expect({
      width: input.parentElement?.getBoundingClientRect().width,
      besideLabel: input.getBoundingClientRect().left > label.getBoundingClientRect().right,
    }).toEqual({ width: 224, besideLabel: true });
  });

  it("dims the icon and disables the button while the input is disabled", async () => {
    document.head.append(noTransitions);
    const screen = await render(<Search disabled />);
    const { input, button } = parts(screen);
    const icon = input.parentElement?.querySelector(".tl-input__icon");
    expect({
      icon: icon === null || icon === undefined ? "" : getComputedStyle(icon).opacity,
      disabled: button.disabled,
    }).toEqual({ icon: "0.5", disabled: true });
    const fill = await whileForced(
      button,
      ["hover", "active"],
      () => getComputedStyle(button, "::before").backgroundColor,
    );
    expect(paint(fill).join()).toBe(paint("transparent").join());
  });
});

const combinations = PALETTES.flatMap((palette) =>
  THEMES.map((theme) => [palette, theme] as const),
);

describe.each(combinations)("%s in %s mode", (palette, theme) => {
  beforeEach(() => {
    root.dataset.palette = palette;
    root.dataset.theme = theme;
    document.head.append(noTransitions);
  });

  it.each(["card", "background"])(
    "keeps the button's icon at 3:1, its ring at 3:1 and its count at 4.5:1 on --%s",
    async (surface) => {
      const screen = await render(
        <div style={{ backgroundColor: `var(--${surface})`, padding: "1rem" }}>
          <Search count={0} />
          <Search count={3} />
        </div>,
      );
      const buttons = screen.getByRole("button").elements();
      const states: ForcedState[][] = [[], ["hover"], ["hover", "active"]];
      const failures: string[] = [];
      for (const button of buttons) {
        // oxlint-disable-next-line no-await-in-loop -- one button at a time
        const ratios = await sequentially(states, async (forced) =>
          whileForced(button, forced, () => {
            const shape = getComputedStyle(button, "::before").backgroundColor;
            const behind = composite([`rgb(${paintedBackground(button).join(" ")})`, shape]);
            return contrast(paint(getComputedStyle(button).color), behind);
          }),
        );
        ratios.forEach((ratio, at) => {
          if (ratio < 3) {
            failures.push(
              `${button.getAttribute("aria-label")} ${states[at]?.join("+")}: ${ratio.toFixed(2)}`,
            );
          }
        });
        // oxlint-disable-next-line no-await-in-loop -- one button at a time
        const ring = await whileForced(button, ["focus", "focus-visible"], () => {
          const style = getComputedStyle(button, "::before");
          return {
            shape: [style.outlineStyle, style.outlineWidth].join(" "),
            ratio: contrast(paint(style.outlineColor), paintedBackground(button)),
          };
        });
        expect(ring.shape).toBe("solid 2px");
        if (ring.ratio < 3) {
          failures.push(`ring ${ring.ratio.toFixed(2)}`);
        }
      }
      const badge = buttons[1]?.querySelector(".tl-input-button__count");
      if (badge !== null && badge !== undefined && textContrast(badge) < 4.5) {
        failures.push(`count ${textContrast(badge).toFixed(2)}`);
      }
      expect(failures).toEqual([]);
    },
  );
});
