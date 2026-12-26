"use client";

import dynamic from "next/dynamic";

// The page's motion is a client island (docs/design-guide.md, Next.js architecture: next/dynamic, ssr: false), so it stays off the first-load bundle.
// Its chunk is fetched at once, in parallel with hydration: it starts the opening reveal (the CSS fallback in
// hero.css shows the page anyway if it never arrives).
const PageMotion = dynamic(() => import("./PageMotion"), { ssr: false });
if (typeof window !== "undefined") void import("./PageMotion");

export default function PageMotionIsland() {
  return <PageMotion />;
}
