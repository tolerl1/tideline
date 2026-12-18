// Docs pages switch Storybook's whole docs theme with the toolbar's mode, so every docs block
// (props tables, code samples, and the rest) is drawn for a light or dark page together.
import { DocsContainer, type DocsContainerProps } from "@storybook/addon-docs/blocks";
import { useSyncExternalStore, type ReactNode } from "react";
import { themes } from "storybook/theming";
import type { Theme } from "../../src/index.js";
import { DEFAULT_MODE, toChoice } from "./globals.js";

let mode: Theme = DEFAULT_MODE;
const listeners = new Set<() => void>();

/**
 * Records the toolbar's mode for docs pages; open pages re-render in the matching theme.
 *
 * @param globals - Storybook's globals.
 */
export function followDocsMode(globals: Record<string, unknown>): void {
  const next: Theme = toChoice(globals).mode === "dark" ? "dark" : "light";
  if (next === mode) {
    return;
  }
  mode = next;
  for (const listener of listeners) {
    listener();
  }
}

/** The docs mode now. */
export function docsMode(): Theme {
  return mode;
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/**
 * Storybook's docs container, in its dark theme when the toolbar's mode is dark.
 *
 * @param props - The container's props, from Storybook.
 * @returns The themed container.
 */
export function ThemedDocsContainer({
  children,
  ...props
}: DocsContainerProps & { children?: ReactNode }): ReactNode {
  const current = useSyncExternalStore(subscribe, docsMode, docsMode);
  return (
    <DocsContainer {...props} theme={current === "dark" ? themes.dark : themes.light}>
      {children}
    </DocsContainer>
  );
}
