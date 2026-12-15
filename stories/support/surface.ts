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
