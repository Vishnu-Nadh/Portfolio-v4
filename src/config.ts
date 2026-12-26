// Tuning in one place (docs/design-guide.md: "config.ts mirroring the canvas's WATER_CFG"). Values are copied verbatim
// from reference/Motion-v3.dc.html (the motion draft, which keeps the canvas's values and adds its own); do not retune
// here without the owner.

/** The widest layout (px); past it the content is centred (styles/tokens.css --content-max). Owner's change, 2026-12-11. */
export const CONTENT_MAX = 1600;

/** Mouse-only behaviour is gated by this media query, never by width. */
export const FINE_POINTER = "(hover: hover) and (pointer: fine)";

/**
 * The scroll stages (Motion draft). "Live": the hero's full stop opens and Impact holds; "pinned": What I do and
 * Experience hold too. The same two queries set the stage heights in sections.css, so the page has its full length
 * before any script runs (a link to #work or a reload halfway lands in the right place).
 */
export const STAGE_LIVE = "(prefers-reduced-motion: no-preference) and (min-height: 520px)";
export const STAGE_PINNED = "(prefers-reduced-motion: no-preference) and (min-width: 1024px) and (min-height: 600px)";
/** Stage lengths in screens (draft stageCfg): the hero's opening; What I do's first settle, rest, then open + set per sheet. */
export const STAGE = { H: 1.25, C: 0.85, rest: 0.36, open: 0.85, set: 0.7 } as const;
/** Experience's held route (draft XW): its length and where each company button lands, in screens (newest first). */
export const WAY = { len: 4.9, stop: [3.8, 1.92, 0.98] } as const;


/**
 * The canvas's tunable props (data-props) at their defaults. The canvas code reads `props.x ?? CFG.y`, and every prop
 * has a default, so THESE are the values the approved design runs with (e.g. gradient speed 0.55 and warp 1.3, not
 * GRAD_CFG's 0.325 / 0.55).
 */
export const PROPS = {
  washSpeed: 0.6,
  waterGain: 10,
  waterShade: 1.1,
  waterSpeed: 0.3,
  waterDamping: 0.995,
  bandOpacity: 1,
  bandLens: 30,
  bandFlow: 16,
  bandCursor: 2.2,
  bandSweep: 2.2,
  bandChroma: 5,
  gradSpeed: 0.55,
  gradScale: 0.55,
  gradWarp: 1.3,
  gradCoral: 0.12,
  gradGrain: 0.025,
} as const;
export type Props = typeof PROPS;

export const WATER_CFG = {
  dprCap: 1.5,
  sim: { scale: 4, speed: 0.3, damping: 0.995, decay: 0.999, spongeTexels: 24, spongeMin: 0.94, gain: 10, step: 1 / 60 },
  pointer: { follow: 6, speedFull: 1100, minScale: 0.02, spacing: 12, maxPerFrame: 6, radius: 28, strength: 0.24 },
  shade: { e: 2, div: 4, k: 1.1, max: 0.3 },
  rings: { max: 8, speed: 150, wavelength: 36, height: 0.8, life: 2.2, trail: 0.72, trailStrength: 0.3 },
  bake: {
    stretch: 2.4, alpha: 0.2, fadeIn: 0.45, bayerCell: 4, levels: 3, contrast: 1.0, brightness: 0.0,
    glassAngle: 118.36, glassSize: 96.4, glassSmooth: 0.99, frost: 0.022, glassAmount: 490, bottomFade: 0.12,
  },
  band: {
    widthVw: 40, cornerSpread: 1 / 3, minWidth: 768, pitch: 150, lensDrift: 6, lensSmooth: 0.96, lensAmount: 30,
    sweepWidth: 0.2, sweepGain: 2.2, sweepRun: 4, sweepRest: 1.5,
    cursorR: 240, cursorGain: 2.2, cursorFollow: 0.15, cursorFade: 0.3,
    flowAmount: 16, flowScale: 240, flowRate: 0.5, refract: 36, chroma: 5, opacity: 1,
  },
  settle: 8, // seconds after the last drop: the sim is cleared and stops stepping
  text: { refract: 36, dispersion: 5 },
  works: { refract: 46, shade: 1.6 },
  click: { radius: 46, strength: 0.8 },
  reveal: { hold: 0.35, travel: 1.9, soft: 90, wobble: 9, dropRadius: 40, dropStrength: 0.8, entryAt: 0.12 },
  idleAfter: 20,
} as const;

export const GRAD_CFG = { dprCap: 1, speed: 0.325, scale: 0.55, warp: 0.55, coral: 0.12, grain: 0.025, shoreAmp: 30, shoreTilt: 2 } as const;

/** Menu reveal circle: feather and rim ripple (reference initMenu). */
export const MENU_CFG = { soft: 90, amp: 26, open: 1.05, close: 0.8, closeDelay: 0.08 } as const;
