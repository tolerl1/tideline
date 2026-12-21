// DataTable with an app's sheet opened from it: when the sheet closes and the app then removes the
// rows, or only clears the selection, focus stays in the table, wide and stacked (F16a, D-423).
import "../../tokens.css";
import "../../components.css";
import { useState } from "react";
import { page, userEvent } from "vitest/browser";
import { render } from "vitest-browser-react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { parkPointer } from "../../../test/states.js";
import { Button } from "../button/Button.js";
import { Sheet } from "../sheet/Sheet.js";
import { DataTable, type DataTableColumn } from "./DataTable.js";

interface Trail {
  id: string;
  trail: string;
  region: string;
  report: string;
}

const TRAILS: Trail[] = [
  { id: "t1", trail: "Cedar Hollow", region: "Foothills", report: "2026-12-14" },
  { id: "t2", trail: "Lantern Ridge", region: "North Ridge", report: "2026-12-11" },
  { id: "t3", trail: "Otter Bend", region: "River Valley", report: "2026-12-02" },
  { id: "t4", trail: "Fern Gully", region: "Foothills", report: "2026-11-28" },
];

const COLUMNS: DataTableColumn<Trail>[] = [
  { key: "trail", label: "Trail" },
  { key: "region", label: "Region" },
  { key: "report", label: "Last report", type: "date" },
];

/**
 * A table whose Delete and Edit actions ask in a sheet. Confirm closes the sheet, then a moment later,
 * as a server would answer, removes the rows (Delete) or only clears the selection (Edit).
 */
function Asking({ width }: { width: number }): React.ReactNode {
  const [rows, setRows] = useState(TRAILS);
  const [selected, setSelected] = useState<readonly string[]>([]);
  const [asking, setAsking] = useState<{ what: "delete" | "edit"; ids: string[] } | null>(null);
  const ask = (what: "delete" | "edit", chosen: readonly Trail[]): void =>
    setAsking({ what, ids: chosen.map((row) => row.id) });
  const confirm = (): void => {
    const done = asking;
    setAsking(null);
    setTimeout(() => {
      if (done?.what === "delete") {
        setRows((shown) => shown.filter((row) => !done.ids.includes(row.id)));
      }
      setSelected([]);
    }, 50);
  };
  return (
    <div style={{ inlineSize: width }}>
      <DataTable
        label="Trails"
        columns={COLUMNS}
        rows={rows}
        rowKey={(row) => row.id}
        loadingLabel="Loading trails"
        empty={{ title: "No trails yet" }}
        searchLabel="Search trails"
        selected={selected}
        onSelectionChange={setSelected}
        selectionActions={[
          { label: "Edit", onSelect: (chosen) => ask("edit", chosen) },
          { label: "Delete", tone: "danger", onSelect: (chosen) => ask("delete", chosen) },
        ]}
        rowActions={[{ label: "Delete", tone: "danger", onSelect: (row) => ask("delete", [row]) }]}
      />
      <Sheet
        open={asking !== null}
        onClose={() => setAsking(null)}
        role="alertdialog"
        title="Are you sure?"
        actions={
          <>
            <Button variant="outline" size="lg" onClick={() => setAsking(null)}>
              Cancel
            </Button>
            <Button variant="danger" size="lg" onClick={confirm}>
              Confirm
            </Button>
          </>
        }
      />
    </div>
  );
}

/** Whether focus is inside the table's own element, not on the page or in a sheet. */
function inTable(): boolean {
  const active = document.activeElement;
  return (
    active !== null &&
    active !== document.body &&
    active.closest(".tl-data-table") !== null &&
    active.closest("dialog") === null
  );
}

const trailsShown = (): string[] =>
  [...document.querySelectorAll<HTMLElement>("[data-key]")].map((row) => row.dataset["key"] ?? "");

/** Confirms in the open sheet, then waits for the app's change to land. */
async function confirmAndWait(
  screen: Awaited<ReturnType<typeof render>>,
  landed: () => boolean,
): Promise<void> {
  const sheet = screen.getByRole("alertdialog");
  await expect.element(sheet).toBeVisible();
  await userEvent.click(sheet.getByRole("button", { name: "Confirm" }));
  await vi.waitFor(() => expect(landed()).toBe(true));
  // Give the table its turn after the change.
  await new Promise((resolve) => requestAnimationFrame(resolve));
}

beforeEach(async () => {
  await parkPointer();
});

describe("wide", () => {
  beforeEach(async () => {
    await page.viewport(1280, 800);
  });

  it("keeps focus in the table after a row's ⋯ Delete removes the row", async () => {
    const screen = await render(<Asking width={1000} />);
    await userEvent.click(screen.getByRole("button", { name: "Actions for Lantern Ridge" }));
    await userEvent.click(screen.getByRole("menuitem", { name: "Delete" }));
    await confirmAndWait(screen, () => !trailsShown().includes("t2"));
    expect(inTable()).toBe(true);
  });

  it.each([
    ["Delete removes the rows", "Delete", () => !trailsShown().includes("t1")],
    [
      "Edit only clears the selection",
      "Edit",
      () => document.querySelector("tbody input:checked") === null,
    ],
  ])("keeps focus in the table when the bar's %s", async (_name, action, landed) => {
    const screen = await render(<Asking width={1000} />);
    await userEvent.click(screen.getByRole("checkbox", { name: "Select Cedar Hollow" }));
    await userEvent.click(screen.getByRole("checkbox", { name: "Select Otter Bend" }));
    await userEvent.click(screen.getByRole("toolbar").getByRole("button", { name: action }));
    await confirmAndWait(screen, landed);
    expect(screen.getByRole("toolbar").query()).toBeNull();
    expect(inTable()).toBe(true);
  });
});

describe("stacked", () => {
  beforeEach(async () => {
    await page.viewport(390, 800);
  });

  it.each([
    ["Delete removes the rows", "Delete", () => !trailsShown().includes("t1")],
    [
      "Edit only clears the selection",
      "Edit",
      () => document.querySelector("[aria-selected='true']") === null,
    ],
  ])("keeps focus in the table when select mode's %s", async (_name, action, landed) => {
    const screen = await render(<Asking width={360} />);
    await userEvent.click(screen.getByRole("button", { name: "Select", exact: true }));
    await userEvent.click(screen.getByText("Cedar Hollow"));
    await userEvent.click(screen.getByText("Otter Bend"));
    await userEvent.click(screen.getByRole("button", { name: "Actions" }));
    await userEvent.click(screen.getByRole("menuitem", { name: action }));
    await confirmAndWait(screen, landed);
    expect(inTable()).toBe(true);
  });

  it("keeps focus in the table after the details sheet's Delete removes the row", async () => {
    const screen = await render(<Asking width={360} />);
    await userEvent.click(screen.getByText("Lantern Ridge"));
    const details = screen.getByRole("dialog", { name: "Lantern Ridge" });
    await expect.element(details).toBeVisible();
    await userEvent.click(details.getByRole("button", { name: "Delete" }));
    await confirmAndWait(screen, () => !trailsShown().includes("t2"));
    expect(inTable()).toBe(true);
  });
});
