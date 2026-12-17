# Skeleton

A skeleton is a soft shape that stands in for content while it loads, so the page keeps its layout. Put
it in the `placeholder` of a [`Loading`](loading.md), which swaps it for the content and tells screen
readers what's loading.

```tsx
import { Loading, Skeleton } from "@tolerl1/tideline";
import "@tolerl1/tideline/tokens.css";
import "@tolerl1/tideline/components.css";

<Loading loading={isLoading} label="Loading messages" placeholder={<Skeleton lines={3} />}>
  …
</Loading>;
```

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
