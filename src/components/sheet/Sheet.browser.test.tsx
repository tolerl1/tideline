// Sheet in a real browser: modal semantics, focus, closing, layout, motion and contrast.
import "../../tokens.css";
import "../../components.css";
import { useState } from "react";
import { page, userEvent } from "vitest/browser";
import { render } from "vitest-browser-react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { contrast, resolveToken } from "../../../test/color.js";
import { isChromium, setMedia, setSafeArea, tapScreens } from "../../../test/emulate.js";
import {
  paint,
  paintedBackground,
  sequentially,
  SLOW,
  textContrast,
  whileForced,
  type ForcedState,
} from "../../../test/states.js";
import { PALETTES, THEMES } from "../../tokens/palettes.js";
import { Button } from "../button/Button.js";
import { Sheet } from "./Sheet.js";

const root = document.documentElement;

beforeEach(async () => {
  await page.viewport(1280, 800);
});

afterEach(async () => {
  root.removeAttribute("data-palette");
  root.removeAttribute("data-theme");
  await setMedia({});
});

/** A page with a button that opens a sheet, and a control behind it. */
function Page({
  onClose = () => {},
  initiallyOpen = false,
  tall = false,
  placement = "auto",
}: {
  onClose?: () => void;
  initiallyOpen?: boolean;
  tall?: boolean;
  placement?: "auto" | "end";
}): React.ReactNode {
  const [open, setOpen] = useState(initiallyOpen);
  return (
    <>
      <Button onClick={() => setOpen(true)}>Rename file</Button>
      <Button variant="outline">Behind</Button>
      <Sheet
        open={open}
        onClose={() => {
          onClose();
          setOpen(false);
        }}
        title="Rename file"
        description="The new name shows everywhere the file is shared."
        placement={placement}
        actions={
          <>
            <Button variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button variant="accent">Save</Button>
          </>
        }
      >
        <p style={tall ? { blockSize: "2000px", margin: 0 } : { margin: 0 }}>
          Names can be up to 80 characters.
        </p>
      </Sheet>
    </>
  );
}

/** Opens the page's sheet with a real click and returns the dialog element. */
async function openSheet(screen: Awaited<ReturnType<typeof render>>): Promise<HTMLDialogElement> {
  await userEvent.click(screen.getByRole("button", { name: "Rename file" }));
  const dialog = screen.getByRole("dialog", { name: "Rename file" });
  await expect.element(dialog).toBeVisible();
  const element = dialog.element();
  if (!(element instanceof HTMLDialogElement)) {
    throw new Error("not a <dialog>");
  }
  // Measure the settled panel, not a frame of its opening animation.
  await Promise.all(
    element.getAnimations({ subtree: true }).map((animation) => animation.finished),
  );
  return element;
}

/** Dispatches a pointer press and its click at page coordinates on the dialog. */
function press(
  dialog: HTMLDialogElement,
  down: { x: number; y: number },
  up: { x: number; y: number },
) {
  dialog.dispatchEvent(
    new PointerEvent("pointerdown", { bubbles: true, clientX: down.x, clientY: down.y }),
  );
  dialog.dispatchEvent(new MouseEvent("click", { bubbles: true, clientX: up.x, clientY: up.y }));
}

describe("Sheet", () => {
  it("is a modal dialog named by its title and described by its description", async () => {
    const screen = await render(<Page />);
    const dialog = await openSheet(screen);
    expect(dialog.tagName).toBe("DIALOG");
    expect(dialog.matches(":modal")).toBe(true);
    await expect
      .element(screen.getByRole("dialog"))
      .toHaveAccessibleDescription("The new name shows everywhere the file is shared.");
  });

  it("has no description without one", async () => {
    const screen = await render(
      <Sheet open onClose={() => {}} title="Empty">
        Nothing here.
      </Sheet>,
    );
    const dialog = screen.getByRole("dialog", { name: "Empty" }).element();
    expect(dialog.hasAttribute("aria-describedby")).toBe(false);
  });

  it("shows a 16px semibold title, a 14px muted description and actions at the end", async () => {
    const screen = await render(<Page />);
    const dialog = await openSheet(screen);
    const title = getComputedStyle(screen.getByRole("heading", { name: "Rename file" }).element());
    const description = getComputedStyle(
      screen.getByText("The new name shows everywhere the file is shared.").element(),
    );
    const actions = screen.getByRole("button", { name: "Save" }).element().parentElement;
    if (actions === null) {
      throw new Error("no actions row");
    }
    const row = getComputedStyle(actions);
    const body = dialog.querySelector(".tl-sheet__body");
    if (body === null) {
      throw new Error("no body");
    }
    expect({
      titleSize: title.fontSize,
      titleWeight: title.fontWeight,
      titleColor: paint(title.color).join(),
      descriptionSize: description.fontSize,
      descriptionColor: paint(description.color).join(),
      display: row.display,
      justify: row.justifyContent,
      gap: row.columnGap,
      above: row.marginTop,
      actionsAfterBody: body.nextElementSibling === actions,
    }).toEqual({
      titleSize: "16px",
      titleWeight: "600",
      titleColor: resolveToken("foreground").join(),
      descriptionSize: "14px",
      descriptionColor: resolveToken("muted-foreground").join(),
      display: "flex",
      justify: "end",
      gap: "8px",
      above: "12px",
      actionsAfterBody: true,
    });
  });

  it("matches the reference panel and is centred and 420px wide on wider screens", async () => {
    const screen = await render(<Page />);
    const dialog = await openSheet(screen);
    const style = getComputedStyle(dialog);
    const box = dialog.getBoundingClientRect();
    const probe = document.createElement("span");
    probe.style.backgroundColor = "var(--overlay)";
    document.body.append(probe);
    const overlay = getComputedStyle(probe).backgroundColor;
    probe.remove();
    expect({
      radius: style.borderTopLeftRadius,
      border: [style.borderTopWidth, style.borderTopStyle],
      borderColor: paint(style.borderTopColor).join(),
      background: paint(style.backgroundColor).join(),
      shadow: style.boxShadow !== "none",
      padding: style.padding,
      width: box.width,
      centredX: Math.abs(box.left - (window.innerWidth - box.right)) <= 1,
      centredY: Math.abs(box.top - (window.innerHeight - box.bottom)) <= 1,
      backdrop: getComputedStyle(dialog, "::backdrop").backgroundColor,
    }).toEqual({
      radius: "14px",
      border: ["1px", "solid"],
      borderColor: resolveToken("border").join(),
      background: resolveToken("card").join(),
      shadow: true,
      padding: "16px",
      width: 420,
      centredX: true,
      centredY: true,
      backdrop: overlay,
    });
    expect(overlay).not.toBe("rgba(0, 0, 0, 0)");
  });

  it("sits 12px from the phone's edges, and scrolls inside when its content is taller", async () => {
    await page.viewport(390, 800);
    const screen = await render(<Page tall />);
    const dialog = await openSheet(screen);
    const box = dialog.getBoundingClientRect();
    expect({
      left: box.left,
      right: window.innerWidth - box.right,
      bottom: window.innerHeight - box.bottom,
      height: box.height,
      scrolls: dialog.scrollHeight > dialog.clientHeight,
      overflow: getComputedStyle(dialog).overflowY,
    }).toEqual({
      left: 12,
      right: 12,
      bottom: 12,
      height: window.innerHeight - 24,
      scrolls: true,
      overflow: "auto",
    });
  });

  it("fades and rises in over 150ms, and doesn't animate under reduced motion", async () => {
    const screen = await render(<Page />);
    const dialog = await openSheet(screen);
    expect([
      getComputedStyle(dialog).animationName,
      getComputedStyle(dialog).animationDuration,
    ]).toEqual(["tl-sheet-rise", "0.15s"]);
    expect(getComputedStyle(dialog, "::backdrop").animationName).toBe("tl-sheet-fade");
    await setMedia({ "prefers-reduced-motion": "reduce" });
    expect(getComputedStyle(dialog).animationName).toBe("none");
    expect(getComputedStyle(dialog, "::backdrop").animationName).toBe("none");
  });
});

describe.each(["auto", "end"] as const)("a sheet placed %s", (placement) => {
  it("moves focus inside when it opens, and back to the trigger when it closes", async () => {
    const screen = await render(<Page placement={placement} />);
    const dialog = await openSheet(screen);
    expect(dialog.contains(document.activeElement)).toBe(true);
    await userEvent.click(screen.getByRole("button", { name: "Cancel" }));
    await expect.element(screen.getByRole("dialog", { includeHidden: true })).not.toBeVisible();
    expect(dialog.open).toBe(false);
    expect(document.activeElement).toBe(
      screen.getByRole("button", { name: "Rename file" }).element(),
    );
  });

  it("calls onClose once on Escape", async () => {
    const onClose = vi.fn<() => void>();
    const screen = await render(<Page onClose={onClose} placement={placement} />);
    const dialog = await openSheet(screen);
    await userEvent.keyboard("{Escape}");
    await vi.waitFor(() => expect(dialog.open).toBe(false), SLOW);
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(document.activeElement).toBe(
      screen.getByRole("button", { name: "Rename file" }).element(),
    );
  });

  it("calls onClose once on a click on the backdrop", async () => {
    const onClose = vi.fn<() => void>();
    const screen = await render(<Page onClose={onClose} placement={placement} />);
    const dialog = await openSheet(screen);
    await userEvent.click(screen.getByRole("dialog"), { position: { x: -20, y: 20 } });
    await vi.waitFor(() => expect(dialog.open).toBe(false), SLOW);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("stays open on a click on its padding or content, or a drag out to the backdrop", async () => {
    const onClose = vi.fn<() => void>();
    const screen = await render(<Page onClose={onClose} placement={placement} />);
    const dialog = await openSheet(screen);
    await userEvent.click(screen.getByRole("dialog"), { position: { x: 4, y: 4 } });
    await userEvent.click(screen.getByText("Names can be up to 80 characters."));
    const box = dialog.getBoundingClientRect();
    press(dialog, { x: box.left + 4, y: box.top + 4 }, { x: box.left - 20, y: box.top - 20 });
    expect(onClose).not.toHaveBeenCalled();
    expect(dialog.open).toBe(true);
  });

  it("stops the page behind from scrolling while it's open", async () => {
    const screen = await render(<Page placement={placement} />);
    expect(getComputedStyle(root).overflow).not.toBe("hidden");
    await openSheet(screen);
    expect(getComputedStyle(root).overflow).toBe("hidden");
    await userEvent.keyboard("{Escape}");
    await vi.waitFor(() => expect(getComputedStyle(root).overflow).not.toBe("hidden"), SLOW);
  });

  it("keeps Tab, Shift+Tab and clicks away from the page behind", async () => {
    const screen = await render(<Page placement={placement} />);
    const dialog = await openSheet(screen);
    const behind = screen.getByRole("button", { name: "Behind", includeHidden: true }).element();
    const reached: Array<Element | null> = [];
    for (const key of ["{Tab}", "{Tab}", "{Tab}", "{Tab}", "{Shift>}{Tab}{/Shift}"]) {
      // oxlint-disable-next-line no-await-in-loop -- key presses happen in order
      await userEvent.keyboard(key);
      reached.push(document.activeElement);
    }
    expect(reached).not.toContain(behind);
    expect(reached.filter((element) => element !== document.body).length).toBeGreaterThan(0);
    expect(
      reached.filter((element) => element !== document.body && !dialog.contains(element)),
    ).toEqual([]);
    const box = behind.getBoundingClientRect();
    const hit = document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2);
    expect(hit === behind || behind.contains(hit)).toBe(false);
  });
});

/** A drawer for one trail's details, with its row actions, or with a form, or with nothing to press. */
function Drawer({
  content = "details",
  closeLabel,
  onClose = () => {},
  tall = false,
}: {
  content?: "details" | "form" | "text";
  closeLabel?: string;
  onClose?: () => void;
  tall?: boolean;
}): React.ReactNode {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button onClick={() => setOpen(true)}>Open trail</Button>
      <Sheet
        open={open}
        onClose={() => {
          onClose();
          setOpen(false);
        }}
        placement="end"
        title="Cedar Hollow Trail"
        {...(closeLabel === undefined ? {} : { closeLabel })}
        actions={
          content === "text" ? undefined : content === "form" ? (
            <>
              <Button variant="outline">Cancel</Button>
              <Button variant="accent">Save</Button>
            </>
          ) : (
            <>
              <Button variant="outline">Edit</Button>
              <Button variant="outline">Delete</Button>
            </>
          )
        }
      >
        {content === "form" ? (
          <label>
            Region <input defaultValue="Olympics" />
          </label>
        ) : (
          <p style={{ margin: 0, blockSize: tall ? "2000px" : undefined }}>Open · 4.2 mi</p>
        )}
      </Sheet>
    </>
  );
}

/** Opens the drawer with a click, or Enter on its button, and returns its settled dialog. */
async function openDrawer(
  screen: Awaited<ReturnType<typeof render>>,
  how: "click" | "Enter" = "click",
): Promise<HTMLDialogElement> {
  const button = screen.getByRole("button", { name: "Open trail" });
  if (how === "click") {
    await userEvent.click(button);
  } else {
    const element = button.element();
    if (!(element instanceof HTMLElement)) {
      throw new Error("not an HTML element");
    }
    element.focus();
    await userEvent.keyboard("{Enter}");
  }
  const dialog = screen.getByRole("dialog", { name: "Cedar Hollow Trail" });
  await expect.element(dialog).toBeVisible();
  const element = dialog.element();
  if (!(element instanceof HTMLDialogElement)) {
    throw new Error("not a <dialog>");
  }
  await Promise.all(element.getAnimations({ subtree: true }).map((run) => run.finished));
  return element;
}

/** Whether an element is wholly on the screen, top to bottom. */
function inView(element: Element): boolean {
  const box = element.getBoundingClientRect();
  return box.top >= 0 && box.bottom <= window.innerHeight;
}

/** Where a drawer sits, and its edges. */
function placeOf(dialog: HTMLDialogElement): Record<string, number | string> {
  const box = dialog.getBoundingClientRect();
  const style = getComputedStyle(dialog);
  return {
    left: Math.round(box.left),
    right: Math.round(window.innerWidth - box.right),
    top: Math.round(box.top),
    height: Math.round(box.height),
    width: Math.round(box.width),
    radius: style.borderTopLeftRadius,
    borderLeft: style.borderLeftWidth,
    borderRight: style.borderRightWidth,
    borderTop: style.borderTopWidth,
  };
}

/** A button that opens a delete confirmation, or another sheet with the same buttons. */
function Confirm({
  role = "alertdialog",
  placement = "auto",
  actions = ["Cancel", "Delete"],
}: {
  role?: string;
  placement?: "auto" | "end";
  actions?: string[];
}): React.ReactNode {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button onClick={() => setOpen(true)}>Delete trails</Button>
      <Sheet
        open={open}
        onClose={() => setOpen(false)}
        role={role}
        placement={placement}
        title="Delete 2 trails?"
        description="You can undo this right after it's deleted."
        actions={actions.map((label, index) => (
          <Button
            key={label}
            variant={index === actions.length - 1 ? "danger" : "outline"}
            size="lg"
            onClick={() => setOpen(false)}
          >
            {label}
          </Button>
        ))}
      />
    </>
  );
}

/** Opens the confirmation and returns its buttons' boxes, by label. */
async function openConfirm(
  screen: Awaited<ReturnType<typeof render>>,
): Promise<Record<string, DOMRect>> {
  await userEvent.click(screen.getByRole("button", { name: "Delete trails" }));
  const dialog = document.querySelector("dialog");
  if (dialog === null) {
    throw new Error("no dialog");
  }
  await expect.poll(() => dialog.open).toBe(true);
  await Promise.all(dialog.getAnimations({ subtree: true }).map((animation) => animation.finished));
  return Object.fromEntries(
    [...dialog.querySelectorAll(".tl-sheet__actions > button")].map((button) => [
      button.textContent,
      button.getBoundingClientRect(),
    ]),
  );
}

describe("a confirmation (role alertdialog)", () => {
  it("stacks its buttons full width at 600px, the main action on top, each 44px tall or more", async () => {
    await page.viewport(600, 800);
    const screen = await render(<Confirm />);
    const { Cancel: cancel, Delete: remove } = await openConfirm(screen);
    const actions = document.querySelector(".tl-sheet__actions")?.getBoundingClientRect();
    if (cancel === undefined || remove === undefined || actions === undefined) {
      throw new Error("missing buttons");
    }
    expect({
      deleteAbove: remove.bottom <= cancel.top,
      deleteWidth: Math.round(remove.width),
      cancelWidth: Math.round(cancel.width),
      tall: Math.min(remove.height, cancel.height) >= 44,
    }).toEqual({
      deleteAbove: true,
      deleteWidth: Math.round(actions.width),
      cancelWidth: Math.round(actions.width),
      tall: true,
    });
  });

  it("stacks any number of buttons the same way, the last on top", async () => {
    await page.viewport(390, 800);
    const screen = await render(<Confirm actions={["Cancel", "Keep a copy", "Delete"]} />);
    const boxes = await openConfirm(screen);
    const tops = ["Delete", "Keep a copy", "Cancel"].map((label) => boxes[label]?.top ?? NaN);
    expect(tops).toEqual(tops.toSorted((a, b) => a - b));
    expect(new Set(Object.values(boxes).map((box) => Math.round(box.left))).size).toBe(1);
  });

  it("keeps its buttons side by side at the end from 601px, Cancel first", async () => {
    await page.viewport(601, 800);
    const screen = await render(<Confirm />);
    const { Cancel: cancel, Delete: remove } = await openConfirm(screen);
    const actions = document.querySelector(".tl-sheet__actions")?.getBoundingClientRect();
    expect({
      sameRow: cancel?.top === remove?.top,
      cancelFirst: (cancel?.right ?? Infinity) <= (remove?.left ?? -Infinity),
      atEnd: Math.round(remove?.right ?? 0) === Math.round(actions?.right ?? -1),
    }).toEqual({ sameRow: true, cancelFirst: true, atEnd: true });
  });

  it.each([
    ["a sheet without the role", { role: "dialog" }],
    ["a drawer with the role", { placement: "end" as const }],
  ])("%s keeps its buttons side by side at 390px", async (_name, props) => {
    await page.viewport(390, 800);
    const screen = await render(<Confirm {...props} />);
    const { Cancel: cancel, Delete: remove } = await openConfirm(screen);
    expect(cancel?.top).toBe(remove?.top);
    expect((cancel?.right ?? Infinity) <= (remove?.left ?? -Infinity)).toBe(true);
  });

  it.each([390, 1280])(
    "at %ipx starts on Cancel, tabs to Delete, and gives focus back on Escape and Cancel",
    async (width) => {
      await page.viewport(width, 800);
      const screen = await render(<Confirm />);
      const opener = screen.getByRole("button", { name: "Delete trails" }).element();
      await openConfirm(screen);
      const named = (name: string) =>
        screen.getByRole("alertdialog").getByRole("button", { name }).element();
      expect(document.activeElement).toBe(named("Cancel"));
      await userEvent.keyboard("{Tab}");
      expect(document.activeElement).toBe(named("Delete"));
      await userEvent.keyboard("{Escape}");
      await expect.poll(() => document.activeElement).toBe(opener);
      await openConfirm(screen);
      await userEvent.click(named("Cancel"));
      await expect.poll(() => document.activeElement).toBe(opener);
    },
  );
});

describe("the end placement", () => {
  afterEach(async () => {
    await setSafeArea({});
  });

  it("is a full-height drawer, 380px wide, flush with the right edge from 601px", async () => {
    for (const width of [1280, 601]) {
      // oxlint-disable-next-line no-await-in-loop -- one screen size at a time
      await page.viewport(width, 800);
      // oxlint-disable-next-line no-await-in-loop -- one screen size at a time
      const screen = await render(<Drawer />);
      // oxlint-disable-next-line no-await-in-loop -- one screen size at a time
      const dialog = await openDrawer(screen);
      expect(placeOf(dialog)).toEqual({
        left: Math.round(width - Math.min(380, width * 0.9)),
        right: 0,
        top: 0,
        height: 800,
        width: Math.round(Math.min(380, width * 0.9)),
        radius: "0px",
        borderLeft: "1px",
        borderRight: "0px",
        borderTop: "0px",
      });
      expect(paint(getComputedStyle(dialog).borderLeftColor).join()).toBe(
        resolveToken("border").join(),
      );
      // oxlint-disable-next-line no-await-in-loop -- one screen size at a time
      await screen.unmount();
    }
  });

  it("is flush with the left edge in right-to-left text, with the × at the title's left, sliding from the left", async () => {
    const screen = await render(
      <div dir="rtl">
        <Drawer />
      </div>,
    );
    const dialog = await openDrawer(screen);
    expect(placeOf(dialog)).toMatchObject({ left: 0, borderLeft: "0px", borderRight: "1px" });
    const close = screen.getByRole("button", { name: "Close" }).element().getBoundingClientRect();
    const title = screen.getByRole("heading").element().getBoundingClientRect();
    expect(close.right).toBeLessThanOrEqual(title.left);
    expect(getComputedStyle(dialog).animationName).toBe("tl-sheet-slide-rtl");
    await setMedia({ "prefers-reduced-motion": "reduce" });
    expect(getComputedStyle(dialog).animationName).toBe("none");
  });

  it.skipIf(!isChromium)(
    "fills a phone's screen, with no edge, its content clear of the notch and home bar",
    async () => {
      await page.viewport(390, 800);
      await setSafeArea({ top: 47, bottom: 34, left: 0, right: 0 });
      const screen = await render(<Drawer />);
      const dialog = await openDrawer(screen);
      expect(placeOf(dialog)).toEqual({
        left: 0,
        right: 0,
        top: 0,
        height: 800,
        width: 390,
        radius: "0px",
        borderLeft: "0px",
        borderRight: "0px",
        borderTop: "0px",
      });
      const style = getComputedStyle(dialog);
      expect([style.paddingTop, style.paddingBottom, style.paddingLeft]).toEqual([
        "47px",
        "34px",
        "16px",
      ]);
    },
  );

  it("fills the screen at 600px too", async () => {
    await page.viewport(600, 800);
    const screen = await render(<Drawer />);
    const dialog = await openDrawer(screen);
    expect(placeOf(dialog)).toMatchObject({ left: 0, right: 0, width: 600, borderLeft: "0px" });
  });

  it("scrolls only its content: the title row and the actions stay in view", async () => {
    const screen = await render(<Drawer tall />);
    const dialog = await openDrawer(screen);
    const body = dialog.querySelector(".tl-sheet__body");
    if (body === null) {
      throw new Error("no body");
    }
    body.scrollTop = 500;
    expect({
      dialogScrolls: dialog.scrollHeight > dialog.clientHeight,
      bodyScrolls: body.scrollHeight > body.clientHeight && body.scrollTop === 500,
      title: inView(screen.getByRole("heading").element()),
      close: inView(screen.getByRole("button", { name: "Close" }).element()),
      edit: inView(screen.getByRole("button", { name: "Edit" }).element()),
    }).toEqual({ dialogScrolls: false, bodyScrolls: true, title: true, close: true, edit: true });
  });

  it("slides in from its edge over 200ms, without motion under reduced motion", async () => {
    const screen = await render(<Drawer />);
    const dialog = await openDrawer(screen);
    expect([
      getComputedStyle(dialog).animationName,
      getComputedStyle(dialog).animationDuration,
      getComputedStyle(dialog, "::backdrop").animationName,
      getComputedStyle(dialog, "::backdrop").animationDuration,
    ]).toEqual(["tl-sheet-slide", "0.2s", "tl-sheet-fade", "0.2s"]);
    await setMedia({ "prefers-reduced-motion": "reduce" });
    expect([
      getComputedStyle(dialog).animationName,
      getComputedStyle(dialog, "::backdrop").animationName,
    ]).toEqual(["none", "none"]);
  });
});

describe("the close button", () => {
  it("is named Close, with a tooltip, and calls onClose once", async () => {
    const onClose = vi.fn<() => void>();
    const screen = await render(<Drawer onClose={onClose} />);
    const dialog = await openDrawer(screen);
    const close = screen.getByRole("button", { name: "Close" });
    expect(close.element().closest(".tl-tooltip")?.textContent).toContain("Close");
    await userEvent.click(close);
    await vi.waitFor(() => expect(dialog.open).toBe(false), SLOW);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("takes the name the app gives it", async () => {
    const screen = await render(<Drawer closeLabel="Close details" />);
    await openDrawer(screen);
    await expect.element(screen.getByRole("button", { name: "Close details" })).toBeVisible();
  });

  it("isn't on a sheet placed automatically", async () => {
    const screen = await render(<Page initiallyOpen />);
    await expect.element(screen.getByRole("dialog")).toBeVisible();
    expect(screen.getByRole("button", { name: "Close" }).elements()).toEqual([]);
  });
});

it.each(tapScreens(390, 800))(
  "a drawer's × is a 44px tap area inside the drawer %s",
  async (_l, setUp) => {
    await setUp();
    const screen = await render(<Drawer />);
    const dialog = await openDrawer(screen);
    const close = screen.getByRole("button", { name: "Close" }).element().getBoundingClientRect();
    const panel = dialog.getBoundingClientRect();
    const title = screen.getByRole("heading").element().getBoundingClientRect();
    expect({
      tap: Math.min(close.width, close.height) >= 44,
      inside: close.right <= panel.right && close.top >= panel.top,
      clearOfTitle: close.left >= title.right,
    }).toEqual({ tap: true, inside: true, clearOfTitle: true });
  },
);

describe("focus in the end placement", () => {
  it.each(["click", "Enter"] as const)(
    "starts on the form's first field, not the ×, opened by %s",
    async (how) => {
      const screen = await render(<Drawer content="form" />);
      await openDrawer(screen, how);
      expect(document.activeElement).toBe(
        screen.getByRole("textbox", { name: "Region" }).element(),
      );
    },
  );

  it("skips hidden controls, and keeps a field marked autofocus", async () => {
    const screen = await render(
      <>
        <Sheet open onClose={() => {}} placement="end" title="Hidden first">
          <input type="hidden" name="id" value="7" />
          <input aria-label="Not shown" style={{ display: "none" }} />
          <input aria-label="Region" />
        </Sheet>
      </>,
    );
    await expect.element(screen.getByRole("dialog")).toBeVisible();
    expect(document.activeElement).toBe(screen.getByRole("textbox", { name: "Region" }).element());
    await screen.unmount();
    const own = await render(
      <Sheet open onClose={() => {}} placement="end" title="Own focus">
        <input aria-label="Region" />
        {/* The HTML attribute, which the browser honours on opening; React's autoFocus isn't one. */}
        <input aria-label="Status" ref={(input) => input?.setAttribute("autofocus", "")} />
      </Sheet>,
    );
    await expect.element(own.getByRole("dialog")).toBeVisible();
    expect(document.activeElement).toBe(own.getByRole("textbox", { name: "Status" }).element());
  });

  it("starts on the first action when the content has no control", async () => {
    const screen = await render(<Drawer />);
    await openDrawer(screen, "Enter");
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Edit" }).element());
  });

  it("starts on the panel when there's nothing else, so the first Escape closes it", async () => {
    const onClose = vi.fn<() => void>();
    const screen = await render(<Drawer content="text" onClose={onClose} />);
    const dialog = await openDrawer(screen, "Enter");
    expect(document.activeElement).toBe(dialog);
    expect(document.querySelector(".tl-tooltip__text:popover-open")).toBeNull();
    await userEvent.keyboard("{Escape}");
    await vi.waitFor(() => expect(dialog.open).toBe(false), SLOW);
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(document.activeElement).toBe(
      screen.getByRole("button", { name: "Open trail" }).element(),
    );
    // Tab still reaches the ×.
    await openDrawer(screen, "Enter");
    await userEvent.keyboard("{Tab}");
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Close" }).element());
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

  it("keeps the title and description at 4.5:1 and uses the standard focus ring", async () => {
    const screen = await render(<Page initiallyOpen />);
    const dialog = screen.getByRole("dialog").element();
    await expect.element(screen.getByRole("dialog")).toBeVisible();
    const ratios = {
      title: textContrast(screen.getByRole("heading", { name: "Rename file" }).element()),
      description: textContrast(
        screen.getByText("The new name shows everywhere the file is shared.").element(),
      ),
      save: textContrast(screen.getByRole("button", { name: "Save" }).element()),
    };
    const failures = Object.entries(ratios)
      .filter(([, ratio]) => ratio < 4.5)
      .map(([part, ratio]) => `${palette} ${theme}: ${part} ${ratio.toFixed(2)}:1`);
    expect(failures).toEqual([]);
    const save = screen.getByRole("button", { name: "Save" }).element();
    if (!(save instanceof HTMLElement)) {
      throw new Error("not an HTML element");
    }
    save.focus();
    await userEvent.keyboard("{Shift>}{/Shift}");
    expect(paint(getComputedStyle(save).outlineColor).join()).toBe(
      resolveToken("ring", dialog).join(),
    );
  });
  it("keeps a drawer's title at 4.5:1 and its × at 3:1, at rest, hovered and pressed", async () => {
    const screen = await render(<Drawer />);
    await openDrawer(screen);
    const close = screen.getByRole("button", { name: "Close" }).element();
    const icon = close.querySelector("svg") ?? close;
    const states: ForcedState[][] = [[], ["hover"], ["hover", "active"]];
    const icons = await sequentially(states, async (forced) =>
      whileForced(close, forced, () =>
        contrast(paint(getComputedStyle(icon).color), paintedBackground(close)),
      ),
    );
    expect(Math.min(...icons)).toBeGreaterThanOrEqual(3);
    expect(textContrast(screen.getByRole("heading").element())).toBeGreaterThanOrEqual(4.5);
  });
});
