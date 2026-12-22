import {
  BottomNav,
  Icon,
  Sidebar,
  Toast,
  type NavGroup,
  type NavItem,
  type NavLinkProps,
  type ToastMessage,
} from "@tolerl1/tideline";
import { useEffect, useRef, useState } from "react";
import { failNextRequest } from "./server";
import { Overview } from "./sections/Overview";
import { Settings } from "./sections/Settings";
import { Tasks } from "./sections/Tasks";

/** The app's sections, by the `href` the navigation gives each. */
type Section = "#overview" | "#tasks" | "#settings";

const OVERVIEW: NavItem = { href: "#overview", label: "Overview", icon: <Icon name="home" /> };
const TASKS: NavItem = { href: "#tasks", label: "Tasks", icon: <Icon name="check" /> };
const SETTINGS: NavItem = { href: "#settings", label: "Settings", icon: <Icon name="settings" /> };
const GROUPS: NavGroup[] = [
  { items: [OVERVIEW] },
  { heading: "Work", items: [TASKS] },
  { items: [SETTINGS] },
];

/** What every section can do to the page around it. */
export interface Shell {
  /** Shows a short note in the toast. */
  notify: (message: ToastMessage) => void;
  /** Whether the next request to the server fails, to show error states. */
  failNext: boolean;
  setFailNext: (fail: boolean) => void;
  /** Changes when tasks change, so every section loads them again. */
  version: number;
  changed: () => void;
}

/** The example app: navigation, the current section, and one toast for all of them. */
export function App() {
  const [section, setSection] = useState<Section>("#overview");
  const [message, setMessage] = useState<ToastMessage | null>(null);
  const [failNext, setFail] = useState(false);
  const [version, setVersion] = useState(0);
  // Counts the navigation's presses: each one, even on the current section, moves focus.
  const [visits, setVisits] = useState(0);
  const heading = useRef<HTMLHeadingElement>(null);

  // After a switch, focus goes to the section's heading, as a router's page change should.
  useEffect(() => {
    if (visits > 0) {
      heading.current?.focus();
    }
  }, [visits]);

  // No router: the section lives in state, and links only change it (D-422).
  const renderLink = ({ href, children, ...props }: NavLinkProps) => (
    <a
      {...props}
      href={href}
      onClick={(event) => {
        event.preventDefault();
        setVisits((count) => count + 1);
        if (href === "#overview" || href === "#tasks" || href === "#settings") {
          setSection(href);
        }
      }}
    >
      {children}
    </a>
  );

  const shell: Shell = {
    notify: setMessage,
    failNext,
    setFailNext: (fail) => {
      setFail(fail);
      failNextRequest(fail ? () => setFail(false) : null);
    },
    version,
    changed: () => setVersion((count) => count + 1),
  };

  return (
    <>
      <div className="example-app" data-page={section.slice(1)}>
        <Sidebar groups={GROUPS} current={section} renderLink={renderLink} header="Example tasks" />
        <main className="example-main">
          {section === "#overview" ? <Overview shell={shell} heading={heading} /> : null}
          {section === "#tasks" ? <Tasks shell={shell} heading={heading} /> : null}
          {section === "#settings" ? <Settings shell={shell} heading={heading} /> : null}
        </main>
      </div>
      <BottomNav items={[OVERVIEW, TASKS, SETTINGS]} current={section} renderLink={renderLink} />
      <Toast message={message} onDismiss={() => setMessage(null)} />
    </>
  );
}
