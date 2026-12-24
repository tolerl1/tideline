// PickerSheet in a real browser: marking, Apply and Cancel, opened from a PickerChip.
import "../../tokens.css";
import "../../components.css";
import { useState } from "react";
import { page, userEvent } from "vitest/browser";
import { render } from "vitest-browser-react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { findIn } from "../../../test/find.js";
import { actionsGap } from "../../../test/sheet-gap.js";
import { PickerChip } from "../chips/PickerChip.js";
import type { ChipOption } from "../chips/options.js";
import { PickerSheet, type PickerSheetProps } from "./PickerSheet.js";

const FOLDERS: ChipOption[] = [
  { value: "inbox", label: "Inbox" },
  { value: "projects", label: "Projects" },
  { value: "archive", label: "Archive" },
  { value: "shared", label: "Shared", disabled: true },
];

beforeEach(async () => {
  await page.viewport(1280, 800);
});

/** A PickerChip showing the current folder, opening a PickerSheet to change it. */
function FolderPicker({
  initial,
  onApply = () => {},
  onClose = () => {},
  extra = true,
}: {
  /** Whether a checkbox follows the chips. */
  extra?: boolean;
  initial?: string;
  onApply?: (value: string) => void;
  onClose?: () => void;
}): React.ReactNode {
  const [folder, setFolder] = useState(initial);
  const [open, setOpen] = useState(false);
  const label = FOLDERS.find((option) => option.value === folder)?.label ?? "No folder";
  return (
    <>
      <PickerChip expanded={open} onClick={() => setOpen(true)}>
        {label}
      </PickerChip>
      <PickerSheet
        open={open}
        onClose={() => {
          onClose();
          setOpen(false);
        }}
        title="Move to folder"
        legend="Folder"
        options={FOLDERS}
        value={folder}
        onApply={(value) => {
          onApply(value);
          setFolder(value);
          setOpen(false);
        }}
      >
        {extra ? (
          <label>
            <input type="checkbox" /> Keep a copy here
          </label>
        ) : null}
      </PickerSheet>
    </>
  );
}

/** Waits for the open sheet's animations to finish. */
async function settled(dialog: Element): Promise<void> {
  await Promise.all(dialog.getAnimations({ subtree: true }).map((animation) => animation.finished));
}

describe("PickerSheet", () => {
  it.each([
    [390, true],
    [390, false],
    [1280, true],
    [1280, false],
  ])(
    "has 20px above its buttons at %ipx (with more content: %s), from --space-5 (D-553)",
    async (width, extra) => {
      await page.viewport(width, 800);
      const screen = await render(<FolderPicker initial="inbox" extra={extra} />);
      await userEvent.click(screen.getByRole("button", { name: "Inbox" }));
      await expect.element(screen.getByRole("dialog", { name: "Move to folder" })).toBeVisible();
      const dialog = findIn("dialog");
      await settled(dialog);
      expect({
        extra: dialog.querySelector(".tl-picker__extra") !== null,
        gap: actionsGap(dialog),
      }).toEqual({ extra, gap: 20 });
      dialog.style.setProperty("--space-5", "31px");
      expect(actionsGap(dialog)).toBe(31);
    },
  );

  it("takes no placement or close label: it stays at the foot or in the centre (D-278)", () => {
    const props: PickerSheetProps = {
      open: false,
      onClose: () => {},
      title: "Move to folder",
      legend: "Folder",
      options: FOLDERS,
      onApply: () => {},
    };
    // @ts-expect-error -- a picker has no side placement
    const end: PickerSheetProps = { ...props, placement: "end" };
    // @ts-expect-error -- nor the end placement's close button
    const named: PickerSheetProps = { ...props, closeLabel: "Close" };
    expect([end, named].map((each) => each.title)).toEqual(["Move to folder", "Move to folder"]);
  });

  it("holds a chip group, then extra content, then Cancel and Apply", async () => {
    const screen = await render(<FolderPicker initial="inbox" />);
    await userEvent.click(screen.getByRole("button", { name: "Inbox" }));
    const dialog = screen.getByRole("dialog", { name: "Move to folder" });
    await expect.element(dialog).toBeVisible();
    await settled(dialog.element());
    const group = screen.getByRole("group", { name: "Folder" }).element();
    const extra = screen.getByRole("checkbox", { name: "Keep a copy here" }).element();
    const cancel = screen.getByRole("button", { name: "Cancel" }).element();
    const apply = screen.getByRole("button", { name: "Apply" }).element();
    const order = [group, extra, cancel, apply].map((element, index, all) =>
      index === 0
        ? true
        : ((all[index - 1]?.compareDocumentPosition(element) ?? 0) &
            Node.DOCUMENT_POSITION_FOLLOWING) !==
          0,
    );
    expect(order).toEqual([true, true, true, true]);
    expect([cancel.getAttribute("data-variant"), cancel.getAttribute("data-size")]).toEqual([
      "outline",
      "lg",
    ]);
    expect([apply.getAttribute("data-variant"), apply.getAttribute("data-size")]).toEqual([
      "accent",
      "lg",
    ]);
    const style = getComputedStyle(dialog.element());
    expect([style.padding, dialog.element().getBoundingClientRect().width]).toEqual(["20px", 400]);
  });

  it("only marks a chip until Apply, which reports it, and Cancel discards it", async () => {
    const onApply = vi.fn<(value: string) => void>();
    const onClose = vi.fn<() => void>();
    const screen = await render(
      <FolderPicker initial="inbox" onApply={onApply} onClose={onClose} />,
    );
    await userEvent.click(screen.getByRole("button", { name: "Inbox" }));
    await expect
      .element(screen.getByRole("button", { name: "Inbox", pressed: true }))
      .toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Archive" }));
    await expect
      .element(screen.getByRole("button", { name: "Archive", pressed: true }))
      .toBeInTheDocument();
    expect(onApply).not.toHaveBeenCalled();

    await userEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(onApply).not.toHaveBeenCalled();

    // Opening again starts from the current choice, not the discarded mark.
    await userEvent.click(screen.getByRole("button", { name: "Inbox" }));
    await expect
      .element(screen.getByRole("button", { name: "Inbox", pressed: true }))
      .toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Projects" }));
    await userEvent.click(screen.getByRole("button", { name: "Apply" }));
    expect(onApply).toHaveBeenCalledExactlyOnceWith("projects");
    expect(onClose).toHaveBeenCalledTimes(1);
    await expect
      .element(screen.getByRole("button", { name: "Projects" }))
      .toHaveAttribute("aria-haspopup", "dialog");
  });

  it("reports an unchanged choice on Apply too", async () => {
    const onApply = vi.fn<(value: string) => void>();
    const screen = await render(<FolderPicker initial="archive" onApply={onApply} />);
    await userEvent.click(screen.getByRole("button", { name: "Archive" }));
    await userEvent.click(screen.getByRole("button", { name: "Apply" }));
    expect(onApply).toHaveBeenCalledExactlyOnceWith("archive");
  });

  it("disables Apply while nothing is marked", async () => {
    const screen = await render(<FolderPicker />);
    await userEvent.click(screen.getByRole("button", { name: "No folder" }));
    await expect.element(screen.getByRole("button", { name: "Apply" })).toBeDisabled();
    await userEvent.click(screen.getByRole("button", { name: "Projects" }));
    await expect.element(screen.getByRole("button", { name: "Apply" })).toBeEnabled();
  });

  it("takes other labels for Apply and Cancel", async () => {
    const screen = await render(
      <PickerSheet
        open
        onClose={() => {}}
        title="Sort"
        legend="Sort by"
        options={FOLDERS}
        value="inbox"
        onApply={() => {}}
        applyLabel="Use this"
        cancelLabel="Keep as is"
      />,
    );
    await expect.element(screen.getByRole("button", { name: "Use this" })).toBeVisible();
    await expect.element(screen.getByRole("button", { name: "Keep as is" })).toBeVisible();
  });

  it("starts focus on its title, not a chip (D-443)", async () => {
    const screen = await render(<FolderPicker initial="inbox" />);
    await userEvent.click(screen.getByRole("button", { name: "Inbox" }));
    await expect.element(screen.getByRole("dialog")).toBeVisible();
    expect(document.activeElement).toBe(
      screen.getByRole("heading", { name: "Move to folder" }).element(),
    );
  });

  it("returns focus to the PickerChip after Apply or Cancel", async () => {
    const screen = await render(<FolderPicker initial="inbox" />);
    const chip = screen.getByRole("button", { name: "Inbox" }).element();
    const dialog = screen.getByRole("dialog", { includeHidden: true });
    expect(chip.getAttribute("aria-haspopup")).toBe("dialog");
    await userEvent.click(chip);
    await expect.element(dialog).toBeVisible();
    expect(chip.getAttribute("aria-expanded")).toBe("true");
    await userEvent.click(screen.getByRole("button", { name: "Cancel" }));
    await expect.element(dialog).not.toBeVisible();
    expect(document.activeElement).toBe(chip);
    expect(chip.getAttribute("aria-expanded")).toBe("false");

    await userEvent.click(chip);
    await expect.element(dialog).toBeVisible();
    await userEvent.click(screen.getByRole("button", { name: "Archive" }));
    await userEvent.click(screen.getByRole("button", { name: "Apply" }));
    await expect.element(dialog).not.toBeVisible();
    expect(chip.textContent).toContain("Archive");
    expect(document.activeElement).toBe(chip);
  });
});
