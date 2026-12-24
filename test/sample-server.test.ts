// The stories' made-up server keeps the rows a real one would, so the stories show the table truthfully.
import { describe, expect, it } from "vitest";
import type { DataTableFilters } from "../src/index.js";
import { inDates, inPreset, matching, passes } from "../stories/support/sample-server.js";

/** Made-up rows, with the dates counted back from the server's made-up today (2026-12-20). */
const ROWS = [
  { id: "a", name: "Cedar Hollow", region: "Coast", report: "2026-12-20", distance: 0 },
  { id: "b", name: "Fern Gorge", region: "Foothills", report: "2026-12-14", distance: 2 },
  { id: "c", name: "Granite Steps", region: "Coast", report: "2026-12-13", distance: 5.5 },
  { id: "d", name: "Heron Marsh", region: "Old Forest", report: "2026-12-07", distance: 8 },
  { id: "e", name: "Juniper Gorge", region: "Coast", report: "2026-12-06", distance: 12 },
  { id: "f", name: "Lantern Pass", region: "Foothills", report: "2026-11-30", distance: 3 },
];

const ids = (rows: { id: string }[]): string[] => rows.map((row) => row.id);

/** The rows custom dates keep, by id. */
const custom = (from?: string, to?: string): string[] =>
  ids(
    matching(ROWS, "name", "", {
      report: {
        preset: "custom",
        ...(from === undefined ? {} : { from }),
        ...(to === undefined ? {} : { to }),
      },
    }),
  );

describe("the stories' sample server", () => {
  it("counts the date presets back from its today, today included", () => {
    expect(ROWS.filter((row) => inPreset(row.report, "last7")).map((row) => row.id)).toEqual([
      "a",
      "b",
    ]);
    expect(ROWS.filter((row) => inPreset(row.report, "last14")).map((row) => row.id)).toEqual([
      "a",
      "b",
      "c",
      "d",
    ]);
    expect(ROWS.filter((row) => inPreset(row.report, "month")).map((row) => row.id)).toEqual([
      "a",
      "b",
      "c",
      "d",
      "e",
    ]);
    // A date after today is in no span of days back.
    expect(inPreset("2026-12-21", "last7")).toBe(false);
  });

  it("counts Last 30 days back and the Next presets ahead, today included in each (D-529)", () => {
    // Today is 2026-12-20: 30 days back start on Nov 21, 7 days ahead end on Dec 26.
    expect(inPreset("2026-11-21", "last30")).toBe(true);
    expect(inPreset("2026-11-20", "last30")).toBe(false);
    expect(inPreset("2026-12-20", "last30")).toBe(true);
    expect(inPreset("2026-12-21", "last30")).toBe(false);
    expect(inPreset("2026-12-14", "last7")).toBe(true);
    expect(inPreset("2026-12-13", "last7")).toBe(false);
    expect(inPreset("2026-12-20", "next7")).toBe(true);
    expect(inPreset("2026-12-26", "next7")).toBe(true);
    expect(inPreset("2026-12-27", "next7")).toBe(false);
    expect(inPreset("2026-12-19", "next7")).toBe(false);
    expect(inPreset("2027-01-18", "next30")).toBe(true);
    expect(inPreset("2027-01-19", "next30")).toBe(false);
    expect(inPreset("2026-12-19", "next30")).toBe(false);
  });

  it("keeps custom dates' ends, and either end alone (D-528)", () => {
    expect(custom("2026-12-07", "2026-12-14")).toEqual(["b", "c", "d"]);
    expect(custom("2026-12-14")).toEqual(["a", "b"]);
    expect(custom(undefined, "2026-12-06")).toEqual(["e", "f"]);
    expect(custom("2026-12-13", "2026-12-13")).toEqual(["c"]);
    // A From after To keeps nothing.
    expect(custom("2026-12-14", "2026-12-07")).toEqual([]);
  });

  it("ignores an end that isn't a real day, and keeps no rows for a preset it doesn't know (D-533)", () => {
    expect(inDates("2026-12-14", "soon", "2026-12-14")).toBe(true);
    expect(inDates("2026-12-15", "soon", "2026-12-14")).toBe(false);
    expect(inDates("2026-12-14", "2026-02-31", undefined)).toBe(true);
    expect(inDates("2026-12-14", 20261214, null)).toBe(true);
    expect(inDates("2026-12-14", "2026-12-15T00:00:00Z", undefined)).toBe(true);
    // As from a saved address: not a preset the types allow.
    const unknown: DataTableFilters = {};
    Reflect.set(unknown, "report", { preset: "quarter" });
    expect(ids(matching(ROWS, "name", "", unknown))).toEqual([]);
  });

  it("keeps a range's ends, and either end alone, with 0 as a number", () => {
    expect(ids(matching(ROWS, "name", "", { distance: { min: 2, max: 8 } }))).toEqual([
      "b",
      "c",
      "d",
      "f",
    ]);
    expect(ids(matching(ROWS, "name", "", { distance: { min: 8 } }))).toEqual(["d", "e"]);
    expect(ids(matching(ROWS, "name", "", { distance: { max: 0 } }))).toEqual(["a"]);
    expect(passes(5.5, {})).toBe(true);
  });

  it("keeps the ticked options, and text that contains a part, ignoring case", () => {
    expect(
      ids(matching(ROWS, "name", "", { region: { values: ["Coast", "Old Forest"] } })),
    ).toEqual(["a", "c", "d", "e"]);
    expect(ids(matching(ROWS, "name", "", { name: { contains: "GORGE" } }))).toEqual(["b", "e"]);
  });

  it("searches its search key and applies every filter together", () => {
    expect(ids(matching(ROWS, "name", "gorge", {}))).toEqual(["b", "e"]);
    expect(
      ids(
        matching(ROWS, "name", "gorge", {
          region: { values: ["Coast"] },
          report: { preset: "month" },
        }),
      ),
    ).toEqual(["e"]);
    expect(ids(matching(ROWS, "name", "zzz", {}))).toEqual([]);
  });
});
