import { useEffect, useState, type ComponentPropsWithRef, type ReactNode } from "react";
import { withClass } from "../class-name.js";

/** Props for `Loading`. Every native `<div>` prop is accepted too. */
export interface LoadingProps extends ComponentPropsWithRef<"div"> {
  /** Whether the content is still on its way. */
  loading: boolean;
  /** What's loading, such as "Loading messages". Read by screen readers, not shown. */
  label: string;
  /** What shows meanwhile, usually `Skeleton`s laid out like the content. */
  placeholder: ReactNode;
  /** The content, shown once `loading` is false. */
  children?: ReactNode;
}

/** How long the status line stays empty first: a screen reader misses text that's there at once. */
const ANNOUNCE_AFTER = 100;

/**
 * Shows a placeholder until its content has loaded, and tells screen readers what's loading.
 * Keep it on the page before, during and after loading.
 *
 * @param props - See `LoadingProps`.
 * @returns The placeholder or the content, with a hidden status line.
 */
export function Loading({
  loading,
  label,
  placeholder,
  className,
  children,
  ...rest
}: LoadingProps): ReactNode {
  const [announcing, setAnnouncing] = useState(false);
  useEffect(() => {
    if (!loading) {
      return undefined;
    }
    const timer = setTimeout(() => setAnnouncing(true), ANNOUNCE_AFTER);
    return () => {
      clearTimeout(timer);
      setAnnouncing(false);
    };
  }, [loading]);
  return (
    <div {...rest} className={withClass("tl-loading", className)}>
      {/* Outside the busy part: screen readers may hold back changes inside one. */}
      <span role="status" className="tl-visually-hidden">
        {loading && announcing ? label : ""}
      </span>
      <div aria-busy={loading ? true : undefined}>
        {loading ? <div inert>{placeholder}</div> : children}
      </div>
    </div>
  );
}
