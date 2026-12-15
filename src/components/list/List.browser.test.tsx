// List rows in a real browser: semantics, the reference spacing, and contrast in every palette
// and mode.
import "../../tokens.css";
import "../../components.css";
import { render } from "vitest-browser-react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { contrast, resolveToken } from "../../../test/color.js";
import { paint, sequentially, textContrast, whileForced } from "../../../test/states.js";
import { PALETTES, THEMES } from "../../tokens/palettes.js";
import { Card } from "../card/Card.js";
import { List } from "./List.js";
import { ListRow, type ListRowTone } from "./ListRow.js";

const root = document.documentElement;

// Read final state colors, not values partway through a transition.
const noTransitions = document.createElement("style");
noTransitions.textContent = "*, *::before, *::after { transition: none !important; }";
document.head.append(noTransitions);

afterEach(() => {
  root.removeAttribute("data-palette");
  root.removeAttribute("data-theme");
});

const TONES: Array<[ListRowTone, string]> = [
  ["positive", "positive"],
  ["warning", "warning"],
  ["danger", "danger"],
  ["info", "info-text"],
];

/** A list of rows that uses every part: a link title, meta, trailing values and every tone. */
function Rows(): React.ReactNode {
  return (
    <List>
      <ListRow title={<a href="#notes">Trip notes</a>} meta="Documents" trailing="12 KB" />
      <ListRow title="Water the plants" meta="Tue" trailing="Due today" />
      {TONES.map(([tone]) => (
        <ListRow
          key={tone}
          title={`Sync ${tone}`}
          trailing={`${tone} status`}
          trailingTone={tone}
        />
      ))}
    </List>
  );
}

describe("List and ListRow", () => {
  it("are a list of list items without bullets", async () => {
    const screen = await render(<Rows />);
    const list = screen.getByRole("list").element();
    expect(list.tagName).toBe("UL");
    expect(screen.getByRole("listitem").elements()).toHaveLength(6);
    const style = getComputedStyle(list);
    expect([style.listStyleType, style.paddingLeft, style.margin]).toEqual(["none", "0px", "0px"]);
  });

  it("match the reference rows: 10px padding, 12px gap, a line under all but the last", async () => {
    const screen = await render(<Rows />);
    const rows = screen.getByRole("listitem").elements();
    const [firstRow] = rows;
    const lastRow = rows.at(-1);
    const topLine = firstRow?.firstElementChild;
    if (
      firstRow === undefined ||
      lastRow === undefined ||
      topLine === null ||
      topLine === undefined
    ) {
      throw new Error("rows not rendered");
    }
    const first = getComputedStyle(firstRow);
    const last = getComputedStyle(lastRow);
    const line = getComputedStyle(topLine);
    expect({
      padding: [first.paddingTop, first.paddingBottom],
      border: [first.borderBottomWidth, first.borderBottomStyle],
      borderColor: paint(first.borderBottomColor).join(),
      lastBorder: last.borderBottomStyle,
      display: line.display,
      justify: line.justifyContent,
      gap: line.columnGap,
    }).toEqual({
      padding: ["10px", "10px"],
      border: ["1px", "solid"],
      borderColor: resolveToken("border").join(),
      lastBorder: "none",
      display: "flex",
      justify: "space-between",
      gap: "12px",
    });
  });

  it("show meta in 14px muted text and keep the trailing value on one line in tabular numbers", async () => {
    const screen = await render(<Rows />);
    const meta = getComputedStyle(screen.getByText("Documents").element());
    const trailing = getComputedStyle(screen.getByText("12 KB").element());
    expect({
      metaSize: meta.fontSize,
      metaColor: paint(meta.color).join(),
      wrap: trailing.whiteSpace,
      numbers: trailing.fontVariantNumeric,
      color: paint(trailing.color).join(),
    }).toEqual({
      metaSize: "14px",
      metaColor: resolveToken("muted-foreground").join(),
      wrap: "nowrap",
      numbers: "tabular-nums",
      color: resolveToken("foreground").join(),
    });
  });

  it("color the trailing text by tone", async () => {
    const screen = await render(<Rows />);
    const colors = TONES.map(([tone]) =>
      paint(getComputedStyle(screen.getByText(`${tone} status`).element()).color).join(),
    );
    expect(colors).toEqual(TONES.map(([, token]) => resolveToken(token).join()));
  });

  it("wrap a long title instead of overflowing, and keep the trailing value whole", async () => {
    const screen = await render(
      <div style={{ inlineSize: "200px" }}>
        <List>
          <ListRow
            title="Asupercalifragilisticexpialidociouslylongfilenamewithoutspaces.txt"
            trailing="1.2 MB"
          />
        </List>
      </div>,
    );
    const row = screen.getByRole("listitem").element();
    const trailing = screen.getByText("1.2 MB").element();
    expect(row.scrollWidth).toBeLessThanOrEqual(row.clientWidth);
    expect(trailing.getBoundingClientRect().right).toBeLessThanOrEqual(
      row.getBoundingClientRect().right + 0.5,
    );
  });

  it("render children below the top line", async () => {
    const screen = await render(
      <List>
        <ListRow title="Backups" trailing="3 of 5">
          <p>Below</p>
        </ListRow>
      </List>,
    );
    const top = screen.getByText("Backups").element().getBoundingClientRect();
    const below = screen.getByText("Below").element().getBoundingClientRect();
    expect(below.top).toBeGreaterThanOrEqual(top.bottom);
  });

  it("show a title link in ink, underlined on hover, with the focus ring", async () => {
    const screen = await render(<Rows />);
    const link = screen.getByRole("link", { name: "Trip notes" }).element();
    const rest = getComputedStyle(link);
    expect(paint(rest.color).join()).toBe(resolveToken("foreground").join());
    expect(rest.textDecorationLine).toBe("none");
    const hover = await whileForced(
      link,
      ["hover"],
      () => getComputedStyle(link).textDecorationLine,
    );
    expect(hover).toBe("underline");
    const ring = await whileForced(link, ["focus", "focus-visible"], () => {
      const style = getComputedStyle(link);
      return [style.outlineStyle, style.outlineWidth, style.outlineOffset].join(" ");
    });
    expect(ring).toBe("solid 2px 2px");
  });
});

const combinations = PALETTES.flatMap((palette) =>
  THEMES.map((theme) => [palette, theme] as const),
);

describe.each(combinations)("%s in %s mode", (palette, theme) => {
  beforeEach(() => {
    root.dataset.palette = palette;
    root.dataset.theme = theme;
  });

  it("keeps every row's text, tone and link at 4.5:1 on a card, and the ring at 3:1", async () => {
    const screen = await render(
      <div style={{ background: "var(--background)", padding: "16px" }}>
        <Card title="Files">
          <Rows />
        </Card>
      </div>,
    );
    const where = `${palette} ${theme} on a card`;
    const texts = [
      "Trip notes",
      "Documents",
      "12 KB",
      "Water the plants",
      "Tue",
      ...TONES.map(([tone]) => `${tone} status`),
    ];
    const failures = texts
      .map((text) => ({ text, ratio: textContrast(screen.getByText(text).element()) }))
      .filter(({ ratio }) => ratio < 4.5)
      .map(({ text, ratio }) => `${where}: ${text} ${ratio.toFixed(2)}:1`);
    const link = screen.getByRole("link", { name: "Trip notes" }).element();
    const [hovered, ring] = await sequentially(
      [["hover"], ["focus", "focus-visible"]] as const,
      async (states) =>
        whileForced(link, states, () => ({
          text: textContrast(link),
          ring: contrast(paint(getComputedStyle(link).outlineColor), resolveToken("card")),
        })),
    );
    if ((hovered?.text ?? 0) < 4.5) {
      failures.push(`${where}: hovered link ${hovered?.text.toFixed(2)}:1`);
    }
    if ((ring?.ring ?? 0) < 3) {
      failures.push(`${where}: focus ring ${ring?.ring.toFixed(2)}:1`);
    }
    expect(failures).toEqual([]);
  });

  it("keeps untoned row text at 4.5:1 on --background", async () => {
    const screen = await render(
      <div style={{ background: "var(--background)", padding: "16px" }}>
        <List>
          <ListRow title="Water the plants" meta="Tue" trailing="Due today" />
        </List>
      </div>,
    );
    const failures = ["Water the plants", "Tue", "Due today"]
      .map((text) => ({ text, ratio: textContrast(screen.getByText(text).element()) }))
      .filter(({ ratio }) => ratio < 4.5)
      .map(({ text, ratio }) => `${palette} ${theme}: ${text} ${ratio.toFixed(2)}:1`);
    expect(failures).toEqual([]);
  });
});
