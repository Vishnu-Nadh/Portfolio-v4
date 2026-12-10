"use client";

import { useEffect } from "react";
import { useMotion } from "@/motion/MotionProvider";
import { makeCanvas } from "../core/gl";
import { GradientField } from "../gradient/GradientField";
import { gradHub } from "../gradient/hub";

/**
 * The theme gradient (reference initGrad) for About ("about": the section's background) or Contact ("band": the
 * water band under the footer, whose torn shoreline stays the SVG filter). Without WebGL the CSS colours remain.
 */
export default function GradientCanvas({ kind }: { kind: "about" | "band" }) {
  const m = useMotion();
  useEffect(() => {
    const host = document.querySelector<HTMLElement>(kind === "about" ? "#about" : "#contact [data-ct-water]");
    if (!host) return;
    const cv = makeCanvas({ "data-grad": kind === "band" ? "band" : "" }, kind === "about" ? "ab-grad" : undefined);
    host.prepend(cv);
    const f = new GradientField(cv, false);
    const hub = gradHub(m);
    let added = false,
      dead = false;
    // shown once its shader has linked (compiled off the main thread); the CSS colours stay until then
    f.ready.then((ok) => {
      if (dead) return;
      if (!ok) {
        f.dispose();
        cv.remove();
        return;
      }
      if (kind === "band") host.classList.add("has-grad");
      f.onLost = () => host.classList.remove("has-grad");
      hub.add(f);
      added = true;
    });
    return () => {
      dead = true;
      if (added) hub.remove(f);
      host.classList.remove("has-grad");
      f.dispose();
      cv.remove();
    };
  }, [m, kind]);
  return null;
}
