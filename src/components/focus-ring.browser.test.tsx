// Where tideline moves focus, and whether its ring shows: none after a tap or click, one after a key
// (D-451, D-452). Safari doesn't focus a tapped button, which Playwright's WebKit does, so each case is
// also tapped that way.
import "../tokens.css";
import "../components.css";
import { useState } from "react";
import { flushSync } from "react-dom";
import { page, userEvent } from "vitest/browser";
import { render } from "vitest-browser-react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { findIn } from "../../test/find.js";
import { SLOW } from "../../test/states.js";
import { Button } from "./button/Button.js";
import { DataTable, type DataTableFilters, type DataTableProps } from "./data-table/DataTable.js";
import { Input } from "./field/Input.js";
import { Menu } from "./menu/Menu.js";
import { Popover } from "./popover/Popover.js";
import { Sheet } from "./sheet/Sheet.js";
import { Toast } from "./toast/Toast.js";

/** How someone presses a control. */
type Way = "a tap" | "a tap that doesn't focus the button, as in Safari" | "the keyboard";
const WAYS: Way[] = ["a tap", "a tap that doesn't focus the button, as in Safari", "the keyboard"];

/** Presses a control one of these ways, then lets what follows happen. */
type Press = (name: string | RegExp, role?: "button" | "menuitem") => Promise<void>;

/** Keeps a pressed button from taking focus. */
function keepFocus(event: MouseEvent): void {
  if (event.target instanceof Element && event.target.closest("button, a") !== null) {
    event.preventDefault();
  }
}

const wait = async (ms: number): Promise<void> => new Promise((done) => setTimeout(done, ms));

/** A visible control by its role and name. */
function control(name: string | RegExp, role: "button" | "menuitem" = "button"): HTMLElement {
  const found = page
    .getByRole(role, typeof name === "string" ? { name, exact: true } : { name })
    .elements()
    .find((element) => element.checkVisibility());
  if (!(found instanceof HTMLElement)) {
    throw new Error(`no ${role} "${String(name)}"`);
  }
  return found;
}

function pressBy(way: Way): Press {
  return async (name, role) => {
    await vi.waitFor(() => control(name, role), SLOW);
    const element = control(name, role);
    if (way === "the keyboard") {
      element.focus();
      await userEvent.keyboard("{Enter}");
    } else {
      await userEvent.click(element);
    }
    await wait(50);
  };
}

/** What has focus, by its label or text, and whether its ring shows. */
function focusNow(): { on: string; ring: boolean } {
  const active = document.activeElement;
  return {
    on:
      active === document.body || active === null
        ? "the page"
        : (active.getAttribute("aria-label") ?? active.textContent),
    ring: active?.matches(":focus-visible") ?? false,
  };
}

beforeEach(async () => {
  await page.viewport(390, 800);
});

afterEach(() => {
  document.removeEventListener("mousedown", keepFocus, true);
});

const none = (): void => {};
const ROWS = [
  { id: "cedar", trail: "Cedar Hollow", region: "Foothills" },
  { id: "otter", trail: "Otter Bend", region: "Lowlands" },
];

/** A table whose Edit opens a sheet and Delete a confirmation, with filters and selection. */
function Table({
  width = 360,
  ...props
}: Partial<DataTableProps<(typeof ROWS)[number]>> & { width?: number }): React.ReactNode {
  const [asking, setAsking] = useState<"edit" | "delete" | null>(null);
  const [filters, setFilters] = useState<DataTableFilters>({
    trail: { contains: "e" },
    region: { contains: "o" },
  });
  const close = (): void => setAsking(null);
  return (
    <div style={{ inlineSize: width }}>
      <DataTable
        label="Trails"
        columns={[
          { key: "trail", label: "Trail" },
          { key: "region", label: "Region" },
        ]}
        rows={ROWS}
        rowKey={(row) => row.id}
        loadingLabel="Loading trails"
        empty={{ title: "No trails yet" }}
        filters={filters}
        onFiltersChange={setFilters}
        rowActions={[
          { label: "Edit", onSelect: () => setAsking("edit") },
          { label: "Delete", tone: "danger", onSelect: () => setAsking("delete") },
        ]}
        selectionActions={[{ label: "Edit", onSelect: () => setAsking("edit") }]}
        {...props}
      />
      <Sheet
        open={asking === "edit"}
        onClose={close}
        title="Edit"
        actions={<Button onClick={close}>Cancel</Button>}
      >
        <Input aria-label="Region" />
      </Sheet>
      <Sheet
        open={asking === "delete"}
        onClose={close}
        role="alertdialog"
        title="Delete this trail?"
        actions={<Button onClick={close}>Keep</Button>}
      />
    </div>
  );
}

/** A button that opens a sheet with a text field. */
function SheetPage({ marked = false }: { marked?: boolean }): React.ReactNode {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button onClick={() => setOpen(true)}>Rename</Button>
      <Sheet
        open={open}
        onClose={() => setOpen(false)}
        title="Rename file"
        actions={<Button onClick={() => setOpen(false)}>Save</Button>}
      >
        <Input
          aria-label="Name"
          ref={marked ? (field) => field?.setAttribute("autofocus", "") : undefined}
        />
      </Sheet>
    </>
  );
}

function ToastPage(): React.ReactNode {
  const [shown, setShown] = useState(false);
  return (
    <>
      <Button onClick={() => setShown(true)}>Move photo</Button>
      <Toast
        message={shown ? { text: "Photo moved", action: { label: "Undo", onAction: none } } : null}
        onDismiss={() => setShown(false)}
        duration={60_000}
      />
    </>
  );
}

const CEDAR = /^Cedar Hollow/;

/** Each move: what's drawn, the presses that lead to it, and where focus ends up. */
const MOVES: [
  name: string,
  draw: () => React.ReactNode,
  go: (press: Press) => Promise<void>,
  on: string | RegExp,
][] = [
  [
    "a row, once its details sheet closes",
    () => <Table />,
    async (press) => {
      await press(CEDAR);
      await press("Close");
    },
    CEDAR,
  ],
  [
    "a row, once a sheet its details opened closes",
    () => <Table />,
    async (press) => {
      await press(CEDAR);
      await press("Edit");
      await press("Cancel");
    },
    CEDAR,
  ],
  [
    "a row, once a confirmation closes",
    () => <Table />,
    async (press) => {
      await press(CEDAR);
      await press("Delete");
      await press("Keep");
    },
    CEDAR,
  ],
  [
    "a confirmation's first button, as it opens",
    () => <Table />,
    async (press) => {
      await press(CEDAR);
      await press("Delete");
    },
    "Keep",
  ],
  [
    "the button that opened a sheet",
    () => <SheetPage />,
    async (press) => {
      // Focus is on the button first, as it is once a menu or an earlier sheet has given it back.
      control("Rename").focus();
      await press("Rename");
      await press("Save");
    },
    "Rename",
  ],
  [
    "a menu's first item, as it opens",
    () => <Menu label="File" items={[{ label: "Copy", onSelect: none }]} />,
    async (press) => {
      await press(/^File/);
    },
    "Copy",
  ],
  [
    "a menu's button, after a choice",
    () => <Menu label="File" items={[{ label: "Copy", onSelect: none }]} />,
    async (press) => {
      await press(/^File/);
      await press("Copy", "menuitem");
    },
    /^File/,
  ],
  [
    "a popover's button, once it closes",
    () => <Popover label="Sort">{(close) => <Button onClick={close}>Done</Button>}</Popover>,
    async (press) => {
      await press(/^Sort/);
      await press("Done");
    },
    /^Sort/,
  ],
  [
    "the filter button, once its sheet closes",
    () => <Table />,
    async (press) => {
      await press("Filter and sort, 2 filters on");
      await press("Cancel");
    },
    "Filter and sort, 2 filters on",
  ],
  [
    "a filter's row, after Back",
    () => <Table />,
    async (press) => {
      await press("Filter and sort, 2 filters on");
      await press(/^Region, /);
      await press("Back");
    },
    /^Region, /,
  ],
  [
    "the next chip, once one is removed",
    () => <Table />,
    async (press) => {
      await press(/^Remove Trail/);
    },
    /^Remove Region/,
  ],
  [
    "the bar's checkbox, after Select",
    () => <Table />,
    async (press) => {
      await press("Select");
    },
    "Select all rows",
  ],
  [
    "Select, after ✕",
    () => <Table />,
    async (press) => {
      await press("Select");
      await press("Stop selecting");
    },
    "Select",
  ],
  [
    "the bar's Actions, once a sheet it opened closes",
    () => <Table selected={["cedar"]} />,
    async (press) => {
      await press(/^Actions/);
      await press("Edit", "menuitem");
      await press("Cancel");
    },
    /^Actions/,
  ],
];

describe.each(MOVES)("focus moves to %s", (_, draw, go, on) => {
  it.each(WAYS)("after %s", async (way) => {
    if (way === WAYS[1]) {
      document.addEventListener("mousedown", keepFocus, true);
    }
    await render(draw());
    await go(pressBy(way));

    const landed = (): boolean =>
      typeof on === "string" ? focusNow().on === on : on.test(focusNow().on);
    await vi.waitFor(() => expect(landed(), `focus is on ${focusNow().on}`).toBe(true), SLOW);
    expect(focusNow().ring).toBe(way === "the keyboard");
  });
});

describe("a toast's action", () => {
  it.each(WAYS)("gives focus back after %s", async (way) => {
    await render(<ToastPage />);
    const press = pressBy(way);
    await press("Move photo");
    // The toast remembers what had focus before it, so focus goes from one to the other.
    control("Move photo").focus();
    control("Undo").focus();
    if (way === "the keyboard") {
      await userEvent.keyboard("{Enter}");
    } else {
      await userEvent.click(control("Undo"));
    }
    await vi.waitFor(
      () => expect(focusNow()).toEqual({ on: "Move photo", ring: way === "the keyboard" }),
      SLOW,
    );
  });
});

/** The first row's ring, as drawn. */
const outline = (): string =>
  getComputedStyle(findIn('.tl-data-table__stacked-row[data-key="cedar"]')).outlineStyle;

describe("a row's ring itself", () => {
  it("isn't drawn after taps, and is after Escape on a sheet a tap opened", async () => {
    document.addEventListener("mousedown", keepFocus, true);
    await render(<Table />);
    const press = pressBy("a tap");
    await press(CEDAR);
    await press("Edit");
    await press("Cancel");
    expect([focusNow().on.startsWith("Cedar"), outline()]).toEqual([true, "none"]);
    await press(CEDAR);
    await press("Edit");
    await userEvent.keyboard("{Escape}");
    await vi.waitFor(() => expect(document.querySelector("dialog[open]")).toBeNull(), SLOW);
    expect([focusNow().on.startsWith("Cedar"), outline()]).toEqual([true, "solid"]);
  });

  it("isn't drawn after typing in the sheet, then a tap", async () => {
    document.addEventListener("mousedown", keepFocus, true);
    await render(<Table />);
    const press = pressBy("a tap");
    await press(CEDAR);
    await press("Edit");
    await userEvent.type(page.getByRole("textbox", { name: "Region" }), "Coast");
    await press("Cancel");
    expect([focusNow().on.startsWith("Cedar"), outline()]).toEqual([true, "none"]);
  });

  it("isn't drawn on a row held to select it", async () => {
    await render(<Table />);
    const row = findIn('.tl-data-table__stacked-row[data-key="otter"]');
    const box = row.getBoundingClientRect();
    row.dispatchEvent(
      new PointerEvent("pointerdown", {
        bubbles: true,
        isPrimary: true,
        pointerType: "touch",
        clientX: box.left + 20,
        clientY: box.top + 20,
      }),
    );
    await vi.waitFor(() => expect(row.getAttribute("aria-checked")).toBe("true"), SLOW);
    expect([document.activeElement, getComputedStyle(row).outlineStyle]).toEqual([row, "none"]);
  });
});

/** A sheet that its Refresh closes and opens again in the same moment. */
function RefreshedSheet(): React.ReactNode {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button onClick={() => setOpen(true)}>Rename</Button>
      <Sheet
        open={open}
        onClose={() => setOpen(false)}
        title="Rename file"
        actions={
          <Button
            onClick={() => {
              flushSync(() => setOpen(false));
              flushSync(() => setOpen(true));
            }}
          >
            Refresh
          </Button>
        }
      />
    </>
  );
}

it("a sheet that closes and reopens at once still gives focus back when it closes", async () => {
  await render(<RefreshedSheet />);
  const press = pressBy("the keyboard");
  await press("Rename");
  const dialog = findIn("dialog");
  let closes = 0;
  dialog.addEventListener("close", () => {
    closes += 1;
  });
  await press("Refresh");
  // Its `close` event came once it was open again.
  await vi.waitFor(() => expect(closes).toBe(1), SLOW);
  expect(dialog.hasAttribute("open")).toBe(true);
  await userEvent.keyboard("{Escape}");
  await vi.waitFor(() => expect(dialog.hasAttribute("open")).toBe(false), SLOW);
  await vi.waitFor(() => expect(focusNow()).toEqual({ on: "Rename", ring: true }), SLOW);
});

it("a sheet the browser closes by itself gives focus back too", async () => {
  await render(<SheetPage />);
  control("Rename").focus();
  await userEvent.keyboard("{Enter}");
  const dialog = document.querySelector("dialog");
  await vi.waitFor(() => expect(dialog?.open).toBe(true), SLOW);
  // As after a second Escape that a browser won't let the page hold back.
  dialog?.close();
  await vi.waitFor(() => expect(focusNow()).toEqual({ on: "Rename", ring: true }), SLOW);
});

it("a tap on the backdrop gives focus back with no ring", async () => {
  await render(<SheetPage />);
  control("Rename").focus();
  await pressBy("a tap")("Rename");
  await userEvent.click(page.getByRole("dialog"), { position: { x: 100, y: -50 } });
  await vi.waitFor(() => expect(focusNow()).toEqual({ on: "Rename", ring: false }), SLOW);
});

it("a row's ⋯ menu that closes for a load gives focus back with no ring after a tap", async () => {
  await page.viewport(1000, 800);
  const screen = await render(<Table width={900} />);
  await pressBy("a tap")("Actions for Cedar Hollow");
  await expect.poll(() => focusNow().on).toBe("Edit");
  await screen.rerender(<Table width={900} loading />);
  await vi.waitFor(
    () => expect(focusNow()).toEqual({ on: "Actions for Cedar Hollow", ring: false }),
    SLOW,
  );
});

it("a text field keeps its ring after a tap (D-451)", async () => {
  await render(<SheetPage marked />);
  await pressBy("a tap")("Rename");
  expect(focusNow()).toEqual({ on: "Name", ring: true });
});

it("focus still goes back in a browser that doesn't know focusVisible", async () => {
  const known: unknown = Object.getOwnPropertyDescriptor(HTMLElement.prototype, "focus")?.value;
  if (typeof known !== "function") {
    throw new Error("no focus()");
  }
  // What such a browser does: it reads only the options it knows.
  const focus = vi.spyOn(HTMLElement.prototype, "focus").mockImplementation(function old(
    this: HTMLElement,
    options?: FocusOptions,
  ) {
    Reflect.apply(known, this, [{ preventScroll: options?.preventScroll ?? false }]);
  });
  try {
    await render(<Table />);
    const press = pressBy("a tap");
    await press(CEDAR);
    await press("Edit");
    await press("Cancel");
    expect(focusNow().on).toMatch(CEDAR);
  } finally {
    focus.mockRestore();
  }
});
