"use client";

import { useEffect } from "react";
import { useMotion } from "@/motion/MotionProvider";
import { makeCanvas } from "../core/gl";
import { GradientField } from "../gradient/GradientField";
import { gradHub } from "../gradient/hub";

/**
 * The theme gradient (reference initGrad) for the Contact tide, cut to a torn shoreline along its top edge (motion/
 * sections.ts ContactTide moves it). Without WebGL the plain teal remains, with a straight edge.
 */
export default function GradientCanvas() {
  const m = useMotion();
  useEffect(() => {
    const host = document.querySelector<HTMLElement>("#contact [data-ct-water]");
    if (!host) return;
    const cv = makeCanvas({ "data-grad": "shore" });
    host.prepend(cv);
    const f = new GradientField(cv, true);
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
      host.classList.add("has-grad");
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
  }, [m]);
  return null;
}
