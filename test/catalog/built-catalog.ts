// oxlint-disable eslint/no-underscore-dangle -- Storybook's own name for its state
// Serves the built catalog and opens its docs pages in one browser.
import { existsSync, readFileSync } from "node:fs";
import { createServer, type Server } from "node:http";
import { extname, join, normalize } from "node:path";
import { chromium, webkit, type Browser, type Page } from "playwright";
import { chosenEngine } from "../engines.js";

declare global {
  /** Storybook's own state, with one render per story on the page. */
  var __STORYBOOK_PREVIEW__: { storyRenders: Array<{ isPending: () => boolean }> } | undefined;
}

const CATALOG = join(import.meta.dirname, "..", "..", "storybook-static");
const TYPES: Record<string, string> = {
  ".css": "text/css",
  ".html": "text/html",
  ".js": "text/javascript",
  ".json": "application/json",
  ".svg": "image/svg+xml",
  ".woff2": "font/woff2",
};

/** One page or story in the built catalog. */
interface Entry {
  id: string;
  title: string;
  type: string;
}

/** Every page and story, in the sidebar's order. */
function entries(): Entry[] {
  const index = join(CATALOG, "index.json");
  if (!existsSync(index)) {
    throw new Error("No built catalog. Run `pnpm build-storybook` first.");
  }
  const { entries: found = {} }: { entries?: Record<string, Entry> } = JSON.parse(
    readFileSync(index, "utf8"),
  );
  return Object.values(found);
}

/** The ids of every docs page in the built catalog. */
export function docsPages(): string[] {
  const ids = entries()
    .filter(({ type }) => type === "docs")
    .map(({ id }) => id);
  if (ids.length === 0) {
    throw new Error("The built catalog lists no docs pages.");
  }
  return ids;
}

/** The sidebar's folders and the pages in each, in order. */
export function folders(): Array<[folder: string, pages: string[]]> {
  const found = new Map<string, Set<string>>();
  for (const { title } of entries()) {
    const [folder = "", page] = title.split("/");
    const pages = found.get(folder) ?? new Set();
    found.set(folder, page === undefined ? pages : pages.add(page));
  }
  return [...found].map(([folder, pages]) => [folder, [...pages]]);
}

/** A palette and mode, as the toolbar names them. */
export interface Look {
  palette: string;
  theme: string;
}

/** The built catalog, open in a browser. Always `close` it. */
export interface Catalog {
  /** Opens a docs page, waits for its stories, and returns it. Close it before the next one. */
  open: (id: string, width: number, look: Look) => Promise<Page>;
  /** Opens a docs page in the whole site, sidebar included, served from a subfolder as on Pages. */
  openSite: (id: string) => Promise<Page>;
  /** Stops the browser and the file server. */
  close: () => Promise<void>;
}

/**
 * Waits until every story on the page has finished rendering. Storybook reloads the page if the
 * toolbar changes before that, which goes back to the palette and mode in the address.
 *
 * @param page - A docs page.
 */
export async function storiesFinished(page: Page): Promise<void> {
  await page.waitForFunction(() => {
    const stories = [...document.querySelectorAll(".sb-story")];
    const renders = globalThis.__STORYBOOK_PREVIEW__?.storyRenders ?? [];
    return (
      document.querySelector(".sbdocs-content h1") !== null &&
      // Each story draws into a container that's there, empty, from the start.
      stories.every((story) => story.querySelector('[id$="-inner"] > *, iframe') !== null) &&
      renders.length >= stories.length &&
      renders.every((render) => !render.isPending())
    );
  });
}

async function listen(server: Server): Promise<string> {
  await new Promise<void>((resolve) => {
    server.listen(0, "127.0.0.1", resolve);
  });
  const address = server.address();
  if (address === null || typeof address === "string") {
    throw new Error("the catalog's server has no port");
  }
  return `http://127.0.0.1:${address.port}`;
}

/** Starts the file server and the engine named by `TIDELINE_BROWSER`. */
export async function openCatalog(): Promise<Catalog> {
  const server = createServer((request, response) => {
    const { pathname } = new URL(request.url ?? "/", "http://localhost");
    const path = normalize(
      pathname.replace(/^\/tideline\/$/, "/index.html").replace(/^\/tideline\//, "/"),
    );
    const file = join(CATALOG, path);
    if (!existsSync(file) || extname(file) === "") {
      response.writeHead(404).end();
      return;
    }
    response.setHeader("content-type", TYPES[extname(file)] ?? "application/octet-stream");
    response.end(readFileSync(file));
  });
  // Never keep the process alive: if a run is cut short, the server goes with it.
  server.unref();
  const base = await listen(server);
  let browser: Browser;
  try {
    browser = await (chosenEngine() === "chromium" ? chromium : webkit).launch();
  } catch (error) {
    server.close();
    throw error;
  }
  return {
    open: async (id, width, look) => {
      const page = await browser.newPage({ viewport: { width, height: 844 } });
      const globals = `palette:${look.palette};theme:${look.theme}`;
      await page.goto(`${base}/iframe.html?id=${id}&viewMode=docs&globals=${globals}`, {
        waitUntil: "networkidle",
      });
      await storiesFinished(page);
      await page.evaluate(async () => document.fonts.ready);
      return page;
    },
    openSite: async (id) => {
      // Storybook draws only the sidebar rows that fit, so the window is tall enough for them all.
      const page = await browser.newPage({ viewport: { width: 1280, height: 2600 } });
      await page.goto(`${base}/tideline/?path=/docs/${id}`);
      return page;
    },
    close: async () => {
      await browser.close();
      server.closeAllConnections();
      server.close();
    },
  };
}
