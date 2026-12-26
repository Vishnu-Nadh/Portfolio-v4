"use client";

import { useEffect } from "react";
import { useMotion } from "@/motion/MotionProvider";
import { makeCanvas } from "../core/gl";
import { GradientField } from "../gradient/GradientField";
import { gradHub } from "../gradient/hub";

/**
 * The theme gradient (reference initGrad) for Contact: the water band under the footer, whose torn shoreline stays the
 * SVG filter. Without WebGL the CSS colours remain.
 */
export default function GradientCanvas() {
  const m = useMotion();
  useEffect(() => {
    const host = document.querySelector<HTMLElement>("#contact [data-ct-water]");
    if (!host) return;
    const cv = makeCanvas({ "data-grad": "band" });
    host.prepend(cv);
    const f = new GradientField(cv);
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
