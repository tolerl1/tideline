// Every optional prop on an exported component or exported object type must accept `undefined`, so
// apps with `exactOptionalPropertyTypes: true` can pass `T | undefined` without TS2375 (D-618).
import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { describe, expect, it } from "vitest";

const root = join(import.meta.dirname, "..");

/** Reads every type name exported from `src/index.ts`, with its source module path. */
function exportedTypes(): { name: string; file: string }[] {
  const index = readFileSync(join(root, "src", "index.ts"), "utf8");
  const pattern = /export type \{([^}]+)\} from "([^"]+)"/g;
  const entries: { name: string; file: string }[] = [];
  for (const match of index.matchAll(pattern)) {
    const names = (match[1] ?? "")
      .split(",")
      .map((part) => part.trim())
      .filter(Boolean);
    const mod = (match[2] ?? "").replace(/\.js$/, "");
    const file = resolveModule(join(root, "src"), mod);
    for (const name of names) {
      entries.push({ name, file });
    }
  }
  return entries;
}

/** Resolves a relative TypeScript module path to `.ts` or `.tsx`. */
function resolveModule(fromDir: string, specifier: string): string {
  const base = resolve(fromDir, specifier);
  for (const ext of [".ts", ".tsx"]) {
    if (existsSync(`${base}${ext}`)) {
      return `${base}${ext}`;
    }
  }
  throw new Error(`Could not resolve ${specifier} from ${fromDir}`);
}

/** Counts top-level generic type parameters on an exported interface or type alias. */
function typeParamCount(name: string, file: string, seen = new Set<string>()): number {
  const key = `${file}:${name}`;
  if (seen.has(key)) {
    return 0;
  }
  seen.add(key);
  const source = readFileSync(file, "utf8");
  const decl = new RegExp(
    `^export\\s+(?:interface|type)\\s+${name}\\b\\s*(?:<([^>]*)>)?`,
    "m",
  ).exec(source);
  if (decl !== null) {
    const params = decl[1]?.trim() ?? "";
    return params === "" ? 0 : params.split(",").filter((p) => p.trim() !== "").length;
  }
  // Follow `export type { Name } from "./..."` re-exports (e.g. DataTable.tsx).
  const reexport = /export type \{([^}]+)\} from "([^"]+)"/g;
  for (const match of source.matchAll(reexport)) {
    const names = (match[1] ?? "")
      .split(",")
      .map((part) => part.trim())
      .filter(Boolean);
    if (names.includes(name)) {
      const target = resolveModule(dirname(file), (match[2] ?? "").replace(/\.js$/, ""));
      return typeParamCount(name, target, seen);
    }
  }
  return 0;
}

/** Runs `tsc --noEmit` on a temporary file in a directory that mirrors the repo's strict flags. */
function checkWithTsc(code: string): { status: number | null; output: string } {
  const dir = mkdtempSync(join(tmpdir(), "tideline-optional-props-"));
  try {
    writeFileSync(join(dir, "check.ts"), code);
    writeFileSync(
      join(dir, "tsconfig.json"),
      JSON.stringify({
        extends: join(root, "tsconfig.json"),
        compilerOptions: {
          typeRoots: [join(root, "node_modules", "@types")],
          paths: {
            react: [join(root, "node_modules", "@types", "react", "index.d.ts")],
            "react-dom": [join(root, "node_modules", "@types", "react-dom", "index.d.ts")],
            "react/jsx-runtime": [
              join(root, "node_modules", "@types", "react", "jsx-runtime.d.ts"),
            ],
          },
        },
        include: ["check.ts"],
      }),
    );
    const result = spawnSync(
      join(root, "node_modules", ".bin", "tsc"),
      ["-p", join(dir, "tsconfig.json"), "--noEmit"],
      { encoding: "utf8" },
    );
    return { status: result.status, output: `${result.stdout}${result.stderr}` };
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

const HELPERS = `
type OptionalKeys<T> = T extends object ? {
  [K in keyof T]-?: string extends K
    ? never
    : number extends K
      ? never
      : symbol extends K
        ? never
        : {} extends Pick<T, K>
          ? K
          : never;
}[keyof T] : never;

type MissingUndefined<T> = T extends object ? {
  [K in OptionalKeys<T>]: { [P in K]: undefined } extends Pick<T, K> ? never : K;
}[OptionalKeys<T>] : never;

type AssertEmpty<T extends never> = T;
`;

describe("public optional props (exactOptionalPropertyTypes)", () => {
  it("allows undefined on every optional property exported from src/index.ts", () => {
    const types = exportedTypes();
    expect(types.length).toBeGreaterThan(0);
    const imports = types.map((entry) => entry.name).join(", ");
    const assertions = types
      .map(({ name, file }) => {
        const count = typeParamCount(name, file);
        const applied = count > 0 ? `${name}<${Array(count).fill("unknown").join(", ")}>` : name;
        return `type _Check_${name} = AssertEmpty<MissingUndefined<${applied}>>;`;
      })
      .join("\n");
    const result = checkWithTsc(
      `import type { ${imports} } from "${join(root, "src", "index.js")}";\n${HELPERS}\n${assertions}\n`,
    );
    expect(result.output).toBe("");
    expect(result.status).toBe(0);
  }, 60_000);

  it("fails when an optional property lacks | undefined", () => {
    const result = checkWithTsc(
      `${HELPERS}
interface Bad {
  required: string;
  missing?: string;
}
interface Good {
  required: string;
  allowed?: string | undefined;
}
type _Good = AssertEmpty<MissingUndefined<Good>>;
type _Bad = AssertEmpty<MissingUndefined<Bad>>;
`,
    );
    expect(result.status).not.toBe(0);
    expect(result.output).toContain('"missing"');
    expect(result.output).not.toContain("_Good");
  }, 60_000);
});
