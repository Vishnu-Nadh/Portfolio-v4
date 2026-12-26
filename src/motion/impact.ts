import { STAGE_LIVE } from "@/config";
import { c01, EZ, ORDER, type MotionEngine } from "./engine";
import type { Reveals } from "./reveal";
import type { ImpactDrop, Stage } from "./stage";

// Impact (Motion draft initImpact, measureImpact, updImpact): one codebase, 300 sites. A single coral block divides
// into 300 squares; the same squares then regroup into every other figure: 150 APIs, 40 components, four years. The
// last square stays coral: the full stop. The section holds for 3.1 screens (its height is CSS, the STAGE_LIVE query in
// sections.css). On the pinned desktop stage the first block waits, hidden, until What I do's last full stop lands on
// it (stage.ts dropStop reads b0 and sets hold). Without "live" (reduced motion, a phone on its side, no 2D canvas) the
// figures stay the plain grid of the markup.

type RGB = [number, number, number];
/** One square in one figure: centre x, y, size (0: not part of this figure), colour. */
type Sq = [number, number, number, RGB];

/** The squares' colours, read from the tokens: four teals from dark to light, and the coral full stop. */
const TEAL_VARS = ["--forest", "--deep", "--teal", "--teal-2"],
  CORAL_VAR = "--coral";

function rgbOf(cs: CSSStyleDeclaration, name: string): RGB {
  const h = cs.getPropertyValue(name).trim().replace("#", "");
  const n = parseInt(h.length === 3 ? h.replace(/./g, "$&$&") : h, 16) || 0;
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export class Impact implements ImpactDrop {
  dead = true;
  /** The first block: centre x, y, width, height, in the canvas (which fills the held screen). */
  b0: [number, number, number, number] | null = null;
  hold = false;
  cv!: HTMLCanvasElement;
  private liveMq = window.matchMedia(STAGE_LIVE);
  private sec: HTMLElement | null = null;
  private x: CanvasRenderingContext2D | null = null;
  private h2: HTMLElement | null = null;
  private num: HTMLElement | null = null;
  private items: HTMLElement[] = [];
  private vals: number[] = [];
  private readonly N = 300;
  private off = new Float32Array(600);
  private F: Sq[][] = [];
  private dl: number[] = [];
  private on = -1;
  private t = 0;
  private u = -1;
  private v = "";
  private hd = false;
  private w = 0;
  private h = 0;
  private dpr = 1;
  private cx: number | null = null;
  private cy: number | null = null;

  constructor(
    private m: MotionEngine,
    private rv: Reveals,
    private stage: Stage,
  ) {}

  init(): () => void {
    const m = this.m,
      sec = (this.sec = document.querySelector<HTMLElement>("[data-im]"));
    const cv = sec && sec.querySelector<HTMLCanvasElement>("[data-im-cv]");
    const x = cv && cv.getContext("2d");
    if (!sec || !cv || !x || m.reduce) return () => {};
    this.cv = cv;
    this.x = x;
    this.h2 = sec.querySelector("h2");
    this.num = sec.querySelector("[data-im-val]");
    this.items = Array.from(sec.querySelectorAll<HTMLElement>("[data-im-item]"));
    this.vals = [1].concat(this.items.map((i) => +(i.dataset.imItem || 0)));
    this.dead = false;
    sec.classList.add("is-live");
    this.stage.im = this;
    const move = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      this.cx = e.clientX;
      this.cy = e.clientY;
    };
    window.addEventListener("pointermove", move, { passive: true });
    this.measure();
    const off = m.add((dt) => this.update(dt), ORDER.impact);
    return () => {
      off();
      window.removeEventListener("pointermove", move);
      if (this.stage.im === this) this.stage.im = null;
      this.reset();
    };
  }

  /** Lays out the five figures for the canvas's size. Also switches the stage off when the window stops being "live". */
  measure() {
    const sec = this.sec,
      x = this.x;
    if (!sec || !x || this.m.reduce) return;
    const ok = this.liveMq.matches;
    if (ok === this.dead) {
      this.dead = !ok;
      sec.classList.toggle("is-live", ok);
      this.on = -1;
      if (!ok) this.plain();
    }
    this.m.stage.impact.live = ok;
    if (!ok) return;
    const cv = this.cv,
      w = (this.w = cv.clientWidth),
      h = (this.h = cv.clientHeight),
      dpr = (this.dpr = Math.min(2, window.devicePixelRatio || 1));
    cv.width = Math.round(w * dpr);
    cv.height = Math.round(h * dpr);
    const phone = w < 1024,
      R = phone ? [w * 0.06, h * 0.215, w * 0.88, h * 0.315] : [w * 0.53, h * 0.13, w * 0.43, h * 0.76],
      N = this.N;
    const rnd = (i: number) => {
      const v = Math.sin(i * 127.1 + 311.7) * 43758.5453;
      return v - Math.floor(v);
    };
    const cs = getComputedStyle(document.documentElement),
      TEAL = TEAL_VARS.map((n) => rgbOf(cs, n)),
      CORAL = rgbOf(cs, CORAL_VAR);
    const lay = (n: number, cols: number, fill: number, size?: number) => {
      const rows = Math.ceil(n / cols),
        cell = Math.min(R[2] / cols, R[3] / rows) * (size || 1),
        ox = R[0] + (R[2] - cell * cols) / 2 + cell / 2,
        oy = R[1] + (R[3] - cell * rows) / 2 + cell / 2;
      return { n, cell, z: cell * fill, at: (s: number) => [ox + (s % cols) * cell, oy + Math.floor(s / cols) * cell] };
    };
    {
      // the first block: centre and size
      const n = phone ? 25 : 20,
        rw = N / n,
        cl = Math.min(R[2] / n, R[3] / rw) * (phone ? 0.42 : 0.36),
        g = 0.12 * cl;
      this.b0 = [R[0] + R[2] / 2, R[1] + R[3] / 2, cl * n + g, cl * rw + g];
    }
    const wide = phone,
      F: Sq[][] = (this.F = []);
    const put = (L: ReturnType<typeof lay>, one?: boolean) => {
      const a: Sq[] = [];
      for (let i = 0; i < N; i++) {
        const s = N - 1 - i,
          sl = L.n === N ? s : L.n - 1 - (i % L.n),
          P = L.at(sl);
        a.push([P[0], P[1], i < L.n ? L.z : 0, i === 0 || one ? CORAL : TEAL[Math.floor(rnd(sl + L.n * 3) * 4)]]);
      }
      F.push(a);
    };
    put(lay(N, wide ? 25 : 20, 1.12, wide ? 0.42 : 0.36), true);
    put(lay(N, wide ? 25 : 20, 0.62));
    put(lay(150, wide ? 15 : 10, 0.62));
    put(lay(40, wide ? 8 : 5, 0.7));
    // four years, four storeys taller each time
    const cnt = [45, 60, 85, 110],
      gap = 1.6,
      cols = 5 * 4 + gap * 3,
      cell = Math.min(R[2] / cols, R[3] / 22),
      x0 = R[0] + (R[2] - cell * cols) / 2 + cell / 2,
      y0 = R[1] + (R[3] + cell * 22) / 2 - cell / 2,
      tw: Sq[] = [];
    cnt.forEach((c, k) => {
      for (let j = 0; j < c; j++) tw.push([x0 + (k * (5 + gap) + (j % 5)) * cell, y0 - Math.floor(j / 5) * cell, cell * 0.8, TEAL[k]]);
    });
    F.push(
      tw.map((_, i) => {
        const v = tw[N - 1 - i];
        return i === 0 ? [v[0], v[1], v[2], CORAL] : v;
      }),
    );
    this.dl = [];
    for (let i = 0; i < N; i++) this.dl[i] = rnd(i + 9) * 0.22 + 0.24 * (1 - ((N - 1 - i) % 20) / 20);
    this.u = -1;
  }

  private update(dt: number) {
    const sec = this.sec,
      x = this.x;
    if (!sec || !x || this.dead || !this.F.length) return;
    const m = this.m,
      r = sec.getBoundingClientRect(),
      vh = m.sv();
    if (r.top > vh || r.bottom < 0) return;
    if (!this.hd && r.top < vh * 0.55) {
      this.hd = true;
      if (this.h2) this.rv.revealHead(this.h2, 0);
    }
    // u: 0 one block, 1..4 the four figures; every change travels, then rests
    const q = -r.top / Math.max(1, r.height - vh),
      z = q * 4 + 0.32,
      seg = Math.max(0, Math.min(3, Math.floor(z))),
      u = z <= 0 ? 0 : seg + c01((z - seg) / 0.54);
    // at rest (no input for a while) and settled: the last frame stays on the canvas
    if (m.idle() && this.u >= 0 && Math.abs(u - this.u) < 1e-4) return;
    this.t += dt;
    this.u += (u - this.u) * (this.u < 0 ? 1 : Math.min(1, dt * 14));
    const k = Math.min(3, Math.floor(this.u)),
      f = this.u - k,
      A = this.F[k],
      B = this.F[k + 1],
      N = this.N;
    const v0 = this.vals[k],
      v1 = this.vals[k + 1],
      val = String(Math.round(v0 + (v1 - v0) * EZ.inOut(c01(f))));
    if (val !== this.v && this.num) {
      this.v = val;
      this.num.textContent = val;
      const plus = this.num.nextElementSibling as HTMLElement | null;
      if (plus) plus.style.opacity = v1 > v0 && f < 0.25 && k === 0 ? "0" : "";
    }
    const on = this.u < 0.5 ? -1 : Math.min(3, Math.round(this.u) - 1);
    if (on !== this.on) {
      this.on = on;
      this.items.forEach((e, i) => e.classList.toggle("is-on", i === on));
      if (on >= 0) {
        const L = Array.from(this.items[on].querySelectorAll<HTMLElement>("[data-lines]"));
        L.forEach((l) => this.rv.hide(l));
        L.forEach((l, n) => this.rv.revealLines(l, 0.05 + n * 0.14));
      }
    }
    const px = this.cx == null ? -9999 : this.cx,
      py = this.cy == null ? -9999 : this.cy - r.top - Math.max(0, Math.min(-r.top, r.height - vh)),
      RR = 120,
      kd = Math.min(1, dt * 7),
      o = this.off;
    x.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    x.clearRect(0, 0, this.w, this.h);
    const calm = k === 0 ? f : 1;
    for (let i = N - 1; i >= 0; i--) {
      const a = A[i],
        b = B[i],
        e = EZ.inOut(c01((f * 1.46 - this.dl[i]) / 1)),
        sz = a[2] + (b[2] - a[2]) * e;
      if (sz < 0.3) continue;
      const arc = Math.sin(Math.PI * e) * (18 + (i % 7) * 9);
      let X = a[0] + (b[0] - a[0]) * e + arc * 0.5,
        Y = a[1] + (b[1] - a[1]) * e - arc;
      // the field floats: a slow swell runs through it, and the pointer parts it like water
      Y += Math.sin(X * 0.012 + Y * 0.006 + this.t * 1.3) * 2.6 * calm;
      const dx = X - px,
        dy = Y - py,
        d = Math.hypot(dx, dy),
        g = d < RR ? Math.pow(1 - d / RR, 2) * 46 * calm : 0,
        ux = d > 0 ? dx / d : 0,
        uy = d > 0 ? dy / d : 0;
      o[i * 2] += (ux * g - o[i * 2]) * kd;
      o[i * 2 + 1] += (uy * g - o[i * 2 + 1]) * kd;
      X += o[i * 2];
      Y += o[i * 2 + 1];
      const c = a[3],
        c2 = b[3];
      x.fillStyle =
        e <= 0 || c === c2
          ? "rgb(" + c + ")"
          : e >= 1
            ? "rgb(" + c2 + ")"
            : "rgb(" + Math.round(c[0] + (c2[0] - c[0]) * e) + "," + Math.round(c[1] + (c2[1] - c[1]) * e) + "," + Math.round(c[2] + (c2[2] - c[2]) * e) + ")";
      x.fillRect(X - sz / 2, Y - sz / 2, sz, sz);
    }
  }

  /** The plain page: every item's copy and the heading's letters shown. */
  private plain() {
    this.items.forEach((e) => {
      e.classList.remove("is-on");
      e.querySelectorAll("[data-lines]").forEach((l) => this.rv.show(l));
    });
    if (this.h2) this.rv.letters(this.h2).forEach((l) => (l.style.opacity = l.style.transform = ""));
  }

  /** Back to the authored page (unmount, development's double effects). */
  private reset() {
    const sec = this.sec;
    if (!sec) return;
    this.plain();
    sec.classList.remove("is-live");
    this.cv.style.opacity = "";
    if (this.num) {
      this.num.textContent = "";
      const plus = this.num.nextElementSibling as HTMLElement | null;
      if (plus) plus.style.opacity = "";
    }
    this.x?.clearRect(0, 0, this.cv.width, this.cv.height);
    this.dead = true;
    this.hold = false;
    this.b0 = null;
    this.F = [];
    this.m.stage.impact.live = false;
  }
}
