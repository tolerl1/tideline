// Color helpers for browser code (tests and catalog pages): resolve tokens and measure contrast.

/** An sRGB color as 8-bit channels. */
export type Rgb = [number, number, number];

let canvas: CanvasRenderingContext2D | null | undefined;

/**
 * The sRGB value a token resolves to on an element, read back through a canvas so that every
 * color syntax (hex, color-mix, oklab) ends up as 8-bit RGB.
 *
 * @param token - The token name without the leading dashes.
 * @param within - The element whose palette and mode apply.
 * @returns The color.
 */
export function resolveToken(token: string, within: Element = document.body): Rgb {
  const probe = document.createElement("span");
  probe.style.color = `var(--${token})`;
  within.append(probe);
  const color = getComputedStyle(probe).color;
  probe.remove();
  canvas ??= document.createElement("canvas").getContext("2d", { willReadFrequently: true });
  if (canvas === null) {
    throw new Error("no 2D canvas");
  }
  canvas.clearRect(0, 0, 1, 1);
  canvas.fillStyle = color;
  canvas.fillRect(0, 0, 1, 1);
  const [r = 0, g = 0, b = 0] = canvas.getImageData(0, 0, 1, 1).data;
  return [r, g, b];
}

/**
 * A color as lower-case `#rrggbb`.
 *
 * @param rgb - The color.
 * @returns The hex string.
 */
export function toHex([r, g, b]: Rgb): string {
  return `#${[r, g, b].map((v) => v.toString(16).padStart(2, "0")).join("")}`;
}

/** An sRGB color's channels as linear light, from 0 to 1. */
function linear(rgb: Rgb): Rgb {
  const [r = 0, g = 0, b = 0] = rgb.map((v) => {
    const c = v / 255;
    return c <= 0.040_45 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return [r, g, b];
}

/** WCAG 2 relative luminance of an sRGB color. */
function luminance(rgb: Rgb): number {
  const [r, g, b] = linear(rgb);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/**
 * WCAG 2 contrast ratio between two sRGB colors.
 *
 * @param a - One color.
 * @param b - The other color.
 * @returns The ratio, from 1 to 21.
 */
export function contrast(a: Rgb, b: Rgb): number {
  const [hi = 0, lo = 0] = [luminance(a), luminance(b)].toSorted((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

/** Ways of seeing color that the chart colors are tested for: everyone's, and both red-green kinds. */
export const VISIONS = ["full color", "protanopia", "deuteranopia"] as const;

/** How linear light turns into what people see: Machado, Oliveira and Fernandes 2009, severity 1.0. */
const SEEN: Record<(typeof VISIONS)[number], readonly [Rgb, Rgb, Rgb]> = {
  "full color": [
    [1, 0, 0],
    [0, 1, 0],
    [0, 0, 1],
  ],
  protanopia: [
    [0.152_286, 1.052_583, -0.204_868],
    [0.114_503, 0.786_281, 0.099_216],
    [-0.003_882, -0.048_116, 1.051_998],
  ],
  deuteranopia: [
    [0.367_322, 0.860_646, -0.227_968],
    [0.280_085, 0.672_501, 0.047_413],
    [-0.011_82, 0.042_94, 0.968_881],
  ],
};

/** Each row of a 3 by 3 matrix times a color. */
function times(matrix: readonly [Rgb, Rgb, Rgb], [x, y, z]: Rgb): Rgb {
  const row = ([a, b, c]: Rgb): number => a * x + b * y + c * z;
  return [row(matrix[0]), row(matrix[1]), row(matrix[2])];
}

/** Linear sRGB as OKLab: https://bottosson.github.io/posts/oklab/ */
function oklab(light: Rgb): Rgb {
  const [l, m, s] = times(
    [
      [0.412_221_470_8, 0.536_332_536_3, 0.051_445_992_9],
      [0.211_903_498_2, 0.680_699_545_1, 0.107_396_956_6],
      [0.088_302_461_9, 0.281_718_837_6, 0.629_978_700_5],
    ],
    light,
  );
  return times(
    [
      [0.210_454_255_3, 0.793_617_785, -0.004_072_046_8],
      [1.977_998_495_1, -2.428_592_205, 0.450_593_709_9],
      [0.025_904_037_1, 0.782_771_766_2, -0.808_675_766],
    ],
    [Math.cbrt(l), Math.cbrt(m), Math.cbrt(s)],
  );
}

/** A channel within what a screen can show. */
function clamp(channel: number): number {
  return Math.min(1, Math.max(0, channel));
}

/**
 * How different two sRGB colors look: their distance in OKLab, times 100, so black and white are 100
 * apart.
 *
 * @param a - One color.
 * @param b - The other color.
 * @param vision - Who's looking: one of `VISIONS`.
 * @returns The distance.
 */
export function distance(a: Rgb, b: Rgb, vision: (typeof VISIONS)[number]): number {
  const seen = (color: Rgb): Rgb => {
    const [r, g, blue] = times(SEEN[vision], linear(color));
    return oklab([clamp(r), clamp(g), clamp(blue)]);
  };
  const [l1, a1, b1] = seen(a);
  const [l2, a2, b2] = seen(b);
  return 100 * Math.hypot(l1 - l2, a1 - a2, b1 - b2);
}
