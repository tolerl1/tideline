# Alert

An alert is a message that stays on the page, next to what it's about, until it no longer applies:
something failed to load, storage is almost full, a change takes effect tomorrow.

```tsx
import { Alert, Button } from "@tolerl1/tideline";
import "@tolerl1/tideline/tokens.css";
import "@tolerl1/tideline/components.css";

<Alert
  tone="danger"
  title="Couldn't load your messages"
  actions={
    <Button variant="outline" onClick={retry}>
      Try again
    </Button>
  }
>
  Check your connection.
</Alert>;
```

## Alert, toast or field error

| Use               | For                                                                              |
| ----------------- | -------------------------------------------------------------------------------- |
| `Alert`           | Something that stays true until it's dealt with, or that people should act on.   |
| `Toast`           | Something that just happened and needs no answer, such as "Photo moved".         |
| A field's `error` | A problem with one field. Add a `danger` alert above a long form to sum them up. |

## Tones

| Tone                 | Screen readers hear | Use it for                                           |
| -------------------- | ------------------- | ---------------------------------------------------- |
| `info` (the default) | "Note"              | Neutral facts worth knowing.                         |
| `positive`           | "Success"           | A good outcome that should stay visible.             |
| `warning`            | "Warning"           | Something that needs attention soon, not broken yet. |
| `danger`             | "Error"             | Something failed or is blocked.                      |

- **The tone is a color, a shape and a word.** Each tone has its own mark, and screen readers hear
  its word first. Set `toneLabel` to translate it. An empty `toneLabel` leaves the word out, so make
  the tone clear in the title or message.
- **Only `danger` announces itself:** screen readers read it out as soon as it appears. Other tones
  are read when people reach them. If one appears in answer to something people did, pass
  `role="status"`.

## Look

A soft tint of the tone with a 1px border and mark in its full color, 14px corners, and 14px ink
text. The tint is 14% over `--card` in light mode, and 10% over `--background` in dark, which keeps button borders and focus rings inside it at 3:1 or better.

## Rules

1. **Say what happened and what to do,** in a sentence or two. The `title` is optional: use it when
   the message needs a summary.
2. **One or two actions at most.** Use `outline` or `ghost` buttons, or `primary` for the one that
   solves it. They move below the message when space is tight. Keep `danger` buttons out: they're
   tested on cards only.
3. **Take it away once it no longer applies.** To let people dismiss it, put a "Dismiss" button in
   `actions`.
4. **Don't stack alerts.** Sum them up in one.
