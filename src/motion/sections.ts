import { c01, EZ, ORDER, type MotionEngine } from "./engine";
import type { Reveals } from "./reveal";

// Scroll-linked and in-view motion for the sections (reference measureCovers/updCovers, initAbout). Everything
// scroll-linked is read from the scroll position inside the one loop, never from scroll events.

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

  /** The colour behind a held section while it dims (Experience turns night). */
  setBg(h: HTMLElement, rgb: number[]) {
    const o = this.CV.find((x) => x.h === h);
    if (o) {
      o.bg = rgb;
      o.p = -1;
    }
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

/**
 * The statement fills, word by word, with the scroll (draft initLead, updLead); once it has been read, its two ideas
 * get their marker stroke (.is-read). With reduced motion it simply stands, marked.
 */
export function aboutLead(m: MotionEngine): Cleanup {
  const el = document.querySelector<HTMLElement>("[data-ab-lead]");
  if (!el || m.reduce) return () => {};
  const orig = Array.from(el.childNodes).map((n) => n.cloneNode(true)),
    W: HTMLElement[] = [],
    o: string[] = [];
  let rd = false;
  const walk = (n: Node) =>
    Array.from(n.childNodes).forEach((c) => {
      if (c.nodeType === 3) {
        const f = document.createDocumentFragment();
        (c.textContent ?? "").split(/(\s+)/).forEach((w) => {
          if (!w) return;
          if (/^\s+$/.test(w)) {
            f.appendChild(document.createTextNode(" "));
            return;
          }
          const s = document.createElement("span");
          s.textContent = w;
          s.style.cssText = "display:inline-block;opacity:.16";
          f.appendChild(s);
          W.push(s);
        });
        (c as ChildNode).replaceWith(f);
      } else walk(c);
    });
  walk(el);
  const off = m.add(() => {
    const b = el.getBoundingClientRect(),
      vh = m.sv();
    if (b.top > vh * 1.1 || b.bottom < -vh * 0.2) return;
    const p = c01((vh * 0.82 - b.top) / (b.height + vh * 0.42)),
      n = W.length,
      r = p > 0.97;
    if (r !== rd) {
      rd = r;
      el.classList.toggle("is-read", r);
    }
    W.forEach((w, i) => {
      const v = c01(p * (n + 3) - i),
        s = (0.16 + 0.84 * c01(v / 2.2 + (v >= 1 ? 0.6 : 0))).toFixed(2);
      if (o[i] !== s) {
        o[i] = s;
        w.style.opacity = s;
        w.style.transform = v >= 1 ? "" : "translateY(" + (10 * (1 - v)).toFixed(1) + "%)";
      }
    });
  }, ORDER.about);
  return () => {
    off();
    el.classList.remove("is-read");
    el.replaceChildren(...orig);
  };
}

// ---------- Contact ----------
/**
 * The tide goes out (draft initTide, measureTide, updTide): the teal arrives under About with its own shoreline,
 * covers the screen, then drains to the foot; the heading and copy come in once it has mostly gone. With reduced
 * motion it simply lies at the foot and the text stands.
 */
export class ContactTide {
  private T: { sec: HTMLElement; w: HTMLElement; h2: HTMLElement | null; lines: HTMLElement[]; done: boolean; H: number; band: number; y: number | null } | null = null;
  /** The tide reveals Contact's text itself (Reveals leaves it out). */
  on = false;

  constructor(
    private m: MotionEngine,
    private rv: Reveals,
  ) {}

  init(): Cleanup {
    const sec = document.querySelector<HTMLElement>("[data-ct]"),
      w = sec && sec.querySelector<HTMLElement>("[data-ct-water]");
    if (!sec || !w) return () => {};
    this.T = { sec, w, h2: sec.querySelector("h2"), lines: Array.from(sec.querySelectorAll<HTMLElement>("[data-lines]")), done: false, H: 0, band: 0, y: null };
    this.on = !this.m.reduce;
    this.measure();
    const off = this.m.add(() => this.update(), ORDER.tide);
    return () => {
      off();
      w.style.transform = "";
      this.T = null;
      this.on = false;
    };
  }

  measure() {
    const T = this.T;
    if (!T) return;
    T.H = T.sec.offsetHeight;
    const f = T.sec.querySelector(".ct-main");
    T.band = f ? parseFloat(getComputedStyle(f).paddingBottom) - Math.min(96, Math.max(48, this.m.sv() * 0.08)) : 0;
    T.y = null;
    this.update();
  }

  private update() {
    const T = this.T,
      m = this.m;
    if (!T) return;
    const vh = m.sv(),
      t = T.sec.getBoundingClientRect().top;
    if (t > vh * 1.2) return;
    const p = m.reduce ? 1 : c01((vh - t) / Math.min(vh, T.H)),
      e = EZ.inOut(c01((p - 0.22) / 0.78)),
      y0 = -8,
      y1 = T.H - T.band - (T.w.classList.contains("has-grad") ? 72 : 0),
      y = y0 + (y1 - y0) * e;
    if (T.y == null || Math.abs(y - T.y) > 0.3) {
      T.y = y;
      T.w.style.transform = "translate3d(0," + y.toFixed(1) + "px,0)";
    }
    if (!T.done && this.on && p > 0.66) {
      T.done = true;
      if (T.h2) this.rv.revealHead(T.h2, 0);
      T.lines.forEach((l, n) => this.rv.revealLines(l, 0.35 + n * 0.12));
    }
  }
}
