"use client";

import { useEffect } from "react";
import type { Props } from "@/config";
import { ORDER } from "@/motion/engine";
import { useMotion } from "@/motion/MotionProvider";
import { makeCanvas, type GL, type Program, type Uniforms } from "../core/gl";
import { waterHub } from "../water/hub";
import { W_TRAIL, W_WAY } from "../water/shaders";
import { WaterField } from "../water/WaterField";

/** The pale ribbed water, for the reduced-motion list on phones and tablets. */
const BAND_SRC = "/images/water-band.webp";

/**
 * Experience water (the draft's [data-water] canvas in .xp-stage). The night water and the path of light on it (draft
 * drawWay, paintWay), drawn under the water's own shading from m.stage.way (motion/way.ts): the held route on desktop
 * (W_WAY), the straight trail down the margin on phones and tablets (W_TRAIL, the canvas riding with the page). Each
 * program compiles the first time its layout is needed. With reduced motion, phones and tablets get the ribbed-glass
 * band behind the list instead. The pointer never touches this water (draft f.gate); the company buttons still ring
 * it. Without WebGL the SVG route shows.
 */
export default function ExperienceWater() {
  const m = useMotion();
  useEffect(() => {
    const stage = document.querySelector<HTMLElement>("#work .xp-stage"),
      sec = stage && stage.closest<HTMLElement>(".xp");
    if (!stage || !sec) return;
    const cv = makeCanvas({ "data-water": "" }, "xp-water");
    stage.prepend(cv); // first in the stage: on phones it is a sticky full-screen layer in the flow
    const f = new WaterField(cv, stage, window.innerWidth < 1024 && m.reduce ? BAND_SRC : null);
    f.gate = () => false;
    const hub = waterHub(m),
      S = m.stage.way;
    let added = false,
      dead = false,
      unAfter = () => {},
      unTick = () => {};
    type Mode = "way" | "trail";
    const SRC: Record<Mode, string> = { way: W_WAY, trail: W_TRAIL },
      progs: Record<Mode, Program | null | undefined> = { way: undefined, trail: undefined }; // undefined: not asked for yet
    let drawing: Mode | null = null,
      seen = -1,
      beat = 0,
      ty: number | null = null;
    const A = new Float32Array(97 * 3);
    const paint = (gl: GL, u: Uniforms, n: number, H: number) => {
      const [cx, cy, z] = S.cam!;
      gl.uniform1f(u.uN, n);
      gl.uniform1f(u.uS, S.s);
      gl.uniform1f(u.uZ, z);
      gl.uniform2f(u.uH, S.hp[0], H - S.hp[1]);
      gl.uniform1f(u.uR, S.R);
      gl.uniform1f(u.uTm, (performance.now() / 1000) % 1000);
      gl.uniform1f(u.uFar, S.far);
      gl.uniform2f(u.uCam, cx * z, cy * z);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
    // the route: only the stretch in view, in at most 64 pieces (96 for the whole route), closer together where it bends
    const drawWay = (gl: GL, props: Props, reduce: boolean) => {
      const P = drawing && progs[drawing];
      if (!P || !S.cam || !S.pts.length) return;
      if (drawing === "trail") {
        const l = S.line;
        if (!l) return;
        gl.useProgram(P.p);
        f.setSurf(P.u, props, reduce);
        gl.uniform3f(P.u.uLn, l[0], f.css[1] - l[1] + S.cam[1], l[2]);
        paint(gl, P.u, 0, f.css[1]);
        return;
      }
      const u = P.u,
        N = S.far > 0 ? 96 : 64,
        H = f.css[1],
        [cx, cy, z] = S.cam,
        pt = S.pts,
        V = S.V,
        W = S.W,
        pad = 160;
      let i0 = -1,
        i1 = -1;
      for (let i = 0; i < pt.length; i++) {
        const x = (pt[i][0] - cx) * z,
          y = (pt[i][1] - cy) * z;
        if (x > -pad && x < W + pad && y > -pad && y < V + pad) {
          if (i0 < 0) i0 = i;
          i1 = i;
        }
      }
      if (i0 < 0) {
        i0 = 0;
        i1 = 1;
      }
      i0 = Math.max(0, i0 - 1);
      i1 = Math.min(pt.length - 1, i1 + 1);
      const n = Math.min(N, i1 - i0);
      let j = i0;
      for (let k = 0; k <= n; k++) {
        const r = pt[i0][3] + ((pt[i1][3] - pt[i0][3]) * k) / n;
        while (j < i1 - 1 && pt[j + 1][3] < r) j++;
        const a = pt[j],
          b = pt[j + 1],
          t = Math.min(1, Math.max(0, (r - a[3]) / Math.max(1e-6, b[3] - a[3])));
        A[k * 3] = (a[0] + (b[0] - a[0]) * t - cx) * z;
        A[k * 3 + 1] = H - (a[1] + (b[1] - a[1]) * t - cy) * z;
        A[k * 3 + 2] = a[2] + (b[2] - a[2]) * t;
      }
      gl.useProgram(P.p);
      f.setSurf(u, props, reduce);
      gl.uniform3fv(u.uPt, A.subarray(0, (n + 1) * 3));
      paint(gl, u, n, H);
    };
    // the draft redraws this water every frame (its clock moves the night and the pulse); here whenever the light
    // moves, and otherwise until the page is idle (the trail at rest only breathes: a third of the frames will do)
    const pre = () => {
      if (S.v !== seen) {
        seen = S.v;
        return true;
      }
      return !m.idle() && (drawing !== "trail" || ++beat % 3 === 0);
    };
    const setDrawing = (mode: Mode | null) => {
      if (mode === drawing) return;
      drawing = mode;
      f.under = mode ? drawWay : null;
      f.pre = mode ? pre : null;
      f.bandK = mode ? 0 : 1;
      f.dirty = true;
      sec.classList.toggle("has-light", !!mode);
      S.light = !!mode;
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
      S.drop = (x, y, r, s) => f.drop(x, y, r, s);
      f.onLost = () => {
        S.drop = null;
        setDrawing(null);
      };
      // each layout's program compiles the first time it is needed (after motion/way.ts, before the water draws)
      unTick = m.add(() => {
        const want: Mode | null = !f.ok || m.reduce ? null : S.trail ? "trail" : S.on ? "way" : null;
        if (want && progs[want] === undefined) {
          progs[want] = null;
          // null while it links, and for good if it fails (the SVG route then stays)
          f.load(SRC[want]).then((P) => {
            if (!dead) progs[want] = P;
          });
        }
        setDrawing(want && progs[want] ? want : null);
        // the trail's canvas rides with the page, so the path and the text never drift apart
        S.ch = f.css[1];
        const y = S.trail && S.cam ? S.cam[1] : null;
        if (y !== ty) {
          ty = y;
          cv.style.transform = y == null ? "" : "translate3d(0," + y + "px,0)";
        }
      }, ORDER.work + 1);
      // phones and tablets: the CSS stand-in (.xp-stage::before) gives way once the band is baked and drawn
      let on = false;
      unAfter = hub.onAfter(() => {
        const now = f.ok && f.bandEnabled && !!f.glassTex && !drawing;
        if (now !== on) stage.classList.toggle("has-band", (on = now));
      });
    });
    return () => {
      dead = true;
      unTick();
      unAfter();
      setDrawing(null);
      S.drop = null;
      stage.classList.remove("has-band");
      if (added) hub.remove(f);
      f.dispose();
      cv.remove();
    };
  }, [m]);
  return null;
}
