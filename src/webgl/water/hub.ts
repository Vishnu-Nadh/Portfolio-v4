import { CONTENT_MAX, FINE_POINTER, PROPS, WATER_CFG } from "@/config";
import { wHex } from "@/lib/color";
import { ORDER, type MotionEngine } from "@/motion/engine";
import type { WaterColors, WaterField } from "./WaterField";

// Port of the reference's initWater + renderWater, shared by every live WaterField (hero, Experience band, What I do
// pictures): one set of page pointer listeners, one frame callback, one idle clock (30fps after 20s without pointer
// input). Fields join while their island is mounted and leave when it unmounts; the listeners go with the last one.

type After = () => void;

class WaterHub {
  private m: MotionEngine;
  WF: WaterField[] = [];
  private col: WaterColors = { tint: [0.04, 0.29, 0.31], pal: [] };
  private wLast = performance.now();
  private wOdd = false;
  private wAcc = 0;
  private wY = -1;
  private rt: ReturnType<typeof setTimeout> | 0 = 0;
  private io: IntersectionObserver | null = null;
  private off: (() => void) | null = null;
  private after = new Set<After>();

  constructor(m: MotionEngine) {
    this.m = m;
  }

  /** Band and colour settings for one field (reference wSize), then resize it. */
  private configure(f: WaterField) {
    const C = WATER_CFG,
      fine = window.matchMedia(FINE_POINTER).matches,
      wide = window.innerWidth >= C.band.minWidth;
    const w = f.cv.clientWidth || 0;
    // the pale ribbed water, filling its section (draft wSize): any canvas with data-water-band="full" gets it, and
    // Experience on phones and tablets with reduced motion (otherwise its light runs there). "aware" is the same, but in
    // pools placed by the section (About, measureAbout), at its own DPR cap
    const kind = f.cv.getAttribute("data-water-band");
    f.aware = kind === "aware";
    if (f.aware) f.cap = window.innerWidth < 1024 ? 1.5 : 1;
    const full = f.aware || kind === "full" || (window.innerWidth < 1024 && this.m.reduce && !!f.cv.closest(".xp"));
    f.diagonal = kind === "corner";
    f.bandEnabled = (full || (fine && wide)) && kind !== "none";
    // past CONTENT_MAX the band keeps its edge where it falls on the centred content (40vw of the widest layout,
    // plus the extra side margin)
    const vw = window.innerWidth,
      bandVw = (Math.min(vw, CONTENT_MAX) * C.band.widthVw) / 100 + Math.max(0, (vw - CONTENT_MAX) / 2);
    f.bandW = full ? w : f.diagonal ? w * C.band.cornerSpread * 1.15 : Math.min(bandVw, w);
    f.bandHalf = C.band.cornerSpread;
    f.resize();
  }

  private readColors() {
    const cs = getComputedStyle(document.documentElement),
      col = (n: string) => wHex(cs.getPropertyValue(n)) || [0.04, 0.29, 0.31];
    this.col = { tint: col("--water-tint"), pal: [col("--water-band-1"), col("--water-band-2"), col("--water-band-3")] };
  }

  private size = () => {
    this.readColors();
    this.WF.forEach((f) => this.configure(f));
  };

  /** observe: track the canvas's own visibility (the What I do canvas is fixed; its island tracks the section). */
  add(f: WaterField, observe = true) {
    if (!this.WF.length) this.start();
    f.vis = false;
    this.WF.push(f);
    this.configure(f);
    if (observe) this.io?.observe(f.cv);
  }

  remove(f: WaterField) {
    this.io?.unobserve(f.cv);
    this.WF = this.WF.filter((x) => x !== f);
    if (!this.WF.length) this.stop();
  }

  /** Run after each water frame (the hero name capture). */
  onAfter(fn: After): () => void {
    this.after.add(fn);
    return () => this.after.delete(fn);
  }

  /** The hero's field (the one inside #top). */
  hero() {
    return this.WF.find((w) => w.cv.closest("#top")) || null;
  }

  private start() {
    const C = WATER_CFG;
    this.readColors();
    this.wLast = performance.now();
    this.wOdd = false;
    const onResize = () => {
      if (this.rt) clearTimeout(this.rt);
      this.rt = setTimeout(this.size, 200);
    };
    const onMove = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      this.wLast = performance.now();
      this.WF.forEach((f) => f.pointer(e));
    };
    const onOut = () => this.WF.forEach((f) => f.leave());
    const onDown = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      const t = e.target as Element | null;
      const el = t && t.closest ? t.closest("[data-ripple]") : null;
      this.wLast = performance.now();
      if (!el) {
        const hf = this.hero();
        if (hf && t && t.closest && t.closest("#top")) hf.dropAt(e.clientX, e.clientY, C.click.radius, C.click.strength);
        return;
      }
      const f = this.WF.find((w) => w.host.contains(el));
      if (f) f.ring(el);
    };
    window.addEventListener("resize", onResize);
    window.addEventListener("pointermove", onMove, { passive: true });
    document.addEventListener("pointerleave", onOut);
    document.addEventListener("pointerdown", onDown, { passive: true });
    this.io = new IntersectionObserver((es) =>
      es.forEach((e) => {
        const f = this.WF.find((w) => w.cv === e.target);
        if (f) {
          f.vis = e.isIntersecting;
          f.dirty = true;
        }
      }),
    );
    const unsub = this.m.add((dt) => this.render(dt), ORDER.water);
    this.off = () => {
      unsub();
      if (this.rt) clearTimeout(this.rt);
      this.rt = 0;
      this.io?.disconnect();
      this.io = null;
      window.removeEventListener("resize", onResize);
      window.removeEventListener("pointermove", onMove);
      document.removeEventListener("pointerleave", onOut);
      document.removeEventListener("pointerdown", onDown);
    };
  }

  private stop() {
    if (this.off) this.off();
    this.off = null;
  }

  private render(dt: number) {
    if (!this.WF.length || document.hidden) return;
    const idle = performance.now() - this.wLast > WATER_CFG.idleAfter * 1000;
    this.wOdd = !this.wOdd;
    // Owner fix (2026-12-11): never skip a frame while the page is scrolling. The What I do pictures are drawn on a
    // screen-fixed canvas, so a skipped frame left them a scroll step off their cells (wheel scrolling is not pointer
    // input, so the idle clock ran on). The idle clock and the sim's timing are unchanged.
    const y = window.scrollY,
      moving = y !== this.wY;
    this.wY = y;
    if (idle && this.wOdd && !moving) {
      this.wAcc += dt; // 30fps when idle
      return;
    }
    const d = dt + this.wAcc;
    this.wAcc = 0;
    const reduce = this.m.reduce,
      gone = this.m.stage.hero.gone ? this.hero() : null; // scrolled past the hero: its water and wash stop drawing
    this.WF.forEach((f) => {
      if (f.vis && f !== gone && (f.fixed || f.cv.offsetParent !== null)) f.frame(d, PROPS, this.col, reduce || !!(f.still && f.still()));
    });
    this.after.forEach((fn) => fn());
  }
}

const hubs = new WeakMap<MotionEngine, WaterHub>();
export function waterHub(m: MotionEngine): WaterHub {
  let h = hubs.get(m);
  if (!h) hubs.set(m, (h = new WaterHub(m)));
  return h;
}
export type { WaterHub };
