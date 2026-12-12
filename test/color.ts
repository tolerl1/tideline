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

/** WCAG 2 relative luminance of an sRGB color. */
function luminance(rgb: Rgb): number {
  const [r = 0, g = 0, b = 0] = rgb.map((v) => {
    const c = v / 255;
    return c <= 0.040_45 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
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
