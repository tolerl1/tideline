// The row above a wide table in a real browser: the search field, the selection bar and View share one
// height and line up, and the bar's buttons keep their tap areas (D-511, D-512).
import "../../tokens.css";
import "../../components.css";
import { page } from "vitest/browser";
import { render } from "vitest-browser-react";
import { describe, expect, it } from "vitest";
import { hasTouch, isIphone, setTouch } from "../../../test/emulate.js";
import { findIn } from "../../../test/find.js";
import { DataTable, type DataTableProps, type DataTableSelectionAction } from "./DataTable.js";

interface Tool {
  id: string;
  name: string;
  place: string;
}

const TOOLS: Tool[] = [
  { id: "t1", name: "Hammer", place: "Shed" },
  { id: "t2", name: "Ladder", place: "Garage" },
];
const nothing = (): void => {};
const FEW: DataTableSelectionAction<Tool>[] = [
  { label: "Edit", onSelect: nothing },
  { label: "Delete", tone: "danger", onSelect: nothing },
];
/** Enough for a line of its own below search, 620px wide. */
const SOME: DataTableSelectionAction<Tool>[] = [
  ...FEW,
  { label: "Move to another place", onSelect: nothing },
];
const MANY: DataTableSelectionAction<Tool>[] = [
  ...SOME,
  { label: "Export as a spreadsheet", onSelect: nothing },
  { label: "Lend to a neighbor", onSelect: nothing },
  { label: "Print the labels", onSelect: nothing },
];

/** A table in a box of its own width, with the toolbar's parts a test asks for. */
function Tools({
  dir,
  width = 900,
  ...props
}: Partial<DataTableProps<Tool>> & { dir: "ltr" | "rtl"; width?: number }): React.ReactNode {
  // Clear of the page's top edge, which would cut a tap area off.
  return (
    <div dir={dir} style={{ inlineSize: `${width}px`, marginBlockStart: "40px" }}>
      <DataTable
        label="Tools"
        loadingLabel="Loading tools"
        empty={{ title: "No tools yet" }}
        rows={TOOLS}
        rowKey={(tool) => tool.id}
        columns={[
          { key: "name", label: "Tool" },
          { key: "place", label: "Place" },
        ]}
        selectionActions={FEW}
        {...props}
      />
    </div>
  );
}

const SEARCH = ".tl-data-table__tools > .tl-input-group";
const BAR = ".tl-data-table__bar";
const VIEW = ".tl-data-table__view > .tl-button";

/** A part's top, from the toolbar's, and its height. */
function placeOf(selector: string): [top: number, height: number] {
  const box = findIn(selector).getBoundingClientRect();
  const top = box.top - findIn(".tl-data-table__toolbar").getBoundingClientRect().top;
  return [Math.round(top * 10) / 10, Math.round(box.height * 10) / 10];
}

/** How much height of a button, through its middle, takes a tap. */
function tapHeight(button: Element): number {
  button.scrollIntoView({ block: "center", inline: "center" });
  const box = button.getBoundingClientRect();
  const x = box.left + box.width / 2;
  const step = 0.25;
  let hits = 0;
  for (let y = box.top - 30; y < box.bottom + 30; y += step) {
    if (document.elementFromPoint(x, y)?.closest("button") === button) {
      hits += 1;
    }
  }
  return hits * step;
}

/** The screens a wide table shows on. Desktop WebKit has no touch screen; an iPhone always is one. */
const SCREENS: Array<[name: string, setUp: () => Promise<void>]> = [
  ...(isIphone
    ? []
    : ([["with a mouse", async () => page.viewport(1280, 800)]] satisfies Array<
        [string, () => Promise<void>]
      >)),
  ["at 760px", async () => page.viewport(760, 800)],
  ...(hasTouch
    ? ([
        [
          "on a touch screen",
          async () => {
            await page.viewport(1280, 800);
            await setTouch(true);
          },
        ],
      ] satisfies Array<[string, () => Promise<void>]>)
    : []),
];

/** Where tap areas are 44px: a narrow window, and a touch screen at any width. */
const TAP_SCREENS = SCREENS.filter(([name]) => name !== "with a mouse");

describe.each(["ltr", "rtl"] as const)("the row above a wide table, %s", (dir) => {
  describe.each(SCREENS)("%s", (_name, setUp) => {
    it.each(["comfortable", "compact"] as const)(
      "is 44px tall and level throughout, %s",
      async (density) => {
        await setUp();
        const view = { defaultView: { density } };
        const screen = await render(<Tools dir={dir} {...view} searchLabel="Search tools" />);
        expect([placeOf(SEARCH), placeOf(VIEW)]).toEqual([
          [0, 44],
          [0, 44],
        ]);
        await screen.rerender(
          <Tools dir={dir} {...view} searchLabel="Search tools" selected={["t1"]} />,
        );
        await expect.poll(() => document.querySelector(BAR)).not.toBeNull();
        expect([placeOf(SEARCH), placeOf(BAR), placeOf(VIEW)]).toEqual([
          [0, 44],
          [0, 44],
          [0, 44],
        ]);
        await screen.rerender(<Tools dir={dir} {...view} selected={["t1"]} />);
        expect([placeOf(BAR), placeOf(VIEW)]).toEqual([
          [0, 44],
          [0, 44],
        ]);
        await screen.rerender(<Tools dir={dir} {...view} />);
        expect(placeOf(VIEW)).toEqual([0, 44]);
      },
    );

    it("keeps View level with search when the bar takes its own line", async () => {
      await setUp();
      await render(
        <Tools
          dir={dir}
          width={620}
          searchLabel="Search tools"
          selectionActions={SOME}
          selected={["t1"]}
        />,
      );
      const bar = findIn(BAR);
      await expect.poll(() => bar.dataset["wrapped"]).toBe("");
      expect([placeOf(SEARCH), placeOf(VIEW), placeOf(BAR)]).toEqual([
        [0, 44],
        [0, 44],
        [52, 44],
      ]);
    });

    it("keeps View at the top of a bar whose own buttons wrap", async () => {
      await setUp();
      await render(<Tools dir={dir} width={620} selectionActions={MANY} selected={["t1"]} />);
      expect(placeOf(BAR)[0]).toBe(0);
      expect(placeOf(BAR)[1]).toBeGreaterThan(44);
      expect(placeOf(VIEW)).toEqual([0, 44]);
    });
  });

  it.each(TAP_SCREENS)(
    "gives each button in the bar a 44px tap area %s, also when they wrap",
    async (_name, setUp) => {
      await setUp();
      const screen = await render(<Tools dir={dir} selected={["t1"]} />);
      const areas = (): number[] =>
        [...document.querySelectorAll(`${BAR} button`)].map((button) => tapHeight(button));
      expect(areas()).toHaveLength(3);
      expect(Math.min(...areas())).toBeGreaterThanOrEqual(43.75);
      // Each point is one button's alone, so two lines of 44px areas don't overlap.
      await screen.rerender(
        <Tools dir={dir} width={620} selectionActions={MANY} selected={["t1"]} />,
      );
      expect(placeOf(BAR)[1]).toBeGreaterThan(44);
      expect(areas()).toHaveLength(7);
      expect(Math.min(...areas())).toBeGreaterThanOrEqual(43.75);
    },
  );

  it("leaves the phone's row as it was: search and Select 44px, select mode's bar 50px", async () => {
    await page.viewport(390, 800);
    const screen = await render(<Tools dir={dir} width={360} searchLabel="Search tools" />);
    const select = ".tl-data-table__select-button";
    expect([placeOf(SEARCH), placeOf(select)]).toEqual([
      [0, 44],
      [0, 44],
    ]);
    await screen.getByRole("button", { name: "Select", exact: true }).click();
    await expect.poll(() => document.querySelector(".tl-data-table__select-bar")).not.toBeNull();
    expect(placeOf(".tl-data-table__select-bar")).toEqual([0, 50]);
  });
});
