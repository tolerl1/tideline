// The rules only an iPhone or iPad applies sit in `@supports (-webkit-touch-callout: none)`, which no
// test engine matches, emulated iPhones included (D-538). Tests lift them out of the stylesheet and
// apply them to every browser: that proves the layout they make, not what a real iPhone draws.

/** How the block starts, however a build spaces it. */
const OPEN = /@supports\s*\(\s*-webkit-touch-callout:\s*none\s*\)\s*\{/g;

/**
 * The rules inside every iPhone-only block of a stylesheet.
 *
 * @param css - The stylesheet's text.
 * @returns The rules, without the condition around them. Throws when there's no such block.
 */
export function iphoneRulesIn(css: string): string {
  const blocks: string[] = [];
  for (const match of css.matchAll(OPEN)) {
    const start = match.index + match[0].length;
    let depth = 1;
    let end = start;
    while (depth > 0 && end < css.length) {
      const char = css[end];
      depth += char === "{" ? 1 : char === "}" ? -1 : 0;
      end += 1;
    }
    if (depth !== 0) {
      throw new Error("the iPhone-only block never closes");
    }
    blocks.push(css.slice(start, end - 1));
  }
  if (blocks.length === 0) {
    throw new Error("no @supports (-webkit-touch-callout: none) block");
  }
  return blocks.join("\n");
}

/**
 * Applies a stylesheet's iPhone-only rules to this page, as if the browser were one.
 *
 * @param css - The stylesheet's text.
 * @returns What takes them off again.
 */
export function forceIphoneRules(css: string): () => void {
  const style = document.createElement("style");
  style.textContent = iphoneRulesIn(css);
  document.head.append(style);
  return () => style.remove();
}

/**
 * Makes this browser answer as an iPhone or iPad does where a component asks, with
 * `CSS.supports("-webkit-touch-callout", "none")`. Every other question gets the browser's own answer.
 *
 * @returns What gives the browser its own answer back.
 */
export function pretendIphone(): () => void {
  const real = CSS.supports;
  const supports = (...asked: [string, string?]): boolean =>
    asked[0] === "-webkit-touch-callout" && asked[1] === "none"
      ? true
      : Reflect.apply(real, CSS, asked);
  CSS.supports = supports;
  return () => {
    CSS.supports = real;
  };
}

/**
 * Does what the Reset button of an iPhone's picker does to a field: puts back its starting value (its
 * `value` attribute), and says so. An imitation: nothing here draws that picker.
 *
 * @param field - The date or time field.
 */
export function imitateReset(field: HTMLInputElement): void {
  // The browser's own setter, so React sees a change it didn't make itself.
  Reflect.set(HTMLInputElement.prototype, "value", field.defaultValue, field);
  field.dispatchEvent(new Event("input", { bubbles: true }));
  field.dispatchEvent(new Event("change", { bubbles: true }));
}
