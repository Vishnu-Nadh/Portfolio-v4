import { c01, EZ, ORDER, type MotionEngine } from "./engine";
import type { Reveals } from "./reveal";

// Scroll-linked and in-view motion for the sections (reference initImpact,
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
