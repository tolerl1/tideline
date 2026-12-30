// Input's picker fields (date, time, date and time, month) in a real browser: the words and icon an
// iPhone shows, the empty state, and the layout of the iPhone-only rules. No engine here is an iPhone,
// so those rules are applied by hand (test/iphone-rules.ts): what a real iPhone draws stays unproven.
import "../../tokens.css";
import "../../components.css";
import { Profiler, useRef, useState } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { cdp, page, userEvent } from "vitest/browser";
import { render } from "vitest-browser-react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { contrast } from "../../../test/color.js";
import { isChromium } from "../../../test/emulate.js";
import { findIn } from "../../../test/find.js";
import { setForcedColors } from "../../../test/forced-colors.js";
import {
  forceIphoneRules,
  imitateReset,
  iphoneRulesIn,
  pretendIphone,
} from "../../../test/iphone-rules.js";
import { composite, paint, paintedBackground, sequentially } from "../../../test/states.js";
import { PALETTES, THEMES } from "../../tokens/palettes.js";
import { Field } from "./Field.js";
import fieldCss from "./field.css?raw";
import { Input } from "./Input.js";
import { InputButton } from "./InputButton.js";
import { Select } from "./Select.js";

const root = document.documentElement;
const PICKERS = [
  ["date", "Choose a date", "calendar", "2027-01-05"],
  ["time", "Choose a time", "clock", "09:30"],
  ["datetime-local", "Choose a date and time", "calendar", "2027-01-05T09:30"],
  ["month", "Choose a month", "calendar", "2027-01"],
] as const;

let unforce: (() => void) | undefined;

/** Applies the iPhone-only rules until the test ends. */
function asIphone(): void {
  unforce = forceIphoneRules(fieldCss);
}

beforeEach(async () => {
  await page.viewport(1280, 800);
});

afterEach(() => {
  unforce?.();
  unforce = undefined;
  root.removeAttribute("data-palette");
  root.removeAttribute("data-theme");
  root.removeAttribute("dir");
});

const inputIn = (within: ParentNode): HTMLInputElement => {
  const input = findIn("input", within);
  if (!(input instanceof HTMLInputElement)) {
    throw new Error("not an input");
  }
  return input;
};
const wrapperOf = (input: HTMLInputElement): HTMLElement => {
  const wrapper = input.parentElement;
  if (wrapper === null || !wrapper.matches("[data-picker]")) {
    throw new Error("the field has no picker wrapper");
  }
  return wrapper;
};
const isEmpty = (input: HTMLInputElement): boolean => wrapperOf(input).matches("[data-empty]");
const wordsOf = (input: HTMLInputElement): HTMLElement =>
  findIn(".tl-input__placeholder", wrapperOf(input));
const iconOf = (input: HTMLInputElement): HTMLElement =>
  findIn(".tl-input__picker-icon", wrapperOf(input));
const displayed = (element: Element): boolean => getComputedStyle(element).display !== "none";
const box = (element: Element): number[] => {
  const { x, y, width, height } = element.getBoundingClientRect();
  return [x, y, width, height].map((value) => Math.round(value * 100) / 100);
};

/** The icon's shape, to tell a calendar from a clock. */
const drawn = (icon: Element): string => icon.innerHTML;

interface AxNode {
  ignored: boolean;
  role?: { value?: string };
  name?: { value?: string };
  description?: { value?: string };
  value?: { value?: string };
}

/** What the browser hands screen readers for the part with id "picker-fields". Chromium only. */
async function readTree(): Promise<AxNode[]> {
  const { result } = await cdp().send("Runtime.evaluate", {
    expression: `[document, ...[...document.querySelectorAll("iframe")].map((frame) => frame.contentDocument)]
      .map((page) => page?.getElementById("picker-fields")).find(Boolean)`,
  });
  if (result.objectId === undefined) {
    throw new Error("the fields aren't in the page or its frames");
  }
  const { nodes } = (await cdp().send("Accessibility.queryAXTree", {
    objectId: result.objectId,
  })) as { nodes: AxNode[] };
  return nodes.filter((node) => !node.ignored);
}

describe("a picker field's markup and words", () => {
  it.each(PICKERS)(
    "%s: wraps the field with hidden words (%s) and its icon",
    async (type, words, icon) => {
      const { container } = await render(
        <>
          <Field label="When">
            <Input type={type} />
          </Field>
          <Input type="search" aria-label="Pattern" icon={icon} />
        </>,
      );
      const input = inputIn(container);
      const wrapper = wrapperOf(input);
      expect(wrapper.tagName).toBe("SPAN");
      expect(wrapper.dataset["picker"]).toBe(type);
      expect([...wrapper.children].map((child) => child.tagName.toLowerCase())).toEqual([
        "input",
        "span",
        "svg",
      ]);
      expect(wordsOf(input).textContent).toBe(words);
      expect(wordsOf(input).getAttribute("aria-hidden")).toBe("true");
      expect(iconOf(input).getAttribute("aria-hidden")).toBe("true");
      // The same shape as the named icon drawn at a search field's start.
      expect(drawn(iconOf(input))).toBe(drawn(findIn(".tl-input__icon", container)));
      expect(input.hasAttribute("placeholder")).toBe(false);
    },
  );

  it("takes its words from placeholder, shows none for an empty one, and never sets the attribute", async () => {
    const { container } = await render(
      <>
        <Input type="date" aria-label="Start" placeholder="Pick a start day" />
        <Input type="date" aria-label="End" placeholder="" />
      </>,
    );
    const [start, end] = [...container.querySelectorAll("input")];
    if (start === undefined || end === undefined) {
      throw new Error("no fields");
    }
    expect(wordsOf(start).textContent).toBe("Pick a start day");
    expect(start.hasAttribute("placeholder")).toBe(false);
    expect(wrapperOf(end).querySelector(".tl-input__placeholder")).toBeNull();
    expect(end.hasAttribute("placeholder")).toBe(false);
    // The icon stays without the words.
    expect(iconOf(end)).toBeInstanceOf(SVGElement);
  });

  it.each(["text", "search", "email", "number", "week"])(
    "leaves a %s field's markup as it was",
    async (type) => {
      const { container } = await render(
        <div>
          <Input type={type} aria-label="Plain" placeholder="Example" className="mine" />
          <Input type={type} aria-label="With icon" icon="search" placeholder="Example" />
        </div>,
      );
      const [plain, group] = [...findIn("div", container).children];
      expect(plain?.outerHTML).toBe(
        `<input aria-label="Plain" placeholder="Example" class="tl-control tl-input mine" type="${type}">`,
      );
      expect(group?.className).toBe("tl-input-group");
      expect(group?.getAttributeNames().toSorted()).toEqual(["class", "data-icon"]);
      expect([...(group?.children ?? [])].map((child) => child.tagName.toLowerCase())).toEqual([
        "svg",
        "input",
      ]);
      expect(group?.querySelector("input")?.getAttribute("placeholder")).toBe("Example");
    },
  );

  // Only Chromium lets a test read the accessibility tree.
  it.skipIf(!isChromium)(
    "keeps the words and the icon out of the accessibility tree, forced on or not",
    async () => {
      const { container } = await render(
        <>
          <Field label="Due" hint="Any day this year.">
            <Input type="date" />
          </Field>
          <Input type="time" aria-label="Starts" placeholder="Pick a start" />
        </>,
      );
      container.id = "picker-fields";
      await sequentially([false, true], async (forced) => {
        if (forced) {
          asIphone();
        }
        const nodes = await readTree();
        const said = JSON.stringify(nodes);
        expect(said).toContain('"Due"');
        expect(said).toContain('"Starts"');
        expect(said).toContain("Any day this year.");
        expect(said).not.toContain("Choose a");
        expect(said).not.toContain("Pick a start");
        expect(nodes.filter((node) => ["image", "img"].includes(node.role?.value ?? ""))).toEqual(
          [],
        );
      });
    },
  );

  it("keeps className, ref, a start icon and an end button working", async () => {
    const onFilter = vi.fn<() => void>();
    let seen: HTMLInputElement | null = null;
    function Fields(): React.ReactNode {
      const ref = useRef<HTMLInputElement>(null);
      return (
        <div
          ref={() => {
            seen = ref.current;
          }}
        >
          <Input ref={ref} type="date" aria-label="Alone" className="mine" />
          <Input type="date" aria-label="With icon" className="mine" icon="search" />
          <Input
            type="date"
            aria-label="With button"
            className="mine"
            end={<InputButton icon="filter" label="Filter" onClick={onFilter} />}
          />
        </div>
      );
    }
    const { container } = await render(<Fields />);
    const [alone, withIcon, withButton] = [...container.querySelectorAll("input")];
    if (alone === undefined || withIcon === undefined || withButton === undefined) {
      throw new Error("no fields");
    }
    expect(seen).toBe(alone);
    for (const input of [alone, withIcon, withButton]) {
      expect(input.className).toBe("tl-control tl-input mine");
    }
    expect(wrapperOf(alone).className).toBe("tl-input-picker");
    expect(wrapperOf(withIcon).className).toBe("tl-input-group");
    expect(wrapperOf(withIcon).querySelector(".tl-input__icon")).not.toBeNull();
    expect(iconOf(withIcon)).toBeInstanceOf(SVGElement);
    // The end belongs to the app's button: no picker icon beside it.
    expect(wrapperOf(withButton).querySelector(".tl-input__picker-icon")).toBeNull();
    expect(wordsOf(withButton).textContent).toBe("Choose a date");
    asIphone();
    await userEvent.click(page.getByRole("button", { name: "Filter" }));
    expect(onFilter).toHaveBeenCalledTimes(1);
    // The words start after the start icon, and stop before the button.
    const start = findIn(".tl-input__icon", wrapperOf(withIcon)).getBoundingClientRect();
    const words = wordsOf(withIcon);
    const text =
      words.getBoundingClientRect().left + parseFloat(getComputedStyle(words).paddingLeft);
    expect(text).toBeGreaterThanOrEqual(start.right);
    const button = findIn(".tl-input__end", wrapperOf(withButton)).getBoundingClientRect();
    const until = wordsOf(withButton);
    expect(
      until.getBoundingClientRect().right - parseFloat(getComputedStyle(until).paddingRight),
    ).toBeLessThanOrEqual(button.left);
  });
});

/** A field the app sets and clears. */
function SetAndClear(): React.ReactNode {
  const [value, setValue] = useState("");
  return (
    <>
      <Input type="date" aria-label="Due" value={value} onChange={() => {}} />
      <button type="button" onClick={() => setValue("2027-01-05")}>
        Set
      </button>
      <button type="button" onClick={() => setValue("")}>
        Clear
      </button>
    </>
  );
}

/** Fields with a value, a default value, neither, and a default that isn't a date. */
function FirstDraws({ round }: { round: number }): React.ReactNode {
  return (
    <div key={round}>
      <Input type="date" aria-label="Controlled" value="2027-01-05" onChange={() => {}} />
      <Input type="date" aria-label="Default" defaultValue="2027-01-05" />
      <Input type="date" aria-label="Neither" />
      {/* Not a date: the field stays empty, whatever the app passed. */}
      <Input type="date" aria-label="Not a date" defaultValue="soon" />
    </div>
  );
}

/** A field in a form that gains an icon and a button, then loses them. */
function Growing(): React.ReactNode {
  const [more, setMore] = useState(false);
  return (
    <form>
      <Input
        type="date"
        aria-label="Due"
        defaultValue="2027-01-05"
        {...(more
          ? { icon: "search" as const, end: <InputButton icon="close" label="Clear" /> }
          : {})}
      />
      <button type="button" onClick={() => setMore((now) => !now)}>
        More
      </button>
      <button type="reset">Reset</button>
    </form>
  );
}

describe("a picker field's empty state", () => {
  it("follows a value that's typed or picked, and cleared", async () => {
    const { container } = await render(<Input type="date" aria-label="Due" />);
    const input = inputIn(container);
    expect(isEmpty(input)).toBe(true);
    await userEvent.fill(input, "2027-01-05");
    await expect.poll(() => isEmpty(input)).toBe(false);
    await userEvent.fill(input, "");
    await expect.poll(() => isEmpty(input)).toBe(true);
  });

  it("follows the app's own value, set and cleared", async () => {
    const { container } = await render(<SetAndClear />);
    const input = inputIn(container);
    expect(isEmpty(input)).toBe(true);
    await userEvent.click(page.getByRole("button", { name: "Set" }));
    await expect.poll(() => [input.value, isEmpty(input)]).toEqual(["2027-01-05", false]);
    await userEvent.click(page.getByRole("button", { name: "Clear" }));
    await expect.poll(() => [input.value, isEmpty(input)]).toEqual(["", true]);
  });

  it("keeps a date typed into a field the app controls, and hides the words in the same draw", async () => {
    const draws: Array<[value: string, empty: boolean]> = [];
    function Controlled(): React.ReactNode {
      const [value, setValue] = useState("");
      const ref = useRef<HTMLInputElement>(null);
      return (
        <div
          ref={() => {
            if (ref.current !== null) {
              draws.push([ref.current.value, isEmpty(ref.current)]);
            }
          }}
        >
          <Input
            ref={ref}
            type="date"
            aria-label="Due"
            value={value}
            onChange={(event) => setValue(event.target.value)}
          />
          <output>{value}</output>
        </div>
      );
    }
    const { container } = await render(<Controlled />);
    const input = inputIn(container);
    await userEvent.fill(input, "2027-01-05");
    await expect.poll(() => findIn("output", container).textContent).toBe("2027-01-05");
    await expect.poll(() => [input.value, isEmpty(input)]).toEqual(["2027-01-05", false]);
    // No draw showed the date under its words, or put the old value back.
    expect(draws.filter(([value, empty]) => (value === "") !== empty)).toEqual([]);
    await userEvent.fill(input, "");
    await expect.poll(() => [input.value, isEmpty(input)]).toEqual(["", true]);
  });

  it("is right from the first draw with a value or a default value, and after a remount", async () => {
    const screen = await render(<FirstDraws round={1} />);
    const states = (): boolean[] =>
      [...screen.container.querySelectorAll("input")].map((input) => isEmpty(input));
    expect(states()).toEqual([false, false, true, true]);
    const first = inputIn(screen.container);
    await userEvent.fill(findIn('[aria-label="Neither"]', screen.container), "2027-02-01");
    await expect.poll(states).toEqual([false, false, false, true]);
    await screen.rerender(<FirstDraws round={2} />);
    expect(inputIn(screen.container)).not.toBe(first);
    await expect.poll(states).toEqual([false, false, true, true]);
  });

  it("follows the form's reset, back to the default value or to empty", async () => {
    const { container } = await render(
      <form>
        <Input type="date" aria-label="Starts" defaultValue="2027-01-05" />
        <Input type="date" aria-label="Ends" />
        <button type="reset">Reset</button>
      </form>,
    );
    const [starts, ends] = [...container.querySelectorAll("input")];
    if (starts === undefined || ends === undefined) {
      throw new Error("no fields");
    }
    await userEvent.fill(starts, "");
    await userEvent.fill(ends, "2027-03-01");
    await expect.poll(() => [isEmpty(starts), isEmpty(ends)]).toEqual([true, false]);
    await userEvent.click(page.getByRole("button", { name: "Reset" }));
    await expect.poll(() => [starts.value, ends.value]).toEqual(["2027-01-05", ""]);
    await expect.poll(() => [isEmpty(starts), isEmpty(ends)]).toEqual([false, true]);
  });

  it("follows a reset the app keeps from the rest of the page", async () => {
    const { container } = await render(
      <form>
        <Input type="date" aria-label="Ends" />
        <button type="reset">Reset</button>
      </form>,
    );
    findIn("form", container).addEventListener("reset", (event) => event.stopPropagation());
    const ends = inputIn(container);
    await userEvent.fill(ends, "2027-03-01");
    await expect.poll(() => isEmpty(ends)).toBe(false);
    await userEvent.click(page.getByRole("button", { name: "Reset" }));
    await expect.poll(() => isEmpty(ends)).toBe(true);
  });

  it("keeps the field, its focus and its form's reset when a button or an icon arrives", async () => {
    const { container } = await render(<Growing />);
    const input = inputIn(container);
    const more = [...container.querySelectorAll("button")].find(
      (button) => button.textContent === "More",
    );
    await sequentially([true, false], async (group) => {
      input.focus();
      // Not a real click, which would take focus to the button.
      more?.dispatchEvent(new MouseEvent("click", { bubbles: true }));
      await expect
        .poll(() => wrapperOf(inputIn(container)).className)
        .toBe(group ? "tl-input-group" : "tl-input-picker");
      // The same field, still focused: not one drawn afresh.
      expect(inputIn(container)).toBe(input);
      expect(document.activeElement).toBe(input);
      await userEvent.fill(input, "");
      await expect.poll(() => isEmpty(input)).toBe(true);
      await userEvent.click(page.getByRole("button", { name: "Reset" }));
      await expect.poll(() => [input.value, isEmpty(input)]).toEqual(["2027-01-05", false]);
    });
  });

  it("looks again when the app refuses a value, so the words match what the field holds", async () => {
    const onChange = vi.fn<() => void>();
    const { container } = await render(
      <>
        <Input type="date" aria-label="Kept empty" value="" onChange={onChange} />
        <Input type="date" aria-label="Kept filled" value="2027-01-05" onChange={onChange} />
      </>,
    );
    const [empty, filled] = [...container.querySelectorAll("input")];
    if (empty === undefined || filled === undefined) {
      throw new Error("no fields");
    }
    await userEvent.fill(empty, "2027-02-01");
    await userEvent.fill(filled, "");
    await expect.poll(() => onChange.mock.calls.length).toBeGreaterThanOrEqual(2);
    // React has put both values back, with no draw of the app's.
    await expect.poll(() => [empty.value, filled.value]).toEqual(["", "2027-01-05"]);
    await expect.poll(() => [isEmpty(empty), isEmpty(filled)]).toEqual([true, false]);
  });
});

/** The same field as `Input` drew it before it had a wrapper. */
function Before({
  className,
  style,
}: {
  className?: string;
  style?: React.CSSProperties;
}): React.ReactNode {
  return (
    <input
      type="date"
      aria-label="Due"
      className={`tl-control tl-input${className === undefined ? "" : ` ${className}`}`}
      style={style}
    />
  );
}

const PLACES: Array<
  [name: string, around: (field: React.ReactNode) => React.ReactNode, style?: React.CSSProperties]
> = [
  ["in a Field", (field) => <Field label="Due">{field}</Field>],
  [
    "in a wide settings row",
    (field) => (
      <div style={{ inlineSize: 600 }}>
        <Field label="Due" hint="When it's due." orientation="horizontal">
          {field}
        </Field>
      </div>
    ),
  ],
  [
    "in a narrow settings row",
    (field) => (
      <div style={{ inlineSize: 300 }}>
        <Field label="Due" hint="When it's due." orientation="horizontal">
          {field}
        </Field>
      </div>
    ),
  ],
  ["alone", (field) => <div>{field}</div>],
  ["between words", (field) => <p>Due {field} at the latest</p>],
  [
    "as a growing flex item with a margin",
    (field) => <div style={{ display: "flex", gap: 8 }}>{field}</div>,
    { flex: 1, margin: 12 },
  ],
  [
    "as a grid item",
    (field) => (
      <div style={{ display: "grid", gridTemplateColumns: "1fr 2fr", gap: 8 }}>
        <span>Due</span>
        {field}
      </div>
    ),
  ],
  ["with a width of its own", (field) => <div>{field}</div>, { inlineSize: "10rem" }],
  ["with a full width", (field) => <div>{field}</div>, { inlineSize: "100%" }],
];

/** Another value of each picker type. */
const OTHER = {
  date: "2027-02-14",
  time: "17:45",
  "datetime-local": "2027-02-14T17:45",
  month: "2027-02",
} as const;

type Heard = (value: string) => void;

/** A picker field the app controls, which can refuse what's typed, beside a button that draws again. */
function Kept({
  type = "date",
  start = "2027-01-05",
  heard,
  refuse = false,
}: {
  type?: string;
  start?: string;
  heard?: Heard;
  refuse?: boolean;
}): React.ReactNode {
  const [value, setValue] = useState(start);
  const [draws, setDraws] = useState(1);
  return (
    <>
      <Input
        type={type}
        aria-label="Due"
        value={value}
        onChange={(event) => {
          heard?.(event.target.value);
          if (!refuse) {
            setValue(event.target.value);
          }
        }}
      />
      <button type="button" onClick={() => setDraws(draws + 1)}>
        Draw again
      </button>
      <button type="button" onClick={() => setValue(OTHER.date)}>
        Another day
      </button>
      <output>{draws}</output>
    </>
  );
}

/** A form with a field the app controls and one it doesn't, whose reset the app may answer. */
function Resettable({ heard, onResetTo }: { heard: Heard; onResetTo?: string }): React.ReactNode {
  const [value, setValue] = useState("2027-01-05");
  return (
    <form onReset={onResetTo === undefined ? undefined : () => setValue(onResetTo)}>
      <Input
        type="date"
        aria-label="Due"
        value={value}
        onChange={(event) => {
          heard(event.target.value);
          setValue(event.target.value);
        }}
      />
      <Input type="date" aria-label="Starts" defaultValue="2027-03-01" />
      <button type="reset">Reset</button>
    </form>
  );
}

/** Presses a button without a real click, which would take focus to it. */
const pressIn = (within: ParentNode, name: string): void => {
  const button = [...within.querySelectorAll("button")].find((each) => each.textContent === name);
  if (button === undefined) {
    throw new Error(`no ${name} button`);
  }
  button.dispatchEvent(new MouseEvent("click", { bubbles: true }));
};

/**
 * Counts the times a field's `value` attribute held something and lost it: each is one write, by
 * React, that the field emptied again.
 */
function emptyings(input: HTMLInputElement): { count: () => number; stop: () => void } {
  let count = 0;
  const observer = new MutationObserver((records) => {
    count += records.filter((record) => (record.oldValue ?? "") !== "").length;
  });
  observer.observe(input, {
    attributes: true,
    attributeFilter: ["value"],
    attributeOldValue: true,
  });
  return { count: () => count + 0, stop: () => observer.disconnect() };
}

describe("the Reset button of an iPhone's picker (D-547 to D-552)", () => {
  let real: (() => void) | undefined;
  /** Answers as an iPhone does until the test ends. */
  const iphoneOn = (): void => {
    real = pretendIphone();
  };
  afterEach(() => {
    real?.();
    real = undefined;
    vi.restoreAllMocks();
  });

  it("no engine here is an iPhone, so the tests say they are one", () => {
    expect(CSS.supports("-webkit-touch-callout", "none")).toBe(false);
    iphoneOn();
    expect(CSS.supports("-webkit-touch-callout", "none")).toBe(true);
    expect(CSS.supports("display", "grid")).toBe(true);
    expect(CSS.supports("display", "no-such-value")).toBe(false);
  });

  it.for(PICKERS)(
    "on an iPhone a controlled %s field's value attribute is empty, and nothing else changes",
    async ([type, , , sample]) => {
      iphoneOn();
      const before = document.createElement("button");
      document.body.append(before);
      before.focus();
      const heard = vi.fn<Heard>();
      const { container } = await render(<Kept type={type} start={sample} heard={heard} />);
      const input = inputIn(container);
      await expect.poll(() => input.getAttribute("value")).toBe("");
      expect(input.defaultValue).toBe("");
      expect(input.value).toBe(sample);
      expect(isEmpty(input)).toBe(false);
      expect(heard).not.toHaveBeenCalled();
      expect(document.activeElement).toBe(before);
      before.remove();
    },
  );

  it.for(PICKERS)(
    "Reset empties a controlled %s field on an iPhone, and a new value still goes in",
    async ([type, , , sample]) => {
      iphoneOn();
      const heard = vi.fn<Heard>();
      const { container } = await render(<Kept type={type} start={sample} heard={heard} />);
      const input = inputIn(container);
      await expect.poll(() => input.getAttribute("value")).toBe("");
      imitateReset(input);
      await expect.poll(() => [input.value, isEmpty(input)]).toEqual(["", true]);
      expect(heard.mock.calls).toEqual([[""]]);
      await userEvent.fill(input, OTHER[type]);
      await expect.poll(() => heard.mock.lastCall).toEqual([OTHER[type]]);
      await expect
        .poll(() => [input.value, isEmpty(input), input.getAttribute("value")])
        .toEqual([OTHER[type], false, ""]);
      // And Reset works again on the new value.
      imitateReset(input);
      await expect.poll(() => [input.value, isEmpty(input)]).toEqual(["", true]);
    },
  );

  it("Reset does nothing to a controlled field in a browser that keeps the attribute: the bug", async () => {
    const heard = vi.fn<Heard>();
    const { container } = await render(<Kept heard={heard} />);
    const input = inputIn(container);
    expect(input.getAttribute("value")).toBe("2027-01-05");
    imitateReset(input);
    await new Promise((done) => setTimeout(done, 50));
    expect([input.value, isEmpty(input)]).toEqual(["2027-01-05", false]);
    expect(heard).not.toHaveBeenCalled();
  });

  it("empties the attribute again each time React writes it: a new value, a draw, a refused value", async () => {
    iphoneOn();
    const screen = await render(<Kept />);
    const input = inputIn(screen.container);
    await expect.poll(() => input.getAttribute("value")).toBe("");
    const seen = emptyings(input);
    // The app's own new value.
    pressIn(screen.container, "Another day");
    await expect.poll(() => input.value).toBe(OTHER.date);
    await expect.poll(() => seen.count()).toBe(1);
    expect(input.getAttribute("value")).toBe("");
    // A draw with the same value.
    pressIn(screen.container, "Draw again");
    await expect.poll(() => findIn("output", screen.container).textContent).toBe("2");
    await expect.poll(() => seen.count()).toBe(2);
    expect([input.value, input.getAttribute("value")]).toEqual([OTHER.date, ""]);
    seen.stop();
    await screen.unmount();

    // A value the app refuses: React puts the old one back, attribute and all, with no draw.
    const heard = vi.fn<Heard>();
    const refusing = await render(<Kept refuse heard={heard} />);
    const kept = inputIn(refusing.container);
    await expect.poll(() => kept.getAttribute("value")).toBe("");
    const again = emptyings(kept);
    await userEvent.fill(kept, OTHER.date);
    await expect.poll(() => heard.mock.calls).toEqual([[OTHER.date]]);
    await expect.poll(() => again.count()).toBeGreaterThan(0);
    expect([kept.value, kept.getAttribute("value")]).toEqual(["2027-01-05", ""]);
    expect(findIn("output", refusing.container).textContent).toBe("1");
    // So Reset still empties it, as far as the app allows: the app hears the empty value.
    imitateReset(kept);
    await expect.poll(() => heard.mock.lastCall).toEqual([""]);
    again.stop();
  });

  it("emptying the attribute keeps the field's focus and value, and tells the app nothing", async () => {
    iphoneOn();
    const heard = vi.fn<Heard>();
    const { container } = await render(<Kept heard={heard} />);
    const input = inputIn(container);
    await expect.poll(() => input.getAttribute("value")).toBe("");
    input.focus();
    const seen = emptyings(input);
    pressIn(container, "Draw again");
    await expect.poll(() => seen.count()).toBe(1);
    expect(document.activeElement).toBe(input);
    expect(input.value).toBe("2027-01-05");
    expect(heard).not.toHaveBeenCalled();
    seen.stop();
  });

  // Only Chromium opens its calendar for a test and says so (`:open`).
  it.runIf(isChromium)("emptying the attribute leaves the browser's calendar open", async () => {
    iphoneOn();
    const { container } = await render(<Kept />);
    const input = inputIn(container);
    await expect.poll(() => input.getAttribute("value")).toBe("");
    const at = input.getBoundingClientRect();
    await userEvent.click(input, { position: { x: at.width - 18, y: at.height / 2 } });
    await expect.poll(() => input.matches(":open")).toBe(true);
    const seen = emptyings(input);
    pressIn(container, "Draw again");
    await expect.poll(() => seen.count()).toBe(1);
    await new Promise((done) => setTimeout(done, 100));
    expect(input.matches(":open")).toBe(true);
    expect(input.value).toBe("2027-01-05");
    seen.stop();
    await userEvent.keyboard("{Escape}");
    await expect.poll(() => input.matches(":open")).toBe(false);
  });

  it("off iPhone the attribute follows the value as before, for every picker type", async () => {
    const { container } = await render(
      <>
        {PICKERS.map(([type, , , sample]) => (
          <Kept key={type} type={type} start={sample} />
        ))}
      </>,
    );
    await new Promise((done) => setTimeout(done, 50));
    expect(
      [...container.querySelectorAll("input")].map((input) => input.getAttribute("value")),
    ).toEqual(PICKERS.map(([, , , sample]) => sample));
  });

  it("on an iPhone a default value and other types keep their attribute, and Reset goes back to the default", async () => {
    iphoneOn();
    const { container } = await render(
      <>
        <Input type="date" aria-label="Starts" defaultValue="2027-03-01" />
        <Input type="text" aria-label="Name" value="Cedar" onChange={() => {}} />
        <Input type="number" aria-label="Count" value="12" onChange={() => {}} />
      </>,
    );
    const [starts, name, count] = [...container.querySelectorAll("input")];
    if (starts === undefined || name === undefined || count === undefined) {
      throw new Error("no fields");
    }
    await new Promise((done) => setTimeout(done, 50));
    expect([starts, name, count].map((input) => input.getAttribute("value"))).toEqual([
      "2027-03-01",
      "Cedar",
      "12",
    ]);
    await userEvent.fill(starts, OTHER.date);
    await expect.poll(() => starts.value).toBe(OTHER.date);
    imitateReset(starts);
    await expect.poll(() => [starts.value, isEmpty(starts)]).toEqual(["2027-03-01", false]);
  });

  describe.for([
    ["on an iPhone", true],
    ["off iPhone", false],
  ] as const)("a form's reset %s", ([, iphone]) => {
    /** The fields, and every value the controlled one shows from the reset on. */
    async function inForm(onResetTo?: string): Promise<{
      due: HTMLInputElement;
      starts: HTMLInputElement;
      heard: ReturnType<typeof vi.fn<Heard>>;
      shown: string[];
    }> {
      if (iphone) {
        iphoneOn();
      }
      const heard = vi.fn<Heard>();
      const { container } = await render(
        onResetTo === undefined ? (
          <Resettable heard={heard} />
        ) : (
          <Resettable heard={heard} onResetTo={onResetTo} />
        ),
      );
      const [due, starts] = [...container.querySelectorAll("input")];
      if (due === undefined || starts === undefined) {
        throw new Error("no fields");
      }
      await expect.poll(() => due.getAttribute("value")).toBe(iphone ? "" : "2027-01-05");
      await userEvent.fill(starts, OTHER.date);
      const shown: string[] = [];
      // After the form's own listeners, the browser resets its fields: read them just after, in the
      // first task and in each frame for a while.
      findIn("form", container).addEventListener("reset", () => {
        setTimeout(() => shown.push(due.value));
        let frames = 0;
        const frame = (): void => {
          shown.push(due.value);
          frames += 1;
          if (frames < 10) {
            requestAnimationFrame(frame);
          }
        };
        requestAnimationFrame(frame);
      });
      return { due, starts, heard, shown };
    }

    it("by a press on a reset button, keeps the app's value in the controlled field", async () => {
      const { due, starts, heard, shown } = await inForm();
      await userEvent.click(page.getByRole("button", { name: "Reset" }));
      await expect.poll(() => starts.value).toBe("2027-03-01");
      await expect.poll(() => shown.length).toBe(11);
      expect(new Set(shown)).toEqual(new Set(["2027-01-05"]));
      expect([due.value, isEmpty(due), isEmpty(starts)]).toEqual(["2027-01-05", false, false]);
      expect(due.getAttribute("value")).toBe(iphone ? "" : "2027-01-05");
      expect(heard).not.toHaveBeenCalled();
    });

    it("from script, keeps the app's value in the controlled field", async () => {
      const { due, starts, heard, shown } = await inForm();
      due.form?.reset();
      expect([due.value, starts.value]).toEqual(["2027-01-05", "2027-03-01"]);
      await expect.poll(() => shown.length).toBe(11);
      expect(new Set(shown)).toEqual(new Set(["2027-01-05"]));
      expect(due.getAttribute("value")).toBe(iphone ? "" : "2027-01-05");
      expect(heard).not.toHaveBeenCalled();
    });

    it.for([OTHER.date, ""])(
      "shows the value the app's own reset handler sets: %o",
      async (next) => {
        const { due, starts, heard, shown } = await inForm(next);
        await userEvent.click(page.getByRole("button", { name: "Reset" }));
        await expect.poll(() => starts.value).toBe("2027-03-01");
        await expect.poll(() => shown.length).toBe(11);
        expect(new Set(shown)).toEqual(new Set([next]));
        await expect.poll(() => [due.value, isEmpty(due)]).toEqual([next, next === ""]);
        expect(due.getAttribute("value")).toBe(iphone ? "" : next);
        expect(heard).not.toHaveBeenCalled();
        // And where the attribute is emptied, the picker's Reset still empties the new value.
        imitateReset(due);
        await expect.poll(() => heard.mock.calls).toEqual(iphone && next !== "" ? [[""]] : []);
      },
    );

    it("is heard even when the app stops the event on its way up", async () => {
      const { due, heard } = await inForm();
      due.form?.addEventListener("reset", (event) => event.stopPropagation());
      await userEvent.click(page.getByRole("button", { name: "Reset" }));
      await new Promise((done) => setTimeout(done, 100));
      expect(due.value).toBe("2027-01-05");
      expect(due.getAttribute("value")).toBe(iphone ? "" : "2027-01-05");
      expect(heard).not.toHaveBeenCalled();
    });
  });

  it("a date a server drew stays through hydration on an iPhone, with no complaint from React", async () => {
    iphoneOn();
    const complaints = [vi.spyOn(console, "error"), vi.spyOn(console, "warn")];
    const heard = vi.fn<Heard>();
    const host = document.createElement("div");
    document.body.append(host);
    host.innerHTML = renderToString(<Kept heard={heard} />);
    // The server knows no iPhone: its page carries the date.
    expect(inputIn(host).getAttribute("value")).toBe("2027-01-05");
    const input = inputIn(host);
    const app = hydrateRoot(host, <Kept heard={heard} />);
    await expect.poll(() => input.getAttribute("value")).toBe("");
    expect(inputIn(host)).toBe(input);
    expect([input.value, isEmpty(input)]).toEqual(["2027-01-05", false]);
    // Still React's field: a draw keeps the date, and Reset empties it.
    pressIn(host, "Draw again");
    await expect.poll(() => findIn("output", host).textContent).toBe("2");
    expect(input.value).toBe("2027-01-05");
    expect(heard).not.toHaveBeenCalled();
    imitateReset(input);
    await expect.poll(() => [input.value, isEmpty(input)]).toEqual(["", true]);
    expect(heard.mock.calls).toEqual([[""]]);
    expect(complaints.flatMap((spy) => spy.mock.calls)).toEqual([]);
    app.unmount();
    host.remove();
  });
});

describe("how often an Input draws", () => {
  it.for([
    ["a text field", <Input key="a" aria-label="Name" />],
    ["a text field with a value", <Input key="b" aria-label="Name" defaultValue="Cedar" />],
    ["an empty date field", <Input key="c" type="date" aria-label="Due" />],
    [
      "a filled date field",
      <Input key="d" type="date" aria-label="Due" defaultValue="2027-01-05" />,
    ],
    [
      "a controlled date field",
      <Input key="e" type="date" aria-label="Due" value="2027-01-05" onChange={() => {}} />,
    ],
  ] as const)("%s draws once when it mounts", async ([, field]) => {
    const draws: string[] = [];
    await render(
      <Profiler id="input" onRender={(_, phase) => draws.push(phase)}>
        {field}
      </Profiler>,
    );
    await new Promise((done) => setTimeout(done, 50));
    expect(draws).toEqual(["mount"]);
  });
});

describe("a picker field off iPhone", () => {
  it.each(PICKERS)("%s: shows neither the words nor the icon", async (type) => {
    const { container } = await render(<Input type={type} aria-label="When" />);
    const input = inputIn(container);
    expect(displayed(wordsOf(input))).toBe(false);
    expect(displayed(iconOf(input))).toBe(false);
    expect(getComputedStyle(wrapperOf(input)).display).toBe("contents");
    expect(getComputedStyle(input).appearance).not.toBe("none");
  });

  it.each(PLACES)("lies where the bare field did: %s", async (_name, around, style) => {
    const { container } = await render(
      <div style={{ inlineSize: 700, padding: 20 }}>
        <div data-now style={{ position: "relative" }}>
          {around(<Input type="date" aria-label="Due" {...(style ? { style } : {})} />)}
        </div>
        <div data-before style={{ position: "relative" }}>
          {around(<Before {...(style ? { style } : {})} />)}
        </div>
      </div>,
    );
    const place = (which: string): number[] => {
      const frame = findIn(`[${which}]`, container);
      const [x = 0, y = 0, width, height] = box(inputIn(frame));
      const [frameX = 0, frameY = 0, , frameHeight] = box(frame);
      return [x - frameX, y - frameY, width ?? 0, height ?? 0, frameHeight ?? 0];
    };
    expect(place("data-now")).toEqual(place("data-before"));
    expect(place("data-now")[2]).toBeGreaterThan(40);
  });

  it("takes a class's width as before", async () => {
    const style = document.createElement("style");
    style.textContent = ".wide-field { inline-size: 100%; margin-inline-start: 1rem; }";
    document.head.append(style);
    try {
      const { container } = await render(
        <div style={{ inlineSize: 400 }}>
          <div data-now>
            <Input type="date" aria-label="Due" className="wide-field" />
          </div>
          <div data-before>
            <Before className="wide-field" />
          </div>
        </div>,
      );
      expect(box(inputIn(findIn("[data-now]", container))).slice(2)).toEqual(
        box(inputIn(findIn("[data-before]", container))).slice(2),
      );
      expect(inputIn(findIn("[data-now]", container)).getBoundingClientRect().width).toBe(400);
    } finally {
      style.remove();
    }
  });
});

/** A form row: a dropdown beside a picker field. */
function Row({
  type = "date",
  placeholder,
  value,
}: {
  type?: string;
  placeholder?: string;
  value?: string;
}): React.ReactNode {
  return (
    <div data-row style={{ padding: 16, overflow: "hidden" }}>
      {/* Side by side even on a phone, where a FieldGroup would stack them: the narrowest a field gets. */}
      <div
        style={{ display: "grid", gridTemplateColumns: "minmax(0, 1fr) minmax(0, 1fr)", gap: 16 }}
      >
        <Field label="Project">
          <Select defaultValue="Garden">
            <option>Garden</option>
          </Select>
        </Field>
        <Field label="Due">
          <Input
            type={type}
            {...(placeholder === undefined ? {} : { placeholder })}
            {...(value === undefined ? {} : { defaultValue: value })}
          />
        </Field>
      </div>
    </div>
  );
}

describe("the iPhone's rules, applied by hand", () => {
  it("are the ones the design needs", () => {
    const rules = iphoneRulesIn(fieldCss)
      .replaceAll(/\/\*[\s\S]*?\*\//g, "")
      .replaceAll(/\s+/g, " ");
    expect(rules).toContain(
      "[data-picker] > .tl-input { -webkit-appearance: none; appearance: none; }",
    );
    expect(rules).toContain(
      "[data-picker] > .tl-input::-webkit-date-and-time-value { margin: 0; text-align: start; }",
    );
    expect(rules).toContain(
      "[data-picker] > .tl-input:focus { outline: 2px solid var(--ring); outline-offset: 2px; }",
    );
  });

  it.each([320, 390])(
    "at %ipx a form row's field fits, is 44px tall, and stays put as a value comes and goes",
    async (width) => {
      await page.viewport(width, 700);
      asIphone();
      const { container } = await render(<Row />);
      const input = inputIn(findIn(".tl-field:last-child", container));
      const row = findIn("[data-row]", container);
      const within = (): boolean => {
        const field = input.getBoundingClientRect();
        const frame = row.getBoundingClientRect();
        return field.left >= frame.left + 16 && field.right <= frame.right - 16;
      };
      expect(getComputedStyle(input).appearance).toBe("none");
      expect(within()).toBe(true);
      expect(row.scrollWidth).toBe(row.clientWidth);
      expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(width);
      const empty = box(input);
      expect(empty[3]).toBeGreaterThanOrEqual(44);
      // Beside a dropdown of the same height, as in any other row.
      expect(empty[3]).toBe(box(findIn("select", container))[3]);
      const all = (): number[][] => [box(input), box(wrapperOf(input)), box(row)];
      const before = all();
      await userEvent.fill(input, "2027-01-05");
      await expect.poll(() => isEmpty(input)).toBe(false);
      expect(all()).toEqual(before);
      await userEvent.fill(input, "");
      await expect.poll(() => isEmpty(input)).toBe(true);
      expect(all()).toEqual(before);
    },
  );

  it.each([
    ["alone", (field: React.ReactNode) => <div>{field}</div>],
    [
      "as a flex item",
      (field: React.ReactNode) => (
        <div style={{ display: "flex", gap: 8 }}>
          {field}
          <span>after</span>
        </div>
      ),
    ],
    [
      "in a settings row",
      (field: React.ReactNode) => (
        <div style={{ inlineSize: 600 }}>
          <Field label="Due" hint="When it's due." orientation="horizontal">
            {field}
          </Field>
        </div>
      ),
    ],
    [
      "in a narrow settings row",
      (field: React.ReactNode) => (
        <div style={{ inlineSize: 288 }}>
          <Field label="Due" hint="When it's due." orientation="horizontal">
            {field}
          </Field>
        </div>
      ),
    ],
  ])(
    "%s, the field is 44px tall and stays put as a value comes and goes",
    async (_name, around) => {
      asIphone();
      const { container } = await render(around(<Input type="date" aria-label="Due" />));
      const input = inputIn(container);
      const wrapper = wrapperOf(input);
      const all = (): number[][] => [box(input), box(wrapper), box(findIn("span", wrapper))];
      const before = all();
      expect(before[0]?.[3]).toBeGreaterThanOrEqual(44);
      // The field fills its wrapper.
      expect(before[0]).toEqual(before[1]);
      expect(before[0]?.[2]).toBeGreaterThan(100);
      await userEvent.fill(input, "2027-01-05");
      await expect.poll(() => isEmpty(input)).toBe(false);
      expect(all()).toEqual(before);
      await userEvent.fill(input, "");
      await expect.poll(() => isEmpty(input)).toBe(true);
      expect(all()).toEqual(before);
    },
  );

  it("takes the control's place in a settings row", async () => {
    asIphone();
    const { container } = await render(
      <div style={{ inlineSize: 600 }}>
        <Field label="Due" hint="When it's due." orientation="horizontal">
          <Input type="date" />
        </Field>
      </div>,
    );
    const wrapper = wrapperOf(inputIn(container));
    // In the control's column, at the row's end, as a dropdown would be.
    const field = findIn(".tl-field", container).getBoundingClientRect();
    expect(Math.round(field.right - wrapper.getBoundingClientRect().right)).toBe(0);
    expect(Math.round(wrapper.getBoundingClientRect().width)).toBe(224);
    expect(box(inputIn(container))).toEqual(box(wrapper));
  });

  it("cuts words too long for the field short, on one line", async () => {
    await page.viewport(320, 700);
    asIphone();
    const { container } = await render(
      <Row placeholder="Choose the day the whole order should arrive by" />,
    );
    const words = wordsOf(inputIn(findIn(".tl-field:last-child", container)));
    expect(words.scrollWidth).toBeGreaterThan(words.clientWidth);
    expect(words.getBoundingClientRect().height).toBeLessThanOrEqual(24.5);
  });

  it.each([
    ...PICKERS.map(([type]) => [type, undefined] as const),
    ["date", "Choose the day the whole order should arrive by"] as const,
  ])(
    "at 320px a %s field's words (%s) stay on one line before the icon, and change no size",
    async (type, placeholder) => {
      await page.viewport(320, 700);
      asIphone();
      const plain = await render(<Row type={type} placeholder="" />);
      const size = box(inputIn(findIn(".tl-field:last-child", plain.container))).slice(2);
      await plain.unmount();
      const { container } = await render(
        <Row type={type} {...(placeholder === undefined ? {} : { placeholder })} />,
      );
      const input = inputIn(findIn(".tl-field:last-child", container));
      const words = wordsOf(input);
      expect(box(input).slice(2)).toEqual(size);
      expect(size[1]).toBeGreaterThanOrEqual(44);
      const style = getComputedStyle(words);
      expect([style.whiteSpace, style.textOverflow, style.overflowX]).toEqual([
        "nowrap",
        "ellipsis",
        "hidden",
      ]);
      // One line of text, inside the field's height.
      expect(words.getBoundingClientRect().height).toBeLessThanOrEqual(24.5);
      const icon = iconOf(input).getBoundingClientRect();
      const textEnd = words.getBoundingClientRect().right - parseFloat(style.paddingRight);
      expect(textEnd).toBeLessThanOrEqual(icon.left);
      expect(words.getBoundingClientRect().right).toBeLessThanOrEqual(
        input.getBoundingClientRect().right,
      );
      // The value's own room stops before the icon too.
      expect(
        input.getBoundingClientRect().right - parseFloat(getComputedStyle(input).paddingRight),
      ).toBeLessThanOrEqual(icon.left);
    },
  );

  it("keeps a width set by the app's own class, whichever stylesheet comes first", async () => {
    // Before tideline's rules and after them: a class must win either way.
    const first = document.createElement("style");
    first.textContent = ".narrow-field { inline-size: 9rem; }";
    document.head.prepend(first);
    asIphone();
    const last = document.createElement("style");
    last.textContent = ".wide-field { inline-size: 15rem; }";
    document.head.append(last);
    try {
      const { container } = await render(
        <>
          <div>
            <Input type="date" aria-label="Narrow" className="narrow-field" />
          </div>
          <div>
            <Input type="date" aria-label="Wide" className="wide-field" />
          </div>
        </>,
      );
      const [narrow, wide] = [...container.querySelectorAll("input")];
      if (narrow === undefined || wide === undefined) {
        throw new Error("no fields");
      }
      expect(narrow.getBoundingClientRect().width).toBe(144);
      expect(wide.getBoundingClientRect().width).toBe(240);
      for (const input of [narrow, wide]) {
        expect(box(wrapperOf(input))).toEqual(box(input));
        expect(iconOf(input).getBoundingClientRect().right).toBeLessThanOrEqual(
          input.getBoundingClientRect().right,
        );
      }
    } finally {
      first.remove();
      last.remove();
    }
  });

  it("keeps a width set on the field itself, with the words and icon inside it", async () => {
    asIphone();
    const { container } = await render(
      <div style={{ inlineSize: 300 }}>
        <div>
          <Input type="date" aria-label="Fixed" style={{ inlineSize: "10rem" }} />
        </div>
        {/* Any parent that stretches its items, as a Field does. */}
        <div style={{ display: "grid" }}>
          <Input type="date" aria-label="Full" style={{ inlineSize: "100%" }} />
        </div>
      </div>,
    );
    const [fixed, full] = [...container.querySelectorAll("input")];
    if (fixed === undefined || full === undefined) {
      throw new Error("no fields");
    }
    expect(fixed.getBoundingClientRect().width).toBe(160);
    expect(full.getBoundingClientRect().width).toBe(300);
    for (const input of [fixed, full]) {
      const field = input.getBoundingClientRect();
      for (const part of [wordsOf(input), iconOf(input)]) {
        const rect = part.getBoundingClientRect();
        expect(rect.left).toBeGreaterThanOrEqual(field.left);
        expect(rect.right).toBeLessThanOrEqual(field.right);
        expect(rect.top).toBeGreaterThanOrEqual(field.top);
        expect(rect.bottom).toBeLessThanOrEqual(field.bottom);
      }
    }
  });

  it("shows muted words at the start only while empty, the icon at the end always, and both pass presses on", async () => {
    asIphone();
    const { container } = await render(
      <div style={{ inlineSize: 300 }}>
        <Field label="Due">
          <Input type="date" />
        </Field>
      </div>,
    );
    const input = inputIn(container);
    const words = wordsOf(input);
    const icon = iconOf(input);
    const muted = paint(getComputedStyle(findIn(".tl-field__label", container)).color);
    const field = input.getBoundingClientRect();
    const look = (): string[] => [
      getComputedStyle(words).visibility,
      getComputedStyle(icon).display,
    ];
    expect(look()).toEqual(["visible", "block"]);
    expect(paint(getComputedStyle(words).color)).toEqual(muted);
    expect(paint(getComputedStyle(icon).color)).toEqual(muted);
    // Where a text field's own text starts: the border and the padding in.
    expect(
      words.getBoundingClientRect().left + parseFloat(getComputedStyle(words).paddingLeft),
    ).toBe(field.left + 13);
    const iconBox = icon.getBoundingClientRect();
    expect(Math.round(field.right - iconBox.right)).toBe(12);
    expect(Math.round(iconBox.top + iconBox.height / 2)).toBe(
      Math.round(field.top + field.height / 2),
    );
    const wordsBox = words.getBoundingClientRect();
    expect(Math.round(wordsBox.top + wordsBox.height / 2)).toBe(
      Math.round(field.top + field.height / 2),
    );
    // A press on the words or the icon reaches the field under them.
    expect(document.elementFromPoint(wordsBox.left + 30, wordsBox.top + 12)).toBe(input);
    expect(document.elementFromPoint(iconBox.left + 10, iconBox.top + 10)).toBe(input);
    await userEvent.fill(input, "2027-01-05");
    await expect.poll(look).toEqual(["hidden", "block"]);
    await userEvent.fill(input, "");
    await expect.poll(look).toEqual(["visible", "block"]);
  });

  it("dims a disabled field's words and icon, keeps an invalid one's border, and rings a focused one", async () => {
    asIphone();
    const { container } = await render(
      <>
        <Input type="date" aria-label="Off" disabled />
        <Field label="Due" error="Pick a day.">
          <Input type="date" />
        </Field>
      </>,
    );
    const [off, invalid] = [...container.querySelectorAll("input")];
    if (off === undefined || invalid === undefined) {
      throw new Error("no fields");
    }
    expect(getComputedStyle(wordsOf(off)).opacity).toBe("0.5");
    expect(getComputedStyle(iconOf(off)).opacity).toBe("0.5");
    expect(getComputedStyle(off).opacity).toBe("0.5");
    expect(getComputedStyle(wordsOf(invalid)).opacity).toBe("1");
    const danger = paint(getComputedStyle(findIn(".tl-field__error", container)).color);
    expect(paint(getComputedStyle(invalid).borderTopColor)).toEqual(danger);
    expect(getComputedStyle(invalid).outlineStyle).toBe("none");
    invalid.focus();
    await expect
      .poll(() => [getComputedStyle(invalid).outlineStyle, getComputedStyle(invalid).outlineWidth])
      .toEqual(["solid", "2px"]);
  });

  const combinations = PALETTES.flatMap((palette) =>
    THEMES.map((theme) => [palette, theme] as const),
  );

  it.each(combinations)(
    "%s %s: the words and the icon stand out from the field",
    async (palette, theme) => {
      root.setAttribute("data-palette", palette);
      root.setAttribute("data-theme", theme);
      asIphone();
      const { container } = await render(<Input type="date" aria-label="Due" />);
      const input = inputIn(container);
      // Both lie over the field's own fill.
      const fill = paintedBackground(input);
      const over = (part: Element): number =>
        contrast(composite([`rgb(${fill.join(" ")})`, getComputedStyle(part).color]), fill);
      expect(over(wordsOf(input))).toBeGreaterThanOrEqual(4.5);
      expect(over(iconOf(input))).toBeGreaterThanOrEqual(3);
    },
  );

  it("mirrors in a right-to-left page", async () => {
    root.setAttribute("dir", "rtl");
    asIphone();
    const { container } = await render(
      <div style={{ inlineSize: 300 }}>
        <Field label="Due">
          <Input type="date" placeholder="اختر تاريخا" />
        </Field>
      </div>,
    );
    const input = inputIn(container);
    const field = input.getBoundingClientRect();
    const words = wordsOf(input);
    expect(
      words.getBoundingClientRect().right - parseFloat(getComputedStyle(words).paddingRight),
    ).toBe(field.right - 13);
    expect(getComputedStyle(words).direction).toBe("rtl");
    expect(Math.round(iconOf(input).getBoundingClientRect().left - field.left)).toBe(12);
    expect(parseFloat(getComputedStyle(input).paddingLeft)).toBe(40);
  });
});

// Only Chromium can turn high-contrast mode on.
describe.skipIf(!isChromium)("the iPhone's rules in high-contrast mode", () => {
  afterEach(async () => {
    await setForcedColors(false);
  });

  it("keeps the words and the icon visible, in system colors", async () => {
    await setForcedColors(true);
    asIphone();
    const { container } = await render(<Input type="date" aria-label="Due" />);
    const input = inputIn(container);
    const fill = paint(getComputedStyle(input).backgroundColor);
    for (const part of [wordsOf(input), iconOf(input)]) {
      expect(getComputedStyle(part).visibility).toBe("visible");
      expect(contrast(paint(getComputedStyle(part).color), fill)).toBeGreaterThanOrEqual(4.5);
    }
  });
});
