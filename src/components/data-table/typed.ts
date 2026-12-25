// Typed text that's reported once the typing pauses: the table's search, text filters and number
// ranges (D-342, D-344, D-349, D-353).
import { useEffect, useRef, useState } from "react";

/** How long typing pauses before the text is reported, in ms (D-342). */
export const TYPING_PAUSE = 300;

/** What `useTyped` gives a field. */
export interface Typed<Draft> {
  /** What the field shows. */
  draft: Draft;
  /** Takes new typing, and reports it after the pause. */
  change: (draft: Draft) => void;
  /** Starts the pause again for the draft as it stands, for a field whose own check has changed. */
  again: () => void;
  /** Reports what's typed at once, if it's new and can be reported. Returns whether it can be. */
  commit: () => boolean;
  /** Shows and counts as reported this draft, dropping any pending report. */
  reset: (draft: Draft) => void;
}

/** How `useTyped` compares and checks drafts. */
export interface TypedRules<Draft> {
  /** A draft's identity: two drafts with the same key are the same. */
  key: (draft: Draft) => string;
  /** Whether a draft can be reported. One that can't waits for more typing. */
  valid?: (draft: Draft) => boolean;
  /** Called each time typing settles: after the pause, on commit, with the draft as it stands. */
  settled?: (draft: Draft) => void;
  /** Called when the app's value has replaced the typing. */
  replaced?: () => void;
}

/** A plain text field's rules. */
export const TEXT_RULES: TypedRules<string> = { key: (text) => text };

/**
 * Keeps a field's typing apart from the app's value. The app's value replaces the typing only when
 * it differs from the draft last reported, so an echo of that draft after a round trip never wipes
 * what's been typed since (D-349). A pending report goes with the field.
 *
 * @param value - The app's value, or the table's own.
 * @param report - Called with each settled draft, once.
 * @param rules - How drafts compare and which can be reported, such as `TEXT_RULES`.
 * @returns The field's draft and what changes it.
 */
export function useTyped<Draft>(
  value: Draft,
  report: (draft: Draft) => void,
  rules: TypedRules<Draft>,
): Typed<Draft> {
  const { key, valid, settled, replaced } = rules;
  const [draft, setDraft] = useState(value);
  const drafted = useRef(value);
  const sent = useRef(key(value));
  const timer = useRef(0);
  const reporter = useRef(report);
  const checks = useRef({ valid, settled, replaced });
  useEffect(() => {
    reporter.current = report;
    checks.current = { valid, settled, replaced };
  });

  const cancel = (): void => {
    window.clearTimeout(timer.current);
    timer.current = 0;
  };
  const show = (next: Draft): void => {
    drafted.current = next;
    setDraft(next);
  };
  const commit = (): boolean => {
    cancel();
    const now = drafted.current;
    checks.current.settled?.(now);
    if (checks.current.valid !== undefined && !checks.current.valid(now)) {
      return false;
    }
    if (key(now) !== sent.current) {
      sent.current = key(now);
      reporter.current(now);
    }
    return true;
  };

  const again = (): void => {
    cancel();
    timer.current = window.setTimeout(commit, TYPING_PAUSE);
  };

  const valueKey = key(value);
  useEffect(() => {
    if (valueKey !== sent.current) {
      cancel();
      show(value);
      checks.current.replaced?.();
    }
    sent.current = valueKey;
    // `value` is new on every render for a draft that's an object: its key says when it changes.
  }, [valueKey]);
  useEffect(() => cancel, []);

  return {
    draft,
    change: (next) => {
      show(next);
      again();
    },
    again,
    commit,
    reset: (next) => {
      cancel();
      show(next);
      sent.current = key(next);
    },
  };
}
