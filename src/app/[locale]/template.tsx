import { ViewTransition } from "react";

/**
 * A template, unlike the layout, is made again on every page change, so the page under the header
 * can fade out and the next one in (the moves are in globals.css). Browsers without view
 * transitions, and Back and Forward, just show the next page.
 */
export default function Template({ children }: { children: React.ReactNode }) {
  return (
    <ViewTransition enter="page-in" exit="page-out" default="none">
      <div>{children}</div>
    </ViewTransition>
  );
}
