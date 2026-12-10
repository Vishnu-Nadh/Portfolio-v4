"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { MotionEngine } from "./engine";

const MotionContext = createContext<MotionEngine | null>(null);

/** The engine every client island registers with. */
export function useMotion(): MotionEngine {
  const m = useContext(MotionContext);
  if (!m) throw new Error("useMotion must be used inside <MotionProvider>");
  return m;
}

/**
 * Root motion layer: owns the one rAF loop, Lenis and the tween runner, and the page's in-page anchor scrolling.
 * Holds no content. The engine is created during render (no window access) so islands, whose effects run before
 * this one, can register first; it starts here.
 */
export default function MotionProvider({ children }: { children: ReactNode }) {
  const [engine] = useState(() => new MotionEngine());

  useEffect(() => {
    engine.start();
    // in-page anchors: scroll to the section's place in the page (held sections by their wrapper), focus it
    const onClick = (e: MouseEvent) => {
      const a = e.target instanceof Element ? e.target.closest('a[href^="#"]') : null;
      if (!a || e.defaultPrevented) return;
      const id = a.getAttribute("href") ?? "";
      if (id.length < 2) return;
      let el: HTMLElement | null = null;
      try {
        el = document.querySelector<HTMLElement>(id);
      } catch {}
      if (!el) return;
      e.preventDefault();
      engine.goTo(el);
    };
    document.addEventListener("click", onClick);
    return () => {
      document.removeEventListener("click", onClick);
      engine.stop();
    };
  }, [engine]);

  return <MotionContext.Provider value={engine}>{children}</MotionContext.Provider>;
}
