"use client";

import { useEffect } from "react";
import { c01, ORDER } from "@/motion/engine";
import { useMotion } from "@/motion/MotionProvider";
import { makeCanvas } from "../core/gl";
import { waterHub } from "../water/hub";
import { WaterField } from "../water/WaterField";

const BAND_SRC = "/images/water-band.webp";

/**
 * About water (draft measureAbout, updAbout): the pale ribbed water under the page. A few large pools, placed by the
 * layout and not by the letters: page corners and the gaps between blocks of text. They run off the edges and slip
 * under some of the text, as if the words had simply been laid over them. The map holds only their broad shape; the
 * shader draws the real edge from the water's own waves (W_LIVE, band mode 2). It is rebuilt only when the section
 * changes size. The canvas is a screen tall and rides down the section. The pointer never touches this water. At rest
 * (no input for a while) it holds its frame. Without WebGL the section stays on paper.
 */
export default function AboutWater() {
  const m = useMotion();
  useEffect(() => {
    const sec = document.getElementById("about");
    if (!sec) return;
    const cv = makeCanvas({ "data-water": "", "data-water-band": "aware" }, "ab-water");
    sec.prepend(cv);
    const f = new WaterField(cv, sec, BAND_SRC);
    f.gate = () => false;
    f.pre = () => false;
    f.still = () => m.idle();
    const hub = waterHub(m);
    let added = false,
      dead = false,
      cy = -1,
      rT: ReturnType<typeof setTimeout> | 0 = 0,
      ro: ResizeObserver | null = null,
      unTick = () => {};

    const update = (force: boolean) => {
      const r = sec.getBoundingClientRect(),
        V = m.sv();
      if (!force && (r.bottom < -60 || r.top > V + 60)) return;
      if (Math.abs(cv.clientHeight - f.css[1]) > 1) f.resize();
      const y = Math.round(Math.max(0, Math.min(-r.top - 120, r.height - f.css[1])));
      if (y === cy && !force) return;
      cy = f.scr = y;
      cv.style.transform = "translate3d(0," + y + "px,0)";
      f.dirty = true;
    };

    const measure = () => {
      if (!f.ok) return;
      const r = sec.getBoundingClientRect(),
        W = r.width,
        H = r.height;
      if (W < 2 || H < 2) return;
      const cell = W < 760 ? 8 : 12,
        w = Math.ceil(W / cell),
        h = Math.ceil(H / cell),
        box = (e: Element | null) => {
          const b = e ? e.getBoundingClientRect() : r;
          return { t: b.top - r.top, b: b.bottom - r.top };
        };
      const L = box(sec.querySelector(".ab-lead")),
        C = box(sec.querySelector(".ab-copy")),
        G = Array.from(sec.querySelectorAll(".ab-list")).map(box);
      if (G.length < 3) return;
      // each pool: centre, half width, half height, turn, strength
      const Q: number[][] = [];
      if (G[1].t < G[0].b) {
        // side by side: top right corner, the open left beside the copy, the lower right
        const mc = (C.t + C.b) / 2,
          g = Math.max(...G.map((b) => b.b));
        Q.push(
          [W * 0.97, L.t * 0.55, W * 0.56, L.b * 0.7, -0.42, 1],
          [W * 0.06, mc + 6, W * 0.5, (C.b - C.t) * 0.78 + 100, 0.26, 0.95],
          [W * 0.96, g - 60, W * 0.5, (g - G[0].t) * 0.85, -0.32, 0.92],
        );
      } else {
        // stacked: the same idea down the page, swapping sides in the gaps
        const mid = (a: number, b: number) => (a + b) / 2,
          k = Math.min(1.5, Math.max(1, W / 480));
        Q.push(
          [W * 1.02, L.t * 0.36, W * 0.66, L.t * 0.8, -0.42, 1],
          [-W * 0.04, mid(L.b, C.t) + 6, W * 0.46, 74 * k, 0.22, 0.62],
          [W * 1.0, mid(C.b, G[0].t) + 26, W * 0.74, 124 * k, -0.3, 0.95],
          [W * 0.02, mid(G[0].b, G[1].t) - 4, W * 0.56, 78 * k, 0.26, 0.7],
          [W * 1.04, mid(G[1].b, G[2].t) + 10, W * 0.7, 118 * k, -0.34, 0.9],
        );
      }
      // smooth noise, so no pool is an ellipse
      const hs = (x: number, y: number) => {
          const v = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
          return v - Math.floor(v);
        },
        ns = (x: number, y: number) => {
          const a = Math.floor(x),
            b = Math.floor(y),
            u = x - a,
            v = y - b,
            p = u * u * (3 - 2 * u),
            q = v * v * (3 - 2 * v);
          return (hs(a, b) * (1 - p) + hs(a + 1, b) * p) * (1 - q) + (hs(a, b + 1) * (1 - p) + hs(a + 1, b + 1) * p) * q;
        };
      const O = new Uint8Array(w * h),
        foot = Math.max(110, Math.min(220, H * 0.1)),
        ss = (a: number, b: number, x: number) => {
          const t = c01((x - a) / (b - a));
          return t * t * (3 - 2 * t);
        },
        sc = Math.max(110, Math.min(330, W * 0.2)),
        am = sc * 0.55;
      for (let y = 0; y < h; y++)
        for (let x = 0; x < w; x++) {
          let X = (x + 0.5) * cell,
            Y = (y + 0.5) * cell;
          const a = X / sc,
            b = Y / sc,
            wx = (ns(a, b) - 0.5) * 2 + (ns(a * 2.3 + 9, b * 2.3) - 0.5),
            wy = (ns(a + 31, b + 17) - 0.5) * 2 + (ns(a * 2.3, b * 2.3 + 40) - 0.5),
            fy = Y;
          X += wx * am;
          Y += wy * am;
          let o = 1;
          for (const q of Q) {
            const dx = X - q[0],
              dy = Y - q[1],
              c = Math.cos(q[4]),
              n = Math.sin(q[4]),
              u = (dx * c + dy * n) / q[2],
              v = (dy * c - dx * n) / q[3];
            o *= 1 - q[5] * (1 - ss(0.28, 1.12, Math.sqrt(u * u + v * v)));
          }
          O[y * w + x] = Math.round(255 * (1 - o) * ss(0, foot, H - fy)); // it runs out before Contact
        }
      f.setMask(O, w, h, H);
      update(true);
    };

    // added once its shaders have linked (compiled off the main thread); dropped if they never do
    f.ready.then((ok) => {
      if (dead) return;
      if (!ok) {
        f.dispose();
        cv.remove();
        return;
      }
      hub.add(f);
      added = true;
      measure();
      // the mask is rebuilt only when the section changes size
      ro = new ResizeObserver(() => {
        if (rT) clearTimeout(rT);
        rT = setTimeout(measure, 120);
      });
      ro.observe(sec);
      unTick = m.add(() => update(false), ORDER.about);
    });
    return () => {
      dead = true;
      unTick();
      ro?.disconnect();
      if (rT) clearTimeout(rT);
      if (added) hub.remove(f);
      f.dispose();
      cv.remove();
    };
  }, [m]);
  return null;
}
