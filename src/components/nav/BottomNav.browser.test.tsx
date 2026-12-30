// BottomNav in a real browser: tabs, the More sheet, the toast's offset, layout and contrast.
import "../../tokens.css";
import "../../components.css";
import { page, userEvent } from "vitest/browser";
import { render } from "vitest-browser-react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { contrast, resolveToken } from "../../../test/color.js";
import { isChromium, setSafeArea } from "../../../test/emulate.js";
import { paint, SLOW, textContrast, whileForced } from "../../../test/states.js";
import { PALETTES, THEMES } from "../../tokens/palettes.js";
import { Toast } from "../toast/Toast.js";
import { BottomNav } from "./BottomNav.js";
import type { NavLinkProps } from "./nav-links.js";
import { GROUPS, HOME, PAGE_NAMES, PHOTOS, TABS, TASKS } from "../../../test/nav-fixtures.js";

const root = document.documentElement;

type Screen = Awaited<ReturnType<typeof render>>;

beforeEach(async () => {
  await page.viewport(390, 800);
});

afterEach(async () => {
  await setSafeArea({});
  root.removeAttribute("data-palette");
  root.removeAttribute("data-theme");
  document.querySelector("#app-offset")?.remove();
  history.replaceState(null, "", location.pathname + location.search);
});

/** Opens the More sheet with a real click and returns the settled dialog. */
async function openMore(screen: Screen, name = "More"): Promise<HTMLDialogElement> {
  await userEvent.click(screen.getByRole("button", { name }));
  await expect.element(screen.getByRole("dialog")).toBeVisible();
  const element = screen.getByRole("dialog").element();
  if (!(element instanceof HTMLDialogElement)) {
    throw new Error("not a <dialog>");
  }
  await Promise.all(
    element.getAnimations({ subtree: true }).map((animation) => animation.finished),
  );
  return element;
}

/** The marker line above a tab: its size, position and color, or null without one. */
function lineOf(tab: Element) {
  const style = getComputedStyle(tab, "::before");
  if (style.content === "none") {
    return null;
  }
  return {
    size: [style.width, style.height],
    top: tab.getBoundingClientRect().top + Number.parseFloat(style.top),
    left: tab.getBoundingClientRect().left + Number.parseFloat(style.left),
    color: paint(style.backgroundColor),
  };
}

/** The settled toast's distance from the bottom of the screen. */
async function fromBottom(): Promise<number> {
  const bar = document.querySelector(".tl-toast__bar");
  if (bar === null) {
    throw new Error("no toast");
  }
  await Promise.all(bar.getAnimations().map((animation) => animation.finished));
  return window.innerHeight - bar.getBoundingClientRect().bottom;
}

/** Keeps the browser from acting on a click. */
function stop(event: Event): void {
  event.preventDefault();
}

describe("BottomNav", () => {
  it("is a navigation landmark with its tabs, then More", async () => {
    const screen = await render(<BottomNav items={TABS} groups={GROUPS} />);
    const nav = screen.getByRole("navigation", { name: "Main" });
    await expect.element(nav).toBeVisible();
    const names = nav.getByRole("listitem").elements();
    expect(names.map((item) => item.textContent)).toEqual([
      "Home",
      "Files",
      "Photos",
      "Tasks",
      "More",
    ]);
    await expect
      .element(nav.getByRole("button", { name: "More" }))
      .toHaveAttribute("aria-haspopup", "dialog");
  });

  it("has no More without pages to show, and takes another name", async () => {
    const screen = await render(<BottomNav items={TABS} aria-label="Sections" />);
    await expect.element(screen.getByRole("navigation", { name: "Sections" })).toBeVisible();
    await expect.element(screen.getByRole("button")).not.toBeInTheDocument();
    await screen.rerender(<BottomNav items={TABS} groups={[{ heading: "Empty", items: [] }]} />);
    await expect.element(screen.getByRole("button")).not.toBeInTheDocument();
  });

  it("keeps the More sheet closed when its pages go while it's open, then come back", async () => {
    const screen = await render(<BottomNav items={TABS} groups={GROUPS} />);
    await openMore(screen);
    await screen.rerender(<BottomNav items={TABS} groups={[]} />);
    await expect.element(screen.getByRole("dialog")).not.toBeInTheDocument();
    await screen.rerender(<BottomNav items={TABS} groups={GROUPS} />);
    await expect
      .element(screen.getByRole("button", { name: "More" }))
      .toHaveAttribute("aria-expanded", "false");
    expect(document.querySelector("dialog[open]")).toBeNull();
  });

  it("shows at 760px and narrower, and is out of reach at 761px", async () => {
    await page.viewport(760, 800);
    const screen = await render(<BottomNav items={TABS} groups={GROUPS} />);
    await expect.element(screen.getByRole("navigation")).toBeVisible();
    await page.viewport(761, 800);
    const nav = document.querySelector(".tl-bottom-nav");
    expect(nav === null ? "" : getComputedStyle(nav).display).toBe("none");
    await userEvent.keyboard("{Tab}");
    expect(nav?.contains(document.activeElement)).toBe(false);
  });

  it("matches the reference bar, fixed to the bottom edge", async () => {
    const screen = await render(<BottomNav items={TABS} groups={GROUPS} />);
    const nav = screen.getByRole("navigation").element();
    const tabs = [...nav.querySelectorAll(".tl-nav-tab")];
    const bar = getComputedStyle(nav);
    const box = nav.getBoundingClientRect();
    expect({
      position: bar.position,
      edges: [box.left, window.innerWidth - box.right, window.innerHeight - box.bottom],
      fill: paint(bar.backgroundColor).join(),
      border: [bar.borderTopWidth, paint(bar.borderTopColor).join()],
      padding: bar.padding,
      widths: new Set(tabs.map((tab) => Math.round(tab.getBoundingClientRect().width))).size,
      heights: tabs.map((tab) => tab.getBoundingClientRect().height),
    }).toEqual({
      position: "fixed",
      edges: [0, 0, 0],
      fill: resolveToken("card").join(),
      border: ["1px", resolveToken("border").join()],
      padding: "6px 4px",
      widths: 1,
      heights: [52, 52, 52, 52, 52],
    });
    for (const tab of tabs) {
      const style = getComputedStyle(tab);
      const icon = tab.querySelector("svg")?.getBoundingClientRect();
      const label = tab.querySelector(".tl-nav-label")?.getBoundingClientRect();
      expect([style.fontSize, style.fontWeight, paint(style.color).join(), icon?.width]).toEqual([
        "11px",
        "500",
        resolveToken("muted-foreground").join(),
        20,
      ]);
      expect(label?.top ?? 0).toBeGreaterThanOrEqual(icon?.bottom ?? Infinity);
    }
  });

  // Only Chromium can emulate safe areas.
  it.skipIf(!isChromium)("adds the device's safe areas to its padding", async () => {
    const screen = await render(<BottomNav items={TABS} groups={GROUPS} />);
    const nav = screen.getByRole("navigation").element();
    await setSafeArea({ bottom: 34, left: 20, right: 24 });
    await vi.waitFor(() => expect(getComputedStyle(nav).padding).toBe("6px 28px 40px 24px"), SLOW);
    const dialog = await openMore(screen);
    expect(getComputedStyle(dialog).paddingBottom).toBe("62px");
  });

  it("fits five tabs on a 320px screen and cuts a long label short", async () => {
    await page.viewport(320, 640);
    const long = [HOME, { href: "#shared", label: "Shared documents" }, PHOTOS, TASKS];
    const screen = await render(<BottomNav items={long} groups={GROUPS} />);
    const nav = screen.getByRole("navigation").element();
    expect(nav.scrollWidth).toBeLessThanOrEqual(nav.clientWidth);
    const bar = screen.getByRole("navigation");
    const label = bar.getByText("Shared documents").element();
    expect(label.scrollWidth).toBeGreaterThan(label.clientWidth);
    expect(getComputedStyle(label).textOverflow).toBe("ellipsis");
    const tab = label.parentElement?.getBoundingClientRect();
    expect(label.getBoundingClientRect().right).toBeLessThanOrEqual((tab?.right ?? 0) + 0.5);
    for (const name of ["Home", "Photos", "Tasks", "More"]) {
      const element = bar.getByText(name, { exact: true }).element();
      expect(element.scrollWidth).toBeLessThanOrEqual(element.clientWidth);
    }
  });

  it("marks the current tab with the accent text color and a line at the bar's top edge", async () => {
    const screen = await render(<BottomNav items={TABS} groups={GROUPS} current="#files" />);
    const nav = screen.getByRole("navigation").element();
    const tabs = [...nav.querySelectorAll(".tl-nav-tab")];
    expect(tabs.map((tab) => tab.getAttribute("aria-current"))).toEqual([
      null,
      "page",
      null,
      null,
      null,
    ]);
    const [home, files] = tabs;
    if (home === undefined || files === undefined) {
      throw new Error("no tabs");
    }
    expect(paint(getComputedStyle(files).color)).toEqual(resolveToken("accent-text"));
    expect(lineOf(home)).toBeNull();
    const line = lineOf(files);
    const box = files.getBoundingClientRect();
    expect(line?.size).toEqual(["16px", "2px"]);
    expect(line?.color).toEqual(resolveToken("accent-text"));
    // Just under the bar's 1px top border, centred on the tab.
    expect(line?.top).toBeCloseTo(nav.getBoundingClientRect().top + 1, 1);
    expect((line?.left ?? 0) + 8).toBeCloseTo(box.left + box.width / 2, 1);
  });

  it("draws More as three outlined dots", async () => {
    const screen = await render(<BottomNav items={TABS} groups={GROUPS} />);
    const dots = [
      ...screen.getByRole("button", { name: "More" }).element().querySelectorAll("circle"),
    ];
    expect(dots.map((dot) => getComputedStyle(dot).fill)).toEqual(["none", "none", "none"]);
    expect(dots.every((dot) => getComputedStyle(dot).stroke !== "none")).toBe(true);
  });

  it("marks More when the current page is only in the sheet", async () => {
    const screen = await render(<BottomNav items={TABS} groups={GROUPS} current="#calendar" />);
    const more = screen.getByRole("button", { name: "More" });
    await expect.element(more).toHaveAttribute("aria-current", "true");
    expect(paint(getComputedStyle(more.element()).color)).toEqual(resolveToken("accent-text"));
    expect(lineOf(more.element())?.size).toEqual(["16px", "2px"]);
    for (const current of ["#files", "#nowhere", undefined]) {
      // oxlint-disable-next-line no-await-in-loop -- one render at a time
      await screen.rerender(<BottomNav items={TABS} groups={GROUPS} current={current} />);
      expect(more.element().hasAttribute("aria-current")).toBe(false);
    }
  });

  it("opens every page in a sheet, with the current one marked", async () => {
    const screen = await render(<BottomNav items={TABS} groups={GROUPS} current="#calendar" />);
    const dialog = await openMore(screen);
    expect(dialog.matches(":modal")).toBe(true);
    const sheet = screen.getByRole("dialog", { name: "All pages" });
    const links = sheet.getByRole("link").elements();
    expect(links.map((link) => link.textContent)).toEqual(PAGE_NAMES);
    expect(links.filter((link) => link.hasAttribute("aria-current"))).toEqual([
      sheet.getByRole("link", { name: "Calendar" }).element(),
    ]);
    await expect.element(sheet.getByRole("list", { name: "Planning" })).toBeVisible();
    const [link] = links;
    expect(link?.getBoundingClientRect().height).toBe(48);
    expect(link === undefined ? "" : getComputedStyle(link).fontSize).toBe("16px");
    // Close shares the title's row, at the end.
    const close = sheet.getByRole("button", { name: "Close" }).element().getBoundingClientRect();
    const title = sheet.getByRole("heading").element().getBoundingClientRect();
    expect(close.height).toBeGreaterThanOrEqual(44);
    expect(close.left).toBeGreaterThanOrEqual(title.right);
    expect(Math.abs(close.top + close.bottom - title.top - title.bottom)).toBeLessThanOrEqual(2);
    expect(dialog.getBoundingClientRect().right - close.right).toBe(13);
  });

  it("closes on Close, Escape and the backdrop, and gives focus back to More", async () => {
    const screen = await render(<BottomNav items={TABS} groups={GROUPS} />);
    const more = screen.getByRole("button", { name: "More" });
    const ways = [
      () => userEvent.click(screen.getByRole("button", { name: "Close" })),
      () => userEvent.keyboard("{Escape}"),
      () => userEvent.click(screen.getByRole("dialog"), { position: { x: 100, y: -50 } }),
    ];
    for (const close of ways) {
      // oxlint-disable-next-line no-await-in-loop -- one way after another
      const dialog = await openMore(screen);
      // On its title, not a link or Close (D-443).
      expect(document.activeElement).toBe(dialog.querySelector("h2"));
      // oxlint-disable-next-line no-await-in-loop -- one way after another
      await close();
      // oxlint-disable-next-line no-await-in-loop -- one way after another
      await vi.waitFor(() => expect(dialog.open).toBe(false), SLOW);
      expect(document.activeElement).toBe(more.element());
    }
  });

  it("takes other words for More, the title and Close", async () => {
    const screen = await render(
      <BottomNav
        items={TABS}
        groups={GROUPS}
        moreLabel="Menu"
        sheetTitle="Go to"
        closeLabel="Done"
      />,
    );
    await openMore(screen, "Menu");
    const sheet = screen.getByRole("dialog", { name: "Go to" });
    await expect.element(sheet.getByRole("button", { name: "Done" })).toBeVisible();
  });

  it.each([
    ["plain links", undefined],
    ["renderLink", (props: NavLinkProps) => <a {...props} data-router="" />],
  ])("closes when a link is followed, with %s", async (_, renderLink) => {
    const screen = await render(<BottomNav items={TABS} groups={GROUPS} renderLink={renderLink} />);
    const dialog = await openMore(screen);
    const all = [...document.querySelectorAll("a")];
    expect(all).toHaveLength(10);
    expect(all.every((link) => link.hasAttribute("data-router"))).toBe(renderLink !== undefined);
    await userEvent.click(screen.getByRole("dialog").getByRole("link", { name: "Calendar" }));
    await vi.waitFor(() => expect(dialog.open).toBe(false), SLOW);
    expect(location.hash).toBe("#calendar");
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "More" }).element());
  });

  it("stays open on a click that opens another tab, or beside the links", async () => {
    const screen = await render(<BottomNav items={TABS} groups={GROUPS} />);
    const dialog = await openMore(screen);
    const link = screen.getByRole("dialog").getByRole("link", { name: "Files" }).element();
    // Keep the browser from really opening tabs.
    window.addEventListener("click", stop);
    for (const key of ["ctrlKey", "metaKey", "shiftKey", "altKey"]) {
      link.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, [key]: true }));
    }
    window.removeEventListener("click", stop);
    await userEvent.click(screen.getByRole("dialog").getByText("Library"));
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(dialog.open).toBe(true);
    link.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true }));
    await vi.waitFor(() => expect(dialog.open).toBe(false), SLOW);
  });

  it.each([390, 760])("spans a %ipx screen along the bottom edge", async (width) => {
    await page.viewport(width, 800);
    const screen = await render(<BottomNav items={TABS} groups={GROUPS} />);
    const dialog = await openMore(screen);
    const box = dialog.getBoundingClientRect();
    const style = getComputedStyle(dialog);
    expect({
      edges: [box.left, window.innerWidth - box.right, window.innerHeight - box.bottom],
      corners: [style.borderTopLeftRadius, style.borderBottomLeftRadius],
    }).toEqual({ edges: [0, 0, 0], corners: ["18px", "0px"] });
  });

  it("is at most 82% of the screen tall and scrolls inside", async () => {
    await page.viewport(390, 400);
    const screen = await render(<BottomNav items={TABS} groups={GROUPS} />);
    const dialog = await openMore(screen);
    expect(dialog.getBoundingClientRect().height).toBeCloseTo(window.innerHeight * 0.82, 0);
    expect(dialog.scrollHeight).toBeGreaterThan(dialog.clientHeight);
  });

  it("closes the sheet when the screen becomes wide, and the page works again", async () => {
    const onClick = vi.fn<() => void>();
    const screen = await render(
      <>
        <button type="button" onClick={onClick}>
          Behind
        </button>
        <BottomNav items={TABS} groups={GROUPS} />
      </>,
    );
    const dialog = await openMore(screen);
    await page.viewport(1024, 800);
    await vi.waitFor(() => expect(dialog.open).toBe(false), SLOW);
    await userEvent.click(screen.getByRole("button", { name: "Behind" }));
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("lifts the toast clear of the bar while it's on the page", async () => {
    const toast = <Toast message={{ text: "Saved" }} onDismiss={() => {}} />;
    const screen = await render(toast);
    expect(await fromBottom()).toBe(20);
    const both = (
      <>
        {toast}
        <BottomNav items={TABS} groups={GROUPS} />
      </>
    );
    await screen.rerender(both);
    expect(await fromBottom()).toBe(96);
    const nav = screen.getByRole("navigation").element().getBoundingClientRect();
    expect(nav.height).toBeLessThan(96);
    await page.viewport(761, 800);
    expect(await fromBottom()).toBe(20);
    await page.viewport(390, 800);
    // An app's own value wins, even from a stylesheet that loads first.
    const app = document.createElement("style");
    app.id = "app-offset";
    app.textContent = ":root { --tl-toast-offset: 120px; }";
    document.head.prepend(app);
    expect(await fromBottom()).toBe(120);
  });

  it("uses its own section's mode, not the page's", async () => {
    root.dataset.theme = "light";
    const screen = await render(
      <section data-palette="olympic-coast" data-theme="dark">
        <BottomNav items={TABS} groups={GROUPS} current="#home" />
      </section>,
    );
    const nav = screen.getByRole("navigation").element();
    const home = getComputedStyle(screen.getByRole("link", { name: "Home" }).element());
    expect(paint(getComputedStyle(nav).backgroundColor)).toEqual(resolveToken("card", nav));
    expect(paint(home.color)).toEqual(resolveToken("accent-text", nav));
    expect(resolveToken("card", nav)).not.toEqual(resolveToken("card"));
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

  it("keeps tabs at 4.5:1, at rest and on hover, and the line and ring at 3:1", async () => {
    const screen = await render(<BottomNav items={TABS} groups={GROUPS} current="#home" />);
    const home = screen.getByRole("link", { name: "Home" }).element();
    const files = screen.getByRole("link", { name: "Files" }).element();
    const ratios = [
      textContrast(home),
      textContrast(files),
      await whileForced(home, ["hover"], () => textContrast(home)),
      await whileForced(files, ["hover"], () => textContrast(files)),
    ];
    expect(ratios.filter((ratio) => !(ratio >= 4.5))).toEqual([]);
    const card = resolveToken("card");
    expect(contrast(lineOf(home)?.color ?? card, card)).toBeGreaterThanOrEqual(3);
    const ring = await whileForced(home, ["focus", "focus-visible"], () => {
      const style = getComputedStyle(home);
      return {
        // A negative offset keeps the ring inside the tab, away from the screen's edge.
        shape: [style.outlineStyle, style.outlineWidth, style.outlineOffset].join(" "),
        ratio: contrast(paint(style.outlineColor), card),
      };
    });
    expect(ring.shape).toBe("solid 2px -2px");
    expect(ring.ratio).toBeGreaterThanOrEqual(3);
  });

  it("keeps the More sheet's links and headings at 4.5:1", async () => {
    const screen = await render(<BottomNav items={TABS} groups={GROUPS} current="#calendar" />);
    await openMore(screen);
    const sheet = screen.getByRole("dialog");
    const parts = [
      sheet.getByRole("link", { name: "Files" }),
      sheet.getByRole("link", { name: "Calendar" }),
      sheet.getByText("Library"),
      sheet.getByRole("button", { name: "Close" }),
    ].map((part) => textContrast(part.element()));
    expect(parts.filter((ratio) => !(ratio >= 4.5))).toEqual([]);
  });
});
