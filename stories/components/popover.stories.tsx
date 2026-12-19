import { useState } from "react";
import preview from "../../.storybook/preview.js";
import {
  Button,
  Checkbox,
  Icon,
  Input,
  Popover,
  RadioGroup,
  Tooltip,
  type PopoverProps,
} from "../../src/index.js";
import { surface } from "../support/surface.js";

/** A column's icon-only filter button, named with its summary, in a tooltip. */
function filterButton(name: string): NonNullable<PopoverProps["renderTrigger"]> {
  return (props) => (
    <Tooltip text={name}>
      <Button {...props} variant="ghost" iconOnly aria-label={name}>
        <Icon name="filter" />
      </Button>
    </Tooltip>
  );
}

/** A column heading with its filter button beside it. */
function Heading({ children }: { children: React.ReactNode }): React.ReactNode {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: "var(--space-1)" }}>{children}</div>
  );
}

/** Trail: contains some text. */
function TrailFilter(): React.ReactNode {
  const [text, setText] = useState("");
  return (
    <Heading>
      Trail
      <Popover
        label="Filter Trail"
        renderTrigger={filterButton(
          text === "" ? "Filter Trail" : `Filter Trail, contains ${text}`,
        )}
      >
        <Input
          aria-label="Trail contains"
          placeholder="Contains…"
          value={text}
          onChange={(event) => setText(event.target.value)}
        />
      </Popover>
    </Heading>
  );
}

const WHEN = [
  { value: "any", label: "Any time" },
  { value: "7", label: "Last 7 days" },
  { value: "14", label: "Last 14 days" },
  { value: "month", label: "This month" },
];

/** Last report: one of a few presets, and Clear, which closes the panel. */
function DateFilter(): React.ReactNode {
  const [when, setWhen] = useState("any");
  const chosen = WHEN.find((option) => option.value === when)?.label ?? "Any time";
  return (
    <Heading>
      Last report
      <Popover
        label="Filter Last report"
        renderTrigger={filterButton(
          when === "any" ? "Filter Last report" : `Filter Last report, ${chosen}`,
        )}
      >
        {(close) => (
          <div style={{ display: "grid", gap: "var(--space-3)" }}>
            <RadioGroup
              legend="Last report"
              legendHidden
              options={WHEN}
              value={when}
              onChange={setWhen}
            />
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setWhen("any");
                close();
              }}
            >
              Clear filter
            </Button>
          </div>
        )}
      </Popover>
    </Heading>
  );
}

/** Distance: a min and a max, in miles. */
function RangeFilter(): React.ReactNode {
  const [range, setRange] = useState({ min: "", max: "" });
  const on = range.min !== "" || range.max !== "";
  return (
    <Heading>
      Distance
      <Popover
        label="Filter Distance"
        renderTrigger={filterButton(
          on
            ? `Filter Distance, ${range.min || "0"} to ${range.max || "any"} mi`
            : "Filter Distance",
        )}
      >
        <div style={{ display: "grid", gap: "var(--space-2)" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "var(--space-2)" }}>
            <Input
              aria-label="Minimum distance"
              placeholder="Min"
              inputMode="decimal"
              style={{ inlineSize: "6rem" }}
              value={range.min}
              onChange={(event) => setRange({ ...range, min: event.target.value })}
            />
            to
            <Input
              aria-label="Maximum distance"
              placeholder="Max"
              inputMode="decimal"
              style={{ inlineSize: "6rem" }}
              value={range.max}
              onChange={(event) => setRange({ ...range, max: event.target.value })}
            />
          </div>
          <span style={{ color: "var(--muted-foreground)", fontSize: "var(--text-xs)" }}>
            In miles
          </span>
        </div>
      </Popover>
    </Heading>
  );
}

const REGIONS = [
  ["Alpine Basin", 4],
  ["Cedar Coast", 7],
  ["Foothills", 12],
  ["High Desert", 3],
  ["Lake Country", 9],
  ["North Ridge", 5],
  ["River Valley", 6],
  ["Sound Islands", 2],
] as const;

/** Region: a checklist with counts, and a search box since it has more than six choices. */
function ChecklistFilter(): React.ReactNode {
  const [chosen, setChosen] = useState<string[]>(["Foothills"]);
  const [search, setSearch] = useState("");
  const shown = REGIONS.filter(([region]) => region.toLowerCase().includes(search.toLowerCase()));
  return (
    <Heading>
      Region
      <Popover
        label="Filter Region"
        renderTrigger={filterButton(
          chosen.length === 0 ? "Filter Region" : `Filter Region, ${chosen.length} selected`,
        )}
      >
        <div style={{ display: "grid", gap: "var(--space-2)" }}>
          <Input
            type="search"
            icon="search"
            aria-label="Search regions"
            placeholder="Search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
          {shown.map(([region, count]) => (
            <Checkbox
              key={region}
              label={`${region} (${count})`}
              checked={chosen.includes(region)}
              onChange={(event) =>
                setChosen((now) =>
                  event.target.checked ? [...now, region] : now.filter((other) => other !== region),
                )
              }
            />
          ))}
          {shown.length === 0 ? <span>No regions match.</span> : null}
        </div>
      </Popover>
    </Heading>
  );
}

/** Every filter, side by side. */
function Filters(): React.ReactNode {
  return (
    <div style={{ display: "flex", flexWrap: "wrap", gap: "var(--space-6)" }}>
      <TrailFilter />
      <DateFilter />
      <RangeFilter />
      <ChecklistFilter />
    </div>
  );
}

const meta = preview.meta({
  title: "Overlays/Popover",
  component: Popover,
  parameters: { layout: "padded" },
  args: {
    label: "Trail notes",
    children: "Cedar Hollow closes at dusk from November to March.",
    disabled: false,
  },
});

/** Try Escape, Tab and a click outside. */
export const Playground = meta.story({});

/**
 * A text filter, date presets (Clear filter closes the panel), a number range and a searchable
 * checklist, on a card and on the page background.
 */
export const ColumnFilters = meta.story({
  render: () => (
    <div style={{ display: "grid", gap: "var(--space-4)" }}>
      {["card", "background"].map((background) => (
        <div key={background} style={surface(background)}>
          <Filters />
        </div>
      ))}
    </div>
  ),
});

/** Buttons at the end of a row: each panel lines up with its button's end, or opens above. */
export const NearTheEdge = meta.story({
  parameters: { layout: "fullscreen" },
  render: () => (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "flex-end",
        justifyContent: "space-between",
        blockSize: "28rem",
        padding: "var(--space-2)",
      }}
    >
      <ChecklistFilter />
      <RangeFilter />
    </div>
  ),
});

/** In right-to-left text, the panel opens at the button's right edge. */
export const RightToLeft = meta.story({
  render: () => (
    <div dir="rtl" style={surface("card")}>
      <Filters />
    </div>
  ),
});
