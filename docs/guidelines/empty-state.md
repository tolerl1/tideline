# Empty state

What a list, card or page shows when there's nothing in it yet. It says so, and helps people add
the first item.

```tsx
import { Button, Card, EmptyState } from "@tolerl1/tideline";
import "@tolerl1/tideline/tokens.css";
import "@tolerl1/tideline/components.css";

<Card title="Messages">
  <EmptyState title="No messages yet" actions={<Button>New message</Button>}>
    Messages you send and receive show here.
  </EmptyState>
</Card>;
```

## Parts

- **`title`** says what's empty: "No messages yet". It's plain text unless you set `headingLevel`
  (2 to 6). Inside a card with a title, leave it out; on a page with nothing else, set it.
- **The description** (its children) is optional: a line on what will show here, in
  `--muted-foreground`.
- **`actions`** is optional: the button or link that adds the first item.

It's aligned to the start, like the content it stands in for, and sits on a card or on the page.

## Rules

1. **Empty isn't an error.** If something failed to load, use a `danger` Alert with a way to try
   again (`docs/guidelines/alert.md`).
2. **Empty isn't loading.** Show it only once you know there's nothing; until then, use `Loading`
   (`docs/guidelines/skeleton.md`).
3. **Say why when a filter hides everything:** "No unread messages", with a button that clears the
   filter.
4. **One main action.** Don't list everything people could do.
