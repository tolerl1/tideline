import { DEFAULT_PALETTE, PALETTES, type Palette, type Theme } from "../tokens/palettes.js";

/** Whether the page follows the device's light or dark setting, or picks one. */
export type ThemeMode = "system" | Theme;

/** The modes a choice can hold. */
export const THEME_MODES: readonly ThemeMode[] = ["system", "light", "dark"];

/** An appearance choice: a mode and a palette. */
export interface ThemeChoice {
  mode: ThemeMode;
  palette: Palette;
}

/**
 * Where the choice is saved unless the app picks its own key. `theme-boot.js` uses the same
 * default, so keep the two in step.
 */
export const DEFAULT_STORAGE_KEY = "tideline.theme";

/** Following the device's setting, in the default palette. */
export const DEFAULT_THEME: ThemeChoice = { mode: "system", palette: DEFAULT_PALETTE };

/** The parts of `Storage` the theme uses, so tests and apps can pass their own. */
export type ThemeStorage = Pick<Storage, "getItem" | "setItem">;

/** The browser's storage, or `undefined` where it's missing or blocked. */
function safeStorage(): ThemeStorage | undefined {
  try {
    return globalThis.localStorage;
  } catch {
    return undefined;
  }
}

/** The device's dark-mode query, or `null` where it can't be read (such as on a server). */
function darkQuery(): MediaQueryList | null {
  return typeof matchMedia === "function" ? matchMedia("(prefers-color-scheme: dark)") : null;
}

/**
 * Reads a saved choice. Each field that is missing or unrecognized falls back to the default on
 * its own, so a damaged value can't break the page.
 *
 * @param storage - Where the choice is saved; defaults to `localStorage` when it's readable.
 * @param key - The storage key.
 * @returns The choice.
 */
export function readTheme(
  storage: ThemeStorage | undefined = safeStorage(),
  key: string = DEFAULT_STORAGE_KEY,
): ThemeChoice {
  let saved: unknown;
  try {
    saved = JSON.parse(storage?.getItem(key) ?? "null");
  } catch {
    saved = null;
  }
  const fields = typeof saved === "object" && saved !== null ? saved : {};
  const mode = "mode" in fields ? fields.mode : undefined;
  const palette = "palette" in fields ? fields.palette : undefined;
  return {
    mode: THEME_MODES.find((known) => known === mode) ?? DEFAULT_THEME.mode,
    palette: PALETTES.find((known) => known === palette) ?? DEFAULT_THEME.palette,
  };
}

/**
 * Turns a mode into light or dark.
 *
 * @param mode - The chosen mode.
 * @param prefersDark - Whether the device is set to dark.
 * @returns `light` or `dark`.
 */
export function resolveMode(mode: ThemeMode, prefersDark: boolean): Theme {
  if (mode === "system") {
    return prefersDark ? "dark" : "light";
  }
  return mode;
}

/**
 * Shows a choice: sets `data-theme` and `data-palette` on the root element, then colors the
 * browser's bar (`meta[name="theme-color"]`) with the resolved `--card`, read from the CSS so a
 * new palette needs no code.
 *
 * @param choice - The choice to show.
 * @param root - The element to set the attributes on.
 */
export function applyTheme(
  choice: ThemeChoice,
  root: HTMLElement = document.documentElement,
): void {
  root.dataset.theme = resolveMode(choice.mode, darkQuery()?.matches ?? false);
  root.dataset.palette = choice.palette;
  const card = getComputedStyle(root).getPropertyValue("--card").trim();
  if (card !== "") {
    root.ownerDocument.querySelector('meta[name="theme-color"]')?.setAttribute("content", card);
  }
}

/** Options for `startTheme`. */
export interface StartThemeOptions {
  /** Where the choice is saved. Must match `data-storage-key` on the boot script's tag. */
  storageKey?: string | undefined;
  /** Storage to use instead of `localStorage`. */
  storage?: ThemeStorage | undefined;
}

const listeners = new Set<() => void>();
let storageKey = DEFAULT_STORAGE_KEY;
let storage: ThemeStorage | undefined;
let current: ThemeChoice | undefined;
let stopFollowing: (() => void) | undefined;

/** Tells every subscriber that the choice changed. */
function tell(): void {
  for (const listener of listeners) {
    listener();
  }
}

/** Re-shows the current choice, such as when the device's setting changes. */
function reapply(): void {
  applyTheme(getTheme());
}

/**
 * The current choice: read once from storage, then kept in memory.
 *
 * @returns The choice.
 */
export function getTheme(): ThemeChoice {
  current ??= readTheme(storage ?? safeStorage(), storageKey);
  return current;
}

/**
 * Shows the saved choice and follows the device's setting as it changes, such as when a phone
 * switches to dark mode at sunset. Call once when the app starts. If the saved choice isn't the one
 * shown until now, such as with another `storageKey`, every subscriber hears of it.
 *
 * @param options - The storage key and storage to use.
 * @returns A function that stops following the device's setting.
 */
export function startTheme(options: StartThemeOptions = {}): () => void {
  stopFollowing?.();
  storageKey = options.storageKey ?? DEFAULT_STORAGE_KEY;
  storage = options.storage;
  const before = current;
  current = undefined;
  reapply();
  const now = getTheme();
  if (before !== undefined && (before.mode !== now.mode || before.palette !== now.palette)) {
    tell();
  }
  const query = darkQuery();
  query?.addEventListener("change", reapply);
  const stop = (): void => {
    query?.removeEventListener("change", reapply);
    // An older call's stop leaves a newer one alone.
    if (stopFollowing === stop) {
      stopFollowing = undefined;
    }
  };
  stopFollowing = stop;
  return stop;
}

/**
 * Saves a new choice on this device, shows it, and tells every subscriber.
 *
 * @param choice - The new choice.
 */
export function setTheme(choice: ThemeChoice): void {
  current = choice;
  try {
    (storage ?? safeStorage())?.setItem(storageKey, JSON.stringify(choice));
  } catch {
    // Private browsing can refuse storage; the choice still applies until the page closes.
  }
  applyTheme(choice);
  tell();
}

/**
 * Calls `listener` whenever `setTheme` or `startTheme` changes the choice.
 *
 * @param listener - Called with no arguments after each change.
 * @returns A function that unsubscribes.
 */
export function subscribeTheme(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
