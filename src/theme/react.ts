import { useSyncExternalStore } from "react";
import { DEFAULT_THEME, getTheme, setTheme, subscribeTheme, type ThemeChoice } from "./theme.js";

/** What a server draws, and so what the browser must draw first: only then can it show the saved choice. */
const serverTheme = (): ThemeChoice => DEFAULT_THEME;

/**
 * The appearance chosen on this device, and a way to change it. Every component using it
 * re-renders when the choice changes.
 *
 * @returns The current choice and `setTheme`.
 */
export function useTheme(): [ThemeChoice, (choice: ThemeChoice) => void] {
  const choice = useSyncExternalStore(subscribeTheme, getTheme, serverTheme);
  return [choice, setTheme];
}
