import { createElement } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { DateField } from "../src/components/calendar/DateField.js";

describe("DateField on a server (D-565)", () => {
  it("draws the device's field, waiting to learn the device, with no calendar", () => {
    const html = renderToString(
      createElement(DateField, { name: "due", defaultValue: "2026-12-28", "aria-label": "Due" }),
    );
    expect(html).toContain('type="date"');
    expect(html).toContain('data-date-field="pending"');
    expect(html).toContain('value="2026-12-28"');
    expect(html).toContain("Choose a date");
    expect(html).not.toContain("tl-calendar");
    expect(html).not.toContain("popover");
  });

  it("draws without a window or a document, and without today", () => {
    expect("window" in globalThis).toBe(false);
    expect("document" in globalThis).toBe(false);
    const html = renderToString(createElement(DateField, { placeholder: "Pick a day" }));
    expect(html).toContain("Pick a day");
    expect(html).not.toContain(String(new Date().getFullYear()));
  });
});
