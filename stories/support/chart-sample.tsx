// The sample charts on the Charts page: lines, stacked bars and a ring, drawn by hand from tokens. They're a
// sample of the colors and of docs/guidelines/charts.md, not a component. This is the one file in the catalog
// that may draw its own <svg> (D-501, test/catalog.test.ts).
import type { CSSProperties, ReactNode } from "react";
import { Card } from "../../src/index.js";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun"];
const DEVICES = ["Laptop", "Phone", "Tablet"];

/** The markers that tell the lines apart without their color, drawn around 0, 0. */
const MARKERS = {
  circle: "M-3.5 0a3.5 3.5 0 1 0 7 0a3.5 3.5 0 1 0 -7 0",
  square: "M-3 -3h6v6h-6z",
  up: "M0 -4L4 3H-4z",
  diamond: "M0 -4.5L4.5 0L0 4.5L-4.5 0z",
  down: "M0 4L4 -3H-4z",
} as const;

interface Kind {
  name: string;
  color: string;
  marker: keyof typeof MARKERS;
  /** Gigabytes at the end of each month. */
  months: number[];
  /** June's gigabytes on each device. They add up to June's figure. */
  devices: number[];
}

/** Made-up storage figures, in gigabytes, in the order of the chart colors. */
const KINDS: Kind[] = [
  {
    name: "Photos",
    color: "var(--chart-1)",
    marker: "circle",
    months: [24, 28, 31, 37, 41, 46],
    devices: [20, 16, 10],
  },
  {
    name: "Videos",
    color: "var(--chart-2)",
    marker: "square",
    months: [12, 17, 20, 27, 31, 38],
    devices: [16, 12, 10],
  },
  {
    name: "Documents",
    color: "var(--chart-3)",
    marker: "up",
    months: [20, 20, 21, 22, 22, 23],
    devices: [12, 5, 6],
  },
  {
    name: "Music",
    color: "var(--chart-4)",
    marker: "diamond",
    months: [14, 14, 14, 15, 15, 16],
    devices: [5, 6, 5],
  },
  {
    name: "Backups",
    color: "var(--chart-5)",
    marker: "down",
    months: [2, 3, 4, 6, 7, 9],
    devices: [2, 2, 5],
  },
];

/** Background data: dashed as well as gray. */
const LAST_YEAR = { name: "Last year", months: [16, 18, 20, 23, 27, 30] };

const sum = (values: readonly number[]): number => values.reduce((all, value) => all + value, 0);
const june = (kind: Kind): number => sum(kind.devices);
const TOTAL = sum(KINDS.map(june));

const muted = "var(--muted-foreground)";
const WIDTH = 240;

/** One drawing. At 390px it's no smaller than its own units, so its 12px text stays at least 12px. */
function Drawing({
  name,
  height,
  children,
}: {
  name: string;
  height: number;
  children: ReactNode;
}): ReactNode {
  return (
    <svg
      role="img"
      aria-label={name}
      viewBox={`0 0 ${WIDTH} ${height}`}
      fontSize={12}
      fontFamily="var(--font-sans)"
      fill="var(--foreground)"
      style={{
        display: "block",
        inlineSize: "100%",
        maxInlineSize: "22rem",
        marginInline: "auto",
        // High-contrast mode has too few colors for five series: keep these, on a card of their own (D-502).
        background: "var(--card)",
        forcedColorAdjust: "none",
      }}
    >
      {children}
    </svg>
  );
}

const cell: CSSProperties = {
  // Narrow at the sides, so six months fit a phone.
  padding: "var(--space-1) 2px",
  border: 0,
  borderBlockEnd: "1px solid var(--border)",
  background: "transparent",
  color: "var(--foreground)",
  fontSize: "var(--text-xs)",
  textAlign: "end",
};
const first: CSSProperties = { ...cell, textAlign: "start", fontWeight: "var(--weight-regular)" };

/** A chart's numbers as text, since screen readers can't read the drawing. */
function Numbers({
  label,
  columns,
  rows,
}: {
  label: string;
  columns: readonly string[];
  rows: ReadonlyArray<readonly [string, ReadonlyArray<number | string>]>;
}): ReactNode {
  return (
    <table
      aria-label={label}
      style={{
        inlineSize: "100%",
        margin: 0,
        marginBlockStart: "var(--space-4)",
        borderCollapse: "collapse",
        fontVariantNumeric: "tabular-nums",
      }}
    >
      <thead>
        <tr style={{ background: "transparent", border: 0 }}>
          <th scope="col" style={{ ...first, color: muted }}>
            Kind
          </th>
          {columns.map((column) => (
            <th
              key={column}
              scope="col"
              style={{ ...cell, color: muted, fontWeight: "var(--weight-medium)" }}
            >
              {column}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map(([name, values]) => (
          <tr key={name} style={{ background: "transparent", border: 0 }}>
            <th scope="row" style={first}>
              {name}
            </th>
            {values.map((value, index) => (
              <td key={columns[index]} style={cell}>
                {value}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** Where a month and an amount are in the line chart, and a line through a year's amounts. */
const x = (month: number): number => 22 + month * 28;
const y = (gigabytes: number): number => 172 - gigabytes * 3.2;
const path = (values: readonly number[]): string =>
  `M${values.map((value, month) => `${x(month)} ${y(value)}`).join("L")}`;

/** Five lines in order, each with its own marker, over a dashed gray one for last year. */
function Lines(): ReactNode {
  return (
    <Card title="Storage by month (GB)">
      <Drawing name="Line chart of storage by month, in gigabytes" height={196}>
        {[0, 25, 50].map((tick) => (
          <g key={tick}>
            <path d={`M22 ${y(tick)}H162`} stroke="var(--border)" />
            <text x={16} y={y(tick) + 4} textAnchor="end" fill={muted}>
              {tick}
            </text>
          </g>
        ))}
        {MONTHS.map((month, index) =>
          index % 2 === 0 ? (
            <text key={month} x={x(index)} y={190} textAnchor="middle" fill={muted}>
              {month}
            </text>
          ) : null,
        )}
        <g data-series={LAST_YEAR.name}>
          <path
            d={path(LAST_YEAR.months)}
            fill="none"
            stroke={muted}
            strokeWidth={2}
            strokeDasharray="5 4"
          />
          <text x={x(5) + 10} y={y(LAST_YEAR.months[5] ?? 0) + 4} fill={muted}>
            {LAST_YEAR.name}
          </text>
        </g>
        {KINDS.map(({ name, color, marker, months }) => (
          <g key={name} data-series={name}>
            <path d={path(months)} fill="none" stroke={color} strokeWidth={2} />
            {months.map((value, month) => (
              <path
                key={MONTHS[month]}
                data-marker={marker}
                d={MARKERS[marker]}
                transform={`translate(${x(month)} ${y(value)})`}
                fill={color}
                stroke="var(--card)"
              />
            ))}
            <text x={x(5) + 10} y={y(months[5] ?? 0) + 4}>
              {name}
            </text>
          </g>
        ))}
      </Drawing>
      <Numbers
        label="Storage by month, in gigabytes"
        columns={MONTHS}
        rows={[...KINDS, LAST_YEAR].map(({ name, months }) => [name, months] as const)}
      />
    </Card>
  );
}

/** One bar for each device, its kinds in order from the foot, named beside the last bar. */
function Bars(): ReactNode {
  const scale = 2.9;
  const foot = 172;
  return (
    <Card title="Storage by device (GB)">
      <Drawing name="Stacked bar chart of storage by device, in gigabytes" height={196}>
        {DEVICES.map((device, index) => (
          <text key={device} x={30 + index * 52} y={190} textAnchor="middle" fill={muted}>
            {device}
          </text>
        ))}
        {KINDS.map(({ name, color, devices }, kind) => (
          <g key={name} data-series={name}>
            {devices.map((value, device) => {
              const below = sum(KINDS.slice(0, kind).map((other) => other.devices[device] ?? 0));
              const top = foot - (below + value) * scale;
              return (
                <g key={DEVICES[device]}>
                  {/* The card shows through between the parts: a 2px gap. */}
                  <rect
                    data-part={DEVICES[device]}
                    x={14 + device * 52}
                    y={top}
                    width={32}
                    height={value * scale - 2}
                    fill={color}
                  />
                  {device === DEVICES.length - 1 ? (
                    <text x={156} y={top + (value * scale) / 2 + 3}>
                      {name}
                    </text>
                  ) : null}
                </g>
              );
            })}
          </g>
        ))}
        <path d={`M6 ${foot}H154`} stroke="var(--border)" />
      </Drawing>
      <Numbers
        label="Storage by device, in gigabytes"
        columns={DEVICES}
        rows={KINDS.map(({ name, devices }) => [name, devices] as const)}
      />
    </Card>
  );
}

const share = (kind: Kind): string => `${Math.round((100 * june(kind)) / TOTAL)}%`;

/** A ring of June's shares, in order from the top, each named beside its slice. */
function Ring(): ReactNode {
  const [cx, cy] = [WIDTH / 2, 98];
  const at = (part: number, radius: number): [number, number] => {
    const angle = 2 * Math.PI * part;
    return [cx + radius * Math.sin(angle), cy - radius * Math.cos(angle)];
  };
  return (
    <Card title="Storage by kind">
      <Drawing name="Ring chart of storage by kind" height={196}>
        {KINDS.map((kind, index) => {
          const start = sum(KINDS.slice(0, index).map(june)) / TOTAL;
          const end = start + june(kind) / TOTAL;
          const middle = (start + end) / 2;
          const large = end - start > 0.5 ? 1 : 0;
          const [labelX, labelY] = at(middle, 52);
          const side = Math.sin(2 * Math.PI * middle);
          const above = Math.cos(2 * Math.PI * middle) > 0;
          const anchor = Math.abs(side) < 0.25 ? "middle" : side > 0 ? "start" : "end";
          // Both lines of a label over or under the ring stay clear of it.
          const shift = anchor === "middle" ? (above ? -16 : 11) : -2;
          return (
            <g key={kind.name} data-series={kind.name}>
              {/* The outline is the gap between slices. */}
              <path
                data-part={kind.name}
                d={`M${at(start, 44).join(" ")}A44 44 0 ${large} 1 ${at(end, 44).join(" ")}L${at(end, 27).join(" ")}A27 27 0 ${large} 0 ${at(start, 27).join(" ")}Z`}
                fill={kind.color}
                stroke="var(--card)"
                strokeWidth={2}
              />
              <text x={labelX} y={labelY + shift} textAnchor={anchor}>
                {kind.name}
                <tspan x={labelX} dy={14} fill={muted}>
                  {share(kind)}
                </tspan>
              </text>
            </g>
          );
        })}
        <text x={cx} y={cy + 4} textAnchor="middle" fontWeight={600}>
          {TOTAL} GB
        </text>
      </Drawing>
      <Numbers
        label="Storage by kind in June"
        columns={["Gigabytes", "Share"]}
        rows={KINDS.map((kind) => [kind.name, [june(kind), share(kind)]] as const)}
      />
    </Card>
  );
}

/** The three sample charts, side by side where there's room. */
export function ChartSample(): ReactNode {
  return (
    <div
      style={{
        display: "grid",
        gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 17.5rem), 1fr))",
        alignItems: "start",
        gap: "var(--space-4)",
      }}
    >
      <Lines />
      <Bars />
      <Ring />
    </div>
  );
}
