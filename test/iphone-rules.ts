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
