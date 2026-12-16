# Tabs

Tabs switch between panels on one page, such as a project's overview, notes and files. One panel
shows at a time.

```tsx
import { Tabs } from "@tolerl1/tideline";
import "@tolerl1/tideline/tokens.css";
import "@tolerl1/tideline/components.css";

const [tab, setTab] = useState("overview");

<Tabs
  label="Project"
  items={[
    { value: "overview", label: "Overview", panel: <Overview /> },
    { value: "notes", label: "Notes", panel: <Notes /> },
    { value: "files", label: "Files", panel: <Files /> },
  ]}
  value={tab}
  onChange={setTab}
/>;
```

## Tabs, a segmented control or the navigation

| Use                     | When                                                                            |
| ----------------------- | ------------------------------------------------------------------------------- |
| `Tabs`                  | Each choice shows different content in the same place on the page.              |
| `SegmentedControl`      | The same content stays, shown another way, such as sorted by date or as a grid. |
| `Sidebar` / `BottomNav` | Each choice is its own page, with its own address.                              |

## Items and the chosen tab

- **`label`** names the row for screen readers, such as "Project". It isn't shown.
- **Each item** has a `value`, unique within the row, a `label` and a `panel`. A label can be text,
  or text with an icon or badge.
- **The app holds `value`.** Start with a real item's value. If it matches none, no panel shows.
- **To keep the open tab in the address,** read `value` from the URL and change the URL in
  `onChange`.
- **Disabled tabs** stay visible at 50% opacity, and the keyboard skips them. If people can't tell
  why a tab is disabled, leave it enabled and explain in its panel.

## Every panel renders from the start

Hidden panels stay on the page, so half-typed text survives a switch and panels show at once. It also
means every panel's code runs when the page opens, data loading included. If one panel is slow or
costly to load, start loading when its `value` is chosen, and show a `Loading` until it's ready.

## Keyboard

- **Tab** goes to the chosen tab, then to its panel, then into the panel.
- **Left and Right** move between tabs and switch the panel as they go, wrapping at the ends. They
  swap in right-to-left text. **Home and End** go to the first and last tab.

## States

- **Chosen:** `--foreground` text over a 2px `--accent-text` line, so color isn't the only signal.
- **Hover:** `--foreground` text over a 2px `--input` line. Hover doesn't show on touch screens.
- **Pressed:** the same, with a `--pressed` fill. The chosen tab doesn't react, since pressing it
  changes nothing.
- **Focus:** a 2px `--ring` outline, drawn inside the tab so the row can't cut it off.

## Rules

1. **Keep labels to one or two words.** They never wrap. A row that doesn't fit scrolls sideways and
   keeps the chosen tab in view.
2. **Don't hide anything people must see.** An error in a hidden panel goes unnoticed, so say it
   outside the tabs too.
3. **Don't use tabs for steps in order.** People can open any tab at any time.
4. **Don't put tabs inside tabs.** Use headings in the panel instead.
