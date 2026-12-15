import { useState } from "react";
import preview from "../../.storybook/preview.js";
import { Button, Toast, type ToastMessage } from "../../src/index.js";

const page: React.CSSProperties = {
  display: "flex",
  flexWrap: "wrap",
  gap: "var(--space-3)",
  minBlockSize: "12rem",
  padding: "var(--space-6)",
  background: "var(--background)",
  color: "var(--foreground)",
};

/** A button that shows `next` in a toast. */
function Shower({ next, duration }: { next: ToastMessage; duration?: number }): React.ReactNode {
  const [message, setMessage] = useState<ToastMessage | null>(null);
  return (
    <div style={page}>
      <Button variant="outline" onClick={() => setMessage({ ...next })}>
        Show toast
      </Button>
      <Toast
        message={message}
        {...(duration === undefined ? {} : { duration })}
        onDismiss={() => setMessage(null)}
      />
    </div>
  );
}

const meta = preview.meta({
  title: "Components/Toast",
  component: Toast,
  parameters: { layout: "fullscreen" },
  args: { message: null, onDismiss: () => {}, duration: 6000 },
});

/** Try the duration from the Controls panel; the button shows a message. */
export const Playground = meta.story({
  render: (args) => (
    <Shower
      next={{ text: "Settings saved" }}
      {...(args.duration === undefined ? {} : { duration: args.duration })}
    />
  ),
});

/** A message with one action. Pressing it runs the action and dismisses the toast. */
export const WithAction = meta.story({
  render: () => (
    <Shower
      next={{ text: "Photo moved to Archive", action: { label: "Undo", onAction: () => {} } }}
    />
  ),
});

/** A long message wraps inside the 440px bar. */
export const LongText = meta.story({
  render: () => (
    <Shower
      next={{
        text: "Three photos moved to Archive. They stay there until you move them back or empty the archive.",
        action: { label: "View", onAction: () => {} },
      }}
    />
  ),
});
