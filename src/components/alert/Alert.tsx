import type { ComponentPropsWithRef, ReactNode } from "react";
import { withClass } from "../class-name.js";
import { hasContent } from "../has-content.js";

/** What an alert is about: neutral information, a good outcome, a caution or a problem. */
export type AlertTone = "info" | "positive" | "warning" | "danger";

/** Props for `Alert`. Every native `<div>` prop is accepted too. */
export interface AlertProps extends Omit<ComponentPropsWithRef<"div">, "title"> {
  /** What the alert is about. Sets its color, its mark and the word screen readers hear. */
  tone?: "info" | "positive" | "warning" | "danger" | undefined;
  /** A short summary above the message. */
  title?: ReactNode;
  /** Buttons that deal with it, such as Retry. */
  actions?: ReactNode;
  /**
   * The word screen readers hear first: "Note", "Success", "Warning" or "Error" unless set. Use it
   * to translate the word. An empty one leaves the word out: make the tone clear in the text.
   */
  toneLabel?: string | undefined;
  /** The message: what happened, and what to do about it. */
  children?: ReactNode;
}

const TONE_LABELS: Record<AlertTone, string> = {
  info: "Note",
  positive: "Success",
  warning: "Warning",
  danger: "Error",
};

/**
 * A message that stays on the page, next to what it's about, until it no longer applies. Screen
 * readers announce a `danger` alert as soon as it appears.
 *
 * @param props - See `AlertProps`.
 * @returns The alert.
 */
export function Alert({
  tone = "info",
  title,
  actions,
  toneLabel = TONE_LABELS[tone],
  className,
  children,
  ...rest
}: AlertProps): ReactNode {
  return (
    <div
      role={tone === "danger" ? "alert" : undefined}
      {...rest}
      data-tone={tone}
      className={withClass("tl-alert", className)}
    >
      <div className="tl-alert__main">
        <span className="tl-alert__mark" aria-hidden="true" />
        <div className="tl-alert__text">
          {hasContent(toneLabel) ? <span className="tl-visually-hidden">{toneLabel}: </span> : null}
          {hasContent(title) ? <div className="tl-alert__title">{title}</div> : null}
          {hasContent(children) ? <div>{children}</div> : null}
        </div>
      </div>
      {hasContent(actions) ? <div className="tl-alert__actions">{actions}</div> : null}
    </div>
  );
}
