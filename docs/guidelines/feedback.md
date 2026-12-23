# Choosing feedback and overlays

This page helps you pick how to tell people something, and what to open over the page. Each part's own page
shows how to use it.

## Telling people something

| Part                            | Use it for                                                                                                    |
| ------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| [`Toast`](toast.md)             | Something that just happened and needs no answer, such as "Photo moved". It can offer Undo.                   |
| [`Alert`](alert.md)             | Something that stays true until it's dealt with, or that people should act on, such as a failed load or save. |
| A [`Field`](field.md)'s `error` | A problem with one field. Add a `danger` alert above a long form to sum them up.                              |
| A [`Field`](field.md)'s `hint`  | Help with filling in a field, such as the format. It has to stay in view while typing.                        |
| [`EmptyState`](empty-state.md)  | Nothing to show, because there's nothing yet or a filter hides it all.                                        |
| [`Loading`](skeleton.md)        | Content that's on its way for the first time.                                                                 |

## Opening something over the page

| Part                    | Use it for                                                                                                        |
| ----------------------- | ----------------------------------------------------------------------------------------------------------------- |
| [`Tooltip`](tooltip.md) | Repeating an icon-only button's label, or adding a detail people can do without. It never shows on touch screens. |
| [`Menu`](menu.md)       | A list of actions, or settings that are each one choice, such as columns shown.                                   |
| [`Popover`](popover.md) | A few controls that apply as people change them, or a short note, tied to one button, such as a filter.           |
| [`Sheet`](sheet.md)     | A task with Save or Cancel, a confirmation, or anything that needs people's full attention.                       |

The same save, when it works and when it doesn't:

```tsx
import { useState } from "react";
import { Alert, Button, type ToastMessage } from "@tolerl1/tideline";

interface SaveSettingsProps {
  saveSettings: () => Promise<void>;
  /** Shows a message in the app's one Toast. */
  notify: (message: ToastMessage) => void;
}

function SaveSettings({ saveSettings, notify }: SaveSettingsProps) {
  const [failed, setFailed] = useState(false);

  async function save() {
    try {
      await saveSettings();
    } catch {
      setFailed(true);
      return;
    }
    setFailed(false);
    notify({ text: "Settings saved" });
  }

  return (
    <>
      {failed ? (
        <Alert tone="danger" title="Your settings weren't saved">
          Check your connection, then save again.
        </Alert>
      ) : null}
      <Button variant="accent" onClick={save}>
        Save settings
      </Button>
    </>
  );
}
```

## Close calls

- **`Toast` or `Alert`:** would it matter if people missed it? Then it's an `Alert`. A failure never goes in a
  toast, since a toast goes away by itself.
- **`Alert` or `EmptyState`:** "nothing yet" is an `EmptyState`. "Couldn't load" is a `danger` `Alert` with a
  way to try again.
- **`Tooltip` or a visible label:** use the label if the icon isn't one people know on sight, or there's room
  for the words. It's best when in doubt.
- **`Tooltip` or something that opens:** a link, a button, or more than a sentence or two needs a `Popover`,
  `Menu` or `Sheet`.
- **`Menu` or `Popover`:** a menu holds only items. A text field or a checklist with a search box needs a
  `Popover`.
- **`Popover` or `Sheet`:** if people must confirm, it's a `Sheet`. On phones, put filters in a `Sheet` too: it
  gives them room and big targets, where a popover would crowd. A `Popover` isn't modal, and closes when people move on.
- **A `Sheet` or a page:** if it needs tabs or a second sheet, it's a page.

To pick a control for a value, see [Choosing a control](choosing.md).
