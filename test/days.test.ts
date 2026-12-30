// The calendar's day math: plain calendar days, whatever the device's time zone.
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  addDays,
  addMonths,
  clampDay,
  dayText,
  daysInMonth,
  deviceToday,
  fullDate,
  isAllowed,
  isDay,
  monthEnds,
  monthTitle,
  partsOf,
  shortDate,
  weekdayNames,
  weekdayOf,
  weeksOf,
} from "../src/components/calendar/days.js";

/**
 * Time zones whose clocks have skipped a midnight, with the day that had none: São Paulo went from
 * 23:59 on November 3, 2018 straight to 01:00, and Cairo did the same in April 2023 and 2024. Samoa
 * skipped a whole day, December 30, 2011.
 */
const SKIPPED: [zone: string, day: string][] = [
  ["America/Sao_Paulo", "2018-11-04"],
  ["Africa/Cairo", "2023-04-28"],
  ["Africa/Cairo", "2024-04-26"],
  ["Pacific/Apia", "2011-12-30"],
  ["America/Havana", "2024-03-10"],
];

const zone = process.env.TZ;

afterEach(() => {
  if (zone === undefined) {
    delete process.env.TZ;
  } else {
    process.env.TZ = zone;
  }
  vi.useRealTimers();
});

/** How many weeks a day's month takes. */
const rows = (day: string, first = 0): number => weeksOf(day, first).length;

describe("days", () => {
  it("reads real days only", () => {
    expect(partsOf("2026-12-28")).toEqual({ year: 2026, month: 12, day: 28 });
    const not = ["", "2026-12-32", "2026-13-01", "2026-02-29", "0000-01-01", "26-1-1", "x"];
    expect(not.filter((text) => isDay(text))).toEqual([]);
    expect(isDay("2024-02-29")).toBe(true);
    expect(isDay(undefined)).toBe(false);
  });

  it("knows leap years: 2024 and 2000 have a February 29, 2026 and 1900 don't (AC-6)", () => {
    expect(daysInMonth(2024, 2)).toBe(29);
    expect(daysInMonth(2000, 2)).toBe(29);
    expect(daysInMonth(2026, 2)).toBe(28);
    expect(daysInMonth(1900, 2)).toBe(28);
    expect(addDays("2024-02-28", 1)).toBe("2024-02-29");
    expect(addDays("2026-02-28", 1)).toBe("2026-03-01");
  });

  it("adds days and months, keeping the day or taking the month's last", () => {
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(addDays("2026-01-01", -1)).toBe("2025-12-31");
    expect(addMonths("2026-01-31", 1)).toBe("2026-02-28");
    expect(addMonths("2024-01-31", 1)).toBe("2024-02-29");
    expect(addMonths("2026-12-15", 1)).toBe("2027-01-15");
    expect(addMonths("2026-01-15", -1)).toBe("2025-12-15");
    expect(addMonths("2026-03-31", -13)).toBe("2025-02-28");
  });

  it("stays inside years 1 to 9999", () => {
    expect(addDays("0001-01-01", -1)).toBe("0001-01-01");
    expect(addDays("9999-12-31", 1)).toBe("9999-12-31");
    expect(addMonths("0001-01-15", -1)).toBe("0001-01-01");
    expect(addMonths("9999-12-15", 1)).toBe("9999-12-31");
    expect(weekdayOf("0050-06-15")).toBe(new Date("0050-06-15T00:00:00Z").getUTCDay());
    expect(dayText(50, 6, 15)).toBe("0050-06-15");
  });

  it("lays a month out in 4, 5 or 6 weeks, as it needs (AC-6)", () => {
    expect(rows("2026-02-10")).toBe(4);
    expect(rows("2026-04-10")).toBe(5);
    expect(rows("2026-08-10")).toBe(6);
    // From Monday, February 2026 starts on the seventh column: five weeks.
    expect(rows("2026-02-10", 1)).toBe(5);
    const august = weeksOf("2026-08-10", 0);
    expect(august[0]).toEqual([
      "2026-07-26",
      "2026-07-27",
      "2026-07-28",
      "2026-07-29",
      "2026-07-30",
      "2026-07-31",
      "2026-08-01",
    ]);
    expect(august.at(-1)?.at(-1)).toBe("2026-09-05");
    expect(weeksOf("2026-12-24", 1)[0]?.[0]).toBe("2026-11-30");
    for (const start of [0, 1, 2, 3, 4, 5, 6]) {
      for (const week of weeksOf("2026-12-24", start)) {
        expect(weekdayOf(week[0] ?? "")).toBe(start);
        expect(week).toHaveLength(7);
      }
    }
  });

  it("holds a day between the earliest and latest", () => {
    expect(clampDay("2026-12-24", "2026-12-25", undefined)).toBe("2026-12-25");
    expect(clampDay("2026-12-24", undefined, "2026-12-20")).toBe("2026-12-20");
    expect(clampDay("2026-12-24", "2026-12-01", "2026-12-31")).toBe("2026-12-24");
    expect(clampDay("2026-12-24", "not a day", "")).toBe("2026-12-24");
    expect(isAllowed("2026-12-24", "2026-12-24", "2026-12-24")).toBe(true);
    expect(isAllowed("2026-12-23", "2026-12-24", undefined)).toBe(false);
    expect(monthEnds("2024-02-10")).toEqual({ first: "2024-02-01", last: "2024-02-29" });
  });

  it.each(SKIPPED)(
    "in %s, where %s had no midnight, every day of the month is there once, in its column (AC-10)",
    (name, skipped) => {
      process.env.TZ = name;
      // The zone took: its clock really has no midnight that day.
      const [year = 0, month = 0, date = 0] = skipped.split("-").map(Number);
      const midnight = new Date(year, month - 1, date, 0, 0, 0);
      expect(`${midnight.getDate()} ${midnight.getHours()}`).not.toBe(`${date} 0`);

      const { first, last } = monthEnds(skipped);
      const weeks = weeksOf(skipped, 0);
      const days = weeks.flat();
      expect(new Set(days).size).toBe(days.length);
      const inMonth = days.filter((day) => day >= first && day <= last);
      expect(inMonth).toHaveLength(Number(last.slice(8)));
      expect(inMonth).toContain(skipped);
      expect(days.map((day) => weekdayOf(day))).toEqual(days.map((_day, index) => index % 7));
      // Each day follows the one before, with none repeated or missed.
      expect(days.slice(1)).toEqual(days.slice(0, -1).map((day) => addDays(day, 1)));
      expect(addDays(addDays(skipped, -1), 1)).toBe(skipped);
      expect(addDays(skipped, 1)).toBe(addDays(addDays(skipped, -1), 2));
      expect(fullDate("en-US", skipped)).toContain(String(date));
      expect(monthTitle("en-US", skipped)).toBe(
        new Intl.DateTimeFormat("en-US", {
          month: "long",
          year: "numeric",
          timeZone: "UTC",
        }).format(new Date(`${skipped}T12:00:00Z`)),
      );
    },
  );

  it("reads the device's own day from its clock, also just after a skipped midnight", () => {
    process.env.TZ = "America/Sao_Paulo";
    vi.useFakeTimers();
    // 01:30 local on the day with no midnight, which is 03:30 UTC.
    vi.setSystemTime(new Date("2018-11-04T03:30:00Z"));
    expect(deviceToday()).toBe("2018-11-04");
    vi.setSystemTime(new Date("2018-11-04T02:30:00Z"));
    expect(deviceToday()).toBe("2018-11-03");
  });

  it("names months and days in the locale's language", () => {
    expect(monthTitle("en-US", "2026-12-24")).toBe("December 2026");
    expect(fullDate("en-US", "2026-12-28")).toBe("Monday, December 28, 2026");
    expect(shortDate("en-US", "2026-12-28")).toBe("Dec 28, 2026");
    expect(shortDate("en-GB", "2026-02-01")).toBe("1 Feb 2026");
    expect(fullDate("en-GB", "2026-12-28")).toContain("28 December 2026");
    expect(monthTitle("de-DE", "2026-12-24")).toBe("Dezember 2026");
  });

  it("names this calendar's months and years, whichever calendar the locale would use", () => {
    // Thai counts years from another start, and Persian has other months.
    expect(monthTitle("th-TH-u-nu-latn", "2026-12-24")).toContain("2026");
    expect(monthTitle("fa-IR-u-nu-latn", "2026-12-24")).toContain("2026");
    expect(fullDate("th-TH-u-nu-latn", "2026-12-28")).toContain("28");
  });

  it("writes dates in English for a locale that isn't a language tag, as it reads them", () => {
    expect(shortDate("en_US", "2026-12-28")).toBe("Dec 28, 2026");
    expect(weekdayNames("en_US", 0)).toEqual(weekdayNames("en-US", 0));
  });

  it("uses a weekday's narrow name where the short one is the whole word", () => {
    for (const name of weekdayNames("ar-EG", 0)) {
      expect(name.short.length).toBeLessThanOrEqual(4);
      expect(name.long.length).toBeGreaterThan(name.short.length);
    }
    expect(weekdayNames("fr-FR", 1)[0]?.short).toBe("lun");
  });

  it("leaves the places before the first day there is, and after the last, empty", () => {
    const last = weeksOf("9999-12-31", 0).flat();
    expect(last.filter((day) => day === "9999-12-31")).toHaveLength(1);
    expect(last.at(-1)).toBe("");
    expect(last).toHaveLength(35);
    const first = weeksOf("0001-01-01", 0).flat();
    expect(first.filter((day) => day === "0001-01-01")).toHaveLength(1);
    expect(first[0]).toBe("");
  });

  it("names the columns from the week's first day", () => {
    expect(weekdayNames("en-US", 0).map((name) => name.short)).toEqual([
      "Su",
      "Mo",
      "Tu",
      "We",
      "Th",
      "Fr",
      "Sa",
    ]);
    expect(weekdayNames("en-US", 1)[0]).toEqual({ short: "Mo", long: "Monday" });
    expect(weekdayNames("en-US", 6)[0]?.long).toBe("Saturday");
    expect(weekdayNames("de-DE", 1).map((name) => name.short)).toEqual([
      "Mo",
      "Di",
      "Mi",
      "Do",
      "Fr",
      "Sa",
      "So",
    ]);
    expect(weekdayNames("fr-FR", 1)[0]).toEqual({ short: "lun", long: "lundi" });
  });
});
