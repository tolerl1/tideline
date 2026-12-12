import { useSyncExternalStore } from "react";
import { getTheme, setTheme, subscribeTheme, type ThemeChoice } from "./theme.js";

/**
 * The appearance chosen on this device, and a way to change it. Every component using it
 * re-renders when the choice changes.
 *
 * @returns The current choice and `setTheme`.
 */
export function useTheme(): [ThemeChoice, (choice: ThemeChoice) => void] {
  const choice = useSyncExternalStore(subscribeTheme, getTheme, getTheme);
  return [choice, setTheme];
}
