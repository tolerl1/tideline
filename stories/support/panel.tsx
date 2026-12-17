// The surfaces that form controls and chips sit on in their stories.
import type { CSSProperties, ReactNode } from "react";
import { surface } from "./surface.js";

/** One column that may be narrower than a text input's default width, as it is on phones. */
const column: CSSProperties = { display: "grid", gridTemplateColumns: "minmax(0, 1fr)" };

/**
 * A panel on one surface.
 *
 * @param props.background - The surface's token, such as `card` or `background`.
 * @param props.children - The examples to show.
 * @returns The panel.
 */
export function Panel({
  background = "card",
  children,
}: {
  background?: string;
  children: ReactNode;
}): ReactNode {
  return (
    <div
      style={{
        ...surface(background),
        ...column,
        gap: "var(--space-5)",
        maxInlineSize: "28rem",
      }}
    >
      {children}
    </div>
  );
}

/**
 * The same examples twice: on a card and on the page background.
 *
 * @param props.children - The examples. Each panel gets its own copy, with its own state.
 * @returns Both panels.
 */
export function BothSurfaces({ children }: { children: ReactNode }): ReactNode {
  return (
    <div style={{ ...column, gap: "var(--space-4)" }}>
      {["card", "background"].map((background) => (
        <Panel key={background} background={background}>
          {children}
        </Panel>
      ))}
    </div>
  );
}

/** A row of small parts that wraps. */
export function Row({ children }: { children: ReactNode }): ReactNode {
  return (
    <div
      style={{
        display: "flex",
        flexWrap: "wrap",
        alignItems: "center",
        gap: "var(--space-2)",
      }}
    >
      {children}
    </div>
  );
}

/** Explains the asterisk once, as the form fields guideline says. */
export function RequiredNote(): ReactNode {
  return (
    <p style={{ margin: 0, color: "var(--muted-foreground)", fontSize: "var(--text-sm)" }}>
      * Required
    </p>
  );
}

/** A boat list for the Select examples. */
export function Boats(): ReactNode {
  return (
    <>
      <option value="heron">Heron</option>
      <option value="petrel">Petrel</option>
      <option value="tern">Tern</option>
    </>
  );
}
