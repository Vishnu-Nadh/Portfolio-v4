import { c01, EZ, type MotionEngine } from "./engine";

// Text reveals (reference initReveals, splitHead, splitWords, queueReveal, revealHead, revealLines, warp).
// Section headings (all but the hero's): letters lift 40% of their height and fade in one after another (35ms
// apart, 0.8s each) while a water warp (a turbulence displacement) settles to nothing. Other text: words rise from
// 35% below and fade in, line after line (0.09s apart). Each plays once, as it comes up past the lower 12% of the
// screen; titles and copy inside a discipline or a role wait until 26%. Text is only hidden here, by script, so
// without it (or with reduced motion) everything simply shows. Screen readers keep the original text.

type Split = HTMLElement & { _W?: HTMLElement[]; _L?: HTMLElement[] };

const NS = "http://www.w3.org/2000/svg";
const GROUP = "[data-wd-panel], [data-xp-item]";

export class Reveals {
  private svg: SVGSVGElement | null = null;
  private fid = 0;
  private io: IntersectionObserver | null = null;
  private io2: IntersectionObserver | null = null;
  private rvT = new WeakMap<Element, number>();
  /** Original markup of every split element, put back on dispose (so a remount splits clean text again). */
  private orig = new Map<HTMLElement, Node[]>();

  constructor(private m: MotionEngine) {}

  /**
   * Split and observe. `skip` leaves out elements another part reveals itself (the What I do stage, the pinned roles).
   * `held`: What I do is a pinned stage; otherwise titles and copy in its sheets and the roles come in at 10%.
   */
  init(skip: (el: HTMLElement) => boolean, held = true) {
    if (this.m.reduce || !window.IntersectionObserver) return;
    const svg = document.createElementNS(NS, "svg");
    svg.setAttribute("width", "0");
    svg.setAttribute("height", "0");
    svg.setAttribute("aria-hidden", "true");
    svg.style.position = "absolute";
    document.body.appendChild(svg);
    this.svg = svg;
    const heads = Array.from(document.querySelectorAll<HTMLElement>("section:not(#top) h2")),
      lines = Array.from(document.querySelectorAll<HTMLElement>("[data-lines]"));
    heads.concat(lines).forEach((el) => this.orig.set(el, Array.from(el.cloneNode(true).childNodes)));
    heads.forEach((h) => this.splitHead(h));
    lines.forEach((el) => this.splitWords(el));
    // things that come into view together are taken in reading (document) order
    const order = (es: IntersectionObserverEntry[], io: IntersectionObserver) =>
      es
        .filter((e) => e.isIntersecting)
        .map((e) => e.target as HTMLElement)
        .sort((a, b) => (a.compareDocumentPosition(b) & 4 ? -1 : 1))
        .forEach((el) => {
          io.unobserve(el);
          this.queue(el);
        });
    this.io = new IntersectionObserver((es) => order(es, this.io!), { rootMargin: "0px 0px -12% 0px" });
    // titles and copy inside What I do and Experience wait until they are well into view (they were firing as soon as
    // they crossed the edge, so the warp had settled before the eye got there)
    this.io2 = new IntersectionObserver((es) => order(es, this.io2!), { rootMargin: held ? "0px -30% -26% 0px" : "0px 0px -10% 0px" });
    heads
      .concat(lines)
      .filter((el) => !skip(el))
      .forEach((el) => (el.closest(GROUP) ? this.io2! : this.io!).observe(el));
  }

  dispose() {
    this.io?.disconnect();
    this.io2?.disconnect();
    this.svg?.remove();
    this.svg = null;
    this.orig.forEach((nodes, el) => {
      el.replaceChildren(...nodes);
      el.style.filter = "";
      delete (el as Split)._W;
      delete (el as Split)._L;
    });
    this.orig.clear();
  }

  /** letters, grouped into unbreakable words; the serif accent letter keeps its face; screen readers get the plain text */
  private splitHead(h: Split) {
    const segs: [string, boolean][] = [];
    Array.from(h.childNodes).forEach((n) => {
      const acc = n.nodeType === 1 && (n as Element).classList.contains("vn-acc");
      Array.from(n.textContent ?? "").forEach((ch) => segs.push([ch, acc]));
    });
    const text = h.textContent ?? "",
      vis = document.createElement("span"),
      L: HTMLElement[] = [];
    vis.setAttribute("aria-hidden", "true");
    let word: HTMLElement | null = null;
    segs.forEach(([ch, acc]) => {
      if (/\s/.test(ch)) {
        word = null;
        vis.appendChild(document.createTextNode(" "));
        return;
      }
      if (!word) {
        word = document.createElement("span");
        word.style.cssText = "display:inline-block;white-space:nowrap";
        vis.appendChild(word);
      }
      const s = document.createElement("span");
      s.textContent = ch;
      s.style.cssText = "display:inline-block;opacity:0;transform:translateY(40%)";
      if (acc) s.className = "vn-acc";
      word.appendChild(s);
      L.push(s);
    });
    const sr = document.createElement("span");
    sr.className = "vn-sr";
    sr.textContent = text;
    h.textContent = "";
    h.appendChild(sr);
    h.appendChild(vis);
    h._L = L;
  }

  /** words as inline blocks, so their wrapped lines can be read back at reveal time */
  private splitWords(el: Split) {
    const W: HTMLElement[] = [],
      hid = "translateY(35%)";
    const walk = (node: Node) =>
      Array.from(node.childNodes).forEach((n) => {
        if (n.nodeType === 3) {
          const f = document.createDocumentFragment();
          (n.textContent ?? "").split(/(\s+)/).forEach((w) => {
            if (!w) return;
            if (/^\s+$/.test(w)) {
              f.appendChild(document.createTextNode(w));
              return;
            }
            const s = document.createElement("span");
            s.textContent = w;
            s.style.cssText = "display:inline-block;opacity:0;transform:" + hid;
            f.appendChild(s);
            W.push(s);
          });
          (n as ChildNode).replaceWith(f);
        } else if (n.nodeType === 1) {
          const e = n as HTMLElement;
          if (e.classList.contains("vn-sr") || e.tagName === "WBR" || e.tagName === "BR") return;
          // bold phrases (About) hold several words: split them too, or a phrase is one unbreakable block on phones
          if (e.children.length || e.tagName === "STRONG") walk(e);
          else {
            e.style.display = "inline-block";
            e.style.opacity = "0";
            e.style.transform = hid;
            W.push(e);
          }
        }
      });
    walk(el);
    el._W = W;
  }

  /** Letters of a split heading. */
  letters(el: Element): HTMLElement[] {
    return (el as Split)._L ?? [];
  }

  /** Words of an element (after splitting). */
  words(el: Element): HTMLElement[] {
    return (el as Split)._W ?? [];
  }

  /**
   * Each chapter keeps a cursor: a heading holds what follows it for 0.5s (most of its letters are up by then), each
   * later block waits 90ms behind the one before, and nothing in view waits more than 0.9s. In a discipline or a role:
   * title (with its warp) first, then the coral line (+0.3s), the copy (+0.2s), the badges (+0.2s).
   */
  private queue(el: HTMLElement) {
    const sec = el.closest("section") || document.body,
      now = performance.now() / 1000;
    const grp = !!el.closest(GROUP),
      at = Math.min(Math.max(now, this.rvT.get(sec) || 0), now + (grp ? 1.6 : 0.9)),
      d = at - now;
    if (el.tagName === "H2") {
      this.revealHead(el, d);
      this.rvT.set(sec, at + 0.5);
    } else {
      this.revealLines(el, d);
      this.rvT.set(sec, at + (grp ? (el.hasAttribute("data-warp") ? 0.3 : 0.2) : 0.09));
    }
  }

  revealHead(h: Split, d = 0) {
    const L = h._L || [],
      n = L.length;
    if (!n) return;
    // letters 35ms apart, each rising over 0.8s
    const dur = 0.8,
      od = 0.45,
      amt = 0.035 * (n - 1),
      tot = amt + dur;
    this.m.tw(
      tot,
      d,
      EZ.lin,
      (v) => {
        const tt = v * tot;
        L.forEach((s, i) => {
          const t0 = n > 1 ? (amt * i) / (n - 1) : 0,
            a = c01((tt - t0) / dur),
            b = c01((tt - t0) / od);
          s.style.transform = "translateY(" + (40 * (1 - EZ.out(a))).toFixed(2) + "%)";
          s.style.opacity = EZ.soft(b).toFixed(3);
        });
      },
      () =>
        L.forEach((s) => {
          s.style.transform = "";
          s.style.opacity = "";
        }),
    );
    this.warp(h, d, 1.5);
  }

  revealLines(el: Split, d = 0) {
    const W = el._W || [];
    if (!W.length) return;
    // big subheadings also get a gentler version of the heading's water warp
    if (el.hasAttribute("data-warp")) this.warp(el, d, 1.4, this.subWarp(el));
    if (el.classList.contains("wd-tools")) {
      // badges: each one rises on its own, one after another
      const dur = 0.85,
        step = 0.06,
        tot = dur + step * (W.length - 1);
      this.m.tw(
        tot,
        d,
        EZ.lin,
        (v) => {
          const tt = v * tot;
          W.forEach((w, j) => {
            const a = c01((tt - j * step) / dur),
              b = c01((tt - j * step) / 0.6),
              k = 1 - EZ.out(a);
            w.style.transform = "translateY(" + (35 * k).toFixed(2) + "%)";
            w.style.opacity = EZ.soft(b).toFixed(3);
          });
        },
        () =>
          W.forEach((w) => {
            w.style.transform = "";
            w.style.opacity = "";
          }),
      );
      return;
    }
    const rows = new Map<number, HTMLElement[]>();
    W.forEach((w) => {
      const k = Math.round(w.offsetTop / 4);
      if (!rows.has(k)) rows.set(k, []);
      rows.get(k)!.push(w);
    });
    const lines = [...rows.keys()].sort((a, b) => a - b).map((k) => rows.get(k)!),
      dur = 0.85,
      step = 0.09;
    const tot = dur + step * (lines.length - 1);
    this.m.tw(
      tot,
      d,
      EZ.lin,
      (v) => {
        const tt = v * tot;
        lines.forEach((ln, i) => {
          const a = c01((tt - i * step) / dur),
            b = c01((tt - i * step) / 0.6),
            y = (35 * (1 - EZ.out(a))).toFixed(2) + "%",
            o = EZ.soft(b).toFixed(3);
          ln.forEach((w) => {
            w.style.transform = "translateY(" + y + ")";
            w.style.opacity = o;
          });
        });
      },
      () =>
        W.forEach((w) => {
          w.style.transform = "";
          w.style.opacity = "";
        }),
    );
  }

  /** Show an element's words at rest (no animation). */
  show(el: Element) {
    this.words(el).forEach((w) => {
      w.style.transform = "";
      w.style.opacity = "";
    });
  }

  /** Hide an element's words, ready to rise again. */
  hide(el: Element) {
    this.words(el).forEach((w) => {
      w.style.opacity = "0";
      w.style.transform = "translateY(35%)";
    });
  }

  // water warp: a turbulence displacement that settles to nothing; bigger text swells proportionally more
  private subWarp(el: HTMLElement) {
    return Math.min(16, Math.max(6, (parseFloat(getComputedStyle(el).fontSize) || 16) * 0.11)); // softer, so it reads as water, not a glitch
  }
  /** `twin`: a second element that takes the same warp (What I do's paper copy of a word). */
  warp(el: HTMLElement, delay: number, dur: number, amt?: number, twin?: HTMLElement) {
    if (!this.svg) return;
    const id = "vnw" + ++this.fid,
      f = document.createElementNS(NS, "filter");
    const tb = document.createElementNS(NS, "feTurbulence"),
      dm = document.createElementNS(NS, "feDisplacementMap");
    f.setAttribute("id", id);
    f.setAttribute("x", "-10%");
    f.setAttribute("y", "-30%");
    f.setAttribute("width", "120%");
    f.setAttribute("height", "160%");
    tb.setAttribute("type", "fractalNoise");
    tb.setAttribute("baseFrequency", "0.01 0.05");
    tb.setAttribute("numOctaves", "1");
    tb.setAttribute("seed", String(Math.floor(Math.random() * 99)));
    tb.setAttribute("result", "n");
    dm.setAttribute("in", "SourceGraphic");
    dm.setAttribute("in2", "n");
    dm.setAttribute("xChannelSelector", "R");
    dm.setAttribute("yChannelSelector", "G");
    f.appendChild(tb);
    f.appendChild(dm);
    this.svg.appendChild(f);
    const max = amt ?? Math.min(64, Math.max(30, (parseFloat(getComputedStyle(el).fontSize) || 16) * 0.2));
    const set = (k: number) => {
      const v = k * max;
      dm.setAttribute("scale", v.toFixed(1));
      el.style.filter = v > 0.3 ? "url(#" + id + ")" : "";
      if (twin) twin.style.filter = el.style.filter;
    };
    set(1);
    this.m.tw(
      dur,
      delay,
      EZ.soft,
      (v) => set(1 - v),
      () => {
        el.style.filter = "";
        if (twin) twin.style.filter = "";
        f.remove();
      },
    );
  }
}
