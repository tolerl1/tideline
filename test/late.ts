// Makes what a browser does "a moment later" come later still, so a test that reads a result once,
// right after an input, fails every time instead of now and then on a busy machine (D-463). Only the
// late runs use it (`pnpm test:late`); the delay is here, never in a test.

/** How late the late runs make things, in ms. */
export const LATE = 150;

/** Whether this is a late run, from `TIDELINE_LATE`. */
export const isLateRun = (): boolean => process.env["TIDELINE_LATE"] === "1";

/**
 * Makes these come late on the page, for as long as it lives: `scroll`, `scrollend`, `resize`,
 * `toggle`, `close` and media-change events, animation frames, size and visibility observers, the
 * draws React puts off, and the scroll to a control that takes focus. Run it before anything else.
 *
 * It uses nothing from this file, so Playwright can also run it in a page.
 *
 * @param ms - How much later, in ms.
 */
export function comeLate(ms: number): void {
  // Tests may swap the page's timers for fake ones.
  const wait = window.setTimeout.bind(window);
  const later = (run: () => void): void => {
    wait(run, ms);
  };

  const events = new Set(["scroll", "scrollend", "resize", "toggle", "close"]);
  const lateOnes = new WeakMap<object, EventListener>();
  /** The listener that hears an event late, the same one each time. */
  const lateFor = (listener: EventListenerOrEventListenerObject): EventListener => {
    const known = lateOnes.get(listener);
    if (known !== undefined) {
      return known;
    }
    const late = function hearLate(this: unknown, event: Event): void {
      later(() => {
        if (typeof listener === "function") {
          Reflect.apply(listener, this, [event]);
        } else {
          listener.handleEvent(event);
        }
      });
    };
    lateOnes.set(listener, late);
    return late;
  };
  // The window first: the test runner gives it a method of its own.
  for (const target of [window, EventTarget.prototype]) {
    const add = Reflect.get(target, "addEventListener");
    const remove = Reflect.get(target, "removeEventListener");
    target.addEventListener = function addLate(
      this: unknown,
      type: string,
      listener: EventListenerOrEventListenerObject | null,
      options?: AddEventListenerOptions | boolean,
    ): void {
      const comesLate = events.has(type) || (type === "change" && this instanceof MediaQueryList);
      const heard = listener !== null && comesLate ? lateFor(listener) : listener;
      Reflect.apply(add, this, [type, heard, options]);
    };
    target.removeEventListener = function removeLate(
      this: unknown,
      type: string,
      listener: EventListenerOrEventListenerObject | null,
      options?: EventListenerOptions | boolean,
    ): void {
      Reflect.apply(remove, this, [type, listener, options]);
      const late = listener === null ? undefined : lateOnes.get(listener);
      if (late !== undefined) {
        Reflect.apply(remove, this, [type, late, options]);
      }
    };
  }

  const frame = window.requestAnimationFrame.bind(window);
  const cancelFrame = window.cancelAnimationFrame.bind(window);
  /** The late frames asked for: the browser's own number once it has one. */
  const frames = new Map<number, number | undefined>();
  let asked = 0;
  window.requestAnimationFrame = (run) => {
    asked += 1;
    const id = asked;
    frames.set(id, undefined);
    later(() => {
      if (frames.has(id)) {
        const own = frame((time) => {
          frames.delete(id);
          run(time);
        });
        frames.set(id, own);
      }
    });
    return id;
  };
  window.cancelAnimationFrame = (id) => {
    const own = frames.get(id);
    frames.delete(id);
    if (own !== undefined) {
      cancelFrame(own);
    }
  };

  const Sizes = window.ResizeObserver;
  window.ResizeObserver = class extends Sizes {
    constructor(tell: ResizeObserverCallback) {
      let on = true;
      super((entries, observer) => {
        later(() => {
          if (on) {
            tell(entries, observer);
          }
        });
      });
      const stop = this.disconnect.bind(this);
      this.disconnect = () => {
        on = false;
        stop();
      };
      const watch = this.observe.bind(this);
      this.observe = (...what) => {
        on = true;
        watch(...what);
      };
    }
  };
  const Views = window.IntersectionObserver;
  window.IntersectionObserver = class extends Views {
    constructor(tell: IntersectionObserverCallback, options?: IntersectionObserverInit) {
      let on = true;
      super((entries, observer) => {
        later(() => {
          if (on) {
            tell(entries, observer);
          }
        });
      }, options);
      const stop = this.disconnect.bind(this);
      this.disconnect = () => {
        on = false;
        stop();
      };
      const watch = this.observe.bind(this);
      this.observe = (what) => {
        on = true;
        watch(what);
      };
    }
  };

  // React puts off a draw with an empty (`null`) message to itself, unless a click or a key caused it.
  // Its test helper, `act`, sends `undefined`: that isn't the browser's doing, and would only make each
  // render slow.
  const Channel = window.MessageChannel;
  window.MessageChannel = class extends Channel {
    constructor() {
      super();
      const { port2 } = this;
      const post = port2.postMessage.bind(port2);
      port2.postMessage = (message: unknown) => {
        if (message === null) {
          later(() => post(message));
        } else {
          post(message);
        }
      };
    }
  };

  // The browser scrolls to what takes focus: put that back, and do it later. WebKit does this itself,
  // a moment after.
  type Place = [part: Element, left: number, top: number];
  const placesAround = (part: Element | null): Place[] => {
    const places: Place[] = [];
    for (let at = part; at !== null; at = at.parentElement) {
      places.push([at, at.scrollLeft, at.scrollTop]);
    }
    return places;
  };
  const scrollLate = (to: Element, before: readonly Place[]): void => {
    const moved = before.filter(([part, left, top]) => {
      return part.scrollLeft !== left || part.scrollTop !== top;
    });
    if (moved.length === 0) {
      return;
    }
    for (const [part, left, top] of moved) {
      part.scrollLeft = left;
      part.scrollTop = top;
    }
    later(() => {
      if (document.activeElement === to) {
        to.scrollIntoView({ block: "nearest", inline: "nearest" });
      }
    });
  };
  const focus = Reflect.get(HTMLElement.prototype, "focus");
  HTMLElement.prototype.focus = function focusLate(options) {
    const before = placesAround(this);
    Reflect.apply(focus, this, [options]);
    scrollLate(this, before);
  };
  // Tab moves focus between its keydown and its keyup.
  let atTab: Map<Element, Place> | undefined;
  window.addEventListener(
    "keydown",
    (event) => {
      const all = event.key === "Tab" ? [...document.querySelectorAll("*")] : [];
      atTab = new Map(all.map((part) => [part, [part, part.scrollLeft, part.scrollTop]]));
    },
    true,
  );
  window.addEventListener(
    "keyup",
    () => {
      const to = document.activeElement;
      if (to !== null && atTab !== undefined) {
        const before = placesAround(to).map((place) => atTab?.get(place[0]) ?? place);
        scrollLate(to, before);
      }
      atTab = undefined;
    },
    true,
  );
}
