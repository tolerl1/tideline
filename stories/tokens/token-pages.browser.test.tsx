// The token pages show every token with its live value and follow the chosen palette and mode.
import "../../src/tokens.css";
import { act, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, describe, expect, it } from "vitest";
import { applyTheme, type ThemeChoice } from "../../src/index.js";
import { CONTRAST_PAIRS, CORE_COLOR_TOKENS, DERIVED_COLOR_TOKENS } from "../../test/token-names.js";
import { ColorTokens, ContrastPairs, SAMPLE_TEXT, Scales } from "./token-pages.js";

declare global {
  // React's flag that tells act() it runs in a test.
  var IS_REACT_ACT_ENVIRONMENT: boolean;
}
globalThis.IS_REACT_ACT_ENVIRONMENT = true;

const containers: HTMLElement[] = [];

/** Shows a choice, then renders a page for it, the way the catalog's decorator does. */
async function show(
  page: (choice: ThemeChoice) => ReactNode,
  choice: ThemeChoice,
): Promise<HTMLElement> {
  applyTheme(choice);
  const container = document.createElement("div");
  document.body.append(container);
  containers.push(container);
  const app = createRoot(container);
  await act(async () => {
    app.render(page(choice));
  });
  return container;
}

afterEach(() => {
  for (const container of containers.splice(0)) {
    container.remove();
  }
  document.documentElement.removeAttribute("data-palette");
  document.documentElement.removeAttribute("data-theme");
  document.documentElement.style.removeProperty("--foreground");
});

/** The value cell of each color row, by token. */
function colorValues(page: HTMLElement): Map<string, string> {
  return new Map(
    [...page.querySelectorAll("tr[data-token]")].map((row) => [
      row.getAttribute("data-token") ?? "",
      row.querySelector("[data-value]")?.textContent ?? "",
    ]),
  );
}

describe("the color page", () => {
  it("lists every core and derived color with a resolved value", async () => {
    const page = await show((choice) => <ColorTokens choice={choice} />, {
      palette: "olympic-coast",
      mode: "light",
    });
    const values = colorValues(page);
    expect([...values.keys()]).toEqual([...CORE_COLOR_TOKENS, ...DERIVED_COLOR_TOKENS]);
    expect([...values.values()].filter((value) => !/^#[\da-f]{6}$/.test(value))).toEqual([]);
    expect(values.get("card")).toBe("#fbfcfd");
  });

  it("shows the values of the chosen palette and mode", async () => {
    const page = await show((choice) => <ColorTokens choice={choice} />, {
      palette: "puget-sound",
      mode: "dark",
    });
    expect(colorValues(page).get("card")).toBe("#14202e");
    expect(colorValues(page).get("accent-text")).toBe("#6897c5");
  });
});

describe("the scales page", () => {
  it("shows every spacing, radius, type, weight and shadow token with its value", async () => {
    const page = await show((choice) => <Scales choice={choice} />, {
      palette: "olympic-coast",
      mode: "light",
    });
    const shown = [...page.querySelectorAll("[data-token]")].map((el) =>
      el.getAttribute("data-token"),
    );
    expect(shown).toEqual([
      ...["1", "2", "3", "4", "5", "6", "8", "10", "12", "16"].map((s) => `space-${s}`),
      ...["sm", "md", "lg", "xl", "2xl", "full"].map((s) => `radius-${s}`),
      ...["xs", "sm", "base", "lg", "xl", "2xl", "3xl"].map((s) => `text-${s}`),
      ...["regular", "medium", "semibold", "bold"].map((s) => `weight-${s}`),
      ...["sm", "md", "lg"].map((s) => `shadow-${s}`),
    ]);
    expect(page.textContent).toContain("--space-4: 1rem");
    expect(page.textContent).toContain(SAMPLE_TEXT);
  });
});

describe("the contrast page", () => {
  it("shows every tested pair with its live ratio, and all pass", async () => {
    const page = await show((choice) => <ContrastPairs choice={choice} />, {
      palette: "puget-sound",
      mode: "dark",
    });
    const rows = [...page.querySelectorAll("tr[data-pair]")];
    expect(rows.map((row) => row.getAttribute("data-pair"))).toEqual(
      CONTRAST_PAIRS.map(([fg, bg]) => `${fg}/${bg}`),
    );
    const ratios = rows.map((row) => row.querySelector("[data-ratio]")?.textContent ?? "");
    expect(ratios.filter((ratio) => !/^\d+\.\d\d:1$/.test(ratio))).toEqual([]);
    const results = rows.map((row) => row.querySelector("[data-result]")?.textContent);
    expect(results.filter((result) => result !== "✓ Pass")).toEqual([]);
  });

  it("says Fail for exactly the pairs below their minimum", async () => {
    // Text in the card's own color can't be read on it, nor can what builds on it.
    document.documentElement.style.setProperty("--foreground", "var(--card)");
    const page = await show((choice) => <ContrastPairs choice={choice} />, {
      palette: "olympic-coast",
      mode: "light",
    });
    const results = CONTRAST_PAIRS.map(([fg, bg, minimum]) => {
      const row = page.querySelector(`tr[data-pair="${fg}/${bg}"]`);
      const ratio = Number.parseFloat(row?.querySelector("[data-ratio]")?.textContent ?? "");
      return {
        pair: `${fg}/${bg}`,
        says: row?.querySelector("[data-result]")?.textContent,
        should: ratio >= minimum ? "✓ Pass" : "✗ Fail",
      };
    });
    expect(results.find(({ pair }) => pair === "foreground/card")?.says).toBe("✗ Fail");
    expect(results.some(({ says }) => says === "✓ Pass")).toBe(true);
    expect(results.filter(({ says, should }) => says !== should)).toEqual([]);
  });
});
