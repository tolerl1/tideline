// Sheet in a real browser: modal semantics, focus, closing, layout, motion and contrast.
import "../../tokens.css";
import "../../components.css";
import { useState } from "react";
import { cdp, page, userEvent } from "vitest/browser";
import { render } from "vitest-browser-react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { resolveToken } from "../../../test/color.js";
import { paint, textContrast } from "../../../test/states.js";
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
  await cdp().send("Emulation.setEmulatedMedia", { features: [] });
});

/** A page with a button that opens a sheet, and a control behind it. */
function Page({
  onClose = () => {},
  initiallyOpen = false,
  tall = false,
}: {
  onClose?: () => void;
  initiallyOpen?: boolean;
  tall?: boolean;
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

  it("moves focus inside when it opens, and back to the trigger when it closes", async () => {
    const screen = await render(<Page />);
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
    const screen = await render(<Page onClose={onClose} />);
    const dialog = await openSheet(screen);
    await userEvent.keyboard("{Escape}");
    await vi.waitFor(() => expect(dialog.open).toBe(false));
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(document.activeElement).toBe(
      screen.getByRole("button", { name: "Rename file" }).element(),
    );
  });

  it("calls onClose once on a click on the backdrop", async () => {
    const onClose = vi.fn<() => void>();
    const screen = await render(<Page onClose={onClose} />);
    const dialog = await openSheet(screen);
    await userEvent.click(screen.getByRole("dialog"), { position: { x: -20, y: -20 } });
    await vi.waitFor(() => expect(dialog.open).toBe(false));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("stays open on a click on its padding or content, or a drag out to the backdrop", async () => {
    const onClose = vi.fn<() => void>();
    const screen = await render(<Page onClose={onClose} />);
    const dialog = await openSheet(screen);
    await userEvent.click(screen.getByRole("dialog"), { position: { x: 4, y: 4 } });
    await userEvent.click(screen.getByText("Names can be up to 80 characters."));
    const box = dialog.getBoundingClientRect();
    press(dialog, { x: box.left + 4, y: box.top + 4 }, { x: box.left - 20, y: box.top - 20 });
    expect(onClose).not.toHaveBeenCalled();
    expect(dialog.open).toBe(true);
  });

  it("stops the page behind from scrolling while it's open", async () => {
    const screen = await render(<Page />);
    expect(getComputedStyle(root).overflow).not.toBe("hidden");
    await openSheet(screen);
    expect(getComputedStyle(root).overflow).toBe("hidden");
    await userEvent.keyboard("{Escape}");
    await vi.waitFor(() => expect(getComputedStyle(root).overflow).not.toBe("hidden"));
  });

  it("keeps Tab, Shift+Tab and clicks away from the page behind", async () => {
    const screen = await render(<Page />);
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

  it("fades and rises in over 150ms, and doesn't animate under reduced motion", async () => {
    const screen = await render(<Page />);
    const dialog = await openSheet(screen);
    expect([
      getComputedStyle(dialog).animationName,
      getComputedStyle(dialog).animationDuration,
    ]).toEqual(["tl-sheet-rise", "0.15s"]);
    expect(getComputedStyle(dialog, "::backdrop").animationName).toBe("tl-sheet-fade");
    await cdp().send("Emulation.setEmulatedMedia", {
      features: [{ name: "prefers-reduced-motion", value: "reduce" }],
    });
    expect(getComputedStyle(dialog).animationName).toBe("none");
    expect(getComputedStyle(dialog, "::backdrop").animationName).toBe("none");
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
});
