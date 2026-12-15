// Which browser the tests run in. One run uses one engine: starting several at once can use up a
// development container's CPU and memory, so there's no setting for that (D-124).

/** `iphone` is WebKit with Playwright's iPhone emulation. */
export const ENGINES = ["chromium", "webkit", "iphone"] as const;

/** A browser setup the tests can run in. */
export type Engine = (typeof ENGINES)[number];

/** The most test workers, whatever the CPU count. */
export const MAX_WORKERS = 4;

/**
 * Reads the engine from `TIDELINE_BROWSER`.
 *
 * @param value - The variable's value.
 * @returns The engine: Chromium unless set.
 * @throws If it isn't a known engine.
 */
export function chosenEngine(value = process.env["TIDELINE_BROWSER"]): Engine {
  if (value === undefined || value === "") {
    return "chromium";
  }
  const engine = ENGINES.find((known) => known === value);
  if (engine === undefined) {
    throw new Error(`TIDELINE_BROWSER is "${value}". Use one of: ${ENGINES.join(", ")}.`);
  }
  return engine;
}
