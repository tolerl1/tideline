# Skeleton

A skeleton is a soft shape that stands in for content while it loads, so the page keeps its layout. Show
it with `Loading`, which swaps it for the content when that's ready and tells screen readers what's
loading.

```tsx
import { Alert, EmptyState, Loading, Skeleton } from "@tolerl1/tideline";
import "@tolerl1/tideline/tokens.css";
import "@tolerl1/tideline/components.css";

<Loading loading={messages.isLoading} label="Loading messages" placeholder={<Skeleton lines={3} />}>
  {messages.failed ? (
    <Alert tone="danger">Couldn't load your messages.</Alert>
  ) : messages.items.length === 0 ? (
    <EmptyState title="No messages yet" />
  ) : (
    <MessageList items={messages.items} />
  )}
</Loading>;
```

That covers the four states of anything that loads: loading, failed, empty and loaded.

## Shapes

Set `shape` to what it stands in for:

- **`text`** (the default): `lines` of text, each as tall as a line of the text around it, so the
  page doesn't jump when the real text arrives. Put it inside the element that sets the text size.
- **`block`**: a picture, chart or panel. Give it the `height` of what it stands in for; it's 96px
  tall unless you do.
- **`circle`**: something round, 40px unless you set `width`.

Whatever the shape:

- **Screen readers skip it,** and it pulses gently, or stays still when the device asks for reduced
  motion.
- **It's soft on purpose.** Its `--border` fill has no contrast minimum, because the spoken label
  carries the meaning.
- **Match the shape of the content,** roughly: a line for a line, a block for a picture. Don't
  draw every detail.

## Showing it with Loading

- **Keep `Loading` on the page** before, during and after loading, and change its `loading` prop. Screen
  readers notice changes to a status line that's already there.
- **`label`** says what's loading: "Loading messages", not "Loading". It isn't shown.
- **`placeholder`** is what shows meanwhile: one skeleton, or several laid out like the content. Nothing
  in it takes focus.

## Rules

1. **One `Loading` per area.** Each one speaks, so wrap a whole list, not each row.
2. **Only for a first load.** When refreshing something people can already see, leave it there.
3. **For a button's own work, change the button:** disable it and say "Saving…".
