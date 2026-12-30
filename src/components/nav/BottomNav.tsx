import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ComponentPropsWithRef,
  type MouseEvent,
  type ReactNode,
} from "react";
import { Button } from "../button/Button.js";
import { withClass } from "../class-name.js";
import { addFloating } from "../floating.js";
import { Icon } from "../icon/Icon.js";
import { useMergedRef } from "../set-ref.js";
import { Sheet } from "../sheet/Sheet.js";
import {
  NavContent,
  NavLink,
  NavLinks,
  type NavGroup,
  type NavItem,
  type RenderNavLink,
} from "./nav-links.js";

/** Props for `BottomNav`. Every native `<nav>` prop is accepted too. */
export interface BottomNavProps extends Omit<ComponentPropsWithRef<"nav">, "children"> {
  /** The main pages, as tabs: at most four beside More, with short labels. */
  items: NavItem[];
  /** Every page, in groups, for the sheet that More opens. Without any, there's no More. */
  groups?: NavGroup[] | undefined;
  /** The current page's `href`, exactly as it is in `items` and `groups`. */
  current?: string | undefined;
  /** Draws each link, such as with your router's link. A plain `<a>` unless set. */
  renderLink?: RenderNavLink | undefined;
  /** The More button's label: "More" unless set. */
  moreLabel?: ReactNode;
  /** The More sheet's title: "All pages" unless set. */
  sheetTitle?: ReactNode;
  /** The label of the More sheet's Close button: "Close" unless set. */
  closeLabel?: ReactNode;
  /** The navigation's name for screen readers: "Main" unless set. */
  "aria-label"?: string | undefined;
}

/** Where the bar shows. Keep in step with nav.css. */
const PHONE = "(max-width: 760px)";

/**
 * The app's main navigation at 760px and narrower: a bar along the foot of the screen with a few
 * main pages, and a More button that opens every page in a sheet. It's hidden on wider screens,
 * where `Sidebar` takes over, so render both. Toasts and a table's capsule pager move up to clear it.
 *
 * @param props - See `BottomNavProps`.
 * @returns The bar and its More sheet.
 */
export function BottomNav({
  items,
  groups = [],
  current,
  renderLink,
  moreLabel = "More",
  sheetTitle = "All pages",
  closeLabel = "Close",
  "aria-label": ariaLabel = "Main",
  className,
  ref,
  ...rest
}: BottomNavProps): ReactNode {
  const [open, setOpen] = useState(false);
  const bar = useRef<HTMLElement | null>(null);
  const setBar = useMergedRef(bar, ref);
  // So a table's capsule pager floats above it (D-455).
  useLayoutEffect(() => (bar.current === null ? undefined : addFloating("bar", bar.current)), []);

  // On a wide screen the bar is hidden, so nothing should be left open over the page.
  useEffect(() => {
    if (!open) {
      return undefined;
    }
    const phone = window.matchMedia(PHONE);
    const closeWhenWide = () => {
      if (!phone.matches) {
        setOpen(false);
      }
    };
    closeWhenWide();
    phone.addEventListener("change", closeWhenWide);
    return () => phone.removeEventListener("change", closeWhenWide);
  }, [open]);

  const pages = groups.flatMap((group) => group.items);
  // The sheet goes with its pages, so it mustn't open by itself when some come back.
  if (open && pages.length === 0) {
    setOpen(false);
  }
  const onMorePage =
    pages.some((page) => page.href === current) && !items.some((item) => item.href === current);

  return (
    <>
      <nav
        {...rest}
        ref={setBar}
        aria-label={ariaLabel}
        className={withClass("tl-bottom-nav", className)}
      >
        <ul role="list" className="tl-bottom-nav__tabs">
          {items.map((item) => (
            <li key={item.href}>
              <NavLink
                item={item}
                current={current}
                renderLink={renderLink}
                className="tl-nav-tab"
              />
            </li>
          ))}
          {pages.length > 0 ? (
            <li>
              <button
                type="button"
                className="tl-nav-tab"
                aria-haspopup="dialog"
                aria-expanded={open}
                aria-current={onMorePage ? "true" : undefined}
                onClick={() => setOpen(true)}
              >
                <NavContent icon={<Icon name="more" />} label={moreLabel} />
              </button>
            </li>
          ) : null}
        </ul>
      </nav>
      {pages.length > 0 ? (
        <Sheet
          open={open}
          onClose={() => setOpen(false)}
          title={sheetTitle}
          className="tl-sheet--nav"
        >
          <Button variant="outline" size="lg" onClick={() => setOpen(false)}>
            {closeLabel}
          </Button>
          {/* Listen here, not on each link, so a renderLink can't forget to close the sheet. */}
          <div
            className="tl-more-links"
            onClick={(event) => {
              if (followsLink(event)) {
                setOpen(false);
              }
            }}
          >
            <NavLinks groups={groups} current={current} renderLink={renderLink} />
          </div>
        </Sheet>
      ) : null}
    </>
  );
}

/** Whether a click follows a link in this tab, rather than opening another tab or window. */
function followsLink(event: MouseEvent): boolean {
  const modified = event.metaKey || event.ctrlKey || event.shiftKey || event.altKey;
  return (
    !modified && event.target instanceof Element && event.target.closest(".tl-nav-link") !== null
  );
}
