import { useState } from "react";
import preview from "../../.storybook/preview.js";
import {
  Badge,
  Button,
  DataTable,
  Icon,
  SegmentedControl,
  type DataTableColumn,
  type DataTableFilters,
  type DataTableSort,
} from "../../src/index.js";
import { matching as serverMatching, TODAY } from "../support/sample-server.js";
import { TrailPatterns } from "../support/table-patterns.js";

/** One trail's latest report. Made up. */
interface Report {
  id: string;
  trail: string;
  region: string;
  difficulty: string;
  status: string;
  report: string;
  distance: number;
}

const REPORTS: Report[] = [
  {
    id: "r1",
    trail: "Cedar Hollow Loop",
    region: "Foothills",
    difficulty: "Easy",
    status: "Open",
    report: "2026-12-14",
    distance: 4.2,
  },
  {
    id: "r2",
    trail: "Lantern Ridge",
    region: "North Ridge",
    difficulty: "Hard",
    status: "Muddy",
    report: "2026-12-11",
    distance: 7.8,
  },
  {
    id: "r3",
    trail: "Otter Bend",
    region: "River Valley",
    difficulty: "Easy",
    status: "Closed",
    report: "2026-12-02",
    distance: 2.5,
  },
  {
    id: "r4",
    trail: "Old Mill and North Fork Falls by the Upper Meadow Spur",
    region: "Foothills",
    difficulty: "Moderate",
    status: "Open",
    report: "2026-12-09",
    distance: 11.4,
  },
  {
    id: "r5",
    trail: "Heron Marsh Boardwalk",
    region: "Lowlands",
    difficulty: "Easy",
    status: "Icy",
    report: "2026-12-16",
    distance: 1.6,
  },
];

/** What the table says while loading and when there are no rows: the app's own words (D-250). */
const WORDING = {
  loadingLabel: "Loading trail reports",
  empty: {
    title: "No trail reports yet",
    text: "Reports people file show up here.",
  },
};

const DATE = new Intl.DateTimeFormat("en", { month: "short", day: "numeric" });

const COLUMNS: DataTableColumn<Report>[] = [
  { key: "trail", label: "Trail", width: 240 },
  { key: "region", label: "Region", type: "options" },
  { key: "difficulty", label: "Difficulty", type: "options" },
  { key: "status", label: "Status", type: "options", cell: (row) => <Badge>{row.status}</Badge> },
  {
    key: "report",
    label: "Last report",
    type: "date",
    cell: (row) => DATE.format(new Date(`${row.report}T12:00`)),
  },
  {
    key: "distance",
    label: "Distance",
    type: "number",
    unit: "mi",
    width: 120,
    cell: (row) => `${row.distance.toFixed(1)} mi`,
  },
];

const ACTIONS = [
  { label: "Rename", icon: <Icon name="edit" />, onSelect: () => {} },
  { label: "Copy link", icon: <Icon name="copy" />, onSelect: () => {} },
  { label: "Delete", icon: <Icon name="trash" />, tone: "danger" as const, onSelect: () => {} },
];

/**
 * Sorts the sample rows, as an app's server would. The table itself never reorders rows.
 *
 * @param sort - The order to put them in.
 * @param reports - The rows to sort.
 * @returns The rows in that order.
 */
function sortedReports(sort: DataTableSort | null, reports: Report[] = REPORTS): Report[] {
  if (sort === null) {
    return reports;
  }
  const flip = sort.direction === "ascending" ? 1 : -1;
  const valueOf = (row: Report): string | number => {
    const value: unknown = Reflect.get(row, sort.key);
    return typeof value === "number" ? value : String(value);
  };
  return reports.toSorted((a, b) => {
    const [x, y] = [valueOf(a), valueOf(b)];
    const order =
      typeof x === "number" && typeof y === "number" ? x - y : String(x).localeCompare(String(y));
    return order * flip;
  });
}

/** Sixty made-up reports for the pager: twelve trails, five ways each. */
const MANY: Report[] = [
  "Cedar Hollow",
  "Lantern Ridge",
  "Otter Bend",
  "Fern Gully",
  "Granite Steps",
  "Heron Marsh",
  "Juniper Flats",
  "Kestrel Point",
  "Maple Run",
  "Quarry Rim",
  "Sandpiper Shore",
  "Willow Creek",
].flatMap((name, at) =>
  ["Loop", "Spur", "Overlook", "Connector", "Trail"].map((kind, way) => {
    const index = at * 5 + way;
    return {
      id: `m${index + 1}`,
      trail: `${name} ${kind}`,
      region: ["Foothills", "North Ridge", "River Valley", "Coast"][index % 4] ?? "Foothills",
      difficulty: ["Easy", "Moderate", "Hard"][index % 3] ?? "Easy",
      status: ["Open", "Open", "Muddy", "Closed"][index % 4] ?? "Open",
      report: `2026-${index % 2 === 0 ? "11" : "12"}-${String((index % 28) + 1).padStart(2, "0")}`,
      distance: Math.round(((index * 7) % 90) + 10) / 10,
    };
  }),
);

const meta = preview.meta({
  title: "Data display/DataTable",
  component: DataTable<Report>,
  parameters: { layout: "padded" },
  args: {
    label: "Trail reports",
    columns: COLUMNS,
    rows: REPORTS,
    rowKey: (row: Report) => row.id,
    ...WORDING,
  },
  argTypes: {
    columns: { control: false },
    rows: { control: false },
    rowKey: { control: false },
    renderLink: { control: false },
  },
});

/** Try the table's props from the Controls panel. Sorting here only marks the heading. */
export const Playground = meta.story({});

/** Sorted on the "server": press a heading. Dates start newest first, the rest low to high. */
export const Sorting = meta.story({
  render: () => {
    const [sort, setSort] = useState<DataTableSort | null>({
      key: "report",
      direction: "descending",
    });
    return (
      <DataTable
        label="Trail reports"
        columns={COLUMNS}
        rows={sortedReports(sort)}
        rowKey={(row) => row.id}
        {...WORDING}
        sort={sort}
        onSortChange={setSort}
      />
    );
  },
});

/** Without sorting: headings are plain text, and phones leave out the Sort button. */
export const NotSortable = meta.story({
  name: "Without sorting",
  render: () => (
    <DataTable
      label="Trail reports"
      columns={COLUMNS}
      rows={REPORTS}
      rowKey={(row) => row.id}
      {...WORDING}
      sortable={false}
      viewMenu={false}
    />
  ),
});

/**
 * Rows that open: each trail is a link to its page, and Enter or a click anywhere else in the row
 * follows it. Each row's ⋯ menu holds its actions.
 */
export const OpenAndActions = meta.story({
  name: "Open and actions",
  render: () => {
    const [opened, setOpened] = useState("Nothing opened yet.");
    return (
      <div
        style={{ display: "grid", gridTemplateColumns: "minmax(0, 1fr)", gap: "var(--space-3)" }}
      >
        <DataTable
          label="Trail reports"
          columns={COLUMNS}
          rows={REPORTS}
          rowKey={(row) => row.id}
          {...WORDING}
          rowHref={(row) => `#trail-${row.id}`}
          renderLink={(props) => (
            <a
              {...props}
              onClick={(event) => {
                // A story can't leave its page: say where the link goes.
                event.preventDefault();
                setOpened(`Opened ${props.href}`);
              }}
            />
          )}
          rowActions={ACTIONS}
        />
        <p role="status" style={{ margin: 0, color: "var(--muted-foreground)" }}>
          {opened}
        </p>
      </div>
    );
  },
});

/**
 * A narrow space, but wider than 600px: the table scrolls sideways in its own box, and long text ends
 * in "…". Narrower, its rows stack (see Stacked layout).
 */
export const Narrow = meta.story({
  render: () => (
    <div style={{ maxInlineSize: "38rem" }}>
      <DataTable
        label="Trail reports"
        columns={COLUMNS}
        rows={REPORTS}
        rowKey={(row) => row.id}
        {...WORDING}
        rowActions={ACTIONS}
      />
    </div>
  ),
});

/** The Stacked layout story's group choices. */
const GROUPS = ["none", "report", "status"] as const;
type Grouping = (typeof GROUPS)[number];
const isGrouping = (value: string): value is Grouping => GROUPS.some((group) => group === value);
/** The server sorts by the group's column first (D-376); each choice's order. */
const GROUP_SORTS: Record<Grouping, DataTableSort | null> = {
  none: null,
  report: { key: "report", direction: "descending" },
  status: { key: "status", direction: "ascending" },
};
/** A decorative icon for each status. */
const STATUS_ICONS: Record<string, "check" | "close" | "alert"> = {
  Open: "check",
  Closed: "close",
};

/** The Stacked layout story's footer choices: the phone's pager row, capsule or endless scroll. */
const FOOTERS = ["scroll", "pager", "capsule"] as const;
type PhoneFooter = (typeof FOOTERS)[number];
const isFooter = (value: string): value is PhoneFooter => FOOTERS.some((each) => each === value);

/**
 * In a box 600px wide or narrower, rows stack: the trail, then region and difficulty, and the
 * distance at the end. Tap a row for all its fields and actions. Group by a column, add an icon, pick
 * the phone's footer, and search: the × clears it. The filter button at the end of search opens Sort
 * and every filter on pages of their own; nothing changes until Apply. Each filter that's on shows as
 * a chip, and tapping it removes the filter. Select, or holding a row, starts select mode: tick rows,
 * then use Actions; Delete clears the selection, which ends select mode, and ✕ ends it too.
 */
export const StackedLayout = meta.story({
  name: "Stacked layout",
  render: () => {
    const [groupBy, setGroupBy] = useState<Grouping>("report");
    const [icons, setIcons] = useState("off");
    const [opened, setOpened] = useState("Nothing opened yet.");
    const [footer, setFooter] = useState<PhoneFooter>("scroll");
    const [search, setSearch] = useState("");
    const [filters, setFilters] = useState<DataTableFilters>({});
    const [sort, setSort] = useState<DataTableSort | null>(GROUP_SORTS.report);
    const [shownPage, setShownPage] = useState(1);
    const [shown, setShown] = useState(10);
    const [selected, setSelected] = useState<string[]>([]);
    // The "server": the matching reports in order, then a page of them or the rows loaded so far.
    const found = sortedReports(sort, serverMatching(MANY, "trail", search, filters));
    const rows =
      footer === "scroll"
        ? found.slice(0, shown)
        : found.slice((shownPage - 1) * 10, shownPage * 10);
    return (
      <div style={{ display: "grid", gap: "var(--space-3)", maxInlineSize: "24rem" }}>
        <SegmentedControl
          legend="Group by"
          value={groupBy}
          onChange={(value) => {
            if (isGrouping(value)) {
              setGroupBy(value);
              setSort(GROUP_SORTS[value]);
            }
          }}
          options={[
            { value: "none", label: "None" },
            { value: "report", label: "Last report" },
            { value: "status", label: "Status" },
          ]}
        />
        <SegmentedControl
          legend="Icon"
          value={icons}
          onChange={setIcons}
          options={[
            { value: "off", label: "Off" },
            { value: "on", label: "On" },
          ]}
        />
        <SegmentedControl
          legend="Footer"
          value={footer}
          onChange={(value) => {
            if (isFooter(value)) {
              setFooter(value);
              setShownPage(1);
              setShown(10);
            }
          }}
          options={[
            { value: "scroll", label: "Scroll" },
            { value: "pager", label: "Pager row" },
            { value: "capsule", label: "Capsule" },
          ]}
        />
        <DataTable
          label="Trail reports"
          columns={FILTER_COLUMNS}
          rows={rows}
          rowKey={(row) => row.id}
          {...WORDING}
          sort={sort}
          onSortChange={setSort}
          filters={filters}
          onFiltersChange={(next) => {
            setFilters(next);
            setShownPage(1);
            setShown(10);
          }}
          {...(groupBy === "none" ? {} : { groupBy })}
          stacked={{
            secondary: ["region", "difficulty"],
            ...(icons === "on"
              ? { icon: (row: Report) => <Icon name={STATUS_ICONS[row.status] ?? "alert"} /> }
              : {}),
          }}
          onRowOpen={(row) => setOpened(`Opened ${row.trail}`)}
          rowActions={ACTIONS}
          searchLabel="Search trails"
          search={search}
          onSearchChange={(next) => {
            setSearch(next);
            setShownPage(1);
            setShown(10);
          }}
          footer={footer === "scroll" ? "scroll" : { wide: "pager", phone: footer }}
          total={found.length}
          page={shownPage}
          onPageChange={setShownPage}
          loadMoreSize={10}
          onLoadMore={({ offset, limit }) => setShown(offset + limit)}
          maxHeight="26rem"
          selected={selected}
          onSelectionChange={setSelected}
          selectionActions={[
            {
              label: "Edit",
              icon: <Icon name="edit" />,
              onSelect: (chosen) => setOpened(`Edit ${named(chosen)}`),
            },
            {
              label: "Delete",
              icon: <Icon name="trash" />,
              tone: "danger",
              onSelect: (chosen) => {
                setOpened(`Delete ${named(chosen)}`);
                setSelected([]);
              },
            },
          ]}
        />
        <p role="status" style={{ margin: 0, color: "var(--muted-foreground)" }}>
          {opened}
        </p>
      </div>
    );
  },
});

/** On both surfaces it can sit on: its box has the card fill on either. */
export const Surfaces = meta.story({
  render: () => (
    <div style={{ display: "grid", gridTemplateColumns: "minmax(0, 1fr)", gap: "var(--space-4)" }}>
      {(["card", "background"] as const).map((surface) => (
        <div
          key={surface}
          style={{
            padding: "var(--space-4)",
            borderRadius: "var(--radius-xl)",
            border: "1px solid var(--border)",
            background: `var(--${surface})`,
            color: "var(--foreground)",
          }}
        >
          <DataTable
            label={`Trail reports on ${surface}`}
            columns={COLUMNS}
            rows={REPORTS.slice(0, 3)}
            rowKey={(row) => row.id}
            {...WORDING}
            onRowOpen={() => {}}
            rowActions={ACTIONS}
          />
        </div>
      ))}
    </div>
  ),
});

/** Right-to-left text's own wording would come with its numbers' units, so this shows plain numbers. */
const RTL_COLUMNS: DataTableColumn<Report>[] = [
  ...COLUMNS.slice(0, -1),
  { key: "distance", label: "Distance", type: "number", width: 120 },
];

/** In right-to-left text, columns run from the right, and numbers line up on the left. */
export const RightToLeft = meta.story({
  name: "Right to left",
  render: () => (
    <div dir="rtl">
      <DataTable
        label="Trail reports"
        columns={RTL_COLUMNS}
        rows={REPORTS}
        rowKey={(row) => row.id}
        {...WORDING}
        rowActions={ACTIONS}
        defaultSort={{ key: "distance", direction: "ascending" }}
      />
    </div>
  ),
});

/** The States story's choices. */
const SHOWN = ["first", "later", "empty", "error"] as const;
/** Which state the States story shows. */
type Shown = (typeof SHOWN)[number];
const isShown = (value: string): value is Shown => SHOWN.some((shown) => shown === value);

/**
 * Loading, No data and the error. A first load shows placeholder rows; a later load fades the rows
 * and pauses them, with a bar along the top. The words are the app's own.
 */
export const States = meta.story({
  render: () => {
    const [shown, setShown] = useState<Shown>("first");
    return (
      <div
        style={{ display: "grid", gridTemplateColumns: "minmax(0, 1fr)", gap: "var(--space-3)" }}
      >
        <SegmentedControl
          legend="State"
          value={shown}
          onChange={(value) => isShown(value) && setShown(value)}
          options={[
            { value: "first", label: "First load" },
            { value: "later", label: "Later load" },
            { value: "empty", label: "No data" },
            { value: "error", label: "Error" },
          ]}
        />
        <DataTable
          label="Trail reports"
          columns={COLUMNS}
          rows={shown === "later" ? REPORTS : []}
          rowKey={(row) => row.id}
          loading={shown === "first" || shown === "later"}
          loadingLabel="Loading trail reports"
          empty={{
            title: "No trail reports yet",
            text: "Reports people file show up here.",
            action: <Button variant="outline">File a report</Button>,
          }}
          error={
            shown === "error"
              ? {
                  title: "Couldn't load trail reports",
                  text: "Check your connection and try again.",
                  retryLabel: "Try again",
                }
              : null
          }
          onRetry={() => setShown("first")}
          onRowOpen={() => {}}
          rowActions={ACTIONS}
        />
      </div>
    );
  },
});

/**
 * Paged on the "server": Rows per page, Previous and Next ask for another page, and a new sort goes
 * back to page 1. The table shows the rows it's given and never slices them.
 */
export const Pager = meta.story({
  render: () => {
    const [sort, setSort] = useState<DataTableSort | null>({
      key: "report",
      direction: "descending",
    });
    const [page, setPage] = useState(1);
    const [size, setSize] = useState(10);
    const sorted = sortedReports(sort, MANY);
    return (
      <DataTable
        label="Trail reports"
        columns={COLUMNS}
        rows={sorted.slice((page - 1) * size, page * size)}
        rowKey={(row) => row.id}
        {...WORDING}
        sort={sort}
        onSortChange={(next) => {
          setSort(next);
          setPage(1);
        }}
        rowActions={ACTIONS}
        footer="pager"
        total={sorted.length}
        page={page}
        onPageChange={setPage}
        pageSize={size}
        onPageSizeChange={setSize}
      />
    );
  },
});

/** 240 made-up reports for endless scroll: the sixty above, from four seasons. */
const SEASONS: Report[] = ["Winter", "Autumn", "Summer", "Spring"].flatMap((season, at) =>
  MANY.map((report) =>
    Object.assign(structuredClone(report), {
      id: `${report.id}-${at + 1}`,
      trail: `${report.trail}, ${season}`,
      report: `${2026 - at}${report.report.slice(4)}`,
    }),
  ),
);

/**
 * Loaded on the "server", 50 at a time: scroll near the end and the next rows arrive. A new sort
 * fades the rows, then starts again from the top.
 */
export const EndlessScroll = meta.story({
  name: "Endless scroll",
  render: () => {
    const [sort, setSort] = useState<DataTableSort | null>({
      key: "report",
      direction: "descending",
    });
    const [loadedSort, setLoadedSort] = useState(sort);
    const [shown, setShown] = useState(50);
    const [loading, setLoading] = useState(false);
    const sorted = sortedReports(loadedSort, SEASONS);
    return (
      <DataTable
        label="Trail reports"
        columns={COLUMNS}
        rows={sorted.slice(0, shown)}
        rowKey={(row) => row.id}
        {...WORDING}
        loading={loading}
        sort={sort}
        onSortChange={(next) => {
          setSort(next);
          setLoading(true);
          setTimeout(() => {
            setLoadedSort(next);
            setShown(50);
            setLoading(false);
          }, 500);
        }}
        rowActions={ACTIONS}
        footer="scroll"
        total={sorted.length}
        onLoadMore={async ({ offset, limit }) =>
          new Promise((done) => {
            setTimeout(() => {
              setShown(offset + limit);
              done(undefined);
            }, 600);
          })
        }
      />
    );
  },
});

/** Eight made-up regions, so the Region filter gets its own search (over 6 choices). */
const REGIONS = [
  "Foothills",
  "North Ridge",
  "River Valley",
  "Coast",
  "High Desert",
  "Lake Country",
  "Old Forest",
  "Canyonlands",
];

/** The sixty reports, spread over the eight regions. */
const SPREAD: Report[] = MANY.map((report, at) =>
  Object.assign(structuredClone(report), { region: REGIONS[at % REGIONS.length] ?? "Foothills" }),
);

/** Searches and filters the sixty reports, as an app's server would. */
function matching(search: string, filters: DataTableFilters): Report[] {
  return serverMatching(SPREAD, "trail", search, filters);
}

/** Each value of a column with how many rows have it, as the server would count them (D-259). */
function optionsOf(key: keyof Report, values?: string[]): { value: string; count: number }[] {
  const all = values ?? [...new Set(SPREAD.map((row) => String(row[key])))].toSorted();
  return all.map((value) => ({
    value,
    count: SPREAD.filter((row) => String(row[key]) === value).length,
  }));
}

/** Each options column's choices, by key. */
const CHOICES: Record<string, { value: string; count: number }[]> = {
  region: optionsOf("region", REGIONS),
  difficulty: optionsOf("difficulty", ["Easy", "Moderate", "Hard"]),
  status: optionsOf("status"),
};

const FILTER_COLUMNS: DataTableColumn<Report>[] = COLUMNS.map((column) => {
  const options = CHOICES[column.key];
  return options === undefined ? column : Object.assign({}, column, { options });
});

/**
 * Searched, filtered and sorted on the "server": the rows fade while each new query loads. Try
 * "zzz" for No results. Last report's presets count back from a made-up today, December 20, 2026.
 */
export const SearchAndFilters = meta.story({
  name: "Search and filters",
  render: () => {
    const [query, setQuery] = useState<{
      search: string;
      filters: DataTableFilters;
      sort: DataTableSort | null;
    }>({ search: "", filters: {}, sort: { key: "report", direction: "descending" } });
    const [loaded, setLoaded] = useState(query);
    const [loading, setLoading] = useState(false);
    const [page, setPage] = useState(1);
    const ask = (next: typeof query): void => {
      setQuery(next);
      setLoading(true);
      setTimeout(() => {
        setLoaded(next);
        setLoading(false);
      }, 500);
    };
    const rows = sortedReports(loaded.sort, matching(loaded.search, loaded.filters));
    return (
      <DataTable
        label="Trail reports"
        columns={FILTER_COLUMNS}
        rows={rows.slice((page - 1) * 10, page * 10)}
        rowKey={(row) => row.id}
        {...WORDING}
        loading={loading}
        searchLabel="Search trails"
        search={query.search}
        onSearchChange={(search) => ask({ ...query, search })}
        filters={query.filters}
        onFiltersChange={(filters) => ask({ ...query, filters })}
        sort={query.sort}
        onSortChange={(sort) => ask({ ...query, sort })}
        footer="pager"
        total={rows.length}
        page={page}
        onPageChange={setPage}
        rowActions={ACTIONS}
      />
    );
  },
});

/** One pass and its dates. Made up. */
interface Pass {
  id: string;
  name: string;
  added: string;
  renews: string;
}

/** Passes added before the sample server's today, December 20, 2026, that renew after it. */
const PASS_ROWS: Pass[] = [
  { id: "p1", name: "Library card", added: "2026-12-19", renews: "2027-02-14" },
  { id: "p2", name: "Park pass", added: "2026-12-16", renews: "2026-12-24" },
  { id: "p3", name: "Museum pass", added: "2026-12-09", renews: "2026-12-21" },
  { id: "p4", name: "Magazine", added: "2026-12-01", renews: "2027-01-15" },
  { id: "p5", name: "Parking permit", added: "2026-11-22", renews: "2026-12-30" },
  { id: "p6", name: "Club membership", added: "2026-10-02", renews: "2027-03-08" },
];

const PASS_DATE = new Intl.DateTimeFormat("en", {
  month: "short",
  day: "numeric",
  year: "numeric",
});
const passDate = (day: string): string => PASS_DATE.format(new Date(`${day}T12:00`));

const PASS_COLUMNS: DataTableColumn<Pass>[] = [
  { key: "name", label: "Name" },
  { key: "added", label: "Added", type: "date", dates: "past", cell: (row) => passDate(row.added) },
  {
    key: "renews",
    label: "Renews",
    type: "date",
    dates: "future",
    cell: (row) => passDate(row.renews),
  },
];

/**
 * Date columns that say which way their dates lie. Added is `dates: "past"`: its filter looks back,
 * and it sorts newest first. Renews is `dates: "future"`: its filter looks ahead, and it sorts
 * soonest first. Both have Custom dates, whose From and To are date fields: type a day or pick it, and
 * the days between are shaded. The presets and the calendars count from a made-up today, December 20,
 * 2026, which is one of their days.
 */
export const PastAndFutureDates = meta.story({
  name: "Past and future dates",
  render: () => {
    const [filters, setFilters] = useState<DataTableFilters>({});
    const [sort, setSort] = useState<DataTableSort | null>({
      key: "renews",
      direction: "ascending",
    });
    const found = serverMatching(PASS_ROWS, "name", "", filters);
    const flip = sort?.direction === "descending" ? -1 : 1;
    const rows =
      sort === null
        ? found
        : found.toSorted(
            (a, b) =>
              flip *
              String(Reflect.get(a, sort.key)).localeCompare(String(Reflect.get(b, sort.key))),
          );
    return (
      <DataTable
        label="Passes"
        columns={PASS_COLUMNS}
        rows={rows}
        rowKey={(row) => row.id}
        loadingLabel="Loading passes"
        empty={{ title: "No passes yet" }}
        filters={filters}
        onFiltersChange={setFilters}
        dateOptions={{ today: TODAY }}
        sort={sort}
        onSortChange={setSort}
      />
    );
  },
});

/** The trails' names, for the Selection story's note. */
function named(rows: Report[]): string {
  return rows.map((row) => row.trail).join(", ");
}

/**
 * Tick rows, or press Space on one, and the strip offers the app's actions after search, then an ✕
 * that clears the selection. Nothing moves when a selection starts or ends. Actions that don't fit on
 * the line go in a ⋯ menu: narrow the window to see it. Here Edit and the others only say which rows
 * they got, and Delete says so and clears the selection, as an app would after an action. Select-all
 * covers this page; a new page clears the selection, and a search keeps only the selected rows still
 * shown.
 */
export const Selection = meta.story({
  render: () => {
    const [query, setQuery] = useState("");
    const [loaded, setLoaded] = useState("");
    const [loading, setLoading] = useState(false);
    const [page, setPage] = useState(1);
    const [selected, setSelected] = useState<string[]>([]);
    const [note, setNote] = useState("Nothing done yet.");
    const rows = matching(loaded, {});
    return (
      <div
        style={{ display: "grid", gridTemplateColumns: "minmax(0, 1fr)", gap: "var(--space-3)" }}
      >
        <DataTable
          label="Trail reports"
          columns={COLUMNS}
          rows={rows.slice((page - 1) * 10, page * 10)}
          rowKey={(row) => row.id}
          {...WORDING}
          loading={loading}
          searchLabel="Search trails"
          search={query}
          onSearchChange={(search) => {
            setQuery(search);
            setLoading(true);
            setTimeout(() => {
              setLoaded(search);
              setLoading(false);
            }, 500);
          }}
          footer="pager"
          total={rows.length}
          page={page}
          onPageChange={setPage}
          selected={selected}
          onSelectionChange={setSelected}
          selectionActions={[
            {
              label: "Edit",
              icon: <Icon name="edit" />,
              onSelect: (chosen) => setNote(`Edit ${named(chosen)}`),
            },
            {
              label: "Delete",
              icon: <Icon name="trash" />,
              tone: "danger",
              onSelect: (chosen) => {
                setNote(`Delete ${named(chosen)}`);
                setSelected([]);
              },
            },
            {
              label: "Mark as checked",
              icon: <Icon name="check" />,
              onSelect: (chosen) => setNote(`Mark ${named(chosen)} as checked`),
            },
            {
              label: "Move to another region",
              onSelect: (chosen) => setNote(`Move ${named(chosen)}`),
            },
          ]}
        />
        <p role="status" style={{ margin: 0, color: "var(--muted-foreground)" }}>
          {note}
        </p>
      </div>
    );
  },
});

/**
 * With no search field, the strip says "No rows selected" where the count will be, so it's as tall
 * before a row is ticked as after, and no row moves. Here there's no View button either.
 */
export const SelectionWithoutSearch = meta.story({
  render: () => {
    const [selected, setSelected] = useState<string[]>([]);
    return (
      <DataTable
        label="Trail reports"
        columns={COLUMNS}
        rows={REPORTS}
        rowKey={(row) => row.id}
        {...WORDING}
        viewMenu={false}
        selected={selected}
        onSelectionChange={setSelected}
        selectionActions={[
          { label: "Edit", icon: <Icon name="edit" />, onSelect: () => {} },
          {
            label: "Delete",
            icon: <Icon name="trash" />,
            tone: "danger",
            onSelect: () => setSelected([]),
          },
        ]}
      />
    );
  },
});

/**
 * Delete asks first, with Cancel focused, then hides the rows and offers Undo in a toast; the rows go
 * for good only when the toast does. Tick rows and use Delete in the bar, or a row's ⋯. See the
 * guideline on table patterns.
 */
export const DeleteWithUndo = meta.story({
  name: "Delete with Undo",
  render: () => <TrailPatterns />,
});

/**
 * Edit opens one form, whatever the count: fields the rows share show their value, the others say
 * "Mixed", and only the fields you change are saved. Three rows start selected; a row's ⋯ edits just
 * that row.
 */
export const BulkEdit = meta.story({
  name: "Bulk edit",
  render: () => <TrailPatterns initialSelected={["p1", "p3", "p5"]} />,
});

/** Columns too wide to fit together, so the table scrolls sideways under its pinned columns. */
const WIDE_COLUMNS: DataTableColumn<Report>[] = COLUMNS.map((column, index) =>
  Object.assign({}, column, { width: index === 0 ? 200 : 180 }),
);

/**
 * View, at the strip's end, picks the row density and the columns to show. Drag a column's edge,
 * or focus it and use the arrow keys, to resize it; Enter or a double-click fits it to its content,
 * and View → Reset column widths puts them back. The checkboxes and the trail's name stay in view as
 * the table scrolls sideways. This table saves the choices in the browser under its `settingsKey`,
 * so they're still there after a reload; an app can keep them with the person's account instead,
 * through `view` and `onViewChange`.
 */
export const ViewAndSettings = meta.story({
  name: "View and saved settings",
  render: () => {
    const [note, setNote] = useState("No changes yet.");
    const [selected, setSelected] = useState<string[]>([]);
    return (
      <div
        style={{ display: "grid", gridTemplateColumns: "minmax(0, 1fr)", gap: "var(--space-3)" }}
      >
        <DataTable
          label="Trail reports"
          columns={WIDE_COLUMNS}
          rows={matching("", {}).slice(0, 8)}
          rowKey={(row) => row.id}
          {...WORDING}
          searchLabel="Search trails"
          selected={selected}
          onSelectionChange={setSelected}
          settingsKey="storybook-trail-reports"
          onViewChange={(view) =>
            setNote(
              `${view.density === "compact" ? "Compact" : "Comfortable"} rows, ${
                view.hidden?.length ?? 0
              } hidden, ${view.widths === undefined ? "default widths" : "widths set"}`,
            )
          }
        />
        <p role="status" style={{ margin: 0, color: "var(--muted-foreground)" }}>
          {note}
        </p>
      </div>
    );
  },
});

/**
 * A column with `wrap: true` wraps long text onto multiple lines instead of cutting it off with "…",
 * so notes and descriptions can be read in place. While any wrapped column is shown, the table's rows
 * align to the top, and single-line rows keep their normal height.
 */
export const WrappedText = meta.story({
  name: "Wrapped text",
  render: () => {
    const [selected, setSelected] = useState<string[]>([]);
    const notes: {
      id: string;
      trail: string;
      region: string;
      report: string;
      notes: string;
    }[] = [
      {
        id: "w1",
        trail: "Cedar Hollow Loop",
        region: "Foothills",
        report: "2026-12-14",
        notes: "Dry underfoot most of the way. Short boardwalk section near mile two.",
      },
      {
        id: "w2",
        trail: "Lantern Ridge",
        region: "North Ridge",
        report: "2026-12-11",
        notes:
          "Fallen cedar across the lower switchback, easy to step over for now. Upper meadow holds shallow puddles after Tuesday's rain, so waterproof boots are worth bringing. Full survey at https://example.org/trails/lantern-ridge/2026-12-11-report.",
      },
      {
        id: "w3",
        trail: "Otter Bend",
        region: "River Valley",
        report: "2026-12-02",
        notes: "Bridge repair finished.",
      },
      {
        id: "w4",
        trail: "Heron Marsh Boardwalk",
        region: "Lowlands",
        report: "2026-12-16",
        notes:
          "Frost on the railings before nine in the morning. Clear and flat once the sun reaches the marsh.",
      },
    ];
    const wrappedColumns: DataTableColumn<(typeof notes)[number]>[] = [
      { key: "trail", label: "Trail", width: 200 },
      { key: "region", label: "Region", type: "options", width: 140 },
      {
        key: "notes",
        label: "Notes",
        wrap: true,
        width: 300,
      },
      {
        key: "report",
        label: "Last report",
        type: "date",
        width: 130,
        cell: (row) => DATE.format(new Date(`${row.report}T12:00`)),
      },
    ];
    return (
      <div
        style={{ display: "grid", gridTemplateColumns: "minmax(0, 1fr)", gap: "var(--space-3)" }}
      >
        <DataTable
          label="Trail notes"
          columns={wrappedColumns}
          rows={notes}
          rowKey={(row) => row.id}
          {...WORDING}
          selected={selected}
          onSelectionChange={setSelected}
          rowActions={ACTIONS}
          stacked={{ primary: "trail", secondary: ["notes"], trailing: "report" }}
        />
      </div>
    );
  },
});
