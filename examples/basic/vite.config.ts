import { defineConfig, type Plugin } from "vite";

/** Matches the boot script's tag in index.html. */
const BOOT_SCRIPT = /\s*<script\s[^>]*theme-boot\.js[^>]*>\s*<\/script>/;

/**
 * Vite adds the bundled stylesheet at the end of `<head>`, after the boot script. The boot script
 * reads `--card` for the browser's bar, so it must come after the stylesheet: this moves it there.
 */
function bootScriptLast(): Plugin {
  return {
    name: "theme-boot-after-styles",
    transformIndexHtml: {
      order: "post",
      handler(html) {
        const tag = BOOT_SCRIPT.exec(html)?.[0];
        if (tag === undefined) {
          throw new Error("index.html has no theme-boot.js script.");
        }
        return html.replace(tag, "").replace("</head>", `${tag}\n  </head>`);
      },
    },
  };
}

export default defineConfig({
  // Relative paths, so the same build works at any address, such as /tideline/example/ on Pages.
  base: "./",
  plugins: [bootScriptLast()],
});
