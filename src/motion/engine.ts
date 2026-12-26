import type Lenis from "lenis";
import { STAGE, WATER_CFG } from "@/config";

// The page's single motion scheduler, ported from the reference canvas's Component (componentDidMount loop,
// tw/runTweens, EZ, goTo). One requestAnimationFrame drives Lenis, the tween runner and every registered callback;
// nothing else in the app calls requestAnimationFrame.

/** Motion vocabulary (reference EZ, matching v8's GSAP eases). */
export const EZ = {
  lin: (t: number) => t,
  out: (t: number) => 1 - Math.pow(1 - t, 5),
  expo: (t: number) => (t >= 1 ? 1 : 1 - Math.pow(2, -10 * t)),
  inOut: (t: number) => (t < 0.5 ? 8 * t * t * t * t : 1 - Math.pow(-2 * t + 2, 4) / 2),
  soft: (t: number) => 1 - Math.pow(1 - t, 3),
  exit: (t: number) => t * t * t,
} as const;
type Ease = (t: number) => number;

export const c01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);

/** The opening picture's box in #top while the hero's full stop opens: left, top, width, height, and its image scale. */
export type PortalRect = [number, number, number, number, number];

/**
 * One What I do picture on the pinned stage, in screen px: its box, its image scale, where its word sits (ox, oy) and
 * how far it has settled into its sheet (amt: its shadow). vis: drawn this frame.
 */
export type WhatGeo = { vis: boolean; left: number; top: number; w: number; h: number; z: number; ox: number; oy: number; amt: number };

/**
 * Experience's light (motion/way.ts writes it, the Experience water draws it). on: the pinned route is drawn; pts the
 * route in world px [x, y, distance, spacing]; cam [x, y, zoom]; s how far the light has come; hp the light on screen;
 * R the night's reach from it; far the pull-back, 0..1. v counts changes. light: the water draws it (else the SVG
 * route shows); drop: the water's drop, while it runs. trail: phones and tablets, the straight line (x, top, length)
 * down the margin; the water's canvas rides with the page (cam[1]) and is ch tall (written by the water).
 */
export type WayState = {
  on: boolean;
  pinned: boolean;
  trail: boolean;
  line: [number, number, number] | null;
  ch: number;
  pts: number[][];
  cam: [number, number, number] | null;
  s: number;
  hp: [number, number];
  R: number;
  far: number;
  W: number;
  V: number;
  v: number;
  light: boolean;
  drop: ((x: number, y: number, radius: number, strength: number) => void) | null;
};

type Tween = { t: number; dur: number; ease: Ease; fn?: (v: number) => void; done?: () => void };
type FrameFn = (dt: number, now: number) => void;

/** Callback order inside a frame, as in the reference loop (lenis, tweens, then these). */
export const ORDER = {
  stage: 5,
  impact: 10,
  work: 20,
  about: 22,
  tide: 23,
  washClock: 25,
  water: 30,
  grad: 40,
  menu: 50,
  header: 60,
  covers: 70,
  hero: 80,
  cursor: 90,
} as const;

/** The opening reveal's circle as a WebGL field draws its rim (reference f.rev): centre, radius, feather, wobble. */
export type RevealRim = { x: number; y: number; r: number; f: number; w: number; paper: [number, number, number] | null };
/** What the opening reveal needs from the hero's water field (step 5 registers it). */
interface RevealTarget {
  rev: RevealRim | null;
  dirty: boolean;
  drop(x: number, y: number, radius: number, strength: number): void;
}

export class MotionEngine {
  lenis: Lenis | null = null;
  private runId = 0;
  /** The opening reveal is running (the GL name capture waits for it, as the reference's captureHero gate). */
  revealing = false;
  /** The hero's water field while WebGL runs; null without it (the reveal then has no rim wobble). */
  heroWater: RevealTarget | null = null;
  private hwSettled = false;
  private hwWait: (() => void)[] = [];
  /** The hero water island reports its field (or null: no WebGL, or it went away). */
  setHeroWater(f: RevealTarget | null) {
    this.heroWater = f;
    this.hwSettled = true;
    this.hwWait.splice(0).forEach((r) => r());
  }
  /** Resolves once the hero water island has reported, so the opening reveal can draw its rim from the start. */
  whenHeroWater(): Promise<void> {
    return this.hwSettled ? Promise.resolve() : new Promise((r) => this.hwWait.push(r));
  }
  private revDone = false;
  private revWait: (() => void)[] = [];
  /** The opening reveal has finished (or was skipped). */
  setRevealed() {
    this.revDone = true;
    this.revWait.splice(0).forEach((r) => r());
  }
  /** Resolves after the opening reveal, for work that would stutter it (e.g. compiling another field's shaders). */
  whenRevealed(): Promise<void> {
    return this.revDone ? Promise.resolve() : new Promise((r) => this.revWait.push(r));
  }
  /**
   * The scroll stages' shared state (Motion draft), read by the header, the cursor and the WebGL islands.
   * hero: the full stop opening, p 0..1; gone once the hero is scrolled past (its water and wash stop drawing); rc the
   * opening picture's box and dd the statement's own movement, for the hero water's portal. what: the sheet at rest,
   * -1 while a picture fills the screen; geo and clip (each picture and the part of the screen its sheet shows) for
   * the pictures' water, pv counting the stage's moves, gd asking the stage to place again. impact: live while its
   * squares hold the screen. way: Experience's light (WayState). night: how dark Experience is, 0..1.
   */
  stage = {
    hero: { live: false, p: 0, gone: false, rc: null as PortalRect | null, dd: [0, 0] as [number, number], vw: 1, vh: 1 },
    what: { pinned: false, at: -1, geo: [] as (WhatGeo | undefined)[], clip: [] as number[][], pv: 0, gd: true },
    impact: { live: false },
    way: { on: false, pinned: false, trail: false, line: null, ch: 0, pts: [], cam: null, s: 0, hp: [0, 0], R: 0, far: 0, W: 1, V: 1, v: 0, light: false, drop: null } as WayState,
    night: 0,
  };

  /**
   * The height of the sticky stages (100svh), from a hidden probe: a phone's address bar sliding away never changes
   * it. Cached until svReset() (the resize handler calls it).
   */
  sv(): number {
    let p = this.svProbe;
    if (!p) {
      p = this.svProbe = document.createElement("div");
      p.setAttribute("aria-hidden", "true");
      p.style.cssText = "position:fixed;left:0;top:0;width:0;height:100vh;height:100svh;visibility:hidden;pointer-events:none";
      document.body.appendChild(p);
      this.svH = 0;
    }
    return this.svH || (this.svH = p.offsetHeight || window.innerHeight);
  }
  svReset() {
    this.svH = 0;
  }
  private svProbe: HTMLDivElement | null = null;
  private svH = 0;

  /** Shared UI state other parts read (the header stays shown while the menu is open). */
  menuOpen = false;
  /** The hero entry state (the wash shader reads intro; the GL name waits for the entry to finish). */
  hero: { intro: number; tlDone: boolean; tlDoneAt: number } | null = null;
  setHero(h: MotionEngine["hero"]) {
    this.hero = h;
  }

  /**
   * At rest: no pointer, wheel, touch, key or scroll input for `sec` seconds (default: the reference's idleAfter, 20s).
   * The wash and the page gradients stop drawing then (guide: 0 draws when nothing moves); input wakes them.
   */
  idle(sec: number = WATER_CFG.idleAfter): boolean {
    return performance.now() - this.lastInput > sec * 1000;
  }
  private lastInput = typeof performance !== "undefined" ? performance.now() : 0;
  private onInput = () => {
    this.lastInput = performance.now();
  };
  private static INPUTS = ["pointermove", "pointerdown", "wheel", "touchstart", "keydown", "scroll"] as const;

  private tws: Tween[] = [];
  private subs: { order: number; fn: FrameFn }[] = [];
  private raf = 0;
  private last = 0;
  private running = false;
  private reduceMq: MediaQueryList | null = null;

  /** prefers-reduced-motion, read once on first use (the reference reads it once at mount). */
  get reduce(): boolean {
    if (typeof window === "undefined") return false;
    if (!this.reduceMq) this.reduceMq = window.matchMedia("(prefers-reduced-motion: reduce)");
    return this.reduceMq.matches;
  }

  /** Register a per-frame callback; returns an unsubscribe. */
  add(fn: FrameFn, order = 100): () => void {
    const s = { order, fn };
    this.subs.push(s);
    this.subs.sort((a, b) => a.order - b.order);
    return () => {
      this.subs = this.subs.filter((x) => x !== s);
    };
  }

  /** Tiny tween runner (stands in for GSAP): dur and delay in seconds; fn gets the eased progress. */
  tw(dur: number, delay: number, ease: Ease, fn?: (v: number) => void, done?: () => void) {
    this.tws.push({ t: -delay, dur, ease, fn, done });
  }

  private runTweens(dt: number) {
    if (!this.tws.length) return;
    const cur = this.tws,
      keep: Tween[] = [];
    this.tws = [];
    for (const o of cur) {
      o.t += dt;
      if (o.t < 0) {
        keep.push(o);
        continue;
      }
      const p = o.dur > 0 ? c01(o.t / o.dur) : 1;
      if (o.fn) o.fn(o.ease(p));
      if (p >= 1) {
        if (o.done) o.done();
      } else keep.push(o);
    }
    this.tws = keep.concat(this.tws);
  }

  start() {
    if (this.running) return;
    this.running = true;
    // Lenis: smoothed wheel scrolling on the real page scroll (sticky, anchors and keyboard keep working);
    // touch stays native, and reduced motion keeps the browser's own scrolling (and never loads it). Loaded after
    // hydration, off the first-load bundle; until it lands the browser scrolls natively.
    if (!this.reduce) {
      const run = ++this.runId;
      import("lenis")
        .then(({ default: L }) => {
          if (!this.running || run !== this.runId) return;
          this.lenis = new L({ autoRaf: false, lerp: 0.085, wheelMultiplier: 0.9, anchors: false });
        })
        .catch(() => {
          this.lenis = null;
        });
    }
    this.lastInput = performance.now();
    MotionEngine.INPUTS.forEach((t) => window.addEventListener(t, this.onInput, { passive: true, capture: true }));
    this.last = performance.now();
    const loop = (now: number) => {
      if (!this.running) return;
      this.raf = requestAnimationFrame(loop);
      const dt = Math.min(0.05, Math.max(0, (now - this.last) / 1000));
      this.last = now;
      if (this.lenis) this.lenis.raf(now);
      this.runTweens(dt);
      for (const s of this.subs) s.fn(dt, now);
    };
    this.raf = requestAnimationFrame(loop);
  }

  stop() {
    this.running = false;
    this.runId++;
    cancelAnimationFrame(this.raf);
    MotionEngine.INPUTS.forEach((t) => window.removeEventListener(t, this.onInput, { capture: true }));
    if (this.lenis) {
      this.lenis.destroy();
      this.lenis = null;
    }
    this.tws = [];
    if (this.svProbe) this.svProbe.remove();
    this.svProbe = null;
    this.svH = 0;
  }

  /** Scroll to y (page px): Lenis when it runs, else native (smooth unless reduced motion). */
  scrollTo(y: number, duration: number, force = false) {
    if (this.lenis) this.lenis.scrollTo(y, { duration, force });
    else window.scrollTo({ top: y, behavior: this.reduce ? "auto" : "smooth" });
  }

  /**
   * Scroll to a section by its place in the page, not its box on screen: held (sticky) sections report their stuck
   * position, so their wrapper is measured instead; the hero is always the very top. Focus moves to the section.
   */
  goTo(el: HTMLElement) {
    let y = 0;
    if (el.id !== "top") {
      const t =
        el.hasAttribute("data-cover-held") && el.parentElement && el.parentElement.classList.contains("vn-stack")
          ? el.parentElement
          : el;
      y = t.getBoundingClientRect().top + window.scrollY;
    }
    // into the held stages: What I do just after its first picture has settled
    if (el.id === "what" && this.stage.what.pinned) y += (STAGE.C + 0.1) * window.innerHeight;
    // Impact once its single block has begun to divide
    if (el.id === "impact" && this.stage.impact.live) y += 0.3 * window.innerHeight;
    // Experience as its first role is lit
    if (el.id === "work" && this.stage.way.pinned) y += 0.98 * this.sv();
    y = Math.max(0, Math.round(y));
    this.scrollTo(y, 1.2, true);
    if (!el.hasAttribute("tabindex")) el.setAttribute("tabindex", "-1");
    try {
      el.focus({ preventScroll: true });
    } catch {}
  }
}
