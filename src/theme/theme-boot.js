// tideline's no-flash boot script. Load it as a classic script in <head>, right after the
// stylesheet that holds tideline's tokens:
//
//   <link rel="stylesheet" href="/styles.css" />
//   <script src="/theme-boot.js" data-storage-key="my-app.theme"></script>
//
// It sets data-theme and data-palette from the saved choice before the page first paints, so
// a device set to dark never flashes light, and colors the browser's bar with --card. It's a
// separate file, not inline, so it works under a Content-Security-Policy that blocks inline
// scripts. It repeats src/theme/theme.ts, which takes over once the app starts: keep the default
// key, palette names and fallbacks in step (a test checks them).
(function () {
  var defaultKey = "tideline.theme";
  var palettes = ["olympic-coast", "puget-sound"];
  var defaultPalette = "olympic-coast";

  var script = document.currentScript;
  var key = (script && script.getAttribute("data-storage-key")) || defaultKey;
  var choice = null;
  try {
    choice = JSON.parse(localStorage.getItem(key) || "null");
  } catch {
    choice = null;
  }
  if (typeof choice !== "object" || choice === null) {
    choice = {};
  }

  var palette = palettes.indexOf(choice.palette) === -1 ? defaultPalette : choice.palette;
  var mode = choice.mode === "light" || choice.mode === "dark" ? choice.mode : "system";
  if (mode === "system") {
    var dark = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
    mode = dark ? "dark" : "light";
  }

  var root = document.documentElement;
  root.setAttribute("data-theme", mode);
  root.setAttribute("data-palette", palette);

  // Scripts after a stylesheet run once it has loaded, so --card is already resolved here.
  var card = getComputedStyle(root).getPropertyValue("--card").trim();
  var bar = document.querySelector('meta[name="theme-color"]');
  if (bar && card) {
    bar.setAttribute("content", card);
  }
})();
