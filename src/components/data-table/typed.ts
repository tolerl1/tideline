// Typed text that's reported once the typing pauses: the table's search and text filters (D-342,
// D-344, D-349).
import { useEffect, useRef, useState } from "react";

/** How long typing pauses before the text is reported, in ms (D-342). */
export const TYPING_PAUSE = 300;

/** What `useTyped` gives a field. */
export interface Typed {
  /** What the field shows. */
  draft: string;
  /** Takes new typing, and reports it after the pause. */
  change: (text: string) => void;
  /** Reports what's typed at once, if it's new. */
  commit: () => void;
  /** Shows and counts as reported this text, dropping any pending report. */
  reset: (text: string) => void;
}

/**
 * Keeps a field's typing apart from the app's value. The app's value replaces the typing only when
 * it differs from the text last reported, so an echo of that text after a round trip never wipes
 * what's been typed since (D-349). A pending report goes with the field.
 *
 * @param value - The app's value, or the table's own.
 * @param report - Called with each settled text, once.
 * @returns The field's draft and what changes it.
 */
export function useTyped(value: string, report: (text: string) => void): Typed {
  const [draft, setDraft] = useState(value);
  const drafted = useRef(value);
  const sent = useRef(value);
  const timer = useRef(0);
  const reporter = useRef(report);
  useEffect(() => {
    reporter.current = report;
  });

  const cancel = (): void => {
    window.clearTimeout(timer.current);
    timer.current = 0;
  };
  const show = (text: string): void => {
    drafted.current = text;
    setDraft(text);
  };
  const commit = (): void => {
    cancel();
    if (drafted.current !== sent.current) {
      sent.current = drafted.current;
      reporter.current(drafted.current);
    }
  };

  useEffect(() => {
    if (value !== sent.current) {
      cancel();
      show(value);
    }
    sent.current = value;
  }, [value]);
  useEffect(() => cancel, []);

  return {
    draft,
    change: (text) => {
      show(text);
      cancel();
      timer.current = window.setTimeout(commit, TYPING_PAUSE);
    },
    commit,
    reset: (text) => {
      cancel();
      show(text);
      sent.current = text;
    },
  };
}
