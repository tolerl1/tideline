// Passing `undefined` in an options object behaves like leaving the property out (D-618).
import { describe, expect, it } from "vitest";
import { CALENDAR_TEXT } from "../src/components/calendar/Calendar.js";
import { filterWordsOf } from "../src/components/data-table/filter-text.js";
import { mergeDefaults } from "../src/components/merge-defaults.js";

describe("mergeDefaults", () => {
  it("keeps default values when overrides contain explicit undefined", () => {
    const result = mergeDefaults(CALENDAR_TEXT, {
      previousMonth: undefined,
      today: "Now",
      clear: undefined,
    });
    expect(result.previousMonth).toBe("Previous month");
    expect(result.clear).toBe("Clear");
    expect(result.today).toBe("Now");
  });

  it("returns a copy of defaults when overrides is undefined", () => {
    const result = mergeDefaults(CALENDAR_TEXT, undefined);
    expect(result).toEqual(CALENDAR_TEXT);
    expect(result).not.toBe(CALENDAR_TEXT);
  });
});

describe("filterWordsOf", () => {
  it("keeps English defaults and datePresets when explicit undefined is passed", () => {
    const words = filterWordsOf({
      dateFrom: undefined,
      dateTo: undefined,
      datePlaceholder: undefined,
      datesBetween: undefined,
      datesFrom: undefined,
      datesUntil: undefined,
      fromAfterTo: undefined,
      dateIncomplete: undefined,
      datePresets: {
        any: "All",
        last7: "7d",
        last14: "14d",
        month: "Month",
        last30: undefined,
        next7: undefined,
        next30: undefined,
        custom: undefined,
      },
    });
    expect(words.dateFrom).toBe("From");
    expect(words.dateTo).toBe("To");
    expect(words.fromAfterTo).toBe("From is after To");
    expect(words.datesFrom("2026-12-28")).toMatch(/Dec 28/);
    expect(words.datePresets.last30).toBe("Last 30 days");
    expect(words.datePresets.next7).toBe("Next 7 days");
    expect(words.datePresets.custom).toBe("Custom dates");
    expect(words.datePresets.any).toBe("All");
  });
});
