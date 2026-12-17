// Storybook's docs blocks, changed in three ways: wide tables scroll inside their own box, so a docs page
// is never wider than the screen, guideline tables have tideline's look, and links between guidelines
// open their pages.
import {
  AnchorMdx,
  ArgTypes as StorybookArgTypes,
  CodeOrSourceMdx,
  HeadersMdx,
  Markdown as StorybookMarkdown,
} from "@storybook/addon-docs/blocks";
import { useEffect, useRef, useState, type ComponentProps, type ReactNode } from "react";
import { storybookHref } from "./guideline-links.js";

/**
 * A box that scrolls sideways when its content is wider. While it does, it's a Tab stop with a
 * name, so the arrow keys scroll it in every browser (Safari doesn't focus scrolling boxes itself).
 *
 * @param props.label - The box's name for screen readers.
 * @param props.children - The content, such as a table.
 * @returns The box.
 */
export function ScrollBox({ label, children }: { label: string; children: ReactNode }): ReactNode {
  const box = useRef<HTMLDivElement>(null);
  const [scrolls, setScrolls] = useState(false);
  useEffect(() => {
    const element = box.current;
    if (element === null) {
      return undefined;
    }
    // Storybook's tables are 1px wider than their box by rounding; that isn't worth a Tab stop.
    const measure = (): void => setScrolls(element.scrollWidth > element.clientWidth + 1);
    const observer = new ResizeObserver(measure);
    for (const watched of [element, ...element.children]) {
      observer.observe(watched);
    }
    return () => observer.disconnect();
  }, []);
  return (
    <div
      ref={box}
      className="docs-scroll-box"
      {...(scrolls ? { role: "group", "aria-label": label, tabIndex: 0 } : {})}
    >
      {children}
    </div>
  );
}

function ArgTypes(props: ComponentProps<typeof StorybookArgTypes>): ReactNode {
  return (
    <ScrollBox label="Props table">
      <StorybookArgTypes {...props} />
    </ScrollBox>
  );
}

/** A guideline's table. Its class is what `.storybook/preview.css` styles, so props tables keep theirs. */
function Table(props: ComponentProps<"table">): ReactNode {
  return (
    <ScrollBox label="Table">
      <table {...props} className="docs-table" />
    </ScrollBox>
  );
}

function Link({ href, ...rest }: ComponentProps<typeof AnchorMdx>): ReactNode {
  return <AnchorMdx {...rest} href={storybookHref(href)} />;
}

/** Passing overrides replaces Storybook's own, so this repeats them, with our link and table. */
const overrides = { code: CodeOrSourceMdx, a: Link, ...HeadersMdx, table: Table };

function Markdown(props: ComponentProps<typeof StorybookMarkdown>): ReactNode {
  return <StorybookMarkdown {...props} options={{ overrides }} />;
}

/** The changed docs blocks, for `parameters.docs.components`. */
export const scrollingBlocks = { ArgTypes, Markdown };
