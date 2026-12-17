# Loading

`Loading` shows a placeholder, usually a [`Skeleton`](skeleton.md), until the content is ready, and tells
screen readers what's loading.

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

## Using it

- **Keep it on the page** before, during and after loading, and change `loading`. Screen readers
  notice changes to a status line that's already there.
- **`label`** says what's loading: "Loading messages", not "Loading". It isn't shown.
- **Nothing in the placeholder takes focus.**

## Rules

1. **One `Loading` per area.** Each one speaks, so wrap a whole list, not each row.
2. **Only for a first load.** When refreshing something people can already see, leave it there.
3. **For a button's own work, change the button:** disable it and say "Saving…".
