import type { ComponentPropsWithRef, ReactNode } from "react";
import { withClass } from "../class-name.js";
import { hasContent } from "../has-content.js";

/** Props for `EmptyState`. Every native `<div>` prop is accepted too. */
export interface EmptyStateProps extends Omit<ComponentPropsWithRef<"div">, "title"> {
  /** What's empty, such as "No messages yet". */
  title: ReactNode;
  /** Makes the title a heading of this level. Leave it out when a card already has a heading. */
  headingLevel?: 2 | 3 | 4 | 5 | 6 | undefined;
  /** A decorative icon above the title, such as `<Icon name="list" />`. Screen readers skip it. */
  icon?: ReactNode;
  /** Buttons or links that fill it, such as "New message". */
  actions?: ReactNode;
  /** A line or two on what will show here, or how to add the first one. */
  children?: ReactNode;
}

/**
 * What a list, card or page shows when there's nothing in it yet.
 *
 * @param props - See `EmptyStateProps`.
 * @returns The empty state.
 */
export function EmptyState({
  title,
  headingLevel,
  icon,
  actions,
  className,
  children,
  ...rest
}: EmptyStateProps): ReactNode {
  const Title = headingLevel === undefined ? "p" : (`h${headingLevel}` as const);
  return (
    <div {...rest} className={withClass("tl-empty-state", className)}>
      {hasContent(icon) ? (
        <span className="tl-empty-state__icon" aria-hidden="true">
          {icon}
        </span>
      ) : null}
      <Title className="tl-empty-state__title">{title}</Title>
      {hasContent(children) ? <div className="tl-empty-state__text">{children}</div> : null}
      {hasContent(actions) ? <div className="tl-empty-state__actions">{actions}</div> : null}
    </div>
  );
}
