// Copies tideline's no-flash boot script into public/, as tideline's README asks apps to.
import { copyFileSync, mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";

const from = fileURLToPath(import.meta.resolve("@tolerl1/tideline/theme-boot.js"));
const to = new URL("../public/", import.meta.url);
mkdirSync(to, { recursive: true });
copyFileSync(from, new URL("theme-boot.js", to));
