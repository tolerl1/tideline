// Builds and packs the package the way an installer would see it, then checks what ships.
import { execFileSync } from "node:child_process";
import { existsSync, globSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { stripComments } from "./css.js";
import { iphoneRulesIn } from "./iphone-rules.js";

const root = join(import.meta.dirname, "..");
const workdir = mkdtempSync(join(tmpdir(), "tideline-pack-"));
/** The packed package, unpacked: all an app gets. */
const unpacked = join(workdir, "package");

/** Every value in an `exports` map, flattened to file paths. */
function exportTargets(map: unknown): string[] {
  if (typeof map === "string") {
    return [map];
  }
  if (typeof map === "object" && map !== null) {
    return Object.values(map).flatMap(exportTargets);
  }
  return [];
}

/** Runs a script in its own Node, from the repo's root, and reads the JSON it prints. */
const runNode = (script: string): unknown =>
  JSON.parse(
    execFileSync(process.execPath, ["--input-type=module", "--eval", script], {
      cwd: root,
      encoding: "utf8",
    }),
  );

let files: string[] = [];
let manifest: unknown;

beforeAll(() => {
  execFileSync("pnpm", ["run", "build"], { cwd: root, stdio: "pipe" });
  execFileSync("pnpm", ["pack", "--pack-destination", workdir], { cwd: root, stdio: "pipe" });
  const tarball = execFileSync("sh", ["-c", "ls *.tgz"], { cwd: workdir, encoding: "utf8" }).trim();
  files = execFileSync("tar", ["-tzf", join(workdir, tarball)], { encoding: "utf8" })
    .split("\n")
    .filter(Boolean)
    .map((path) => path.replace(/^package\//, ""));
  execFileSync("tar", ["-xzf", join(workdir, tarball), "-C", workdir]);
  manifest = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));
});

afterAll(() => {
  rmSync(workdir, { recursive: true, force: true });
});

describe("the packed package", () => {
  it("contains the compiled entry and its type declarations", () => {
    expect(files).toContain("dist/index.js");
    expect(files).toContain("dist/index.d.ts");
  });

  it("ships only dist, the guides, the example's code, LICENSE, README.md and package.json", () => {
    const stray = files.filter(
      (path) =>
        !/^(dist|docs\/guidelines|examples\/basic)\//.test(path) &&
        !["docs/agent-guide.md", "LICENSE", "README.md", "package.json"].includes(path),
    );
    expect(stray).toEqual([]);
    expect(files).toEqual(expect.arrayContaining(["LICENSE", "README.md", "package.json"]));
  });

  it("ships only scripts, types and styles in dist, with no source maps", () => {
    const built = files.filter((path) => path.startsWith("dist/"));
    expect(built.filter((path) => !/\.(js|d\.ts|css)$/.test(path))).toEqual([]);
    expect(readFileSync(join(root, "dist", "index.js"), "utf8")).not.toContain("sourceMappingURL");
  });

  it("imports on a server, without touching a page: no document or window (D-454)", async () => {
    const names = runNode(`
      import * as tideline from "@tolerl1/tideline";
      console.log(JSON.stringify([typeof document, typeof window, Object.keys(tideline).toSorted()]));
    `);
    const source = await import("../src/index.js");
    expect(names).toEqual(["undefined", "undefined", Object.keys(source).toSorted()]);
    // Even a look at whether there's a page counts, so record each one. React's own look comes first.
    const touched = runNode(`
      await Promise.all(["react", "react/jsx-runtime", "react-dom"].map((name) => import(name)));
      const touched = [];
      for (const name of ["document", "window"]) {
        Object.defineProperty(globalThis, name, { get: () => void touched.push(name) });
      }
      await import("@tolerl1/tideline");
      const onImport = [...touched];
      void globalThis.document;
      console.log(JSON.stringify([onImport, touched]));
    `);
    expect(touched).toEqual([[], ["document"]]);
  });

  it("marks a date field empty on a server only when it has no value (D-542)", () => {
    const drawn = runNode(`
      import { createElement as h } from "react";
      import { renderToString } from "react-dom/server";
      import { Input } from "@tolerl1/tideline";
      const touched = [];
      for (const name of ["document", "window"]) {
        Object.defineProperty(globalThis, name, { get: () => void touched.push(name) });
      }
      const empty = (props) =>
        renderToString(h(Input, { type: "date", "aria-label": "Due", ...props })).includes("data-empty");
      console.log(JSON.stringify([touched, [
        empty({}),
        empty({ value: "", onChange: () => {} }),
        empty({ defaultValue: "" }),
        empty({ value: "2027-01-05", onChange: () => {} }),
        empty({ defaultValue: "2027-01-05" }),
      ], renderToString(h(Input, { type: "date", "aria-label": "Due", value: "2027-01-05", onChange: () => {} }))
        .includes('value="2027-01-05"')]));
    `);
    // A server knows no iPhone: a controlled field's date stays in its page (D-547).
    expect(drawn).toEqual([[], [true, true, true, false, false], true]);
  });

  it("draws a table's capsule, the bottom navigation and a toast on a server (D-454, D-455)", () => {
    const drawn = runNode(`
      import { createElement as h, Fragment } from "react";
      import { renderToString } from "react-dom/server";
      import { BottomNav, DataTable, Toast } from "@tolerl1/tideline";
      const touched = [];
      for (const name of ["document", "window"]) {
        Object.defineProperty(globalThis, name, { get: () => void touched.push(name) });
      }
      const html = renderToString(h(Fragment, null,
        h(DataTable, {
          label: "Trails", columns: [{ key: "trail", label: "Trail" }],
          rows: [{ id: "a", trail: "Cedar Hollow" }], rowKey: (row) => row.id,
          loadingLabel: "Loading trails", empty: { title: "No trails yet" },
          footer: { wide: "pager", phone: "capsule" }, total: 60,
        }),
        h(BottomNav, { items: [{ href: "#trails", label: "Trails", icon: null }] }),
        h(Toast, { message: { text: "Trail saved" }, onDismiss: () => {} }),
      ));
      const has = ["Cedar Hollow", "tl-bottom-nav", "Trail saved"].map((part) => html.includes(part));
      console.log(JSON.stringify([touched, has]));
    `);
    expect(drawn).toEqual([[], [true, true, true]]);
  });

  it("names its repository in the form npm publishes, which trusted publishing matches", () => {
    expect(manifest).toMatchObject({
      repository: { type: "git", url: "git+https://github.com/tolerl1/tideline.git" },
    });
  });

  it("exports the token, component, font and Tailwind stylesheets and the boot script", () => {
    const exportsMap =
      typeof manifest === "object" && manifest !== null && "exports" in manifest
        ? manifest.exports
        : undefined;
    expect(exportsMap).toMatchObject({
      "./tokens.css": "./dist/tokens.css",
      "./components.css": "./dist/components.css",
      "./fonts.css": "./dist/fonts.css",
      "./tailwind.css": "./dist/tailwind.css",
      "./theme-boot.js": "./dist/theme/theme-boot.js",
    });
    expect(files).toEqual(
      expect.arrayContaining([
        "dist/tokens.css",
        "dist/tokens/base.css",
        "dist/tokens/semantic.css",
        "dist/tokens/palettes/olympic-coast.css",
        "dist/tokens/palettes/puget-sound.css",
        "dist/fonts.css",
        "dist/tailwind.css",
        "dist/components.css",
        "dist/components/visually-hidden.css",
        "dist/components/alert/alert.css",
        "dist/components/alert/Alert.js",
        "dist/components/empty-state/empty-state.css",
        "dist/components/empty-state/EmptyState.js",
        "dist/components/skeleton/skeleton.css",
        "dist/components/skeleton/Skeleton.js",
        "dist/components/skeleton/Loading.js",
        "dist/components/button/button.css",
        "dist/components/button/Button.js",
        "dist/components/button/Button.d.ts",
        "dist/components/chips/chips.css",
        "dist/components/chips/Badge.js",
        "dist/components/chips/ChoiceChip.js",
        "dist/components/chips/ChoiceChipGroup.js",
        "dist/components/chips/PickerChip.js",
        "dist/components/chips/SegmentedControl.js",
        "dist/components/field/field.css",
        "dist/components/field/Field.js",
        "dist/components/field/Input.js",
        "dist/components/field/Select.js",
        "dist/components/field/Textarea.js",
        "dist/components/class-name.js",
        "dist/components/card/card.css",
        "dist/components/card/Card.js",
        "dist/components/icon/icon.css",
        "dist/components/icon/Icon.js",
        "dist/components/icon/Icon.d.ts",
        "dist/components/list/list.css",
        "dist/components/list/List.js",
        "dist/components/list/ListRow.js",
        "dist/components/meter/meter.css",
        "dist/components/meter/Meter.js",
        "dist/components/selection/selection.css",
        "dist/components/selection/Checkbox.js",
        "dist/components/selection/RadioGroup.js",
        "dist/components/selection/Switch.js",
        "dist/components/sheet/sheet.css",
        "dist/components/sheet/Sheet.js",
        "dist/components/sheet/PickerSheet.js",
        "dist/components/toast/toast.css",
        "dist/components/toast/Toast.js",
        "dist/components/tabs/tabs.css",
        "dist/components/tabs/Tabs.js",
        "dist/components/tabs/Tabs.d.ts",
        "dist/components/menu/menu.css",
        "dist/components/menu/Menu.js",
        "dist/components/menu/Menu.d.ts",
        "dist/components/popover/popover.css",
        "dist/components/popover/Popover.js",
        "dist/components/popover/Popover.d.ts",
        "dist/components/calendar/calendar.css",
        "dist/components/calendar/Calendar.js",
        "dist/components/calendar/Calendar.d.ts",
        "dist/components/calendar/days.js",
        "dist/components/calendar/date-field.css",
        "dist/components/calendar/DateField.js",
        "dist/components/calendar/DateField.d.ts",
        "dist/components/tooltip/tooltip.css",
        "dist/components/tooltip/Tooltip.js",
        "dist/components/tooltip/Tooltip.d.ts",
        "dist/components/stat/stat.css",
        "dist/components/stat/StatRow.js",
        "dist/components/stat/StatTile.js",
        "dist/components/stat/StatTile.d.ts",
        "dist/components/nav/nav.css",
        "dist/components/nav/Sidebar.js",
        "dist/components/nav/BottomNav.js",
        "dist/theme/theme-boot.js",
      ]),
    );
  });

  it("contains every file its exports map points to", () => {
    const exportsMap =
      typeof manifest === "object" && manifest !== null && "exports" in manifest
        ? manifest.exports
        : undefined;
    const targets = exportTargets(exportsMap).map((target) => target.replace(/^\.\//, ""));
    expect(targets.length).toBeGreaterThan(0);
    expect(targets.filter((target) => !files.includes(target))).toEqual([]);
  });
});

/** Every Markdown page in the unpacked package. */
const pages = (): string[] => files.filter((path) => path.endsWith(".md"));

/** Where a page's links go, code blocks left out. */
const linksIn = (path: string): string[] =>
  [
    ...readFileSync(join(unpacked, path), "utf8")
      .replaceAll(/^ *```[\s\S]*?^ *```/gm, "")
      .matchAll(/\]\(([^)\s]+)\)/g),
  ].map(([, href = ""]) => href);

describe("the guides in the packed package", () => {
  it("has every guideline and the agent guide, just as they are in the repo (D-505)", () => {
    const guides = [
      "docs/agent-guide.md",
      ...globSync("docs/guidelines/*", { cwd: root }).map((path) => path.replaceAll("\\", "/")),
    ];
    expect(guides.length).toBeGreaterThan(40);
    expect(files.filter((path) => path.startsWith("docs/")).toSorted()).toEqual(guides.toSorted());
    for (const path of guides) {
      expect(readFileSync(join(unpacked, path), "utf8")).toBe(
        readFileSync(join(root, path), "utf8"),
      );
    }
  });

  it("has the example's code, without its own package, lockfile or build (D-504, D-507)", () => {
    const code = globSync("examples/basic/{src,scripts}/**/*.*", { cwd: root }).map((path) =>
      path.replaceAll("\\", "/"),
    );
    expect(code).toContain("examples/basic/src/sections/Overview.tsx");
    expect(files.filter((path) => path.startsWith("examples/")).toSorted()).toEqual(
      [...code, "examples/basic/index.html", "examples/basic/vite.config.ts"].toSorted(),
    );
  });

  it("links only to files in the package", () => {
    const links = pages().flatMap((page) => linksIn(page).map((href) => ({ page, href })));
    const inside = links.filter(({ href }) => !/^(https?:|#)/.test(href));
    expect(inside.length).toBeGreaterThan(200);
    expect(
      inside.filter(({ page, href }) => {
        const target = join(unpacked, dirname(page), href);
        return !target.startsWith(unpacked) || !existsSync(target);
      }),
    ).toEqual([]);
  });

  it("never sends an agent to the repo's files, stories or decisions", () => {
    for (const page of pages().filter((path) => path.startsWith("docs/"))) {
      const text = readFileSync(join(unpacked, page), "utf8");
      expect({ page, links: linksIn(page).filter((href) => /\/(blob|tree)\//.test(href)) }).toEqual(
        {
          page,
          links: [],
        },
      );
      expect(text).not.toMatch(/Storybook|\bstory\b|\bstories\b|\bD-\d|DECISIONS/);
    }
  });

  it("runs nothing when an app installs it", () => {
    const { scripts }: { scripts?: object } = JSON.parse(
      readFileSync(join(unpacked, "package.json"), "utf8"),
    );
    expect(Object.keys(scripts ?? {})).not.toEqual(
      expect.arrayContaining([expect.stringMatching(/^(pre|post)?install$/)]),
    );
  });

  it("has the path in the README's snippet, which names no single agent (D-503)", () => {
    const readme = readFileSync(join(unpacked, "README.md"), "utf8");
    const snippet = /```md\n([\s\S]*?)```/.exec(readme)?.[1] ?? "";
    const paths = [...snippet.matchAll(/`node_modules\/@tolerl1\/tideline\/([^`]+)`/g)].map(
      ([, path]) => path,
    );
    expect(paths).toEqual(["docs/agent-guide.md"]);
    expect(files).toEqual(expect.arrayContaining(paths));
    expect(snippet).toContain("In a monorepo,");
    expect(snippet).not.toMatch(/Claude|Codex|Copilot|Cursor|Gemini/i);
  });
});

describe("the package entry", () => {
  it.each([
    "Button",
    "Field",
    "Input",
    "Textarea",
    "Select",
    "Badge",
    "PickerChip",
    "ChoiceChip",
    "ChoiceChipGroup",
    "SegmentedControl",
    "Card",
    "Icon",
    "List",
    "ListRow",
    "Meter",
    "Alert",
    "EmptyState",
    "Skeleton",
    "Loading",
    "Checkbox",
    "RadioGroup",
    "Switch",
    "Sheet",
    "PickerSheet",
    "Toast",
    "Tabs",
    "Menu",
    "Popover",
    "Tooltip",
    "Calendar",
    "DateField",
    "StatTile",
    "StatRow",
    "Sidebar",
    "BottomNav",
    "DataTable",
  ])("exports %s", async (name) => {
    const entry: Record<string, unknown> = await import("../src/index.js");
    expect(typeof entry[name]).toBe("function");
  });

  it("bundles every component's stylesheet into components.css", () => {
    const css = readFileSync(join(root, "src", "components.css"), "utf8");
    expect(css).toContain('@import "./components/visually-hidden.css";');
    expect(css).toContain('@import "./components/alert/alert.css";');
    expect(css).toContain('@import "./components/empty-state/empty-state.css";');
    expect(css).toContain('@import "./components/skeleton/skeleton.css";');
    expect(css).toContain('@import "./components/button/button.css";');
    expect(css).toContain('@import "./components/field/field.css";');
    expect(css).toContain('@import "./components/chips/chips.css";');
    expect(css).toContain('@import "./components/card/card.css";');
    expect(css).toContain('@import "./components/icon/icon.css";');
    expect(css).toContain('@import "./components/list/list.css";');
    expect(css).toContain('@import "./components/meter/meter.css";');
    expect(css).toContain('@import "./components/selection/selection.css";');
    expect(css).toContain('@import "./components/sheet/sheet.css";');
    expect(css).toContain('@import "./components/toast/toast.css";');
    expect(css).toContain('@import "./components/nav/nav.css";');
    expect(css).toContain('@import "./components/tabs/tabs.css";');
    expect(css).toContain('@import "./components/menu/menu.css";');
    expect(css).toContain('@import "./components/popover/popover.css";');
    expect(css).toContain('@import "./components/stat/stat.css";');
    expect(css).toContain('@import "./components/tooltip/tooltip.css";');
    expect(css).toContain('@import "./components/data-table/data-table.css";');
  });

  it("ships the iPhone's date field rules, which no test engine applies (D-538)", () => {
    // The packed file, as an app gets it.
    const packed = readFileSync(
      join(workdir, "package", "dist", "components", "field", "field.css"),
      "utf8",
    );
    const rules = stripComments(iphoneRulesIn(packed)).replaceAll(/\s+/g, " ");
    expect(rules).toContain(
      "[data-picker] > .tl-input { -webkit-appearance: none; appearance: none; }",
    );
    expect(rules).toContain(
      "[data-picker] > .tl-input::-webkit-date-and-time-value { margin: 0; text-align: start; }",
    );
    expect(rules).toContain("[data-empty] > .tl-input__placeholder { visibility: visible; }");
    expect(rules).toMatch(/\.tl-input__picker-icon \{[^}]*display: block;/);
    // Outside the block, the words and the icon stay hidden.
    const outside = stripComments(packed.replace(iphoneRulesIn(packed), "")).replaceAll(
      /\s+/g,
      " ",
    );
    expect(outside).toContain(".tl-input__placeholder, .tl-input__picker-icon { display: none; }");
    expect(outside).toContain(".tl-input-picker { display: contents; }");
  });

  it("exports DataTable's types and none of its parts (D-409)", () => {
    const index = readFileSync(join(root, "src", "index.ts"), "utf8");
    const fromTable = [
      ...index.matchAll(
        /^export (type )?\{([^}]+)\} from "\.\/components\/data-table\/([^"]+)";/gm,
      ),
    ].map(([, type, names = "", file]) => ({
      type: type !== undefined,
      file,
      names: names
        .split(",")
        .map((name) => name.trim())
        .filter(Boolean),
    }));
    expect(fromTable.map(({ type, file }) => [type, file])).toEqual([
      [false, "DataTable.js"],
      [true, "DataTable.js"],
    ]);
    expect(fromTable[0]?.names).toEqual(["DataTable"]);
    expect(fromTable[1]?.names).toEqual([
      "DataTableColumn",
      "DataTableColumnDates",
      "DataTableColumnType",
      "DataTableDateFilter",
      "DataTableDateOptions",
      "DataTableDatePreset",
      "DataTableDensity",
      "DataTableEmpty",
      "DataTableError",
      "DataTableFilter",
      "DataTableFilterText",
      "DataTableFilters",
      "DataTableFooter",
      "DataTableFooterText",
      "DataTableLinkProps",
      "DataTableLoadMore",
      "DataTableLoading",
      "DataTableNoResults",
      "DataTableNumberFilter",
      "DataTableOption",
      "DataTableOptionsFilter",
      "DataTableProps",
      "DataTableRowAction",
      "DataTableSelectionAction",
      "DataTableSelectionText",
      "DataTableSort",
      "DataTableStacked",
      "DataTableStackedText",
      "DataTableTextFilter",
      "DataTableView",
      "DataTableViewText",
    ]);
  });
});
