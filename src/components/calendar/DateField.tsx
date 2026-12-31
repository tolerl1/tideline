import {
  useEffect,
  useEffectEvent,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type ComponentPropsWithRef,
  type FocusEvent,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import { flushSync } from "react-dom";
import { Input, type InputProps } from "../field/Input.js";
import { InputButton } from "../field/InputButton.js";
import { onScreenMoves } from "../floating.js";
import { moveFocus, useLastInput } from "../focus.js";
import { mergeDefaults } from "../merge-defaults.js";
import { usePressHold } from "../press-hold.js";
import { useMergedRef } from "../set-ref.js";
import {
  Calendar,
  CALENDAR_TEXT,
  CalendarMonthContext,
  type CalendarProps,
  type CalendarText,
} from "./Calendar.js";
import { exampleDate, isAllowed, isDay, parseTyped, shortDate } from "./days.js";

/** The date field's words, in English unless the app passes its own. The calendar's are among them. */
export interface DateFieldText extends CalendarText {
  /** The name of the button that opens and closes the calendar. */
  openCalendar: string;
  /** The calendar's name for screen readers, before the field's label: "Choose a date, Due". */
  dialog: string;
  /** The message under text that isn't a date. It gets an example in the locale's order, "12/28/2026". */
  invalid: (example: string) => string;
  /** The message under a date before `min`. It gets `min` as the field shows it, "Dec 1, 2026". */
  tooEarly: (min: string) => string;
  /** The message under a date after `max`. It gets `max` as the field shows it. */
  tooLate: (max: string) => string;
}

/** The date field's English words. */
const DATE_FIELD_TEXT: DateFieldText = {
  ...CALENDAR_TEXT,
  openCalendar: "Open the calendar",
  dialog: "Choose a date",
  invalid: (example) => `Enter a date like ${example}`,
  tooEarly: (min) => `Enter ${min} or later`,
  tooLate: (max) => `Enter ${max} or earlier`,
};

/** Props for `DateField`. The native `<input>` props that `Input` takes reach the visible field. */
export interface DateFieldProps extends Omit<
  ComponentPropsWithRef<"input">,
  "value" | "defaultValue" | "onChange" | "onBlur" | "min" | "max" | "type" | "placeholder"
> {
  /** The chosen day as `YYYY-MM-DD`, or `""` for none, when the app keeps it. */
  value?: string | undefined;
  /** The day chosen at first, when the field keeps it. A form's reset puts it back. */
  defaultValue?: string | undefined;
  /**
   * Called with the new day as `YYYY-MM-DD`, or `""` when the field is emptied: on a pick, and for typed
   * text on Enter and on leaving the field, never key by key.
   */
  onChange?: ((value: string) => void) | undefined;
  /**
   * Called when focus leaves the field (its text box, button and calendar together), after `onChange`
   * for text typed there: a check on blur sees the new day.
   */
  onBlur?: ((event: FocusEvent<HTMLElement>) => void) | undefined;
  /** The earliest day that can be picked or typed, as `YYYY-MM-DD`. */
  min?: string | undefined;
  /** The latest day that can be picked or typed. */
  max?: string | undefined;
  /** The first day of a range to shade in the calendar, such as another field's day. */
  rangeStart?: string | undefined;
  /** The last day of the range. */
  rangeEnd?: string | undefined;
  /** A day in the month the calendar shows first when the field is empty. Today's month unless set. */
  defaultMonth?: string | undefined;
  /**
   * The day marked as today, picked by Today, and nearest to which a date typed without a year is
   * read. The device's own day unless set.
   */
  today?: string | undefined;
  /** The calendar's first column: `0` for Sunday (the default) to `6` for Saturday. */
  weekStartsOn?: 0 | 1 | 2 | 3 | 4 | 5 | 6 | undefined;
  /**
   * The language and order of dates, such as `"en-GB"`: the names, what a chosen day shows as, whether
   * typed 1/2 is January 2 or 1 February, and the message's example. `"en-US"` unless set.
   */
  locale?: string | undefined;
  /** Any of the field's and the calendar's words, in place of the English ones. */
  text?: Partial<DateFieldText> | undefined;
  /** The words an empty field shows. */
  placeholder?: string | undefined;
  /** What a chosen day shows as, from its `YYYY-MM-DD`. The locale's "Dec 28, 2026" unless set. */
  formatDate?: ((value: string) => string) | undefined;
  /**
   * Reads edited text before tideline does: returns the day as `YYYY-MM-DD`, or `null` to leave the
   * text to tideline. For a `formatDate` whose text tideline can't read.
   */
  parseDate?: ((text: string) => string | null) | undefined;
}

/** Which field a device gets, or `pending` where no device is known yet: on a server. */
type Kind = "pending" | "device" | "own";

/** A device never changes what it is while a field is there. */
const never = (): (() => void) => () => undefined;
const unknown = (): Kind => "pending";

/**
 * tideline's own field is for a computer: a main pointer that is precise and can hover, on a device
 * that isn't an iPhone, iPad or Android, whose own pickers are better with a finger (D-564). Asked
 * through `useSyncExternalStore`, so a server never asks.
 */
function deviceKind(): Kind {
  const computer =
    window.matchMedia("(hover: hover) and (pointer: fine)").matches &&
    !CSS.supports("-webkit-touch-callout", "none") &&
    !/Android/i.test(navigator.userAgent);
  return computer ? "own" : "device";
}

/** The space to the field and to the window's edge, in px. */
const GAP = 4;
const EDGE = 8;

/** Where an open calendar sits, chosen once per opening so it doesn't jump between months. */
type Side = "below" | "above" | "beside" | "over";

/** An element's words, without what screen readers skip, such as a required field's asterisk. */
function wordsOf(element: Element | null | undefined): string {
  const words = element?.cloneNode(true);
  if (!(words instanceof HTMLElement)) {
    return "";
  }
  for (const hidden of words.querySelectorAll('[aria-hidden="true"]')) {
    hidden.remove();
  }
  return words.textContent.trim();
}

/** A field's name as a screen reader says it: its `aria-label`, or its label's words. */
function nameOf(field: HTMLInputElement): string {
  // As the browser names the field: `aria-labelledby` first, then `aria-label`, then its label.
  const named = (field.getAttribute("aria-labelledby") ?? "")
    .split(/\s+/)
    .map((id) => (id === "" ? "" : wordsOf(field.ownerDocument.getElementById(id))))
    .filter((words) => words !== "")
    .join(" ");
  if (named !== "") {
    return named;
  }
  const own = field.getAttribute("aria-label");
  if (own !== null && own.trim() !== "") {
    return own.trim();
  }
  return wordsOf(field.labels?.[0]);
}

/** The height the calendar has in a month of six weeks, so a place chosen for it holds for any month. */
function tallest(popup: HTMLElement): number {
  // The first row is the weekdays' names.
  const weeks = popup.querySelectorAll(".tl-calendar__week").length - 1;
  const day = popup.querySelector<HTMLElement>(".tl-calendar__day")?.offsetHeight ?? 0;
  return popup.offsetHeight + Math.max(0, 6 - weeks) * day;
}

/**
 * Places the open calendar: 4px below the field at its start edge, or its end edge where that keeps it
 * inside the panel or dialog the field is in; above with no room below; beside with room for neither;
 * and in a window too small for any of these, over the field, scrolling within itself.
 *
 * @param root - The field's own element.
 * @param box - The box people see as the field.
 * @param popup - The open calendar's popover.
 * @param chosen - The side chosen when it opened, if it has been.
 * @returns The side it's on.
 */
function place(root: HTMLElement, box: HTMLElement, popup: HTMLElement, chosen: Side | null): Side {
  // Measuring it at full height would put its own scroll back at the top.
  const scrolled = popup.scrollTop;
  popup.style.maxBlockSize = "";
  const field = box.getBoundingClientRect();
  const { clientWidth, clientHeight } = document.documentElement;
  const width = popup.offsetWidth;
  const height = tallest(popup);
  const within = (at: number, size: number, screen: number): number =>
    Math.max(EDGE, Math.min(at, screen - EDGE - size));

  // The panel or dialog around the field says which edge; the window says the rest, since the calendar
  // lies over them both.
  const around = root.parentElement?.closest("[popover], dialog")?.getBoundingClientRect();
  const from = Math.max(EDGE, around?.left ?? 0);
  const to = Math.min(clientWidth - EDGE, around?.right ?? clientWidth);
  const fits = (left: number): boolean => left >= from && left + width <= to;
  const rtl = getComputedStyle(box).direction === "rtl";
  const [start, end] = rtl ? [field.right - width, field.left] : [field.left, field.right - width];
  const left = within(fits(start) || !fits(end) ? start : end, width, clientWidth);

  const below = field.bottom + GAP + height <= clientHeight - EDGE;
  const above = field.top - GAP - height >= EDGE;
  const after = field.right + GAP + width <= clientWidth - EDGE;
  const before = field.left - GAP - width >= EDGE;
  const beside = height <= clientHeight - 2 * EDGE && (after || before);
  const side = chosen ?? (below ? "below" : above ? "above" : beside ? "beside" : "over");

  popup.style.bottom = "auto";
  if (side === "below") {
    popup.style.left = `${left}px`;
    popup.style.top = `${field.bottom + GAP}px`;
  } else if (side === "above") {
    // From its foot, so a shorter month still touches the field.
    popup.style.left = `${left}px`;
    popup.style.top = "auto";
    popup.style.bottom = `${clientHeight - field.top + GAP}px`;
  } else if (side === "beside") {
    const farther = rtl ? before || !after : !after && before;
    popup.style.left = `${farther ? field.left - GAP - width : field.right + GAP}px`;
    popup.style.top = `${within(field.top, height, clientHeight)}px`;
  } else {
    const room = clientHeight - 2 * EDGE;
    popup.style.maxBlockSize = `${room}px`;
    popup.style.left = `${left}px`;
    popup.style.top = `${within(field.bottom + GAP, Math.min(height, room), clientHeight)}px`;
  }
  popup.scrollTop = scrolled;
  return side;
}

/** What's wrong with the typed text. */
type Problem = "invalid" | "early" | "late";

/** tideline's own field: a text box, a calendar button and the calendar in a popover. */
function OwnField({
  value: given,
  defaultValue,
  onChange,
  min,
  max,
  rangeStart,
  rangeEnd,
  defaultMonth,
  today,
  weekStartsOn,
  locale,
  text,
  placeholder,
  formatDate,
  parseDate,
  name,
  form,
  disabled,
  readOnly,
  ref,
  onBlur: onFieldBlur,
  seed,
  "aria-describedby": describedBy,
  "aria-invalid": invalid,
  ...rest
}: Omit<DateFieldProps, "text" | "locale" | "weekStartsOn" | "placeholder"> & {
  text: DateFieldText;
  locale: string;
  weekStartsOn: NonNullable<CalendarProps["weekStartsOn"]>;
  placeholder: string;
  /** A day put in the field a server drew, before this one took its place. */
  seed: string;
}): ReactNode {
  const root = useRef<HTMLSpanElement>(null);
  const field = useRef<HTMLInputElement>(null);
  const popup = useRef<HTMLDivElement>(null);
  /** The side the open calendar is on. */
  const side = useRef<Side | null>(null);
  /** Set when a key or the button opens the calendar: focus goes into it. */
  const enter = useRef(false);
  const popupId = useId();
  const messageId = useId();
  useLastInput();

  const [own, setOwn] = useState(isDay(seed) ? seed : isDay(defaultValue) ? defaultValue : "");
  const value = given === undefined ? own : isDay(given) ? given : "";
  /** The text while it's being edited; `null` while the field shows its value. */
  const [draft, setDraft] = useState<string | null>(null);
  const [problem, setProblem] = useState<Problem | null>(null);
  const { held, hold } = usePressHold();
  const [open, setOpen] = useState(false);
  /** The field's name, read as the calendar opens. */
  const [label, setLabel] = useState("");

  const show = (day: string): string => (formatDate ?? ((each) => shortDate(locale, each)))(day);
  const shown = value === "" ? "" : show(value);

  // A new value, whoever set it, is what the field shows: what was typed and its message go.
  const [seen, setSeen] = useState(value);
  if (seen !== value) {
    setSeen(value);
    setDraft(null);
    setProblem(null);
  }

  /** What text reads as: a day, `""` for none, or `null`. The app's own reading comes first (D-570). */
  const read = (typed: string): string | null => {
    if (typed.trim() === "") {
      return "";
    }
    const theirs = parseDate?.(typed);
    const day = theirs ?? undefined;
    return isDay(day) ? day : parseTyped(typed, { locale, today: today ?? "" });
  };
  const wrongWith = (day: string | null): Problem | null => {
    if (day === null) {
      return "invalid";
    }
    if (day === "" || isAllowed(day, min, max)) {
      return null;
    }
    return isDay(min) && day < min ? "early" : "late";
  };

  const report = (day: string): void => {
    setDraft(null);
    setProblem(null);
    if (day !== value) {
      if (given === undefined) {
        setOwn(day);
      }
      onChange?.(day);
    }
  };

  /** Takes the typed text as the value, or says what's wrong with it (AC-16, AC-18, AC-21). */
  const commit = (): void => {
    // Text that wasn't edited, or was put back, stands for the value it shows, whatever its format.
    if (draft === null || draft === shown) {
      setDraft(null);
      setProblem(null);
      return;
    }
    const day = read(draft);
    const wrong = wrongWith(day);
    if (day === null || wrong !== null) {
      setProblem(wrong);
      // A message that's already there keeps its place.
      if (problem === null) {
        hold();
      }
    } else {
      report(day);
    }
  };
  const leave = useEffectEvent(commit);

  // What's wrong now: limits the app has moved since may allow the text, or refuse it the other way.
  const wrong = problem !== null && draft !== null ? wrongWith(read(draft)) : null;
  const message =
    wrong === "invalid"
      ? text.invalid(exampleDate(locale))
      : wrong === "early" && isDay(min)
        ? text.tooEarly(show(min))
        : wrong === "late" && isDay(max)
          ? text.tooLate(show(max))
          : "";

  // Limits the app moved now allow text that was refused: it's taken, as it would have been. With
  // the cursor still in it, it waits for Enter or for leaving, like any text.
  const allowed = problem !== null && draft !== null && wrong === null;
  useEffect(() => {
    if (!allowed) {
      return;
    }
    if (document.activeElement === field.current) {
      setProblem(null);
    } else {
      leave();
    }
  }, [allowed]);

  // A form the browser checks won't send text that isn't a date; a `noValidate` form asks the field.
  useLayoutEffect(() => {
    field.current?.setCustomValidity(message);
  }, [message]);

  // A day picked in the server's field before this one took its place is the app's to know about.
  const early = useEffectEvent(() => {
    if (isDay(seed)) {
      onChange?.(seed);
    }
  });
  useEffect(() => {
    early();
  }, []);

  // A form's reset puts back the first day, and drops what was typed. Heard on the way down, where an
  // app's handler can't stop it, and acted on once every handler has had its chance to refuse it.
  useEffect(() => {
    const top = field.current?.getRootNode();
    let timer = 0;
    const reset = (event: Event): void => {
      if (event.target !== field.current?.form) {
        return;
      }
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        if (!event.defaultPrevented) {
          setDraft(null);
          setProblem(null);
          setOwn(isDay(defaultValue) ? defaultValue : "");
        }
      });
    };
    top?.addEventListener("reset", reset, true);
    return () => {
      window.clearTimeout(timer);
      top?.removeEventListener("reset", reset, true);
    };
  }, [defaultValue]);

  const shut = (): void => {
    setOpen(false);
  };
  // Switched off while open: the calendar closes, as a Popover does (D-294). A field that can only be
  // read still takes focus; one that's disabled can't.
  const off = disabled === true || readOnly === true;
  useLayoutEffect(() => {
    if (!open || !off) {
      return;
    }
    if (disabled !== true && popup.current?.contains(document.activeElement) === true) {
      moveFocus(field.current, { preventScroll: true });
    }
    setOpen(false);
  }, [open, off, disabled]);
  /** Opens the calendar, or with it open, only moves focus into it. */
  const reveal = (into: boolean): void => {
    if (off) {
      return;
    }
    if (open) {
      if (into) {
        moveFocus(popup.current?.querySelector<HTMLElement>('.tl-calendar__grid [tabindex="0"]'), {
          preventScroll: true,
        });
      }
      return;
    }
    enter.current = into;
    setLabel(field.current === null ? "" : nameOf(field.current));
    setOpen(true);
  };

  // The popover follows `open`: nothing else opens or closes it, so `aria-expanded` is always right.
  useLayoutEffect(() => {
    const [calendar, box, around] = [popup.current, field.current, root.current];
    if (!open || calendar === null || box === null || around === null) {
      return undefined;
    }
    const stop = new AbortController();
    const { signal } = stop;
    let timer = 0;
    const settle = (moved?: Event): void => {
      // Its own scroll, in a window too small for it, moves nothing it's placed by.
      if (moved?.target instanceof Node && calendar.contains(moved.target)) {
        return;
      }
      side.current = place(around, box.parentElement ?? box, calendar, side.current);
    };
    const start = (): void => {
      calendar.showPopover();
      side.current = null;
      settle();
      if (enter.current) {
        enter.current = false;
        moveFocus(calendar.querySelector<HTMLElement>('.tl-calendar__grid [tabindex="0"]'), {
          preventScroll: true,
        });
      }
    };
    try {
      start();
    } catch {
      // A browser can refuse while another popover is still closing: once more, a moment later.
      timer = window.setTimeout(() => {
        try {
          start();
        } catch {
          setOpen(false);
        }
      });
    }

    // Chosen once per opening, so it doesn't jump between months, but a window of another size may
    // have no room left on that side.
    window.addEventListener(
      "resize",
      () => {
        side.current = null;
      },
      { capture: true, signal },
    );
    const stopMoves = onScreenMoves(settle);
    // A month with more weeks is taller.
    const sized = new ResizeObserver(() => settle());
    sized.observe(calendar);
    document.addEventListener(
      "keydown",
      (event) => {
        // A tooltip that's showing takes its own Escape first.
        if (event.key !== "Escape" || event.isComposing || event.defaultPrevented) {
          return;
        }
        // This press is for the calendar only, not the panel or sheet the field may be in.
        event.preventDefault();
        event.stopPropagation();
        moveFocus(box, { preventScroll: true });
        setOpen(false);
      },
      { capture: true, signal },
    );
    document.addEventListener(
      "pointerdown",
      (event) => {
        if (!(event.target instanceof Node) || !around.contains(event.target)) {
          // Focus in the calendar would vanish with it, unseen: from the box, the app hears it leave.
          if (calendar.contains(document.activeElement)) {
            moveFocus(box, { preventScroll: true });
          }
          leave();
          setOpen(false);
        }
      },
      { capture: true, signal },
    );
    // Nothing closes a popover inside a panel or sheet that closes: it would show again with them.
    const panel = around.parentElement?.closest("[popover]");
    panel?.addEventListener(
      "toggle",
      (event) => {
        if (event.target === panel && !panel.matches(":popover-open")) {
          setOpen(false);
        }
      },
      { signal },
    );
    const sheet = around.closest("dialog");
    sheet?.addEventListener(
      "close",
      () => {
        // The event comes a moment after it closes, when it may be open again.
        if (!sheet.open) {
          setOpen(false);
        }
      },
      { signal },
    );

    return () => {
      window.clearTimeout(timer);
      stop.abort();
      stopMoves();
      sized.disconnect();
      if (calendar.matches(":popover-open")) {
        calendar.hidePopover();
      }
    };
  }, [open]);

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>): void => {
    if (event.altKey || event.nativeEvent.isComposing) {
      return;
    }
    if (event.ctrlKey || event.metaKey) {
      return;
    }
    if (event.key === "ArrowDown") {
      event.preventDefault();
      reveal(true);
    } else if (event.key === "Enter") {
      commit();
      if (open) {
        // With the calendar open, Enter is for it: the form waits for the next one.
        event.preventDefault();
        shut();
      }
    } else if (event.key === "Tab" && open) {
      shut();
    }
  };

  const onBlur = (event: FocusEvent<HTMLSpanElement>): void => {
    const next = event.relatedTarget;
    const inside = (part: HTMLElement | null): boolean =>
      next instanceof Node && part !== null && part.contains(next);
    if (!inside(root.current)) {
      // Leaving the whole field, from the box, the button or the calendar: the text is taken, and
      // only then does the app hear of the blur.
      commit();
      onFieldBlur?.(event);
    } else if (event.target === field.current && !inside(popup.current)) {
      // To the button. Into the calendar isn't leaving the text: a day picked there replaces it.
      commit();
    }
    // Focus that goes nowhere (to the page's text, another window) closes nothing.
    if (next instanceof Element && !inside(root.current)) {
      shut();
    }
  };

  /** Whether the last press was in the box: only its click opens the calendar, not a label's (D-588). */
  const pressed = useRef(false);
  useEffect(() => {
    // Every press on the page: one that's dragged out of the box ends with no click to tell of it.
    const onPress = (event: Event): void => {
      pressed.current = field.current !== null && event.composedPath().includes(field.current);
    };
    window.addEventListener("pointerdown", onPress, { capture: true });
    return () => window.removeEventListener("pointerdown", onPress, { capture: true });
  }, []);

  const merged = useMergedRef(field, ref);

  const pick = (day: string): void => {
    // Focus first: the day it's on is about to go.
    moveFocus(field.current, { preventScroll: true });
    shut();
    report(day);
  };

  // Only the props the app set: an absent one isn't the same as an undefined one to the calendar.
  const calendar: CalendarProps = { value, onChange: pick, weekStartsOn, locale, text };
  const optional = { min, max, rangeStart, rangeEnd, defaultMonth, today };
  for (const key of ["min", "max", "rangeStart", "rangeEnd", "defaultMonth", "today"] as const) {
    const day = optional[key];
    if (day !== undefined) {
      calendar[key] = day;
    }
  }

  const preview = draft === null ? "" : (read(draft) ?? "");
  const described = [describedBy, wrong === null ? undefined : messageId]
    .filter((part) => part !== undefined)
    .join(" ");

  return (
    <span ref={root} className="tl-date-field" data-open={open ? "" : undefined} onBlur={onBlur}>
      <Input
        autoComplete="off"
        autoCorrect="off"
        autoCapitalize="none"
        spellCheck={false}
        {...rest}
        ref={merged}
        type="text"
        form={form}
        disabled={disabled}
        readOnly={readOnly}
        placeholder={placeholder}
        value={draft ?? shown}
        aria-describedby={described === "" ? undefined : described}
        aria-invalid={wrong === null ? invalid : true}
        onChange={(event) => {
          const typed = event.currentTarget.value;
          setDraft(typed);
          // Text that's been put right loses its message at once; a new mistake waits for Enter.
          if (problem !== null && (typed === shown || wrongWith(read(typed)) === null)) {
            setProblem(null);
          }
        }}
        onClick={(event) => {
          rest.onClick?.(event);
          if (pressed.current) {
            pressed.current = false;
            reveal(false);
          }
        }}
        onKeyDown={(event) => {
          // An app's own shortcut that saves (Ctrl+Enter) finds the typed date already taken.
          if (
            event.key === "Enter" &&
            (event.ctrlKey || event.metaKey) &&
            !event.nativeEvent.isComposing
          ) {
            flushSync(commit);
          }
          rest.onKeyDown?.(event);
          if (!event.defaultPrevented) {
            onKeyDown(event);
          }
        }}
        end={
          <InputButton
            icon="calendar"
            label={text.openCalendar}
            disabled={readOnly === true}
            aria-haspopup="dialog"
            aria-expanded={open}
            aria-controls={popupId}
            // The press takes no focus: where a browser gives a pressed button none (Safari), it would
            // go to a panel around the field, which reads as leaving and closes the calendar first.
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => {
              if (open) {
                moveFocus(field.current, { preventScroll: true });
                shut();
              } else {
                reveal(true);
              }
            }}
          />
        }
      />
      {name === undefined ? null : (
        <input type="hidden" name={name} form={form} disabled={disabled} value={value} />
      )}
      <div
        ref={popup}
        id={popupId}
        popover="manual"
        role="dialog"
        aria-label={label === "" ? text.dialog : `${text.dialog}, ${label}`}
        className="tl-date-field__popup"
        // A click on a part that takes no focus (the month's name) leaves focus here, inside the field,
        // and not on a panel or sheet around it, which would read as leaving.
        tabIndex={-1}
      >
        {open ? (
          <CalendarMonthContext value={preview}>
            <Calendar {...calendar} />
          </CalendarMonthContext>
        ) : null}
      </div>
      <p
        id={messageId}
        className="tl-date-field__message"
        data-held={held ? "" : undefined}
        aria-live="polite"
      >
        {message}
      </p>
    </span>
  );
}

/** The device's own field takes the days and the native props, and reports a value, not an event. */
function deviceProps({
  onChange,
  rangeStart: _rangeStart,
  rangeEnd: _rangeEnd,
  defaultMonth: _defaultMonth,
  today: _today,
  formatDate: _formatDate,
  parseDate: _parseDate,
  ...native
}: Omit<DateFieldProps, "text" | "locale" | "weekStartsOn" | "placeholder">): InputProps {
  return {
    ...native,
    type: "date",
    onChange: (event) => onChange?.(event.currentTarget.value),
  };
}

/**
 * A field for one date. On a computer it's a text box that reads typed dates and opens tideline's
 * calendar; a phone or tablet gets its own date picker, as `Input type="date"` does.
 *
 * @param props - See `DateFieldProps`.
 * @returns The field.
 */
export function DateField({
  weekStartsOn = 0,
  locale = "en-US",
  text,
  placeholder = "Choose a date",
  ...rest
}: DateFieldProps): ReactNode {
  // A server knows no device, and draws the device's field (D-565). It's decided once, as the field
  // mounts: a mouse plugged in later changes nothing.
  const device = useSyncExternalStore(never, deviceKind, unknown);
  const [kind, setKind] = useState<Kind>("pending");
  // What the field a server drew holds as a computer's own takes its place: a day picked there before
  // the script ran isn't lost.
  const [typed, setTyped] = useState("");
  const served = useRef<HTMLInputElement>(null);
  // What the server drew it with: the app may have set another value since, which then stands.
  const [first] = useState(rest.value ?? rest.defaultValue ?? "");
  if (kind === "pending" && device !== "pending") {
    setKind(device);
    const now = served.current?.value ?? "";
    setTyped(now === first ? "" : now);
  }
  const { ref } = rest;
  const merged = useMergedRef(served, ref);

  if (kind === "own") {
    return (
      <OwnField
        {...rest}
        seed={typed}
        weekStartsOn={weekStartsOn}
        locale={locale}
        text={mergeDefaults(DATE_FIELD_TEXT, text)}
        placeholder={placeholder}
      />
    );
  }
  return (
    <Input {...deviceProps(rest)} ref={merged} data-date-field={kind} placeholder={placeholder} />
  );
}
