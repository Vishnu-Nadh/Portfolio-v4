import { STAGE_PINNED, WAY } from "@/config";
import { tokenRgb } from "@/lib/color";
import { c01, EZ, ORDER, type MotionEngine } from "./engine";
import type { Reveals } from "./reveal";
import type { CoverParallax } from "./sections";

// Experience (Motion draft initWork, measureWork, updWork, revealWork, goWork, initWay, measureWay, updWay, clearWay,
// measureTrail, updTrail, clearTrail).
// Desktop (STAGE_PINNED): the section holds for 4.9 screens while a light crosses dark water. One long path through a
// world about 2.7 screens wide and 2.3 high; the coral square carries the light along it, the camera follows from the
// first role to now, stops at each company, climbs the four DevOn steps, then pulls back until the whole route is in
// view. Everything is a function of scroll, so it runs backwards just as well. The water and the route are drawn by
// the Experience water island (webgl/islands/ExperienceWater.tsx) from m.stage.way; without WebGL the SVG route shows
// on the plain night colour. The section's height is CSS (sections.css, the STAGE_PINNED query).
// Phones and tablets (.is-trail): the same light on the same night water, told simply. The section keeps its natural
// height and scroll; the path is one straight line down the left margin, from the first role to the latest (the roles
// are shown oldest first, the DOM stays newest first). The light keeps to the middle of the screen; each year brightens
// and each promotion lights up as it gets there. Reduced motion: the roles stacked in plain flow.

type Pt = number[];
/** A scroll key, in screens: [at, camera x, y, zoom, place on the path, year x, y, scale, opacity]. */
type Key = number[];

export class Way {
  pinned = false;
  on = -1;
  private pinMq = window.matchMedia(STAGE_PINNED);
  private first = false;
  private sec: HTMLElement;
  private items: HTMLElement[];
  private btns: HTMLButtonElement[];
  private h2: HTMLElement | null;
  private year: HTMLElement | null;
  private sq: HTMLElement | null;
  private nodes: HTMLElement[];
  private li: HTMLElement[];
  private pb: SVGPathElement | null;
  private pp: SVGPathElement | null;
  private g: SVGGElement | null;
  private W = 1;
  private V = 1;
  private L = 0;
  private pts: Pt[] = [];
  private at: Record<string, number> = {};
  private keys: Key[] = [];
  private home: [number, number] = [0, 0];
  private pos: [number, number][] = [];
  private q: number | null = null;
  private hx: number | null = null;
  private hs = 0;
  private dark: boolean | null = null;
  private bgNight = false;
  private bgSet: boolean | null = null;
  private light = false;
  private y = 0;
  private yr = 0;
  private lit: (boolean | undefined)[] = [];
  // the trail
  private trail = false;
  private box: HTMLElement | null;
  private lis: HTMLElement[] = [];
  private mn: HTMLElement[] = [];
  private mlit: (boolean | null)[] = [];
  private tItems: HTMLElement[] = [];
  private ms: number[] = [];
  private end = 0;
  private endY = 0;
  private line: [number, number, number] = [0, 0, 0];
  private H = 0;
  private ts: number | null = null;
  private ths: number | null = null;
  private cy = 0;
  private nr = 0;

  constructor(
    private m: MotionEngine,
    sec: HTMLElement,
    private rv: Reveals,
    private covers: CoverParallax,
  ) {
    this.sec = sec;
    const q = <T extends Element>(s: string) => sec.querySelector<T>(s);
    this.items = Array.from(sec.querySelectorAll<HTMLElement>("[data-xp-item]"));
    this.btns = Array.from(sec.querySelectorAll<HTMLButtonElement>("[data-xp-go]"));
    this.h2 = q<HTMLElement>("h2");
    this.year = q<HTMLElement>("[data-xw-year]");
    this.sq = q<HTMLElement>("[data-xw-sq]");
    this.nodes = Array.from(sec.querySelectorAll<HTMLElement>(".xw-n:not(.xw-m)"));
    this.li = Array.from(sec.querySelectorAll<HTMLElement>(".xp-index li"));
    this.pb = q<SVGPathElement>(".xw-b");
    this.pp = q<SVGPathElement>(".xw-p");
    this.g = q<SVGGElement>(".xw-svg g");
    this.box = q<HTMLElement>(".xp-items");
  }

  init(): () => void {
    const clicks = this.btns.map((b, i) => {
      const f = () => this.go(i);
      b.addEventListener("click", f);
      return () => b.removeEventListener("click", f);
    });
    this.measure();
    const off = this.m.add((dt) => this.update(dt), ORDER.work);
    return () => {
      clicks.forEach((c) => c());
      off();
      this.clearTrail();
      this.clearWay();
      this.mn.forEach((e) => e.remove());
      this.mn = [];
      this.sec.classList.remove("is-pinned");
      this.items.forEach((el) => el.classList.remove("is-on"));
      this.btns.forEach((b) => {
        b.classList.remove("is-on");
        b.removeAttribute("aria-current");
      });
      [this.year, this.sq, ...this.nodes].forEach((e) => {
        if (e) e.style.transform = e.style.opacity = "";
      });
      this.nodes.forEach((e) => e.classList.remove("is-lit"));
      [this.pb, this.pp].forEach((p) => {
        if (p) {
          p.removeAttribute("d");
          p.style.cssText = "";
        }
      });
      this.g?.removeAttribute("transform");
      this.m.stage.way.pinned = false;
    };
  }

  measure() {
    const pin = this.pinMq.matches,
      trail = !pin && !this.m.reduce && window.innerWidth < 1024;
    if (pin !== this.pinned) {
      this.pinned = pin;
      this.sec.classList.toggle("is-pinned", pin);
      this.on = -1;
      this.items.forEach((el) => {
        el.classList.remove("is-on");
        if (!pin) el.querySelectorAll("[data-lines]").forEach((l) => this.rv.show(l));
      });
      this.btns.forEach((b) => {
        b.classList.remove("is-on");
        b.removeAttribute("aria-current");
      });
    }
    this.m.stage.way.pinned = pin;
    if (!trail) this.clearTrail();
    if (pin) this.measureWay();
    else {
      if (!trail || !this.trail) this.clearWay();
      if (trail) {
        this.sec.classList.add("is-trail");
        this.measureTrail();
      }
    }
    this.update(0.016);
  }

  /** Role change: the incoming role is set back to hidden and its lines rise in, in reading order. */
  reveal(el: HTMLElement) {
    const L = Array.from(el.querySelectorAll<HTMLElement>("[data-lines]")).filter((l) => l.offsetParent !== null);
    if (this.m.reduce || !L.some((l) => this.rv.words(l).length)) {
      L.forEach((l) => this.rv.show(l));
      return;
    }
    L.forEach((l) => this.rv.hide(l));
    L.forEach((l, n) => this.rv.revealLines(l, (this.first ? 0 : 0.26) + (n ? 0.3 + (n - 1) * 0.2 : 0)));
    this.first = false;
  }

  update(dt: number) {
    if (this.trail) {
      this.updTrail(dt);
      return;
    }
    if (!this.pinned) return;
    const r = this.sec.getBoundingClientRect(),
      vh = this.m.sv();
    if (r.bottom < -vh * 0.2 || r.top > vh * 1.2) return;
    this.updWay(r.top);
  }

  go(i: number) {
    const top = this.sec.getBoundingClientRect().top + window.scrollY;
    this.m.scrollTo(this.pinned ? top + WAY.stop[i] * this.m.sv() : top, 1.1);
  }

  // ---------- the route ----------
  private measureWay() {
    const W = (this.W = document.documentElement.clientWidth),
      V = (this.V = this.m.sv());
    // the path, in screens; the stations are where the light rests
    const P: (number | string)[][] = [
      [-0.16, 0.74], [0.10, 0.70], [0.33, 0.60, "a"], [0.55, 0.69], [0.82, 0.755], [1.10, 0.66], [1.36, 0.58], [1.66, 0.50], [1.83, 0.24, "b"], [1.90, -0.06], [2.02, -0.32],
      [2.14, -0.49, "c"], [2.215, -0.505], [2.235, -0.67, "d"], [2.31, -0.685], [2.33, -0.85, "e"], [2.405, -0.865], [2.425, -1.03, "f"], [2.50, -1.12], [2.60, -1.44],
    ];
    const pts: Pt[] = [],
      at: Record<string, number> = {},
      M = 12;
    let L = 0;
    for (let i = 0; i < P.length - 1; i++) {
      const a = P[Math.max(0, i - 1)] as number[],
        b = P[i] as number[],
        c = P[i + 1] as number[],
        d = P[Math.min(P.length - 1, i + 2)] as number[];
      for (let j = 0; j < M; j++) {
        const t = j / M,
          t2 = t * t,
          t3 = t2 * t,
          f = (k: number) => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t2 + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t3),
          x = f(0) * W,
          y = f(1) * V,
          o = pts[pts.length - 1];
        if (o) L += Math.hypot(x - o[0], y - o[1]);
        pts.push([x, y, L]);
        if (j === 0 && P[i][2]) at[P[i][2] as string] = L;
        if (i === 1 && j === 0) at.s = L;
      }
    }
    pts.forEach((p, i) => {
      const a = pts[Math.max(0, i - 1)],
        b = pts[Math.min(pts.length - 1, i + 1)];
      let t = Math.atan2(b[1] - p[1], b[0] - p[0]) - Math.atan2(p[1] - a[1], p[0] - a[0]);
      t = Math.abs(Math.atan2(Math.sin(t), Math.cos(t)));
      p[3] = i ? a[3] + (p[2] - a[2]) / (W * 0.16) + (i < pts.length - 1 ? t * 5 : 0) : 0;
    });
    this.pts = pts;
    this.L = L;
    this.at = at;
    const c1 = [0, 0],
      c2 = [1.1, -0.25],
      c3 = [2.04, -1.28],
      z = 0.33,
      far = [1.2 - 0.5 / z + 0.03, -0.3 - 0.47 / z];
    this.keys = [
      [0, ...c1, 1, at.s, 0.02, 0.34, 1, 0], [0.4, ...c1, 1, at.s + (at.a - at.s) * 0.3, 0.02, 0.34, 1, 0.07], [0.82, ...c1, 1, at.a, 0.02, 0.34, 1, 0.09], [1.14, ...c1, 1, at.a, 0.02, 0.34, 1, 0.09],
      [1.78, ...c2, 1, at.b, 0.36, 0.3, 1, 0.09], [2.08, ...c2, 1, at.b, 0.36, 0.3, 1, 0.09], [2.7, ...c3, 1, at.c, 0.34, 0.36, 1, 0.09], [3.02, ...c3, 1, at.d, 0.34, 0.36, 1, 0.09], [3.34, ...c3, 1, at.e, 0.34, 0.36, 1, 0.09], [3.66, ...c3, 1, at.f, 0.34, 0.36, 1, 0.09],
      [3.98, ...c3, 1, at.f, 0.34, 0.36, 1, 0.09], [4.62, ...far, z, at.f, 0.035, 0.15, 0.56, 1], [4.9, ...far, z, at.f, 0.035, 0.15, 0.56, 1],
    ];
    // where things stand in the world
    const pad = (this.h2 && parseFloat(getComputedStyle(this.h2).marginLeft)) || 0;
    this.home = [Math.max(20, Math.min(56, W * 0.04)) + pad, Math.max(84, V * 0.14)];
    this.pos = [[c3[0] + 0.565, c3[1] + 0.17], [c2[0] + 0.045, c2[1] + 0.16], [c1[0] + 0.545, c1[1] + 0.16]].map((p) => [p[0] * W, p[1] * V] as [number, number]);
    const d = "M" + pts.map((p) => p[0].toFixed(1) + " " + p[1].toFixed(1)).join("L");
    this.pb?.setAttribute("d", d);
    this.pp?.setAttribute("d", d);
    if (this.pp) this.pp.style.strokeDasharray = L + " " + L;
    this.q = null;
    this.hx = null;
    this.covers.setBg(this.sec, tokenRgb("--forest"));
    Object.assign(this.m.stage.way, { pts, W, V, v: this.m.stage.way.v + 1 });
  }

  private wayAt(s: number): [number, number] {
    const P = this.pts;
    let a = 0,
      b = P.length - 1;
    while (b - a > 1) {
      const mid = (a + b) >> 1;
      if (P[mid][2] <= s) a = mid;
      else b = mid;
    }
    const t = c01((s - P[a][2]) / Math.max(0.01, P[b][2] - P[a][2]));
    return [P[a][0] + (P[b][0] - P[a][0]) * t, P[a][1] + (P[b][1] - P[a][1]) * t];
  }

  private clearWay() {
    const sec = this.sec;
    sec.classList.remove("is-night", "is-deep", "is-far");
    sec.removeAttribute("data-cursor");
    sec.style.background = "";
    this.q = null;
    this.dark = null;
    this.bgSet = null;
    this.bgNight = false;
    [this.h2, ...this.li, ...this.items].forEach((e) => {
      if (e) e.style.transform = e.style.opacity = "";
    });
    this.covers.setBg(sec, tokenRgb("--paper"));
    const S = this.m.stage;
    S.way.on = false;
    S.way.cam = null;
    S.way.v++;
    S.night = 0;
  }

  // ---------- the trail: phones and tablets ----------
  private measureTrail() {
    const sec = this.sec,
      W = (this.W = document.documentElement.clientWidth),
      V = (this.V = this.m.sv()),
      H = (this.H = sec.offsetHeight),
      h2 = this.h2,
      box = this.box;
    if (!h2 || !box || !this.sq) return;
    const top = (e: HTMLElement | null) => {
      let y = 0;
      while (e && e !== sec) {
        y += e.offsetTop;
        e = e.offsetParent as HTMLElement | null;
      }
      return y;
    };
    // a mark on the line for each year, then one for each promotion (oldest first)
    if (!this.mn.length) {
      this.lis = Array.from(sec.querySelectorAll<HTMLElement>(".xp-path li")).reverse();
      this.mn = Array.from({ length: this.items.length + this.lis.length }, () => {
        const e = document.createElement("i");
        e.className = "xw-n xw-m";
        this.sq!.before(e);
        return e;
      });
    }
    const items = (this.tItems = this.items.slice().reverse()),
      rail = Math.round(top(h2) >= 0 ? box.getBoundingClientRect().left - sec.getBoundingClientRect().left : 20) + 5,
      hb = top(h2) + h2.offsetHeight;
    // one straight line from under the heading to the foot of the section; each year has its mark on it
    const y0 = hb + 18,
      L = H - y0,
      pts: Pt[] = [[rail, y0, 0], [rail, H, L]],
      T = items.map((it) => {
        const h3 = it.querySelector<HTMLElement>("h3");
        return top(it) + (top(h3) - top(it) - (parseFloat(getComputedStyle(it, "::before").marginBottom) || 0)) / 2;
      });
    this.line = [rail, y0, L];
    this.pts = pts;
    this.L = L;
    this.ms = T.concat(this.lis.map((l) => top(l) + l.offsetHeight / 2)).map((y) => y - y0);
    this.end = this.ms[this.ms.length - 1];
    this.endY = this.end + y0 + 30;
    this.mn.forEach((e, k) => {
      const p = this.wayAt(this.ms[k]);
      e.style.transform = "translate3d(" + p[0].toFixed(1) + "px," + p[1].toFixed(1) + "px,0)";
      this.mlit[k] = null;
    });
    const D = "M" + pts.map((p) => p[0].toFixed(1) + " " + p[1].toFixed(1)).join("L");
    this.pb?.setAttribute("d", D);
    this.pp?.setAttribute("d", D);
    this.g?.removeAttribute("transform");
    [this.pb, this.pp].forEach((p) => {
      if (p) p.style.strokeWidth = "";
    });
    if (this.pp) this.pp.style.strokeDasharray = L + " " + L;
    this.q = null;
    this.dark = null;
    if (this.ts == null || !this.trail) this.ts = 0;
    this.trail = true;
    this.covers.setBg(sec, tokenRgb("--forest"));
    const S = this.m.stage.way;
    Object.assign(S, { trail: true, on: false, line: this.line, pts, W, V, far: 0, v: S.v + 1 });
  }

  private updTrail(dt: number) {
    const sec = this.sec,
      m = this.m,
      S = m.stage.way,
      r = sec.getBoundingClientRect(),
      V = m.sv();
    if (r.bottom < -40 || r.top > V * 1.3) return;
    if (sec.offsetHeight !== this.H) this.measureTrail();
    const light = S.light;
    if (light !== this.light) {
      this.light = light;
      this.dark = null;
    }
    // it keeps to the middle of the screen, and runs ahead towards the end so the last role is lit before About arrives
    const H = this.H,
      go = c01(-r.top / Math.max(1, H - V)),
      y = -r.top + V * 0.5 + Math.max(0, this.endY - (H - V) - V * 0.5) * go * go;
    const to = Math.max(0, Math.min(this.end, y - this.line[1])),
      s0 = this.ts ?? 0;
    let s = s0 + (to - s0) * (1 - Math.exp(-7 * Math.min(0.05, dt || 0.016)));
    if (Math.abs(to - s) < 0.3) s = to;
    this.ts = s;
    const h = this.wayAt(s),
      ch = S.ch || V,
      cy = Math.round(Math.max(0, Math.min(-r.top - 120, H - ch))),
      nr = EZ.inOut(c01((V * 0.74 - r.top) / (V * 0.62)));
    const move = s !== s0 || cy !== this.cy || nr !== this.nr;
    this.cy = cy;
    this.nr = nr;
    const hp: [number, number] = [h[0], h[1] - cy];
    m.stage.night = nr;
    if (!move && this.dark != null) return;
    Object.assign(S, { cam: [0, cy, 1], s, hp, R: nr * (Math.hypot(this.W, ch) + 260), v: S.v + 1 });
    if (this.sq) this.sq.style.transform = "translate3d(" + h[0].toFixed(1) + "px," + h[1].toFixed(1) + "px,0)";
    const dark = nr > 0.5;
    if (dark !== this.dark) {
      this.dark = dark;
      sec.classList.toggle("is-night", dark);
      if (dark) sec.setAttribute("data-cursor", "dark");
      else sec.removeAttribute("data-cursor");
    }
    const bg = light ? nr >= 1 : dark;
    if (bg !== this.bgSet) {
      this.bgSet = bg;
      sec.style.background = bg ? "var(--forest)" : "";
    }
    this.mn.forEach((e, k) => {
      const lit = s >= this.ms[k] - 3 && dark;
      if (lit !== this.mlit[k]) {
        this.mlit[k] = lit;
        e.classList.toggle("is-lit", lit);
        (k >= this.tItems.length ? this.lis[k - this.tItems.length] : this.tItems[k]).classList.toggle("is-lit", lit);
        if (lit && light && S.drop && s > s0) S.drop(hp[0], hp[1], 40, 0.4);
      }
    });
    if (!light || !S.drop) {
      if (this.pp) this.pp.style.strokeDashoffset = String(this.L - s);
      [this.pb, this.pp].forEach((p) => {
        if (p) p.style.stroke = dark ? "" : "var(--ink)";
      });
    } else {
      if (this.ths == null) this.ths = s;
      const d = Math.abs(s - this.ths);
      if (d > 26) {
        S.drop(hp[0], hp[1], 16, Math.min(0.14, 0.05 + d * 0.001));
        this.ths = s;
      }
    }
  }

  private clearTrail() {
    if (!this.trail) return;
    this.trail = false;
    this.ts = null;
    this.ths = null;
    this.bgSet = null;
    this.dark = null;
    this.sec.classList.remove("is-trail");
    this.lis.concat(this.items).forEach((l) => l.classList.remove("is-lit"));
    this.mn.forEach((e) => e.classList.remove("is-lit"));
    [this.pb, this.pp].forEach((p) => {
      if (p) p.style.stroke = "";
    });
    const S = this.m.stage.way;
    S.trail = false;
    S.line = null;
    S.v++;
  }

  private updWay(top: number) {
    if (!this.pts.length) return;
    const m = this.m,
      S = m.stage.way,
      W = this.W,
      V = this.V,
      q = Math.max(0, Math.min(WAY.len, -top / V)),
      light = S.light;
    S.on = true;
    if (light !== this.light) {
      this.light = light;
      this.q = null;
    }
    if (this.q === q) return;
    const dir = this.q == null ? 1 : q - this.q;
    this.q = q;
    const K = this.keys;
    let i = 0;
    while (i < K.length - 2 && q > K[i + 1][0]) i++;
    const a = K[i],
      b = K[i + 1],
      t = c01((q - a[0]) / (b[0] - a[0])),
      e = t * t * (3 - 2 * t),
      k = (n: number) => a[n] + (b[n] - a[n]) * e;
    // zoom is eased in its logarithm so the pull-back keeps an even speed; the camera's centre moves with it
    const z = Math.exp(Math.log(a[3]) + (Math.log(b[3]) - Math.log(a[3])) * e),
      mid = (n: number) => {
        const h = 0.5,
          ca = a[n] + h / a[3],
          cb = b[n] + h / b[3];
        return ca + (cb - ca) * (a[3] === b[3] ? e : (1 / z - 1 / a[3]) / (1 / b[3] - 1 / a[3])) - h / z;
      };
    const cx = mid(1) * W,
      cy = mid(2) * V,
      s = k(4),
      h = this.wayAt(s),
      Sc = (x: number, y: number): [number, number] => [(x - cx) * z, (y - cy) * z],
      hp = Sc(h[0], h[1]);
    const far = c01((q - 3.98) / 0.64);
    const T = (el: HTMLElement | null, p: [number, number], sc?: number) => {
      if (el) el.style.transform = "translate3d(" + p[0].toFixed(1) + "px," + p[1].toFixed(1) + "px,0)" + (sc != null && Math.abs(sc - 1) > 0.0005 ? " scale(" + sc.toFixed(4) + ")" : "");
    };
    T(this.sq, hp);
    T(this.h2, Sc(this.home[0], this.home[1]), z);
    if (this.h2) this.h2.style.opacity = far > 0 ? "0" : "";
    this.items.forEach((el, n) => {
      T(el, Sc(this.pos[n][0], this.pos[n][1]), z);
      el.style.opacity = far > 0 ? (1 - c01(far * 3.2)).toFixed(3) : "";
    });
    // night falls outward from the light
    const nr = EZ.inOut(c01((q - 0.02) / 0.46)),
      R = nr * (Math.hypot(W, V) + 260);
    Object.assign(S, { cam: [cx, cy, z], s, hp, R, far, v: S.v + 1 });
    m.stage.night = nr;
    const sec = this.sec,
      dark = R > Math.hypot(hp[0] - W * 0.12, hp[1] - V * 0.2) + 60;
    if (dark !== this.dark) {
      this.dark = dark;
      sec.classList.toggle("is-night", dark);
      if (dark) sec.setAttribute("data-cursor", "dark");
      else sec.removeAttribute("data-cursor");
      this.bgNight = (dark && !light) || nr >= 1;
    }
    // with the water drawing it, the paper gives way to night in the shader; the section turns night once it is all dark
    if (nr >= 1) this.bgNight = true;
    else if (light) this.bgNight = false;
    if (this.bgNight !== this.bgSet) {
      this.bgSet = this.bgNight;
      sec.style.background = this.bgNight ? "var(--forest)" : "";
    }
    // the year keeps time with the light
    const at = this.at,
      y = q < 1.46 ? 2022 : s < at.c + (at.d - at.c) * 0.6 ? 2023 : s < at.d + (at.e - at.d) * 0.6 ? 2024 : s < at.e + (at.f - at.e) * 0.6 ? 2025 : 2026;
    if (y !== this.y && this.year) {
      this.y = y;
      this.year.textContent = String(y);
      if (!m.reduce && this.yr) this.rv.warp(this.year, 0, 0.9, 40);
      this.yr = 1;
    }
    T(this.year, [k(5) * W, k(6) * V], k(7));
    if (this.year) this.year.style.opacity = k(8).toFixed(3);
    this.nodes.forEach((el, n) => {
      const sn = at["abcdef"[n]],
        p = this.wayAt(sn);
      T(el, Sc(p[0], p[1]));
      const lit = s >= sn - 3 && nr > 0.6;
      if (lit !== this.lit[n]) {
        this.lit[n] = lit;
        el.classList.toggle("is-lit", lit);
        if (lit && dir > 0 && S.drop && n) S.drop(hp[0], hp[1], 52, 0.5);
      }
    });
    sec.classList.toggle("is-far", far > 0.05);
    sec.classList.toggle("is-deep", nr > 0.9);
    // the three companies wait along the foot of the screen, then take their places on the finished route
    const g = EZ.inOut(far),
      st = ["f", "b", "a"];
    this.li.forEach((el, n) => {
      const p = this.wayAt(at[st[n]]),
        o = Sc(p[0], p[1]),
        row = [W * 0.545 + [2, 1.3, 0][n] * Math.min(230, W * 0.15), V - 78],
        to = [o[0] + (n === 0 ? 22 : n === 1 ? 14 : -4), o[1] + (n === 0 ? -14 : n === 1 ? 14 : -72)];
      T(el, [row[0] + (to[0] - row[0]) * g, row[1] + (to[1] - row[1]) * g]);
    });
    if (!light || !S.drop) {
      // without the water: the SVG route, drawn up to the light
      this.g?.setAttribute("transform", "matrix(" + z + " 0 0 " + z + " " + -cx * z + " " + -cy * z + ")");
      if (this.pp) this.pp.style.strokeDashoffset = String(this.L - s);
      [this.pb, this.pp].forEach((p) => {
        if (!p) return;
        p.style.strokeWidth = (1.5 / z).toFixed(2);
        p.style.stroke = dark ? "" : "var(--ink)";
      });
    }
    // a wake: the light touches the water as it goes
    else if (this.hx != null) {
      const d = Math.abs(s - this.hs);
      if (d > 24) {
        S.drop(hp[0], hp[1], 18, Math.min(0.18, 0.06 + d * 0.001));
        this.hs = s;
      }
    } else {
      this.hx = 1;
      this.hs = s;
    }
    // chapters: 2022, 2023, DevOn
    const c = q < 0.5 ? -1 : q < 1.5 ? 2 : q < 2.48 ? 1 : 0;
    if (c !== this.on) {
      this.first = this.on === -1;
      this.on = c;
      this.items.forEach((el, n) => el.classList.toggle("is-on", n === c));
      if (c >= 0) this.reveal(this.items[c]);
      this.btns.forEach((bt, n) => {
        bt.classList.toggle("is-on", n === c);
        if (n === c) bt.setAttribute("aria-current", "step");
        else bt.removeAttribute("aria-current");
      });
    }
  }
}
