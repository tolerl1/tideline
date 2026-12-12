// Outside palette files, CSS refers to colors only through tokens: no raw color values.
import { globSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { stripComments } from "./css.js";

const src = join(import.meta.dirname, "..", "src");

/** Every CSS named color (CSS Color 4), lower-cased. */
const NAMED_COLORS = `aliceblue antiquewhite aqua aquamarine azure beige bisque black blanchedalmond
  blue blueviolet brown burlywood cadetblue chartreuse chocolate coral cornflowerblue cornsilk
  crimson cyan darkblue darkcyan darkgoldenrod darkgray darkgreen darkgrey darkkhaki darkmagenta
  darkolivegreen darkorange darkorchid darkred darksalmon darkseagreen darkslateblue darkslategray
  darkslategrey darkturquoise darkviolet deeppink deepskyblue dimgray dimgrey dodgerblue firebrick
  floralwhite forestgreen fuchsia gainsboro ghostwhite gold goldenrod gray green greenyellow grey
  honeydew hotpink indianred indigo ivory khaki lavender lavenderblush lawngreen lemonchiffon
  lightblue lightcoral lightcyan lightgoldenrodyellow lightgray lightgreen lightgrey lightpink
  lightsalmon lightseagreen lightskyblue lightslategray lightslategrey lightsteelblue lightyellow
  lime limegreen linen magenta maroon mediumaquamarine mediumblue mediumorchid mediumpurple
  mediumseagreen mediumslateblue mediumspringgreen mediumturquoise mediumvioletred midnightblue
  mintcream mistyrose moccasin navajowhite navy oldlace olive olivedrab orange orangered orchid
  palegoldenrod palegreen paleturquoise palevioletred papayawhip peachpuff peru pink plum
  powderblue purple rebeccapurple red rosybrown royalblue saddlebrown salmon sandybrown seagreen
  seashell sienna silver skyblue slateblue slategray slategrey snow springgreen steelblue tan teal
  thistle tomato turquoise violet wheat white whitesmoke yellow yellowgreen`
  .split(/\s+/)
  .filter(Boolean);

const COLOR_FUNCTION = /(?<![\w-])(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch|color)\(/i;
const HEX = /#[\da-f]{3,8}\b/i;
const NAMED = new RegExp(`(?<![\\w-])(?:${NAMED_COLORS.join("|")})(?![\\w-])`, "i");

/**
 * The raw colors in a piece of CSS, found only in declaration values (selectors, property names
 * and custom property names can't hold a color). transparent, currentColor and the CSS-wide
 * keywords are allowed.
 */
export function rawColors(css: string): string[] {
  const values = [...stripComments(css).matchAll(/[\w-]+\s*:\s*([^;{}]+)[;}]/g)].map(
    ([, value = ""]) => value.replaceAll(/var\(--[\w-]+/g, "var("),
  );
  return values.flatMap((value) =>
    [HEX, COLOR_FUNCTION, NAMED].flatMap((pattern) => value.match(pattern)?.[0] ?? []),
  );
}

describe("the raw-color guard", () => {
  it("flags hex, color functions and named colors", () => {
    expect(rawColors(".a { color: #fff; }")).toEqual(["#fff"]);
    expect(rawColors(".a { background: rgb(0 0 0 / 50%); }")).toEqual(["rgb("]);
    expect(rawColors(".a { color: oklch(0.5 0.1 200); }")).toEqual(["oklch("]);
    expect(rawColors(".a { border: 1px solid red; }")).toEqual(["red"]);
    expect(rawColors(".a { box-shadow: 0 0 0 1px color(srgb 1 0 0); }")).toEqual(["color("]);
  });

  it("allows tokens, transparent, currentColor and CSS-wide keywords", () => {
    const css = `.a {
      color: var(--foreground);
      background: color-mix(in oklab, var(--accent) 20%, transparent);
      border-color: currentColor;
      outline-color: inherit;
      fill: initial;
      stroke: unset;
      caret-color: revert;
      accent-color: revert-layer;
    }`;
    expect(rawColors(css)).toEqual([]);
  });

  it("ignores color words in comments, selectors and token names", () => {
    expect(rawColors("/* red */ .tan, #tomato { --danger-red: var(--danger-red); }")).toEqual([]);
  });

  it("finds no raw colors in CSS outside src/tokens/palettes/", () => {
    const files = globSync("**/*.css", { cwd: src }).filter(
      (file) => !file.startsWith(join("tokens", "palettes")),
    );
    expect(files.length).toBeGreaterThan(0);
    const found = files.flatMap((file) =>
      rawColors(readFileSync(join(src, file), "utf8")).map((color) => `${file}: ${color}`),
    );
    expect(found).toEqual([]);
  });
});
