import { STAGE, STAGE_LIVE } from "@/config";
import { c01, EZ, ORDER, type MotionEngine } from "./engine";
import type { HeroMotion } from "./hero";

// The scroll stages (Motion draft measureStage, updStage, updHeroP). The hero holds for 1.25 screens while its full
// stop opens: the name parts like a pair of doors toward the left corners, the statement leaves by the lower right,
// the blooms thin out, and the coral square grows until it is the first picture of What I do. The stage heights are
// CSS (sections.css, the STAGE_LIVE / STAGE_PINNED queries); this reads the same queries. Without "live" (reduced
// motion, a phone on its side) the hero scrolls plainly and the full stop rests after "Nadh".

type Box = [number, number, number, number];

export class Stage {
  private liveMq = window.matchMedia(STAGE_LIVE);
  private H: {
    hw: HTMLElement;
    top: HTMLElement;
    pt: HTMLElement;
    img: HTMLImageElement;
    c: HTMLElement;
    desc: HTMLElement | null;
    role: HTMLElement | null;
    wash: HTMLElement[];
    ink: HTMLElement | null;
    base: HTMLElement | null;
    nblk: HTMLElement | null;
    /** The full stop at rest, in #top: left, top, right, bottom. */
    r0: Box | null;
    vw: number;
    vh: number;
    /** Last progress drawn (-1: draw on the next frame) and the pop it was drawn with. */
    p: number;
    pop: number;
  } | null = null;

  constructor(
    private m: MotionEngine,
    private hero: HeroMotion,
  ) {
    const q = <T extends HTMLElement>(s: string) => document.querySelector<T>(s);
    const hw = q("[data-hw]"),
      top = q("#top"),
      pt = q("[data-pt]"),
      img = q<HTMLImageElement>("[data-pt-img]"),
      c = q("[data-pt-c]");
    if (!hw || !top || !pt || !img || !c) return;
    this.H = {
      hw, top, pt, img, c,
      desc: q("#top .vn-desc"),
      role: q("#top .vn-role"),
      wash: Array.from(document.querySelectorAll<HTMLElement>("#top .vn-fb")),
      ink: q("#top .nb-k"),
      base: q("#top .vn-base"),
      nblk: q("#top [data-nblk]"),
      r0: null, vw: 1, vh: 1, p: -1, pop: -1,
    };
  }

  /** Measure, then follow the scroll every frame; returns the cleanup. */
  init(): () => void {
    if (!this.H) return () => {};
    this.measure();
    const un = this.m.add(() => this.update(), ORDER.stage);
    return () => {
      un();
      this.reset();
    };
  }

  /** After layout changes (fits, resize): the full stop's seat and the stage's size. Run after HeroMotion.measure. */
  measure() {
    const H = this.H,
      m = this.m,
      S = m.stage.hero;
    if (!H) return;
    const vh = m.sv(),
      vw = document.documentElement.clientWidth;
    S.live = this.liveMq.matches;
    H.vh = S.vh = vh;
    H.vw = S.vw = vw;
    // the full stop at rest: on the baseline after "Nadh"; on phones, the coral block under the V
    const tb = H.top.getBoundingClientRect(),
      nm = this.hero.nm;
    if (vw < 760 && H.nblk) {
      const b = H.nblk.getBoundingClientRect();
      H.r0 = [b.left, b.top - tb.top, b.right, b.bottom - tb.top];
    } else if (H.base) {
      const b = H.base.getBoundingClientRect(),
        fs = nm.fs[nm.fs.length - 1] || 100,
        z = fs * 0.155,
        x = b.left + fs * 0.05,
        y = b.bottom - tb.top;
      H.r0 = [x, y - z, x + z, y];
    } else H.r0 = [vw / 2, vh / 2, vw / 2, vh / 2];
    H.p = -1;
    if (S.live) this.update();
    else {
      S.gone = false;
      S.p = 0;
      this.updHeroP(0);
    }
  }

  private update() {
    const H = this.H,
      m = this.m,
      S = m.stage.hero;
    if (!H || !S.live || !H.r0) return;
    const vh = H.vh,
      s = -H.hw.getBoundingClientRect().top,
      p = c01(s / (STAGE.H * vh)),
      pop = this.hero.pop;
    if (Math.abs(p - H.p) > 0.0002 || pop !== H.pop) {
      H.p = p;
      H.pop = pop;
      this.updHeroP(p);
    }
    const gone = s > (STAGE.H + (m.stage.what.pinned ? 0.02 : 1.02)) * vh;
    if (gone !== S.gone) {
      S.gone = gone;
      if (!gone && m.heroWater) m.heroWater.dirty = true;
    }
  }

  // Hero: the full stop opens. The name parts like a pair of doors toward the left corners, the statement leaves by the
  // lower right, the blooms thin out, and the square grows until it is the first picture of What I do.
  private updHeroP(p: number) {
    const H = this.H!,
      m = this.m,
      S = m.stage.hero,
      nm = this.hero.nm,
      vw = H.vw,
      vh = H.vh;
    S.p = p;
    const e = EZ.inOut(c01((p - 0.06) / 0.94)),
      a = Math.pow(c01(p / 0.72), 1.7);
    if (nm.lines[0]) {
      const n0 = nm.lines[0].length;
      nm.chars.forEach((_c, i) => {
        const l2 = i >= n0,
          k = l2 ? i - n0 : i,
          n = l2 ? nm.chars.length - n0 : n0,
          far = (n - 1 - k) / Math.max(1, n - 1);
        nm.sx[i] = -a * vw * (l2 ? 0.34 + 0.3 * far : 0.42 + 0.5 * far);
        nm.sy[i] = a * vh * (l2 ? 0.16 + 0.05 * far : -0.12 - 0.06 * far);
      });
    }
    const op = 1 - c01((p - 0.28) / 0.34);
    if (H.role) {
      H.role.style.transform = p > 0 ? "translate3d(" + (-a * 0.5 * vw).toFixed(1) + "px," + (a * 0.3 * vh).toFixed(1) + "px,0)" : "";
      H.role.style.opacity = p > 0 ? op.toFixed(3) : "";
    }
    const dx = a * 0.34 * vw,
      dy = a * 0.3 * vh;
    S.dd = p > 0 ? [dx, dy] : [0, 0];
    if (H.desc) {
      H.desc.style.transform = p > 0 ? "translate3d(" + dx.toFixed(1) + "px," + dy.toFixed(1) + "px,0)" : "";
      H.desc.style.opacity = p > 0 ? op.toFixed(3) : "";
    }
    // the CSS blooms (no WebGL); the wash shader takes the same fade and zoom from S.p (webgl/islands/HeroGL)
    H.wash.forEach((w) => {
      w.style.opacity = p > 0 ? (1 - 0.75 * c01((p - 0.1) / 0.6)).toFixed(3) : "";
      w.style.transform = p > 0 ? "scale(" + (1 + 0.3 * a).toFixed(4) + ")" : "";
    });
    if (H.ink && H.ink.parentElement) H.ink.parentElement.style.visibility = p > 0 ? "hidden" : "";
    // the opening: each edge travels from the full stop to the edge of the screen
    const r = H.r0!,
      phone = vw < 760,
      z = phone ? (p > 0 ? 1 : 0) : this.hero.pop,
      mx = (r[0] + r[2]) / 2,
      my = (r[1] + r[3]) / 2;
    // it stays a true square while it is small, and only takes the screen's proportions as it fills it
    const w0 = (r[2] - r[0]) * z,
      h0 = (r[3] - r[1]) * z,
      w = w0 + (vw - w0) * e,
      mm = c01((e - 0.12) / 0.5),
      sm = mm * mm * (3 - 2 * mm),
      h = ((w * h0) / Math.max(1, w0)) * (1 - sm) * (e > 0 || w0 > 0 ? 1 : 0) + (h0 + (vh - h0) * e) * sm;
    const cx = mx + (vw / 2 - mx) * e,
      cy = my + (vh / 2 - my) * e,
      L = cx - w / 2,
      T = cy - h / 2,
      Rr = vw - cx - w / 2,
      B = vh - cy - h / 2;
    H.pt.style.clipPath = "inset(" + T.toFixed(1) + "px " + Rr.toFixed(1) + "px " + B.toFixed(1) + "px " + L.toFixed(1) + "px)";
    H.pt.style.visibility = z <= 0 ? "hidden" : "visible";
    const sc = 1 + 0.55 * (1 - e);
    S.rc = [L, T, w, h, sc];
    H.img.style.transform = "scale(" + sc.toFixed(4) + ")";
    if (m.heroWater) m.heroWater.dirty = true;
    H.c.style.opacity = (1 - EZ.soft(c01((e - 0.02) / 0.4))).toFixed(3);
  }

  /** Back to the authored page (unmount, development's double effects). */
  private reset() {
    const H = this.H,
      S = this.m.stage.hero;
    if (!H) return;
    [H.role, H.desc, ...H.wash].forEach((e) => {
      if (e) e.style.transform = e.style.opacity = "";
    });
    if (H.ink && H.ink.parentElement) H.ink.parentElement.style.visibility = "";
    H.pt.style.clipPath = H.pt.style.visibility = "";
    H.img.style.transform = H.c.style.opacity = "";
    const nm = this.hero.nm;
    nm.chars.forEach((_c, i) => {
      nm.sx[i] = nm.sy[i] = 0;
    });
    S.live = S.gone = false;
    S.p = 0;
    S.rc = null;
    S.dd = [0, 0];
  }
}
