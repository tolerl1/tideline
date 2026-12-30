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

/** Each locale asked for, and the one its dates are written in. */
const locales = new Map<string, string>();

/** The locale, or English for one that isn't written as a language tag, such as "en_US". */
function localeOf(locale: string): string {
  let found = locales.get(locale);
  if (found === undefined) {
    try {
      Intl.getCanonicalLocales(locale);
      found = locale;
    } catch {
      found = "en-US";
    }
    locales.set(locale, found);
  }
  return found;
}

/** The formats a locale's names come from. Making one is slow, so each is kept. */
const formats = new Map<string, Intl.DateTimeFormat>();

function format(locale: string, options: Intl.DateTimeFormatOptions): Intl.DateTimeFormat {
  const key = `${locale}\u0000${JSON.stringify(options)}`;
  let made = formats.get(key);
  if (made === undefined) {
    // The moments are UTC days, so the names are asked for in UTC too. And the days are this calendar's,
    // whichever one the locale would use by itself (Thai's years, Persian's months).
    made = new Intl.DateTimeFormat(localeOf(locale), {
      ...options,
      timeZone: "UTC",
      calendar: "gregory",
    });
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

/** A day's short date without its year, for a day in the current one: "Dec 28". */
export function shortDay(locale: string, text: string): string {
  return format(locale, { month: "short", day: "numeric" }).format(moment(text));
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
  const english = /^en\b/i.test(localeOf(locale));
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

/** A date part whose place in a typed date depends on the locale. */
type Part = "year" | "month" | "day";

/** A run of digits in typed text: its value, and how many digits it was typed with. */
interface TypedNumber {
  value: number;
  size: number;
}

/** What a locale's typed dates are read with. */
interface Reading {
  /** The locale's own digits (Arabic's, Persian's), each with its plain one. */
  digits: Map<string, string>;
  /**
   * Month names, folded, each with its month. A name of several words has each word here, and 0 marks
   * a word that several months share (Catalan's "de gen.", Irish's "Meán Fómhair").
   */
  months: Map<string, number>;
  /** Words to pass over: weekday names, and the words the locale puts in a date ("de", "年"). */
  ignored: Set<string>;
  /** The characters that may stand between parts. */
  separators: Set<string>;
  /** The parts' order in a date of numbers, such as 12/28/2026. */
  order: Part[];
  /**
   * Whether the month comes before the day without a year, as in 12/28. Swedish writes 2026-12-28
   * but 28/12, so the order with a year doesn't say.
   */
  monthFirst: boolean;
  /**
   * The parts' order where a word follows a number, as in "12月28日": the short date's own order where
   * its month is a number, which isn't always the order of a date of numbers (28/12/2026 in Hong Kong).
   */
  labelled: Part[];
  /** Whether the year comes before the day beside a month's name, as in "2026年12月28日". */
  yearBeforeDay: boolean;
  /**
   * What stands between the numbers of a month and day but not in a whole date of numbers: Swedish's
   * `/`, in 28/12 beside 2026-12-28. Numbers joined by one are a day and month, whatever follows.
   */
  pairOnly: Set<string>;
}

/**
 * Marks nobody sees: the ones that set a text's direction, which Arabic and Hebrew dates carry between
 * their parts and which come along with copied text, the joiners inside some scripts' words
 * (Malayalam's months), soft hyphens and spaces without a width.
 */
const UNSEEN = /[\u00AD\u061C\u200B-\u200F\u202A-\u202E\u2060\u2066-\u2069\uFEFF]/g;

/** The dashes a keyboard or a copied text has in place of a hyphen. */
const DASHES = /[\u2010-\u2015\u2212]/g;

/** A word, which may have periods inside, as Thai's short months do ("ธ.ค."). */
const WORD = /[\p{L}\p{M}]+(?:\.[\p{L}\p{M}]+)*/gu;

/** A number, a word or any other character. */
const TOKEN = /([0-9]+)|([\p{L}\p{M}]+(?:\.[\p{L}\p{M}]+)*)|([\s\S])/gu;

/** The longest text read as a date: longer than any locale's full date. */
const LONGEST = 80;

/** Year, month, day: the order of 2026-12-28, read in every locale. */
const YEAR_FIRST: Part[] = ["year", "month", "day"];

/**
 * Text as it's compared: full-width forms as plain ones, lower case, and without accents, so "DEC",
 * "déc" and "dec" are one word. Turkish's dotless ı is an i, since "ARALIK" in lower case has one.
 */
function fold(text: string): string {
  return text
    .replace(UNSEEN, "")
    .normalize("NFKC")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036F]/g, "")
    .replace(/\u0131/g, "i")
    .replace(DASHES, "-");
}

/** A word's letters only: "déc." and "ธ.ค." without their periods. */
const lettersOf = (word: string): string => word.replace(/[^\p{L}\p{M}]/gu, "");

/** Each locale's reading. Making one takes a few milliseconds, so each is kept. */
const readings = new Map<string, Reading>();

const NUMBERS: Intl.DateTimeFormatOptions = { month: "numeric", day: "numeric", year: "numeric" };
const SHORT: Intl.DateTimeFormatOptions = { month: "short", day: "numeric", year: "numeric" };

/** The shapes a locale writes a date in. Their names, words and marks are what typed text is read with. */
const SHAPES: Intl.DateTimeFormatOptions[] = [
  NUMBERS,
  SHORT,
  { month: "long", day: "numeric", year: "numeric" },
  { weekday: "long", month: "long", day: "numeric", year: "numeric" },
  { weekday: "short", month: "short", day: "numeric", year: "numeric" },
  { month: "numeric", day: "numeric" },
  { month: "long" },
  { month: "short" },
  { weekday: "long" },
  { weekday: "short" },
];

function isPart(type: string): type is Part {
  return type === "year" || type === "month" || type === "day";
}

/** The year, month and day of a written date, in the order they're written in. */
function types(parts: Intl.DateTimeFormatPart[]): Part[] {
  return parts.map((part) => part.type).filter(isPart);
}

function read(locale: string): Reading {
  const reading: Reading = {
    digits: new Map(),
    months: new Map(),
    ignored: new Set(),
    separators: new Set(["/", "-", ".", ","]),
    order: [],
    monthFirst: false,
    labelled: [],
    yearBeforeDay: false,
    pairOnly: new Set(),
  };
  // The digits Arabic and Persian are written with, whichever locale is asked for.
  for (const zero of [0x0660, 0x06f0]) {
    for (let digit = 0; digit < 10; digit += 1) {
      reading.digits.set(String.fromCodePoint(zero + digit), String(digit));
    }
  }
  // The locale's own, where its ten digits are all the number is written with.
  const own = Array.from(new Intl.NumberFormat(locale, { useGrouping: false }).format(1234567890));
  if (own.length === 10) {
    own.forEach((digit, place) => {
      reading.digits.set(digit, "1234567890".charAt(place));
    });
  }

  /** Takes the words and marks of one part of a written date. */
  const take = (type: string, value: string, month: number): void => {
    const folded = fold(value);
    if (type === "month" && !/\p{Nd}/u.test(folded)) {
      for (const word of folded.match(WORD) ?? []) {
        const name = lettersOf(word);
        const before = reading.months.get(name);
        reading.months.set(name, before === undefined || before === month ? month : 0);
      }
    } else if (type === "month" || type === "weekday" || type === "literal") {
      // A month written as a number with a word ("12月", "thg 12") is read as a number.
      for (const word of folded.match(/[\p{L}\p{M}]+/gu) ?? []) {
        reading.ignored.add(word);
      }
    }
    for (const character of folded) {
      if (!/[\p{L}\p{M}\p{Nd}\s]/u.test(character)) {
        reading.separators.add(character);
      }
    }
  };

  // The 15th of each month of 2023, and then a week of days for the weekdays' names.
  const samples = Array.from({ length: 19 }, (_each, index) =>
    index < 12 ? dayText(2023, index + 1, 15) : dayText(2023, 12, index + 4),
  );
  for (const sample of samples) {
    const month = Number(sample.slice(5, 7));
    for (const shape of SHAPES) {
      for (const part of format(locale, shape).formatToParts(moment(sample))) {
        take(part.type, part.value, month);
      }
    }
  }

  const written = (shape: Intl.DateTimeFormatOptions): Intl.DateTimeFormatPart[] =>
    format(locale, shape).formatToParts(moment("2023-12-15"));
  reading.order = types(written(NUMBERS));
  const pair = types(written({ month: "numeric", day: "numeric" }));
  reading.monthFirst = pair.indexOf("month") < pair.indexOf("day");
  const whole = new Set(between(written(NUMBERS)));
  reading.pairOnly = new Set(
    between(written({ month: "numeric", day: "numeric" })).filter((mark) => !whole.has(mark)),
  );
  const short = written(SHORT);
  const named = types(short);
  reading.yearBeforeDay = named.indexOf("year") < named.indexOf("day");
  reading.labelled = short.some((part) => part.type === "month" && /\p{Nd}/u.test(part.value))
    ? named
    : reading.order;
  return reading;
}

/** The characters a format puts between its parts. */
function between(parts: Intl.DateTimeFormatPart[]): string[] {
  return parts.flatMap((part) => (part.type === "literal" ? Array.from(part.value.trim()) : []));
}

/** A locale's reading, or English's for a locale the browser doesn't know how to name. */
function readingOf(locale: string): Reading {
  let reading = readings.get(locale);
  if (reading === undefined) {
    try {
      reading = read(locale);
    } catch {
      reading = read("en-US");
    }
    readings.set(locale, reading);
  }
  return reading;
}

/** What typed words say: the months they name, and the months named by words that are also a weekday. */
interface Named {
  months: Set<number>;
  either: Set<number>;
}

/** Takes one known word. Returns whether it was one. */
function known(reading: Reading, name: string, named: Named): boolean {
  const month = reading.months.get(name);
  const ignored = reading.ignored.has(name);
  if (month !== undefined && month !== 0) {
    (ignored ? named.either : named.months).add(month);
  }
  return month !== undefined || ignored;
}

/** The month a word starts the name of, from three letters and when it's one month only, or 0. */
function monthStarting(reading: Reading, word: string): number {
  let found = 0;
  for (const [name, month] of reading.months) {
    if (word.length >= 3 && month !== 0 && name.startsWith(word)) {
      if (found !== 0 && found !== month) {
        return 0;
      }
      found = month;
    }
  }
  return found;
}

/**
 * Takes a typed word: a month's name or the start of one, a weekday, one of the locale's own words, or
 * several of these written as one, as "日月曜日" is in Japanese and "בינו" in Hebrew.
 *
 * @returns Whether the word was read.
 */
function takeWord(reading: Reading, word: string, named: Named): boolean {
  if (known(reading, word, named)) {
    return true;
  }
  const month = monthStarting(reading, word);
  if (month !== 0) {
    named.months.add(month);
    return true;
  }
  // The longest known word at each place.
  let start = 0;
  while (start < word.length) {
    let end = word.length;
    while (end > start && !known(reading, word.slice(start, end), named)) {
      end -= 1;
    }
    if (end === start) {
      return false;
    }
    start = end;
  }
  return true;
}

/** A typed year: four digits from 1000, or two for 2000 to 2099 (D-572). */
function yearTyped(number: TypedNumber): number | null {
  if (number.size === 2) {
    return 2000 + number.value;
  }
  return number.size === 4 && number.value >= 1000 ? number.value : null;
}

/** A real day from year 1000 to 9999, or `null`. A day or month is typed with one or two digits. */
function realDay(year: number | null, month: number, day: TypedNumber | undefined): string | null {
  if (year === null || year < 1000 || year > 9999 || month < 1 || month > 12) {
    return null;
  }
  if (day === undefined || day.size > 2 || day.value < 1 || day.value > daysInMonth(year, month)) {
    return null;
  }
  return dayText(year, month, day.value);
}

/**
 * A date typed without a year: the nearest to today of last year's, this year's and next year's
 * (D-572), and the later of two equally near. February 29 is only in the years that have one.
 */
function nearestDay(month: number, day: TypedNumber | undefined, today: string): string | null {
  // Only a handler asks, so the device's own day is safe to read where the app's isn't known yet.
  const from = partsOf(today) ?? partsOf(deviceToday());
  if (from === null) {
    return null;
  }
  const start = utc(from.year, from.month, from.day).getTime();
  let nearest: string | null = null;
  let gap = Number.POSITIVE_INFINITY;
  for (const year of [from.year - 1, from.year, from.year + 1]) {
    const found = realDay(year, month, day);
    if (found !== null) {
      const distance = Math.abs(moment(found).getTime() - start);
      if (distance <= gap) {
        nearest = found;
        gap = distance;
      }
    }
  }
  return nearest;
}

/** Three numbers as a date, in one order. */
function inOrder(order: Part[], numbers: TypedNumber[]): string | null {
  const year = numbers[order.indexOf("year")];
  const month = numbers[order.indexOf("month")];
  if (year === undefined || month === undefined || month.size > 2) {
    return null;
  }
  return realDay(yearTyped(year), month.value, numbers[order.indexOf("day")]);
}

/**
 * The numbers of a date written with numbers only.
 *
 * @param order - The order of three numbers.
 * @param monthFirst - The order of two.
 * @param pairMark - Whether they're joined as the locale joins a day and month only (28/12/26).
 */
function numbersRead(
  order: Part[],
  monthFirst: boolean,
  numbers: TypedNumber[],
  today: string,
  pairMark = false,
): string | null {
  const [first, second, third] = numbers;
  if (first === undefined || second === undefined || numbers.length > 3) {
    return null;
  }
  if (third === undefined) {
    const [month, day] = monthFirst ? [first, second] : [second, first];
    return month.size > 2 ? null : nearestDay(month.value, day, today);
  }
  if (first.size === 4) {
    // 2026-12-28 in every locale, then the locale's own order where that isn't a date (Kyrgyz's is
    // year, day, month).
    const own = order[0] === "year" ? inOrder(order, numbers) : null;
    return inOrder(YEAR_FIRST, numbers) ?? own;
  }
  if (order[0] === "year" && (third.size === 4 || pairMark)) {
    // A year-first locale's month and day, with the year typed last.
    return inOrder(monthFirst ? ["month", "day", "year"] : ["day", "month", "year"], numbers);
  }
  return inOrder(order, numbers);
}

/** One or two numbers beside a month's name. */
function nameRead(
  reading: Reading,
  month: number,
  numbers: TypedNumber[],
  today: string,
): string | null {
  const [first, second] = numbers;
  if (first === undefined || numbers.length > 2) {
    return null;
  }
  if (second === undefined) {
    return nearestDay(month, first, today);
  }
  // Four digits are the year wherever they are. Otherwise the locale's order says which is the day.
  const yearFirst = first.size === 4 || (second.size !== 4 && reading.yearBeforeDay);
  const [year, day] = yearFirst ? [first, second] : [second, first];
  return realDay(yearTyped(year), month, day);
}

/**
 * Reads a date as someone types it (AC-16 to AC-18): numbers in the locale's order with `/`, `-`, `.`
 * or spaces between them, `2026-12-28` in any locale, or a month's name in the locale's language, long
 * or short, before or after the day. Never throws.
 *
 * @param text - The typed text.
 * @param options - `locale` for the order and the names, and `today` (`YYYY-MM-DD`) for a date
 *   without a year, which is the nearest one to it; the device's own day when it isn't a day.
 * @returns `YYYY-MM-DD`, `""` for no text, or `null` for text that isn't a real date from year 1000
 *   to 9999.
 */
export function parseTyped(
  text: string,
  options: { locale: string; today: string },
): string | null {
  const typed = text.trim();
  if (typed === "") {
    return "";
  }
  if (typed.length > LONGEST) {
    return null;
  }
  const reading = readingOf(options.locale);
  const folded = fold(typed).replace(/\p{Nd}/gu, (digit) => reading.digits.get(digit) ?? digit);
  const numbers: TypedNumber[] = [];
  const words: Named = { months: new Set(), either: new Set() };
  // How many numbers came before each word that follows one directly, as "月" does in "12月".
  const follows: number[] = [];
  // The marks that join two numbers with nothing else between them, as "/" does in 3/5.
  const joins = new Set<string>();
  let afterNumber = false;
  let mark: string | null = null;
  for (const [, digits, word, other] of folded.matchAll(TOKEN)) {
    if (digits !== undefined) {
      if (mark !== null) {
        joins.add(mark);
      }
      numbers.push({ value: Number(digits), size: digits.length });
    } else if (word !== undefined) {
      if (afterNumber) {
        follows.push(numbers.length);
      }
      if (!takeWord(reading, lettersOf(word), words)) {
        return null;
      }
    } else if (other !== undefined && !/\s/u.test(other) && !reading.separators.has(other)) {
      return null;
    }
    mark = other !== undefined && !/\s/u.test(other) && afterNumber ? other : null;
    afterNumber = digits !== undefined;
  }
  // A word after the last number only (a weekday after 11/12/2026) labels nothing.
  const labelled = follows.some((count) => count < numbers.length);
  // Spanish's "mar" is both Tuesday and March: it's the month only where no other word is one, and
  // where the numbers beside it make a date with it ("mar 3", but not "mar, 3/5/2026").
  const sure = words.months.size > 0;
  const named = [...(sure ? words.months : words.either)];
  const [month] = named;
  if (sure && named.length > 1) {
    return null;
  }
  const withName =
    month !== undefined && named.length === 1
      ? nameRead(reading, month, numbers, options.today)
      : null;
  if (sure) {
    return withName;
  }
  const order = labelled ? reading.labelled : reading.order;
  const monthFirst = labelled ? order.indexOf("month") < order.indexOf("day") : reading.monthFirst;
  const pairMark = [...joins].some((each) => reading.pairOnly.has(each));
  const plain = numbersRead(order, monthFirst, numbers, options.today, pairMark);
  // Numbers joined into a date of their own ("mar 31/12") are one, and the word is the weekday.
  return joins.size > 0 ? (plain ?? withName) : (withName ?? plain);
}

/**
 * A day in numbers, in the locale's order: "12/28/2026", or "28/12/2026" in British English.
 * `parseTyped` reads it back.
 */
export function numericDate(locale: string, text: string): string {
  return format(locale, NUMBERS).format(moment(text));
}

/** The date a message gives as an example: December 28, whose day can't be taken for a month. */
export function exampleDate(locale: string): string {
  return numericDate(locale, "2026-12-28");
}
