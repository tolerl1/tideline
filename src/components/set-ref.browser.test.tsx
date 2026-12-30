// The caller's ref on every component that needs its element itself too: a callback's own cleanup runs, as
// React does since 19, and one without a cleanup gets `null`.
import { render } from "vitest-browser-react";
import { describe, expect, it } from "vitest";
import { DateField } from "./calendar/DateField.js";
import { DataTable } from "./data-table/DataTable.js";
import { Input } from "./field/Input.js";
import { BottomNav } from "./nav/BottomNav.js";
import { Checkbox } from "./selection/Checkbox.js";
import { Sheet } from "./sheet/Sheet.js";

type AnyRef = (element: HTMLElement | null) => void | (() => void);

const CASES: [string, (ref: AnyRef) => React.ReactNode][] = [
  ["Input", (ref) => <Input ref={ref} aria-label="Name" />],
  ["DateField", (ref) => <DateField ref={ref} aria-label="Due" />],
  ["Checkbox", (ref) => <Checkbox ref={ref} label="Done" />],
  ["BottomNav", (ref) => <BottomNav ref={ref} items={[{ href: "#home", label: "Home" }]} />],
  [
    "Sheet",
    (ref) => (
      <Sheet ref={ref} open={false} onClose={() => {}} title="Rename file">
        Names
      </Sheet>
    ),
  ],
  [
    "DataTable",
    (ref) => (
      <DataTable
        ref={ref}
        label="Files"
        columns={[{ key: "name", label: "Name" }]}
        rows={[{ name: "Notes" }]}
        rowKey={(row) => row.name}
        loadingLabel="Loading files"
        empty={{ title: "No files yet" }}
      />
    ),
  ],
];

describe.each(CASES)("%s's ref", (_, draw) => {
  it("runs the callback's own cleanup, and never calls it with null", async () => {
    let on = 0;
    const seen: string[] = [];
    const screen = await render(
      draw((element) => {
        seen.push(element === null ? "null" : "element");
        on += 1;
        return () => {
          on -= 1;
        };
      }),
    );
    expect(on).toBe(1);
    await screen.unmount();
    expect(on).toBe(0);
    expect(seen).not.toContain("null");
  });

  it("gives a callback without a cleanup null", async () => {
    const seen: (HTMLElement | null)[] = [];
    const first = await render(draw((element) => void seen.push(element)));
    expect(seen.at(-1)).toBeInstanceOf(HTMLElement);
    await first.unmount();
    expect(seen.at(-1)).toBeNull();
  });
});

it("empties a ref object as its element goes", async () => {
  const ref: React.RefObject<HTMLInputElement | null> = { current: null };
  const screen = await render(<Input ref={ref} aria-label="Name" />);
  expect(ref.current).toBeInstanceOf(HTMLInputElement);
  await screen.unmount();
  expect(ref.current).toBeNull();
});
