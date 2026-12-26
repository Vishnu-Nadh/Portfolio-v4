import { STAGE, STAGE_LIVE, STAGE_PINNED } from "@/config";
import { c01, EZ, ORDER, type MotionEngine } from "./engine";
import type { HeroMotion } from "./hero";
import type { Reveals } from "./reveal";

// The scroll stages (Motion draft measureStage, updStage, updHeroP, openStop, dropStop, placeStop, placeWords,
// revealSheet, hideSheet, initWords, updFlow). The hero holds for 1.25 screens while its full stop opens: the name
// parts like a pair of doors toward the left corners, the statement leaves by the lower right, the blooms thin out, and
// the coral square grows until it is the first picture of What I do. From 1024px (and 600px tall) What I do is one held
// stage: each word ends in the coral full stop, which opens into the next picture; the last one drops into Impact.
// Phones and tablets scroll What I do as a page, each picture opening from a square window as it comes up. The stage
// heights are CSS (sections.css, the STAGE_LIVE / STAGE_PINNED queries); this reads the same queries. Without "live"
// (reduced motion, a phone on its side) the hero scrolls plainly and the full stop rests after "Nadh".

type Box = [number, number, number, number];
/** Impact's side of the falling full stop (motion layer, step 4): where its first block sits, and whether it waits. */
export type ImpactDrop = { dead: boolean; b0: Box | null; hold: boolean; cv: HTMLElement };

/** The pictures' shadow ink (rgb), its alpha set per frame. */
const SHADOW = "3,20,24";
/** How each word enters and steps aside, in screens. */
const IN = [[0.36, 0], [0, 0.26], [0.3, 0], [0, 0.18]],
  OUT = [[-0.42, 0], [0, -0.3], [-0.4, 0], [0, 0]];

export class Stage {
  private liveMq = window.matchMedia(STAGE_LIVE);
  private pinMq = window.matchMedia(STAGE_PINNED);
  /** Impact registers itself here (the falling full stop lands on its first block). */
  im: ImpactDrop | null = null;
  private wfIO: IntersectionObserver | null = null;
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
  private W: {
    sec: HTMLElement;
    sh: HTMLElement[];
    win: HTMLElement[];
    n: number;
    pinned: boolean | null;
    on: boolean[];
    tx: boolean[];
    /** Each sheet's full stop landing after its word, 0..1. */
    pop: number[];
    /** The full stop's seat after each word: x, baseline y, size (in the word's box). */
    sp: number[][];
    cur: number;
    stop: HTMLElement | null;
    txt: HTMLElement[];
    num: HTMLElement[];
    word: HTMLElement[];
    /** Each word's letters and its paper copy. */
    w: [HTMLElement, HTMLElement][];
    h2: HTMLElement | null;
    media: HTMLElement[];
    imgs: HTMLImageElement[];
    pos: number[][];
    /** Each picture's resting box and each word's resting place, measured from the CSS. */
    m: number[][];
    o: number[][];
    q: number;
    S: number;
    st: { r: Box; z: number; a: number } | null;
    drop: Box | "gone" | null;
    seen?: boolean;
    hid?: boolean;
    off?: boolean;
    pp?: boolean;
    hd: boolean;
    gen: number[];
  } | null = null;

  constructor(
    private m: MotionEngine,
    private hero: HeroMotion,
    private rv: Reveals,
  ) {
    const q = <T extends HTMLElement>(s: string) => document.querySelector<T>(s);
    const hw = q("[data-hw]"),
      top = q("#top"),
      pt = q("[data-pt]"),
      img = q<HTMLImageElement>("[data-pt-img]"),
      c = q("[data-pt-c]"),
      sec = q("[data-wd]");
    if (!hw || !top || !pt || !img || !c || !sec) return;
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
    const qa = <T extends HTMLElement>(s: string) => Array.from(sec.querySelectorAll<T>(s));
    const sh = qa(".sh"),
      wins = qa(".sh-win .sh-w"),
      imgs = qa<HTMLImageElement>("[data-wd-img]");
    this.W = {
      sec, sh, win: qa(".sh-win"), n: sh.length, pinned: null, on: sh.map(() => false), tx: [], pop: sh.map(() => 0), sp: [], cur: 0,
      stop: q("[data-wd-stop]"),
      txt: sh.map((e) => e.querySelector<HTMLElement>(".sh-txt")!),
      num: sh.map((e) => e.querySelector<HTMLElement>("[data-sh-num]")!),
      word: sh.map((e) => e.querySelector<HTMLElement>(".sh-word")!),
      w: sh.map((e, i) => [e.querySelector<HTMLElement>(".sh-word .sh-w")!, wins[i]] as [HTMLElement, HTMLElement]),
      h2: sec.querySelector("h2"),
      media: qa("[data-wd-media]"),
      imgs,
      pos: imgs.map((im) => (im.style.objectPosition || "50% 50%").split(/\s+/).map(parseFloat)),
      m: [], o: [], q: NaN, S: 0, st: null, drop: null, hd: false, gen: sh.map(() => 0),
    };
  }

  /** Measure, then follow the scroll every frame; returns the cleanup. Run after the text reveals have split. */
  init(): () => void {
    if (!this.H || !this.W) return () => {};
    this.measure();
    this.initWords();
    const un = this.m.add(() => {
      this.update();
      this.placeWords();
    }, ORDER.stage);
    return () => {
      un();
      this.wfIO?.disconnect();
      this.reset();
    };
  }

  /** After layout changes (fits, resize): the full stop's seat and the stages' sizes. Run after HeroMotion.measure. */
  measure() {
    const H = this.H,
      W = this.W,
      m = this.m,
      S = m.stage.hero,
      WS = m.stage.what;
    if (!H || !W) return;
    const vh = m.sv(),
      vw = document.documentElement.clientWidth,
      live = (S.live = this.liveMq.matches),
      pin = this.pinMq.matches;
    H.vh = S.vh = vh;
    H.vw = S.vw = vw;
    if (!live) W.media.forEach((md, i) => {
      md.style.clipPath = md.style.boxShadow = "";
      W.imgs[i].style.transform = "";
    });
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
    if (pin !== W.pinned) {
      W.word.forEach((w) => (w.style.transform = ""));
      W.imgs.forEach((im, i) => {
        im.style.transform = "";
        im.style.objectPosition = W.pos[i].join("% ") + "%";
      });
      W.win.forEach((w) => (w.style.visibility = ""));
      WS.geo = [];
      W.tx = [];
      W.pop.fill(0);
      W.st = W.drop = null;
      W.sh.forEach((e) => (e.style.clipPath = ""));
      W.txt.forEach((e) => (e.style.opacity = ""));
      W.num.forEach((e) => (e.style.opacity = e.style.transform = ""));
      if (W.h2) W.h2.style.opacity = "";
      if (W.stop) W.stop.style.visibility = "hidden";
      if (!pin) this.letGo();
      W.seen = W.hid = undefined;
      W.pinned = WS.pinned = pin;
      W.sec.classList.toggle("is-pinned", pin);
      W.on = W.sh.map(() => false);
      if (!pin) {
        W.sh.forEach((e) => (e.style.transform = e.style.visibility = ""));
        W.sec.style.visibility = "";
        H.top.style.visibility = "";
        W.media.forEach((md) => md.removeAttribute("style"));
        W.w.forEach((p) => p.forEach((x) => (x.style.transform = x.style.opacity = x.style.translate = "")));
        W.sh.forEach((e) => this.showLines(e));
        if (W.h2) this.rv.letters(W.h2).forEach((l) => (l.style.opacity = l.style.transform = ""));
      }
    }
    // a phone turned on its side stops being "live" without the stage changing: keep the class with it
    W.sec.classList.toggle("is-flow", live && !pin);
    W.S = STAGE.C + STAGE.rest + (W.n - 1) * (STAGE.open + STAGE.set + STAGE.rest);
    if (pin) {
      W.m = W.media.map((md) => {
        md.removeAttribute("style");
        return [md.offsetLeft, md.offsetTop, md.offsetWidth, md.offsetHeight];
      });
      W.o = W.word.map((w) => [w.offsetLeft, w.offsetTop]);
      W.q = NaN;
      // the full stop's seat: end of the word, on its baseline
      W.sp = W.word.map((w, k) => {
        const e = W.w[k][0],
          b = document.createElement("span");
        b.style.cssText = "display:inline-block;width:0;height:0";
        e.appendChild(b);
        const y = b.offsetTop + (b.offsetParent === e ? e.offsetTop : 0),
          fs = parseFloat(getComputedStyle(w).fontSize);
        e.removeChild(b);
        return [e.offsetLeft + e.offsetWidth + fs * 0.07, y, fs * 0.155];
      });
      W.on.forEach((on, k) => {
        if (!on) this.hideSheet(k);
      });
    }
    WS.gd = true;
    if (live) this.update();
    else {
      S.gone = false;
      S.p = 0;
      this.updHeroP(0);
    }
  }

  private update() {
    const H = this.H,
      W = this.W,
      m = this.m,
      S = m.stage.hero,
      WS = m.stage.what;
    if (!H || !W || !S.live || !H.r0) return;
    const vh = H.vh,
      vw = H.vw,
      s = -H.hw.getBoundingClientRect().top,
      p = c01(s / (STAGE.H * vh)),
      pop = this.hero.pop;
    if (Math.abs(p - H.p) > 0.0002 || pop !== H.pop) {
      H.p = p;
      H.pop = pop;
      this.updHeroP(p);
    }
    const gone = s > (STAGE.H + (W.pinned ? 0.02 : 1.02)) * vh;
    if (gone !== S.gone) {
      S.gone = gone;
      if (!gone && m.heroWater) m.heroWater.dirty = true;
    }
    if (!W.pinned) {
      this.updFlow();
      return;
    }
    const r = W.sec.getBoundingClientRect(),
      q = -r.top / vh,
      seen = r.top <= 0.5;
    if (seen !== W.seen) {
      W.seen = seen;
      W.sec.style.visibility = seen ? "visible" : "hidden";
    }
    const hid = r.top < -1;
    if (hid !== W.hid) {
      W.hid = hid;
      H.top.style.visibility = hid ? "hidden" : "";
    }
    const off = q < -0.02 || q > W.S + 1;
    if (off !== W.off) {
      W.off = off;
      WS.gd = true;
      if (off) this.letGo();
    }
    if (q < -0.6 || q > W.S + 1.1 || Math.abs(q - W.q) < 0.0003) return;
    W.q = q;
    // One sentence after another: each word ends in the coral full stop, the stop opens into the next picture, and that
    // picture settles into its place while its own word and copy arrive. op = opening, c = settling, per sheet.
    const n = W.n,
      op = [1],
      c = [EZ.inOut(c01(q / STAGE.C))];
    for (let k = 1; k < n; k++) {
      const a = q - STAGE.C - STAGE.rest - (k - 1) * (STAGE.open + STAGE.set + STAGE.rest);
      op[k] = c01(a / STAGE.open);
      c[k] = EZ.inOut(c01((a - STAGE.open) / STAGE.set));
    }
    op[n] = 0;
    W.st = null;
    let at = 0;
    for (let k = 0; k < n; k++) {
      const vis = seen && op[k] > 0 && op[k + 1] < 1,
        sh = W.sh[k],
        ck = c[k],
        nx = op[k + 1],
        md = W.media[k];
      sh.style.visibility = vis ? "visible" : "hidden";
      W.win[k].style.visibility = vis && op[k] >= 1 ? "visible" : "hidden";
      if (!vis) {
        const g = WS.geo[k];
        if (g) g.vis = false;
      } else {
        const O = op[k] < 1 ? this.openStop(k, op[k]) : null;
        if (O) W.st = O;
        WS.clip[k] = O ? O.r : [0, 0, vw, vh];
        sh.style.clipPath = O ? "inset(" + O.r[1].toFixed(1) + "px " + (vw - O.r[2]).toFixed(1) + "px " + (vh - O.r[3]).toFixed(1) + "px " + O.r[0].toFixed(1) + "px)" : "";
        // the picture arrives full-screen and settles into its place
        const m0 = W.m[k],
          mb = [m0[0] * ck, m0[1] * ck, vw + (m0[2] - vw) * ck, vh + (m0[3] - vh) * ck],
          z = O ? O.z : 1;
        // placed by transform from the sheet's corner, not by left/top: a moving box's position is a layout shift (CLS)
        // to the browser even while scrolling; its size alone is not (owner's change, 2026-12-26, to the draft)
        md.style.left = md.style.top = "0px";
        md.style.transform = "translate3d(" + mb[0].toFixed(1) + "px," + mb[1].toFixed(1) + "px,0)";
        md.style.width = mb[2].toFixed(1) + "px";
        md.style.height = mb[3].toFixed(1) + "px";
        // Architecture opens centred, like the hero's picture it takes over from, and lifts its crop a little as it settles,
        // so its tallest tower clears the header
        if (k === 0) W.imgs[0].style.objectPosition = "50% " + (50 - 5 * ck).toFixed(2) + "%";
        W.imgs[k].style.transform = z > 1.0005 ? "scale(" + z.toFixed(4) + ")" : "";
        // the word comes in with the settling, and steps aside when its full stop starts to open
        const o = W.o[k],
          a = Math.pow(c01(nx / 0.8), 1.6),
          I = IN[k],
          X = OUT[k],
          tx = ((1 - ck) * I[0] + a * X[0]) * vw,
          ty = ((1 - ck) * I[1] + a * X[1]) * vh;
        W.word[k].style.transform = "translate3d(" + tx.toFixed(1) + "px," + ty.toFixed(1) + "px,0)";
        WS.geo[k] = { vis, left: mb[0], top: mb[1], w: mb[2], h: mb[3], z, ox: o[0] + tx, oy: o[1] + ty, amt: c01((ck - 0.35) / 0.65) };
        WS.gd = true;
        const f = nx > 0 ? nx / 0.32 : k === n - 1 ? (q - W.S) / 0.13 : 0,
          fo = f > 0 ? (1 - c01(f)).toFixed(3) : "";
        W.txt[k].style.opacity = fo;
        // the number surfaces as the picture settles, drifts at a third of the word's pace, and leaves with the copy
        W.num[k].style.opacity = (EZ.soft(c01((ck - 0.5) / 0.5)) * (f > 0 ? 1 - c01(f) : 1)).toFixed(3);
        W.num[k].style.transform = "translate3d(" + (tx * 0.35).toFixed(1) + "px," + (ty * 0.35 + (1 - ck) * 0.1 * vh).toFixed(1) + "px,0)";
        if (k === 0 && W.h2) W.h2.style.opacity = fo;
        at = O ? (op[k] > 0.78 ? -1 : at) : ck < (k === 2 ? 0.3 : 0.75) ? -1 : k;
      }
      // its word rises once the picture has given way, its copy once the picture has cleared its column
      if (ck > 0.5 && op[k] >= 1 && !W.on[k]) {
        W.on[k] = true;
        this.revealSheet(k);
      } else if (ck < 0.12 && W.on[k]) {
        W.on[k] = false;
        this.hideSheet(k);
      }
      if (W.on[k] && !W.tx[k] && ck > 0.88) {
        W.tx[k] = true;
        this.revealTexts(k, 0);
      } else if (!W.on[k]) W.tx[k] = false;
    }
    WS.at = at;
    W.cur = 0;
    for (let k = 1; k < n; k++) if (op[k] >= 1) W.cur = k;
    this.dropStop(q);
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

  /** Where the full stop of sheet k rests: on the baseline, right after its word. */
  private stopRest(k: number): Box | null {
    const W = this.W!,
      g = this.m.stage.what.geo[k],
      p = W.sp[k];
    if (!g || !p) return null;
    const x = g.ox + p[0],
      y = g.oy + p[1];
    return [x, y - p[2], x + p[2], y];
  }

  // The full stop of sheet k-1 opening into picture k. Each opens in the manner of its subject: Performance shoots up and
  // down as a launch streak, then parts; UI/UX is drawn across the page like a brush stroke; Intelligence opens evenly.
  private openStop(k: number, p: number) {
    const W = this.W!,
      H = this.H!,
      vw = H.vw,
      vh = H.vh,
      p0 = W.sp[k - 1],
      o = W.o[k - 1],
      x = o[0] + p0[0],
      y = o[1] + p0[1] - p0[2],
      z = p0[2],
      first = EZ.inOut(c01(p / 0.52)),
      then = EZ.inOut(c01((p - 0.24) / 0.76));
    let r: Box, mv: number;
    if (k === 3) {
      const e = EZ.inOut(p),
        g = c01((e - 0.12) / 0.5),
        sm = g * g * (3 - 2 * g),
        w = z + (vw - z) * e,
        h = w * (1 - sm) + (z + (vh - z) * e) * sm,
        cx = x + z / 2 + (vw / 2 - x - z / 2) * e,
        cy = y + z / 2 + (vh / 2 - y - z / 2) * e;
      r = [cx - w / 2, cy - h / 2, cx + w / 2, cy + h / 2];
      mv = e;
    } else {
      const h = k === 1 ? then : first,
        v = k === 1 ? first : then;
      r = [x * (1 - h), y * (1 - v), x + z + (vw - x - z) * h, y + z + (vh - y - z) * v];
      mv = then;
    }
    r = [Math.max(0, r[0]), Math.max(0, r[1]), Math.min(vw, r[2]), Math.min(vh, r[3])];
    return { r, z: 1 + 0.4 * (1 - mv), a: 1 - EZ.soft(c01((mv - 0.03) / 0.4)) };
  }

  // The last full stop has no picture to open. As the page moves on it lets go of its word and drops into Impact, where it
  // becomes the single coral block that divides into 300.
  private dropStop(q: number) {
    const W = this.W!,
      H = this.H!,
      I = this.im,
      live = !!(I && !I.dead && I.b0),
      f = live ? c01((q - W.S) / 0.74) : 0;
    W.drop = null;
    if (live) {
      const hold = f < 1;
      if (hold !== I!.hold) {
        I!.hold = hold;
        I!.cv.style.opacity = hold ? "0" : "";
      }
    }
    if (f > 0) {
      if (f >= 1) W.drop = "gone";
      else {
        const a = this.stopRest(W.n - 1),
          y = (1 - (q - W.S)) * H.vh,
          b = I!.b0!,
          e = EZ.inOut(f),
          g = EZ.inOut(c01((f - 0.15) / 0.85));
        if (a) {
          const w = a[2] - a[0] + (b[2] - (a[2] - a[0])) * g,
            h = a[3] - a[1] + (b[3] - (a[3] - a[1])) * g,
            cx = (a[0] + a[2]) / 2 + (b[0] - (a[0] + a[2]) / 2) * e,
            cy = (a[1] + a[3]) / 2 + (b[1] + y - (a[1] + a[3]) / 2) * e;
          W.drop = [cx - w / 2, cy - h / 2, cx + w / 2, cy + h / 2];
        }
      }
    }
    this.m.stage.what.gd = true;
  }

  /** Impact's first block stops waiting for the full stop (the stage left, or stopped being one). */
  private letGo() {
    const I = this.im;
    if (I && I.hold) {
      I.hold = false;
      I.cv.style.opacity = "";
    }
  }

  // One element plays every full stop: resting after a word, opening into a picture, dropping into Impact.
  private placeStop() {
    const W = this.W!,
      el = W.stop;
    if (!el) return;
    let r: Box | null = null,
      a = 1;
    if (W.off) r = null;
    else if (W.st) {
      a = W.st.a;
      const o = a > 0.98 ? 0.7 : 0;
      r = [W.st.r[0] - o, W.st.r[1] - o, W.st.r[2] + o, W.st.r[3] + o];
    } else if (W.drop) r = W.drop === "gone" ? null : W.drop;
    else {
      const p = W.pop[W.cur],
        q = p > 0 && this.stopRest(W.cur);
      if (q) {
        const cx = (q[0] + q[2]) / 2,
          cy = (q[1] + q[3]) / 2,
          h = ((q[2] - q[0]) / 2) * p;
        r = [cx - h, cy - h, cx + h, cy + h];
      }
    }
    // like the letters, it is paper while it rests on a picture (UI/UX); it turns coral as it starts to open
    const pp = !W.st && !W.drop && W.cur === 2;
    if (pp !== W.pp) {
      W.pp = pp;
      el.style.backgroundColor = pp ? "var(--paper-2)" : "";
    }
    if (!r || a <= 0) {
      el.style.visibility = "hidden";
      return;
    }
    el.style.visibility = "visible";
    el.style.opacity = a.toFixed(3);
    el.style.transform = "translate3d(" + r[0].toFixed(2) + "px," + r[1].toFixed(2) + "px,0) scale(" + ((r[2] - r[0]) / 100).toFixed(5) + "," + ((r[3] - r[1]) / 100).toFixed(5) + ")";
  }

  // Places the word's paper copy over each picture (so its ink changes exactly at the edge) and tells the water to redraw.
  private placeWords() {
    const W = this.W,
      H = this.H,
      WS = this.m.stage.what;
    if (!W || !H || !W.pinned || !WS.gd) return;
    WS.gd = false;
    WS.pv++;
    this.placeStop();
    for (let k = 0; k < W.n; k++) {
      const g = WS.geo[k],
        w = W.win[k],
        md = W.media[k];
      if (!g || !g.vis) continue;
      const a = md.classList.contains("is-gl") ? 0 : g.amt * (k % 2 ? 1.5 : 1);
      md.style.boxShadow = a < 0.002 ? "" : "0 3px 10px rgba(" + SHADOW + "," + (0.12 * a).toFixed(3) + "), 0 18px 48px -10px rgba(" + SHADOW + "," + (0.24 * a).toFixed(3) + ")";
      // on a dark sheet the word is paper everywhere, so its copy covers the whole sheet and stays clear of the shadow
      const all = k % 2,
        x = all ? 0 : g.left,
        y = all ? 0 : g.top,
        bw = all ? H.vw : g.w,
        bh = all ? H.vh : g.h,
        iw = w.firstElementChild as HTMLElement,
        S = W.st && W.st.r;
      w.style.width = bw.toFixed(1) + "px";
      w.style.height = bh.toFixed(1) + "px";
      w.style.transform = "translate3d(" + x.toFixed(1) + "px," + y.toFixed(1) + "px,0)";
      // while the next picture opens, the copy has a hole where that picture is
      const hole = S && k === W.cur ? [S[0] - x, S[1] - y, S[2] - x, S[3] - y].map((v) => v.toFixed(1) + "px") : null;
      w.style.clipPath = hole
        ? "polygon(evenodd,0 0,100% 0,100% 100%,0 100%,0 0," + hole[0] + " " + hole[1] + "," + hole[0] + " " + hole[3] + "," + hole[2] + " " + hole[3] + "," + hole[2] + " " + hole[1] + "," + hole[0] + " " + hole[1] + ")"
        : "";
      // `translate`, so it composes with the reveal's own transform; not left/top, which would count as a layout shift
      iw.style.translate = (g.ox - x).toFixed(1) + "px " + (g.oy - y).toFixed(1) + "px";
    }
  }

  private showLines(el: Element) {
    el.querySelectorAll("[data-lines]").forEach((l) => this.rv.show(l));
  }

  private hideSheet(k: number) {
    const W = this.W!;
    W.gen[k]++;
    W.pop[k] = 0;
    this.m.stage.what.gd = true;
    W.w[k].forEach((x) => (x.style.opacity = "0"));
    W.sh[k].querySelectorAll("[data-lines]").forEach((l) => this.rv.hide(l));
  }

  // the flow version: each word surfaces once, as it comes into view
  private initWords() {
    const W = this.W!;
    if (this.m.reduce || W.pinned || !window.IntersectionObserver) return;
    W.w.forEach((p) => (p[0].style.opacity = "0"));
    W.num.forEach((e) => (e.style.opacity = "0"));
    const io = (this.wfIO = new IntersectionObserver(
      (es) =>
        es.forEach((en) => {
          if (!en.isIntersecting) return;
          io.unobserve(en.target);
          const i = W.word.indexOf(en.target as HTMLElement),
            x = W.w[i][0];
          if (W.pinned) return;
          this.m.tw(0.9, 0, EZ.out, (v) => {
            x.style.opacity = c01(v * 1.4).toFixed(3);
            x.style.transform = v >= 1 ? "" : "translateY(" + (30 * (1 - v)).toFixed(2) + "%)";
          });
          this.rv.warp(x, 0, 1.6, 22);
          this.m.tw(1.4, 0, EZ.soft, (v) => {
            if (!W.pinned) W.num[i].style.opacity = v >= 1 ? "" : v.toFixed(3);
          });
        }),
      { rootMargin: "0px 0px -12% 0px" },
    ));
    W.word.forEach((el) => io.observe(el));
  }

  private revealTexts(k: number, d: number) {
    Array.from(this.W!.sh[k].querySelectorAll<HTMLElement>("[data-lines]")).forEach((l, n) => this.rv.revealLines(l, d + n * 0.14));
  }

  private revealSheet(k: number) {
    const W = this.W!,
      m = this.m;
    this.hideSheet(k);
    const g = W.gen[k];
    if (k === 0 && !W.hd && W.h2) {
      W.hd = true;
      this.rv.revealHead(W.h2, 0);
    }
    const d = k === 0 ? 0.15 : 0,
      pr = W.w[k];
    m.tw(0.9, d, EZ.out, (v) => {
      if (W.gen[k] !== g) return;
      pr.forEach((x) => {
        x.style.opacity = c01(v * 1.4).toFixed(3);
        x.style.transform = v >= 1 ? "" : "translateY(" + (30 * (1 - v)).toFixed(2) + "%)";
      });
    });
    this.rv.warp(pr[0], d, 1.6, 34, pr[1]);
    // the sentence ends: the full stop lands after its word
    m.tw(0.5, d + 0.6, EZ.out, (v) => {
      if (W.gen[k] !== g) return;
      W.pop[k] = v;
      m.stage.what.gd = true;
    });
  }

  // phones and tablets: each picture opens from a square window as it comes up
  private updFlow() {
    const W = this.W!,
      vh = this.m.sv();
    W.media.forEach((md, i) => {
      const b = md.getBoundingClientRect();
      if (b.top > vh * 1.1 || b.bottom < -vh * 0.1) return;
      const v = EZ.soft(c01((vh - b.top) / (vh * 0.75))),
        d = c01((vh - b.top) / (vh + b.height)) - 0.5;
      md.style.boxShadow = "0 3px 10px rgba(" + SHADOW + ",.1), 0 14px 32px -8px rgba(" + SHADOW + ",.22)";
      W.imgs[i].style.transform = "scale(" + (1.25 - 0.17 * v).toFixed(4) + ") translateY(" + (d * -6).toFixed(2) + "%)";
    });
  }

  /** Back to the authored page (unmount, development's double effects). */
  private reset() {
    const H = this.H,
      W = this.W,
      S = this.m.stage.hero,
      WS = this.m.stage.what;
    if (!H || !W) return;
    [H.role, H.desc, ...H.wash].forEach((e) => {
      if (e) e.style.transform = e.style.opacity = "";
    });
    if (H.ink && H.ink.parentElement) H.ink.parentElement.style.visibility = "";
    H.pt.style.clipPath = H.pt.style.visibility = "";
    H.img.style.transform = H.c.style.opacity = "";
    H.top.style.visibility = "";
    const nm = this.hero.nm;
    nm.chars.forEach((_c, i) => {
      nm.sx[i] = nm.sy[i] = 0;
    });
    S.live = S.gone = false;
    S.p = 0;
    S.rc = null;
    S.dd = [0, 0];
    // What I do
    this.letGo();
    W.sec.classList.remove("is-pinned", "is-flow");
    W.sec.style.visibility = "";
    W.sh.forEach((e) => (e.style.clipPath = e.style.visibility = e.style.transform = ""));
    W.media.forEach((md) => md.removeAttribute("style"));
    W.imgs.forEach((im, i) => {
      im.style.transform = "";
      im.style.objectPosition = W.pos[i].join("% ") + "%";
    });
    W.word.forEach((w) => (w.style.transform = ""));
    W.w.forEach((p) => p.forEach((x) => (x.style.transform = x.style.opacity = x.style.translate = "")));
    W.win.forEach((w) => (w.style.visibility = w.style.width = w.style.height = w.style.transform = w.style.clipPath = ""));
    W.txt.forEach((e) => (e.style.opacity = ""));
    W.num.forEach((e) => (e.style.opacity = e.style.transform = ""));
    if (W.h2) W.h2.style.opacity = "";
    if (W.stop) W.stop.removeAttribute("style");
    W.pinned = null;
    W.gen = W.gen.map((g) => g + 1);
    Object.assign(WS, { pinned: false, at: -1, geo: [], clip: [], gd: true });
  }
}
