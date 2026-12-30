// The Tailwind theme's `dark:` variant in a real browser: it follows the nearest `data-theme`, as the
// tokens do.
import { expect, it } from "vitest";
import tailwindCss from "./tailwind.css?raw";

it("dark: follows the nearest data-theme", () => {
  const selector = /@custom-variant dark \(&(.*)\);/.exec(tailwindCss)?.[1] ?? "";
  expect(selector).not.toBe("");
  const page = document.createElement("div");
  // Each name says what's right for it.
  page.innerHTML = `
    <p id="light-no-theme"></p>
    <div data-theme="dark" id="dark-page">
      <p id="dark-inside"></p>
      <div data-theme="light" id="light-section">
        <p id="light-inside"></p>
        <div data-theme="dark" id="dark-again"><p id="dark-inside-again"></p></div>
      </div>
    </div>
    <div data-theme="light" id="light-page">
      <div data-theme="dark" id="dark-section"><p id="dark-in-light"></p></div>
    </div>`;
  const wrong = [...page.querySelectorAll("[id]")].filter(
    (part) => part.matches(`*${selector}`) !== part.id.startsWith("dark"),
  );
  expect(wrong.map((part) => part.id)).toEqual([]);
});
