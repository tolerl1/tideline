// Copies the files tsc doesn't emit into dist/: every CSS file under src/, and the boot script.
import { cpSync, globSync, mkdirSync } from "node:fs";
import { dirname, join, relative } from "node:path";

const root = join(import.meta.dirname, "..");
const src = join(root, "src");
const dist = join(root, "dist");

for (const file of [...globSync("**/*.css", { cwd: src }), "theme/theme-boot.js"]) {
  const target = join(dist, file);
  mkdirSync(dirname(target), { recursive: true });
  cpSync(join(src, file), target);
  console.log(`copied ${relative(root, target)}`);
}
