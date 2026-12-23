// Opens the built example app (`pnpm build-example` first) at the address Pages gives it, and uses
// each section as a person would: the theme boot, the navigation, Overview, Tasks and Settings.
import { existsSync, readFileSync } from "node:fs";
import { createServer, type Server } from "node:http";
import { extname, join, normalize } from "node:path";
import { chromium, webkit, type Browser, type Locator, type Page } from "playwright";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { chosenEngine } from "../engines.js";
import { LATE, comeLate, isLateRun } from "../late.js";

const DIST = join(import.meta.dirname, "..", "..", "examples", "basic", "dist");
/** Where Pages serves the example. */
const BASE = "/tideline/example/";
const TYPES: Record<string, string> = {
  ".css": "text/css",
  ".html": "text/html",
  ".js": "text/javascript",
  ".woff2": "font/woff2",
};
const SECTIONS = ["Overview", "Tasks", "Settings"] as const;

let server: Server;
let browser: Browser;
let origin = "";
/** Every file the page asked for, with the status it got. */
const served: Array<{ path: string; status: number }> = [];

beforeAll(async () => {
  if (!existsSync(join(DIST, "index.html"))) {
    throw new Error("No built example. Run `pnpm build-example` first.");
  }
  server = createServer((request, response) => {
    const { pathname } = new URL(request.url ?? "/", "http://localhost");
    const inside = pathname.startsWith(BASE) ? pathname.slice(BASE.length) || "index.html" : "";
    const file = join(DIST, normalize(`/${inside}`));
    const status = inside !== "" && existsSync(file) && extname(file) !== "" ? 200 : 404;
    served.push({ path: pathname, status });
    if (status === 404) {
      response.writeHead(404).end();
      return;
    }
    response.setHeader("content-type", TYPES[extname(file)] ?? "application/octet-stream");
    response.end(readFileSync(file));
  });
  server.unref();
  await new Promise<void>((resolve) => {
    server.listen(0, "127.0.0.1", resolve);
  });
  const address = server.address();
  if (address === null || typeof address === "string") {
    throw new Error("the example's server has no port");
  }
  origin = `http://127.0.0.1:${address.port}`;
  browser = await (chosenEngine() === "chromium" ? chromium : webkit).launch();
});

afterAll(async () => {
  await browser?.close();
  server?.closeAllConnections();
  server?.close();
});

interface Opened {
  page: Page;
  /** The console's errors, and errors nothing caught. */
  errors: string[];
  /** `data-palette` and `data-theme` as the app's script found them, before it ran. */
  bootSeen: () => Promise<unknown>;
}

/** Opens the example at a width, on a touch screen if asked. */
async function open(width: number, touch = false): Promise<Opened> {
  const page = await browser.newPage({
    viewport: { width, height: 900 },
    ...(touch ? { hasTouch: true, isMobile: true } : {}),
  });
  if (isLateRun()) {
    await page.addInitScript(comeLate, LATE);
  }
  const errors: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error") {
      errors.push(message.text());
    }
  });
  page.on("pageerror", (error) => errors.push(error.message));
  // The app's script notes the theme it found before it runs: the boot script must have set it.
  await page.route("**/assets/*.js", async (route) => {
    const response = await route.fetch();
    const note =
      "window.exampleBootSeen = ['data-palette', 'data-theme'].map((name) => document.documentElement.getAttribute(name));\n";
    await route.fulfill({ response, body: note + (await response.text()) });
  });
  await page.goto(`${origin}${BASE}`);
  return {
    page,
    errors,
    bootSeen: async () => page.evaluate(() => Reflect.get(window, "exampleBootSeen")),
  };
}

/** Runs a test's steps on a fresh page, and closes it however they end. */
async function using(
  width: number,
  steps: (opened: Opened) => Promise<void>,
  touch = false,
): Promise<void> {
  const opened = await open(width, touch);
  try {
    await steps(opened);
    expect(opened.errors).toEqual([]);
  } finally {
    await opened.page.close();
  }
}

/** Goes to a section with whichever navigation shows, from the keyboard. */
async function go(page: Page, name: (typeof SECTIONS)[number]): Promise<void> {
  const link = page.getByRole("link", { name, exact: true }).locator("visible=true");
  await link.focus();
  await page.keyboard.press("Enter");
  await expect.poll(async () => page.evaluate(() => document.activeElement?.tagName)).toBe("H1");
  expect(await page.locator("h1").innerText()).toBe(name);
}

/** The tasks' names the table shows now, wide or stacked. */
async function shownTitles(page: Page): Promise<string[]> {
  return page
    .locator(
      ".tl-data-table tbody tr td:nth-child(2), .tl-data-table__list .tl-data-table__primary",
    )
    .allInnerTexts();
}

/** Whether the rows shown are all, and only, the search for "albums". */
async function onlyAlbums(page: Page): Promise<boolean> {
  const titles = await shownTitles(page);
  return titles.length > 0 && titles.every((title) => title.includes("albums"));
}

/** Waits until nothing is loading and the table shows rows. */
async function rowsLoaded(page: Page): Promise<void> {
  await expect.poll(async () => (await shownTitles(page)).length).toBeGreaterThan(0);
  await expect.poll(async () => page.locator('[aria-busy="true"]').count()).toBe(0);
}

/**
 * Waits for the wide table to show rows that all have this text in a column. Playwright looks at every
 * frame, and gives the fake server and a busy machine half a minute.
 */
async function rowsShow(page: Page, column: number, text: string): Promise<void> {
  await page.waitForFunction(
    ([selector, wanted]) => {
      const cells = [...document.querySelectorAll<HTMLElement>(selector)];
      return cells.length > 0 && cells.every((cell) => cell.innerText.trim() === wanted);
    },
    [`.tl-data-table tbody td:nth-child(${column})`, text] as const,
  );
}

/** The label of what has focus: its own name, or its label's text. */
async function focusedName(page: Page): Promise<string> {
  return page.evaluate(() => {
    const active = document.activeElement;
    const own = active?.getAttribute("aria-label") ?? "";
    return `${own} ${active?.closest("label")?.textContent ?? ""}`.trim();
  });
}

/** What kind of element has focus, and its text, such as "H2 Edit". */
async function focusedTag(page: Page): Promise<string> {
  return page.evaluate(() => {
    const active = document.activeElement;
    return `${active?.tagName ?? ""} ${active?.textContent ?? ""}`.trim();
  });
}

/** Presses Tab until something whose name matches has focus, as a keyboard user would. */
async function tabTo(page: Page, name: RegExp, left = 40): Promise<void> {
  if (name.test(await focusedName(page))) {
    return;
  }
  if (left === 0) {
    throw new Error(`Tab never reached ${String(name)}`);
  }
  await page.keyboard.press("Tab");
  await tabTo(page, name, left - 1);
}

/** Whether anything is wider than the window. */
async function overflows(page: Page): Promise<boolean> {
  return page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
}

/** Where something's top and bottom edges are on the screen. */
async function edges(part: Locator): Promise<{ top: number; bottom: number }> {
  return part.evaluate((element) => {
    const { top, bottom } = element.getBoundingClientRect();
    return { top, bottom };
  });
}

/** Whether a press at something's middle lands on it, with nothing over it. */
async function onTop(part: Locator): Promise<boolean> {
  return part.evaluate((element) => {
    const { left, top, width, height } = element.getBoundingClientRect();
    return element.contains(document.elementFromPoint(left + width / 2, top + height / 2));
  });
}

/** The room the app leaves around the page. */
async function space(page: Page): Promise<string> {
  return page.locator(".example-app").evaluate((app) => getComputedStyle(app).padding);
}

/** Waits for the toast to say something. */
async function toastSays(page: Page, text: string): Promise<void> {
  await expect.poll(async () => page.locator(".tl-toast").innerText()).toContain(text);
}

/** Visits each section in turn, checking that nothing overflows once it has loaded. */
async function visitAll(page: Page, left: readonly (typeof SECTIONS)[number][]): Promise<void> {
  const [name, ...rest] = left;
  if (name === undefined) {
    return;
  }
  await go(page, name);
  await expect.poll(async () => page.locator('[aria-busy="true"]').count()).toBe(0);
  expect(await overflows(page)).toBe(false);
  await visitAll(page, rest);
}

describe("the built example", () => {
  it("is in examples/basic/dist, with the boot script beside the page", () => {
    expect(existsSync(join(DIST, "theme-boot.js"))).toBe(true);
    const html = readFileSync(join(DIST, "index.html"), "utf8");
    // A relative path, after the stylesheet, so it works under a sub-path and can read --card.
    expect(html).toMatch(/<script\s+src="\.\/theme-boot\.js"\s+data-storage-key="[^"]+"/);
    expect(html.indexOf("theme-boot.js")).toBeGreaterThan(html.indexOf('rel="stylesheet"'));
    expect(html).toMatch(/<meta name="viewport" content="[^"]*\bviewport-fit=cover\b[^"]*"/);
  });
});

// Or the late run would check nothing here (test/late.ts).
it.runIf(isLateRun())("the page's late events come late in a late run", () =>
  using(1280, async ({ page }) => {
    const late = await page.evaluate(
      async () =>
        new Promise<number>((resolve) => {
          const box = document.createElement("div");
          box.style.cssText = "block-size: 100px; overflow: auto";
          box.innerHTML = '<div style="block-size: 1000px"></div>';
          document.body.append(box);
          box.addEventListener("scroll", (event) => resolve(performance.now() - event.timeStamp));
          box.scrollTop = 50;
        }),
    );
    expect(late).toBeGreaterThanOrEqual(LATE - 1);
  }),
);

describe("theme boot and switch", () => {
  it("sets the theme before the app runs, switches it in Settings, and keeps it", () =>
    using(1280, async ({ page, bootSeen }) => {
      const html = page.locator("html");
      await expect.poll(async () => page.locator("h1").count()).toBe(1);
      expect(served.find(({ path }) => path === `${BASE}theme-boot.js`)?.status).toBe(200);
      expect(await bootSeen()).toEqual(["olympic-coast", "light"]);

      await go(page, "Settings");
      await page.getByRole("combobox", { name: "Palette" }).selectOption({ label: "Puget Sound" });
      await expect.poll(async () => html.getAttribute("data-palette")).toBe("puget-sound");
      await page.getByRole("button", { name: "Dark", exact: true }).click();
      await expect.poll(async () => html.getAttribute("data-theme")).toBe("dark");
      const card = await page.evaluate(() =>
        getComputedStyle(document.documentElement).getPropertyValue("--card").trim(),
      );

      await page.reload();
      await expect.poll(async () => page.locator("h1").count()).toBe(1);
      expect(await bootSeen()).toEqual(["puget-sound", "dark"]);
      // The browser's bar follows --card, which the boot script reads after the stylesheet.
      expect(await page.locator('meta[name="theme-color"]').getAttribute("content")).toBe(card);

      await go(page, "Settings");
      await page.getByRole("button", { name: "Light", exact: true }).click();
      await expect.poll(async () => html.getAttribute("data-theme")).toBe("light");
      await page
        .getByRole("combobox", { name: "Palette" })
        .selectOption({ label: "Olympic Coast" });
      await expect.poll(async () => html.getAttribute("data-palette")).toBe("olympic-coast");
    }));
});

describe("the shell", () => {
  it.each([
    { how: "tap", width: 390 },
    { how: "click", width: 390 },
    { how: "click", width: 1280 },
    { how: "key", width: 390 },
    { how: "key", width: 1280 },
  ])("focuses the page's title without a ring after a $how at $width px", ({ how, width }) =>
    using(
      width,
      async ({ page }) => {
        // Safari doesn't focus a tapped link; Playwright's WebKit does.
        for (const likeSafari of how === "key" ? [false] : [false, true]) {
          if (likeSafari) {
            // oxlint-disable-next-line no-await-in-loop -- one page after another
            await page.evaluate(() =>
              document.addEventListener("mousedown", (event) => event.preventDefault()),
            );
          }
          for (const name of ["Tasks", "Settings", "Overview"] as const) {
            const link = page.getByRole("link", { name, exact: true }).locator("visible=true");
            // oxlint-disable no-await-in-loop -- as above
            if (how === "key") {
              await link.focus();
              await page.keyboard.press("Enter");
            } else {
              await (how === "tap" ? link.tap() : link.click());
            }
            await expect.poll(async () => focusedTag(page)).toBe(`H1 ${name}`);
            expect(
              await page.locator("h1").evaluate((title) => getComputedStyle(title).outlineStyle),
            ).toBe("none");
            // oxlint-enable no-await-in-loop
          }
        }
      },
      how === "tap",
    ),
  );

  it.each([
    { width: 1280, nav: ".tl-sidebar", dark: false },
    { width: 390, nav: ".tl-bottom-nav", dark: false },
    { width: 390, nav: ".tl-bottom-nav", dark: true },
  ])(
    "switches sections with the navigation at $width px (dark: $dark), and nothing overflows",
    ({ width, nav, dark }) =>
      using(width, async ({ page }) => {
        await expect.poll(async () => page.locator(nav).isVisible()).toBe(true);
        if (dark) {
          await go(page, "Settings");
          await page
            .getByRole("combobox", { name: "Palette" })
            .selectOption({ label: "Puget Sound" });
          await page.getByRole("button", { name: "Dark", exact: true }).click();
        }
        await visitAll(page, [...SECTIONS, "Overview"]);
      }),
  );
});

describe("Overview", () => {
  it("loads its figures, picks a project, switches weeks and shows an empty state", () =>
    using(1280, async ({ page }) => {
      // Placeholders first: the server waits at least 300 ms.
      await expect.poll(async () => page.locator(".tl-skeleton").count()).toBeGreaterThan(0);
      await expect.poll(async () => page.locator(".tl-stat").count()).toBe(4);
      // The one alert at rest is the blocked tasks' warning.
      expect(await page.locator(".tl-alert").allInnerTexts()).toEqual([
        expect.stringMatching(/^Warning:\s+\d+ blocked/),
      ]);
      expect(await page.getByRole("meter", { name: "Hours done" }).count()).toBe(1);
      expect(await page.getByRole("listitem").count()).toBeGreaterThan(3);

      await page.getByRole("button", { name: "All projects" }).click();
      await page.getByRole("button", { name: "Team offsite", exact: true }).click();
      await page.getByRole("button", { name: "Apply" }).click();
      await expect.poll(async () => page.getByText("Nothing due this week").count()).toBe(1);
      await page.getByRole("tab", { name: "Next week" }).click();
      await expect
        .poll(async () => page.getByRole("tabpanel").getByRole("listitem").count())
        .toBe(1);

      // The icon button's tooltip shows on keyboard focus.
      await page.locator("h1").focus();
      await tabTo(page, /^Remind me about tasks due soon$/);
      await expect
        .poll(async () => page.locator('[role="tooltip"]:popover-open').innerText())
        .toBe("Remind me about tasks due soon");
      await page.keyboard.press("Enter");
      await toastSays(page, "reminder");
    }));
});

describe("Tasks", () => {
  it("loads, searches, filters, selects and switches footers, wide", () =>
    using(1280, async ({ page }) => {
      await go(page, "Tasks");
      await expect.poll(async () => page.locator('[aria-busy="true"]').count()).toBeGreaterThan(0);
      await rowsLoaded(page);
      expect(await page.getByText("1–10 of 120").count()).toBe(1);
      expect(await page.locator(".tl-data-table__capsule").count()).toBe(0);

      // Search, from the keyboard.
      await tabTo(page, /Search tasks/);
      await page.keyboard.type("albums");
      await page.keyboard.press("Enter");
      await expect.poll(async () => onlyAlbums(page)).toBe(true);

      // No matches: No results, and Clear filters brings every task back.
      await page.keyboard.press("ControlOrMeta+a");
      await page.keyboard.type("zzz");
      await page.keyboard.press("Enter");
      await expect.poll(async () => page.getByText("No results").count()).toBe(1);
      await page.getByRole("button", { name: "Clear filters" }).click();
      await rowsLoaded(page);
      expect(await page.getByText("1–10 of 120").count()).toBe(1);

      // A column filter, from the keyboard: Status → Blocked.
      await page.getByRole("button", { name: "Filter Status" }).focus();
      await page.keyboard.press("Enter");
      await tabTo(page, /^Blocked/);
      await page.keyboard.press("Space");
      await page.keyboard.press("Escape");
      await rowsShow(page, 4, "Blocked");
      await rowsLoaded(page);

      // Selection, with the app's action.
      await page.locator(".tl-data-table tbody input[type=checkbox]").first().check();
      expect(await page.locator(".tl-data-table__bar-count").innerText()).toBe("1 selected");
      await page.getByRole("button", { name: "Mark done" }).click();
      await toastSays(page, "Marked 1 task done.");

      // The footer switch, from the keyboard: endless scroll says how many show.
      await page.getByRole("button", { name: "By page" }).focus();
      await page.keyboard.press("Tab");
      await page.keyboard.press("Enter");
      expect(
        await page.getByRole("button", { name: "As you scroll" }).getAttribute("aria-pressed"),
      ).toBe("true");
      await rowsLoaded(page);
      await expect
        .poll(async () => page.getByText(/Showing \d+ of \d+|That's everything/).count())
        .toBe(1);
    }));

  it("deletes two tasks with Undo, and edits two together, saving only what changed", () =>
    using(1280, async ({ page }) => {
      await go(page, "Tasks");
      await rowsLoaded(page);
      const cells = (column: number) =>
        page.locator(`.tl-data-table tbody td:nth-child(${column})`).allInnerTexts();
      const [first, second] = await shownTitles(page);
      const boxes = page.locator(".tl-data-table tbody input[type=checkbox]");

      // Delete asks first, then the rows go with an Undo toast, and Undo brings them back.
      await boxes.nth(0).check();
      await boxes.nth(1).check();
      await page.getByRole("toolbar").getByRole("button", { name: "Delete" }).click();
      const ask = page.getByRole("alertdialog", { name: "Delete 2 tasks?" });
      await ask.waitFor();
      expect(await focusedName(page)).toBe("");
      expect(await page.evaluate(() => document.activeElement?.textContent)).toBe("Cancel");
      await ask.getByRole("button", { name: "Delete" }).click();
      await toastSays(page, "2 tasks deleted");
      await rowsLoaded(page);
      await expect.poll(async () => page.getByText("1–10 of 118").count()).toBe(1);
      expect(await shownTitles(page)).not.toContain(first);
      await page.getByRole("button", { name: "Undo" }).click();
      await expect.poll(async () => page.getByText("1–10 of 120").count()).toBe(1);
      await rowsLoaded(page);
      expect((await shownTitles(page)).slice(0, 2)).toEqual([first, second]);

      // Edit: one form for both, with Mixed where they differ; only Status changes.
      const projects = (await cells(3)).slice(0, 2);
      await boxes.nth(0).check();
      await boxes.nth(1).check();
      await page.getByRole("toolbar").getByRole("button", { name: "Edit" }).click();
      const form = page.getByRole("dialog", { name: "Edit" });
      await form.waitFor();
      expect(await focusedTag(page)).toBe("H2 Edit");
      expect(await form.innerText()).toContain("Only the fields you change are saved.");
      await form.getByLabel("Status").selectOption("Blocked");
      await form.getByRole("button", { name: "Save" }).click();
      await toastSays(page, "2 tasks updated");
      // The rows load again a moment after the toast.
      await expect.poll(async () => (await cells(4)).slice(0, 2)).toEqual(["Blocked", "Blocked"]);
      await rowsLoaded(page);
      expect((await shownTitles(page)).slice(0, 2)).toEqual([first, second]);
      expect((await cells(3)).slice(0, 2)).toEqual(projects);
      expect(await page.locator(".tl-data-table tbody input:checked").count()).toBe(0);
    }));

  it("searches and selects in the stacked list, narrow", () =>
    using(390, async ({ page }) => {
      await go(page, "Tasks");
      await rowsLoaded(page);
      expect(await page.locator(".tl-data-table__list").count()).toBe(1);
      await page.getByLabel("Search tasks", { exact: true }).fill("albums");
      await page.keyboard.press("Enter");
      await expect.poll(async () => onlyAlbums(page)).toBe(true);
      await page.getByRole("button", { name: "Select", exact: true }).click();
      await page.locator(".tl-data-table__list .tl-data-table__stacked-row").first().click();
      expect(
        await page.locator(".tl-data-table__select-count").locator("visible=true").innerText(),
      ).toBe("1 selected");
    }));

  it("pages with the capsule, clear of the navigation and a toast, narrow", () =>
    using(390, async ({ page }) => {
      await go(page, "Tasks");
      await rowsLoaded(page);
      const capsule = page.getByRole("group", { name: "Pages" });
      const next = capsule.getByRole("button", { name: "Next page" });
      expect(await capsule.getAttribute("data-look")).toBe("capsule");
      const where = capsule.locator(".tl-data-table__range");
      expect(await where.innerText()).toBe("1 of 12");

      // Above the bar from the start, with rows still to scroll to.
      expect(await page.evaluate(() => window.scrollY)).toBe(0);
      const bar = await edges(page.locator(".tl-bottom-nav"));
      expect(await page.evaluate(() => document.documentElement.scrollHeight)).toBeGreaterThan(
        bar.bottom,
      );
      await expect.poll(async () => (await edges(capsule)).bottom).toBeLessThan(bar.top);
      expect(await onTop(next)).toBe(true);

      // A toast shows above it, and Next still works.
      await page.locator(".tl-data-table__list .tl-data-table__stacked-row").first().click();
      const details = page.locator("dialog[open]");
      await details.getByRole("button", { name: "Mark done" }).click();
      await toastSays(page, "Marked 1 task done.");
      await rowsLoaded(page);
      const toast = page.locator(".tl-toast__bar");
      await expect
        .poll(async () => (await edges(toast)).bottom <= (await edges(capsule)).top)
        .toBe(true);
      expect(await onTop(next)).toBe(true);
      const before = await shownTitles(page);
      await next.click();
      await expect.poll(async () => where.innerText()).toBe("2 of 12");
      // The number changes at once, and the rows when the server answers.
      await expect.poll(async () => shownTitles(page)).not.toEqual(before);
      await rowsLoaded(page);

      // Endless scroll has no pager.
      await page.getByRole("button", { name: "As you scroll" }).click();
      await rowsLoaded(page);
      expect(await capsule.count()).toBe(0);
    }));

  it.each([
    { name: "", larger: 1, safe: 0 },
    { name: ", with text at 200%", larger: 2, safe: 0 },
    // Only Chromium can pretend to have one.
    ...(chosenEngine() === "chromium" ? [{ name: ", with a safe area", larger: 1, safe: 34 }] : []),
  ])("keeps the capsule in one place to the end of the list$name, narrow", ({ larger, safe }) =>
    using(390, async ({ page }) => {
      if (larger > 1) {
        await page.addStyleTag({ content: `html { font-size: ${larger * 100}%; }` });
      }
      if (safe > 0) {
        const devtools = await page.context().newCDPSession(page);
        await devtools.send("Emulation.setSafeAreaInsetsOverride", { insets: { bottom: safe } });
      }
      await go(page, "Tasks");
      await rowsLoaded(page);
      const capsule = page.getByRole("group", { name: "Pages" });
      const nav = page.locator(".tl-bottom-nav");
      const gap = 12 * larger;
      const above = async (): Promise<number> =>
        (await edges(nav)).top - (await edges(capsule)).bottom;
      await expect
        .poll(async () => (await edges(nav)).bottom - (await edges(nav)).top)
        .toBe(64 * larger + 1 + safe);
      const end = await page.evaluate(
        () => document.documentElement.scrollHeight - window.innerHeight,
      );
      expect(end).toBeGreaterThan(50);
      for (const place of [0, end / 2, end]) {
        // oxlint-disable-next-line no-await-in-loop -- one place after another
        await page.evaluate((top) => window.scrollTo(0, top), place);
        // oxlint-disable-next-line no-await-in-loop -- as above
        await expect.poll(above).toBeCloseTo(gap, 0);
      }
      // At the end it's below the card, which it doesn't touch.
      const card = await edges(page.locator(".tl-data-table__scroll"));
      expect((await edges(capsule)).top - card.bottom).toBeCloseTo(gap, 0);
      const last = page.locator(".tl-data-table__list .tl-data-table__stacked-row").last();
      expect((await edges(last)).bottom).toBeLessThanOrEqual((await edges(capsule)).top);
    }),
  );

  it("leaves the usual space around each page without safe areas, narrow and wide", async () => {
    await using(390, async ({ page }) => {
      expect(await space(page)).toBe("20px 16px 120px");
      await go(page, "Settings");
      expect(await space(page)).toBe("20px 16px 120px");
      await go(page, "Tasks");
      expect(await space(page)).toBe("20px 16px 77px");
    });
    await using(1280, async ({ page }) => {
      await go(page, "Tasks");
      expect(await space(page)).toBe("20px 16px");
    });
  });

  it("starts a task's details and Edit on their titles, not an action or a dropdown, narrow", () =>
    using(390, async ({ page }) => {
      await go(page, "Tasks");
      await rowsLoaded(page);
      const row = page.locator(".tl-data-table__list .tl-data-table__stacked-row").first();
      const name = await row.locator(".tl-data-table__primary").innerText();
      await row.click();
      const details = page.getByRole("dialog", { name });
      await details.waitFor();
      expect(await focusedTag(page)).toBe(`H2 ${name}`);
      await details.getByRole("button", { name: "Edit" }).click();
      const form = page.getByRole("dialog", { name: "Edit" });
      await form.waitFor();
      expect(await focusedTag(page)).toBe("H2 Edit");
    }));

  it("adds a task in a sheet, checking its title first", () =>
    using(1280, async ({ page }) => {
      await go(page, "Tasks");
      await rowsLoaded(page);
      await page.getByRole("button", { name: "New task" }).click();
      const sheet = page.getByRole("dialog", { name: "New task" });
      await sheet.waitFor();
      // The app marks its first field as the starting place (D-445).
      expect(await page.evaluate(() => document.activeElement?.getAttribute("name"))).toBe("title");
      await sheet.getByRole("button", { name: "Add task" }).click();
      expect(await sheet.getByText("Give the task a title.").count()).toBe(1);
      expect(await page.evaluate(() => document.activeElement?.getAttribute("name"))).toBe("title");
      await page.keyboard.type("Water the plants");
      await sheet.getByRole("button", { name: "High" }).click();
      await sheet.getByRole("button", { name: "Add task" }).click();
      await expect.poll(async () => sheet.isVisible()).toBe(false);
      await toastSays(page, 'Added "Water the plants".');
    }));

  it("explains the table's keys in a popover, and resets the tasks from the ⋯ menu", () =>
    using(1280, async ({ page }) => {
      await go(page, "Tasks");
      await rowsLoaded(page);
      await page.getByRole("button", { name: "Table keys" }).click();
      const keys = page.getByRole("dialog", { name: "Table keys" });
      await expect.poll(async () => keys.getByText("Move between rows").isVisible()).toBe(true);
      await page.keyboard.press("Escape");
      await page.getByRole("button", { name: "More task actions" }).click();
      await page.getByRole("menuitem", { name: "Reset sample tasks" }).click();
      await toastSays(page, "The sample tasks are back as they were.");
    }));

  it("shows the error state when a request fails, and Try again loads the rows", () =>
    using(1280, async ({ page }) => {
      await go(page, "Tasks");
      await rowsLoaded(page);
      await page.getByRole("button", { name: "More task actions" }).click();
      const failItem = page.getByRole("menuitemcheckbox", { name: "Make the next request fail" });
      await failItem.click();
      await expect.poll(async () => failItem.getAttribute("aria-checked")).toBe("true");
      await page.keyboard.press("Escape");
      await page.getByRole("button", { name: "Next" }).click();
      await expect.poll(async () => page.getByText("Tasks didn't load").count()).toBe(1);
      // The switch turns itself off once its failure is used.
      await go(page, "Settings");
      const fail = page.getByRole("switch", { name: "Make the next request fail" });
      expect(await fail.isChecked()).toBe(false);
      await go(page, "Tasks");
      await rowsLoaded(page);
    }));
});

describe("Settings", () => {
  it("checks the form when it's saved, focuses the first problem, then saves", () =>
    using(1280, async ({ page }) => {
      await go(page, "Settings");
      const name = page.getByRole("textbox", { name: "Display name" });
      const email = page.getByRole("textbox", { name: "Email" });
      await name.fill("");
      await page.getByRole("button", { name: "Clear email" }).click();
      expect(await email.inputValue()).toBe("");
      await email.fill("not an address");
      await page.getByRole("button", { name: "Save settings" }).click();
      expect(await page.getByText("Enter a name.").count()).toBe(1);
      expect(await page.getByText("Enter an email address like name@example.com.").count()).toBe(1);
      expect(await name.evaluate((input) => input === document.activeElement)).toBe(true);

      await name.fill("Alex Morgan");
      await email.fill("alex@example.com");
      await page.getByRole("checkbox", { name: "Email me a weekly summary" }).uncheck();
      await page.getByRole("radio", { name: "Sunday" }).check();
      await page.getByRole("switch", { name: "Daily reminders" }).check();
      await page.getByRole("button", { name: "Save settings" }).click();
      await toastSays(page, "Settings saved.");
      expect(await page.getByText("Enter a name.").count()).toBe(0);
    }));
});

/** A screen with safe areas: what a phone or tablet keeps for its status bar, camera and home indicator. */
interface Screen {
  name: string;
  width: number;
  height: number;
  safe: { top: number; right: number; bottom: number; left: number };
  /** Whether the table stacks its rows there, which decides the sheets it has. */
  stacked: boolean;
  /** The sheets that put something outside the safe areas: a component's fault, listed in TASKS.md (D-480). */
  sheetsOut: string[];
}

const BAR_SCREENS: Screen[] = [
  {
    name: "a phone upright",
    width: 390,
    height: 844,
    safe: { top: 59, right: 0, bottom: 34, left: 0 },
    stacked: true,
    sheetsOut: ["Projects", "New task", "Details", "Edit", "Delete", "Filters"],
  },
  {
    name: "a zoomed phone on its side",
    width: 693,
    height: 320,
    safe: { top: 0, right: 47, bottom: 21, left: 47 },
    stacked: true,
    sheetsOut: ["Edit"],
  },
];
const SIDEBAR_SCREENS: Screen[] = [
  {
    name: "a phone on its side",
    width: 844,
    height: 390,
    safe: { top: 0, right: 59, bottom: 21, left: 59 },
    stacked: true,
    sheetsOut: ["Edit"],
  },
  {
    name: "a tablet",
    width: 1024,
    height: 768,
    safe: { top: 32, right: 0, bottom: 20, left: 0 },
    stacked: false,
    sheetsOut: ["Edit"],
  },
];
const SCREENS = [...BAR_SCREENS, ...SIDEBAR_SCREENS];

/** Runs a test's steps on a touch screen with safe areas, without animations, so places are final. */
async function onScreen(screen: Screen, steps: (page: Page) => Promise<void>): Promise<void> {
  await using(
    screen.width,
    async ({ page }) => {
      await page.setViewportSize({ width: screen.width, height: screen.height });
      await page.emulateMedia({ reducedMotion: "reduce" });
      const devtools = await page.context().newCDPSession(page);
      await devtools.send("Emulation.setSafeAreaInsetsOverride", { insets: screen.safe });
      await expect.poll(async () => page.locator(".tl-stat").count()).toBe(4);
      await steps(page);
    },
    true,
  );
}

/** How far a box goes outside the safe areas, or 0. */
async function outside(part: Locator, { safe }: Screen): Promise<number> {
  return part.evaluate((element, { top, right, bottom, left }) => {
    const box = element.getBoundingClientRect();
    return Math.max(
      0,
      top - box.top,
      left - box.left,
      box.right - (window.innerWidth - right),
      box.bottom - (window.innerHeight - bottom),
    );
  }, safe);
}

/**
 * The controls and text in a part that are outside the safe areas, each scrolled as near the part's middle
 * as it goes if asked, so what only needs a scroll doesn't count.
 */
async function partsOutside(part: Locator, { safe }: Screen, scroll = false): Promise<string[]> {
  return part.evaluate(
    (root, { areas: { top, right, bottom, left }, scrolls }) => {
      const shown = [...root.querySelectorAll<HTMLElement>("*")].filter((element) => {
        const { width, height } = element.getBoundingClientRect();
        const says = [...element.childNodes].some(
          (node) => node.nodeType === Node.TEXT_NODE && node.textContent?.trim() !== "",
        );
        // Visually hidden text is 1px.
        return (
          width > 2 && height > 2 && (says || element.matches("a, button, input, select, textarea"))
        );
      });
      if (shown.length === 0) {
        throw new Error("nothing to check");
      }
      return shown
        .filter((element) => {
          if (scrolls) {
            element.scrollIntoView({ block: "center", behavior: "instant" });
          }
          const box = element.getBoundingClientRect();
          // Half a pixel for rounding.
          return (
            box.top < top - 0.5 ||
            box.left < left - 0.5 ||
            box.right > window.innerWidth - right + 0.5 ||
            box.bottom > window.innerHeight - bottom + 0.5
          );
        })
        .map((element) => `${element.tagName} ${element.textContent?.trim() ?? ""}`);
    },
    { areas: safe, scrolls: scroll },
  );
}

/** Scrolls the page to its end. */
async function toEnd(page: Page): Promise<void> {
  const end = await page.evaluate(() => {
    const bottom = document.documentElement.scrollHeight - window.innerHeight;
    window.scrollTo(0, bottom);
    return bottom;
  });
  await expect.poll(async () => page.evaluate(() => window.scrollY)).toBeCloseTo(end, 0);
}

/** Opens every sheet the example has, and names those with something outside the safe areas. */
async function sheetsOutside(page: Page, screen: Screen): Promise<string[]> {
  const found: string[] = [];
  const sheet = page.locator("dialog[open]");
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const check = async (name: string, title: string | RegExp): Promise<void> => {
    await sheet.getByRole("heading", { name: title }).waitFor();
    expect(await sheet.count()).toBe(1);
    if ((await partsOutside(sheet, screen, true)).length > 0) {
      found.push(name);
    }
  };
  const close = async (): Promise<void> => {
    await page.keyboard.press("Escape");
    await expect.poll(async () => sheet.count()).toBe(0);
  };

  await button("All projects").click();
  await check("Projects", "Show a project");
  await close();
  await go(page, "Tasks");
  await rowsLoaded(page);
  await button("New task").click();
  await check("New task", "New task");
  await close();

  const row = page.locator(".tl-data-table__stacked-row").first();
  expect((await row.count()) > 0).toBe(screen.stacked);
  if (screen.stacked) {
    const title = await row.locator(".tl-data-table__primary").innerText();
    await row.click();
    await check("Details", title);
    await sheet.getByRole("button", { name: "Edit" }).click();
    await check("Edit", "Edit");
    await close();
    await row.click();
    await sheet.getByRole("button", { name: "Delete" }).click();
    await check("Delete", "Delete this task?");
    await close();
    await page
      .getByRole("button", { name: /^Filter/ })
      .first()
      .click();
    await check("Filters", /filter/i);
    await close();
  } else {
    await page.locator(".tl-data-table tbody input[type=checkbox]").first().check();
    const bar = page.getByRole("toolbar");
    await bar.getByRole("button", { name: "Edit" }).click();
    await check("Edit", "Edit");
    await close();
    await bar.getByRole("button", { name: "Delete" }).click();
    await check("Delete", "Delete this task?");
    await close();
  }
  return found;
}

// Only Chromium can pretend to have safe areas.
describe.runIf(chosenEngine() === "chromium")("safe areas", () => {
  it.each(SCREENS)("keep every section's content clear on $name", (screen) =>
    onScreen(screen, async (page) => {
      const main = page.locator(".example-main");
      for (const name of ["Tasks", "Settings", "Overview"] as const) {
        // oxlint-disable no-await-in-loop -- one section after another
        await go(page, name);
        await expect.poll(async () => page.locator('[aria-busy="true"]').count()).toBe(0);
        await page.evaluate(() => window.scrollTo(0, 0));
        await expect.poll(async () => page.evaluate(() => window.scrollY)).toBe(0);
        const start = await main.boundingBox();
        expect(start?.y).toBeGreaterThanOrEqual(screen.safe.top);
        expect(start?.x).toBeGreaterThanOrEqual(screen.safe.left);
        expect((start?.x ?? 0) + (start?.width ?? 0)).toBeLessThanOrEqual(
          screen.width - screen.safe.right,
        );
        expect(await overflows(page)).toBe(false);
        await toEnd(page);
        expect((await edges(main)).bottom).toBeLessThanOrEqual(screen.height - screen.safe.bottom);
        // oxlint-enable no-await-in-loop
      }
    }),
  );

  it.each(SIDEBAR_SCREENS)("keep the sidebar clear on $name", (screen) =>
    onScreen(screen, async (page) => {
      const sidebar = page.locator(".tl-sidebar");
      expect(await outside(sidebar, screen)).toBe(0);
      // Its empty top edge goes under a tablet's status bar once the page scrolls (D-481), not its text.
      await toEnd(page);
      expect(await page.evaluate(() => window.scrollY)).toBeGreaterThan(20 + screen.safe.top);
      expect(await partsOutside(sidebar, screen)).toEqual([]);
      await page.getByRole("button", { name: "Remind me about tasks due soon" }).click();
      await toastSays(page, "reminder");
      expect(await outside(page.locator(".tl-toast__bar"), screen)).toBe(0);
    }),
  );

  it.each(BAR_SCREENS)("keep the bar's labels, the capsule and a toast clear on $name", (screen) =>
    onScreen(screen, async (page) => {
      await go(page, "Tasks");
      await rowsLoaded(page);
      const nav = page.locator(".tl-bottom-nav");
      const capsule = page.getByRole("group", { name: "Pages" });
      const toast = page.locator(".tl-toast__bar");
      expect(await nav.locator(".tl-nav-label").allInnerTexts()).toEqual([...SECTIONS]);
      expect(await partsOutside(nav, screen)).toEqual([]);

      const end = await page.evaluate(
        () => document.documentElement.scrollHeight - window.innerHeight,
      );
      expect(end).toBeGreaterThan(50);
      for (const place of [0, end / 2, end]) {
        // oxlint-disable no-await-in-loop -- one place after another
        await page.evaluate((top) => window.scrollTo(0, top), place);
        await expect
          .poll(async () => (await edges(nav)).top - (await edges(capsule)).bottom)
          .toBeCloseTo(12, 0);
        // oxlint-enable no-await-in-loop
      }
      expect(await outside(capsule, screen)).toBe(0);

      await page.locator(".tl-data-table__stacked-row").first().click();
      await page.locator("dialog[open]").getByRole("button", { name: "Mark done" }).click();
      await toastSays(page, "Marked 1 task done.");
      await expect
        .poll(async () => (await edges(toast)).bottom <= (await edges(capsule)).top)
        .toBe(true);
      expect(await outside(toast, screen)).toBe(0);
    }),
  );

  // A new name here is a new fault. A missing one is fixed: take it off the screen's list and TASKS.md.
  it.each(SCREENS)("are kept by every sheet but the ones known to be wrong on $name", (screen) =>
    onScreen(screen, async (page) => {
      expect(await sheetsOutside(page, screen)).toEqual(screen.sheetsOut);
    }),
  );
});
