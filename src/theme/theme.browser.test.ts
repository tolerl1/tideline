// The theme runtime and boot script in a real browser, with the device's setting emulated.
import "../tokens.css";
import { setMedia } from "../../test/emulate.js";
import { act, createElement, type ReactNode } from "react";
import { createRoot, hydrateRoot, type Root } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import bootScriptUrl from "./theme-boot.js?url";
import { useTheme } from "./react.js";
import {
  DEFAULT_STORAGE_KEY,
  DEFAULT_THEME,
  applyTheme,
  getTheme,
  readTheme,
  setTheme,
  startTheme,
  subscribeTheme,
  type ThemeChoice,
  type ThemeStorage,
} from "./theme.js";

declare global {
  // React's flag that tells act() it runs in a test.
  var IS_REACT_ACT_ENVIRONMENT: boolean;
}
globalThis.IS_REACT_ACT_ENVIRONMENT = true;

const root = document.documentElement;
let stop: (() => void) | undefined;
let bar: HTMLMetaElement;

/** Emulates the device's light or dark setting. */
async function emulateDevice(scheme: "light" | "dark"): Promise<void> {
  await setMedia({ "prefers-color-scheme": scheme });
}

/**
 * Changes the device's setting, and waits until the page has heard. This listener is newer than any
 * the theme left behind, and browsers call them in order, so those have run by then too.
 */
async function deviceChanges(scheme: "light" | "dark"): Promise<void> {
  const heard = new Promise((resolve) => {
    matchMedia("(prefers-color-scheme: dark)").addEventListener("change", resolve, { once: true });
  });
  await emulateDevice(scheme);
  await heard;
}

/** In-memory storage holding the given saved value. */
function memoryStorage(saved?: string): ThemeStorage & { values: Map<string, string> } {
  const values = new Map<string, string>();
  if (saved !== undefined) {
    values.set(DEFAULT_STORAGE_KEY, saved);
  }
  return {
    values,
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => {
      values.set(key, value);
    },
  };
}

/** Runs theme-boot.js as a classic script, the way a page's <head> would. */
async function runBootScript(attributes: Record<string, string> = {}): Promise<void> {
  const script = document.createElement("script");
  script.src = bootScriptUrl;
  for (const [name, value] of Object.entries(attributes)) {
    script.setAttribute(name, value);
  }
  const loaded = new Promise((resolve, reject) => {
    script.addEventListener("load", resolve);
    script.addEventListener("error", reject);
  });
  document.head.append(script);
  await loaded;
  script.remove();
}

beforeEach(async () => {
  await emulateDevice("light");
  bar = document.createElement("meta");
  bar.name = "theme-color";
  document.head.append(bar);
});

afterEach(async () => {
  stop?.();
  stop = undefined;
  bar.remove();
  localStorage.clear();
  root.removeAttribute("data-theme");
  root.removeAttribute("data-palette");
  await setMedia({});
});

describe("readTheme", () => {
  it.each([
    ["nothing saved", undefined, DEFAULT_THEME],
    ["corrupt JSON", "{mode:", DEFAULT_THEME],
    ["a non-object", "42", DEFAULT_THEME],
    [
      "an unknown mode",
      '{"mode":"sepia","palette":"puget-sound"}',
      { mode: "system", palette: "puget-sound" },
    ],
    [
      "an unknown palette",
      '{"mode":"dark","palette":"lagoon"}',
      { mode: "dark", palette: "olympic-coast" },
    ],
    [
      "a valid choice",
      '{"mode":"light","palette":"puget-sound"}',
      { mode: "light", palette: "puget-sound" },
    ],
  ])("falls back field by field for %s", (_label, saved, expected) => {
    expect(readTheme(memoryStorage(saved))).toEqual(expected);
  });

  it("falls back to the default when storage is missing or throws", () => {
    const blocked: ThemeStorage = {
      getItem: () => {
        throw new Error("blocked");
      },
      setItem: () => {
        throw new Error("blocked");
      },
    };
    expect(readTheme(undefined)).toEqual(DEFAULT_THEME);
    expect(readTheme(blocked)).toEqual(DEFAULT_THEME);
  });
});

describe("following the device", () => {
  it("updates data-theme live in system mode", async () => {
    stop = startTheme({ storage: memoryStorage('{"mode":"system","palette":"puget-sound"}') });
    expect(root.dataset.theme).toBe("light");
    expect(root.dataset.palette).toBe("puget-sound");
    await emulateDevice("dark");
    await expect.poll(() => root.dataset.theme).toBe("dark");
    await emulateDevice("light");
    await expect.poll(() => root.dataset.theme).toBe("light");
  });

  it("ignores the device in light and dark modes", async () => {
    stop = startTheme({ storage: memoryStorage('{"mode":"light","palette":"olympic-coast"}') });
    await deviceChanges("dark");
    expect(root.dataset.theme).toBe("light");
    setTheme({ mode: "dark", palette: "olympic-coast" });
    await deviceChanges("light");
    expect(root.dataset.theme).toBe("dark");
  });

  it("stops following once stopped", async () => {
    startTheme({ storage: memoryStorage('{"mode":"system","palette":"olympic-coast"}') })();
    await deviceChanges("dark");
    expect(root.dataset.theme).toBe("light");
  });
});

const ModeButton = (): ReactNode => {
  const [{ mode }] = useTheme();
  return createElement("button", { "aria-pressed": mode === "dark" }, mode);
};

describe("setTheme", () => {
  it("saves the choice, shows it and colors the browser bar with --card", () => {
    const storage = memoryStorage();
    stop = startTheme({ storage });
    setTheme({ mode: "dark", palette: "puget-sound" });
    expect(JSON.parse(storage.values.get(DEFAULT_STORAGE_KEY) ?? "null")).toEqual({
      mode: "dark",
      palette: "puget-sound",
    });
    expect(root.dataset.theme).toBe("dark");
    expect(root.dataset.palette).toBe("puget-sound");
    expect(bar.content).toBe("#14202e");
    expect(getTheme()).toEqual({ mode: "dark", palette: "puget-sound" });
  });

  it("re-renders every component that uses useTheme", async () => {
    stop = startTheme({ storage: memoryStorage() });
    const seen: ThemeChoice[][] = [[], []];
    const Probe = ({ index }: { index: 0 | 1 }): null => {
      const [choice] = useTheme();
      seen[index]?.push(choice);
      return null;
    };
    const container = document.createElement("div");
    document.body.append(container);
    const app = createRoot(container);
    await act(async () => {
      app.render([
        createElement(Probe, { key: 0, index: 0 }),
        createElement(Probe, { key: 1, index: 1 }),
      ]);
    });
    await act(async () => {
      setTheme({ mode: "light", palette: "puget-sound" });
    });
    for (const renders of seen) {
      expect(renders.at(0)).toEqual(DEFAULT_THEME);
      expect(renders.at(-1)).toEqual({ mode: "light", palette: "puget-sound" });
    }
    await act(async () => {
      app.unmount();
    });
    container.remove();
  });

  it("draws what the server did first, then the saved choice, with no complaint", async () => {
    stop = startTheme({ storage: memoryStorage() });
    const container = document.createElement("div");
    document.body.append(container);
    container.innerHTML = renderToString(createElement(ModeButton));
    expect(container.textContent).toBe(DEFAULT_THEME.mode);
    // The browser has a saved choice, which no server knows.
    stop = startTheme({ storage: memoryStorage('{"mode":"dark","palette":"puget-sound"}') });
    const complaints: unknown[] = [];
    let app: Root | undefined;
    await act(async () => {
      app = hydrateRoot(container, createElement(ModeButton), {
        onRecoverableError: (error) => complaints.push(error),
      });
    });
    expect(complaints).toEqual([]);
    expect(container.innerHTML).toBe('<button aria-pressed="true">dark</button>');
    await act(async () => app?.unmount());
    container.remove();
  });

  it("tells every subscriber when starting again shows another choice, and only then", () => {
    const light = memoryStorage('{"mode":"light","palette":"puget-sound"}');
    stop = startTheme({ storage: light });
    const heard = vi.fn<() => void>();
    const unsubscribe = subscribeTheme(heard);
    stop = startTheme({ storage: light });
    expect(heard).not.toHaveBeenCalled();
    stop = startTheme({ storage: memoryStorage('{"mode":"dark","palette":"puget-sound"}') });
    expect(heard).toHaveBeenCalledTimes(1);
    unsubscribe();
  });

  it("an older start's stop leaves a newer one to be replaced as usual", async () => {
    const older = startTheme({ storage: memoryStorage() });
    const newer = startTheme({ storage: memoryStorage() });
    older();
    stop = startTheme({ storage: memoryStorage() });
    stop();
    await emulateDevice("dark");
    await new Promise((done) => setTimeout(done, 100));
    expect(root.dataset["theme"]).toBe("light");
    newer();
  });

  it("uses the app's storage key", () => {
    stop = startTheme({ storageKey: "my.key" });
    setTheme({ mode: "dark", palette: "olympic-coast" });
    expect(localStorage.getItem("my.key")).toBe('{"mode":"dark","palette":"olympic-coast"}');
    expect(localStorage.getItem(DEFAULT_STORAGE_KEY)).toBeNull();
  });
});

describe("applyTheme", () => {
  it("leaves the browser bar alone when the tokens aren't loaded", () => {
    const frame = document.implementation.createHTMLDocument();
    const meta = frame.createElement("meta");
    meta.name = "theme-color";
    meta.content = "unchanged";
    frame.head.append(meta);
    applyTheme({ mode: "dark", palette: "olympic-coast" }, frame.documentElement);
    expect(frame.documentElement.dataset.theme).toBe("dark");
    expect(meta.content).toBe("unchanged");
  });
});

describe("theme-boot.js", () => {
  it("shows the saved choice and colors the browser bar with --card", async () => {
    localStorage.setItem(DEFAULT_STORAGE_KEY, '{"mode":"dark","palette":"puget-sound"}');
    await runBootScript();
    expect(root.dataset.theme).toBe("dark");
    expect(root.dataset.palette).toBe("puget-sound");
    expect(bar.content).toBe("#14202e");
  });

  it("follows the device in system mode, and defaults the palette", async () => {
    await emulateDevice("dark");
    localStorage.setItem(DEFAULT_STORAGE_KEY, '{"mode":"system","palette":"lagoon"}');
    await runBootScript();
    expect(root.dataset.theme).toBe("dark");
    expect(root.dataset.palette).toBe("olympic-coast");
    expect(bar.content).toBe("#16222d");
  });

  it("survives a corrupt saved value", async () => {
    localStorage.setItem(DEFAULT_STORAGE_KEY, "{oops");
    await runBootScript();
    expect(root.dataset.theme).toBe("light");
    expect(root.dataset.palette).toBe("olympic-coast");
  });

  it("reads the key named by data-storage-key, as startTheme does", async () => {
    localStorage.setItem("my.key", '{"mode":"dark","palette":"puget-sound"}');
    await runBootScript({ "data-storage-key": "my.key" });
    expect(root.dataset.palette).toBe("puget-sound");
    stop = startTheme({ storageKey: "my.key" });
    expect(getTheme()).toEqual({ mode: "dark", palette: "puget-sound" });
  });
});
