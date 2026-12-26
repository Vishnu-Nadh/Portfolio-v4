"use client";

import { useEffect } from "react";
import type { Props } from "@/config";
import { ORDER } from "@/motion/engine";
import { useMotion } from "@/motion/MotionProvider";
import { makeCanvas, type GL, type Program, type Uniforms } from "../core/gl";
import { waterHub } from "../water/hub";
import { W_WAY } from "../water/shaders";
import { WaterField } from "../water/WaterField";

/** The pale ribbed water: phones and tablets (the list, until the light reaches them in the next step). */
const BAND_SRC = "/images/water-band.webp";

/**
 * Experience water (the draft's [data-water] canvas in .xp-stage). Desktop, held (motion/way.ts): the night water and the
 * path of light on it (draft drawWay, paintWay), drawn under the water's own shading from m.stage.way; its program
 * compiles once the route is first needed. Phones and tablets: the ribbed-glass band behind the roles. The pointer
 * never touches this water (draft f.gate); the company buttons still ring it. Without WebGL the SVG route shows.
 */
export default function ExperienceWater() {
  const m = useMotion();
  useEffect(() => {
    const stage = document.querySelector<HTMLElement>("#work .xp-stage"),
      sec = stage && stage.closest<HTMLElement>(".xp");
    if (!stage || !sec) return;
    const cv = makeCanvas({ "data-water": "" }, "xp-water");
    stage.prepend(cv); // first in the stage: on phones it is a sticky full-screen layer in the flow
    const f = new WaterField(cv, stage, window.innerWidth < 1024 ? BAND_SRC : null);
    f.gate = () => false;
    const hub = waterHub(m),
      S = m.stage.way;
    let added = false,
      dead = false,
      unAfter = () => {},
      unTick = () => {};
    // the route: only the stretch in view, in at most 64 pieces (96 for the whole route), closer together where it bends
    let way: Program | null = null,
      loading = false,
      failed = false,
      drawing = false,
      seen = -1;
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
    const drawWay = (gl: GL, props: Props, reduce: boolean) => {
      const P = way;
      if (!P || !S.cam || !S.pts.length) return;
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
    // the draft redraws this water every frame (its clock moves the night and the pulse); here only until the page
    // is idle, and whenever the route moves
    const pre = () => {
      if (S.v !== seen) {
        seen = S.v;
        return true;
      }
      return !m.idle();
    };
    const setDrawing = (on: boolean) => {
      if (on === drawing) return;
      drawing = on;
      f.under = on ? drawWay : null;
      f.pre = on ? pre : null;
      f.bandK = on ? 0 : 1;
      f.dirty = true;
      sec.classList.toggle("has-light", on);
      S.light = on;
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
        setDrawing(false);
      };
      // the held route: its program compiles the first time it is needed
      unTick = m.add(() => {
        const want = S.on && !m.reduce && f.ok;
        if (want && !way && !loading && !failed) {
          loading = true;
          f.load(W_WAY).then((P) => {
            loading = false;
            if (dead) return;
            if (P) way = P;
            else failed = true;
          });
        }
        setDrawing(want && !!way);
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
      setDrawing(false);
      S.drop = null;
      stage.classList.remove("has-band");
      if (added) hub.remove(f);
      f.dispose();
      cv.remove();
    };
  }, [m]);
  return null;
}
