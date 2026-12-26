import { c01, EZ, ORDER, type MotionEngine } from "./engine";
import type { Reveals } from "./reveal";

// Scroll-linked and in-view motion for the sections (reference initWhat/updWdV/initWdFill, initImpact,
// initWork/measureWork/updWork/revealWork/goWork, measureCovers/updCovers, initAbout). Everything scroll-linked is
// read from the scroll position inside the one loop, never from scroll events.

/** run fn(el) once for each element, the first time it comes into view; returns the observer */
function onceInView(els: Element[], fn: (el: HTMLElement) => void, rootMargin?: string) {
  const io = new IntersectionObserver(
    (es) =>
      es.forEach((e) => {
        if (e.isIntersecting) {
          io.unobserve(e.target);
          fn(e.target as HTMLElement);
        }
      }),
    { rootMargin: rootMargin || "0px" },
  );
  els.forEach((el) => io.observe(el));
  return io;
}

type Cleanup = () => void;

// ---------- What I do ----------
const WD_BG = [
  [251, 250, 243],
  [255, 255, 255],
]; // off-white --paper-2, white --white
/** Cell colours in fill order: forest, teal, stone, forest. */
const CELLS = ["wd-c1", "wd-c2", "wd-c3", "wd-c1"];
/** Forest and teal read as dark ground for the custom cursor (data-cursor), but only once filled. */
const darkCell = (c: HTMLElement, k: number, on: boolean) => {
  if (on && CELLS[k % CELLS.length] !== "wd-c3") c.setAttribute("data-cursor", "dark");
  else c.removeAttribute("data-cursor");
};

type WhatRefs = { sec: HTMLElement; panels: HTMLElement[]; media: HTMLElement[]; imgs: HTMLImageElement[]; texts: HTMLElement[] };

export function whatRefs(): WhatRefs | null {
  const sec = document.querySelector<HTMLElement>("[data-wd]");
  if (!sec) return null;
  const qa = <T extends HTMLElement>(s: string) => Array.from(sec.querySelectorAll<T>(s));
  return { sec, panels: qa("[data-wd-panel]"), media: qa("[data-wd-media]"), imgs: qa<HTMLImageElement>("[data-wd-img]"), texts: qa("[data-wd-text]") };
}

/** The background breathes off-white / white per discipline, by scroll (all sizes). */
export function whatBackground(m: MotionEngine, W: WhatRefs): Cleanup {
  let bg = "";
  return m.add(() => {
    const vh = window.innerHeight,
      r = W.sec.getBoundingClientRect();
    if (r.bottom < -vh * 0.2 || r.top > vh * 1.2) return;
    const cs = W.media.map((mm) => {
      const b = mm.getBoundingClientRect();
      return b.top + b.height / 2;
    });
    if (cs.length > 1) {
      const mid = vh * 0.5;
      let f = 0;
      if (mid >= cs[cs.length - 1]) f = cs.length - 1;
      else if (mid > cs[0]) {
        let i = 0;
        while (i < cs.length - 2 && mid > cs[i + 1]) i++;
        f = i + c01((mid - cs[i]) / Math.max(1, cs[i + 1] - cs[i]));
      }
      const i0 = Math.min(cs.length - 2, Math.floor(f)),
        t = f - i0,
        k = t * t * (3 - 2 * t),
        mx = c01((k - 0.25) / 0.5),
        A = WD_BG[i0 % 2],
        B = WD_BG[(i0 + 1) % 2];
      const col = "rgb(" + A.map((v, n) => Math.round(v + (B[n] - v) * mx)).join(",") + ")";
      if (col !== bg) {
        bg = col;
        W.sec.style.background = col;
      }
    }
  }, ORDER.what);
}

/**
 * Text cells (all sizes): each waits in off-white with its usual dark ink; once a quarter into view its colour rises
 * from the foot with a wavy edge (1.25s water ease) and the ink flips exactly where the edge passes. Cells fill one
 * after another, 0.38s apart. The final colours are in the HTML (no-JS, reduced motion); they are reset here to wait.
 */
export function whatFill(m: MotionEngine, W: WhatRefs): Cleanup {
  if (m.reduce || !window.IntersectionObserver) return () => {};
  const cells = W.texts.slice();
  if (!cells.length) return () => {};
  cells.forEach((c, k) => {
    c.classList.remove(CELLS[k % CELLS.length]);
    c.classList.add("wd-pre");
    darkCell(c, k, false);
  });
  // same response as the picture warp: its amplitude eases in exponentially (rate 6/s), so the fill does too
  const ease = (t: number) => (1 - Math.exp(-7.5 * t)) / (1 - Math.exp(-7.5));
  let next = 0;
  const fill = (r: HTMLElement, k: number) => {
    // the risen paper is a copy of the cell in its own colours, clipped by the wave and laid over the cell: the edge
    // cuts through the letters, so the ink flips exactly where the paper has reached
    const cs = getComputedStyle(r),
      f = document.createElement("div");
    const cl = CELLS[k % CELLS.length];
    f.className = "wd-fill " + cl;
    f.setAttribute("aria-hidden", "true");
    Object.assign(f.style, { display: cs.display, flexDirection: cs.flexDirection, justifyContent: cs.justifyContent, padding: cs.padding, color: "var(--ink)" });
    const src = Array.from(r.children).filter((c) => !c.classList.contains("wd-fill")) as HTMLElement[];
    src.forEach((c) => f.appendChild(c.cloneNode(true)));
    f.querySelectorAll("[id]").forEach((e) => e.removeAttribute("id"));
    (Array.from(f.children) as HTMLElement[]).forEach((c) => {
      c.style.maxWidth = c.style.maxWidth || "32em";
    });
    const A: HTMLElement[] = [],
      B: HTMLElement[] = [];
    src.forEach((c, n) => {
      const cc = f.children[n] as HTMLElement;
      A.push(c, ...(Array.from(c.querySelectorAll("*")) as HTMLElement[]));
      B.push(cc, ...(Array.from(cc.querySelectorAll("*")) as HTMLElement[]));
    });
    // the copy follows the original's inline state (its words may still be rising)
    const sync = () => {
      for (let n = 0; n < A.length; n++) {
        const a = A[n],
          b = B[n];
        if (!b) break;
        if (a.style.cssText !== b.style.cssText) b.style.cssText = a.style.cssText;
      }
    };
    r.appendChild(f);
    const ph0 = k * 1.7;
    const shape = (p: number) => {
      sync();
      // the edge is the picture warp's own wave (one sine, 2.4 half-waves across, travelling at its resting pace)
      const w = r.clientWidth,
        h = r.clientHeight,
        A0 = Math.min(34, Math.max(14, h * 0.045));
      const a = A0 * Math.sin(Math.PI * Math.min(1, p)),
        lvl = (1 - p) * (h + A0) - p * A0,
        ph = ph0 + p * 1.25 * 2.5,
        pts: string[] = [];
      for (let n = 0; n <= 24; n++) {
        const x = (w * n) / 24,
          y = lvl - a * (0.55 + 0.45 * Math.sin((x / w) * Math.PI * 2.4 + ph));
        pts.push(x.toFixed(1) + "px " + y.toFixed(1) + "px");
      }
      f.style.clipPath = "polygon(0px " + (h + A0 + 2) + "px, " + pts.join(", ") + ", " + w + "px " + (h + A0 + 2) + "px)";
    };
    shape(0);
    m.tw(1.25, 0, ease, shape, () => {
      r.classList.remove("wd-pre");
      r.classList.add(cl);
      darkCell(r, k, true);
      f.remove();
    });
  };
  const io = onceInView(
    cells,
    (r) => {
      const k = cells.indexOf(r),
        now = performance.now() / 1000,
        start = Math.max(now, next);
      next = start + 0.38;
      m.tw(0.001, start - now + 0.12, EZ.lin, () => {}, () => fill(r, k));
    },
    "0px 0px -25% 0px",
  );
  return () => {
    io.disconnect();
    // back to the server HTML: final colours, no fill layers
    cells.forEach((c, k) => {
      c.classList.remove("wd-pre");
      c.classList.add(CELLS[k % CELLS.length]);
      darkCell(c, k, true);
      c.querySelectorAll(".wd-fill").forEach((x) => x.remove());
    });
  };
}

// ---------- Impact ----------
/** Each figure counts up once (1.6s), the first time its row is half in view; final values are in the markup. */
export function impactCounters(m: MotionEngine): Cleanup {
  const rows = Array.from(document.querySelectorAll<HTMLElement>("[data-im-row]"));
  if (!rows.length || m.reduce || !window.IntersectionObserver) return () => {};
  // hold the final width from the start, so writing "0" (and counting) never moves the row (no layout shift);
  // the reference measured on intersect, after "0" had already narrowed it
  const hold = (el: HTMLElement) => {
    const was = el.textContent;
    el.style.minWidth = "";
    el.textContent = el.dataset.count ?? "";
    el.style.minWidth = (el.getBoundingClientRect().width / (parseFloat(getComputedStyle(el).fontSize) || 1)).toFixed(3) + "em";
    el.textContent = was;
  };
  const started = new Set<Element>();
  let live = true;
  rows.forEach((r) => {
    const el = r.querySelector<HTMLElement>("[data-count]")!;
    hold(el);
    el.textContent = "0";
  });
  // measured again once the fonts are in (the first measure may be in the fallback face), while still out of view
  document.fonts?.ready.then(() => {
    if (live) rows.forEach((r) => { if (!started.has(r)) hold(r.querySelector<HTMLElement>("[data-count]")!); });
  });
  const io = new IntersectionObserver(
    (es) =>
      es.forEach((e) => {
        if (!e.isIntersecting) return;
        io.unobserve(e.target);
        started.add(e.target);
        const el = e.target.querySelector<HTMLElement>("[data-count]")!,
          N = +(el.dataset.count ?? 0);
        m.tw(1.6, 0.05, EZ.out, (v) => {
          el.textContent = String(Math.round(N * v));
        }, () => {
          el.textContent = String(N);
        });
      }),
    { threshold: 0.5 },
  );
  rows.forEach((r) => io.observe(r));
  return () => {
    live = false;
    io.disconnect();
    rows.forEach((r) => {
      const el = r.querySelector<HTMLElement>("[data-count]")!;
      el.textContent = el.dataset.count ?? "";
      el.style.minWidth = "";
    });
  };
}

// ---------- Experience ----------
/**
 * A held moment (desktop ≥1024px, motion allowed): the stage stays put while scrolling steps through the roles
 * (about 2.85 screens for three); the company list and its rules show where you are, and a company jumps to its
 * role. Phones, tablets and reduced motion get the roles stacked in plain flow.
 */
export class WorkMotion {
  pinned = false;
  on = -1;
  private first = false;
  private sec: HTMLElement;
  private items: HTMLElement[];
  private btns: HTMLButtonElement[];
  private n: number;
  private fills: string[] = [];

  constructor(
    private m: MotionEngine,
    sec: HTMLElement,
    private rv: Reveals,
  ) {
    this.sec = sec;
    this.items = Array.from(sec.querySelectorAll<HTMLElement>("[data-xp-item]"));
    this.btns = Array.from(sec.querySelectorAll<HTMLButtonElement>("[data-xp-go]"));
    this.n = this.items.length;
  }

  init(): Cleanup {
    const clicks = this.btns.map((b, i) => {
      const f = () => this.go(i);
      b.addEventListener("click", f);
      return () => b.removeEventListener("click", f);
    });
    this.measure();
    const off = this.m.add(() => this.update(), ORDER.work);
    return () => {
      clicks.forEach((c) => c());
      off();
    };
  }

  measure() {
    const pin = window.innerWidth >= 1024 && !this.m.reduce;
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
    this.sec.style.height = pin ? Math.round(window.innerHeight * (1 + 0.75 * (this.n - 1) + 0.35)) + "px" : "";
    this.update();
  }

  /** Role change: the incoming role's lines rise in, in reading order (title with its warp, then company and dates, summary, tools). */
  reveal(el: HTMLElement) {
    const L = Array.from(el.querySelectorAll<HTMLElement>("[data-lines]"));
    if (this.m.reduce || !L.some((l) => this.rv.words(l).length)) {
      L.forEach((l) => this.rv.show(l));
      return;
    }
    L.forEach((l) => this.rv.hide(l));
    L.forEach((l, n) => this.rv.revealLines(l, (this.first ? 0 : 0.26) + (n ? 0.3 + (n - 1) * 0.2 : 0)));
    this.first = false;
  }

  update() {
    if (!this.pinned) return;
    const r = this.sec.getBoundingClientRect(),
      vh = window.innerHeight;
    if (r.bottom < -vh * 0.2 || r.top > vh * 1.2) return;
    const p = c01(-r.top / Math.max(1, r.height - vh));
    // progress lives under each company: a short rule that fills while its role is on screen, full once passed
    this.btns.forEach((b, i) => {
      const v = c01(p * this.n - i).toFixed(4);
      if (this.fills[i] !== v) {
        this.fills[i] = v;
        b.style.setProperty("--fill", v);
      }
    });
    if (this.on === -1 && r.top > vh * 0.45) return; // the first role waits until the section is in view
    if (this.on === -1) this.first = true;
    const k = Math.min(this.n - 1, Math.floor(p * this.n));
    if (k !== this.on) {
      this.on = k;
      this.items.forEach((el, i) => el.classList.toggle("is-on", i === k));
      this.reveal(this.items[k]);
      this.btns.forEach((b, i) => {
        b.classList.toggle("is-on", i === k);
        if (i === k) b.setAttribute("aria-current", "step");
        else b.removeAttribute("aria-current");
      });
    }
  }

  go(i: number) {
    const top = this.sec.getBoundingClientRect().top + window.scrollY;
    const y = this.pinned ? top + ((i + 0.5) / this.n) * (this.sec.offsetHeight - window.innerHeight) : top;
    this.m.scrollTo(y, 1.1);
  }
}

// ---------- About over Experience ----------
/**
 * Card parallax: the section underneath is held (sticky: a tall one holds once its foot reaches the bottom of the
 * screen), and while the next one covers it, it drifts up at a fifth of the scroll, eases back to 96% and dims to 45%
 * ink under the incoming card. Square corners. Reduced motion: the cards still slide over, with no drift, scale or dim.
 */
export class CoverParallax {
  private CV: { h: HTMLElement; c: HTMLElement; dim: HTMLElement | null; wrap: HTMLElement | null; bg: number[]; p: number }[] = [];

  constructor(private m: MotionEngine) {
    const held = Array.from(document.querySelectorAll<HTMLElement>("[data-cover-held]"));
    held.forEach((h) => {
      let c = h.nextElementSibling as HTMLElement | null;
      while (c && c.tagName !== "SECTION" && !c.classList.contains("vn-stack")) c = c.nextElementSibling as HTMLElement | null;
      if (c && c.classList.contains("vn-stack")) c = c.querySelector("section");
      if (!c) return;
      const mm = getComputedStyle(h).backgroundColor.match(/[\d.]+/g) || ["251", "250", "243"];
      this.CV.push({ h, c, dim: h.querySelector("[data-cover-dim]"), wrap: h.parentElement, bg: mm.slice(0, 3).map(Number), p: -1 });
    });
  }

  init(): Cleanup {
    this.measure();
    return this.m.add(() => this.update(), ORDER.covers);
  }

  measure() {
    const vh = window.innerHeight;
    this.CV.forEach((o) => {
      const H = o.h.offsetHeight;
      o.h.style.top = Math.min(0, vh - H) + "px";
      o.h.style.transformOrigin = "50% " + Math.max(0, H - vh) + "px";
      o.p = -1;
    });
    this.update();
  }

  update() {
    const vh = window.innerHeight;
    this.CV.forEach((o) => {
      const t = o.c.getBoundingClientRect().top,
        p = c01((vh - t) / vh),
        moving = p > 0 && p < 1;
      if (!moving && Math.abs(p - o.p) < 0.0005) return;
      o.p = p;
      if (this.m.reduce) return;
      o.h.style.transform = p > 0 ? "translate3d(0," + (-p * 0.2 * vh).toFixed(1) + "px,0) scale(" + (1 - p * 0.04).toFixed(4) + ")" : "";
      if (o.dim) o.dim.style.opacity = (p * 0.45).toFixed(3);
      // behind the held section, the stack shows the same dimmed paper, so the shrink reveals no dark seams
      if (o.wrap && o.wrap.classList.contains("vn-stack")) {
        const a = p * 0.45,
          ink = [17, 20, 18];
        o.wrap.style.background = p > 0 ? "rgb(" + o.bg.map((v, n) => Math.round(v * (1 - a) + ink[n] * a)).join(",") + ")" : "transparent";
      }
      // (the reference also carries a wavy top edge for the incoming card, but leaves it switched off: o.wave is never set)
      if (o.c.style.clipPath) o.c.style.clipPath = "";
    });
  }
}

// ---------- About ----------
/** "Currently exploring": the underline draws and the bullets pop in, once it comes into view. */
export function aboutUnderline(m: MotionEngine): Cleanup {
  // every list (Currently exploring, Recognition, Education): each heading draws its own underline and sets in its
  // own bullets when it comes into view
  const uls = Array.from(document.querySelectorAll<HTMLElement>(".ab-list > .ab-ul"));
  if (!uls.length) return () => {};
  const on = (ul: HTMLElement) => {
    ul.classList.add("is-in");
    ul.parentElement?.classList.add("is-in");
  };
  if (m.reduce || !window.IntersectionObserver) {
    uls.forEach(on);
    return () => {};
  }
  const io = onceInView(uls, on, "0px 0px -12% 0px");
  return () => io.disconnect();
}
