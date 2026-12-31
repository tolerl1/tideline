import {
  createContext,
  use,
  useEffect,
  useId,
  useRef,
  useState,
  useSyncExternalStore,
  type ComponentPropsWithRef,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import { withClass } from "../class-name.js";
import { moveFocus, useLastInput } from "../focus.js";
import { mergeDefaults } from "../merge-defaults.js";
import { Icon } from "../icon/Icon.js";
import {
  addDays,
  addMonths,
  clampDay,
  deviceToday,
  fullDate,
  isAllowed,
  isDay,
  monthEnds,
  monthTitle,
  weekdayNames,
  weekdayOf,
  weeksOf,
} from "./days.js";

/** The calendar's words, in English unless the app passes its own. */
export interface CalendarText {
  /** The name of the arrow that goes back a month. */
  previousMonth: string;
  /** The name of the arrow that goes on a month. */
  nextMonth: string;
  /** The button that takes the chosen day away. */
  clear: string;
  /** The button that picks today. */
  today: string;
  /** What a screen reader hears after today's date, such as "Thursday, December 24, 2026, today". */
  isToday: string;
  /** What a screen reader hears after a day between `rangeStart` and `rangeEnd`. */
  inRange: string;
}

/** The calendar's English words. */
export const CALENDAR_TEXT: CalendarText = {
  previousMonth: "Previous month",
  nextMonth: "Next month",
  clear: "Clear",
  today: "Today",
  isToday: "today",
  inRange: "in range",
};

/** Props for `Calendar`. Every native `<div>` prop is accepted too. */
export interface CalendarProps extends Omit<
  ComponentPropsWithRef<"div">,
  "onChange" | "defaultValue" | "children"
> {
  /** The chosen day as `YYYY-MM-DD`, or `""` for none, when the app keeps it. */
  value?: string | undefined;
  /** The day chosen at first, when the calendar keeps it. */
  defaultValue?: string | undefined;
  /** Called with the day that was picked, as `YYYY-MM-DD`, or with `""` by Clear. */
  onChange?: ((value: string) => void) | undefined;
  /** The earliest day that can be picked, as `YYYY-MM-DD`. */
  min?: string | undefined;
  /** The latest day that can be picked. */
  max?: string | undefined;
  /** The first day of a range to shade. It only shows the range: picking still reports one day. */
  rangeStart?: string | undefined;
  /** The last day of the range. */
  rangeEnd?: string | undefined;
  /** A day in the month to show first when no day is chosen. Today's month unless set. */
  defaultMonth?: string | undefined;
  /**
   * The day marked as today, and picked by Today. The device's own day unless set. Set it on a page a
   * server draws, which can't know the device's day.
   */
  today?: string | undefined;
  /** The first column's day: `0` for Sunday (the default) to `6` for Saturday. */
  weekStartsOn?: 0 | 1 | 2 | 3 | 4 | 5 | 6 | undefined;
  /** The language of month and weekday names, such as `"en-GB"`. `"en-US"` unless set. */
  locale?: string | undefined;
  /** Any of the calendar's words, in place of the English ones. */
  text?: Partial<CalendarText> | undefined;
}

/**
 * A day whose month to show, from a date field around the calendar: its text as it's typed, which is no
 * chosen day yet. `""` asks for nothing.
 */
export const CalendarMonthContext = createContext("");

/** The month a server shows when it knows no day: hidden until the device's own day is known. */
const UNKNOWN = "2000-01-01";

/** The device's day never changes what's drawn by itself: a new draw reads it again. */
const never = (): (() => void) => () => undefined;
const noDay = (): string => "";

/**
 * A month of days to pick one from, with arrows to change month and Clear and Today below.
 *
 * @param props - See `CalendarProps`.
 * @returns The calendar.
 */
export function Calendar({
  value: given,
  defaultValue,
  onChange,
  min,
  max,
  rangeStart,
  rangeEnd,
  defaultMonth,
  today: givenToday,
  weekStartsOn = 0,
  locale = "en-US",
  text: ownText,
  className,
  ...rest
}: CalendarProps): ReactNode {
  const text = mergeDefaults(CALENDAR_TEXT, ownText);
  const titleId = useId();
  const grid = useRef<HTMLDivElement>(null);
  /** Set by a key or a press that moves the day with the keyboard's place: focus follows it. */
  const follow = useRef(false);
  useLastInput();

  // A server can't know the device's day: it gets "", and the browser's first draw the real one (D-573).
  const deviceDay = useSyncExternalStore(never, deviceToday, noDay);
  const today = isDay(givenToday) ? givenToday : deviceDay;

  const [own, setOwn] = useState(isDay(defaultValue) ? defaultValue : "");
  const value = given === undefined ? own : isDay(given) ? given : "";
  const start = isDay(defaultMonth) ? defaultMonth : today;
  /** The day the keyboard is on, once a key, an arrow or a pick has said; the month shown is its month. */
  const asked = use(CalendarMonthContext);
  const [moved, setMoved] = useState<string | null>(isDay(asked) ? asked : null);
  const hold = (day: string): string => clampDay(day, min, max);
  const cursor = hold(moved ?? (value || start || UNKNOWN));
  const pending = moved === null && value === "" && start === "";

  // A new value shows its month, whoever set it. Taking it away leaves the month where it was.
  const [seen, setSeen] = useState(value);
  if (seen !== value) {
    setSeen(value);
    // Emptied by the app: the month that was showing stays, not today's.
    setMoved(value === "" ? hold(moved ?? (seen || start || UNKNOWN)) : null);
  }

  // A field's typed text shows its month, and the keyboard's place goes there with it.
  const [seenAsked, setSeenAsked] = useState(asked);
  if (seenAsked !== asked) {
    setSeenAsked(asked);
    if (isDay(asked)) {
      setMoved(hold(asked));
    }
  }

  useEffect(() => {
    if (follow.current) {
      follow.current = false;
      moveFocus(grid.current?.querySelector<HTMLElement>('[tabindex="0"]'));
    }
  });

  const { first, last } = monthEnds(cursor);

  const pick = (day: string): void => {
    if (given === undefined) {
      setOwn(day);
    }
    // An app that sets the value may refuse the pick: only its answer shows another month.
    // The day it already has is no question: its month shows at once.
    const stays =
      day === "" || (given !== undefined && day !== value && (day < first || day > last));
    setMoved(stays ? cursor : day);
    onChange?.(day);
  };

  const earlier = addMonths(cursor, -1);
  const later = addMonths(cursor, 1);
  // At the first and last months there are, a month's step goes nowhere.
  const noEarlier = earlier >= first || (isDay(min) && monthEnds(earlier).last < min);
  const noLater = later <= last || (isDay(max) && monthEnds(later).first > max);

  /** Shows another month, keeping the day where that month has it. */
  const turn = (count: number, focusDay: boolean): void => {
    const next = hold(addMonths(cursor, count));
    const { first: nextFirst, last: nextLast } = monthEnds(next);
    // An arrow that's about to be switched off can't keep focus: the day takes it.
    const ends =
      (count < 0 && isDay(min) && addDays(nextFirst, -1) < min) ||
      (count > 0 && isDay(max) && addDays(nextLast, 1) > max);
    follow.current = focusDay || ends;
    setMoved(next);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>): void => {
    if (event.altKey || event.ctrlKey || event.metaKey) {
      return;
    }
    const forward = getComputedStyle(event.currentTarget).direction === "rtl" ? -1 : 1;
    const column = (weekdayOf(cursor) - weekStartsOn + 7) % 7;
    const steps: Partial<Record<string, string>> = {
      ArrowLeft: addDays(cursor, -forward),
      ArrowRight: addDays(cursor, forward),
      ArrowUp: addDays(cursor, -7),
      ArrowDown: addDays(cursor, 7),
      Home: addDays(cursor, -column),
      End: addDays(cursor, 6 - column),
      PageUp: addMonths(cursor, -1),
      PageDown: addMonths(cursor, 1),
    };
    const next = event.shiftKey ? undefined : steps[event.key];
    if (next === undefined) {
      return;
    }
    // The page mustn't scroll, even when the day can't move any further.
    event.preventDefault();
    const target = hold(next);
    // A day that can't move draws nothing, so nothing would take the note to follow it.
    if (target !== cursor) {
      follow.current = true;
      setMoved(target);
    }
  };

  const hasRange = isDay(rangeStart) && isDay(rangeEnd) && rangeStart <= rangeEnd;
  const names = weekdayNames(locale, weekStartsOn);

  return (
    <div
      role="group"
      {...rest}
      className={withClass("tl-calendar", className)}
      data-pending={pending ? "" : undefined}
    >
      <div className="tl-calendar__head">
        <button
          type="button"
          className="tl-calendar__arrow"
          aria-label={text.previousMonth}
          disabled={noEarlier}
          onClick={() => turn(-1, false)}
        >
          <Icon name="chevron-left" />
        </button>
        <div id={titleId} className="tl-calendar__title" aria-live="polite" aria-atomic="true">
          {monthTitle(locale, cursor)}
        </div>
        <button
          type="button"
          className="tl-calendar__arrow"
          aria-label={text.nextMonth}
          disabled={noLater}
          onClick={() => turn(1, false)}
        >
          <Icon name="chevron-right" />
        </button>
      </div>
      <div
        ref={grid}
        role="grid"
        aria-labelledby={titleId}
        className="tl-calendar__grid"
        onKeyDown={onKeyDown}
      >
        <div role="row" className="tl-calendar__week">
          {names.map((name) => (
            <div
              key={name.long}
              role="columnheader"
              aria-label={name.long}
              className="tl-calendar__weekday"
            >
              {name.short}
            </div>
          ))}
        </div>
        {weeksOf(cursor, weekStartsOn).map((week, weekIndex) => (
          <div
            key={week.find((day) => day !== "") ?? weekIndex}
            role="row"
            className="tl-calendar__week"
          >
            {week.map((day, dayIndex) => {
              if (day === "") {
                // Before the first day there is, or after the last.
                return <div key={dayIndex} role="gridcell" />;
              }
              const isEnd = hasRange && (day === rangeStart || day === rangeEnd);
              const lone = !hasRange && (day === rangeStart || day === rangeEnd) && isDay(day);
              const chosen = day === value || isEnd || lone;
              const between = hasRange && day > rangeStart && day < rangeEnd && day !== value;
              const isToday = day === today;
              const name = [
                fullDate(locale, day),
                isToday ? text.isToday : null,
                between ? text.inRange : null,
              ]
                .filter((part) => part !== null)
                .join(", ");
              return (
                <div key={day} role="gridcell" aria-selected={chosen}>
                  <button
                    type="button"
                    className="tl-calendar__day"
                    tabIndex={day === cursor ? 0 : -1}
                    aria-label={name}
                    aria-current={isToday ? "date" : undefined}
                    disabled={!isAllowed(day, min, max)}
                    data-day={day}
                    data-outside={day < first || day > last ? "" : undefined}
                    data-today={isToday ? "" : undefined}
                    data-chosen={chosen ? "" : undefined}
                    data-between={between ? "" : undefined}
                    onClick={() => pick(day)}
                  >
                    {Number(day.slice(8))}
                  </button>
                </div>
              );
            })}
          </div>
        ))}
      </div>
      <div className="tl-calendar__foot">
        <button
          type="button"
          className="tl-calendar__action"
          disabled={value === ""}
          onClick={(event) => {
            // It's about to be switched off, and can't keep focus: the day takes it.
            if (document.activeElement === event.currentTarget) {
              moveFocus(grid.current?.querySelector<HTMLElement>('[tabindex="0"]'));
            }
            pick("");
          }}
        >
          {text.clear}
        </button>
        <button
          type="button"
          className="tl-calendar__action"
          disabled={today === "" || !isAllowed(today, min, max)}
          onClick={() => pick(today)}
        >
          {text.today}
        </button>
      </div>
    </div>
  );
}
