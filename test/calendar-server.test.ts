import { createElement } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { Calendar } from "../src/components/calendar/Calendar.js";

describe("Calendar on a server (D-573)", () => {
  it("draws the month of the app's `today`, with nothing waiting", () => {
    const html = renderToString(createElement(Calendar, { today: "2026-12-25" }));
    expect(html).toContain("December 2026");
    expect(html).not.toContain("data-pending");
  });

  it("draws the chosen day's month without knowing today", () => {
    const html = renderToString(createElement(Calendar, { value: "2026-03-10" }));
    expect(html).toContain("March 2026");
    expect(html).not.toContain("data-pending");
  });

  it("waits for the device's day when it has no day to go by, without reading the clock", () => {
    const html = renderToString(createElement(Calendar, {}));
    expect(html).toContain("data-pending");
    expect(html).not.toContain(String(new Date().getFullYear()));
  });
});
