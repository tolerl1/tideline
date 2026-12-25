// Reading a date as someone types it: the locale's order and names, and what isn't a date at all.
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  addDays,
  exampleDate,
  fullDate,
  numericDate,
  parseTyped,
  shortDate,
} from "../src/components/calendar/days.js";

/** The six locales the date field promises to read back (AC-17). */
const LOCALES = ["en-US", "en-GB", "de-DE", "fr-FR", "es-ES", "ja-JP"];
const TODAY = "2026-12-25";
const DAY = "2026-12-28";

/** Every day of a year. */
function daysOf(year: number): string[] {
  const days: string[] = [];
  for (let day = `${year}-01-01`; day.startsWith(String(year)); day = addDays(day, 1)) {
    days.push(day);
  }
  return days;
}

/** The texts that don't read as wanted, each with what it read as. */
function misread(
  locale: string,
  today: string,
  want: string | null,
  texts: readonly string[],
): string[] {
  return texts
    .map((text) => [text, parseTyped(text, { locale, today })] as const)
    .filter(([, got]) => got !== want)
    .map(([text, got]) => `${locale} ${JSON.stringify(text.slice(0, 40))} read as ${String(got)}`);
}

/** A text read in American English. */
function read(text: string, today: string): string | null {
  return parseTyped(text, { locale: "en-US", today });
}

afterEach(() => {
  vi.useRealTimers();
});

describe("a date read back from what the field shows (AC-17, AC-21)", () => {
  it.each(LOCALES)("%s: every day of 2024, 2026 and 2027 reads as itself", (locale) => {
    const days = [2024, 2026, 2027].flatMap(daysOf);
    const wrong = days.flatMap((day) =>
      [shortDate(locale, day), numericDate(locale, day), fullDate(locale, day)]
        .filter((text) => parseTyped(text, { locale, today: "2026-06-15" }) !== day)
        .map((text) => `${day} shown as ${text}`),
    );
    expect(wrong).toEqual([]);
  });

  it.each(LOCALES)("%s: reads the shown date in capitals and in small letters too", (locale) => {
    const wrong = daysOf(2026).flatMap((day) =>
      [shortDate(locale, day).toUpperCase(), shortDate(locale, day).toLowerCase()]
        .filter((text) => parseTyped(text, { locale, today: "" }) !== day)
        .map((text) => `${day} shown as ${text}`),
    );
    expect(wrong).toEqual([]);
  });

  it.each(LOCALES)("%s: reads the shown date without its year as this year's", (locale) => {
    const wrong = daysOf(2026).flatMap((day) => {
      const text = shortDate(locale, day)
        .replace(/,? ?2026$/, "")
        .replace("2026年", "");
      return parseTyped(text, { locale, today: "2026-07-02" }) === day ? [] : [`${day}: ${text}`];
    });
    expect(wrong).toEqual([]);
  });
});

describe("the forms a date is typed in (AC-16)", () => {
  it("reads numbers, names and 2026-12-28 in American English", () => {
    expect(
      misread("en-US", TODAY, DAY, [
        "12/28/2026",
        "12/28",
        "12/28/26",
        "Dec 28",
        "Dec 28 2026",
        "December 28, 2026",
        "28 Dec 2026",
        "2026-12-28",
        "12-28-2026",
        "12.28.2026",
        "12 28 2026",
        " 12 / 28 / 2026 ",
        "DEC 28",
        "dec. 28, 2026",
        "Monday, December 28, 2026",
        "Mon, Dec 28, 2026",
        "2026 Dec 28",
        "Dec 28 26",
        "28 Dec 26",
        "2026/12/28",
        "28-Dec-2026",
        "Decem 28",
      ]),
    ).toEqual([]);
    expect(misread("en-US", TODAY, "2026-01-05", ["2026-1-5"])).toEqual([]);
    expect(misread("en-US", TODAY, "2026-09-05", ["Sept 5 2026", "Sep 5 2026"])).toEqual([]);
  });

  it("reads other digits, padded text and what comes along with copied text", () => {
    expect(
      misread("en-US", TODAY, DAY, [
        "１２／２８／２０２６",
        "１２／２８",
        "١٢/٢٨",
        "١٢/٢٨/٢٠٢٦",
        " ".repeat(100) + "12/28",
        "12/28" + " ".repeat(100),
        "12/28\u200B/2026",
        "\u202A12/28/2026\u202C",
        "12\u201328\u20132026",
        "12\u221228\u22122026",
        "2026\u201112\u201128",
      ]),
    ).toEqual([]);
  });

  it("reads no text as no date", () => {
    expect(misread("en-US", TODAY, "", ["", "   ", "\u00A0\t"])).toEqual([]);
  });

  it("takes a two-digit year as 2000 to 2099 (D-572)", () => {
    expect(parseTyped("12/28/00", { locale: "en-US", today: TODAY })).toBe("2000-12-28");
    expect(parseTyped("12/28/99", { locale: "en-US", today: TODAY })).toBe("2099-12-28");
    expect(parseTyped("2/3/20", { locale: "en-US", today: TODAY })).toBe("2020-02-03");
    expect(parseTyped("26 Dec 28", { locale: "en-US", today: TODAY })).toBe("2028-12-26");
  });

  it.each([
    ["2026-12-25", "Jan 5", "2027-01-05"],
    ["2026-12-25", "Dec 28", "2026-12-28"],
    ["2026-12-25", "12/25", "2026-12-25"],
    ["2026-12-25", "Jun 5", "2027-06-05"],
    ["2026-12-25", "2/3", "2027-02-03"],
    ["2026-01-05", "Dec 28", "2025-12-28"],
    ["2026-06-15", "Dec 28", "2025-12-28"],
    ["2026-06-15", "Jan 5", "2026-01-05"],
    ["2026-12-30", "Jan 2", "2027-01-02"],
    ["2026-12-30", "1/2", "2027-01-02"],
    ["2027-01-02", "Dec 30", "2026-12-30"],
    ["2027-01-02", "12/30", "2026-12-30"],
    ["2024-07-01", "Jan 1", "2024-01-01"],
    // As far from last January as from the next: the later one.
    ["2024-07-02", "Jan 1", "2025-01-01"],
    ["9999-12-30", "Jan 2", "9999-01-02"],
    ["0999-06-01", "Dec 31", "1000-12-31"],
    ["0500-06-01", "Dec 31", null],
  ])("on %s, %s without a year is the nearest one: %s (D-572)", (today, text, want) => {
    expect(parseTyped(text, { locale: "en-US", today })).toBe(want);
  });

  it("reads February 29 only in a year that has one", () => {
    expect(read("2/29/2028", TODAY)).toBe("2028-02-29");
    expect(read("2/29/24", TODAY)).toBe("2024-02-29");
    expect(read("2/29/2026", TODAY)).toBeNull();
    expect(read("Feb 29", "2027-06-01")).toBe("2028-02-29");
    expect(read("Feb 29", "2029-02-28")).toBe("2028-02-29");
    expect(read("Feb 29", "2025-01-10")).toBe("2024-02-29");
    expect(read("Feb 29", "2026-06-01")).toBeNull();
    expect(read("2/29", "2026-03-01")).toBeNull();
  });

  it("uses the device's day for a date without a year when it's given none", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 11, 25, 12));
    expect(parseTyped("Dec 28", { locale: "en-US", today: "" })).toBe(DAY);
    expect(parseTyped("Jan 5", { locale: "en-US", today: "junk" })).toBe("2027-01-05");
    expect(parseTyped("12/28/2026", { locale: "en-US", today: "" })).toBe(DAY);
  });
});

describe("the locale's order and names (AC-17, AC-20)", () => {
  it.each([
    ["1/2", "2027-01-02", "2027-02-01"],
    ["12/11", "2026-12-11", "2026-11-12"],
    ["13/1", null, "2027-01-13"],
    ["1/13", "2027-01-13", null],
    ["28/12/2026", null, "2026-12-28"],
    ["12/28/2026", "2026-12-28", null],
    ["01/02/03", "2003-01-02", "2003-02-01"],
  ])("%s is %s in American English and %s in British English", (text, american, british) => {
    expect(parseTyped(text, { locale: "en-US", today: TODAY })).toBe(american);
    expect(parseTyped(text, { locale: "en-GB", today: TODAY })).toBe(british);
  });

  it("reads British, German, French, Spanish and Japanese dates", () => {
    expect([
      ...misread("en-GB", TODAY, DAY, ["28 Dec 2026", "28/12", "28.12.26", "28 December 2026"]),
      ...misread("de-DE", TODAY, DAY, [
        "28. Dezember 2026",
        "28. Dez. 2026",
        "28.12.2026",
        "28.12.",
        "28.12",
        "28 Dez 26",
        "Montag, 28. Dezember 2026",
        "2026-12-28",
      ]),
      ...misread("de-DE", TODAY, "2026-03-05", ["5. Marz 2026", "5. MÄRZ 2026", "5 Mär 2026"]),
      ...misread("fr-FR", TODAY, DAY, [
        "28 déc. 2026",
        "28 dec 2026",
        "28 décembre 2026",
        "lundi 28 décembre 2026",
        "28\u202Fdéc.\u00A02026",
        "2026-12-28",
      ]),
      ...misread("fr-FR", TODAY, "2026-08-01", ["1 août 2026", "1 aout"]),
      ...misread("fr-FR", TODAY, "2026-07-05", ["5 juil. 2026", "5 juil", "5 juillet 2026"]),
      ...misread("fr-FR", TODAY, "2026-06-05", ["5 juin 2026"]),
      ...misread("es-ES", TODAY, DAY, [
        "28 dic 2026",
        "28 de diciembre de 2026",
        "lunes, 28 de diciembre de 2026",
        "2026-12-28",
      ]),
      ...misread("ja-JP", TODAY, DAY, [
        "2026/12/28",
        "12/28",
        "12月28日",
        "2026年12月28日",
        "２０２６年１２月２８日",
        "2026年12月28日月曜日",
        "26/12/28",
        "2026-12-28",
      ]),
    ]).toEqual([]);
  });

  it("doesn't read another language's month, or a name too short to be one month", () => {
    expect([
      ...misread("de-DE", TODAY, null, ["Dec 28", "5 Ma", "5 Ju"]),
      ...misread("fr-FR", TODAY, null, ["5 jui 2026", "5 mardi"]),
      ...misread("en-US", TODAY, null, ["Ma 5", "J 5", "Ju 5"]),
      ...misread("ja-JP", TODAY, null, ["28/12", "2026年13月1日"]),
    ]).toEqual([]);
  });

  it("takes a word that is a weekday and a month as whichever makes a date", () => {
    // Spanish's "mar" is Tuesday and March.
    expect([
      ...misread("es-ES", TODAY, "2026-03-03", ["3 mar 2026", "mar, 3 mar 2026", "mar 3 26"]),
      ...misread("es-ES", TODAY, "2027-03-03", ["mar 3", "3 mar"]),
      ...misread("es-ES", TODAY, "2026-05-05", ["mar, 5 may 2026"]),
      ...misread("es-ES", TODAY, "2026-05-03", ["mar, 3/5/2026", "martes 3/5/2026"]),
      // Numbers joined into a date of their own are one: the word is then the weekday.
      ...misread("es-ES", "2026-12-25", "2026-12-31", ["mar 31/12", "mar, 31/12"]),
      ...misread("es-ES", "2026-12-25", "2026-11-12", ["mar 12/11", "martes 12/11"]),
      ...misread("es-ES", "2026-12-25", "2012-03-05", ["5 mar 12"]),
      ...misread("es-ES", "2026-12-25", "2026-03-03", ["mar 3/26"]),
      ...misread("fr-FR", TODAY, "2026-03-05", ["5 mars 2026", "mar. 5 mars 2026"]),
      ...misread("fr-FR", TODAY, "2026-05-05", ["mardi 5 mai 2026"]),
    ]).toEqual([]);
  });

  it("reads a capital that has no dot in Turkish, and Swedish's day before month", () => {
    expect([
      ...misread("tr-TR", TODAY, DAY, ["28 ARALIK 2026", "28 Aralık 2026", "28 aralik 2026"]),
      ...misread("sv-SE", TODAY, DAY, ["28/12", "28/12/2026", "2026-12-28"]),
      ...misread("sv-SE", TODAY, null, ["12/28", "12/28/2026"]),
      // Its `/` joins a day and month only, so a short year after them is still the year.
      ...misread("sv-SE", TODAY, DAY, ["28/12/26", "26-12-28"]),
    ]).toEqual([]);
  });

  it("reads a year-first date as year, month, day even where the locale's order is another", () => {
    // Kyrgyz writes year, day, month.
    expect([
      ...misread("ky-KG", TODAY, "2026-12-11", ["2026-12-11"]),
      ...misread("ky-KG", TODAY, DAY, ["2026-12-28", exampleDate("ky-KG")]),
    ]).toEqual([]);
  });

  it("takes a word after the last number as no label for the numbers", () => {
    // Hong Kong writes 11/12/2026 day first, and 2026年12月11日 year first.
    expect([
      ...misread("zh-HK", TODAY, "2026-12-11", [
        "11/12/2026",
        "11/12/2026星期五",
        "11/12/2026 星期五",
        "2026年12月11日",
        "2026年12月11日星期五",
      ]),
    ]).toEqual([]);
  });

  it("reads 2026-12-28 in every locale", () => {
    const locales = [...LOCALES, "sv-SE", "tr-TR", "ar-EG", "ko-KR", "zh-CN", "pt-BR", "ru-RU"];
    expect(
      locales.filter((locale) => parseTyped("2026-12-28", { locale, today: TODAY }) !== DAY),
    ).toEqual([]);
  });
});

describe("text that isn't a real date (AC-18)", () => {
  it("reads none of these as a date", () => {
    expect(
      misread("en-US", TODAY, null, [
        "13/45",
        "Feb 30",
        "2/30",
        "2 / 30",
        "2/30/",
        "0/5",
        "5/0",
        "hello",
        "today",
        "12/28/2026 x",
        "12/28/2026 5",
        "12/28/2026!",
        "12#28",
        "Dec",
        "Dec 2026",
        "28",
        "2026",
        "2",
        "2/",
        "//",
        "12/",
        "Dec 0",
        "Dec 32",
        "Dec 028",
        "Dec 28th",
        "Dec Jan 5",
        "20261228",
        "12/028",
        "001/02/2026",
        "12:28",
        "+12/28",
        "(12/28/2026)",
        "2026-12-28T00:00",
        "Dec 28 '26",
        "Sunday",
        "Mon 28",
        "😀",
        "12/28 😀",
        "\uD83D",
        "\u0000",
        "x".repeat(81),
        "1".repeat(80),
        "a.".repeat(40),
        "x".repeat(5000),
      ]),
    ).toEqual([]);
  });

  it("reads only years 1000 to 9999", () => {
    expect(
      misread("en-US", TODAY, null, [
        "12/28/999",
        "12/28/0999",
        "0999-12-28",
        "12/28/10000",
        "12/28/6",
        "2/3/2",
        "2/3/202",
        "1/2/3",
      ]),
    ).toEqual([]);
  });

  it("2/30 typed key by key is a date only at 2/3", () => {
    expect(["2", "2/", "2/3", "2/30"].map((text) => read(text, TODAY))).toEqual([
      null,
      null,
      "2027-02-03",
      null,
    ]);
  });

  it("never throws, and reads a locale the browser doesn't know as American English", () => {
    expect([
      ...misread("not a locale", TODAY, DAY, ["12/28/2026", "Dec 28"]),
      ...misread("en_US", TODAY, DAY, ["12/28/2026", "Dec 28"]),
    ]).toEqual([]);
  });
});

describe("the example a message gives (AC-18, AC-20)", () => {
  it.each([
    ["en-US", "12/28/2026"],
    ["en-GB", "28/12/2026"],
    ["de-DE", "28.12.2026"],
    ["fr-FR", "28/12/2026"],
    ["es-ES", "28/12/2026"],
    ["ja-JP", "2026/12/28"],
  ])("in %s is %s, which reads back", (locale, example) => {
    expect(exampleDate(locale)).toBe(example);
    expect(parseTyped(example, { locale, today: "" })).toBe(DAY);
  });

  it("reads back in other scripts and orders too", () => {
    const locales = [
      "ar-EG",
      "fa-IR",
      "he-IL",
      "th-TH",
      "hi-IN",
      "ru-RU",
      "ko-KR",
      "hu-HU",
      "tr-TR",
    ];
    expect(
      locales.filter((locale) => parseTyped(exampleDate(locale), { locale, today: "" }) !== DAY),
    ).toEqual([]);
  });
});
