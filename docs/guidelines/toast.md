# Toast

A toast is a short message about something that just happened, at the foot of the screen. It
goes away by itself and screen readers announce it. It can carry one action, such as Undo.

```tsx
import { Toast, type ToastMessage } from "@tolerl1/tideline";

const [message, setMessage] = useState<ToastMessage | null>(null);

setMessage({ text: "Photo moved to Archive", action: { label: "Undo", onAction: moveBack } });

<Toast message={message} onDismiss={() => setMessage(null)} />;
```

## Behavior

- **Keep one `Toast` in the app**, always rendered, and pass it the latest message. It's an
  `<output>` live region: it must be in the page before a message arrives for screen readers to
  announce it. One message shows at a time; a new message replaces the old one.
- **It goes away after `duration`** (6 seconds unless set) by calling `onDismiss`. A new message
  starts the count again. The count pauses while the pointer is over the toast or focus is
  inside it, and resumes with the time left.
- **`action`** (`{ label, onAction }`) adds one button. Pressing it calls `onAction`, then
  `onDismiss`. Don't put anything in a toast that people must act on: it disappears. Anything
  important belongs on the page or in a sheet.
- **Focus after the action:** the button goes with the toast, so if `onAction` leaves focus on it,
  focus goes back to where it was before it came to the toast, if that's still on the page. An action
  that moves focus itself, such as View opening a sheet, keeps it there.
- **Toasts sit behind open sheets.** Show the toast after the sheet closes.

## Position

The toast is centred, `--tl-toast-offset` above the bottom edge plus the device's safe area
(such as a phone's home indicator). The offset is 20px unless set. `BottomNav` raises it
to 96px while it's showing, so the toast clears the bar. Your own value on `:root` wins:

```css
:root {
  --tl-toast-offset: 96px;
}
```

Only the bar takes clicks; the rest of the strip lets them through to the page.

A [`DataTable`](data-table.md)'s capsule pager floats at the foot of a phone's screen too. Where the toast
would touch it, the toast sits 8px above it, so both can be pressed. Once it shows, a toast only moves up, and
only when the capsule would touch it, such as when people scroll. It never moves while a finger or the mouse is
on it, and it's back in its usual place the next time it opens.

## Look

An ink bar: a `--foreground` fill with `--card` text, 16px of side padding (8px beside an
action), 14px corners, the large shadow, at most 440px wide (or the screen minus 24px). The
action is outlined in `--card` at 70%, 40px tall (at least 44px on phones and touch screens),
and its focus ring is `--card`, since `--ring` isn't tested on ink. It has a faint `--card` fill on
hover, except on touch screens, and a stronger one while pressed. The bar fades and rises in
over 150ms, without motion when the device asks for reduced motion.

## Writing messages

1. **Say what happened, in a few words:** "Photo moved to Archive", not "Success!".
2. **Name the action with a verb:** "Undo", "View". One action at most.
3. **No errors in toasts.** An error needs to stay until it's fixed: show it next to what
   failed, in an [`Alert`](alert.md). See [Choosing feedback and overlays](feedback.md).
