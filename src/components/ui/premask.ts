import type { CSSProperties } from "react";

/**
 * Opening reveal: the inline mask the reference's markup carries on the header and #top's layers (`data-premask`),
 * so they start hidden even before the stylesheet's `[data-rev]` rules apply. The motion layer (motion/opening.ts)
 * grows the circle through --vr / --vr2 and then strips these properties and the attribute. Under reduced motion the
 * stylesheet's !important `mask-image:none` wins; with JS off the `vnRevSafe` animation clears the mask at 4s.
 */
export function premask(v: "--vr" | "--vr2"): CSSProperties {
  const g = `radial-gradient(circle at var(--vx, 50%) var(--vy, 50%), #000 calc(var(${v}, 0px) - var(--vs, 90px)), transparent var(${v}, 0px))`;
  return { WebkitMaskImage: g, maskImage: g, WebkitMaskRepeat: "no-repeat", maskRepeat: "no-repeat" };
}
