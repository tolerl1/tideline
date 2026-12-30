// Empties dist/ before a build, on any system: `rm -rf` isn't there in Windows's own shell.
import { rmSync } from "node:fs";
import { join } from "node:path";

rmSync(join(import.meta.dirname, "..", "dist"), { recursive: true, force: true });
