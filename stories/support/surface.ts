/**
 * The padded panel a story draws its examples on.
 *
 * @param background - The surface's token, such as `card` or `background`.
 * @returns The panel's inline styles.
 */
export function surface(background: string): React.CSSProperties {
  return {
    display: "grid",
    gap: "var(--space-4)",
    maxInlineSize: "36rem",
    padding: "var(--space-6)",
    borderRadius: "var(--radius-xl)",
    border: "1px solid var(--border)",
    background: `var(--${background})`,
    color: "var(--foreground)",
  };
}

/**
 * A full-width page area that holds cards in as many equal columns as fit. A column is never wider
 * than the area, so cards stay inside it on phones. Use it with `layout: "fullscreen"`.
 *
 * @param column - The narrowest a column gets when there's room for more than one.
 * @returns The area's inline styles.
 */
export function cardPage(column: string): React.CSSProperties {
  return {
    boxSizing: "border-box",
    display: "grid",
    gridTemplateColumns: `repeat(auto-fit, minmax(min(100%, ${column}), 1fr))`,
    gap: "var(--space-4)",
    padding: "var(--space-5)",
    background: "var(--background)",
    color: "var(--foreground)",
  };
}

/** The page around a button that opens a sheet. */
export const opener: React.CSSProperties = {
  display: "flex",
  flexWrap: "wrap",
  gap: "var(--space-3)",
  padding: "var(--space-6)",
  background: "var(--background)",
  color: "var(--foreground)",
};
