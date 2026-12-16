// Button in a real browser: semantics, keyboard, geometry, and contrast in every palette.
import "../../tokens.css";
import "../../components.css";
import { page, userEvent } from "vitest/browser";
import { render } from "vitest-browser-react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { contrast, resolveToken, type Rgb } from "../../../test/color.js";
import { isIphone, setTouch, tapScreens } from "../../../test/emulate.js";
import {
  forceStates,
  paint,
  paintedBackground,
  parkPointer,
  sequentially,
  textContrast,
  whileForced,
  type ForcedState,
} from "../../../test/states.js";
import { PALETTES, THEMES } from "../../tokens/palettes.js";
import { Button, type ButtonSize, type ButtonVariant } from "./Button.js";

const VARIANTS: ButtonVariant[] = [
  "primary",
  "accent",
  "outline",
  "secondary",
  "ghost",
  "danger",
  "link",
];
const SIZES: ButtonSize[] = ["xs", "sm", "md", "lg"];
const root = document.documentElement;

function Plus(): React.ReactNode {
  return (
    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor">
      <path d="M8 3v10M3 8h10" />
    </svg>
  );
}

// Read final state colors, not values partway through a 150ms transition.
const noTransitions = document.createElement("style");
noTransitions.textContent = "*, *::before, *::after { transition: none !important; }";
document.head.append(noTransitions);

/**
 * Never rendered. The real check is `pnpm typecheck`, which covers this file: if an unnamed
 * icon-only button ever type-checks, the `@ts-expect-error` below becomes an error.
 */
function unnamedIconButton(): React.ReactNode {
  return (
    // @ts-expect-error -- an icon-only button needs aria-label or aria-labelledby
    <Button iconOnly>
      <Plus />
    </Button>
  );
}

beforeEach(async () => {
  await page.viewport(1280, 800);
  await parkPointer();
});

afterEach(async () => {
  root.removeAttribute("data-palette");
  root.removeAttribute("data-theme");
  await setTouch(false);
});

describe("semantics and keyboard", () => {
  it("is a native button that doesn't submit forms unless asked", async () => {
    const submit = vi.fn<(event: Event) => void>((event) => event.preventDefault());
    const screen = await render(
      <form onSubmit={(event) => submit(event.nativeEvent)}>
        <Button>Refresh</Button>
        <Button type="submit">Save</Button>
      </form>,
    );
    const refresh = screen.getByRole("button", { name: "Refresh" });
    expect(refresh.element().tagName).toBe("BUTTON");
    expect(refresh.element().getAttribute("type")).toBe("button");
    await refresh.click();
    expect(submit).not.toHaveBeenCalled();
    await screen.getByRole("button", { name: "Save" }).click();
    expect(submit).toHaveBeenCalledOnce();
  });

  it("is reached with Tab and activated with Enter and Space", async () => {
    const press = vi.fn<() => void>();
    const screen = await render(
      <>
        <input aria-label="Before" />
        <Button onClick={press}>Open map</Button>
      </>,
    );
    screen.getByRole("textbox", { name: "Before" }).element().focus();
    await userEvent.keyboard("{Tab}");
    const button = screen.getByRole("button", { name: "Open map" });
    expect(document.activeElement).toBe(button.element());
    await userEvent.keyboard("{Enter}");
    await userEvent.keyboard(" ");
    expect(press).toHaveBeenCalledTimes(2);
  });

  it("can't be focused or pressed when disabled, and shows at half opacity", async () => {
    const press = vi.fn<() => void>();
    const screen = await render(
      <>
        <input aria-label="Before" />
        <Button disabled onClick={press}>
          Archive
        </Button>
        <input aria-label="After" />
      </>,
    );
    screen.getByRole("textbox", { name: "Before" }).element().focus();
    await userEvent.keyboard("{Tab}");
    expect(document.activeElement).toBe(screen.getByRole("textbox", { name: "After" }).element());
    const button = screen.getByRole("button", { name: "Archive" });
    await expect.element(button).toBeDisabled();
    await button.click({ force: true });
    expect(press).not.toHaveBeenCalled();
    expect(getComputedStyle(button.element()).opacity).toBe("0.5");
  });

  it("names an icon-only button from aria-label and hides the icon", async () => {
    const screen = await render(
      <Button iconOnly aria-label="Add a stop">
        <Plus />
      </Button>,
    );
    const button = screen.getByRole("button", { name: "Add a stop" });
    await expect.element(button).toBeInTheDocument();
    expect(button.element().querySelector("[aria-hidden='true'] svg")).not.toBeNull();
  });

  it("requires a name for icon-only buttons at the type level", () => {
    expect(typeof unnamedIconButton).toBe("function");
  });
});

describe("geometry", () => {
  const heights: Record<ButtonSize, number> = { xs: 24, sm: 28, md: 32, lg: 36 };

  // A phone is always a touch screen, so these sizes for a mouse never show on one.
  it.skipIf(isIphone)("matches the reference sizes on desktop", async () => {
    const screen = await render(
      <div>
        {SIZES.map((size) => (
          <Button key={size} size={size}>
            {`Size ${size}`}
          </Button>
        ))}
        {SIZES.map((size) => (
          <Button key={`icon-${size}`} size={size} iconOnly aria-label={`Icon ${size}`}>
            <Plus />
          </Button>
        ))}
      </div>,
    );
    const measured = SIZES.map((size) => {
      const button = screen.getByRole("button", { name: `Size ${size}` }).element();
      const style = getComputedStyle(button);
      const icon = screen
        .getByRole("button", { name: `Icon ${size}` })
        .element()
        .getBoundingClientRect();
      return {
        size,
        height: button.getBoundingClientRect().height,
        fontSize: style.fontSize,
        fontWeight: style.fontWeight,
        paddingLeft: style.paddingLeft,
        icon: [icon.width, icon.height],
      };
    });
    expect(measured).toEqual(
      SIZES.map((size) => ({
        size,
        height: heights[size],
        fontSize: size === "xs" ? "12px" : "14px",
        fontWeight: "500",
        paddingLeft: size === "xs" ? "8px" : "10px",
        icon: [heights[size], heights[size]],
      })),
    );
    const md = getComputedStyle(screen.getByRole("button", { name: "Size md" }).element());
    expect(md.borderTopLeftRadius).toBe("10px");
  });

  it.each(tapScreens(390, 800))("is at least 44px %s", async (_label, setUp) => {
    await setUp();
    const screen = await render(
      <div>
        {SIZES.map((size) => (
          <Button key={size} size={size}>
            {`Size ${size}`}
          </Button>
        ))}
        <Button iconOnly size="xs" aria-label="Small icon">
          <Plus />
        </Button>
      </div>,
    );
    const short = SIZES.filter(
      (size) =>
        screen
          .getByRole("button", { name: `Size ${size}` })
          .element()
          .getBoundingClientRect().height < 44,
    );
    expect(short).toEqual([]);
    const icon = screen
      .getByRole("button", { name: "Small icon" })
      .element()
      .getBoundingClientRect();
    expect(icon.width).toBeGreaterThanOrEqual(44);
    expect(icon.height).toBeGreaterThanOrEqual(44);
  });
});

/** An element's underline: its line, thickness and offset. */
function line(element: Element): string {
  const style = getComputedStyle(element);
  return [style.textDecorationLine, style.textDecorationThickness, style.textUnderlineOffset].join(
    " ",
  );
}

/** An element's own fill, before anything behind it. */
function fill(element: Element): string {
  return getComputedStyle(element).backgroundColor;
}

describe("states", () => {
  it("moves down 1px when pressed, unless it opens a popup", async () => {
    const screen = await render(
      <>
        <Button>Plain</Button>
        <Button aria-haspopup="menu">Menu</Button>
      </>,
    );
    const plain = screen.getByRole("button", { name: "Plain" }).element();
    const menu = screen.getByRole("button", { name: "Menu" }).element();
    await forceStates(plain, ["active"]);
    expect(getComputedStyle(plain).transform).toBe("matrix(1, 0, 0, 1, 0, 1)");
    await forceStates(menu, ["active"]);
    expect(getComputedStyle(menu).transform).toBe("none");
  });

  it("shows a danger border when invalid", async () => {
    const screen = await render(<Button aria-invalid="true">Retry</Button>);
    const button = screen.getByRole("button", { name: "Retry" }).element();
    expect(paint(getComputedStyle(button).borderTopColor)).toEqual(resolveToken("danger"));
  });

  it("underlines a link button at rest, thicker on hover, and not when disabled", async () => {
    const screen = await render(
      <>
        <Button variant="link">Edit</Button>
        <Button variant="link" disabled>
          Locked
        </Button>
      </>,
    );
    const link = screen.getByRole("button", { name: "Edit" }).element();
    const locked = screen.getByRole("button", { name: "Locked" }).element();
    expect(line(link)).toBe("underline 1px 4px");
    // A touch screen never shows hover (D-140), so there the line stays as it is.
    const hovered = isIphone ? "underline 1px 4px" : "underline 2px 4px";
    expect(await whileForced(link, ["hover"], () => line(link))).toBe(hovered);
    expect(await whileForced(locked, ["hover"], () => line(locked))).toBe("underline 1px 4px");
  });

  it("gives an outline button no fill at rest, and the --muted fill on hover and when open", async () => {
    const screen = await render(
      <>
        <Button variant="outline">Share</Button>
        <Button variant="outline" aria-haspopup="menu" aria-expanded="true">
          Menu
        </Button>
      </>,
    );
    const share = screen.getByRole("button", { name: "Share" }).element();
    expect(fill(share)).toBe("rgba(0, 0, 0, 0)");
    const muted = resolveToken("muted");
    // A touch screen never shows hover (D-140), so there it keeps no fill.
    expect(await whileForced(share, ["hover"], () => paint(fill(share)))).toEqual(
      isIphone ? paint("rgba(0, 0, 0, 0)") : muted,
    );
    expect(paint(fill(screen.getByRole("button", { name: "Menu" }).element()))).toEqual(muted);
  });

  it("keeps its variant, size and icon-only state whatever data attributes it's given", async () => {
    const stray = { "data-variant": "danger", "data-size": "xs", "data-icon-only": "" };
    const screen = await render(
      <Button {...stray} variant="outline" size="lg">
        Share
      </Button>,
    );
    const button = screen.getByRole("button", { name: "Share" }).element();
    expect([
      button.getAttribute("data-variant"),
      button.getAttribute("data-size"),
      button.hasAttribute("data-icon-only"),
    ]).toEqual(["outline", "lg", false]);
  });

  // A touch screen never shows hover (D-140); touch.browser.test.tsx checks that.
  it.skipIf(isIphone)("changes its fill on hover", async () => {
    const screen = await render(
      <div style={{ background: "var(--card)" }}>
        {VARIANTS.filter((variant) => variant !== "link").map((variant) => (
          <Button key={variant} variant={variant}>
            {variant}
          </Button>
        ))}
      </div>,
    );
    const hoverable = VARIANTS.filter((name) => name !== "link");
    const changed = await sequentially(hoverable, async (variant) => {
      const button = screen.getByRole("button", { name: variant }).element();
      const rest = paintedBackground(button).join();
      const hovered = await whileForced(button, ["hover"], () => paintedBackground(button).join());
      return hovered === rest ? variant : null;
    });
    const unchanged = changed.filter((variant) => variant !== null);
    expect(unchanged).toEqual([]);
  });
});

/** Rest, hovered, and hovered while pressed. */
const STATES: ForcedState[][] = [[], ["hover"], ["hover", "active"]];

/** The variants tested on a surface: danger buttons belong on cards only (D-048). */
function variantsOn(surface: string): ButtonVariant[] {
  return surface === "card" ? VARIANTS : VARIANTS.filter((variant) => variant !== "danger");
}

/** A button's painted border and fill. */
function edgeOf(button: Element): { border: Rgb; fill: Rgb } {
  return {
    border: paint(getComputedStyle(button).borderTopColor),
    fill: paintedBackground(button),
  };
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
    "keeps every label at 4.5:1 on --%s, at rest, hovered and pressed",
    async (surface) => {
      const screen = await render(
        <div style={{ background: `var(--${surface})`, padding: "8px" }}>
          {variantsOn(surface).map((variant) => (
            <Button key={variant} variant={variant}>
              {`Label ${variant}`}
            </Button>
          ))}
        </div>,
      );
      const checks = variantsOn(surface).flatMap((variant) =>
        STATES.map((states) => ({ variant, states })),
      );
      const ratios = await sequentially(checks, async ({ variant, states }) => {
        const button = screen.getByRole("button", { name: `Label ${variant}` }).element();
        const ratio = await whileForced(button, states, () => textContrast(button));
        const where = `${palette} ${theme} on --${surface}`;
        return { label: `${where}: ${variant} ${states.join("+") || "rest"}`, ratio };
      });
      const failures = ratios
        .filter(({ ratio }) => ratio < 4.5)
        .map(({ label, ratio }) => `${label}: ${ratio.toFixed(2)}:1`);
      expect(failures).toEqual([]);
    },
  );

  it.each(["card", "background"])(
    "keeps an outline button's border visible, and quieter than primary, on --%s",
    async (surface) => {
      const screen = await render(
        <div style={{ background: `var(--${surface})`, padding: "8px" }}>
          <Button variant="primary">Save</Button>
          <Button variant="outline">Share</Button>
          <Button variant="outline" aria-haspopup="menu" aria-expanded="true">
            Menu
          </Button>
        </div>,
      );
      // Light keeps the 3:1 border; dark needs a stronger one to stand out (D-110).
      const [token, minimum] = theme === "dark" ? ["muted-foreground", 4.5] : ["input", 3];
      const behind = resolveToken(surface);
      const primary = paintedBackground(screen.getByRole("button", { name: "Save" }).element());
      const share = screen.getByRole("button", { name: "Share" }).element();
      const looks = [
        edgeOf(share),
        await whileForced(share, ["hover"], () => edgeOf(share)),
        edgeOf(screen.getByRole("button", { name: "Menu" }).element()),
      ];
      expect(looks.map(({ border }) => border)).toEqual(
        Array.from({ length: 3 }, () => resolveToken(token)),
      );
      for (const { border, fill: own } of looks) {
        expect(contrast(border, behind)).toBeGreaterThanOrEqual(minimum);
        expect(contrast(border, own)).toBeGreaterThanOrEqual(minimum);
        expect(contrast(border, behind)).toBeLessThan(contrast(primary, behind));
      }
    },
  );

  it.each(["card", "background"])(
    "shows a 2px --ring focus outline at 3:1 on --%s",
    async (surface) => {
      const screen = await render(
        <div style={{ background: `var(--${surface})`, padding: "8px" }}>
          <Button variant="ghost">Focus me</Button>
        </div>,
      );
      const button = screen.getByRole("button", { name: "Focus me" }).element();
      await forceStates(button, ["focus", "focus-visible"]);
      const style = getComputedStyle(button);
      expect([style.outlineStyle, style.outlineWidth, style.outlineOffset]).toEqual([
        "solid",
        "2px",
        "2px",
      ]);
      const ring = paint(style.outlineColor);
      expect(ring).toEqual(resolveToken("ring"));
      expect(contrast(ring, resolveToken(surface))).toBeGreaterThanOrEqual(3);
      await forceStates(button, []);
    },
  );
});

/** The painted hover fill of each mode-specific variant inside a section of the given mode. */
async function hoverFills(
  pageMode: "light" | "dark",
  section: "light" | "dark",
): Promise<string[]> {
  root.dataset.palette = "olympic-coast";
  root.dataset.theme = pageMode;
  const screen = await render(
    <div
      data-palette="olympic-coast"
      data-theme={section}
      style={{ background: "var(--card)", padding: "8px" }}
    >
      <Button variant="ghost">Ghost</Button>
      <Button variant="danger">Danger</Button>
    </div>,
  );
  const fills = await sequentially(["Ghost", "Danger"], async (name) => {
    const button = screen.getByRole("button", { name }).element();
    return whileForced(button, ["hover"], () => paintedBackground(button).join());
  });
  await screen.unmount();
  return fills;
}

describe("a section with its own mode", () => {
  it.each([
    ["light", "dark"],
    ["dark", "light"],
  ] as const)("hovers like a %s page inside a %s page", async (section, pageMode) => {
    const alone = await hoverFills(section, section);
    expect(await hoverFills(pageMode, section)).toEqual(alone);
  });

  it.each([
    ["light", "dark", "muted-foreground"],
    ["dark", "light", "input"],
  ] as const)(
    "in a %s page, a %s section's outline border is --%s",
    async (pageMode, mode, token) => {
      root.dataset.theme = pageMode;
      const screen = await render(
        <div data-palette="olympic-coast" data-theme={mode} data-testid="section">
          <Button variant="outline">Share</Button>
          <Button variant="outline" aria-invalid="true">
            Pick a harbor
          </Button>
        </div>,
      );
      const section = screen.getByTestId("section").element();
      const borderOf = (name: string): Rgb =>
        paint(getComputedStyle(screen.getByRole("button", { name }).element()).borderTopColor);
      expect(borderOf("Share")).toEqual(resolveToken(token, section));
      expect(borderOf("Pick a harbor")).toEqual(resolveToken("danger", section));
    },
  );
});
