// The DataTable's details sheet in the stacked layout (D-239, D-373, D-377): a row's fields, then
// Open, its actions and Close.
import { useLayoutEffect, useRef, type MouseEvent, type ReactNode } from "react";
import { Button } from "../button/Button.js";
import { hasContent } from "../has-content.js";
import { Sheet } from "../sheet/Sheet.js";
import type { DataTableLinkProps } from "./DataTable.js";
import type { DataTableStackedText } from "./stacked-text.js";

/** One of the row's actions in the sheet. */
export interface DetailsAction {
  label: string;
  icon?: ReactNode | undefined;
  tone?: "danger" | undefined;
  run: () => void;
}

/** Props for `DetailsSheet`. */
interface DetailsSheetProps {
  /** The primary value, as the sheet's title. */
  title: ReactNode;
  /** The trailing value, shown large under the title. */
  value: ReactNode;
  /** Every other column's label and value. */
  fields: { key: string; label: string; value: ReactNode }[];
  /** Open: a button that calls `onRowOpen`, or a link to `rowHref` (D-373). */
  open:
    | { run: () => void }
    | { link: (props: DataTableLinkProps) => ReactNode; href: string }
    | null;
  actions: DetailsAction[];
  /** During a later load: Open and the actions do nothing; Close still works (D-311). */
  paused: boolean;
  text: DataTableStackedText;
  onClose: () => void;
  /** Closes the sheet, then runs the action once focus is back on the row (D-377). */
  onRun: (run: () => void) => void;
}

/**
 * A row's details, in a sheet along the foot of the screen on phones.
 *
 * @param props - See `DetailsSheetProps`.
 * @returns The sheet.
 */
export function DetailsSheet({
  title,
  value,
  fields,
  open,
  actions,
  paused,
  text,
  onClose,
  onRun,
}: DetailsSheetProps): ReactNode {
  const off = paused ? true : undefined;
  const linkHolder = useRef<HTMLSpanElement>(null);
  // The app's link (`renderLink`) takes only a class: give it Button's accent look at the large size,
  // with every state Button has.
  useLayoutEffect(() => {
    const link = linkHolder.current?.querySelector("a");
    link?.setAttribute("data-variant", "accent");
    link?.setAttribute("data-size", "lg");
    if (paused) {
      link?.setAttribute("aria-disabled", "true");
    } else {
      link?.removeAttribute("aria-disabled");
    }
  });
  let opener: ReactNode = null;
  if (open !== null && "run" in open) {
    opener = (
      <Button
        variant="accent"
        size="lg"
        aria-disabled={off}
        onClick={() => {
          if (!paused) {
            onRun(open.run);
          }
        }}
      >
        {text.open}
      </Button>
    );
  } else if (open !== null) {
    opener = (
      // The link closes the sheet as it goes; paused, it goes nowhere (D-311).
      <span
        ref={linkHolder}
        className="tl-data-table__details-open"
        onClickCapture={(event: MouseEvent) => {
          if (paused) {
            event.preventDefault();
            event.stopPropagation();
          } else if (!(event.ctrlKey || event.metaKey || event.shiftKey || event.altKey)) {
            // With one of those keys held it opens elsewhere, such as in a new tab, so the sheet stays
            // (D-433). A plain click closes it, but only after the link has done its work: taken away
            // during the click, it would go nowhere.
            setTimeout(() => onRun(() => undefined), 0);
          }
        }}
      >
        {open.link({
          href: open.href,
          className: "tl-button",
          tabIndex: 0,
          children: text.open,
        })}
      </span>
    );
  }
  return (
    <Sheet
      open
      onClose={onClose}
      title={title}
      className="tl-data-table__details"
      actions={
        <>
          {opener}
          {actions.map((action) => (
            <Button
              key={action.label}
              variant="outline"
              size="lg"
              className="tl-data-table__details-button"
              data-tone={action.tone}
              iconStart={action.icon}
              aria-disabled={off}
              onClick={() => {
                if (!paused) {
                  onRun(action.run);
                }
              }}
            >
              {action.label}
            </Button>
          ))}
          <Button variant="outline" size="lg" onClick={onClose}>
            {text.close}
          </Button>
        </>
      }
    >
      {hasContent(value) ? <p className="tl-data-table__details-value">{value}</p> : null}
      <dl className="tl-data-table__fields">
        {fields.map((field) => (
          <div key={field.key} className="tl-data-table__field">
            <dt>{field.label}</dt>
            <dd>{field.value}</dd>
          </div>
        ))}
      </dl>
    </Sheet>
  );
}
