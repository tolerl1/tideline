// Opens the built example app (`pnpm build-example` first) under the address Pages gives it, and
// uses it as a person would: the theme boot, the table on its in-page server, and the other parts.
import { existsSync, readFileSync } from "node:fs";
import { createServer, type Server } from "node:http";
import { extname, join, normalize } from "node:path";
import { chromium, webkit, type Browser, type Page } from "playwright";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { chosenEngine } from "../engines.js";

const DIST = join(import.meta.dirname, "..", "..", "examples", "basic", "dist");
/** Where Pages serves the example. */
const BASE = "/tideline/example/";
const TYPES: Record<string, string> = {
  ".css": "text/css",
  ".html": "text/html",
  ".js": "text/javascript",
  ".woff2": "font/woff2",
};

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

/** A page at a width, with its console errors and the theme seen when the app's script began. */
async function open(
  width: number,
): Promise<{ page: Page; errors: string[]; bootSeen: () => Promise<unknown> }> {
  const page = await browser.newPage({ viewport: { width, height: 900 } });
  const errors: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error") {
      errors.push(message.text());
    }
  });
  page.on("pageerror", (error) => errors.push(error.message));
  // The app's script notes the theme it found before running: the boot script must have set it.
  await page.route("**/assets/*.js", async (route) => {
    const response = await route.fetch();
    const note =
      "window.exampleBootSeen = [document.documentElement.getAttribute('data-palette'), document.documentElement.getAttribute('data-theme')];\n";
    await route.fulfill({ response, body: note + (await response.text()) });
  });
  await page.goto(`${origin}${BASE}`);
  return {
    page,
    errors,
    bootSeen: async () => page.evaluate(() => Reflect.get(window, "exampleBootSeen")),
  };
}

/** The tasks' names the page shows now, in the wide table or the stacked list. */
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

/** Waits until a load has finished and rows show. */
async function rowsLoaded(page: Page): Promise<void> {
  await expect
    .poll(async () => (await shownTitles(page)).length, { timeout: 5000 })
    .toBeGreaterThan(0);
  await expect
    .poll(async () => page.locator('[aria-busy="true"]').count(), { timeout: 5000 })
    .toBe(0);
}

/** Presses Tab until `target` has focus, as a keyboard user would reach it. */
async function tabTo(page: Page, name: RegExp, most = 40): Promise<void> {
  for (let presses = 0; presses < most; presses += 1) {
    const focused = await page.evaluate(() => {
      const active = document.activeElement;
      return active === null
        ? ""
        : (active.getAttribute("aria-label") ?? "") +
            " " +
            (active.closest("label")?.textContent ?? active.textContent ?? "");
    });
    if (name.test(focused.trim())) {
      return;
    }
    await page.keyboard.press("Tab");
  }
  throw new Error(`Tab never reached ${String(name)}`);
}

/** Whether anything is wider than the window. */
async function overflows(page: Page): Promise<boolean> {
  return page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
}

describe("the built example", () => {
  it("builds into examples/basic/dist, with the boot script beside the page", () => {
    expect(existsSync(join(DIST, "index.html"))).toBe(true);
    expect(existsSync(join(DIST, "theme-boot.js"))).toBe(true);
    const html = readFileSync(join(DIST, "index.html"), "utf8");
    // A relative path, after the stylesheet, so it works under a sub-path and can read --card.
    expect(html).toMatch(/<script\s+src="\.\/theme-boot\.js"\s+data-storage-key="[^"]+"/);
    expect(html.indexOf("theme-boot.js")).toBeGreaterThan(html.indexOf('rel="stylesheet"'));
  });
});

describe("theme boot and switch", () => {
  it("sets the theme before the app runs, switches it from the page, and keeps it", async () => {
    const { page, errors, bootSeen } = await open(1280);
    try {
      await rowsLoaded(page);
      const boot = served.find(({ path }) => path === `${BASE}theme-boot.js`);
      expect(boot?.status).toBe(200);
      const html = page.locator("html");
      expect(await bootSeen()).toEqual(["olympic-coast", "light"]);

      await page.getByRole("combobox", { name: "Palette" }).selectOption({ label: "Puget Sound" });
      await expect.poll(async () => html.getAttribute("data-palette")).toBe("puget-sound");
      await page.getByRole("button", { name: "Dark", exact: true }).click();
      await expect.poll(async () => html.getAttribute("data-theme")).toBe("dark");
      const card = await page.evaluate(() =>
        getComputedStyle(document.documentElement).getPropertyValue("--card").trim(),
      );

      await page.reload();
      await rowsLoaded(page);
      expect(await bootSeen()).toEqual(["puget-sound", "dark"]);
      // The browser's bar follows --card, which the boot script reads after the stylesheet.
      expect(await page.locator('meta[name="theme-color"]').getAttribute("content")).toBe(card);

      await page.getByRole("button", { name: "Light", exact: true }).click();
      await expect.poll(async () => html.getAttribute("data-theme")).toBe("light");
      await page
        .getByRole("combobox", { name: "Palette" })
        .selectOption({ label: "Olympic Coast" });
      await expect.poll(async () => html.getAttribute("data-palette")).toBe("olympic-coast");
      expect(errors).toEqual([]);
    } finally {
      await page.close();
    }
  });
});

describe("the table", () => {
  it("loads, searches, filters, selects and switches footers, wide", async () => {
    const { page, errors } = await open(1280);
    try {
      // A loading state first: the server waits at least 300 ms.
      await expect
        .poll(async () => page.locator('[aria-busy="true"]').count(), { timeout: 2000 })
        .toBeGreaterThan(0);
      await rowsLoaded(page);
      expect(await page.getByText("1–10 of 120").count()).toBe(1);

      // Search, from the keyboard.
      await page.locator("body").focus();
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
      await rowsLoaded(page);
      await expect
        .poll(async () => page.locator(".tl-data-table tbody td:nth-child(4)").allInnerTexts())
        .toEqual(expect.arrayContaining(["Blocked"]));
      expect(
        (await page.locator(".tl-data-table tbody td:nth-child(4)").allInnerTexts()).every(
          (status) => status === "Blocked",
        ),
      ).toBe(true);

      // Selection, with the app's action.
      await page.locator(".tl-data-table tbody input[type=checkbox]").first().check();
      expect(await page.getByText("1 selected").count()).toBe(1);
      expect(await page.getByRole("button", { name: "Mark done" }).count()).toBe(1);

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

      expect(await overflows(page)).toBe(false);
      expect(errors).toEqual([]);
    } finally {
      await page.close();
    }
  });

  it("loads, searches and selects as a stacked list, narrow, in Puget Sound's dark mode", async () => {
    const { page, errors } = await open(390);
    try {
      await rowsLoaded(page);
      await page.getByRole("combobox", { name: "Palette" }).selectOption({ label: "Puget Sound" });
      await page.getByRole("button", { name: "Dark", exact: true }).click();
      expect(await page.locator(".tl-data-table__list").count()).toBe(1);

      await page
        .getByRole("searchbox", { name: "Search tasks" })
        .or(page.getByRole("textbox", { name: "Search tasks" }))
        .fill("albums");
      await page.keyboard.press("Enter");
      await expect.poll(async () => onlyAlbums(page)).toBe(true);

      await page.getByRole("button", { name: "Select", exact: true }).click();
      await page.locator(".tl-data-table__list input[type=checkbox]").first().check();
      expect(await page.getByText("1 selected").count()).toBe(1);

      await page.getByRole("button", { name: "As you scroll" }).click();
      await rowsLoaded(page);
      expect(await overflows(page)).toBe(false);
      expect(errors).toEqual([]);
    } finally {
      await page.close();
    }
  });
});

describe("error and retry", () => {
  it("shows the error state when a request fails, and Try again loads the rows", async () => {
    const { page, errors } = await open(1280);
    try {
      await rowsLoaded(page);
      const fail = page.getByRole("switch", { name: "Make the next request fail" });
      await fail.check();
      await page.getByRole("button", { name: "Next" }).click();
      await expect.poll(async () => page.getByText("Tasks didn't load").count()).toBe(1);
      // The switch turns itself off once its failure is used.
      expect(await fail.isChecked()).toBe(false);
      await page.getByRole("button", { name: "Try again" }).click();
      await rowsLoaded(page);
      expect(await page.getByText("11–20 of 120").count()).toBe(1);
      expect(errors).toEqual([]);
    } finally {
      await page.close();
    }
  });
});

describe("other components", () => {
  it("shows an alert, figures, a card, a select, a segmented control, a switch and a button", async () => {
    const { page, errors } = await open(1280);
    try {
      await rowsLoaded(page);
      expect(await page.locator(".tl-alert").getByText("Made-up data").count()).toBe(1);
      expect(await page.locator(".tl-stat").count()).toBe(3);
      expect(await page.getByRole("heading", { name: "Page settings" }).count()).toBe(1);
      expect(await page.getByRole("combobox", { name: "Palette" }).count()).toBe(1);
      expect(await page.getByRole("group", { name: "Mode" }).count()).toBe(1);
      expect(await page.getByRole("switch").count()).toBe(1);
      await page.getByRole("button", { name: "Reset sample tasks" }).click();
      expect(await page.getByText("The sample tasks are back as they were.").count()).toBe(1);
      expect(errors).toEqual([]);
    } finally {
      await page.close();
    }
  });
});
