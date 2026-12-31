import {
  Children,
  Fragment,
  isValidElement,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ChangeEvent,
  type ComponentPropsWithRef,
  type ReactNode,
} from "react";
import { withClass } from "../class-name.js";
import { hasContent } from "../has-content.js";
import { Icon, type IconName } from "../icon/Icon.js";
import { useFieldControl } from "./Field.js";
import { InputContext } from "./InputButton.js";
import { useMergedRef } from "../set-ref.js";

/**
 * The types whose field the browser draws with a picker, and what tideline adds to them on an iPhone
 * or iPad, where the browser's own field shows nothing while empty (D-538 to D-540).
 */
const PICKERS: Partial<Record<string, { icon: IconName; words: string }>> = {
  date: { icon: "calendar", words: "Choose a date" },
  time: { icon: "clock", words: "Choose a time" },
  "datetime-local": { icon: "calendar", words: "Choose a date and time" },
  month: { icon: "calendar", words: "Choose a month" },
};

/** Whether a value an app passed is no value: the server's first guess at an empty field. */
const isBlank = (value: unknown): boolean => value === undefined || value === null || value === "";

/** Props for `Input`. Every native `<input>` prop is accepted too. */
export interface InputProps extends ComponentPropsWithRef<"input"> {
  /** The kind of text it takes: `text` unless set (`email`, `number`, `search` and so on). */
  type?: string | undefined;
  /**
   * An example or a prompt, shown while the field is empty. A `date`, `time`, `datetime-local` or
   * `month` field shows it only on an iPhone or iPad, in place of the browser's blank field: there it's
   * "Choose a date" and so on unless set, and `""` shows nothing.
   */
  placeholder?: string | undefined;
  /** A decorative icon inside the field's start, such as `search`. Screen readers skip it. */
  icon?: IconName | undefined;
  /**
   * A button inside the field's end: an `InputButton`, such as a search field's filter button. Put two
   * in one fragment, `<>…</>`, so the text stops before both.
   */
  end?: ReactNode;
}

/**
 * A single-line text field. Put it in a `Field`, or name it with `aria-label`.
 *
 * @param props - See `InputProps`.
 * @returns The input, in a wrapper that holds its icon and button when it has them.
 */
export function Input({
  type = "text",
  icon,
  end,
  className,
  placeholder,
  onChange,
  ref,
  value,
  defaultValue,
  id,
  "aria-describedby": describedBy,
  "aria-invalid": invalid,
  "aria-required": required,
  ...rest
}: InputProps): ReactNode {
  const wired = useFieldControl({
    id,
    "aria-describedby": describedBy,
    "aria-invalid": invalid,
    "aria-required": required,
  });
  const picker = PICKERS[type];
  const own = useRef<HTMLInputElement>(null);
  const merged = useMergedRef(own, ref);
  // Whether a picker field is empty, which decides whether its words show. It's read from the field
  // itself, since its value changes in ways no prop tells: a pick, a form's reset, a default value, or
  // a date the app's props don't accept (D-542).
  const [empty, setEmpty] = useState(() => isBlank(value ?? defaultValue));
  const isPicker = picker !== undefined;
  // Reads the field after the app's own value, or the field's type, changes. Picks and form resets
  // are handled by the event listeners in the effect below.
  useLayoutEffect(() => {
    if (isPicker && own.current !== null) {
      setEmpty(own.current.value === "");
    }
  }, [isPicker, type, value, defaultValue]);
  useEffect(() => {
    // Read here, not kept in state: a new field only ever comes as `isPicker` changes (D-546).
    const node = own.current;
    if (!isPicker || node === null) {
      return undefined;
    }
    let timer: number | undefined;
    // Once every handler has run: a form empties its fields only after its `reset` event, and React
    // puts back a value the app didn't take. Never sooner: a draw before React's own handler would
    // write the app's old value over the one just typed.
    const look = (): void => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => setEmpty(node.value === ""));
    };
    const reset = (event: Event): void => {
      if (event.target === node.form) {
        look();
      }
    };
    const events = ["input", "change", "focus", "blur"] as const;
    for (const name of events) {
      node.addEventListener(name, look);
    }
    // Heard on the way down, where an app's handler can't stop it.
    const root = node.getRootNode();
    root.addEventListener("reset", reset, true);
    return () => {
      window.clearTimeout(timer);
      for (const name of events) {
        node.removeEventListener(name, look);
      }
      root.removeEventListener("reset", reset, true);
    };
  }, [isPicker]);
  // An iPhone's picker has a Reset button, which puts back the field's starting value: its `value`
  // attribute. React keeps that attribute equal to a controlled field's value, so Reset would put
  // back the same date. There, and only there, the attribute stays empty, so Reset empties the field
  // (D-547). A field with `defaultValue` keeps its attribute: Reset goes back to that default (D-548).
  const controlled = value !== undefined;
  useEffect(() => {
    const node = own.current;
    // The condition the iPhone's CSS uses (D-538), asked here so that a server never does.
    if (
      !isPicker ||
      !controlled ||
      node === null ||
      !CSS.supports("-webkit-touch-callout", "none")
    ) {
      return undefined;
    }
    const root = node.getRootNode();
    let timer: number | undefined;
    const emptyIt = (): void => {
      // `""`, as React writes it for an empty field, and only when it isn't: a write wakes the observer.
      if (node.defaultValue !== "") {
        node.defaultValue = "";
      }
    };
    // React writes the attribute back on every draw, and after an event whose value the app refuses,
    // with no draw at all: watching the attribute sees every write (D-549).
    const observer = new MutationObserver(emptyIt);
    const settle = (): void => {
      // The attribute is the value of a field no script has set, such as one a server drew, or any
      // field after its form's reset: emptying it then would empty the field. Setting the field to
      // its own value first makes the value its own. Only here, never while a picker could be open
      // (D-551).
      const now = node.value;
      node.value = now;
      emptyIt();
      observer.observe(node, { attributes: true, attributeFilter: ["value"] });
    };
    // A form's reset reads the attribute too. For its length the attribute holds the field's value,
    // unwatched, so the reset does what it does in other browsers: a controlled field keeps the
    // app's value (D-550). Heard on the way down, where an app's handler can't stop it.
    const reset = (event: Event): void => {
      if (event.target !== node.form) {
        return;
      }
      observer.disconnect();
      node.defaultValue = node.value;
      window.clearTimeout(timer);
      // Once the form has reset, with whatever value the app's own handler has passed by then.
      timer = window.setTimeout(settle);
    };
    settle();
    root.addEventListener("reset", reset, true);
    return () => {
      window.clearTimeout(timer);
      observer.disconnect();
      root.removeEventListener("reset", reset, true);
    };
  }, [isPicker, controlled]);
  const input = (
    <input
      {...rest}
      {...wired}
      {...(value === undefined ? {} : { value })}
      {...(defaultValue === undefined ? {} : { defaultValue })}
      // A picker field's words are drawn beside it, out of screen readers' hearing (D-539).
      {...(isPicker || placeholder === undefined ? {} : { placeholder })}
      {...(isPicker
        ? {
            // With the app's own handler, so one draw shows the new value and hides the words.
            onChange: (event: ChangeEvent<HTMLInputElement>) => {
              onChange?.(event);
              setEmpty(event.currentTarget.value === "");
            },
          }
        : onChange === undefined
          ? {}
          : { onChange })}
      ref={merged}
      type={type}
      className={withClass("tl-control tl-input", className)}
    />
  );
  const hasEnd = end !== undefined && end !== null && end !== false;
  // How many buttons the end holds, such as a clear and a filter button in a fragment (D-394). An
  // attribute, not a `:has()` rule: WebKit doesn't look again when a second button arrives.
  const ends = Children.toArray(
    isValidElement<{ children?: ReactNode }>(end) && end.type === Fragment
      ? end.props.children
      : end,
  ).filter(hasContent).length;
  // An `end` with nothing in it keeps the wrapper but takes no room: without the wrapper, React would
  // draw the field afresh as a button comes and goes, and it would lose focus (D-434).
  if (icon === undefined && !hasEnd && !isPicker) {
    return input;
  }
  const words = picker === undefined ? "" : (placeholder ?? picker.words);
  // On an iPhone the words lie over the empty field and the icon at its end; elsewhere both are hidden,
  // and the browser's own field is all there is. They take no presses: the field under them does.
  const extras =
    picker === undefined ? null : (
      <>
        {words === "" ? null : (
          <span className="tl-input__placeholder" aria-hidden="true">
            {words}
          </span>
        )}
        {/* The end belongs to the app's button when it has one (D-544). */}
        {ends > 0 ? null : <Icon name={picker.icon} className="tl-input__picker-icon" />}
      </>
    );
  // A picker field with nothing else has no box of its own off iPhone, so it lies exactly where it did
  // alone (D-546). One element either way, with the field in the same place inside it, so React keeps
  // the field, and its focus, when an icon or a button arrives.
  const alone = icon === undefined && !hasEnd;
  return (
    <span
      className={alone ? "tl-input-picker" : "tl-input-group"}
      data-picker={isPicker ? type : undefined}
      data-empty={isPicker && empty ? "" : undefined}
      data-icon={icon === undefined ? undefined : ""}
      data-end={ends > 0 ? "" : undefined}
      data-ends={ends > 1 ? ends : undefined}
    >
      {icon === undefined ? null : <Icon name={icon} className="tl-input__icon" />}
      {input}
      {extras}
      {ends > 0 ? (
        <InputContext value={{ disabled: rest.disabled === true }}>
          <span className="tl-input__end">{end}</span>
        </InputContext>
      ) : null}
    </span>
  );
}
