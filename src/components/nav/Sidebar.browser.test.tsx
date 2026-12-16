// Sidebar in a real browser: semantics, the current page, layout and contrast.
import "../../tokens.css";
import "../../components.css";
import { page, userEvent } from "vitest/browser";
import { render } from "vitest-browser-react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { contrast, resolveToken } from "../../../test/color.js";
import { hasTouch, isIphone, setTouch } from "../../../test/emulate.js";
import { paint, parkPointer, SLOW, textContrast, whileForced } from "../../../test/states.js";
import { PALETTES, THEMES } from "../../tokens/palettes.js";
import type { NavLinkProps } from "./nav-links.js";
import { GROUPS, PAGE_NAMES } from "../../../test/nav-fixtures.js";
import { Sidebar } from "./Sidebar.js";

const root = document.documentElement;

beforeEach(async () => {
  await page.viewport(1280, 800);
  await parkPointer();
});

afterEach(async () => {
  root.removeAttribute("data-palette");
  root.removeAttribute("data-theme");
  await setTouch(false);
});

/** Every marked link's text and `aria-current` value. */
function marked() {
  return [...document.querySelectorAll("[aria-current]")].map((link) => [
    link.textContent,
    link.getAttribute("aria-current"),
  ]);
}

/** An element's painted fill. */
function fill(element: Element): string {
  return paint(getComputedStyle(element).backgroundColor).join();
}

/** An element's focus ring: its shape, and its contrast against the card it sits on. */
function ring(element: Element) {
  const style = getComputedStyle(element);
  return {
    shape: [style.outlineStyle, style.outlineWidth, style.outlineOffset].join(" "),
    ratio: contrast(paint(style.outlineColor), resolveToken("card")),
  };
}

describe("Sidebar", () => {
  it("is a navigation landmark with a header and every page, in named groups", async () => {
    const screen = await render(<Sidebar groups={GROUPS} header="Workspace" />);
    const nav = screen.getByRole("navigation", { name: "Pages" });
    await expect.element(nav).toBeVisible();
    expect(nav.element().firstElementChild?.textContent).toBe("Workspace");
    const names = nav.getByRole("link").elements();
    expect(names.map((link) => link.textContent)).toEqual(PAGE_NAMES);
    const library = nav.getByRole("list", { name: "Library" });
    expect(
      library
        .getByRole("link")
        .elements()
        .map((link) => link.textContent),
    ).toEqual(["Files", "Photos"]);
    await expect.element(nav.getByText("Empty")).not.toBeInTheDocument();
    expect(nav.getByRole("list").elements()).toHaveLength(4);
  });

  it("takes another name, and hides icons from screen readers", async () => {
    const screen = await render(<Sidebar groups={GROUPS} aria-label="Sections" />);
    const nav = screen.getByRole("navigation", { name: "Sections" }).element();
    const icons = [...nav.querySelectorAll("svg")];
    expect(icons).toHaveLength(5);
    expect(icons.every((icon) => icon.closest('[aria-hidden="true"]') !== null)).toBe(true);
  });

  it("marks only the current page, and nothing without a match", async () => {
    const screen = await render(<Sidebar groups={GROUPS} current="#photos" />);
    expect(marked()).toEqual([["Photos", "page"]]);
    await screen.rerender(<Sidebar groups={GROUPS} current="#photos/summer" />);
    expect(marked()).toEqual([]);
    await screen.rerender(<Sidebar groups={GROUPS} />);
    expect(marked()).toEqual([]);
  });

  it("draws plain links, or whatever renderLink returns", async () => {
    const screen = await render(<Sidebar groups={GROUPS} current="#files" />);
    const plain = screen.getByRole("link", { name: "Files" }).element();
    expect([plain.tagName, plain.getAttribute("href")]).toEqual(["A", "#files"]);

    const renderLink = vi.fn<(props: NavLinkProps) => React.ReactNode>((props) => (
      <a {...props} data-router="" />
    ));
    await screen.rerender(<Sidebar groups={GROUPS} current="#files" renderLink={renderLink} />);
    const links = screen.getByRole("link").elements();
    expect(links).toHaveLength(6);
    expect(links.every((link) => link.hasAttribute("data-router"))).toBe(true);
    const calls = renderLink.mock.calls.map(([props]) => props);
    expect(calls.find((props) => props.href === "#files")).toEqual({
      href: "#files",
      className: "tl-nav-link",
      "aria-current": "page",
      children: expect.anything(),
    });
    expect(calls.find((props) => props.href === "#home")).not.toHaveProperty("aria-current");
  });

  it("shows at 761px and wider, and is out of reach at 760px", async () => {
    await page.viewport(761, 800);
    const screen = await render(<Sidebar groups={GROUPS} />);
    await expect.element(screen.getByRole("navigation")).toBeVisible();
    await page.viewport(760, 800);
    const nav = document.querySelector(".tl-sidebar");
    expect(nav === null ? "" : getComputedStyle(nav).display).toBe("none");
    await userEvent.keyboard("{Tab}");
    expect(nav?.contains(document.activeElement)).toBe(false);
  });

  // A phone is always a touch screen, so these sizes for a mouse never show on one.
  it.skipIf(isIphone)("matches the reference panel and links", async () => {
    const screen = await render(
      <div style={{ inlineSize: "200px" }}>
        <Sidebar groups={GROUPS} current="#home" />
      </div>,
    );
    const nav = screen.getByRole("navigation").element();
    const link = screen.getByRole("link", { name: "Files" }).element();
    const icon = link.querySelector("svg");
    const heading = screen.getByText("Library").element();
    if (icon === null) {
      throw new Error("no icon");
    }
    const panel = getComputedStyle(nav);
    const style = getComputedStyle(link);
    const label = getComputedStyle(heading);
    expect({
      width: nav.getBoundingClientRect().width,
      position: [panel.position, panel.top],
      border: [panel.borderTopWidth, paint(panel.borderTopColor).join()],
      radius: panel.borderTopLeftRadius,
      padding: panel.padding,
      fill: paint(panel.backgroundColor).join(),
      linkHeight: link.getBoundingClientRect().height,
      linkText: [style.fontSize, style.fontWeight, paint(style.color).join()],
      linkShape: [style.columnGap, style.borderTopLeftRadius, style.paddingLeft],
      icon: icon.getBoundingClientRect().width,
      heading: [label.fontSize, label.fontWeight, paint(label.color).join()],
    }).toEqual({
      width: 200,
      position: ["sticky", "20px"],
      border: ["1px", resolveToken("border").join()],
      radius: "14px",
      padding: "16px 10px",
      fill: resolveToken("card").join(),
      linkHeight: 40,
      linkText: ["15px", "500", resolveToken("foreground").join()],
      linkShape: ["10px", "10px", "10px"],
      icon: 20,
      heading: ["12px", "500", resolveToken("muted-foreground").join()],
    });
  });

  it("stays on screen and scrolls inside when it's taller than the viewport", async () => {
    await page.viewport(1280, 240);
    const screen = await render(
      <div style={{ blockSize: "2000px" }}>
        <Sidebar groups={GROUPS} />
      </div>,
    );
    const nav = screen.getByRole("navigation").element();
    expect(nav.getBoundingClientRect().height).toBe(window.innerHeight - 40);
    expect(nav.scrollHeight).toBeGreaterThan(nav.clientHeight);
    window.scrollTo(0, 500);
    expect(nav.getBoundingClientRect().top).toBe(20);
    window.scrollTo(0, 0);
  });

  it.skipIf(!hasTouch)("makes links at least 44px tall on touch screens", async () => {
    const screen = await render(<Sidebar groups={GROUPS} />);
    const link = screen.getByRole("link", { name: "Files" }).element();
    await setTouch(true);
    await vi.waitFor(() => expect(matchMedia("(pointer: coarse)").matches).toBe(true), SLOW);
    expect(link.getBoundingClientRect().height).toBeGreaterThanOrEqual(44);
  });

  it("uses its own section's mode, not the page's", async () => {
    root.dataset.theme = "light";
    const screen = await render(
      <section data-palette="olympic-coast" data-theme="dark">
        <Sidebar groups={GROUPS} current="#home" />
      </section>,
    );
    const nav = screen.getByRole("navigation").element();
    const current = getComputedStyle(screen.getByRole("link", { name: "Home" }).element());
    expect(paint(getComputedStyle(nav).backgroundColor)).toEqual(resolveToken("card", nav));
    expect(paint(current.backgroundColor)).toEqual(resolveToken("foreground", nav));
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

  it("keeps links and headings at 4.5:1, at rest and on hover, and focus rings at 3:1", async () => {
    const screen = await render(<Sidebar groups={GROUPS} current="#home" />);
    const link = screen.getByRole("link", { name: "Files" }).element();
    const current = screen.getByRole("link", { name: "Home" }).element();
    const rest = fill(link);
    const hoverLink = await whileForced(link, ["hover"], () => [textContrast(link), fill(link)]);
    const hoverCurrent = await whileForced(current, ["hover"], () => [
      textContrast(current),
      fill(current),
    ]);
    const linkRing = await whileForced(link, ["focus", "focus-visible"], () => ring(link));
    const currentRing = await whileForced(current, ["focus", "focus-visible"], () => ring(current));
    const texts = [
      textContrast(link),
      textContrast(current),
      textContrast(screen.getByText("Library").element()),
      Number(hoverLink[0]),
      Number(hoverCurrent[0]),
    ];
    expect(texts.filter((ratio) => !(ratio >= 4.5))).toEqual([]);
    // A touch screen never shows hover (D-140).
    expect(hoverLink[1]).toBe(isIphone ? rest : resolveToken("secondary").join());
    expect(fill(current)).toBe(resolveToken("foreground").join());
    expect(hoverCurrent[1]).toBe(resolveToken("foreground").join());
    for (const { shape, ratio } of [linkRing, currentRing]) {
      expect(shape).toBe("solid 2px 2px");
      expect(ratio).toBeGreaterThanOrEqual(3);
    }
  });
});
