"use client";

import { useEffect } from "react";
import { FINE_POINTER, WATER_CFG } from "@/config";
import type { MotionEngine } from "@/motion/engine";
import { useMotion } from "@/motion/MotionProvider";
import { whatRefs } from "@/motion/sections";
import { glTexture, makeCanvas } from "../core/gl";
import { waterHub } from "../water/hub";
import { WaterField } from "../water/WaterField";

/**
 * What I do pictures in the water (reference initWorksWater; fine pointers, no reduced motion): one fixed,
 * screen-sized canvas over the grid draws each picture at its cell, refracted by the pointer's ripples, edges
 * straight. The <img>s stay in the page (links, alt, fallback) and go transparent once their texture has faded in
 * (0.6s). It draws only while the section is near view and something changes; the sim settles 8s after the last drop.
 */
export default function WorksWater() {
  const m = useMotion();
  useEffect(() => {
    let stop: (() => void) | null = null,
      dead = false;
    // not during the opening reveal: compiling this field's shaders would stutter it (the pictures are below the fold)
    m.whenRevealed().then(() => {
      if (!dead) stop = setupWorks(m);
    });
    return () => {
      dead = true;
      if (stop) stop();
    };
  }, [m]);
  return null;
}

function setupWorks(m: MotionEngine): (() => void) | null {
  const W = whatRefs();
  if (!W || m.reduce || !window.matchMedia(FINE_POINTER).matches) return null;
  const cv = makeCanvas({ "data-water-band": "none" }, "wd-water");
  W.sec.appendChild(cv);
  const f = new WaterField(cv, W.sec, null);
  let stop: (() => void) | null = null,
    dead = false;
  // set up once its shaders have linked (compiled off the main thread); dropped if they never do
  f.ready.then((ok) => {
    if (dead) return;
    if (ok && f.P.works) stop = runWorks(m, W, f, cv);
    else {
      f.dispose();
      cv.remove();
    }
  });
  return () => {
    dead = true;
    if (stop) stop();
    else {
      f.dispose();
      cv.remove();
    }
  };
}

function runWorks(m: MotionEngine, W: NonNullable<ReturnType<typeof whatRefs>>, f: WaterField, cv: HTMLCanvasElement): () => void {
  f.fixed = true;
  f.noLive = true;
  f.bandEnabled = false;
  const T = W.imgs.map(() => ({ tex: null as WebGLTexture | null, a: 0, t0: 0, w: 1, h: 1 }));
  const loads: (() => void)[] = [];
  W.imgs.forEach((im, i) => {
    if (i > 3) return;
    const up = () => {
      const gl = f.gl;
      if (!gl || !f.ok || !im.naturalWidth) return;
      const t = glTexture(gl, 1 + i, im, false);
      if (!t) return;
      Object.assign(T[i], { tex: t, t0: performance.now(), w: im.naturalWidth, h: im.naturalHeight });
      f.dirty = true;
    };
    im.loading = "eager";
    if (im.complete && im.naturalWidth) up();
    else {
      im.addEventListener("load", up, { once: true });
      loads.push(() => im.removeEventListener("load", up));
    }
  });
  let key = "";
  f.pre = () => {
    let k = "";
    W.media.forEach((mm) => {
      const b = mm.getBoundingClientRect();
      k += Math.round(b.left) + "," + Math.round(b.top) + "," + Math.round(b.width) + "," + Math.round(b.height) + ";";
    });
    const fading = T.some((t) => t.tex && t.a < 1);
    if (k !== key || fading) {
      key = k;
      return true;
    }
    return false;
  };
  const unGl = () => {
    W.media.forEach((mm) => mm.classList.remove("is-gl"));
    W.sec.classList.remove("is-gl");
  };
  f.post = (gl, props, colors, reduce) => {
    const P = f.P.works!,
      u = P.u;
    gl.useProgram(P.p);
    f.setSurf(u, props, reduce);
    const R = new Float32Array(16),
      Cc = new Float32Array(16),
      A = new Float32Array(4),
      cr = f.cv.getBoundingClientRect(),
      ks = f.css[0] / Math.max(1, cr.width),
      now = performance.now();
    W.media.forEach((mm, i) => {
      const t = T[i];
      if (i > 3 || !t || !t.tex) return;
      const b = mm.getBoundingClientRect(),
        x = (b.left - cr.left) * ks,
        y = (b.top - cr.top) * ks,
        w = b.width * ks,
        h = b.height * ks;
      R.set([x, f.css[1] - y - h, w, h], i * 4);
      const pos = (W.imgs[i].style.objectPosition || "50% 50%").split(/\s+/).map((v) => parseFloat(v) / 100),
        ca = w / Math.max(1, h),
        ia = t.w / Math.max(1, t.h);
      const sx = Math.min(1, ca / ia),
        sy = Math.min(1, ia / ca),
        px = isNaN(pos[0]) ? 0.5 : pos[0],
        py = isNaN(pos[1]) ? 0.5 : pos[1];
      Cc.set([sx, sy, (1 - sx) * px, (1 - sy) * py], i * 4);
      t.a = Math.min(1, (now - t.t0) / 600);
      A[i] = t.a;
      gl.activeTexture(gl.TEXTURE1 + i);
      gl.bindTexture(gl.TEXTURE_2D, t.tex);
      gl.uniform1i(u["uI" + i], 1 + i);
      if (t.a >= 1 && !mm.classList.contains("is-gl")) {
        mm.classList.add("is-gl");
        W.sec.classList.add("is-gl");
      }
    });
    gl.uniform4fv(u.uR, R);
    gl.uniform4fv(u.uC, Cc);
    gl.uniform1fv(u.uA, A);
    gl.uniform1f(u.uWRefract, (WATER_CFG.works.refract * f.css[0]) / 1440);
    gl.uniform1f(u.uShadeK, WATER_CFG.works.shade);
    gl.uniform3fv(u.uTint, colors.tint);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  f.onLost = unGl;
  const hub = waterHub(m);
  hub.add(f, false);
  // shown while the section is near view
  const io = new IntersectionObserver(
    (es) =>
      es.forEach((e) => {
        f.vis = e.isIntersecting;
        cv.classList.toggle("on", e.isIntersecting);
        f.dirty = true;
      }),
    { rootMargin: "120px 0px" },
  );
  io.observe(W.sec);
  return () => {
    io.disconnect();
    loads.forEach((x) => x());
    hub.remove(f);
    unGl();
    T.forEach((t) => t.tex && f.gl && f.gl.deleteTexture(t.tex));
    f.dispose();
    cv.remove();
  };
}
