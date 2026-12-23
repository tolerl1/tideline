# Card

A card is a raised panel that groups related content: a list, a summary, a short form. Cards sit
on the page `--background`; everything inside them sits on `--card`.

```tsx
import { Card } from "@tolerl1/tideline";
import "@tolerl1/tideline/tokens.css";
import "@tolerl1/tideline/components.css";

<Card title="Recent files" actions={<a href="/files">See all</a>}>
  …
</Card>;
```

## Title and region

- **`title`** renders a heading and names the card's region, so screen reader users can jump to
  it. It's an `h2` unless you set `headingLevel` (2 to 6): pick the level that fits the page's
  outline, such as `3` for cards under a section heading.
- **No title:** the card is a plain `<section>` with no name. If it still needs one, pass
  `aria-label`.
- **`actions`** go at the heading's end, such as a "See all" link to another page, or a ghost
  button for an action. A link there is your own: `--text-sm`, underlined, in `--accent-text`, and at least
  44px tall on phones and touch screens. They wrap
  below the heading on narrow cards. Actions show only with a title. A `Button` reaches a little
  past the title's row, so it keeps its 44px tap area on phones without moving the title.

## Look

14px corners, a 1px `--border` outline, a `--card` fill, and 18px padding. The title is 16px
semibold, with 8px below it, with or without actions (14px on phones, between actions and a list).
A `List` that ends the card has no padding under its last row. Don't add shadows or colored fills to
show importance; order cards by importance instead.

For what goes in a card and what stays on the page, see [Page layouts](layouts.md).

## Rules

1. **Status text belongs on cards.** Positive, warning, danger and info text are tested against
   `--card` only (see [Using color](color.md)), so put status values inside a card.
2. **Don't nest cards.** A card inside a card adds a border without adding meaning; use a `List`
   or a divider instead.
3. **Key figures have their own tile.** Use a [`StatRow`](stat.md) on the page, not a card per
   number.
4. **One topic per card.** If a card needs two headings, make it two cards. A card that
   holds one form with groups has no title, and its groups' legends are the headings: see "Laying out a
   form" in [Form fields](inputs.md).
