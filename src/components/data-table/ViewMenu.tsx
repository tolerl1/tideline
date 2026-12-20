import type { ReactNode } from "react";
import { Button } from "../button/Button.js";
import { Icon } from "../icon/Icon.js";
import { Menu } from "../menu/Menu.js";
import type { DataTableDensity, DataTableViewText } from "./view.js";

/** A column as the View menu lists it. */
interface ViewColumn {
  key: string;
  label: string;
}

interface ViewMenuProps {
  columns: ViewColumn[];
  /** The hidden columns' keys. The first column always shows. */
  hidden: ReadonlySet<string>;
  density: DataTableDensity;
  text: DataTableViewText;
  onDensity: (density: DataTableDensity) => void;
  onColumn: (key: string, shown: boolean) => void;
  /** Puts every column back to its default width; off while none has been resized. */
  onReset: (() => void) | null;
}

/**
 * The toolbar's View button and its menu: row density, Reset column widths, then the columns to
 * show (D-229, D-297, D-370).
 * Only the column list scrolls when the menu is taller than its limit (D-363).
 *
 * @param props - The columns, the settings, their words and what a change calls.
 * @returns The button and its menu.
 */
export function ViewMenu({
  columns,
  hidden,
  density,
  text,
  onDensity,
  onColumn,
  onReset,
}: ViewMenuProps): ReactNode {
  return (
    <Menu
      label={text.view}
      className="tl-data-table__view"
      items={[
        {
          type: "radio",
          label: text.density,
          value: density,
          options: [
            { value: "comfortable", label: text.comfortable },
            { value: "compact", label: text.compact },
          ],
          onValueChange: (value) => onDensity(value === "compact" ? "compact" : "comfortable"),
        },
        "separator",
        {
          label: text.reset,
          icon: <Icon name="width" />,
          disabled: onReset === null,
          onSelect: () => onReset?.(),
        },
        "separator",
        {
          type: "group",
          label: text.columns,
          items: columns.map((column, index) => ({
            type: "checkbox" as const,
            label: column.label,
            // The first column names the row, so it always shows (D-363).
            checked: index === 0 || !hidden.has(column.key),
            disabled: index === 0,
            onCheckedChange: (checked: boolean) => onColumn(column.key, checked),
          })),
        },
      ]}
      renderTrigger={(props) => (
        <Button {...props} variant="outline" size="lg" iconStart={<Icon name="settings" />}>
          {text.view}
        </Button>
      )}
    />
  );
}
