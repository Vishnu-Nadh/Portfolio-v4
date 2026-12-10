"use client";

import { useEffect } from "react";
import { useMotion } from "@/motion/MotionProvider";
import { makeCanvas } from "../core/gl";
import { waterHub } from "../water/hub";
import { WaterField } from "../water/WaterField";

const BAND_SRC = "/images/what-architecture.webp";

/**
 * Experience water (the reference's [data-water] canvas in .xp-stage): the ribbed-glass band baked from the first
 * What I do picture plus the pointer's ripples and press rings. Desktop shows it while the section is pinned; phones
 * and tablets get it full-bleed behind the roles. Without WebGL the stage keeps its plain background.
 */
export default function ExperienceBand() {
  const m = useMotion();
  useEffect(() => {
    const stage = document.querySelector<HTMLElement>("#work .xp-stage");
    if (!stage) return;
    const cv = makeCanvas({ "data-water": "" }, "xp-water");
    stage.prepend(cv); // first in the stage: on phones it is a sticky full-screen layer in the flow
    const f = new WaterField(cv, stage, BAND_SRC);
    const hub = waterHub(m);
    let added = false,
      dead = false;
    // added once its shaders have linked (compiled off the main thread); dropped if they never do
    f.ready.then((ok) => {
      if (dead) return;
      if (!ok) {
        f.dispose();
        cv.remove();
        return;
      }
      hub.add(f);
      added = true;
    });
    return () => {
      dead = true;
      if (added) hub.remove(f);
      f.dispose();
      cv.remove();
    };
  }, [m]);
  return null;
}
