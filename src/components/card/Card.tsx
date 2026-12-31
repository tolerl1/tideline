import { useId, type ComponentPropsWithRef, type ReactNode } from "react";
import { hasContent } from "../has-content.js";
import { withClass } from "../class-name.js";

/** Props for `Card`. Every native `<section>` prop is accepted too. */
export interface CardProps extends Omit<ComponentPropsWithRef<"section">, "title"> {
  /** The card's heading. It also names the card's region for screen readers. */
  title?: ReactNode;
  /** The heading's level: 2 unless set. Pick the level that fits the page's outline. */
  headingLevel?: 2 | 3 | 4 | 5 | 6 | undefined;
  /** Buttons or links at the heading's end, such as "See all". Shown only with a `title`. */
  actions?: ReactNode;
  /** The card's content. */
  children?: ReactNode;
}

/**
 * A raised panel that groups related content, such as a list or a summary. Its title names the
 * region.
 *
 * @param props - See `CardProps`.
 * @returns The card.
 */
export function Card({
  title,
  headingLevel = 2,
  actions,
  className,
  children,
  ...rest
}: CardProps): ReactNode {
  const headingId = useId();
  const hasTitle = hasContent(title);
  const Heading = `h${headingLevel}` as const;
  const heading = hasTitle ? (
    <Heading className="tl-card__title" id={headingId}>
      {title}
    </Heading>
  ) : null;
  return (
    <section
      aria-labelledby={hasTitle ? headingId : undefined}
      {...rest}
      className={withClass("tl-card", className)}
    >
      {hasTitle && hasContent(actions) ? (
        <div className="tl-card__header">
          {heading}
          {actions}
        </div>
      ) : (
        heading
      )}
      {children}
    </section>
  );
}
