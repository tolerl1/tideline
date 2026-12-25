// Calendar days as plain `YYYY-MM-DD` text (D-563). The math counts whole days from year, month and
// day numbers in UTC, and never asks for a local midnight: in some time zones one is skipped when
// the clocks change, which would move a day.

/** The length of a day in milliseconds, in UTC, where every day is this long. */
const DAY = 86_400_000;

const two = (value: number): string => String(value).padStart(2, "0");

/**
 * A day's text from its numbers.
 *
 * @param year - The full year.
 * @param month - 1 for January to 12.
 * @param day - The day of the month.
 * @returns `YYYY-MM-DD`.
 */
export function dayText(year: number, month: number, day: number): string {
  return `${String(year).padStart(4, "0")}-${two(month)}-${two(day)}`;
}

/** How many days a month has. `month` is 1 to 12. */
export function daysInMonth(year: number, month: number): number {
  const leap = (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
  return month === 2 ? (leap ? 29 : 28) : [4, 6, 9, 11].includes(month) ? 30 : 31;
}

/**
 * Reads a day's numbers.
 *
 * @param text - `YYYY-MM-DD`.
 * @returns The numbers, or `null` when the text isn't a real day from year 1 to 9999.
 */
export function partsOf(text: string): { year: number; month: number; day: number } | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text);
  if (match === null) {
    return null;
  }
  const [year, month, day] = [Number(match[1]), Number(match[2]), Number(match[3])];
  if (year < 1 || month < 1 || month > 12 || day < 1 || day > daysInMonth(year, month)) {
    return null;
  }
  return { year, month, day };
}

/** Whether text is a real day. */
export const isDay = (text: string | undefined): text is string =>
  text !== undefined && partsOf(text) !== null;

/** A day as a UTC moment. Years below 100 need `setUTCFullYear`: `Date.UTC` reads them as 19xx. */
function utc(year: number, month: number, day: number): Date {
  const date = new Date(0);
  date.setUTCFullYear(year, month - 1, day);
  return date;
}

/** A real day's UTC moment. */
function moment(text: string): Date {
  const parts = partsOf(text);
  if (parts === null) {
    throw new Error(`not a day: ${text}`);
  }
  return utc(parts.year, parts.month, parts.day);
}

/** A UTC moment's day, held inside years 1 to 9999. */
function textOf(date: Date): string {
  const year = date.getUTCFullYear();
  if (year < 1) {
    return "0001-01-01";
  }
  if (year > 9999) {
    return "9999-12-31";
  }
  return dayText(year, date.getUTCMonth() + 1, date.getUTCDate());
}

/**
 * The day a number of days later, or earlier for a negative number.
 *
 * @returns `YYYY-MM-DD`, never outside years 1 to 9999.
 */
export function addDays(text: string, count: number): string {
  return textOf(new Date(moment(text).getTime() + count * DAY));
}

/**
 * The same day a number of months later or earlier, or that month's last day when it's shorter.
 *
 * @returns `YYYY-MM-DD`, never outside years 1 to 9999.
 */
export function addMonths(text: string, count: number): string {
  const parts = partsOf(text);
  if (parts === null) {
    throw new Error(`not a day: ${text}`);
  }
  const months = parts.year * 12 + (parts.month - 1) + count;
  const year = Math.floor(months / 12);
  const month = months - year * 12 + 1;
  if (year < 1) {
    return "0001-01-01";
  }
  if (year > 9999) {
    return "9999-12-31";
  }
  return dayText(year, month, Math.min(parts.day, daysInMonth(year, month)));
}

/** A day's place in the week: 0 for Sunday to 6. */
export function weekdayOf(text: string): number {
  return moment(text).getUTCDay();
}

/** The first and last days of a day's month. */
export function monthEnds(text: string): { first: string; last: string } {
  const parts = partsOf(text);
  if (parts === null) {
    throw new Error(`not a day: ${text}`);
  }
  return {
    first: dayText(parts.year, parts.month, 1),
    last: dayText(parts.year, parts.month, daysInMonth(parts.year, parts.month)),
  };
}

/**
 * The weeks a month's days fall in, each seven days long, with the neighboring months' days that
 * fill the first and last: four, five or six weeks, as the month needs. A place before year 1 or after
 * year 9999 is `""`.
 *
 * @param text - Any day of the month.
 * @param weekStartsOn - The first column's day: 0 for Sunday to 6.
 * @returns The weeks, in order.
 */
export function weeksOf(text: string, weekStartsOn: number): string[][] {
  const { first, last } = monthEnds(text);
  const lead = (weekdayOf(first) - weekStartsOn + 7) % 7;
  const count = Math.ceil((lead + Number(last.slice(8))) / 7);
  // Counted from the first, which is always a day there is: the days before year 1 and after 9999 aren't.
  return Array.from({ length: count }, (_week, week) =>
    Array.from({ length: 7 }, (_day, day) => {
      const date = new Date(moment(first).getTime() + (week * 7 + day - lead) * DAY);
      const year = date.getUTCFullYear();
      return year < 1 || year > 9999 ? "" : textOf(date);
    }),
  );
}

/**
 * A day held between the earliest and latest allowed ones. Texts of the same shape sort as days do.
 *
 * @returns The day itself, or the nearest allowed one.
 */
export function clampDay(text: string, min: string | undefined, max: string | undefined): string {
  if (isDay(min) && text < min) {
    return min;
  }
  if (isDay(max) && text > max) {
    return max;
  }
  return text;
}

/** Whether a day is from `min` to `max`, where they're set. */
export function isAllowed(text: string, min: string | undefined, max: string | undefined): boolean {
  return clampDay(text, min, max) === text;
}

/**
 * The device's own day, from its clock and time zone. It reads the clock's date parts, so it needs no
 * midnight either.
 *
 * @returns `YYYY-MM-DD`.
 */
export function deviceToday(): string {
  const now = new Date();
  return dayText(now.getFullYear(), now.getMonth() + 1, now.getDate());
}

/** The formats a locale's names come from. Making one is slow, so each is kept. */
const formats = new Map<string, Intl.DateTimeFormat>();

function format(locale: string, options: Intl.DateTimeFormatOptions): Intl.DateTimeFormat {
  const key = `${locale}\u0000${JSON.stringify(options)}`;
  let made = formats.get(key);
  if (made === undefined) {
    // The moments are UTC days, so the names are asked for in UTC too. And the days are this calendar's,
    // whichever one the locale would use by itself (Thai's years, Persian's months).
    made = new Intl.DateTimeFormat(locale, { ...options, timeZone: "UTC", calendar: "gregory" });
    formats.set(key, made);
  }
  return made;
}

/** A month's title, such as "December 2026". */
export function monthTitle(locale: string, text: string): string {
  return format(locale, { month: "long", year: "numeric" }).format(moment(text));
}

/** A day's full date, as a screen reader says it: "Monday, December 28, 2026". */
export function fullDate(locale: string, text: string): string {
  return format(locale, {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  }).format(moment(text));
}

/** A day's short date, as a field shows it: "Dec 28, 2026". */
export function shortDate(locale: string, text: string): string {
  return format(locale, { month: "short", day: "numeric", year: "numeric" }).format(moment(text));
}

/**
 * The seven column headings, from the week's first day.
 *
 * @returns Each day's short name, such as "Su" in English or "lun" in French, and its full name.
 */
export function weekdayNames(
  locale: string,
  weekStartsOn: number,
): { short: string; long: string }[] {
  // 2023-01-01 was a Sunday.
  const sunday = "2023-01-01";
  // English's three letters don't fit a 28px column beside their neighbors as well as its two do.
  const english = /^en\b/i.test(locale);
  return Array.from({ length: 7 }, (_each, index) => {
    const day = moment(addDays(sunday, (weekStartsOn + index) % 7));
    const short = format(locale, { weekday: "short" }).format(day).replace(/\.$/, "");
    // Where the short name is the whole word (Arabic), the narrow one fits the column.
    const fits = short.length > 4 ? format(locale, { weekday: "narrow" }).format(day) : short;
    return {
      short: english ? short.slice(0, 2) : fits,
      long: format(locale, { weekday: "long" }).format(day),
    };
  });
}
