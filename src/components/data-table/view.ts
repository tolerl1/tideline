import { useLayoutEffect, useRef, useState } from "react";

/** How tall rows are: Compact fits more on screen (D-364). */
export type DataTableDensity = "comfortable" | "compact";

/** What a person chose in View: kept by the table, saved under `settingsKey`, or by the app. */
export interface DataTableView {
  /** `comfortable` unless set. */
  density?: DataTableDensity | undefined;
  /** The keys of the columns that are hidden. The first column always shows (D-363). */
  hidden?: string[] | undefined;
  /**
   * Column widths in px, by column key, once someone has resized a column (D-369). A column
   * without one takes its `width`, else 120px.
   */
  widths?: Record<string, number> | undefined;
}

/** The View menu's words, which the app can replace. */
export interface DataTableViewText {
  /** The button's text and the menu's name. */
  view: string;
  /** The density set's heading. */
  density: string;
  comfortable: string;
  compact: string;
  /** The column list's heading. */
  columns: string;
  /** The item that puts every column back to its default width. */
  reset: string;
  /** A column's resize handle's name, from the column's label. */
  resize: (label: string) => string;
}

export const VIEW_TEXT: DataTableViewText = {
  view: "View",
  density: "Row density",
  comfortable: "Comfortable",
  compact: "Compact",
  columns: "Show columns",
  reset: "Reset column widths",
  resize: (label) => `Resize ${label} column`,
};

/** Where `settingsKey`'s settings live in `localStorage` (D-365). */
export const STORAGE_PREFIX = "tideline.data-table.";

/**
 * Settings from anywhere, with anything that isn't one dropped: a density other than the two is
 * left out, so it counts as Comfortable, `hidden` keeps only its strings, and `widths` only its
 * finite numbers. The table brings each width inside its column's limits.
 *
 * @param value - What was saved or passed.
 * @returns Clean settings.
 */
export function cleanView(value: unknown): DataTableView {
  if (typeof value !== "object" || value === null) {
    return {};
  }
  const density: unknown = Reflect.get(value, "density");
  const hidden: unknown = Reflect.get(value, "hidden");
  const widths: unknown = Reflect.get(value, "widths");
  const sizes =
    typeof widths === "object" && widths !== null && !Array.isArray(widths)
      ? Object.fromEntries(
          Object.entries(widths).filter(
            (entry): entry is [string, number] =>
              typeof entry[1] === "number" && Number.isFinite(entry[1]),
          ),
        )
      : {};
  return {
    ...(density === "compact" || density === "comfortable" ? { density } : {}),
    ...(Array.isArray(hidden)
      ? { hidden: hidden.filter((key): key is string => typeof key === "string") }
      : {}),
    ...(Object.keys(sizes).length > 0 ? { widths: sizes } : {}),
  };
}

/**
 * The settings saved under a key, if any can be read.
 *
 * @param key - The app's `settingsKey`.
 * @returns The saved settings, or `null` when there are none or storage is blocked.
 */
export function readView(key: string): DataTableView | null {
  try {
    const saved = globalThis.localStorage?.getItem(STORAGE_PREFIX + key) ?? null;
    return saved === null ? null : cleanView(JSON.parse(saved));
  } catch {
    // Blocked storage or text that isn't JSON: start from the defaults.
    return null;
  }
}

/**
 * Saves settings under a key. A full or blocked storage keeps them for this visit only.
 *
 * @param key - The app's `settingsKey`.
 * @param view - The settings.
 */
export function writeView(key: string, view: DataTableView): void {
  try {
    globalThis.localStorage?.setItem(STORAGE_PREFIX + key, JSON.stringify(cleanView(view)));
  } catch {
    // Nothing to do: the table keeps them until it goes.
  }
}

/** What `useView` needs from the table's props. */
interface ViewOptions {
  view: DataTableView | undefined;
  defaultView: DataTableView | undefined;
  onViewChange: ((view: DataTableView) => void) | undefined;
  settingsKey: string | undefined;
}

/**
 * The table's View settings: the app's `view`, else its own, read from storage before the browser
 * paints (so a server render matches the first one), and saved after each change (D-365).
 *
 * @param options - The table's props for it.
 * @returns The settings shown, and the way to change them.
 */
export function useView({
  view,
  defaultView,
  onViewChange,
  settingsKey,
}: ViewOptions): [DataTableView, (next: DataTableView) => void] {
  const [own, setOwn] = useState<DataTableView>(() => cleanView(defaultView));
  /** The key the table's own settings were read for, so a new key reads its own. */
  const readFor = useRef<string | undefined>(undefined);
  const first = useRef(defaultView);
  const controlled = view !== undefined;
  useLayoutEffect(() => {
    if (controlled || settingsKey === undefined || readFor.current === settingsKey) {
      return;
    }
    readFor.current = settingsKey;
    setOwn(readView(settingsKey) ?? cleanView(first.current));
  }, [controlled, settingsKey]);
  const change = (next: DataTableView): void => {
    const clean = cleanView(next);
    if (!controlled) {
      setOwn(clean);
      if (settingsKey !== undefined) {
        writeView(settingsKey, clean);
      }
    }
    onViewChange?.(clean);
  };
  return [controlled ? cleanView(view) : own, change];
}
