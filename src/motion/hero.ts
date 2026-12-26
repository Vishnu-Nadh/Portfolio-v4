import { c01, EZ, ORDER, type MotionEngine } from "./engine";
import { fitImpact, fitMail, fitName } from "./fit";

// Hero entry and the name (reference entry, buildTL, applyTL, measure, updName). One drop of ink falls on the
// water under the name; the wash blooms out from it, the name surfaces line by line (letters rise 40% of their size,
// lines 0.12s apart), then the header and the action follow, and the coral full stop lands after "Nadh" (pop). After
// the entry the letters move only with the scroll, as the full stop opens (motion/stage.ts writes sx, sy).

type Line = { c: HTMLElement[]; r?: number[]; at: number; amt: number };

export class HeroMotion {
  /** Wash intro 0 → 1 (read by the hero wash shader). */
  intro = 0;
  tlDone = false;
  tlDoneAt = 0;
  /** The full stop landing after "Nadh", 0 → 1 (read by motion/stage.ts); already landed under reduced motion. */
  pop: number;
  private started = false;
  private vis = true;
  private io: IntersectionObserver | null = null;
  private TL: { lines: Line[]; T: number } | null = null;
  private R: {
    root: HTMLElement;
    nblk: HTMLElement | null;
    header: HTMLElement | null;
    fx: HTMLElement[];
    h1: HTMLElement | null;
    desc: HTMLElement | null;
    mail: HTMLElement | null;
  };
  private hey: HTMLElement[];
  private tag: HTMLElement[];
  /** The name's letters, by line, with their font sizes, entry rise and scroll offsets (sx, sy: motion/stage.ts). */
  readonly nm: { chars: HTMLElement[]; lines: HTMLElement[][]; fs: number[]; rise: number[]; ty: string[]; sx: number[]; sy: number[] };

  constructor(
    private m: MotionEngine,
    root: HTMLElement,
  ) {
    const q = <T extends HTMLElement>(s: string) => root.querySelector<T>(s),
      qa = (s: string) => Array.from(root.querySelectorAll<HTMLElement>(s));
    this.R = {
      root,
      nblk: q("[data-nblk]"),
      header: document.querySelector("[data-hd]"),
      fx: qa("[data-fx-in]"),
      h1: q("h1"),
      desc: q("[data-desc]"),
      mail: document.querySelector("[data-ct-mail]"),
    };
    this.hey = qa('[data-l="0"]');
    this.tag = qa('[data-l="t"]');
    const v = qa('[data-l="1"]'),
      n = qa('[data-l="2"]');
    this.nm = { chars: v.concat(n), lines: [v, n], fs: [], rise: [], ty: [], sx: [], sy: [] };
    this.nm.chars.forEach((_c, i) => {
      this.nm.rise[i] = 0;
      this.nm.ty[i] = "";
      this.nm.sx[i] = 0;
      this.nm.sy[i] = 0;
    });
    this.pop = m.reduce ? 1 : 0;
  }

  /** Set the entry's starting state (hidden letters, header up, block and action wiped). */
  prepare() {
    const R = this.R;
    if (!this.m.reduce) {
      this.hey.concat(this.tag, this.nm.chars).forEach((c) => (c.style.opacity = "0"));
      if (R.header) R.header.style.transform = "translateY(-105%)";
      if (R.nblk) R.nblk.querySelectorAll<HTMLElement>("i").forEach((e) => (e.style.clipPath = "inset(0 100% 0 0)"));
      R.fx.forEach((el) => {
        el.style.clipPath = "inset(0% 0% 100% 0%)";
        el.style.transform = "translateY(18px)";
      });
    }
    this.measure();
    if (window.IntersectionObserver) {
      this.io = new IntersectionObserver((es) => {
        this.vis = es[0].isIntersecting;
      });
      this.io.observe(R.root);
    }
    return this.m.add(() => {
      if (!this.vis || document.hidden || this.m.stage.hero.gone) return;
      this.updName();
    }, ORDER.hero);
  }

  dispose() {
    this.io?.disconnect();
    this.nm.chars.forEach((c) => (c.style.transform = ""));
  }

  /** Fits (name, address, Impact) and the phone name block; also the letters' starting rise. */
  measure() {
    const R = this.R,
      nm = this.nm,
      h = R.h1;
    // measured at rest, wherever the scroll has carried the letters, the role line and the statement
    if (this.m.stage.hero.p > 0) {
      nm.chars.forEach((c, i) => {
        c.style.transform = "";
        nm.ty[i] = "";
      });
      const role = h && h.querySelector<HTMLElement>(".vn-role");
      [role, R.desc].forEach((e) => {
        if (e) e.style.transform = "";
      });
    }
    fitName(R.root, h, R.desc);
    fitMail(R.mail);
    fitImpact();
    if (!h) return;
    // phones: "Nadh" starts under the "i"; a coral block (the site's square motif, grown up) fills the room under the "V"
    const blk = R.nblk,
      V = nm.lines[0] && nm.lines[0][0],
      I = nm.lines[0] && nm.lines[0][1];
    if (blk && V && I) {
      if (window.innerWidth < 760) {
        const fs = parseFloat(getComputedStyle(blk).fontSize) || 50,
          w = I.getBoundingClientRect().left - V.getBoundingClientRect().left;
        blk.style.width = Math.max(0, w - fs * 0.14).toFixed(1) + "px";
      } else blk.style.width = "";
    }
    nm.chars.forEach((c, i) => {
      nm.fs[i] = parseFloat(getComputedStyle(c).fontSize) || 100;
      if (!this.tlDone && !this.m.reduce && !this.TL) nm.rise[i] = nm.fs[i] * 0.4;
    });
  }

  start() {
    if (this.started) return;
    this.started = true;
    this.entry();
  }

  private entry() {
    const R = this.R,
      m = this.m;
    if (m.reduce) {
      this.intro = 1;
      return;
    }
    m.tw(1.9, 0, EZ.soft, (v) => {
      this.intro = v;
    });
    this.buildTL();
    m.tw(1.0, 0.06, EZ.lin, (v) => this.applyTL(v), () => {
      this.applyTL(1);
      this.tlDone = true;
      this.tlDoneAt = performance.now();
    });
    // the block, timed with the letters rising: an ink sweep crosses it left to right, then draws back into the
    // corner, leaving the coral behind and one ink square at the foot
    if (R.nblk) {
      const blk = R.nblk,
        bc = blk.querySelector<HTMLElement>(".nb-c")!,
        bk = blk.querySelector<HTMLElement>(".nb-k")!;
      m.tw(
        1.25,
        0.6,
        EZ.lin,
        (v) => {
          const W = blk.offsetWidth || 1,
            H = blk.offsetHeight || 1,
            sq = H * 0.34;
          if (v < 0.42) {
            const a = EZ.inOut(v / 0.42);
            bk.style.clipPath = "inset(0 " + (100 * (1 - a)).toFixed(2) + "% 0 0)";
            bc.style.clipPath = "inset(0 100% 0 0)";
          } else {
            const b = EZ.inOut((v - 0.42) / 0.58);
            bc.style.clipPath = "";
            bk.style.clipPath = "inset(" + ((H - sq) * b).toFixed(2) + "px 0 0 " + ((W - sq) * b).toFixed(2) + "px)";
          }
        },
        () => {
          bc.style.clipPath = "";
          bk.style.clipPath = "";
        },
      );
    }
    m.tw(0.7, 1.15, EZ.out, (v) => {
      this.pop = v;
    });
    const hd = R.header;
    if (hd)
      m.tw(
        0.6,
        0.3,
        EZ.out,
        (v) => {
          hd.style.transform = "translateY(" + (-105 * (1 - v)).toFixed(2) + "%)";
        },
        () => {
          hd.style.transform = "";
        },
      );
    R.fx.forEach((el, i) =>
      m.tw(
        0.8,
        0.62 + i * 0.08,
        EZ.expo,
        (v) => {
          el.style.clipPath = "inset(0% 0% " + (100 - 120 * v).toFixed(2) + "% 0%)";
          el.style.transform = "translateY(" + (18 * (1 - v)).toFixed(2) + "px)";
        },
        () => {
          el.style.clipPath = "";
          el.style.transform = "";
        },
      ),
    );
  }

  private byLine(chars: HTMLElement[]) {
    const rows = new Map<number, HTMLElement[]>();
    chars.forEach((ch) => {
      const t = Math.round(ch.getBoundingClientRect().top);
      if (!rows.has(t)) rows.set(t, []);
      rows.get(t)!.push(ch);
    });
    return [...rows.keys()].sort((a, b) => a - b).map((k) => rows.get(k)!);
  }

  private buildTL() {
    const nm = this.nm,
      out: { c: HTMLElement[]; r?: number[] }[] = [];
    let k = 0;
    nm.lines.forEach((l) => {
      const idx = l.map(() => k++);
      out.push({ c: l, r: idx });
    });
    out.push({ c: this.hey });
    this.byLine(this.tag).forEach((c) => out.push({ c }));
    let T = 0;
    const lines: Line[] = out.map((L, i) => {
      const at = i * 0.12,
        amt = Math.min(0.25, L.c.length * 0.02);
      T = Math.max(T, at + amt + 0.5);
      return { ...L, at, amt };
    });
    this.TL = { lines, T };
  }

  // timeline progress 0 → 1; each line split-reveals 0.12s after the one before
  private applyTL(p: number) {
    const TL = this.TL;
    if (!TL) return;
    const t = p * TL.T,
      nm = this.nm;
    TL.lines.forEach((L) => {
      const n = L.c.length;
      L.c.forEach((c, j) => {
        const st = L.at + (n > 1 ? (L.amt * j) / (n - 1) : 0);
        const a = EZ.out(c01((t - st) / 0.5)),
          b = EZ.soft(c01((t - st) / 0.3));
        c.style.opacity = b >= 1 ? "" : b.toFixed(3);
        if (L.r) {
          const i = L.r[j];
          nm.rise[i] = (nm.fs[i] || 100) * 0.4 * (1 - a);
        } else c.style.transform = a >= 1 ? "" : "translateY(" + (40 * (1 - a)).toFixed(2) + "%)";
      });
    });
  }

  // name letters: the reveal's rise, plus the scroll's parting as the full stop opens
  private updName() {
    const nm = this.nm;
    for (let i = 0; i < nm.chars.length; i++) {
      const x = nm.sx[i] || 0,
        y = (nm.rise[i] || 0) + (nm.sy[i] || 0),
        t = Math.abs(x) < 0.04 && Math.abs(y) < 0.04 ? "" : "translate3d(" + x.toFixed(1) + "px," + y.toFixed(1) + "px,0)";
      if (t !== nm.ty[i]) {
        nm.ty[i] = t;
        nm.chars[i].style.transform = t;
      }
    }
  }
}
