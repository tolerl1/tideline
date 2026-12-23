import preview from "../../.storybook/preview.js";
import { ChartSample } from "../support/chart-sample.js";
import { cardPage } from "../support/surface.js";

const page = cardPage("100%");

const meta = preview.meta({
  title: "Guidelines/Charts",
  parameters: { layout: "fullscreen" },
});

/** The five chart colors in order, with a dashed gray line for last year. Made-up figures. */
export const SampleCharts = meta.story({
  render: () => (
    <div style={{ ...page, padding: "var(--space-3)" }}>
      <ChartSample />
    </div>
  ),
});
