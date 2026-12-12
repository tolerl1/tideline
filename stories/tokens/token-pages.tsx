// The catalog's token pages. Every value is read live from the CSS, so the pages follow the
// toolbar and show a new palette with no change here.
import { useLayoutEffect, useState, type CSSProperties, type ReactNode } from "react";
import { contrast, resolveToken, toHex } from "../../test/color.js";
import { CONTRAST_PAIRS, CORE_COLOR_TOKENS, DERIVED_COLOR_TOKENS } from "../../test/token-names.js";
import type { ThemeChoice } from "../../src/index.js";

/** Made-up sample text for type and contrast samples. */
export const SAMPLE_TEXT = "Low tide at 6:42. The shore path is open until noon.";

/** Recomputes `read()` whenever the palette or mode changes. */
function useLive<T>(choice: ThemeChoice, read: () => T): T | undefined {
  const [value, setValue] = useState<T>();
  useLayoutEffect(() => {
    setValue(read());
    // `read` is a fresh closure every render; the choice is what changes its result.
  }, [choice.palette, choice.mode]);
  return value;
}

const table: CSSProperties = {
  borderCollapse: "collapse",
  width: "100%",
  background: "var(--card)",
  color: "var(--card-foreground)",
  fontSize: "var(--text-sm)",
};
const cell: CSSProperties = {
  borderBottom: "1px solid var(--border)",
  padding: "var(--space-2) var(--space-3)",
  textAlign: "left",
  verticalAlign: "middle",
};
const mono: CSSProperties = { fontFamily: "var(--font-mono)" };

function Section({ title, children }: { title: string; children: ReactNode }): ReactNode {
  return (
    <section style={{ marginBlockEnd: "var(--space-8)" }}>
      <h2 style={{ fontSize: "var(--text-xl)", fontWeight: "var(--weight-semibold)" }}>{title}</h2>
      {children}
    </section>
  );
}

function ColorTable({
  title,
  tokens,
  choice,
}: {
  title: string;
  tokens: readonly string[];
  choice: ThemeChoice;
}): ReactNode {
  const values = useLive(choice, () => tokens.map((token) => toHex(resolveToken(token))));
  return (
    <Section title={title}>
      <table style={table}>
        <thead>
          <tr>
            <th style={cell}>Swatch</th>
            <th style={cell}>Token</th>
            <th style={cell}>Resolved value</th>
          </tr>
        </thead>
        <tbody>
          {tokens.map((token, index) => (
            <tr key={token} data-token={token}>
              <td style={cell}>
                <span
                  style={{
                    display: "inline-block",
                    inlineSize: "var(--space-10)",
                    blockSize: "var(--space-6)",
                    borderRadius: "var(--radius-sm)",
                    border: "1px solid var(--border)",
                    background: `var(--${token})`,
                  }}
                />
              </td>
              <td style={{ ...cell, ...mono }}>--{token}</td>
              <td style={{ ...cell, ...mono }} data-value>
                {values?.[index] ?? ""}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </Section>
  );
}

/** Every core and derived color token with its live value. */
export function ColorTokens({ choice }: { choice: ThemeChoice }): ReactNode {
  return (
    <>
      <ColorTable
        title="Core colors (set by each palette)"
        tokens={CORE_COLOR_TOKENS}
        choice={choice}
      />
      <ColorTable title="Derived roles" tokens={DERIVED_COLOR_TOKENS} choice={choice} />
    </>
  );
}

const SPACING = ["1", "2", "3", "4", "5", "6", "8", "10", "12", "16"];
const RADII = ["sm", "md", "lg", "xl", "2xl", "full"];
const SIZES = ["xs", "sm", "base", "lg", "xl", "2xl", "3xl"];
const WEIGHTS = ["regular", "medium", "semibold", "bold"];
const SHADOWS = ["sm", "md", "lg"];

/** A row label plus the token's live value. */
function Label({ token, choice }: { token: string; choice: ThemeChoice }): ReactNode {
  const value = useLive(choice, () =>
    getComputedStyle(document.documentElement).getPropertyValue(`--${token}`).trim(),
  );
  return (
    <span
      style={{
        ...mono,
        color: "var(--muted-foreground)",
        minInlineSize: "16rem",
        display: "inline-block",
      }}
      data-token={token}
    >
      --{token}: {value ?? ""}
    </span>
  );
}

const row: CSSProperties = {
  display: "flex",
  flexWrap: "wrap",
  alignItems: "center",
  gap: "var(--space-4)",
  paddingBlock: "var(--space-2)",
};

/** Spacing, radius, type and shadow scales. */
export function Scales({ choice }: { choice: ThemeChoice }): ReactNode {
  return (
    <>
      <Section title="Spacing">
        {SPACING.map((step) => (
          <div key={step} style={row}>
            <Label token={`space-${step}`} choice={choice} />
            <span
              style={{
                blockSize: "var(--space-3)",
                inlineSize: `var(--space-${step})`,
                background: "var(--accent)",
              }}
            />
          </div>
        ))}
      </Section>
      <Section title="Radius">
        {RADII.map((step) => (
          <div key={step} style={row}>
            <Label token={`radius-${step}`} choice={choice} />
            <span
              style={{
                inlineSize: "var(--space-16)",
                blockSize: "var(--space-10)",
                background: "var(--card)",
                border: "1px solid var(--input)",
                borderRadius: `var(--radius-${step})`,
              }}
            />
          </div>
        ))}
      </Section>
      <Section title="Type sizes">
        {SIZES.map((step) => (
          <div key={step} style={row}>
            <Label token={`text-${step}`} choice={choice} />
            <span style={{ fontSize: `var(--text-${step})`, lineHeight: "var(--leading-tight)" }}>
              {SAMPLE_TEXT}
            </span>
          </div>
        ))}
      </Section>
      <Section title="Weights">
        {WEIGHTS.map((step) => (
          <div key={step} style={row}>
            <Label token={`weight-${step}`} choice={choice} />
            <span style={{ fontWeight: `var(--weight-${step})` }}>{SAMPLE_TEXT}</span>
          </div>
        ))}
      </Section>
      <Section title="Shadows">
        <div
          style={{
            display: "flex",
            gap: "var(--space-8)",
            padding: "var(--space-4)",
            background: "var(--background)",
          }}
        >
          {SHADOWS.map((step) => (
            <div
              key={step}
              data-token={`shadow-${step}`}
              style={{
                inlineSize: "10rem",
                padding: "var(--space-4)",
                background: "var(--card)",
                borderRadius: "var(--radius-lg)",
                boxShadow: `var(--shadow-${step})`,
              }}
            >
              <span style={mono}>--shadow-{step}</span>
            </div>
          ))}
        </div>
      </Section>
    </>
  );
}

/** Every tested contrast pair, with its live ratio and whether it passes. */
export function ContrastPairs({ choice }: { choice: ThemeChoice }): ReactNode {
  const ratios = useLive(choice, () =>
    CONTRAST_PAIRS.map(([fg, bg]) => contrast(resolveToken(fg), resolveToken(bg))),
  );
  return (
    <Section title="Contrast pairs">
      <p style={{ color: "var(--muted-foreground)" }}>
        Text needs 4.5:1 and UI parts (focus ring, input borders) need 3:1. These are the pairs the
        color rules allow; the test suite checks them in every palette and mode.
      </p>
      <table style={table}>
        <thead>
          <tr>
            <th style={cell}>Sample</th>
            <th style={cell}>Foreground on background</th>
            <th style={cell}>Ratio</th>
            <th style={cell}>Minimum</th>
            <th style={cell}>Result</th>
          </tr>
        </thead>
        <tbody>
          {CONTRAST_PAIRS.map(([fg, bg, minimum], index) => {
            const ratio = ratios?.[index];
            const passes = ratio !== undefined && ratio >= minimum;
            return (
              <tr key={`${fg}/${bg}`} data-pair={`${fg}/${bg}`}>
                <td style={{ ...cell, background: `var(--${bg})`, color: `var(--${fg})` }}>
                  {minimum >= 4.5 ? (
                    "Shore path open"
                  ) : (
                    <span
                      style={{
                        display: "inline-block",
                        inlineSize: "var(--space-8)",
                        blockSize: "var(--space-4)",
                        border: `2px solid var(--${fg})`,
                        borderRadius: "var(--radius-sm)",
                      }}
                    />
                  )}
                </td>
                <td style={{ ...cell, ...mono }}>
                  --{fg} on --{bg}
                </td>
                <td style={{ ...cell, ...mono }} data-ratio>
                  {ratio === undefined ? "" : `${ratio.toFixed(2)}:1`}
                </td>
                <td style={{ ...cell, ...mono }}>{minimum}:1</td>
                <td style={cell} data-result>
                  {ratio === undefined ? "" : passes ? "✓ Pass" : "✗ Fail"}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </Section>
  );
}
