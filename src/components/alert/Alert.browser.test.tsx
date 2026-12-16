// Alert in a real browser: wording, layout at narrow widths, tints and contrast.
import "../../tokens.css";
import "../../components.css";
import { page } from "vitest/browser";
import { render } from "vitest-browser-react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { contrast, resolveToken, type Rgb } from "../../../test/color.js";
import {
  paint,
  paintedBackground,
  parkPointer,
  sequentially,
  textContrast,
  whileForced,
  type ForcedState,
} from "../../../test/states.js";
import { PALETTES, THEMES } from "../../tokens/palettes.js";
import { Button } from "../button/Button.js";
import { Alert, type AlertTone } from "./Alert.js";

const root = document.documentElement;
const TONES: AlertTone[] = ["info", "positive", "warning", "danger"];
const WORDS = { info: "Note", positive: "Success", warning: "Warning", danger: "Error" };

// Read final state colors, not values partway through a transition.
const noTransitions = document.createElement("style");
noTransitions.textContent = "*, *::before, *::after { transition: none !important; }";
document.head.append(noTransitions);

beforeEach(async () => {
  await page.viewport(1280, 800);
  await parkPointer();
});

afterEach(() => {
  root.removeAttribute("data-palette");
  root.removeAttribute("data-theme");
});

/** The alert of a tone. */
function alertOf(tone: AlertTone, within: ParentNode = document): HTMLElement {
  const alert = within.querySelector<HTMLElement>(`.tl-alert[data-tone="${tone}"]`);
  if (alert === null) {
    throw new Error(`no ${tone} alert`);
  }
  return alert;
}

/** The mark inside an alert. */
function markOf(alert: Element): CSSStyleDeclaration {
  const mark = alert.querySelector(".tl-alert__mark");
  if (mark === null) {
    throw new Error("the alert has no mark");
  }
  return getComputedStyle(mark);
}

/** An element's own fill, as painted. */
function fill(element: Element): string {
  return paint(getComputedStyle(element).backgroundColor).join();
}

describe("wording", () => {
  it("says the tone first, then the title and message, beside a mark of its own shape", async () => {
    await render(
      <>
        {TONES.map((tone) => (
          <Alert key={tone} tone={tone} title="Backup">
            It ran at noon.
          </Alert>
        ))}
      </>,
    );
    for (const tone of TONES) {
      expect(alertOf(tone).textContent).toBe(`${WORDS[tone]}: BackupIt ran at noon.`);
    }
    const shapes = TONES.map((tone) => markOf(alertOf(tone)).maskImage);
    expect(shapes.every((shape) => shape.startsWith("url("))).toBe(true);
    expect(new Set(shapes).size).toBe(TONES.length);
  });

  it("is info unless set, needs no title, and takes another word for the tone", async () => {
    const screen = await render(
      <>
        <Alert>Backups run at noon.</Alert>
        <Alert tone="warning" toneLabel="Achtung">
          Almost full.
        </Alert>
      </>,
    );
    expect(alertOf("info").textContent).toBe("Note: Backups run at noon.");
    expect(alertOf("info").querySelector(".tl-alert__title")).toBeNull();
    await expect.element(screen.getByText("Achtung:")).toBeInTheDocument();
  });

  it.each(["", "   "])(
    "leaves out the tone word and its colon for an empty or blank label (%j)",
    async (toneLabel) => {
      await render(
        <Alert toneLabel={toneLabel} title="Backup">
          It ran at noon.
        </Alert>,
      );
      expect(alertOf("info").textContent).toBe("BackupIt ran at noon.");
      expect(alertOf("info").querySelector(".tl-visually-hidden")).toBeNull();
    },
  );

  it("announces only danger, unless the app passes a role", async () => {
    const screen = await render(<div />);
    await screen.rerender(
      <>
        {TONES.map((tone) => (
          <Alert key={tone} tone={tone}>
            {tone}
          </Alert>
        ))}
        <Alert role="status">Synced</Alert>
      </>,
    );
    expect(TONES.map((tone) => alertOf(tone).getAttribute("role"))).toEqual([
      null,
      null,
      null,
      "alert",
    ]);
    await expect.element(screen.getByRole("status")).toHaveTextContent("Note: Synced");
  });
});

describe("layout", () => {
  const actions = (
    <>
      <Button variant="outline">Try again</Button>
      <Button variant="ghost">See the details</Button>
    </>
  );

  it("puts actions at the end of the row when there's room", async () => {
    const screen = await render(<Alert actions={actions}>Couldn't load your files.</Alert>);
    const alert = alertOf("info").getBoundingClientRect();
    const text = screen.getByText("Couldn't load your files.").element().getBoundingClientRect();
    const last = screen.getByRole("button").elements()[1]?.getBoundingClientRect();
    expect(last?.left).toBeGreaterThan(text.left);
    expect(alert.right - (last?.right ?? 0)).toBe(17);
    expect(last?.top).toBeLessThan(text.bottom);
  });

  it("moves them below at 320px, and nothing overflows", async () => {
    await page.viewport(320, 800);
    const screen = await render(
      <div style={{ inlineSize: "288px" }}>
        <Alert actions={actions} title={"x".repeat(60)}>
          {`Couldn't load ${"y".repeat(60)}`}
        </Alert>
      </div>,
    );
    const alert = alertOf("info");
    expect(alert.scrollWidth).toBeLessThanOrEqual(alert.clientWidth);
    const text = alert.querySelector(".tl-alert__text")?.getBoundingClientRect();
    for (const button of screen.getByRole("button").elements()) {
      const box = button.getBoundingClientRect();
      expect(box.top).toBeGreaterThanOrEqual(text?.bottom ?? Infinity);
      expect(box.right).toBeLessThanOrEqual(alert.getBoundingClientRect().right - 17);
    }
  });

  it("has 14px corners, a 1px border, 14px text and a medium title", async () => {
    const screen = await render(<Alert title="Backup">It ran.</Alert>);
    const style = getComputedStyle(alertOf("info"));
    expect([style.borderTopLeftRadius, style.borderTopWidth, style.fontSize]).toEqual([
      "14px",
      "1px",
      "14px",
    ]);
    expect(getComputedStyle(screen.getByText("Backup").element()).fontWeight).toBe("500");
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

  it("tints each tone by its mode's strength, and colors its border and mark", async () => {
    await render(
      <>
        {TONES.map((tone) => (
          <Alert key={tone} tone={tone}>
            {tone}
          </Alert>
        ))}
      </>,
    );
    const [strength, base] = theme === "light" ? ["14%", "card"] : ["10%", "background"];
    for (const tone of TONES) {
      const alert = alertOf(tone);
      const probe = document.createElement("span");
      probe.style.color = `color-mix(in oklab, var(--${tone}) ${strength}, var(--${base}))`;
      document.body.append(probe);
      const expected = paint(getComputedStyle(probe).color);
      probe.remove();
      expect(paint(getComputedStyle(alert).backgroundColor)).toEqual(expected);
      expect(paint(getComputedStyle(alert).borderTopColor)).toEqual(resolveToken(tone));
      expect(paint(markOf(alert).backgroundColor)).toEqual(resolveToken(tone));
    }
  });

  it.each(["card", "background"])(
    "keeps text at 4.5:1 and borders, marks and rings at 3:1 on --%s",
    async (surface) => {
      await render(
        <div style={{ background: `var(--${surface})`, padding: "16px" }}>
          {TONES.map((tone) => (
            <Alert
              key={tone}
              tone={tone}
              title="Title"
              actions={(["outline", "primary", "ghost"] as const).map((variant) => (
                <Button key={variant} variant={variant}>
                  {variant}
                </Button>
              ))}
            >
              Message
            </Alert>
          ))}
        </div>,
      );
      const behind = resolveToken(surface);
      const failures: string[] = [];
      const check = (label: string, ratio: number, minimum: number): void => {
        if (ratio < minimum) {
          failures.push(`${label}: ${ratio.toFixed(2)}:1`);
        }
      };
      const states: ForcedState[][] = [[], ["hover"], ["hover", "active"]];
      await sequentially(TONES, async (tone) => {
        const alert = alertOf(tone);
        const tint: Rgb = paintedBackground(alert);
        const border = paint(getComputedStyle(alert).borderTopColor);
        check(`${tone} text`, textContrast(alert), 4.5);
        check(`${tone} border on its tint`, contrast(border, tint), 3);
        check(`${tone} border on the surface`, contrast(border, behind), 3);
        check(`${tone} mark`, contrast(paint(markOf(alert).backgroundColor), tint), 3);
        const buttons = [...alert.querySelectorAll("button")];
        expect(buttons).toHaveLength(3);
        await sequentially(buttons, async (button) => {
          const name = `${tone} ${button.textContent}`;
          await sequentially(states, async (state) =>
            whileForced(button, state, () => {
              const label = `${name} ${state.join("+") || "rest"}`;
              check(`${label} label`, textContrast(button), 4.5);
              if (button.textContent === "outline") {
                const edge = paint(getComputedStyle(button).borderTopColor);
                check(`${label} border`, contrast(edge, tint), 3);
              }
            }),
          );
          await whileForced(button, ["focus", "focus-visible"], () => {
            const style = getComputedStyle(button);
            expect(style.outlineStyle).toBe("solid");
            check(`${name} focus ring`, contrast(paint(style.outlineColor), tint), 3);
          });
        });
      });
      expect(failures).toEqual([]);
    },
  );
});

it("follows the mode of its own section, not the page's", async () => {
  const screen = await render(
    <>
      <div data-palette="olympic-coast" data-theme="dark" data-testid="dark">
        <Alert tone="danger">Inside</Alert>
      </div>
      <div data-testid="page">
        <Alert tone="danger">Outside</Alert>
      </div>
    </>,
  );
  const inside = fill(alertOf("danger", screen.getByTestId("dark").element()));
  const outside = alertOf("danger", screen.getByTestId("page").element());
  expect(fill(outside)).not.toBe(inside);
  root.dataset.theme = "dark";
  expect(fill(outside)).toBe(inside);
});
