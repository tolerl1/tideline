// The data table's patterns in a real browser (F16b): delete with a confirmation and Undo, and one
// edit form for any number of rows, wide and on a phone.
import "../../src/tokens.css";
import "../../src/components.css";
import { page, userEvent } from "vitest/browser";
import { render } from "vitest-browser-react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { parkPointer, sequentially } from "../../test/states.js";
import { changedFields, TRAILS, TrailPatterns, words, type Changes } from "./table-patterns.js";

type Call = { delete: string[] } | { update: string[]; changes: Changes };
type Screen = Awaited<ReturnType<typeof render>>;

/** The patterns, with every call to the made-up server recorded. */
async function show(
  props: { initialSelected?: string[]; toastDuration?: number } = {},
): Promise<{ screen: Screen; calls: Call[] }> {
  const calls: Call[] = [];
  const screen = await render(
    <TrailPatterns toastDuration={60_000} {...props} onServer={(call) => calls.push(call)} />,
  );
  return { screen, calls };
}

/** The keys of the rows on show, in order. */
const shown = (): string[] =>
  [...document.querySelectorAll<HTMLElement>(".tl-data-table [data-key]")].map(
    (row) => row.dataset["key"] ?? "",
  );
/** The keys of the selected rows. */
const ticked = (): string[] =>
  [
    ...document.querySelectorAll<HTMLElement>(".tl-data-table [data-key][aria-selected='true']"),
  ].map((row) => row.dataset["key"] ?? "");
/** Whether focus is in the table, not on the page or in a sheet. */
function inTable(): boolean {
  const active = document.activeElement;
  return (
    active !== null &&
    active !== document.body &&
    active.closest(".tl-data-table") !== null &&
    active.closest("dialog") === null
  );
}
const toastText = (): string => document.querySelector(".tl-toast__text")?.textContent ?? "";

/** The wide selection bar's button. */
const barButton = (screen: Screen, name: string) =>
  screen.getByRole("toolbar").getByRole("button", { name });

async function tick(screen: Screen, ...trails: string[]): Promise<void> {
  await sequentially(trails, (trail) =>
    userEvent.click(screen.getByRole("checkbox", { name: `Select ${trail}` })),
  );
}

/** Finds the open alertdialog, once it has settled. */
async function confirmation(screen: Screen) {
  const dialog = screen.getByRole("alertdialog");
  await expect.element(dialog).toBeVisible();
  return dialog;
}

/** The open edit form. */
async function editForm(screen: Screen) {
  const dialog = screen.getByRole("dialog", { name: "Edit" });
  await expect.element(dialog).toBeVisible();
  // Measure the settled panel, not a frame of its opening.
  await Promise.all(
    dialog
      .element()
      .getAnimations({ subtree: true })
      .map((animation) => animation.finished),
  );
  return dialog;
}

const field = (screen: Screen, label: string): HTMLInputElement | HTMLSelectElement => {
  const element = screen.getByRole("dialog", { name: "Edit" }).getByLabelText(label).element();
  if (!(element instanceof HTMLInputElement || element instanceof HTMLSelectElement)) {
    throw new Error(`no field ${label}`);
  }
  return element;
};
/** A select in the edit form. */
const select = (screen: Screen, label: string): HTMLSelectElement => {
  const element = field(screen, label);
  if (!(element instanceof HTMLSelectElement)) {
    throw new Error(`${label} isn't a select`);
  }
  return element;
};

beforeEach(async () => {
  await page.viewport(1280, 800);
  await parkPointer();
});

describe("the words", () => {
  it("say one trail apart from many", () => {
    expect([words.ask(1), words.deleted(1), words.updated(1)]).toEqual([
      "Delete this trail?",
      "Trail deleted",
      "1 trail updated",
    ]);
    expect([words.ask(2), words.deleted(2), words.updated(3)]).toEqual([
      "Delete 2 trails?",
      "2 trails deleted",
      "3 trails updated",
    ]);
  });
});

describe("delete", () => {
  it("asks first, with Cancel focused, for the rows in the bar or one row's ⋯", async () => {
    const { screen } = await show();
    await tick(screen, "Cedar Hollow Loop", "Lantern Ridge");
    await userEvent.click(barButton(screen, "Delete"));
    let dialog = await confirmation(screen);
    await expect.element(dialog).toHaveAccessibleName("Delete 2 trails?");
    await expect
      .element(dialog)
      .toHaveAccessibleDescription("You can undo this right after it's deleted.");
    expect(document.activeElement).toBe(dialog.getByRole("button", { name: "Cancel" }).element());
    await userEvent.keyboard("{Escape}");
    // One row from ⋯, and one ticked row from the bar.
    await userEvent.click(screen.getByRole("button", { name: "Actions for Otter Bend" }));
    await userEvent.click(screen.getByRole("menuitem", { name: "Delete" }));
    dialog = await confirmation(screen);
    await expect.element(dialog).toHaveAccessibleName("Delete this trail?");
    await userEvent.keyboard("{Escape}");
    await tick(screen, "Lantern Ridge");
    await userEvent.click(barButton(screen, "Delete"));
    await expect.element(await confirmation(screen)).toHaveAccessibleName("Delete this trail?");
  });

  it.each([
    ["Cancel", (screen: Screen) => userEvent.click(screen.getByRole("button", { name: "Cancel" }))],
    ["Escape", () => userEvent.keyboard("{Escape}")],
  ])("%s deletes nothing, keeps the selection and gives focus back", async (_name, close) => {
    const { screen, calls } = await show();
    await tick(screen, "Cedar Hollow Loop", "Lantern Ridge");
    const opener = barButton(screen, "Delete");
    await userEvent.click(opener);
    await confirmation(screen);
    await close(screen);
    await expect.element(screen.getByRole("alertdialog")).not.toBeInTheDocument();
    await expect.poll(() => document.activeElement).toBe(opener.element());
    expect(shown()).toHaveLength(TRAILS.length);
    expect(ticked()).toEqual(["p1", "p2"]);
    expect(calls).toEqual([]);
  });

  it("removes the rows, clears the selection, offers Undo and keeps focus in the table", async () => {
    const { screen, calls } = await show();
    await tick(screen, "Cedar Hollow Loop", "Lantern Ridge");
    await userEvent.click(barButton(screen, "Delete"));
    const dialog = await confirmation(screen);
    await userEvent.click(dialog.getByRole("button", { name: "Delete" }));
    await vi.waitFor(() => expect(shown()).toEqual(["p3", "p4", "p5", "p6"]));
    expect(ticked()).toEqual([]);
    await expect.poll(toastText).toBe("2 trails deleted");
    await expect.element(screen.getByRole("button", { name: "Undo" })).toBeVisible();
    await expect.poll(inTable).toBe(true);
    // Held until the toast goes (D-427).
    expect(calls).toEqual([]);
  });

  it("Undo brings the rows back in their places, unselected, with focus back where it was", async () => {
    const { screen, calls } = await show();
    await userEvent.click(screen.getByRole("button", { name: "Actions for Lantern Ridge" }));
    await userEvent.click(screen.getByRole("menuitem", { name: "Delete" }));
    await userEvent.click((await confirmation(screen)).getByRole("button", { name: "Delete" }));
    await vi.waitFor(() => expect(shown()).not.toContain("p2"));
    await expect.poll(inTable).toBe(true);
    // Tab on to Undo from the table, as a keyboard user does.
    const undo = screen.getByRole("button", { name: "Undo" }).element();
    const before: { element: Element | null } = { element: null };
    const tabToUndo = async (left: number): Promise<void> => {
      if (left === 0 || document.activeElement === undo) {
        return;
      }
      before.element = document.activeElement;
      await userEvent.keyboard("{Tab}");
      await tabToUndo(left - 1);
    };
    await tabToUndo(30);
    expect(document.activeElement).toBe(undo);
    const row = before.element?.closest("[data-key]");
    expect(row).not.toBeNull();
    await userEvent.keyboard("{Enter}");
    await vi.waitFor(() => expect(shown()).toEqual(TRAILS.map((trail) => trail.id)));
    expect(ticked()).toEqual([]);
    // Back on the row it was on before the toast.
    expect(row?.contains(document.activeElement)).toBe(true);
    expect(calls).toEqual([]);
  });

  it("deletes for good once the toast goes without Undo", async () => {
    const { screen, calls } = await show({ toastDuration: 300 });
    await userEvent.click(screen.getByRole("button", { name: "Actions for Otter Bend" }));
    await userEvent.click(screen.getByRole("menuitem", { name: "Delete" }));
    await userEvent.click((await confirmation(screen)).getByRole("button", { name: "Delete" }));
    await expect.poll(toastText).toBe("Trail deleted");
    await vi.waitFor(() => expect(calls).toEqual([{ delete: ["p3"] }]));
    expect(shown()).not.toContain("p3");
  });

  it.each([
    [
      "a second delete",
      async (screen: Screen) => {
        // Two rows, so its toast has its own words: the first one's "Trail deleted" is still showing.
        await tick(screen, "Fern Gully", "Granite Steps");
        await userEvent.click(barButton(screen, "Delete"));
        await userEvent.click((await confirmation(screen)).getByRole("button", { name: "Delete" }));
        await expect.poll(toastText).toBe("2 trails deleted");
      },
    ],
    [
      "an edit",
      async (screen: Screen) => {
        await userEvent.click(screen.getByRole("button", { name: "Actions for Fern Gully" }));
        await userEvent.click(screen.getByRole("menuitem", { name: "Edit" }));
        await editForm(screen);
        await userEvent.selectOptions(field(screen, "Status"), "Closed");
        await userEvent.click(screen.getByRole("button", { name: "Save" }));
        await expect.poll(toastText).toBe("1 trail updated");
      },
    ],
  ])("carries out a delete when %s replaces its toast", async (_name, next) => {
    const { screen, calls } = await show();
    await userEvent.click(screen.getByRole("button", { name: "Actions for Otter Bend" }));
    await userEvent.click(screen.getByRole("menuitem", { name: "Delete" }));
    await userEvent.click((await confirmation(screen)).getByRole("button", { name: "Delete" }));
    await expect.poll(toastText).toBe("Trail deleted");
    await next(screen);
    expect(calls[0]).toEqual({ delete: ["p3"] });
    expect(shown()).not.toContain("p3");
  });
});

describe("edit", () => {
  it("takes a held delete's Undo away as soon as it carries that delete out", async () => {
    const { screen, calls } = await show();
    await userEvent.click(screen.getByRole("button", { name: "Actions for Otter Bend" }));
    await userEvent.click(screen.getByRole("menuitem", { name: "Delete" }));
    await userEvent.click((await confirmation(screen)).getByRole("button", { name: "Delete" }));
    await expect.poll(toastText).toBe("Trail deleted");
    await userEvent.click(screen.getByRole("button", { name: "Actions for Fern Gully" }));
    await userEvent.click(screen.getByRole("menuitem", { name: "Edit" }));
    await editForm(screen);
    await userEvent.selectOptions(field(screen, "Status"), "Closed");
    // Each toast as it's drawn, so a slow machine can't miss the moment between the two.
    const after: string[] = [];
    const watch = new MutationObserver(() => {
      if (calls.length > 0 && after.at(-1) !== toastText()) {
        after.push(toastText());
      }
    });
    watch.observe(document.body, { subtree: true, childList: true, characterData: true });
    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    await expect.poll(toastText).toBe("1 trail updated");
    watch.disconnect();
    expect(calls[0]).toEqual({ delete: ["p3"] });
    expect(after).toEqual(["", "1 trail updated"]);
  });

  it("opens one drawer titled Edit, with the hint and Mixed where the rows differ", async () => {
    const { screen } = await show({ initialSelected: ["p1", "p3", "p5"] });
    await userEvent.click(barButton(screen, "Edit"));
    const dialog = await editForm(screen);
    expect(dialog.element().getAttribute("data-placement")).toBe("end");
    await expect
      .element(dialog)
      .toHaveAccessibleDescription(
        'Only the fields you change are saved. "Mixed" means the rows have different values.',
      );
    // Focus starts on the title, not a field (D-442).
    expect(document.activeElement).toBe(dialog.getByRole("heading", { name: "Edit" }).element());
    const region = field(screen, "Region");
    expect([region.value, region.getAttribute("placeholder")]).toEqual(["", "Mixed"]);
    // All three are Easy; their statuses differ.
    const difficulty = select(screen, "Difficulty");
    expect([difficulty.value, [...difficulty.options].map((o) => o.text)]).toEqual([
      "Easy",
      ["Easy", "Moderate", "Hard"],
    ]);
    const status = select(screen, "Status");
    expect([status.value, status.options[0]?.text]).toEqual(["", "Mixed"]);
  });

  it("starts focus on its title as a bottom sheet too, with no field focused on the way", async () => {
    await page.viewport(390, 800);
    const { screen } = await show({ initialSelected: ["p1"] });
    const seen: string[] = [];
    const note = (event: FocusEvent): void => {
      if (event.target instanceof Element && event.target.closest("dialog") !== null) {
        seen.push(event.target.tagName);
      }
    };
    document.addEventListener("focusin", note);
    await userEvent.click(screen.getByRole("button", { name: "Actions" }));
    await userEvent.click(screen.getByRole("menuitem", { name: "Edit" }));
    const dialog = await editForm(screen);
    document.removeEventListener("focusin", note);
    expect(dialog.element().hasAttribute("data-placement")).toBe(false);
    expect(document.activeElement).toBe(dialog.getByRole("heading", { name: "Edit" }).element());
    expect(seen).toEqual(["H2"]);
  });

  it("is the same form for one row, with its values and no hint", async () => {
    const { screen } = await show();
    await userEvent.click(screen.getByRole("button", { name: "Actions for Lantern Ridge" }));
    await userEvent.click(screen.getByRole("menuitem", { name: "Edit" }));
    const dialog = await editForm(screen);
    expect(dialog.element().getAttribute("aria-describedby")).toBeNull();
    expect(["Region", "Difficulty", "Status"].map((label) => field(screen, label).value)).toEqual([
      "North Ridge",
      "Hard",
      "Muddy",
    ]);
    expect(dialog.element().textContent).not.toContain("Mixed");
  });

  it("saves only the changed field, then clears the selection with focus in the table", async () => {
    const { screen, calls } = await show({ initialSelected: ["p1", "p3", "p5"] });
    await userEvent.click(barButton(screen, "Edit"));
    await editForm(screen);
    await userEvent.selectOptions(field(screen, "Status"), "Closed");
    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    expect(calls).toEqual([{ update: ["p1", "p3", "p5"], changes: { status: "Closed" } }]);
    await expect.poll(toastText).toBe("3 trails updated");
    expect(ticked()).toEqual([]);
    const statuses = ["p1", "p3", "p5"].map(
      (key) => document.querySelector(`[data-key="${key}"]`)?.textContent ?? "",
    );
    expect(statuses.every((text) => text.includes("Closed"))).toBe(true);
    await expect.poll(inTable).toBe(true);
  });

  it("saves nothing when nothing changed, or a Mixed field was typed in and cleared", async () => {
    const { screen, calls } = await show({ initialSelected: ["p1", "p3", "p5"] });
    await userEvent.click(barButton(screen, "Edit"));
    await editForm(screen);
    await userEvent.type(field(screen, "Region"), "Coast");
    await userEvent.clear(field(screen, "Region"));
    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    await expect.poll(toastText).toBe("Nothing changed");
    expect(calls).toEqual([]);
  });

  it("saves nothing for a text field left empty", () => {
    const start = { region: "Foothills", difficulty: "Easy", status: "Open" };
    expect(changedFields(start, { ...start, region: "  " })).toEqual({});
    expect(changedFields(start, { ...start, region: "Coast" })).toEqual({ region: "Coast" });
  });

  it.each([
    ["Cancel", (screen: Screen) => userEvent.click(screen.getByRole("button", { name: "Cancel" }))],
    ["Escape", () => userEvent.keyboard("{Escape}")],
  ])("%s saves nothing and keeps the selection", async (_name, close) => {
    const { screen, calls } = await show({ initialSelected: ["p1", "p3", "p5"] });
    await userEvent.click(barButton(screen, "Edit"));
    await editForm(screen);
    await userEvent.selectOptions(field(screen, "Status"), "Closed");
    await close(screen);
    await expect.element(screen.getByRole("dialog", { name: "Edit" })).not.toBeInTheDocument();
    expect(calls).toEqual([]);
    expect(ticked()).toEqual(["p1", "p3", "p5"]);
  });
});

/** Starts select mode and ticks rows by tapping them. */
async function pick(screen: Screen, ...trails: string[]): Promise<void> {
  await userEvent.click(screen.getByRole("button", { name: "Select", exact: true }));
  await sequentially(trails, (trail) => userEvent.click(screen.getByText(trail)));
}

describe("on a phone", () => {
  beforeEach(async () => {
    await page.viewport(390, 800);
  });

  it("deletes from select mode's Actions, with Delete above Cancel", async () => {
    const { screen } = await show();
    expect(document.querySelector(".tl-data-table table")).toBeNull();
    await pick(screen, "Cedar Hollow Loop", "Otter Bend");
    await userEvent.click(screen.getByRole("button", { name: "Actions" }));
    await userEvent.click(screen.getByRole("menuitem", { name: "Delete" }));
    const dialog = await confirmation(screen);
    await expect.element(dialog).toHaveAccessibleName("Delete 2 trails?");
    const top = (name: string) =>
      dialog.getByRole("button", { name }).element().getBoundingClientRect().top;
    expect(top("Delete")).toBeLessThan(top("Cancel"));
    await userEvent.click(dialog.getByRole("button", { name: "Delete" }));
    await vi.waitFor(() => expect(shown()).toEqual(["p2", "p4", "p5", "p6"]));
    await expect.poll(toastText).toBe("2 trails deleted");
    await expect.poll(inTable).toBe(true);
  });

  it("edits from select mode's Actions in a bottom sheet", async () => {
    const { screen, calls } = await show();
    await pick(screen, "Cedar Hollow Loop", "Otter Bend");
    await userEvent.click(screen.getByRole("button", { name: "Actions" }));
    await userEvent.click(screen.getByRole("menuitem", { name: "Edit" }));
    const dialog = await editForm(screen);
    expect(dialog.element().hasAttribute("data-placement")).toBe(false);
    const box = dialog.element().getBoundingClientRect();
    expect(Math.round(window.innerHeight - box.bottom)).toBe(12);
    await userEvent.selectOptions(field(screen, "Difficulty"), "Moderate");
    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    expect(calls).toEqual([{ update: ["p1", "p3"], changes: { difficulty: "Moderate" } }]);
    await expect.poll(toastText).toBe("2 trails updated");
  });
});
