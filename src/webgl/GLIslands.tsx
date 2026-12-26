"use client";

import dynamic from "next/dynamic";
import { useEffect, useState, type ReactNode } from "react";

// The WebGL islands (docs/design-guide.md, Next.js architecture): each loads with next/dynamic (ssr: false), mounts
// when its section is within 120px of the viewport and unmounts once it has been away a moment, which frees its WebGL
// context (the guide's budget is at most three live at once). Each island makes its own canvas and removes it again.

const HeroGL = dynamic(() => import("./islands/HeroGL"), { ssr: false });
const WorksWater = dynamic(() => import("./islands/WorksWater"), { ssr: false });
const ExperienceWater = dynamic(() => import("./islands/ExperienceWater"), { ssr: false });
const AboutWater = dynamic(() => import("./islands/AboutWater"), { ssr: false });
const GradientCanvas = dynamic(() => import("./islands/GradientCanvas"), { ssr: false });

// The hero island gates the opening reveal: start fetching its chunk now, in parallel with hydration.
if (typeof window !== "undefined") void import("./islands/HeroGL");

/** Leaving is debounced so scrolling back and forth over a boundary does not rebuild contexts. */
const AWAY_MS = 1500;

/**
 * Mounts its island while `sel` is within 120px of the viewport. `coveredBy`: a section that slides over this one
 * (About over the held Experience); while it spans the top of the viewport this one is hidden, so it counts as away.
 */
function Near({ sel, coveredBy, children }: { sel: string; coveredBy?: string; children: ReactNode }) {
  const [on, setOn] = useState(false);
  useEffect(() => {
    const el = document.querySelector(sel),
      cover = coveredBy ? document.querySelector(coveredBy) : null;
    if (!el) return;
    let t: ReturnType<typeof setTimeout> | 0 = 0,
      near = false,
      covered = false;
    const update = () => {
      if (t) clearTimeout(t);
      t = 0;
      if (near && !covered) setOn(true);
      else t = setTimeout(() => setOn(false), AWAY_MS);
    };
    const io = new IntersectionObserver(
      ([e]) => {
        near = e.isIntersecting;
        update();
      },
      { rootMargin: "120px 0px" },
    );
    io.observe(el);
    // a sub-pixel root along the top edge: the cover intersects it while it spans y = 0 (a zero-height root misses a
    // cover whose top sits exactly at 0, as after scrolling to it)
    const io2 = cover
      ? new IntersectionObserver(
          ([e]) => {
            covered = e.isIntersecting;
            update();
          },
          { rootMargin: "0px 0px -99.9% 0px" },
        )
      : null;
    if (cover && io2) io2.observe(cover);
    return () => {
      if (t) clearTimeout(t);
      io.disconnect();
      io2?.disconnect();
    };
  }, [sel, coveredBy]);
  return on ? children : null;
}

export default function GLIslands() {
  return (
    <>
      <Near sel="#top">
        <HeroGL />
      </Near>
      <Near sel="[data-wd]">
        <WorksWater />
      </Near>
      <Near sel="#work" coveredBy="#about">
        <ExperienceWater />
      </Near>
      <Near sel="#about">
        <AboutWater />
      </Near>
      <Near sel="#contact">
        <GradientCanvas />
      </Near>
    </>
  );
}
